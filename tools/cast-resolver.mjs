import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const CACHE = path.join(ROOT, '.cache');

export const GENERIC_ICON = 'https://cdnimg-v2.gamekee.com/wiki4.0/nikke/npcs/img/91441f5d3fa0.png';
export const GENERIC_PORTRAIT = 'https://cdnimg-v2.gamekee.com/wiki4.0/nikke/npcs/img/ace0493ef664.png';

const rawActors = JSON.parse(fs.readFileSync(path.join(CACHE, 'actors.json'), 'utf8'));
const rawActorsLower = new Map(Object.keys(rawActors).map(k => [k.toLowerCase(), k]));
const charsList = JSON.parse(fs.readFileSync(path.join(CACHE, 'catalog', 'chars-list.json'), 'utf8')).items;
const npcsList = JSON.parse(fs.readFileSync(path.join(CACHE, 'catalog', 'npcs-list.json'), 'utf8')).items;
const charsById = new Map(charsList.map(c => [String(c.id), c]));
const npcsById = new Map(npcsList.map(n => [String(n.id), n]));

export const charDetailById = new Map();
export const npcDetailById = new Map();
for (const f of fs.readdirSync(path.join(CACHE, 'catalog', 'char-details'))) {
  const d = JSON.parse(fs.readFileSync(path.join(CACHE, 'catalog', 'char-details', f), 'utf8'));
  charDetailById.set(String(d.id), d);
}
for (const f of fs.readdirSync(path.join(CACHE, 'catalog', 'npc-details'))) {
  if (f.startsWith('entry-')) continue;
  const d = JSON.parse(fs.readFileSync(path.join(CACHE, 'catalog', 'npc-details', f), 'utf8'));
  npcDetailById.set(String(d.id), d);
}

const rigsToNpcs = new Map();
for (const item of npcsList) {
  for (const r of item.nikkeStory?.rigs || []) {
    const key = String(r);
    if (!rigsToNpcs.has(key)) rigsToNpcs.set(key, []);
    rigsToNpcs.get(key).push(item);
  }
}

export function npcAvatar(item, detail) {
  const ic = item?.iconUrl || detail?.icon || '';
  return ic && ic !== GENERIC_ICON ? ic : null;
}
export function npcPortraitForRig(detail, rig) {
  if (!detail || !rig || String(rig) === '12730') return null;
  const l = (detail.live2d || []).find(x => String(x.id) === String(rig));
  const p = l?.portrait || null;
  return p && p !== GENERIC_PORTRAIT ? p : null;
}

export const charProfiles = {};
export function getCharProfileById(id) {
  id = String(id);
  if (charProfiles[id]) return charProfiles[id];
  const item = charsById.get(id);
  const detail = charDetailById.get(id);
  if (!item && !detail) return null;
  const name = item?.name || id;
  const sp = detail?.catalogDisplay?.standingPortraits || {};
  charProfiles[id] = {
    kind: 'character', id, name, baseName: name.split('：')[0],
    squad: item?.nikkeSquadName || '', corp: item?.corporation || '',
    bio: item?.description || '',
    avatarUrl: detail?.roster_icon || item?.image || null,
    standingPortraits: sp,
    portraitHdStatic: detail?.media_indexes?.['portrait-hd-static'] || [],
    firstStanding: Object.values(sp)[0] || null
  };
  return charProfiles[id];
}
for (const id of charsById.keys()) getCharProfileById(id);

function charPortrait(a, prof) {
  if (!prof) return null;
  const hd = prof.portraitHdStatic || [];
  const byRig = hd.find(x => x.id === a.rig);
  if (byRig?.path) return byRig.path;
  const byCostume = hd.find(x => String(x.costume_index) === String(a.costume || '00')) || hd[0];
  if (byCostume?.path) return byCostume.path;
  const sp = prof.standingPortraits || {};
  return sp[`${a.source}-${a.costume}`] || sp[`${a.source}-00`] || prof.firstStanding || null;
}

function resolveNpcBinding(itemCandidatesRig, actorKeyLower, epId) {
  const r = itemCandidatesRig || [];
  if (!r.length) return null;
  const s = item => item.nikkeStory?.actors && Object.hasOwn(item.nikkeStory.actors, actorKeyLower);
  let c = r.filter(s);
  if (!c.length && /_op_[lcr]$/.test(actorKeyLower)) {
    const shortKey = actorKeyLower.slice(0, -5);
    c = r.filter(item => item.nikkeStory?.actors && Object.hasOwn(item.nikkeStory.actors, shortKey));
  }
  const cFinal = c.length ? c : r;
  const l = cFinal.filter(item => item.nikkeStory?.actors?.[actorKeyLower]?.includes(epId));
  const u = l.length ? l : (c.length ? c : r);
  const d = u.length === 1 ? u[0] : undefined;
  const f = !d && u[0]?.iconUrl && u.every(x => x.iconUrl === u[0].iconUrl) ? (u.find(x => x.sourceId === r[0]?.sourceId) || u[0]) : undefined;
  return d || f || null;
}

