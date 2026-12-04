import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'chmod-calculator',
  name: 'Chmod Calculator',
  description: 'Unix file permissions: tick boxes, octal (755) and symbolic (rwxr-xr-x), special bits and umask.',
  category: 'developer',
  keywords: ['chmod', 'permissions', 'unix', 'linux', 'octal', 'rwx', 'umask', 'setuid', 'sticky'],
  aliases: ['file permissions calculator', 'chmod 755', 'permission calculator'],
  icon: 'file-lock',
  related: ['number-base-converter', 'subnet-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each of owner, group and others gets three bits: read = 4, write = 2, execute = 1. Their sum is one octal digit, so <code>rwxr-xr-x</code> = 7, 5, 5 = <code>755</code>.</p>
<p>An optional fourth digit in front holds the special bits: setuid = 4, setgid = 2, sticky = 1. In the symbolic form they replace the execute letter: <code>s</code> (or <code>S</code> without execute) for setuid/setgid, <code>t</code> (or <code>T</code>) for sticky. So <code>4755</code> = <code>rwsr-xr-x</code> and <code>1777</code> = <code>rwxrwxrwt</code>.</p>
<p>The umask removes bits from the defaults: new files start at <code>666</code> and folders at <code>777</code>, so umask <code>022</code> gives <code>644</code> files and <code>755</code> folders (<code>mode AND NOT umask</code>).</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { Octal: '4755', umask: '077' },
  expect: ['rwsr-xr-x', 'chmod u=rwxs,g=rx,o=rx file', 'rw-------'],
};
