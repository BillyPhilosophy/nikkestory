import fs from 'node:fs';
import path from 'node:path';
import { TIER_A_EVENTS, TIER_B_EVENTS, EXCLUDED_GROUPS } from './spine-config.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const CACHE = path.join(ROOT, '.cache');

const indexRaw = JSON.parse(fs.readFileSync(path.join(CACHE, 'index-full.json'), 'utf8'));
const index = typeof indexRaw === 'string' ? JSON.parse(indexRaw) : indexRaw;
const actorsRaw = JSON.parse(fs.readFileSync(path.join(CACHE, 'actors.json'), 'utf8'));
const actorsLower = Object.fromEntries(Object.entries(actorsRaw).map(([k, v]) => [k.toLowerCase(), { ...v, key: k }]));

const charsList = JSON.parse(fs.readFileSync(path.join(CACHE, 'catalog', 'chars-list.json'), 'utf8')).items;
const npcsList = JSON.parse(fs.readFileSync(path.join(CACHE, 'catalog', 'npcs-list.json'), 'utf8')).items;
const charsById = new Map(charsList.map(c => [String(c.id), c]));
const charsBySource = new Map(charsList.map(c => [c.sourceId, c]));
const npcsById = new Map(npcsList.map(n => [String(n.id), n]));

function loadCharDetail(id) {
  const p = path.join(CACHE, 'catalog', 'char-details', `${id}.json`);
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
}
function loadNpcDetail(id) {
  const p = path.join(CACHE, 'catalog', 'npc-details', `${id}.json`);
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
}

// Build resolved actor table keyed by original actor key
export const actorTable = {};
const charProfiles = {}; // entry id -> char profile
const npcProfiles = {}; // entry id -> npc profile

function getCharProfile(a) {
  let item = a.entry ? charsById.get(String(a.entry)) : null;
  if (!item) item = charsBySource.get(a.source);
  const id = item ? String(item.id) : null;
  if (!id) return null;
  if (charProfiles[id]) return charProfiles[id];
  const detail = loadCharDetail(id) || {};
  const sp = detail.catalogDisplay?.standingPortraits || {};
  const icon = detail.roster_icon || item.image || '';
  charProfiles[id] = {
    kind: 'character',
    id,
    name: detail.character?.name || item.name,
    baseName: (detail.character?.name || item.name || '').split('：')[0],
    squad: item.nikkeSquadName || '',
    corp: item.corporation || '',
    grade: item.grade || '',
    bio: item.description || '',
    avatarUrl: icon,
    standingPortraits: sp,
    sourceId: item.sourceId
  };
  return charProfiles[id];
}

function getNpcProfile(a) {
  let item = a.entry ? npcsById.get(String(a.entry)) : null;
  if (!item) item = npcsList.find(n => n.sourceId === a.source);
  const id = item ? String(item.id) : (a.entry ? String(a.entry) : null);
  if (!id) return null;
  const detail = loadNpcDetail(id);
  if (!detail && !item) return null;
  const icon = detail?.icon || item?.iconUrl || '';
  const live2d = detail?.live2d || [];
  // cache base npc info separately from per-rig portrait
  if (!npcProfiles[id]) {
    npcProfiles[id] = {
      kind: 'npc',
      id,
      name: detail?.name || item?.name || '',
      avatarUrl: icon,
      portraitUrl: detail?.portrait || '',
      live2d: live2d.map(l => ({ id: String(l.id), portrait: l.portrait, stem: l.stem }))
    };
  }
  return npcProfiles[id];
}

for (const [k, a] of Object.entries(actorsRaw)) {
  if (a.catalog === 'character') {
    const prof = getCharProfile(a);
    const sp = prof?.standingPortraits || {};
    const portrait = sp[`${a.source}-${a.costume}`] || sp[`${a.source}-00`] || Object.values(sp)[0] || prof?.avatarUrl || null;
    actorTable[k] = {
      key: k, kind: 'character', profileId: prof?.id || null,
      speakerName: prof?.name || a.source,
      avatarUrl: prof?.avatarUrl || null,
      portraitUrl: portrait
    };
  } else {
    const prof = getNpcProfile(a);
    let portrait = null;
    if (a.rig && a.rig !== '12730') {
      const l2d = prof?.live2d?.find(l => l.id === String(a.rig));
      portrait = l2d?.portrait || prof?.portraitUrl || null;
    }
    const avatar = (a.rig === '12730' && (!a.source || a.source.startsWith('npc_'))) ? null : (prof?.avatarUrl || null);
    actorTable[k] = {
      key: k, kind: 'npc', profileId: prof?.id || null,
      speakerName: prof?.name || '',
      avatarUrl: avatar,
      portraitUrl: portrait
    };
  }
}

