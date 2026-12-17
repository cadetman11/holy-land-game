#!/usr/bin/env bun
'use strict';
/* Write site-manifest.json: every local file the web game needs, with its raw SHA-256.
   The launcher uses it to download only new or changed files. It reads the same static tags and
   url(...) references that the launcher's copySite follows (including the assetManifest template). */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const origin = 'https://site.invalid';
const base = new URL(origin + '/');
const TAG = /<(script|img|audio|video|source|link)\b[^>]*>/gi;
const URL_RE = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^"'()\s]+))\s*\)/gi;

function linksIn(text, kind) {
  const wanted = [];
  if (kind !== '.css') {
    for (const tag of text.matchAll(TAG)) {
      const rel = /\brel\s*=\s*["']?([a-z- ]+)/i.exec(tag[0])?.[1] || '';
      if (tag[1].toLowerCase() === 'link' && !/stylesheet|icon|preload|manifest/i.test(rel)) continue;
      const link = /\b(?:src|href)\s*=\s*(["'])(.*?)\1/i.exec(tag[0])?.[2];
      if (link) wanted.push(link);
    }
  }
  for (const m of text.matchAll(URL_RE)) wanted.push(m[1] ?? m[2] ?? m[3]);
  return wanted;
}

function localPath(url) {
  if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return null;
  let name = decodeURIComponent(url.pathname.slice(base.pathname.length));
  if (!name || name.endsWith('/')) name += 'index.html';
  return name;
}

const files = new Map();
const queue = ['index.html'];
const seen = new Set();
for (const start of queue) seen.add(start);
while (queue.length) {
  const name = queue.shift();
  const full = path.resolve(root, name);
  if (!full.startsWith(root + path.sep) && full !== root) throw new Error(`Unsafe site path: ${name}`);
  if (!fs.existsSync(full) || !fs.statSync(full).isFile()) throw new Error(`Missing site file: ${name}`);
  const body = fs.readFileSync(full);
  files.set(name, crypto.createHash('sha256').update(body).digest('hex'));
  const kind = path.extname(name).toLowerCase();
  if (kind !== '.html' && kind !== '.htm' && kind !== '.css') continue;
  const from = new URL(name.split('/').map(encodeURIComponent).join('/'), base);
  for (const link of new Set(linksIn(body.toString('utf8'), kind))) {
    if (/^(data:|blob:|#|javascript:)/i.test(link)) continue;
    let url;
    try { url = new URL(link, from); } catch { continue; }
    if (url.protocol !== 'https:' && url.protocol !== 'http:') continue;
    url.hash = '';
    const target = localPath(url);
    if (!target || seen.has(target)) continue;
    seen.add(target);
    queue.push(target);
  }
}

const names = [...files.keys()].sort();
const sorted = {};
const digest = crypto.createHash('sha256');
for (const name of names) {
  sorted[name] = files.get(name);
  digest.update(name + '\0' + sorted[name] + '\n');
}
const manifest = { version: digest.digest('hex').slice(0, 16), files: sorted };
fs.writeFileSync(path.join(root, 'site-manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`site-manifest.json: ${names.length} files, version ${manifest.version}`);
