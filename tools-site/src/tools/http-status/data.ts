// HTTP status codes, written for this site. Sources of truth: RFC 9110 (HTTP semantics) and the
// RFCs named per entry. Loaded with import() by the tool.
import type { RefItem } from './ref';
import { classes } from './logic';

type Row = [code: number, name: string, summary: string, detail?: string, terms?: string];

const rows: Row[] = [
  [100, 'Continue', 'The server has the request headers and the client may send the body.', 'Used with "Expect: 100-continue" so a client can check that a large upload will be accepted before sending it.'],
  [101, 'Switching Protocols', 'The server agrees to change to the protocol named in the Upgrade header.', 'Seen when a connection upgrades, for example to the websocket protocol.', 'upgrade websocket'],
  [102, 'Processing', 'WebDAV: the server is still working on the request.', 'Deprecated; it only told the client not to time out (RFC 2518).'],
  [103, 'Early Hints', 'Preliminary headers sent before the final response.', 'Usually Link headers so the browser can preload styles and scripts while the server builds the page (RFC 8297).', 'preload'],

  [200, 'OK', 'The request succeeded; the body holds the result.', 'For GET it is the resource, for POST the outcome of the action.', 'success'],
  [201, 'Created', 'A new resource was created.', 'Send a Location header pointing at the new resource. Typical answer to POST or PUT.'],
  [202, 'Accepted', 'The request was queued but not finished yet.', 'Good for background jobs; return a way to check progress.', 'async queue'],
  [203, 'Non-Authoritative Information', 'A proxy changed the response it got from the origin server.'],
  [204, 'No Content', 'Success with no body to return.', 'Common for DELETE and for saves where the client already has the data.', 'empty'],
  [205, 'Reset Content', 'Success; the client should reset the form or view that sent the request.'],
  [206, 'Partial Content', 'Only the byte ranges asked for in the Range header are returned.', 'Used for resumable downloads and media seeking.', 'range resume video'],
  [207, 'Multi-Status', 'WebDAV: the body holds separate statuses for several resources (RFC 4918).'],
  [208, 'Already Reported', 'WebDAV: members of a binding were already listed earlier in this response (RFC 5842).'],
  [226, 'IM Used', 'The response is a delta (instance manipulation) applied to the current resource (RFC 3229).'],

  [300, 'Multiple Choices', 'Several representations exist and the client should pick one.', 'Rarely used in practice.'],
  [301, 'Moved Permanently', 'The resource has a new permanent URL, given in Location.', 'Browsers and search engines update their links. Clients may change POST to GET when following it; use 308 to keep the method.', 'redirect seo'],
  [302, 'Found', 'Temporary redirect to the URL in Location.', 'Historically clients turn POST into GET here; use 307 if the method must stay the same.', 'redirect temporary'],
  [303, 'See Other', 'Go and GET the URL in Location instead.', 'The usual answer after a form POST, so a reload does not resubmit (post/redirect/get).', 'redirect post get'],
  [304, 'Not Modified', 'The cached copy is still valid; no body is sent.', 'Answer to a conditional request with If-None-Match or If-Modified-Since.', 'cache etag conditional'],
  [305, 'Use Proxy', 'Deprecated: asked the client to go through a proxy. Browsers ignore it.'],
  [307, 'Temporary Redirect', 'Temporary redirect; repeat the same method and body at the new URL.', undefined, 'redirect'],
  [308, 'Permanent Redirect', 'Permanent redirect; repeat the same method and body at the new URL (RFC 9110).', undefined, 'redirect'],

  [400, 'Bad Request', 'The server cannot read the request: bad syntax, invalid JSON, a missing field.', 'Return details of what was wrong so the client can fix it.', 'invalid malformed validation'],
  [401, 'Unauthorized', 'Authentication is missing or failed.', 'Despite the name it means "not authenticated". Must include a WWW-Authenticate header saying how to log in.', 'login auth token'],
  [402, 'Payment Required', 'Reserved for future use; some APIs use it for billing or quota problems.'],
  [403, 'Forbidden', 'The server knows who you are but will not allow this.', 'Logging in again will not help. Some servers send 404 instead to hide that the resource exists.', 'permission denied access'],
  [404, 'Not Found', 'Nothing exists at this URL, or the server will not say.', undefined, 'missing'],
  [405, 'Method Not Allowed', 'The URL exists but does not accept this method.', 'Must include an Allow header listing the methods that work.'],
  [406, 'Not Acceptable', 'No representation matches the Accept headers the client sent.'],
  [407, 'Proxy Authentication Required', 'Like 401, but the proxy wants credentials (Proxy-Authenticate).'],
  [408, 'Request Timeout', 'The client took too long to send the request; the server closed the connection.', 'Safe to retry.'],
  [409, 'Conflict', 'The request clashes with the current state, for example an edit conflict or a duplicate.', undefined, 'duplicate version'],
  [410, 'Gone', 'The resource was removed on purpose and will not come back.', 'Stronger than 404; caches and search engines can drop it.', 'deleted'],
  [411, 'Length Required', 'The server needs a Content-Length header.'],
  [412, 'Precondition Failed', 'A condition such as If-Match was false, so nothing was changed.', 'Used for optimistic locking with ETags.', 'etag lock'],
  [413, 'Content Too Large', 'The request body is bigger than the server accepts.', 'Formerly "Payload Too Large". A Retry-After header may say when to try again.', 'payload upload size'],
  [414, 'URI Too Long', 'The URL is longer than the server will handle.', 'Often a GET that should have been a POST with a body.'],
  [415, 'Unsupported Media Type', 'The server does not accept this Content-Type or Content-Encoding.', undefined, 'content-type'],
  [416, 'Range Not Satisfiable', 'The byte range asked for is outside the file.'],
  [417, 'Expectation Failed', 'The server cannot meet the Expect header.'],
  [418, "I'm a teapot", 'A joke from the 1998 coffee-pot protocol (RFC 2324): the teapot refuses to brew coffee.', 'Reserved so nobody gives the number a real meaning; some sites use it for bot traps.', 'teapot coffee joke'],
  [421, 'Misdirected Request', 'This server cannot answer for the host the request was sent to.', 'Seen with HTTP/2 connection reuse across hosts.'],
  [422, 'Unprocessable Content', 'The syntax is fine but the content fails validation.', 'Many APIs use it for form and field errors.', 'validation unprocessable entity'],
  [423, 'Locked', 'WebDAV: the resource is locked.'],
  [424, 'Failed Dependency', 'WebDAV: failed because an earlier request it depended on failed.'],
  [425, 'Too Early', 'The server will not process a request that might be replayed (TLS early data, RFC 8470).'],
  [426, 'Upgrade Required', 'The client must switch to another protocol named in the Upgrade header.'],
  [428, 'Precondition Required', 'The server requires a conditional request (for example If-Match) to avoid lost updates (RFC 6585).'],
  [429, 'Too Many Requests', 'Rate limit reached.', 'Respect the Retry-After header and back off before trying again (RFC 6585).', 'rate limit throttle'],
  [431, 'Request Header Fields Too Large', 'Headers are too big, often because of oversized cookies (RFC 6585).', undefined, 'cookie'],
  [451, 'Unavailable For Legal Reasons', 'Blocked because of a legal demand (RFC 7725).', 'The number is a nod to the novel Fahrenheit 451.', 'censorship legal'],

  [500, 'Internal Server Error', 'Something failed on the server and it has no more specific code.', 'Check the server logs.', 'crash error'],
  [501, 'Not Implemented', 'The server does not support the method at all.'],
  [502, 'Bad Gateway', 'A proxy or gateway got an invalid answer from the server behind it.', 'The upstream app may be down or crashed.', 'proxy upstream nginx'],
  [503, 'Service Unavailable', 'The server is overloaded or down for maintenance.', 'Temporary; a Retry-After header can say when to come back.', 'maintenance overload'],
  [504, 'Gateway Timeout', 'A proxy or gateway gave up waiting for the server behind it.', undefined, 'timeout upstream'],
  [505, 'HTTP Version Not Supported', 'The server does not support the HTTP version used.'],
  [506, 'Variant Also Negotiates', 'Content negotiation is misconfigured and loops (RFC 2295).'],
  [507, 'Insufficient Storage', 'WebDAV: the server has no room to store what is needed.', undefined, 'disk full'],
  [508, 'Loop Detected', 'WebDAV: the server found an infinite loop while processing.'],
  [510, 'Not Extended', 'Further extensions are required (RFC 2774, now historic).'],
  [511, 'Network Authentication Required', 'You must log in to the network first, for example a hotel or café Wi-Fi portal (RFC 6585).', undefined, 'captive portal wifi'],
];

const items: RefItem[] = rows.map(([code, name, summary, detail, terms]) => {
  const c = String(code)[0];
  return { id: String(code), title: `${code} ${name}`, group: `${c}xx`, tag: `${c}xx ${classes[c]}`, summary, detail, terms };
});

export default items;
