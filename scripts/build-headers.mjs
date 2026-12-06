#!/usr/bin/env node
// Writes dist/_headers (Cloudflare) with a strict CSP. The only inline scripts are the boot
// script in BaseLayout.astro (mode + theme before first paint) and the mobile body script in index.astro; their SHA-256 hashes are whitelisted here so script-src stays
// 'self' + those hashes. Re-run after changing an inline script: `npm run build`.
// Caching (v15): /assets, /vendor, /data are referenced with ?v=<content hash> (build-version.mjs) and are
// immutable for a year; the pages themselves are no-cache, so a deploy is visible on the next load.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUB = path.join(ROOT, 'dist');

const hashes = new Set();
const pages = fs.readdirSync(PUB, {recursive: true}).filter((f) => f.endsWith('.html')).map((f) => f.replace(/\\/g, '/')).sort();
for (const file of pages) {
  // v19: hash the LF form, which is what the deploy serves (v18.1 hashed a CRLF working copy, the scripts were refused);
  // scripts/qa-csp.mjs checks the result against the built pages
  const html = fs.readFileSync(path.join(PUB, file), 'utf8').replace(/\r\n/g, '\n');
  const re = /<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) {
    if (/type\s*=\s*["']application\/ld\+json["']/i.test(m[1])) continue; // data block, not executed
    hashes.add("'sha256-" + crypto.createHash('sha256').update(m[2], 'utf8').digest('base64') + "'");
  }
}
const scriptSrc = ["'self'", ...hashes].join(' ');
const csp = [
  "default-src 'self'",
  "img-src 'self' data:",
  "media-src 'self'",
  `script-src ${scriptSrc}`,
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

const headers = `/*
  Content-Security-Policy: ${csp}
  Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: DENY
  Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()
  Cross-Origin-Opener-Policy: same-origin

/fonts/*
  Cache-Control: public, max-age=31536000, immutable

/vendor/*
  Cache-Control: public, max-age=31536000, immutable

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/data/*
  Cache-Control: public, max-age=31536000, immutable

/
  Cache-Control: no-cache

${pages.filter((f) => f !== 'index.html' && f !== '404.html').map((f) => `/${f.slice(0, -5)}
  Cache-Control: no-cache

`).join('')}/*.html
  Cache-Control: no-cache
`;
fs.writeFileSync(path.join(PUB, '_headers'), headers);
console.log(`_headers written, ${hashes.size} inline script hash(es)`);
