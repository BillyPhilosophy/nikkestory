import fs from 'node:fs';
import path from 'node:path';
import { visualForLine, speakerBestVisual } from './cast-resolver.mjs';
import { localAvatar, localPortrait, localBg, flushImageMap } from './img-util.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const CACHE = path.join(ROOT, '.cache');
const RAW_JSON_BASE = 'https://cdnimg-v2.gamekee.com/wiki4.0/nikke/story-reader/v1/';

const spine = JSON.parse(fs.readFileSync(path.join(CACHE, 'spine.json'), 'utf8'));
const manifestArr = JSON.parse(fs.readFileSync(path.join(CACHE, 'scene-manifest.json'), 'utf8'));
const manifestMap = new Map(manifestArr.map(m => [m.id, m]));
const indexRaw = JSON.parse(fs.readFileSync(path.join(CACHE, 'index-full.json'), 'utf8'));
const index = typeof indexRaw === 'string' ? JSON.parse(indexRaw) : indexRaw;
const storyMeta = new Map(index.stories.map(s => [s.id, s]));

const rawDocs = new Map();
function getRawDoc(sid) {
  if (!rawDocs.has(sid)) rawDocs.set(sid, JSON.parse(fs.readFileSync(path.join(CACHE, 'raw', `${sid}.json`), 'utf8')));
  return rawDocs.get(sid);
}

function parseRanges(str, max) {
  if (!str) return [];
  const out = new Set();
  for (const part of String(str).split(',')) {
    const p = part.trim();
    if (!p) continue;
    if (p.includes('-')) {
      const [a, b] = p.split('-').map(s => parseInt(s.trim(), 10));
      if (!isNaN(a) && !isNaN(b)) for (let i = Math.max(0, a); i <= Math.min(max - 1, b); i++) out.add(i);
    } else {
      const n = parseInt(p, 10);
      if (!isNaN(n) && n >= 0 && n < max) out.add(n);
    }
  }
  return [...out].sort((a, b) => a - b);
}

function spkNotNoise(s) {
  return !/系统|广播|通知|电视声|声音|扬声器/.test(s);
}

