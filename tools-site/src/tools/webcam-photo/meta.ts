import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'webcam-photo',
  name: 'Webcam Photo',
  description: 'Take photos with your webcam, with a countdown and mirror option, and save them as PNG or JPEG.',
  category: 'video',
  keywords: ['webcam', 'camera', 'photo', 'selfie', 'snapshot', 'picture', 'booth', 'countdown'],
  aliases: ['foto webcam', 'ambil foto kamera', 'photo booth'],
  icon: 'camera',
  related: ['webcam-recorder', 'screen-recorder', 'image-crop'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>After you press Start camera, the browser asks for the camera and the live picture appears here. Take photo copies the current frame to a canvas at the camera's full resolution (mirrored if Mirror is on, the way a selfie camera shows you) and saves it as PNG (lossless) or JPEG (quality 92 %).</p>
<p>The countdown gives you 3, 5 or 10 seconds to get ready. Photos stay in this tab's memory until you download them; nothing is uploaded. The camera turns off when you press Stop, leave the page or close the tool.</p>`;

export const e2e: ToolExtras['e2e'] = { expect: ['Start camera', 'Nothing is uploaded'] };
