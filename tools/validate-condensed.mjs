import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const CACHE = path.join(ROOT, '.cache');
const spine = JSON.parse(fs.readFileSync(path.join(CACHE, 'spine.json'), 'utf8'));
const manifest = JSON.parse(fs.readFileSync(path.join(CACHE, 'scene-manifest.json'), 'utf8'));
const mMap = new Map(manifest.map(m => [m.id, m]));

function checkKeepG(keep, validGSet, label) {
  if (typeof keep !== 'string') return `keep not string in ${label}`;
  if (!keep.trim()) return null;
  for (const part of keep.split(',')) {
    const p = part.trim(); if (!p) continue;
    const nums = p.split('-').map(s => parseInt(s.trim(), 10));
    if (nums.some(isNaN) || nums.length > 2) return `bad range '${p}' in ${label}`;
    for (let g = nums[0]; g <= (nums[1] ?? nums[0]); g++) {
      if (!validGSet.has(g)) return `g=${g} not in covered range of ${label}`;
    }
  }
  return null;
}
function checkPartition(ranges, expectedGs, label) {
  const all = ranges.flat();
  const expSet = new Set(expectedGs);
  const gotSet = new Set(all);
  if (expectedGs.some(g => !gotSet.has(g))) {
    const missing = expectedGs.filter(g => !gotSet.has(g)).slice(0, 8);
    return `${label} partition mismatch (expected ${expectedGs.length} lines, got ${all.length}, missing sample [${missing.join(',')}])`;
  }
  return null;
}

const args = process.argv.slice(2);
const targets = args.length ? spine.filter(n => args.includes(n.id)) : spine;
let checked = 0, errors = 0;