export function hydrateNode(nodeId, writeFiles = true) {
  const node = spine.find(n => n.id === nodeId);
  if (!node) throw new Error('Unknown node ' + nodeId);
  const condPath = path.join(CACHE, 'condensed', `${nodeId}.json`);
  if (!fs.existsSync(condPath)) return null;
  const condRaw = fs.readFileSync(condPath, 'utf8');
  let cond;
  try { cond = JSON.parse(condRaw); } catch { cond = Function('return (' + condRaw + ')')(); }
  const mEntry = manifestMap.get(node.id);
  const mScenes = mEntry.scenes;
  if (!Array.isArray(cond.scenes)) throw new Error(nodeId + ': scenes must be array');
  const allMainLines = mScenes.flatMap(s => s.lines).sort((a, b) => a.g - b.g);
  const linesByRange = cond.scenes.map((sc, si) => {
    if (Array.isArray(sc.gRange)) {
      const [a, b] = sc.gRange;
      return allMainLines.filter(r => r.g >= a && r.g <= b);
    }
    return null;
  });
  if (linesByRange.every(Boolean)) {
    const allCovered = linesByRange.flat().map(r => r.g).sort((a, b) => a - b);
    const expect = allMainLines.map(r => r.g);
    const covSet = new Set(allCovered); if (expect.some(g => !covSet.has(g))) {
      const missing = expect.filter(g => !allCovered.includes(g));
      throw new Error(nodeId + ': gRange coverage mismatch; missing sample [' + missing.slice(0, 10).join(',') + '] totalMissing=' + missing.length);
    }
  } else {
    // legacy srcScenes or sequential 1:1 fallback
    let cursor = 0;
    cond.scenes.forEach((sc, si) => {
      let idxs;
      if (Array.isArray(sc.srcScenes)) { idxs = sc.srcScenes.slice(); cursor = Math.max(...idxs) + 1; }
      else idxs = [cursor++];
      linesByRange[si] = idxs.flatMap(k => mScenes[k]?.lines || []);
    });
  }

  const chapterSpeakerVis = {};
  for (const sid of node.sourceIds) {
    const raw = getRawDoc(sid);
    for (const ep of raw.episodes) {
      for (const l of ep.lines) {
        const spk = l.speaker;
        if (!spk || spk === '旁白') continue;
        if (!chapterSpeakerVis[spk]) chapterSpeakerVis[spk] = visualForLine(l, ep.id);
      }
    }
  }
  const lookupVis = name => {
    if (chapterSpeakerVis[name]) return chapterSpeakerVis[name];
    if (speakerBestVisual[name]) return speakerBestVisual[name];
    const base = name.split(/[（(：:]/)[0].trim();
    if (chapterSpeakerVis[base]) return chapterSpeakerVis[base];
    return speakerBestVisual[base] || null;
  };

  const bgTracker = {};
  function getBgAt(sid, epIdx, lineIdx) {
    const key = `${sid}|${epIdx}`;
    if (!bgTracker[key]) {
      const ep = getRawDoc(sid).episodes[epIdx];
      const meta = storyMeta.get(sid);
      const cgSet = new Set((meta.images || []).slice(0, meta.cgCount || 0));
      const arr = [];
      let cur = null;
      ep.lines.forEach(l => {
        if (l.clear) cur = null;
        else if (l.bg) cur = l.bg;
        arr.push(cur ? { bg: cur, isCg: cgSet.has(cur) } : { bg: null, isCg: false });
      });
      bgTracker[key] = arr;
    }
    return bgTracker[key][lineIdx] || { bg: null, isCg: false };
  }

  let totalRawLines = 0, keptLineCount = 0, rawChars = 0, keptChars = 0;
  const scenesOut = [];
  const rawOutScenes = [];
  const castVisualMiss = [];

  function buildOneScene(title, summary, keepStr, mapLines, isAfterword) {
    const refByG = new Map(mapLines.map((r, i) => [r.g, { ref: r, local: i }]));
    const keepGs = parseRanges(keepStr, 999999999).filter(g => refByG.has(g)).sort((a, b) => refByG.get(a).local - refByG.get(b).local);
    const keepIdxs = keepGs.map(g => refByG.get(g).local);
    const bgFreq = {};
    const fullRawScene = [];
    mapLines.forEach(ref => {
      const raw = getRawDoc(ref.sid);
      const ep = raw.episodes[ref.epIdx];
      const l = ep.lines[ref.lineIdx];
      const text = (l.text || '').trim();
      totalRawLines++; rawChars += text.length;
      const spk = l.speaker || (l.speakerType === 'narration' ? '旁白' : '');
      const bgInfo = getBgAt(ref.sid, ref.epIdx, ref.lineIdx);
      if (bgInfo.bg) bgFreq[bgInfo.bg] = (bgFreq[bgInfo.bg] || 0) + (bgInfo.isCg ? 3 : 1);
      const v = visualForLine(l, ep.id);
      fullRawScene.push([spk, text, localAvatar(v.avatarUrl), bgInfo.isCg ? localBg(bgInfo.bg) : null, l.speakerType || '']);
    });
    rawOutScenes.push(fullRawScene);

    const keptLines = [];
    let prevCgBg = null;
    for (const idx of keepIdxs) {
      const ref = mapLines[idx];
      const raw = getRawDoc(ref.sid);
      const ep = raw.episodes[ref.epIdx];
      const l = ep.lines[ref.lineIdx];
      const text = (l.text || '').trim();
      if (!text) continue;
      keptLineCount++; keptChars += text.length;
      const v = visualForLine(l, ep.id);
      const bgInfo = getBgAt(ref.sid, ref.epIdx, ref.lineIdx);
      const showCg = !!(bgInfo.isCg && bgInfo.bg && bgInfo.bg !== prevCgBg);
      prevCgBg = bgInfo.isCg ? bgInfo.bg : null;
      keptLines.push({
        speaker: v.speaker, text, speakerType: l.speakerType || '',
        avatar: localAvatar(v.avatarUrl), portrait: localPortrait(v.portraitUrl),
        bg: localBg(bgInfo.bg), isCg: showCg
      });
    }
    const bgBest = Object.entries(bgFreq).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
    const standeeCandidates = {};
    for (const ref of mapLines) {
      const raw = getRawDoc(ref.sid);
      const ep = raw.episodes[ref.epIdx];
      const l = ep.lines[ref.lineIdx];
      if (l.speakerType === 'narration' || !l.speaker) continue;
      const v = visualForLine(l, ep.id);
      if (v.portraitUrl && spkNotNoise(v.speaker)) {
        standeeCandidates[v.speaker] = standeeCandidates[v.speaker] || { count: 0, portrait: localPortrait(v.portraitUrl), avatar: localAvatar(v.avatarUrl) };
        standeeCandidates[v.speaker].count++;
      }
    }
    const standees = Object.entries(standeeCandidates).sort((a, b) => b[1].count - a[1].count).slice(0, 5)
      .map(([name, v]) => ({ name, portrait: v.portrait, avatar: v.avatar }));

    scenesOut.push({
      title: title || '后日谈', summary, bg: localBg(bgBest), standees, lines: keptLines, isAfterword: !!isAfterword
    });
  }

  cond.scenes.forEach((sc, si) => buildOneScene(sc.title, sc.summary, sc.keep || '', linesByRange[si], false));
  const afterSc = Array.isArray(cond.afterScenes) ? cond.afterScenes : [];
  const afAllLines = (mEntry.afLines || []).slice().sort((a, b) => a.g - b.g);
  afterSc.forEach((sc, si) => {
    const mapLines = Array.isArray(sc.gRange) ? afAllLines.filter(r => r.g >= sc.gRange[0] && r.g <= sc.gRange[1]) : afAllLines;
    buildOneScene(sc.title, sc.summary, sc.keep || '', mapLines, true);
  });

  const castCards = (cond.cast || []).map(c => {
    const [name, role, note] = c;
    const vis = lookupVis(name);
    if (vis && !vis.avatarUrl && !vis.portraitUrl) castVisualMiss.push(`${nodeId}:${name}`);
    return {
      name, role, note,
      avatar: vis ? localAvatar(vis.avatarUrl) : null,
      portrait: vis ? localPortrait(vis.portraitUrl) : null
    };
  });
  if (castVisualMiss.length) console.warn('Cast cards with NO visual:', castVisualMiss.join(', '));

  const afRaw = [];
  for (const sid of node.sourceIds) {
    const raw = getRawDoc(sid);
    raw.episodes.forEach(ep => {
      if (!/af/i.test(ep.id)) return;
      afRaw.push(ep.lines.map(l => [l.speaker || (l.speakerType === 'narration' ? '旁白' : ''), (l.text || '').trim()]).filter(x => x[1]));
    });
  }
  const out = {
    id: node.id, seq: node.seq, num: node.num, kind: node.kind, tier: node.tier,
    label: node.label, title: node.title, fullTitle: node.fullTitle || node.title,
    placeAfterMain: node.placeAfterMain, reason: node.reason || '', focus: node.focus || '',
    cover: localBg(storyMeta.get(node.sourceIds[0]).cover),
    intro: cond.intro || '',
    scenes: scenesOut,
    afterword: cond.afterword || '',
    hooks: cond.hooks || [],
    castCards,
    hasRawAf: afRaw.length > 0,
    stats: { rawLines: totalRawLines, keptLines: keptLineCount, scenes: scenesOut.length, rawChars, keptChars }
  };

  if (writeFiles) {
    fs.mkdirSync(path.join(ROOT, 'data/chapters'), { recursive: true });
    fs.mkdirSync(path.join(ROOT, 'data/raw'), { recursive: true });
    fs.writeFileSync(path.join(ROOT, 'data/chapters', `${nodeId}.js`), `window.NIKKE_CHAPTERS=window.NIKKE_CHAPTERS||{};window.NIKKE_CHAPTERS[${JSON.stringify(nodeId)}]=${JSON.stringify(out)};`, 'utf8');
    fs.writeFileSync(path.join(ROOT, 'data/raw', `${nodeId}.js`), `window.NIKKE_RAW=window.NIKKE_RAW||{};window.NIKKE_RAW[${JSON.stringify(nodeId)}]={scenes:${JSON.stringify(rawOutScenes)},af:${JSON.stringify(afRaw)}};`, 'utf8');
  }
  return out;
}

export function hydrateAllAvailable() {
  fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
  let done = 0, missing = 0, errors = [];
  for (const node of spine) {
    try { const r = hydrateNode(node.id, true); if (r) done++; else missing++; }
    catch (e) { errors.push(node.id + ': ' + e.message); }
  }
  flushImageMap();

  const publicSpine = spine.map(n => ({
    id: n.id, seq: n.seq, num: n.num, kind: n.kind, tier: n.tier, label: n.label, title: n.title,
    placeAfterMain: n.placeAfterMain, reason: n.reason || '', focus: n.focus || '', order: n.order,
    ready: fs.existsSync(path.join(ROOT, 'data/chapters', `${n.id}.js`))
  }));
  const excluded = JSON.parse(fs.readFileSync(path.join(CACHE, 'excluded.json'), 'utf8'));
  const speakerAppearances = {}, speakerFirstSeq = {};
  for (const n of spine) {
    const seenHere = new Set();
    for (const sid of n.sourceIds) {
      const raw = getRawDoc(sid);
      for (const ep of raw.episodes) {
        for (const l of ep.lines) {
          if (!l.speaker || l.speaker === '旁白' || l.speakerType === 'narration') continue;
          seenHere.add(l.speaker);
        }
      }
    }
    for (const sp of seenHere) {
      if (!speakerAppearances[sp]) speakerAppearances[sp] = [];
      speakerAppearances[sp].push(n.id);
      if (speakerFirstSeq[sp] === undefined) speakerFirstSeq[sp] = n.seq;
    }
  }
  const speakerIcon = {}, speakerPortrait = {};
  for (const [sp, v] of Object.entries(speakerBestVisual)) {
    if (v.avatarUrl) speakerIcon[sp] = localAvatar(v.avatarUrl);
    if (v.portraitUrl) speakerPortrait[sp] = localPortrait(v.portraitUrl);
  }
  flushImageMap();
  fs.writeFileSync(path.join(ROOT, 'data/meta.js'), "window.NIKKE_META=" + JSON.stringify({ spine: publicSpine, excluded, speakerAppearances, speakerFirstSeq, speakerIcon, speakerPortrait }) + ";", 'utf8');
  return { done, missing, errors };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const res = hydrateAllAvailable();
  console.log('Hydrated nodes:', res.done, 'not yet condensed:', res.missing, 'errors:', res.errors);
}
