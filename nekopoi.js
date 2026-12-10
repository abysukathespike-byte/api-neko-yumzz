#!/usr/bin/env node
/**
 * KUCING - Android API Scraper
 * Creator: SAURUS
 * Base APK: com.kcstream.cing (v25301) / linkpoi.me/neko
 * Saluran: https://whatsapp.com/channel/0029VbDhTC6KLaHjHKXl552C
 */

import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const SALURAN = 'https://whatsapp.com/channel/0029VbDhTC6KLaHjHKXl552C';

const _k = 0x5A;
const _d = (hex) => {
  const buf = Buffer.from(hex, 'hex');
  for (let i = 0; i < buf.length; i++) buf[i] ^= _k;
  return buf.toString('utf8');
};

const API_URL = _d('322e2e2a296075753b2a33743f222a3635283f2e323f3c2835342e333f283c3528363337332e363f292933373b3d33343b2e3335343b343e3e332939352c74393537');
const API_PATH = _d('69696a39393f3b3e3f636b3b6c3b63393e696a3c38626a6e686868683f3e6f6c756d6b38623b393c6969386f6a62396d6f6e696f63683b393e633e633f386d6a3e');
const API_TOKEN = _d('02381d091c310b291003381c196c2a390f17191c166e3514120f162c120f6d0d3e1e1b02033d2a372b0336326d2a6f00190b6e0b006b691d1e3d352d33151d2c1b3f302063026f126c1e032c1f0b18172839691b6b6d0915692b2d162d0c3138346c0303');
const API_SIGNATURE = _d('2a152a363762131e1f1e1d02146f6f133b0335320b621920101c2c0d293c0223321d2c2d0a081e63310d3d200309082f2f2c1b150a3c291f6a1b1038120c381b10230d1d291d19140f132f0b16106d123817382f1c16170d2d1e3d12142d221528031712');
const PROXY_URL = _d('322e2e2a296075752a35332a353374293b2f282f2977696f3c742d3528313f2829743e3f2c75312f3933343d');
const BUILD_CODE = '25301';

async function request(endpoint, params = {}, timeout = 20000) {
  const url = new URL(`${API_PATH}/${endpoint}`.replace(/\/+/g, '/'), API_URL);
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null && val !== '') {
      url.searchParams.set(key, String(val));
    }
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'User-Agent': 'okhttp/4.12.0',
        'Accept': 'application/json',
        'Token': API_TOKEN,
        'AppSignature': API_SIGNATURE,
        'AppBuildCode': BUILD_CODE
      },
      signal: controller.signal
    });
    const text = await res.text();
    let data;
    try { data = JSON.parse(text); }
    catch { throw new Error(`Invalid JSON response (HTTP ${res.status}): ${text.slice(0, 200)}`); }
    if (!res.ok) throw new Error(data?.message || `HTTP ${res.status}`);
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export const recent = () => request('recent');
export const genre = () => request('genre');
export const comingsoon = () => request('comingsoon');
export const listall = () => request('listall');

export async function search(q, page = 1) {
  if (!q) throw new Error('query q is required');
  return request('search', { q, page });
}

export async function searchByGenre(genreName, page = 1) {
  if (!genreName) throw new Error('genre is required');
  return request('searchByGenre', { genre: genreName, page });
}

export async function category(slug, page = 1) {
  if (!slug) throw new Error('slug is required');
  return request('category', { slug, page });
}

export async function all({ letter = '', type = '', page = 1 } = {}) {
  return request('all', { letter, type, page });
}

export async function series(id) {
  if (!id) throw new Error('id is required');
  return request('series', { id });
}

async function httpsGet(targetUrl, headers = {}) {
  const args = ['-sL', '--max-time', '15'];
  for (const [k, v] of Object.entries(headers)) args.push('-H', `${k}: ${v}`);
  args.push(targetUrl);
  const { stdout } = await execFileAsync('curl', args, { maxBuffer: 10 * 1024 * 1024 });
  return { status: 200, body: stdout };
}

function stripHtml(html) {
  if (!html || typeof html !== 'string') return '';
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h[1-6]|li)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;/gi, "'")
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function post(id) {
  if (!id) throw new Error('id is required');
  const data = await request('post', { id });
  if (data?.content) data.content = stripHtml(data.content);
  if (data?.series?.content) data.series.content = stripHtml(data.series.content);
  if (Array.isArray(data?.stream)) {
    const resolved = [];
    for (let i = 0; i < data.stream.length; i++) {
      const embed = data.stream[i]?.link || '';
      if (!embed) { resolved.push(data.stream[i]); continue; }
      if (i > 0) await new Promise((r) => setTimeout(r, 300));
      try {
        const extracted = await extractEmbed(embed);
        resolved.push(`${PROXY_URL}?video=${encodeURIComponent(extracted.mp4)}`);
      } catch (err) {
        resolved.push({ embed, error: err.message });
      }
    }
    data.stream = resolved;
  }
  return data;
}

export async function extractEmbed(embedUrl, retries = 1) {
  if (!embedUrl) throw new Error('embedUrl is required');
  const parsed = new URL(embedUrl);
  const ua = 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';
  const res = await httpsGet(embedUrl, {
    'User-Agent': ua,
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.9',
    'Referer': `${parsed.origin}/`
  });
  const match = res.body.match(/\/pass_md5\/([^/'"]+)\/([^'"]+)/);
  if (!match) {
    if (retries > 0) {
      await new Promise((r) => setTimeout(r, 800));
      return extractEmbed(embedUrl, retries - 1);
    }
    throw new Error('pass_md5 not found in embed page');
  }
  const passUrl = `${parsed.origin}${match[0]}`;
  const token = match[2];
  const passRes = await httpsGet(passUrl, { 'User-Agent': ua, 'Referer': embedUrl });
  const baseMp4 = passRes.body.trim();
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let rnd = '';
  for (let i = 0; i < 10; i++) rnd += chars.charAt(Math.floor(Math.random() * chars.length));
  const expiry = Date.now();
  return {
    embedUrl,
    mp4: `${baseMp4}${rnd}?token=${token}&expiry=${expiry}`,
    referer: `${parsed.origin}/`,
    expiry,
    expiresAt: new Date(expiry).toISOString()
  };
}