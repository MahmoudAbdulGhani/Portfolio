import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';

const root = new URL('../', import.meta.url);
const pack = new URL('approved-design/asset-pack/', root);
const hash = (data) => createHash('sha256').update(data).digest('hex');
const index = JSON.parse(await readFile(new URL('index.json', pack), 'utf8'));
if (!Array.isArray(index.parts) || index.parts.length > 40 ||
    !index.parts.every((name) => /^part-\d{2}\.bin$/.test(name))) {
  throw new Error('Invalid approved media pack index.');
}
const payload = Buffer.concat(await Promise.all(index.parts.map((name) => readFile(new URL(name, pack)))));
if (hash(payload) !== index.gzipSha256) throw new Error('Approved media pack checksum mismatch.');
const entries = JSON.parse(gunzipSync(payload, { maxOutputLength: 24 * 1024 * 1024 }).toString('utf8'));
if (!Array.isArray(entries) || entries.length !== index.count || entries.length > 400) throw new Error('Invalid approved media count.');
const seen = new Set();
for (const item of entries) {
  if (!/^public\/approved-assets\/(?:[A-Za-z0-9_@.-]+\/)*[A-Za-z0-9_@.-]+$/.test(item.p) ||
      item.p.split('/').some((part) => part === '.' || part === '..') || seen.has(item.p)) {
    throw new Error('Invalid or duplicate approved media path.');
  }
  seen.add(item.p);
  const bytes = Buffer.from(item.data, 'base64');
  if (hash(bytes) !== item.sha256) throw new Error('Approved media entry checksum mismatch.');
  const target = new URL(item.p, root);
  await mkdir(new URL('.', target), { recursive: true });
  await writeFile(target, bytes);
}
console.log(`Restored ${entries.length} approved portfolio media files.`);
