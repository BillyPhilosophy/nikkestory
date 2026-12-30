import fs from 'node:fs';
import path from 'node:path';
import { speakerBestVisual } from './cast-resolver.mjs';
import { localAvatar, localPortrait, flushImageMap } from './img-util.mjs';
import { FACTIONS, PERSONS } from './persons/core.mjs';
import { PERSONS_EXTRA } from './persons/pilgrims-etc.mjs';
import { PERSONS_ARK } from './persons/ark-squads.mjs';
import { PERSONS_MISC } from './persons/misc-support.mjs';
import { PERSON_PATCHES, PERSONS_EXPAND } from './persons/expansion.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const CACHE = path.join(ROOT, '.cache');
const spine = JSON.parse(fs.readFileSync(path.join(CACHE, 'spine.json'), 'utf8'));
const seqOfNode = Object.fromEntries(spine.map(n => [n.id, n.seq]));

const baseList = [...PERSONS, ...PERSONS_EXTRA, ...PERSONS_ARK, ...PERSONS_MISC];
const patchMap = new Map(PERSON_PATCHES.map(x => [x.id, x]));
const mergedBase = baseList.map(p => {
  const patch = patchMap.get(p.id);
  if (!patch) return p;
  const patchAts = new Set((patch.addStages || []).map(s => s.at));
  const baseStages = patch.stagesOverride ? (patch.newStages || []) : p.stages.filter(s => !patchAts.has(s.at));
  const stages = [...baseStages, ...(patch.stagesOverride ? [] : (patch.addStages || []))];
  const remRel = new Set(patch.removeRelAt || []);
  const baseRels = (p.relations || []).filter(r => !remRel.has(r.at) && (patch.addRelations || []).every(a => !(a.at === r.at && a.to === r.to)));
  const relations = [...baseRels, ...(patch.addRelations || [])];
  const match = [...new Set([...(p.match || []), ...(patch.addMatch || [])])];
  return { ...p, match, stages, relations };
});
const all = [...mergedBase, ...PERSONS_EXPAND];
const byId = new Map();
for (const p of all) {
  if (byId.has(p.id)) throw new Error('Duplicate person id: ' + p.id);
  byId.set(p.id, p);
}

// Progress-gated merge for early "enemy 神罚" card into 玛丽安 unified card
const mergeRules = [
  { fromId: 'modernia_enemy', toId: 'mihara_marian', at: 'm07' }
].map(r => ({ ...r, minSeq: seqOfNode[r.at] ?? 0 }));

const outPersons = [];
const redirects = [];
const dangling = new Set();

for (const p of all) {
  const stages = p.stages.map(s => {
    const seq = seqOfNode[s.at];
    if (seq === undefined) throw new Error(`Unknown stage node ${s.at} on ${p.id}`);
    const visKey = s.visName || p.visName || s.name;
    let vis = speakerBestVisual[visKey];
    if (!vis) {
      const base = (visKey || '').split(/[：:(（]/)[0].trim();
      vis = speakerBestVisual[base];
    }
    return {
      minSeq: seq,
      name: s.name,
      role: s.role,
      org: s.org || '',
      bio: s.bio || '',
      rel: s.rel || '',
      avatar: vis ? localAvatar(vis.avatarUrl) : null,
      portrait: vis ? localPortrait(vis.portraitUrl) : null
    };
  }).sort((a, b) => a.minSeq - b.minSeq);

  const badAt = (p.relations || []).filter(r => seqOfNode[r.at] === undefined);
  if (badAt.length) console.warn(`Invalid relation at on ${p.id}:`, badAt.map(r => r.at).join(','));
  const relations = (p.relations || []).map(r => {
    const targetId = r.to;
    if (!byId.has(targetId)) { dangling.add(`${p.id} -> ${targetId}`); }
    if (seqOfNode[r.at] === undefined) return null;
    return { to: targetId, label: r.label, minSeq: seqOfNode[r.at] };
  }).filter(r => r && byId.has(r.to)).sort((a, b) => a.minSeq - b.minSeq);

  outPersons.push({
    id: p.id, group: p.group, match: p.match || [], stages, relations
  });

  for (const m of p.match || []) {
    redirects.push({ name: m, toId: p.id, minSeq: stages[0]?.minSeq ?? 0 });
  }
}
if (dangling.size) console.warn('Dangling relations skipped:', [...dangling]);

// Build default speaker -> person mapping (first stage names + curated match names)
// For ambiguous speaker names that belong to multiple (e.g. 玛丽安 only on mihara_marian), match is unique except intentional.
const speakerDefault = {};
for (const p of outPersons) {
  for (const n of p.match || []) {
    if (!speakerDefault[n]) speakerDefault[n] = p.id;
  }
}
// Add aliases not in match list if helpful
const extraAliases = { '玛丽安（神罚）': 'mihara_marian' };
Object.assign(speakerDefault, extraAliases);

const result = {
  factions: FACTIONS,
  persons: outPersons,
  speakerDefault,
  redirects, // for speaker name lookups; mergeRules below for card list merging
  mergeRules
};
fs.writeFileSync(path.join(ROOT, 'data/persons.js'), `window.NIKKE_PERSONS=${JSON.stringify(result)};`, 'utf8');
flushImageMap();
console.log('Built persons data:', outPersons.length, 'persons;', redirects.length, 'name mappings.');
