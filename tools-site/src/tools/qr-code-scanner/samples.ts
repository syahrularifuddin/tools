// Sample payloads for "Try a sample". Loaded on first use; importing the generator's logic from here
// (not with a direct import()) keeps that shared chunk free of a lazy-load wrapper.
import { wifiPayload, vcardPayload } from '../qr-code-generator/logic';

export const samples: Record<string, string> = {
  url: 'https://example.com/hello',
  wifi: wifiPayload({ ssid: 'HaloGuest', password: 'sunny-day-42', security: 'WPA', hidden: false }),
  vcard: vcardPayload({ first: 'Ana', last: 'Putri', org: 'Halo Tools', title: '', phone: '+62 812 3456 7890', email: 'ana@example.com', url: '', address: '', note: '' }),
  text: 'Decoded on your device. Nothing was uploaded.',
};
