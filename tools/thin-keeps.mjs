import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const CACHE = path.join(ROOT, '.cache');
const spine = JSON.parse(fs.readFileSync(path.join(CACHE, 'spine.json'), 'utf8'));
const manifestArr = JSON.parse(fs.readFileSync(path.join(CACHE, 'scene-manifest.json'), 'utf8'));
const manifestMap = new Map(manifestArr.map(m => [m.id, m]));
const condDir = path.join(CACHE, 'condensed');

const KEY_TERMS = [
  '女王', '解除剂', 'NIMPH', '侵蚀', '核心', '艾比', '小红帽', '赛莲', '小美人鱼', '利维', '妈妈', '母亲',
  '继承', '背叛', '约定', '名字', '人类', '方舟', '嫡系', '复仇', '杀手', '女王因子', '共生', '星',
  '我不想', '活下去', '相信我', '对不起', '谢谢你', '我喜欢', '爱你', '杀了你', '赢', '朋友', '同伴', '家人'
];

function parseG(str) {
  const out = new Set();
  for (const part of String(str || '').split(',')) {
    const p = part.trim();
    if (!p) continue;
    if (p.includes('-')) {
      const [a, b] = p.split('-').map(Number);
      for (let i = a; i <= b; i++) out.add(i);
    } else out.add(Number(p));
  }
  return [...out].sort((a, b) => a - b);
}

function compressG(gs) {
  const ranges = [];
  for (let i = 0; i < gs.length;) {
    let j = i;
    while (j + 1 < gs.length && gs[j + 1] === gs[j] + 1) j++;
    ranges.push(i === j ? `${gs[i]}` : `${gs[i]}-${gs[j]}`);
    i = j + 1;
  }
  return ranges.join(',');
}

function scoreLine(text, spk) {
  const clean = text.replace(/^[「」\s]+|[「」\s]+$/g, '');
  if (/^[…\s！？!?~～\.、—\-]*$/.test(clean)) return 0.01;
  let s = 1;
  const L = clean.length;
  if (L < 5) s *= 0.18;
  else if (L < 10) s *= 0.5;
  else if (L <= 45) s *= 1.4;
  else if (L <= 75) s *= 1.1;
  else s *= 0.8;
  if (spk === '旁白' || spk === '') s *= 0.48;
  if (spk.includes('CG')) s *= 1.7;
  let bonus = 0;
  for (const k of KEY_TERMS) {
    if (clean.includes(k)) bonus += 0.22;
    if (bonus >= 1.4) break;
  }
  s += bonus;
  if (/^(啊|呃|喂|欸|嗯|唔|哈)[！!啊呃…]*$/.test(clean)) s *= 0.15;
  return s;
}

const rawCache = new Map();
function getRawDoc(sid) {
  if (!rawCache.has(sid)) rawCache.set(sid, JSON.parse(fs.readFileSync(path.join(CACHE, 'raw', `${sid}.json`), 'utf8')));
  return rawCache.get(sid);
}

function computeKeep(allLines, curG, byG, rawCharsInGRange, ratio) {
  if (!curG.length) return null;
  const minG = curG[0], maxG = curG[curG.length - 1];
  const budget = Math.max(60, Math.round(rawCharsInGRange * ratio));
  const items = curG.map(g => {
    const ref = byG.get(g);
    const l = getRawDoc(ref.sid).episodes[ref.epIdx].lines[ref.lineIdx];
    const text = (l.text || '').trim();
    const spk = l.speaker || '';
    return { g, text, spk, score: scoreLine(text, spk), len: text.length, picked: false };
  });

  const estLineLen = 24;
  let numBuckets = Math.max(6, Math.min(items.length, Math.round(budget / estLineLen)));
  const span = maxG - minG + 1;
  const bucketIdx = g => Math.min(numBuckets - 1, Math.floor(((g - minG) / span) * numBuckets));
  const buckets = Array.from({ length: numBuckets }, () => []);
  for (const it of items) buckets[bucketIdx(it.g)].push(it);
  for (const b of buckets) b.sort((x, y) => y.score - x.score);

  let curChars = 0;
  const tryPick = it => {
    if (it.picked) return false;
    if (curChars + it.len > budget * 1.12 && it.g !== minG && it.g !== maxG) return false;
    it.picked = true;
    curChars += it.len;
    return true;
  };
  for (const b of buckets) {
    for (const it of b) {
      if (tryPick(it)) break;
    }
  }
  // second pass for remaining budget
  const rest = items.filter(i => !i.picked).sort((x, y) => (y.score / (y.len + 6)) - (x.score / (x.len + 6)));
  for (const it of rest) {
    if (curChars >= budget) break;
    tryPick(it);
  }
  // guarantee boundary anchors
  const first = items[0], last = items[items.length - 1];
  if (!first.picked) { first.picked = true; curChars += first.len; }
  if (!last.picked) { last.picked = true; curChars += last.len; }
  const out = items.filter(i => i.picked).map(i => i.g);
  return { keep: compressG(out), keptLines: out.length, rawCharsInGRange };
}

const args = process.argv.slice(2);
const onlyIds = args.length ? args : spine.map(n => n.id).filter(id => fs.existsSync(path.join(condDir, `${id}.json`)));
const report = [];

for (const id of onlyIds) {
  const p = path.join(condDir, `${id}.json`);
  if (!fs.existsSync(p)) continue;
  const cond = JSON.parse(fs.readFileSync(p, 'utf8'));
  const spineNode = spine.find(n => n.id === id);
  const mEntry = manifestMap.get(id);
  const mainAll = mEntry.scenes.flatMap(s => s.lines).sort((a, b) => a.g - b.g);
  const afAll = (mEntry.afLines || []).slice().sort((a, b) => a.g - b.g);
  const ratio = id.startsWith('m') && !id.startsWith('m-') ? 0.08 : ((spineNode.tier || 0) === 1 ? 0.09 : 0.075);

  const apply = (items, allLines) => {
    if (!Array.isArray(items) || !items.length) return;
    for (const it of items) {
      const [a, b] = it.gRange;
      const mapLines = allLines.filter(r => r.g >= a && r.g <= b);
      const byG = new Map(mapLines.map(r => [r.g, r]));
      const curG = parseG(it.keep).filter(g => byG.has(g));
      let rc = 0;
      for (const r of mapLines) {
        const l = getRawDoc(r.sid).episodes[r.epIdx].lines[r.lineIdx];
        rc += (l.text || '').trim().length;
      }
      const res = computeKeep(mapLines, curG, byG, rc, ratio);
      if (res) it.keep = res.keep;
    }
  };
  apply(cond.scenes, mainAll);
  apply(cond.afterScenes, afAll);
  fs.writeFileSync(p, JSON.stringify(cond, null, 2), 'utf8');
  report.push(id);
}
console.log('Thinned', report.length, 'files');
