// Split a URL into its parts with the WHATWG URL parser. Parsing only: nothing is requested.

export interface ParsedUrl {
  href: string;
  protocol: string;
  origin: string;
  username: string;
  password: string;
  hostname: string;
  port: string;
  defaultPort: string;
  pathname: string;
  segments: string[];
  search: string;
  params: [string, string][];
  hash: string;
  /** true when "https://" was added because the input had no scheme */
  assumed: boolean;
}

const DEFAULT_PORTS: Record<string, string> = { 'http:': '80', 'https:': '443', 'ws:': '80', 'wss:': '443', 'ftp:': '21' };

const safeDecode = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };

export function parseUrl(input: string): ParsedUrl | { error: string } {
  let t = input.trim();
  if (!t) return { error: 'Enter a URL.' };
  if (/\s/.test(t)) return { error: 'A URL cannot contain spaces. Encode them as %20.' };
  // "example.com/a" and "localhost:3000" have no scheme (the latter only looks like one).
  const assumed = !/^[a-z][a-z\d+.-]*:/i.test(t) || /^[^/:]+:\d+(?:[/?#]|$)/.test(t);
  if (assumed) t = `https://${t.replace(/^\/\//, '')}`;
  let u: URL;
  try { u = new URL(t); } catch { return { error: 'This doesn’t look like a valid URL.' }; }
  return {
    href: u.href,
    protocol: u.protocol,
    origin: u.origin === 'null' ? '' : u.origin,
    username: safeDecode(u.username),
    password: safeDecode(u.password),
    hostname: u.hostname,
    port: u.port,
    defaultPort: DEFAULT_PORTS[u.protocol] ?? '',
    pathname: u.pathname,
    segments: u.pathname.split('/').filter(Boolean).map(safeDecode),
    search: u.search,
    params: [...u.searchParams],
    hash: u.hash,
    assumed,
  };
}
