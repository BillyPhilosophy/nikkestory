import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileP = promisify(execFile);
const ROOT = path.resolve(import.meta.dirname, '..');
const CACHE = path.join(ROOT, '.cache');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const imageMap = JSON.parse(fs.readFileSync(path.join(CACHE, 'image-url-map.json'), 'utf8'));
const entries = Object.entries(imageMap);

function isValidWebp(file) {
  if (!fs.existsSync(file)) return false;
  const st = fs.statSync(file);
  if (st.size < 100) return false;
  const fd = fs.openSync(file, 'r');
  const buf = Buffer.alloc(4);
  fs.readSync(fd, buf, 0, 4, 0);
  fs.closeSync(fd);
  return buf.toString('ascii') === 'RIFF';
}

async function downloadOne(local, { url, w }) {
  const dest = path.join(ROOT, local);
  if (isValidWebp(dest)) return true;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const fullUrl = `${url}?eo-img.resize=w/${w || 800}&eo-img.format=webp`;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      await execFileP('curl', ['-sL', '--max-time', '60', '-H', `User-Agent: ${UA}`, '-H', 'Referer: https://www.gamekee.com/', '-o', dest, fullUrl], { maxBuffer: 20 * 1024 * 1024 });
      if (isValidWebp(dest)) return true;
    } catch {}
    await new Promise(r => setTimeout(r, 600 * (attempt + 1)));
  }
  console.error('IMG FAIL', local, fullUrl);
  if (fs.existsSync(dest)) fs.unlinkSync(dest);
  return false;
}

async function main() {
  let idx = 0, ok = 0, fail = 0;
  const workers = Array.from({ length: 14 }, async () => {
    while (idx < entries.length) {
      const [local, spec] = entries[idx++];
      const r = await downloadOne(local, spec);
      if (r) ok++; else fail++;
      if ((ok + fail) % 100 === 0 || ok + fail === entries.length) console.log(`images ${ok + fail}/${entries.length} ok=${ok} fail=${fail}`);
    }
  });
  await Promise.all(workers);
  console.log('Done images. ok=', ok, 'fail=', fail, 'total mapped=', entries.length);
}

main().catch(e => { console.error(e); process.exit(1); });