const lineResCache = new Map();
export function resolveActorLine(l, epId) {
  const akey = l.actor || '';
  if (l.speakerType === 'narration' || l.speaker === '旁白') return { kind: 'narration', avatarUrl: null, portraitUrl: null, profileId: null, name: '旁白' };
  const ck = `${epId}|${akey}|${l.speakerType || ''}|${l.speaker || ''}`;
  if (lineResCache.has(ck)) return lineResCache.get(ck);

  let out = { kind: 'npc', avatarUrl: null, portraitUrl: null, profileId: null, name: l.speaker || '' };
  if (l.speakerType === 'commander') {
    const prof = charNpcProfileDirect('10');
    out = { kind: 'commander', avatarUrl: prof.avatarUrl, portraitUrl: prof.portraitUrl, profileId: '10', name: l.speaker || '指挥官' };
  } else if (akey) {
    const realKey = rawActors[akey] ? akey : rawActorsLower.get(akey.toLowerCase());
    const a = realKey ? rawActors[realKey] : null;
    if (a && a.catalog === 'character') {
      const prof = getCharProfileById(a.entry);
      out = { kind: 'character', avatarUrl: prof?.avatarUrl || null, portraitUrl: charPortrait(a, prof), profileId: prof?.id || null, name: prof?.name || l.speaker || '' };
    } else if (a && a.catalog === 'npcs') {
      if (a.rig === '12730') {
        // Placeholder/no-standee actor; try binding to real NPC via episode map
        const bound = resolveNpcBinding(rigsToNpcs.get('12730'), realKey.toLowerCase(), epId);
        if (bound) {
          const bd = npcDetailById.get(String(bound.id));
          out = { kind: 'npc', avatarUrl: npcAvatar(bound, bd), portraitUrl: null, profileId: String(bound.id), name: bound.name };
          if (!out.avatarUrl) out.profileId = null;
        }
        // else keep null portrait (voice-only / unknown)
      } else {
        let item = a.entry ? npcsById.get(String(a.entry)) : null;
        if (!item || (item.iconUrl === GENERIC_ICON)) {
          item = resolveNpcBinding(rigsToNpcs.get(String(a.rig)), realKey.toLowerCase(), epId) || item;
        }
        const detail = item ? npcDetailById.get(String(item.id)) : (a.entry ? npcDetailById.get(String(a.entry)) : null);
        let portrait = npcPortraitForRig(detail, a.rig) || (detail?.portrait !== GENERIC_PORTRAIT ? detail?.portrait : null);
        if (!portrait && detail) portrait = npcPortraitForRig(detail, detail?.live2d?.[0]?.id);
        out = { kind: 'npc', avatarUrl: npcAvatar(item, detail), portraitUrl: portrait, profileId: item ? String(item.id) : null, name: item?.name || l.speaker || '' };
      }
    }
  }
  lineResCache.set(ck, out);
  return out;
}

function charNpcProfileDirect(id) {
  const d = npcDetailById.get(String(id));
  const item = npcsById.get(String(id));
  return { avatarUrl: npcAvatar(item, d), portraitUrl: d?.portrait || null };
}

// Build global speaker -> best avatar & portrait table by voting across downloaded docs
export const speakerBestVisual = {};
const votes = {}; // speaker -> { av: {url:cnt}, port: {url:cnt}, count }

export function buildSpeakerVisuals() {
  const rawDir = path.join(CACHE, 'raw');
  for (const f of fs.readdirSync(rawDir)) {
    if (!f.endsWith('.json')) continue;
    const doc = JSON.parse(fs.readFileSync(path.join(rawDir, f), 'utf8'));
    for (const ep of doc.episodes) {
      for (const l of ep.lines) {
        const spk = (l.speaker || '').trim();
        if (!spk || spk === '旁白' || l.speakerType === 'narration') continue;
        const r = resolveActorLine(l, ep.id);
        if (!votes[spk]) votes[spk] = { av: {}, port: {}, cnt: 0 };
        const v = votes[spk];
        v.cnt++;
        if (r.avatarUrl) v.av[r.avatarUrl] = (v.av[r.avatarUrl] || 0) + 1;
        if (r.portraitUrl) v.port[r.portraitUrl] = (v.port[r.portraitUrl] || 0) + 1;
      }
    }
  }
  const pickTop = obj => Object.entries(obj).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  for (const [spk, v] of Object.entries(votes)) {
    speakerBestVisual[spk] = { avatarUrl: pickTop(v.av), portraitUrl: pickTop(v.port), count: v.cnt };
  }
}

buildSpeakerVisuals();

export function visualForLine(l, epId) {
  const r = resolveActorLine(l, epId);
  const spk = (l.speaker || '').trim();
  const isNarr = r.kind === 'narration';
  if (isNarr) return { speaker: '旁白', avatarUrl: null, portraitUrl: null, kind: 'narration', profileId: null };
  const best = speakerBestVisual[spk];
  let avatarUrl = r.avatarUrl || best?.avatarUrl || null;
  let portraitUrl = r.portraitUrl || best?.portraitUrl || null;
  // Combined speaker labels like 布兰儿&诺亚尔 fallback to first person's avatar
  if (!avatarUrl && spk.includes('&')) {
    const first = spk.split('&')[0].trim();
    const fb = speakerBestVisual[first];
    if (fb?.avatarUrl) avatarUrl = fb.avatarUrl;
  }
  const kind = l.speakerType === 'commander' ? 'commander' : (r.kind === 'character' ? 'character' : 'npc');
  return { speaker: l.speaker || '??', avatarUrl, portraitUrl, kind, profileId: r.profileId || null };
}
