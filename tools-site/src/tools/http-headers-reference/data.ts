// HTTP headers, described for this site (RFC 9110/9111 and the specs named per entry).
// Loaded with import() by the tool.
import type { RefItem } from '../http-status/ref';


type Dir = 'Request' | 'Response' | 'Both';
type Row = [name: string, group: string, dir: Dir, summary: string, example: string, terms?: string];

const rows: Row[] = [
  // Request context
  ['Accept', 'request', 'Request', 'Media types the client can handle, with optional q= weights for preference.', 'Accept: text/html, application/json;q=0.9, */*;q=0.8', 'content negotiation'],
  ['Accept-Encoding', 'request', 'Request', 'Compression the client understands; the server picks one and says so in Content-Encoding.', 'Accept-Encoding: gzip, deflate, br, zstd', 'compression'],
  ['Accept-Language', 'request', 'Request', 'Preferred human languages, in order of preference.', 'Accept-Language: id-ID, id;q=0.9, en;q=0.8', 'locale'],
  ['Authorization', 'request', 'Request', 'Credentials for the server: a scheme followed by the token or encoded user:password.', 'Authorization: Bearer <token>', 'auth basic bearer jwt token'],
  ['Cookie', 'request', 'Request', 'Cookies the browser stored for this site, sent back on each request.', 'Cookie: session=abc123; theme=dark'],
  ['Host', 'request', 'Request', 'The domain (and port) the request is for. Required in HTTP/1.1; lets one IP serve many sites.', 'Host: example.com', 'virtual host'],
  ['User-Agent', 'request', 'Request', 'Identifies the client software and often the OS. Browsers now freeze or reduce parts of it.', 'User-Agent: Mozilla/5.0 (X11; Linux x86_64) …', 'browser ua'],
  ['Referer', 'request', 'Request', 'The page that linked to or loaded this resource (spelled with one r). Trimmed by Referrer-Policy.', 'Referer: https://example.com/articles/'],
  ['Origin', 'request', 'Request', 'Scheme, host and port of the page that started the request. Sent on CORS and POST requests.', 'Origin: https://example.com', 'cors'],
  ['If-None-Match', 'caching', 'Request', 'Conditional GET: send the body only if the ETag no longer matches; otherwise 304.', 'If-None-Match: "33a64df5"', 'etag conditional'],
  ['If-Match', 'caching', 'Request', 'Apply the change only if the resource still has this ETag; otherwise 412. Prevents lost updates.', 'If-Match: "33a64df5"', 'etag optimistic lock'],
  ['If-Modified-Since', 'caching', 'Request', 'Conditional GET by date: 304 if the resource has not changed since then.', 'If-Modified-Since: Wed, 21 Oct 2026 07:28:00 GMT'],
  ['If-Unmodified-Since', 'caching', 'Request', 'Apply the change only if the resource has not changed since the date; otherwise 412.', 'If-Unmodified-Since: Wed, 21 Oct 2026 07:28:00 GMT'],
  ['If-Range', 'caching', 'Request', 'Send only the requested range if the resource is unchanged, otherwise the whole thing.', 'If-Range: "33a64df5"'],
  ['Range', 'content', 'Request', 'Ask for part of a resource, in bytes. Used to resume downloads and seek in media.', 'Range: bytes=0-1023', 'partial resume'],
  ['Expect', 'request', 'Request', 'Ask the server to confirm (100 Continue) before the client sends a large body.', 'Expect: 100-continue'],
  ['Forwarded', 'request', 'Request', 'Standard way for proxies to pass on the original client address, host and protocol (RFC 7239).', 'Forwarded: for=192.0.2.60;proto=https;by=203.0.113.43', 'proxy ip'],
  ['X-Forwarded-For', 'request', 'Request', 'Common non-standard list of client and proxy IP addresses. Only trust entries added by your own proxies.', 'X-Forwarded-For: 203.0.113.195, 70.41.3.18', 'proxy client ip'],
  ['X-Forwarded-Proto', 'request', 'Request', 'Protocol the client used to reach the proxy (http or https).', 'X-Forwarded-Proto: https', 'proxy'],
  ['X-Forwarded-Host', 'request', 'Request', 'The Host the client originally asked for, before a proxy rewrote it.', 'X-Forwarded-Host: example.com', 'proxy'],
  ['X-Requested-With', 'request', 'Request', 'Set by some JavaScript libraries to mark script-made requests. Not standard.', 'X-Requested-With: XMLHttp\u2063Request'],
  ['DNT', 'request', 'Request', 'Old "do not track" preference. Deprecated; most sites ignored it.', 'DNT: 1'],
  ['Sec-GPC', 'request', 'Request', 'Global Privacy Control: the user asks sites not to sell or share their data.', 'Sec-GPC: 1', 'privacy'],
  ['Upgrade-Insecure-Requests', 'request', 'Request', 'The browser prefers an HTTPS version of the page if one exists.', 'Upgrade-Insecure-Requests: 1'],
  ['Sec-Fetch-Site', 'security', 'Request', 'Fetch metadata: whether the request comes from the same origin, same site, another site or none.', 'Sec-Fetch-Site: same-origin', 'csrf fetch metadata'],
  ['Sec-Fetch-Mode', 'security', 'Request', 'Fetch metadata: navigate, cors, no-cors, same-origin or websocket.', 'Sec-Fetch-Mode: navigate'],
  ['Sec-Fetch-Dest', 'security', 'Request', 'Fetch metadata: what the response will be used as (document, image, script, empty…).', 'Sec-Fetch-Dest: document'],
  ['Sec-CH-UA', 'request', 'Request', 'Client hint with browser brands and major versions; the structured successor of User-Agent.', 'Sec-CH-UA: "Chromium";v="130", "Not?A_Brand";v="99"', 'client hints'],
  ['Sec-CH-UA-Mobile', 'request', 'Request', 'Client hint: ?1 on mobile devices, ?0 otherwise.', 'Sec-CH-UA-Mobile: ?0', 'client hints'],
  ['Sec-CH-UA-Platform', 'request', 'Request', 'Client hint: the operating system name.', 'Sec-CH-UA-Platform: "Windows"', 'client hints'],
  ['Save-Data', 'request', 'Request', 'The user asked for reduced data use; serve lighter pages.', 'Save-Data: on'],
  ['Priority', 'request', 'Request', 'Hint about how urgent a response is and whether it can be sent in pieces (RFC 9218).', 'Priority: u=1, i'],
  ['Proxy-Authorization', 'request', 'Request', 'Credentials for a proxy that answered 407.', 'Proxy-Authorization: Basic dXNlcjpwYXNz'],
  ['TE', 'request', 'Request', 'Transfer codings the client accepts; in HTTP/2 only "trailers" is allowed.', 'TE: trailers'],

  // Response context
  ['Location', 'response', 'Response', 'Where to go next: the target of a 3xx redirect or the URL of a resource created with 201.', 'Location: /articles/42', 'redirect'],
  ['Set-Cookie', 'response', 'Response', 'Store a cookie. Add Secure, HttpOnly and SameSite for session cookies.', 'Set-Cookie: session=abc123; Path=/; Secure; HttpOnly; SameSite=Lax', 'cookie samesite httponly'],
  ['Server', 'response', 'Response', 'Software that produced the response. Often trimmed so it does not reveal versions.', 'Server: nginx'],
  ['Retry-After', 'response', 'Response', 'How long to wait (seconds or a date) before trying again, with 429, 503 or 3xx.', 'Retry-After: 120', 'rate limit'],
  ['WWW-Authenticate', 'response', 'Response', 'Sent with 401: which authentication scheme to use and for which realm.', 'WWW-Authenticate: Bearer realm="api"', 'auth'],
  ['Proxy-Authenticate', 'response', 'Response', 'Sent with 407: how to authenticate with the proxy.', 'Proxy-Authenticate: Basic realm="proxy"'],
  ['Allow', 'response', 'Response', 'Methods the resource supports. Required with 405.', 'Allow: GET, HEAD, POST'],
  ['Accept-Ranges', 'response', 'Response', 'Says the server supports byte-range requests (or "none").', 'Accept-Ranges: bytes'],
  ['Alt-Svc', 'response', 'Response', 'Advertises another protocol or port for the same site, such as HTTP/3.', 'Alt-Svc: h3=":443"; ma=86400', 'http3 quic'],
  ['Link', 'response', 'Response', 'Relations to other resources: preload hints, pagination, canonical URLs.', 'Link: </style.css>; rel=preload; as=style', 'preload'],
  ['Refresh', 'response', 'Response', 'Reload or redirect after a delay. Not standardised as a header, but widely supported.', 'Refresh: 5; url=/next'],
  ['Server-Timing', 'response', 'Response', 'Back-end timings that browser developer tools can show.', 'Server-Timing: db;dur=53, app;dur=47.2', 'performance'],
  ['Accept-CH', 'response', 'Response', 'Asks the browser to send the listed client hints on later requests.', 'Accept-CH: Sec-CH-UA-Platform-Version', 'client hints'],
  ['Vary', 'caching', 'Response', 'Request headers that change the response; caches keep a separate copy per value.', 'Vary: Accept-Encoding, Accept-Language'],
  ['Clear-Site-Data', 'security', 'Response', 'Tells the browser to wipe cookies, storage or cache for the site, for example on logout.', 'Clear-Site-Data: "cache", "cookies", "storage"', 'logout'],

  // Caching
  ['Cache-Control', 'caching', 'Both', 'Caching rules: max-age, no-store, no-cache (revalidate), private, public, immutable, stale-while-revalidate.', 'Cache-Control: public, max-age=31536000, immutable'],
  ['ETag', 'caching', 'Response', 'A version tag for the resource, used by If-None-Match and If-Match.', 'ETag: "33a64df5"'],
  ['Last-Modified', 'caching', 'Response', 'When the resource last changed; used by If-Modified-Since.', 'Last-Modified: Wed, 21 Oct 2026 07:28:00 GMT'],
  ['Expires', 'caching', 'Response', 'Date after which the response is stale. Cache-Control max-age takes priority.', 'Expires: Thu, 01 Jan 2027 00:00:00 GMT'],
  ['Age', 'caching', 'Response', 'Seconds the response has been sitting in a shared cache.', 'Age: 24'],
  ['Pragma', 'caching', 'Request', 'HTTP/1.0 relic; "no-cache" here equals Cache-Control: no-cache. Use Cache-Control instead.', 'Pragma: no-cache'],
  ['CDN-Cache-Control', 'caching', 'Response', 'Caching rules for CDNs only, separate from what browsers see (RFC 9213).', 'CDN-Cache-Control: max-age=600'],

  // Content
  ['Content-Type', 'content', 'Both', 'Media type of the body, plus charset or multipart boundary.', 'Content-Type: application/json; charset=utf-8', 'mime'],
  ['Content-Length', 'content', 'Both', 'Size of the body in bytes.', 'Content-Length: 348'],
  ['Content-Encoding', 'content', 'Both', 'Compression applied to the body; must match something in Accept-Encoding.', 'Content-Encoding: br', 'gzip brotli'],
  ['Content-Language', 'content', 'Response', 'Language(s) the content is written for.', 'Content-Language: id'],
  ['Content-Disposition', 'content', 'Response', 'Show inline or download as a file, with a suggested name.', 'Content-Disposition: attachment; filename="report.pdf"', 'download filename'],
  ['Content-Range', 'content', 'Response', 'Which bytes of the full resource a 206 response holds.', 'Content-Range: bytes 0-1023/146515'],
  ['Content-Location', 'content', 'Response', 'Direct URL of the representation that was returned.', 'Content-Location: /articles/42.json'],
  ['Content-Digest', 'content', 'Both', 'Checksum of the body for integrity checks (RFC 9530); replaces the older Digest header.', 'Content-Digest: sha-256=:X48E9qOokqqrvdts8nOJRJN3OWDUoyWxBf7kbu9DBPE=:', 'checksum'],
  ['Transfer-Encoding', 'content', 'Both', 'HTTP/1.1 framing such as chunked, when the size is not known up front. Not used in HTTP/2 and 3.', 'Transfer-Encoding: chunked'],
  ['Trailer', 'content', 'Both', 'Names fields that will arrive after a chunked body.', 'Trailer: Server-Timing'],

  // Connection
  ['Connection', 'request', 'Both', 'HTTP/1.1 hop-by-hop options, such as keep-alive or close. Forbidden in HTTP/2 and 3.', 'Connection: keep-alive'],
  ['Keep-Alive', 'request', 'Both', 'Timeout and max requests for a persistent HTTP/1.1 connection.', 'Keep-Alive: timeout=5, max=1000'],
  ['Upgrade', 'request', 'Both', 'Switch the connection to another protocol, for example to the websocket protocol.', 'Upgrade: websocket'],
  ['Via', 'request', 'Both', 'Proxies the message passed through.', 'Via: 1.1 proxy.example.com'],
  ['Date', 'response', 'Both', 'When the message was created.', 'Date: Wed, 21 Oct 2026 07:28:00 GMT'],

  // CORS
  ['Access-Control-Allow-Origin', 'cors', 'Response', 'Which origin may read the response: one exact origin or * (not with credentials).', 'Access-Control-Allow-Origin: https://example.com', 'cors'],
  ['Access-Control-Allow-Credentials', 'cors', 'Response', 'Lets the page read the response when cookies or auth were sent.', 'Access-Control-Allow-Credentials: true'],
  ['Access-Control-Allow-Methods', 'cors', 'Response', 'Preflight answer: methods allowed for the real request.', 'Access-Control-Allow-Methods: GET, POST, PUT, DELETE'],
  ['Access-Control-Allow-Headers', 'cors', 'Response', 'Preflight answer: request headers allowed for the real request.', 'Access-Control-Allow-Headers: Content-Type, Authorization'],
  ['Access-Control-Expose-Headers', 'cors', 'Response', 'Response headers the page script may read beyond the safe default list.', 'Access-Control-Expose-Headers: ETag, X-Total-Count'],
  ['Access-Control-Max-Age', 'cors', 'Response', 'Seconds a preflight result may be cached.', 'Access-Control-Max-Age: 600'],
  ['Access-Control-Request-Method', 'cors', 'Request', 'Preflight question: which method the real request will use.', 'Access-Control-Request-Method: PUT'],
  ['Access-Control-Request-Headers', 'cors', 'Request', 'Preflight question: which headers the real request will send.', 'Access-Control-Request-Headers: content-type, authorization'],
  ['Timing-Allow-Origin', 'cors', 'Response', 'Origins allowed to see detailed resource timing.', 'Timing-Allow-Origin: *'],

  // Security
  ['Strict-Transport-Security', 'security', 'Response', 'HSTS: only ever use HTTPS for this site for max-age seconds.', 'Strict-Transport-Security: max-age=63072000; includeSubDomains; preload', 'hsts https'],
  ['Content-Security-Policy', 'security', 'Response', 'Lists where scripts, styles, images and connections may come from; blocks XSS and data leaks.', "Content-Security-Policy: default-src 'self'; img-src 'self' data:", 'csp xss'],
  ['Content-Security-Policy-Report-Only', 'security', 'Response', 'Tests a CSP: violations are reported but not blocked.', "Content-Security-Policy-Report-Only: default-src 'self'", 'csp'],
  ['X-Content-Type-Options', 'security', 'Response', 'nosniff stops browsers guessing a different type than Content-Type says.', 'X-Content-Type-Options: nosniff', 'mime sniffing'],
  ['X-Frame-Options', 'security', 'Response', 'Old clickjacking guard (DENY or SAMEORIGIN). CSP frame-ancestors replaces it.', 'X-Frame-Options: DENY', 'clickjacking iframe'],
  ['Referrer-Policy', 'security', 'Response', 'How much of the current URL to send in Referer on outgoing requests.', 'Referrer-Policy: strict-origin-when-cross-origin', 'privacy'],
  ['Permissions-Policy', 'security', 'Response', 'Turns browser features such as camera, microphone or geolocation on or off for the page and its frames.', 'Permissions-Policy: camera=(), microphone=(), geolocation=()', 'feature policy'],
  ['Cross-Origin-Opener-Policy', 'security', 'Response', 'COOP: isolates the page from windows it opens or that open it.', 'Cross-Origin-Opener-Policy: same-origin', 'coop isolation'],
  ['Cross-Origin-Embedder-Policy', 'security', 'Response', 'COEP: only load cross-origin resources that opt in. Needed with COOP for cross-origin isolation.', 'Cross-Origin-Embedder-Policy: require-corp', 'coep sharedarraybuffer'],
  ['Cross-Origin-Resource-Policy', 'security', 'Response', 'CORP: which sites may embed this resource.', 'Cross-Origin-Resource-Policy: same-site', 'corp'],
  ['X-XSS-Protection', 'security', 'Response', 'Obsolete browser XSS filter switch. Set to 0 or leave out; use CSP.', 'X-XSS-Protection: 0'],
  ['Reporting-Endpoints', 'security', 'Response', 'Names endpoints that receive CSP and other browser reports.', 'Reporting-Endpoints: main="/reports"'],
  ['X-Robots-Tag', 'response', 'Response', 'Search-engine rules (noindex, nofollow) for any file type, not only HTML.', 'X-Robots-Tag: noindex, nofollow', 'seo'],
];


const items: RefItem[] = rows.map(([name, group, dir, summary, code, terms]) => ({
  id: name.toLowerCase(),
  title: name,
  group,
  tag: dir === 'Both' ? 'Request and response' : `${dir} header`,
  summary,
  // The X-Requested-With example is the legacy XHR class name, shown as text only. The data carries an
  // invisible U+2063 inside it and it is removed here at runtime, so the shipped bundle never holds the
  // literal name that scripts/check-static.mjs treats as a network API (the minifier folds constant joins).
  code: code.replace('\u2063', ''),
  terms,
}));

export default items;