const NARRATION_ACTORS = new Set(['narration', 'unknown', 'darkness', 'blackbox', 'speaker', '#000000']);
actorTable['commander'] = { ...actorTable['commander'], key: 'commander' };

// Exact resolution strategy of GameKee's nikke-story-bindings (per episode id)
const rigsToNpcs = new Map();
for (const item of npcsList) {
  for (const r of item.nikkeStory?.rigs || []) {
    if (!rigsToNpcs.has(String(r))) rigsToNpcs.set(String(r), []);
    rigsToNpcs.get(String(r)).push(item);
  }
}
const GENERIC_ICON = 'https://cdnimg-v2.gamekee.com/wiki4.0/nikke/npcs/img/91441f5d3fa0.png';

function resolveNpcProfileByItem(item) {
  if (!item) return null;
  return getNpcProfile({ catalog: 'npcs', entry: String(item.id), source: item.sourceId, rig: item.nikkeStory?.rigs?.[0] });
}

function resolveNpcBinding(a, actorKeyLower, epId) {
  if (a.rig === '12730' && !a.source) return null;
  const r = rigsToNpcs.get(String(a.rig)) || [];
  if (!r.length) return null;
  const s = item => item.nikkeStory && item.nikkeStory.actors && Object.hasOwn(item.nikkeStory.actors, actorKeyLower);
  let c = r.filter(s);
  if (!c.length && /_op_[lcr]$/.test(actorKeyLower)) {
    const shortKey = actorKeyLower.slice(0, -5);
    const c2 = r.filter(item => item.nikkeStory?.actors && Object.hasOwn(item.nikkeStory.actors, shortKey));
    if (c2.length) c = c2;
  }
  const cFinal = c.length ? c : r;
  const l = cFinal.filter(item => item.nikkeStory?.actors?.[actorKeyLower]?.includes(epId));
  const u = l.length ? l : (c.length ? c : r);
  const d = u.length === 1 ? u[0] : undefined;
  const f = !d && u[0]?.iconUrl && u.every(x => x.iconUrl === u[0].iconUrl) ? (u.find(x => x.sourceId === a.source) || u[0]) : undefined;
  const p = d || f;
  return p || null;
}

const resolvedLineCache = new Map();
function resolveActorForLine(l, epId) {
  if (l.speakerType === 'narration' || l.speaker === '旁白') return { key: '__narration__', kind: 'narration', avatarUrl: null, portraitUrl: null };
  const cacheKey = `${epId}|${l.actor}|${l.speaker}`;
  if (resolvedLineCache.has(cacheKey)) return resolvedLineCache.get(cacheKey);

  let out = { key: null, kind: 'npc', avatarUrl: null, portraitUrl: null };
  if (l.speakerType === 'commander' || (!l.actor && l.speaker === '指挥官')) {
    out = { ...actorTable['commander'] };
  } else if (l.actor) {
    const lower = l.actor.toLowerCase();
    const a = actorsRaw[l.actor] || actorsRaw[lower];
    const base = actorTable[l.actor] || actorTable[lower];
    if (a && base) {
      out = { ...base };
      if (a.catalog === 'npcs') {
        const item = resolveNpcBinding(a, lower, epId);
        if (item) {
          const prof = resolveNpcProfileByItem(item);
          const icon = item.iconUrl !== GENERIC_ICON ? item.iconUrl : null;
          out = {
            key: l.actor, kind: 'npc', profileId: String(item.id),
            speakerName: item.name,
            avatarUrl: icon || (prof?.avatarUrl !== GENERIC_ICON ? prof?.avatarUrl : null),
            portraitUrl: prof?.portraitUrl || (prof?.live2d?.[0]?.portrait) || null
          };
          if (item.iconUrl === GENERIC_ICON && a.rig === '12730') out.avatarUrl = null;
        } else if (a.rig === '12730') {
          out.portraitUrl = null;
          out.avatarUrl = base.avatarUrl && base.avatarUrl !== GENERIC_ICON ? base.avatarUrl : null;
        }
      }
    }
  }

  // Fallback by exact speaker name for missing avatar/portrait when not narration
  const sname = (l.speaker || '').trim();
  const voiceOnly = /声|广播|系统|通知|扬声器|音响|电视|录音|未知|？？/.test(sname);
  if (!out.avatarUrl && sname && !voiceOnly) {
    const byName = npcsList.find(n => n.name === sname && n.iconUrl && n.iconUrl !== GENERIC_ICON);
    if (byName) {
      const prof = resolveNpcProfileByItem(byName);
      out.avatarUrl = byName.iconUrl;
      if (!out.portraitUrl) out.portraitUrl = prof?.portraitUrl || null;
      if (!out.profileId) out.profileId = String(byName.id);
    }
  }
  if (voiceOnly) out.isVoiceOnly = true;
  resolvedLineCache.set(cacheKey, out);
  return out;
}

