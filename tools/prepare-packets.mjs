import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const CACHE = path.join(ROOT, '.cache');
const PACKET_DIR = path.join(CACHE, 'packets');
fs.mkdirSync(PACKET_DIR, { recursive: true });

const indexRaw = JSON.parse(fs.readFileSync(path.join(CACHE, 'index-full.json'), 'utf8'));
const index = typeof indexRaw === 'string' ? JSON.parse(indexRaw) : indexRaw;
const storyMeta = new Map(index.stories.map(s => [s.id, s]));
const spine = JSON.parse(fs.readFileSync(path.join(CACHE, 'spine.json'), 'utf8'));

function cleanText(t) { return (t || '').replace(/\s+/g, ' ').trim(); }

// Continuous global numbers g across the whole node (SCENE 0 .. AFTERWORD end)
function buildBlocks(lines) {
  const blocks = [];
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    const last = blocks[blocks.length - 1];
    if (last && last.spk === l.spk && last.isCg === l.isCg && last.choice === l.choice && last.unvoiced === l.unvoiced && last.speakerType === l.speakerType && last.gEnd + 1 === l.g && last.gEnd - last.gStart < 2) {
      last.gEnd = l.g; last.items.push(l.text);
    } else {
      blocks.push({ gStart: l.g, gEnd: l.g, spk: l.spk, isCg: l.isCg, choice: l.choice, unvoiced: l.unvoiced, items: [l.text] });
    }
  }
  return blocks.map(b => {
    const range = b.gStart === b.gEnd ? `[${b.gStart}]` : `[${b.gStart}-${b.gEnd}]`;
    const tag = (b.isCg ? '[CG]' : '') + (b.choice ? '[选项]' : '') + (b.unvoiced ? '[无配音]' : '');
    return `${range} ${b.spk}${tag}：${b.items.join(' / ')}`;
  }).join('\n');
}

const manifest = [];
for (const node of spine) {
  const flat = [];
  node.sourceIds.forEach(sid => {
    const raw = JSON.parse(fs.readFileSync(path.join(CACHE, 'raw', `${sid}.json`), 'utf8'));
    const meta = storyMeta.get(sid);
    const cgSet = new Set((meta.images || []).slice(0, meta.cgCount || 0));
    raw.episodes.forEach((ep, ei) => flat.push({ sid, epIdx: ei, ep, cgSet }));
  });

  const afEpisodes = [];
  const storyFlat = [];
  for (const item of flat) { if (/af/i.test(item.ep.id)) afEpisodes.push(item); else storyFlat.push(item); }

  const storyScenes = [];
  const used = new Set();
  for (let i = 0; i < storyFlat.length; i++) {
    if (used.has(i)) continue;
    const a = storyFlat[i];
    const base = a.ep.id.replace(/_(s|e)$/, '');
    const group = [a]; used.add(i);
    if (/_(s|e)$/.test(a.ep.id)) {
      for (let j = i + 1; j < storyFlat.length; j++) {
        if (used.has(j)) continue;
        const b = storyFlat[j];
        if (b.ep.id.replace(/_(s|e)$/, '') === base && b.sid === a.sid) { group.push(b); used.add(j); break; }
      }
    }
    storyScenes.push({ group });
  }

  let nextG = 0;
  const manifestScenes = [];
  const out = [];
  out.push(`# NODE ${node.id} | ${node.title} | 类型:${node.kind} | 位置:第${node.placeAfterMain}章后`);
  if (node.reason) out.push(`关联理由: ${node.reason}`);
  if (node.focus) out.push(`提取重点: ${node.focus}`);
  out.push(`正篇场景组数: ${storyScenes.length}，后日谈af小节数: ${afEpisodes.length}。`);
  out.push('行号规则：方括号 [n] 或 [a-b] 是本文件内从0开始一路连续不重置的全局行号（SCENE之间、AFTERWORD都不归零）。keep 里直接照抄这些全局行号！');
  out.push('场景合并规则：cond.scenes 每项默认对应 SCENE si（按顺序0,1,2…）；若要合并相邻 SCENE，写 srcScenes:[2,3] 表示本场景覆盖 SCENE 2 和 3，系统自动按顺序补齐未列出的其余 SCENE（所有 SCENE 必须恰好被覆盖一次）。AFTERWORD_AF 的行也可通过 afterScenes 单独成卡。');
  out.push('重要说明：若 AFTERWORD_AF 含影响下一章因果/设定的重要剧情（换地图、入队离队、任务下达原因、身份揭露等），请写入 afterScenes: [{title, summary, keep}]（keep 直接用 AFTERWORD_AF 的全局行号），会作为正式场景排在正篇末尾，确保下一章接得上！纯补充日常写进 afterword 字符串即可。');
  out.push('');

  storyScenes.forEach(({ group }, si) => {
    const linesMap = [];
    for (const it of group) {
      for (let li = 0; li < it.ep.lines.length; li++) {
        const l = it.ep.lines[li];
        const text = cleanText(l.text);
        if (!text) continue;
        const spk = l.speaker || (l.speakerType === 'narration' ? '旁白' : '??');
        const isCg = it.cgSet.has(l.bg);
        const unvoiced = !l.voice && l.speakerType !== 'narration' && l.speakerType !== 'commander';
        linesMap.push({ g: nextG++, sid: it.sid, epIdx: it.epIdx, lineIdx: li, spk, text, isCg, choice: !!l.choice, unvoiced, speakerType: l.speakerType || '' });
      }
    }
    const metaNames = group.map(it => cleanText(storyMeta.get(it.sid).episodes[it.epIdx]?.name || ''));
    out.push(`## SCENE ${si} | 标题=${metaNames.join(' + ')} | 全局行号 ${linesMap[0].g}..${linesMap[linesMap.length - 1].g}（共${linesMap.length}行）`);
    out.push(buildBlocks(linesMap));
    out.push('');
    manifestScenes.push({ title: metaNames.join(' + '), lines: linesMap.map(({ g, sid, epIdx, lineIdx }) => ({ g, sid, epIdx, lineIdx })) });
  });

  out.push('## AFTERWORD_AF（后日谈/地图后续对话，行号继续全局递增不归零）');
  const afAll = [];
  for (const it of afEpisodes) {
    for (let li = 0; li < it.ep.lines.length; li++) {
      const l = it.ep.lines[li];
      const text = cleanText(l.text);
      if (!text) continue;
      const spk = l.speaker || (l.speakerType === 'narration' ? '旁白' : '??');
      const unvoiced = !l.voice && l.speakerType !== 'narration' && l.speakerType !== 'commander';
      afAll.push({ g: nextG++, sid: it.sid, epIdx: it.epIdx, lineIdx: li, spk, text, isCg: false, choice: !!l.choice, unvoiced, speakerType: l.speakerType || '' });
    }
  }
  if (afAll.length) out.push(buildBlocks(afAll));
  out.push('');

  fs.writeFileSync(path.join(PACKET_DIR, `${node.id}.txt`), out.join('\n'), 'utf8');
  manifest.push({ id: node.id, scenes: manifestScenes, afLines: afAll.map(({ g, sid, epIdx, lineIdx }) => ({ g, sid, epIdx, lineIdx })) });
}

fs.writeFileSync(path.join(CACHE, 'scene-manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
console.log('Global-g packets generated:', manifest.length);
