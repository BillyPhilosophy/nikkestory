import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileP = promisify(execFile);
const ROOT = path.resolve(import.meta.dirname, '..');
const CACHE = path.join(ROOT, '.cache');
const CDN_JSON = 'https://api-cdn.gamekee.com/wiki4.0/nikke/story-reader/v1/';
const API = 'https://www.gamekee.com/api/games/manual-8e2a03f183644e5f8d4ee22d/catalogs/';
const CHAR_CATALOG = 'catalog_45b7f0f17516432080b74b8dd32e8e61';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const BLACKLIST_IDS = new Set(['extra-event_foolburstday','extra-volt','extra-scenario','extra-s001','extra-test_bbq','extra-event_seayouagain','extra-event_newflavor','extra-event_ce006','extra-event_ce02','extra-event_aniversary','extra-event_ani_test']);

function policyCategory(s) {
  const id = s.id;
  const title = s.title || s.name || '';
  if (BLACKLIST_IDS.has(id) || /(?:^|[·•:：\s（(【\[-])补充(?:剧情|篇)?[）)】\]]?\s*$/.test(title)) return null;
  if (s.category === 'side') {
    if (/^album-5\d{6}$/.test(id) || /^珍藏品/.test(title)) return 'treasure';
    if (/^(album-\d{1,3}|album-6\d{6}|timeline-4\d{3})$|^extra-(?:[dm]_subquest|d_ex_|mog\d|d_test_|sidestory_dummy)/i.test(id) || title === '支线任务') return null;
  }
  if ((s.category === 'event' || s.category === 'side') && (/^extra-(?:re_)?d_contents_|^album-3\d{6}$/i.test(id) || title === '玩法剧情')) return null;
  return s.category;
}

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

async function fetchText(url, referer = 'https://www.gamekee.com/') {
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const { stdout } = await execFileP('curl', ['-sL', '--max-time', '60', '-w', '\n%{http_code}', '-H', `User-Agent: ${UA}`, '-H', `Referer: ${referer}`, url], { maxBuffer: 50 * 1024 * 1024, encoding: 'utf8' });
      const nl = stdout.lastIndexOf('\n');
      const code = stdout.slice(nl + 1).trim();
      const body = stdout.slice(0, nl);
      if (code === '200' && body.length > 2) return body;
    } catch {}
    await new Promise(r => setTimeout(r, 800 * (attempt + 1)));
  }
  throw new Error('Failed to fetch: ' + url);
}

async function pool(items, concurrency, fn) {
  let idx = 0, done = 0, failed = 0;
  const workers = Array.from({ length: concurrency }, async () => {
    while (idx < items.length) {
      const item = items[idx++];
      try { await fn(item); } catch (e) { failed++; console.error('ERR', item, e.message); }
      done++;
      if (done % 25 === 0 || done === items.length) console.log(`progress ${done}/${items.length} (failed ${failed})`);
    }
  });
  await Promise.all(workers);
}

async function saveCached(file, url, transform = JSON.parse) {
  if (fs.existsSync(file)) {
    try { return transform(fs.readFileSync(file, 'utf8')); } catch {}
  }
  const text = await fetchText(url);
  fs.writeFileSync(file, text, 'utf8');
  return transform(text);
}

async function main() {
  const indexRaw = readJson(path.join(CACHE, 'index-full.json'));
  const index = typeof indexRaw === 'string' ? JSON.parse(indexRaw) : indexRaw;
  const actors = readJson(path.join(CACHE, 'actors.json'));

  const notesJs = fs.readFileSync(path.join(CACHE, 'story-notes.js'), 'utf8');
  const nm = notesJs.match(/r=(\{.*\})\}\)\(\)\);/);
  if (nm) fs.writeFileSync(path.join(CACHE, 'notes.json'), JSON.stringify(JSON.parse(nm[1]), null, 2), 'utf8');

  const validStories = index.stories.filter(s => policyCategory(s)).map(s => ({ ...s, cat: policyCategory(s) }));

  // Exclude reruns and duplicate archive copies from candidate events
  const events = validStories.filter(s => s.cat === 'event' || s.cat === 'side');
  const isRerun = s => s.episodes.length && s.episodes.every(e => e.id.startsWith('re_'));
  const eventsNoRerun = events.filter(s => !isRerun(s));

  // Choose album versions vs timeline versions: keep all non-rerun stories for analysis
  const targets = [...validStories.filter(s => s.cat === 'main'), ...eventsNoRerun];
  fs.mkdirSync(path.join(CACHE, 'raw'), { recursive: true });
  console.log('Downloading story docs:', targets.length);

  await pool(targets, 10, async s => {
    const file = path.join(CACHE, 'raw', `${s.id}.json`);
    if (fs.existsSync(file)) return;
    const text = await fetchText(CDN_JSON + s.document);
    const parsed = JSON.parse(text);
    if (parsed.id !== s.id || !Array.isArray(parsed.episodes)) throw new Error('bad doc ' + s.id);
    fs.writeFileSync(file, text, 'utf8');
  });

  // Character details for all catalog characters
  const charsList = readJson(path.join(CACHE, 'catalog', 'chars-list.json')).items;
  const charDetailDir = path.join(CACHE, 'catalog', 'char-details');
  fs.mkdirSync(charDetailDir, { recursive: true });
  console.log('Downloading character details:', charsList.length);
  await pool(charsList, 8, async c => {
    await saveCached(path.join(charDetailDir, `${c.id}.json`), `${API}${CHAR_CATALOG}/generic/items?id=${encodeURIComponent(c.id)}&view=detail`);
  });

  // NPC details for all npcs in npcs-list
  const npcList = readJson(path.join(CACHE, 'catalog', 'npcs-list.json')).items;
  const npcDetailDir = path.join(CACHE, 'catalog', 'npc-details');
  fs.mkdirSync(npcDetailDir, { recursive: true });
  console.log('Downloading NPC details:', npcList.length);
  await pool(npcList, 8, async n => {
    await saveCached(path.join(npcDetailDir, `${n.id}.json`), `${API}npcs/generic/items?id=${encodeURIComponent(n.id)}`);
  });

  // Also fetch any npc actor entry not in npcList (via view=detail by id)
  const npcIdsInList = new Set(npcList.map(n => String(n.id)));
  const missingEntries = new Set();
  for (const a of Object.values(actors)) {
    if (a.catalog === 'npcs' && a.entry && !npcIdsInList.has(String(a.entry))) missingEntries.add(String(a.entry));
  }
  console.log('Extra NPC entries from actors.json:', missingEntries.size);
  await pool([...missingEntries], 8, async id => {
    await saveCached(path.join(npcDetailDir, `entry-${id}.json`), `${API}npcs/generic/items?id=${encodeURIComponent(id)}`);
  });

  // Save clean catalog of stories after policy filter for analysis
  fs.writeFileSync(path.join(CACHE, 'clean-stories.json'), JSON.stringify(validStories.map(({ images, ...rest }) => rest), null, 2), 'utf8');
  console.log('All downloads complete.');
}

main().catch(e => { console.error(e); process.exit(1); });