// Build ordered spine
const mainStories = index.stories.filter(s => s.category === 'main').sort((a, b) => a.updateOrder - b.updateOrder);
const nodes = [];
for (const m of mainStories) {
  const ch = Number(m.title.match(/第\s*(\d+)\s*章/)[1]);
  nodes.push({
    id: `m${String(ch).padStart(2, '0')}`,
    kind: 'main',
    tier: 0,
    label: `主线第 ${String(ch).padStart(2, '0')} 章`,
    title: m.title.replace(/\s+/g, ' ').replace(/^第 \d+ 章 /, `第${ch}章 `),
    fullTitle: m.title.replace(/\s+/g, ' '),
    sourceIds: [m.id],
    order: m.updateOrder,
    mainCh: ch,
    placeAfterMain: ch
  });
}
for (const ev of [...TIER_A_EVENTS, ...TIER_B_EVENTS]) {
  const tier = TIER_A_EVENTS.includes(ev) ? 1 : 2;
  const node = {
    id: ev.id, kind: tier === 1 ? 'eventA' : 'eventB', tier,
    label: ev.label, title: ev.title,
    sourceIds: ev.sourceIds,
    order: ev.order,
    mainCh: null,
    placeAfterMain: ev.placeAfterMain,
    reason: ev.reason,
    focus: ev.focus || null
  };
  nodes.push(node);
}
nodes.sort((a, b) => a.order - b.order);
nodes.forEach((n, i) => { n.seq = i; n.num = i + 1; });

fs.writeFileSync(path.join(CACHE, 'spine.json'), JSON.stringify(nodes, null, 2), 'utf8');
fs.writeFileSync(path.join(CACHE, 'cast-map.json'), JSON.stringify({ actorTable, charProfiles, npcProfiles }, null, 2), 'utf8');
fs.writeFileSync(path.join(CACHE, 'excluded.json'), JSON.stringify(EXCLUDED_GROUPS, null, 2), 'utf8');

// Verify avatar coverage over all lines in spine
let totalLines = 0, missingAvatarNamed = 0, missingPortraitNamed = 0;
const missingAvSample = new Set(), missingPortSample = new Set();
const allBgUrls = new Set();
for (const n of nodes) {
  for (const sid of n.sourceIds) {
    const raw = JSON.parse(fs.readFileSync(path.join(CACHE, 'raw', `${sid}.json`), 'utf8'));
    for (const ep of raw.episodes) {
      for (const l of ep.lines) {
        totalLines++;
        const r = resolveActorForLine(l, ep.id);
        const isNarr = l.speakerType === 'narration' || l.speaker === '旁白' || (!l.speaker && !l.speakerType);
        if (!isNarr && l.speaker !== '？？？' && !r.isVoiceOnly) {
          if (!r.avatarUrl) { missingAvatarNamed++; missingAvSample.add(`${l.actor}|${l.speaker}|${n.id}`); }
        }
        if (!isNarr && l.actor && !NARRATION_ACTORS.has(l.actor) && !r.isVoiceOnly && !r.portraitUrl) {
          missingPortraitNamed++; missingPortSample.add(`${l.actor}|${l.speaker}|${n.id}`);
        }
      }
    }
  }
}
console.log('spine nodes:', nodes.length, 'total raw lines:', totalLines);
console.log('missing avatar on named non-narr lines:', missingAvatarNamed, [...missingAvSample].slice(0, 15));
console.log('missing portrait on actor lines:', missingPortraitNamed, [...missingPortSample].slice(0, 20));