for (const n of targets) {
  const p = path.join(CACHE, 'condensed', `${n.id}.json`);
  if (!fs.existsSync(p)) continue;
  checked++;
  let c;
  try { const raw = fs.readFileSync(p, 'utf8'); try { c = JSON.parse(raw); } catch { c = Function('return (' + raw + ')')(); } } catch (e) { console.error(n.id + ': parse error ' + e.message); errors++; continue; }
  const m = mMap.get(n.id);
  const mainAll = m.scenes.flatMap(s => s.lines).sort((a, b) => a.g - b.g);
  const afAll = (m.afLines || []).slice().sort((a, b) => a.g - b.g);

  if (!c.intro || c.intro.length < 30) { console.error(`${n.id}: intro missing/short`); errors++; }
  if (!Array.isArray(c.scenes)) { console.error(`${n.id}: scenes not array`); errors++; continue; }

  // Auto-route items between scenes and afterScenes by their keep g membership + sort in narrative order
  const mainGSet = new Set(mainAll.map(r => r.g));
  const afGSetAll = new Set(afAll.map(r => r.g));
  const itemMedianG = sc => {
    const gs = [];
    for (const p of String(sc.keep || '').split(',')) {
      const t = p.trim(); if (!t) continue;
      const [a, b] = t.split('-').map(Number); gs.push(a, b ?? a);
    }
    return gs.length ? gs.sort((a, b) => a - b)[Math.floor(gs.length / 2)] : 999999;
  };
  if (Array.isArray(c.afterScenes)) {
    const stayAf = [];
    for (const sc of c.afterScenes) {
      const gs = [];
      for (const p of String(sc.keep || '').split(',')) {
        const t = p.trim(); if (!t) continue;
        const [a, b] = t.split('-').map(Number); gs.push(a, b ?? a);
      }
      const inMain = gs.filter(g => mainGSet.has(g)).length;
      if (gs.length && inMain / gs.length > 0.5) c.scenes.push(sc);
      else stayAf.push(sc);
    }
    c.afterScenes = stayAf.sort((a, b) => itemMedianG(a) - itemMedianG(b));
  }
  c.scenes = c.scenes.slice().sort((a, b) => itemMedianG(a) - itemMedianG(b));
  // Fill omitted keeps coverage? Already required by partition check.

  // Auto-fill missing gRange from keep min/max (narrative sequential order)
  function autoFillRanges(items, allLines) {
    if (!items.length) return;
    for (const x of items) delete x.gRange;
    const minMax = items.map(sc => {
      const gs = [];
      for (const p of String(sc.keep || '').split(',')) {
        const t = p.trim(); if (!t) continue;
        const [a, b] = t.split('-').map(Number); gs.push(a, b ?? a);
      }
      return gs.length ? { min: Math.min(...gs), max: Math.max(...gs) } : null;
    });
    // fill null minmax with neighbor
    for (let i = 0; i < minMax.length; i++) {
      if (!minMax[i]) minMax[i] = i > 0 ? { min: minMax[i - 1].max + 1, max: minMax[i - 1].max + 1 } : { min: allLines[0].g, max: allLines[0].g };
    }
    let prevEnd = allLines[0].g - 1;
    for (let i = 0; i < items.length; i++) {
      if (i === items.length - 1) { items[i].gRange = [prevEnd + 1, allLines[allLines.length - 1].g]; }
      else {
        let b = Math.floor((minMax[i].max + minMax[i + 1].min) / 2);
        b = Math.max(minMax[i].max, b);
        b = Math.min(minMax[i + 1].min - 1, b);
        const start = Math.min(prevEnd + 1, minMax[i].min);
        items[i].gRange = [start, Math.max(b, minMax[i].max)]; prevEnd = b;
      }
    }
  }
  autoFillRanges(c.scenes, mainAll);
  autoFillRanges(Array.isArray(c.afterScenes) ? c.afterScenes : [], afAll);
  fs.writeFileSync(p, JSON.stringify(c, null, 2), 'utf8');

  let cursor = 0;
  const lineLists = c.scenes.map(sc => {
    if (Array.isArray(sc.gRange)) return mainAll.filter(r => r.g >= sc.gRange[0] && r.g <= sc.gRange[1]);
    let idxs;
    if (Array.isArray(sc.srcScenes)) { idxs = sc.srcScenes.slice(); cursor = Math.max(...idxs) + 1; }
    else idxs = [cursor++];
    return idxs.flatMap(k => m.scenes[k]?.lines || []);
  });
  const partErr = checkPartition(lineLists.map(list => list.map(r => r.g)), mainAll.map(r => r.g), n.id + ' main');
  if (partErr) { console.error(partErr); errors++; }

  c.scenes.forEach((sc, si) => {
    if (!sc.title || !sc.summary || sc.summary.length < 30) { console.error(`${n.id}: scene[${si}] title/summary missing`); errors++; }
    const gSet = new Set(lineLists[si].map(r => r.g));
    const err = checkKeepG(sc.keep || '', gSet, `${n.id} scene[${si}]`);
    if (err) { console.error(err); errors++; }
  });

  if (typeof c.afterword !== 'string') { console.error(`${n.id}: afterword must be string`); errors++; }
  const afterSc = Array.isArray(c.afterScenes) ? c.afterScenes : [];
  const afLists = afterSc.map((sc, si) => Array.isArray(sc.gRange) ? afAll.filter(r => r.g >= sc.gRange[0] && r.g <= sc.gRange[1]) : (si === afterSc.length - 1 ? afAll : []));
  if (afAll.length && afterSc.length) {
    const pe = checkPartition(afLists.map(l => l.map(r => r.g)), afAll.map(r => r.g), n.id + ' af');
    if (pe) { console.error(pe); errors++; }
  }
  afterSc.forEach((sc, si) => {
    if (!sc.summary || sc.summary.length < 20) { console.error(`${n.id}: afterScenes[${si}] summary too short`); errors++; }
    const gSet = new Set(afLists[si].map(r => r.g));
    const err = checkKeepG(sc.keep || '', gSet, `${n.id} afterScenes[${si}]`);
    if (err) { console.error(err); errors++; }
  });
  if (!Array.isArray(c.hooks)) { console.error(`${n.id}: hooks not array`); errors++; }
  if (c.cast) {
    for (const item of c.cast) {
      if (!Array.isArray(item) || item.length < 3) { console.error(`${n.id}: bad cast item`); errors++; }
    }
  }
}
const doneIds = new Set(fs.readdirSync(path.join(CACHE, 'condensed')).filter(f => f.endsWith('.json')).map(f => f.replace('.json', '')));
const missing = spine.filter(n => !doneIds.has(n.id)).map(n => n.id);
console.log(`Validated ${checked} files. Errors: ${errors}. Total condensed: ${doneIds.size}/75.`);
console.log('Next missing (up to 12):', missing.slice(0, 12).join(', '));
