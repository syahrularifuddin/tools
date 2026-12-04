import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'ssh-key-generator',
  name: 'SSH Key Generator',
  description: 'OpenSSH key pairs (Ed25519, ECDSA or RSA) with the SHA256 fingerprint, ready for authorized_keys.',
  category: 'security',
  keywords: ['ssh', 'ssh-keygen', 'id_ed25519', 'id_rsa', 'openssh', 'authorized_keys', 'fingerprint', 'git', 'github'],
  aliases: ['ssh keygen online', 'kunci ssh', 'generate ssh key'],
  icon: 'terminal',
  engine: 'key-pair-generator',
  props: { format: 'openssh' },
  related: ['key-pair-generator', 'rsa-key-generator', 'password-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Web Crypto makes the key pair; our code writes it in OpenSSH's own formats: the public key line (<code>ssh-ed25519 AAAA… comment</code>) and the unencrypted <code>openssh-key-v1</code> private key that <code>ssh-keygen</code> writes. The output was checked with OpenSSH: <code>ssh-keygen -y</code> derives the same public key and <code>ssh-keygen -l</code> prints the same fingerprint.</p>
<p>The fingerprint is <code>SHA256:</code> followed by the unpadded Base64 of the SHA-256 of the public key blob, the form <code>ssh-keygen -l</code> and GitHub show.</p>
<p>Save the private key as <code>~/.ssh/id_ed25519</code> with <code>chmod 600</code>, and add a passphrase with <code>ssh-keygen -p -f ~/.ssh/id_ed25519</code>. Keys exist only in this tab and are never saved or sent.</p>`;

export const e2e: ToolExtras['e2e'] = { expect: ['-----BEGIN OPENSSH PRIVATE KEY-----', 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5', 'SHA256:'] };
