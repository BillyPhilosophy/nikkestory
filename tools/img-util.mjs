import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const CACHE = path.join(ROOT, '.cache');
const RAW_JSON_BASE = 'https://cdnimg-v2.gamekee.com/wiki4.0/nikke/story-reader/v1/';
const MAP_FILE = path.join(CACHE, 'image-url-map.json');

let imageMap = fs.existsSync(MAP_FILE) ? JSON.parse(fs.readFileSync(MAP_FILE, 'utf8')) : {};

export function stemOf(url) {
  const clean = url.split('?')[0];
  const base = clean.slice(clean.lastIndexOf('/') + 1);
  return base.replace(/\.(png|jpe?g|webp)$/i, '');
}
export function localAvatar(url) {
  if (!url) return null;
  const local = `assets/avatars/${stemOf(url)}.webp`;
  imageMap[local] = { url, w: 200 };
  return local;
}
export function localPortrait(url) {
  if (!url) return null;
  const local = `assets/portraits/${stemOf(url)}.webp`;
  imageMap[local] = { url, w: 640 };
  return local;
}
export function localBg(hash) {
  if (!hash) return null;
  const stem = hash.replace(/\.webp$/, '');
  const local = `assets/bgs/${stem}.webp`;
  if (!imageMap[local]) imageMap[local] = { url: RAW_JSON_BASE + stem + '.webp', w: 1280 };
  return local;
}
export function flushImageMap() {
  fs.writeFileSync(MAP_FILE, JSON.stringify(imageMap, null, 2), 'utf8');
}
