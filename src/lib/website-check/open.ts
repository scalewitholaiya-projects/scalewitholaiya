// Opens one page that a visitor typed in. Because anyone can type anything, it only ever connects to
// public websites: every address is looked up and checked at the moment of connecting, after each redirect too.
import { lookup as dnsLookup } from 'node:dns';
import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { BlockList, isIP, type LookupFunction } from 'node:net';
import { createBrotliDecompress, createGunzip, createInflate } from 'node:zlib';

const MAX_BYTES = 2_000_000;
const MAX_REDIRECTS = 5;
const TIME = 12_000;

const inside = new BlockList();
for (const [address, bits] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4]] as const) inside.addSubnet(address, bits, 'ipv4');
const open6 = new BlockList();
open6.addSubnet('2000::', 3, 'ipv6');
const inside6 = new BlockList();
for (const [address, bits] of [['2001::', 23], ['2001:db8::', 32], ['2002::', 16], ['3fff::', 20]] as const) inside6.addSubnet(address, bits, 'ipv6');

/** True for an address out on the internet. Anything private, local or reserved is refused. */
export function isPublic(address: string): boolean {
  if (isIP(address) === 4) return !inside.check(address, 'ipv4');
  return isIP(address) === 6 && open6.check(address, 'ipv6') && !inside6.check(address, 'ipv6');
}

/** Tidies what someone typed into a web address, or returns null. */
export function readAddress(typed: string): URL | null {
  const text = typed.trim();
  if (!text || text.length > 300 || /\s/.test(text)) return null;
  let url: URL;
  try { url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`); } catch { return null; }
  return allowed(url) ? url : null;
}
const allowed = (url: URL) => (url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password && !url.port
  && !isIP(url.hostname.replace(/^\[|\]$/g, '')) && /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+(?!local$|internal$|localhost$|lan$|home$|corp$)[a-z][a-z0-9-]*[a-z0-9]$/i.test(url.hostname);

export type Problem = 'not-found' | 'no-answer' | 'refused' | 'not-a-page';
export class CouldNotOpen extends Error {
  why: Problem;
  constructor(why: Problem) { super(why); this.why = why; }
}
export interface Opened { url: URL; html: string; ms: number }

/** Only the tests change these, to use a website on their own computer. */
export interface Ways { allow?: (address: string) => boolean; ok?: (url: URL) => boolean; time?: number }

function get(url: URL, ways: Ways, signal: AbortSignal): Promise<{ status: number; to?: string; html: string; type: string; ms: number }> {
  const allow = ways.allow ?? isPublic;
  const lookup: LookupFunction = (host, options, done) => dnsLookup(host, { ...options, all: true }, (error, found) => {
    if (error) return done(error, '', 0);
    const good = found.filter((f) => allow(f.address));
    // One private address among them is enough to refuse.
    if (!good.length || good.length !== found.length) return done(Object.assign(new Error('refused'), { code: 'ENOTPUBLIC' }), '', 0);
    return (options as { all?: boolean }).all ? (done as unknown as (e: null, a: typeof good) => void)(null, good) : done(null, good[0].address, good[0].family);
  });
  return new Promise((resolve, reject) => {
    const began = Date.now();
    const request = (url.protocol === 'https:' ? httpsRequest : httpRequest)(url, {
      lookup, signal, agent: false,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; WebsiteCheck/1.0)', Accept: 'text/html,application/xhtml+xml', 'Accept-Language': 'en', 'Accept-Encoding': 'gzip, br' },
    }, (response) => {
      const ms = Date.now() - began;
      const status = response.statusCode ?? 0;
      const type = String(response.headers['content-type'] ?? '');
      if (status >= 300 && status < 400 && response.headers.location) { response.destroy(); return resolve({ status, to: response.headers.location, html: '', type, ms }); }
      const packed = String(response.headers['content-encoding'] ?? '').toLowerCase();
      const unpack = packed === 'gzip' ? createGunzip() : packed === 'br' ? createBrotliDecompress() : packed === 'deflate' ? createInflate() : null;
      const body = unpack ? response.pipe(unpack) : response;
      const parts: Buffer[] = [];
      let size = 0;
      const finish = () => resolve({ status, html: Buffer.concat(parts).toString('utf8'), type, ms });
      body.on('data', (part: Buffer) => {
        if (size >= MAX_BYTES) return;
        parts.push(part);
        size += part.length;
        // A page this long has told us enough.
        if (size >= MAX_BYTES) { finish(); response.destroy(); unpack?.destroy(); }
      });
      body.on('end', finish);
      body.on('error', reject);
      response.on('error', reject);
      response.on('aborted', () => reject(new Error('cut off')));
    });
    request.on('error', reject);
    request.end();
  });
}

/** Opens the page, following redirects. Uses http only when https doesn't answer. */
export async function openPage(address: URL, ways: Ways = {}): Promise<Opened> {
  const signal = AbortSignal.timeout(ways.time ?? TIME);
  const follow = async (start: URL): Promise<Opened> => {
    let url = start;
    for (let i = 0; i <= MAX_REDIRECTS; i++) {
      if (!(ways.ok ?? allowed)(url)) throw new CouldNotOpen('refused');
      const got = await get(url, ways, signal);
      if (got.to) { try { url = new URL(got.to, url); } catch { throw new CouldNotOpen('no-answer'); } continue; }
      if (got.status === 404 || got.status === 410) throw new CouldNotOpen('not-found');
      if (got.status === 401 || got.status === 403 || got.status === 429 || got.status === 503) throw new CouldNotOpen('refused');
      if (got.status >= 400 || got.status < 200) throw new CouldNotOpen('no-answer');
      if (got.type && !/html/i.test(got.type)) throw new CouldNotOpen('not-a-page');
      return { url, html: got.html, ms: got.ms };
    }
    throw new CouldNotOpen('no-answer');
  };
  const why = (error: unknown): CouldNotOpen => {
    if (error instanceof CouldNotOpen) return error;
    const code = (error as { code?: string })?.code;
    return new CouldNotOpen(code === 'ENOTFOUND' ? 'not-found' : code === 'ENOTPUBLIC' ? 'refused' : 'no-answer');
  };
  try { return await follow(address); } catch (error) {
    const first = why(error);
    if (address.protocol !== 'https:' || first.why !== 'no-answer' || signal.aborted) throw first;
    const plain = new URL(address);
    plain.protocol = 'http:';
    try { return await follow(plain); } catch { throw first; }
  }
}
