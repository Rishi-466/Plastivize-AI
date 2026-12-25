// Turns dist/ into a Cloudflare Workers static site in .cloudflare/ (gitignored). See README.md in this folder.
// Cloudflare refuses files over 25 MiB, so bigger ones are stored in parts and worker.js joins them when asked for.
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { extname, join, relative, resolve } from 'node:path';
import { securityHeaders } from './headers.mjs';

// Where it is published. Override for another copy: SITE_HOST=plastivize.example.com WORKER_NAME=... npm run deploy
const HOST = process.env.SITE_HOST || 'plastivize.rishikas.cv';
const ZONE = HOST.split('.').slice(-2).join('.');
const WORKER = process.env.WORKER_NAME || 'plastivize-rishikas';
const root = resolve(import.meta.dirname, '..');
const dist = join(root, 'dist');
const out = join(root, '.cloudflare');
const site = join(out, 'public');
const PART = 24 * 1024 * 1024;
const TYPES = { '.wasm': 'application/wasm', '.onnx': 'application/octet-stream' };
const REVALIDATE = 'public, max-age=0, must-revalidate';
const FOREVER = 'public, max-age=31536000, immutable';

if (!existsSync(join(dist, 'index.html'))) throw new Error('No dist/index.html: build the app first.');
const html = readFileSync(join(dist, 'index.html'), 'utf8');
if (!/["']\/assets\//.test(html)) throw new Error('dist/ was built for a sub-path. Build again without BASE_PATH.');

const headers = securityHeaders(html);


rmSync(out, { recursive: true, force: true });
cpSync(dist, site, { recursive: true });
// public/sitemap.xml and robots.txt name plastivize.rishikas.cv; point them at HOST when publishing elsewhere.
for (const f of ['sitemap.xml', 'robots.txt']) writeFileSync(join(site, f), readFileSync(join(site, f), 'utf8').replaceAll('plastivize.rishikas.cv', HOST));

const big = {};
for (const entry of readdirSync(site, { recursive: true, withFileTypes: true })) {
  const file = join(entry.parentPath, entry.name);
  if (!entry.isFile() || statSync(file).size <= PART) continue;
  const type = TYPES[extname(file)];
  if (!type) throw new Error(`${file} is over 24 MiB: add its content type to TYPES.`);
  const data = readFileSync(file);
  const path = `/${relative(site, file)}`;
  const parts = Math.ceil(data.length / PART);
  for (let i = 0; i < parts; i++) writeFileSync(`${file}.part${i}`, data.subarray(i * PART, (i + 1) * PART));
  rmSync(file);
  big[path] = { parts, size: data.length, type, etag: `"${createHash('sha256').update(data).digest('hex').slice(0, 32)}"`, cache: path.startsWith('/assets/') ? FOREVER : REVALIDATE };
}

// no-transform on pages: stops Cloudflare adding its analytics script to them.
const cacheRule = (dir, value) => `\n/${dir}/*\n  ! Cache-Control\n  Cache-Control: ${value}\n`;
const dirs = readdirSync(site, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
writeFileSync(join(site, '_headers'), `/*\n  Cache-Control: ${REVALIDATE}, no-transform\n`
  + Object.entries(headers).map(([k, v]) => `  ${k}: ${v}\n`).join('')
  + dirs.map(d => cacheRule(d, d === 'assets' ? FOREVER : REVALIDATE)).join(''));

writeFileSync(join(out, 'big.json'), JSON.stringify(big));
writeFileSync(join(out, 'headers.json'), JSON.stringify(headers));
cpSync(join(import.meta.dirname, 'worker.js'), join(out, 'worker.js'));
cpSync(join(import.meta.dirname, 'routes.js'), join(out, 'routes.js'));
writeFileSync(join(out, 'wrangler.json'), JSON.stringify({
  name: WORKER,
  main: 'worker.js',
  compatibility_date: '2026-12-01',
  workers_dev: true,
  preview_urls: false,
  send_metrics: false,
  routes: [{ pattern: `${HOST}/*`, zone_name: ZONE }],
  assets: { directory: './public', binding: 'ASSETS', not_found_handling: 'none', run_worker_first: ['/api/*', ...Object.keys(big)] },
}, null, 2));
console.log(`.cloudflare/ is ready for ${HOST} (Worker ${WORKER}). Split files: ${Object.keys(big).join(', ') || 'none'}`);
