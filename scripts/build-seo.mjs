#!/usr/bin/env node
// SEO/KEO step of `npm run build`, after `astro build`, works on dist/:
//   - sitemap.xml from every page that is not noindex; <loc> is the canonical URL, <lastmod> the date of the last git
//     commit of the page source or its data file (today when it has uncommitted changes). In a shallow clone (CI)
//     there is no history: the date from the committed public/sitemap.xml is kept. The file is also written to
//     public/, because the IndexNow workflow reads it from the repo: commit it.
//   - gates: every JSON-LD block parses, every indexable page has the right canonical, exactly one IndexNow key file
//     <32 hex>.txt that contains only its key, llms.txt states the prices from offer.json and both founders, and the
//     content rules of /stempelkarten.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const SITEMAP = path.join(ROOT, 'public', 'sitemap.xml');
const BASE = 'https://bartolucci-digital.de/';
const fail = (msg) => { console.error('build-seo: ' + msg); process.exit(1); };
const today = new Date().toISOString().slice(0, 10);
const git = (...args) => { try { return execFileSync('git', args, {cwd: ROOT, encoding: 'utf8'}).trim(); } catch { return ''; } };
const hasHistory = git('rev-parse', '--is-shallow-repository') === 'false';
const committed = new Map([...fs.readFileSync(SITEMAP, 'utf8').matchAll(/<loc>(.+?)<\/loc>\s*<lastmod>(.+?)<\/lastmod>/g)].map((m) => [m[1], m[2]]));
const lastmod = (loc, name) => {
  if (!hasHistory) return committed.get(loc) || today;
  const src = [`src/pages/${name}.astro`, `public/data/${name === 'index' ? 'offer' : name}.json`];
  return (git('status', '--porcelain', '--', ...src) ? '' : git('log', '-1', '--format=%cs', '--', ...src)) || today;
};

const urls = [];
for (const file of fs.readdirSync(DIST, {recursive: true}).filter((f) => f.endsWith('.html'))) {
  const name = file.slice(0, -5).replace(/\\/g, '/');
  const html = fs.readFileSync(path.join(DIST, file), 'utf8');
  const noindex = /<meta name="robots" content="[^"]*noindex/.test(html);
  const canonical = (/<link rel="canonical" href="([^"]+)">/.exec(html) || [])[1];
  if (!noindex && canonical !== BASE + (name === 'index' ? '' : name)) fail(`${file}: canonical is ${canonical}, check the path prop`);
  for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(json); } catch (e) { fail(`${file}: JSON-LD does not parse: ${e.message}`); }
  }
  // binding content rules (owner, 16.11.2026): no prices, no Apple Wallet promise, no "von Hand gebaut"
  const text = html.replace(/<c2pa:manifest>[^<]*/g, '');
  if (name === 'stempelkarten' && /\d\s?(&nbsp;)?€|Apple Wallet|von Hand gebaut/i.test(text)) fail('price, Apple Wallet or "von Hand gebaut" on /stempelkarten');
  if (!noindex) urls.push({loc: canonical, lastmod: lastmod(canonical, name)});
}

urls.sort((a, b) => (a.loc === BASE ? -1 : b.loc === BASE ? 1 : a.loc.localeCompare(b.loc)));
const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
  + urls.map((u) => `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n  </url>\n`).join('') + '</urlset>\n';
for (const f of [SITEMAP, path.join(DIST, 'sitemap.xml')]) fs.writeFileSync(f, xml);

const keys = fs.readdirSync(DIST).filter((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (keys.length !== 1) fail(`expected exactly one IndexNow key file, found ${keys.length}`);
if (fs.readFileSync(path.join(DIST, keys[0]), 'utf8').trim() !== keys[0].slice(0, 32)) fail(`${keys[0]} must contain only its key`);

const llms = fs.readFileSync(path.join(DIST, 'llms.txt'), 'utf8');
const offer = JSON.parse(fs.readFileSync(path.join(DIST, 'data', 'offer.json'), 'utf8'));
const company = JSON.parse(fs.readFileSync(path.join(DIST, 'data', 'company.json'), 'utf8'));
const eur = (n) => n.toLocaleString('de-DE') + ' €';
for (const s of [eur(offer.launchPrice), eur(offer.regularPrice), eur(offer.carePrice), eur(offer.roundPrice), company.email, ...company.founders.map((f) => f.name)]) {
  if (!llms.includes(s)) fail(`llms.txt does not contain "${s}" (keep it in line with offer.json / site.ts)`);
}
console.log(`build-seo: sitemap ${urls.length} URL(s) [${urls.map((u) => u.loc + ' ' + u.lastmod).join(', ')}], JSON-LD parse ok, key ${keys[0]}`);
