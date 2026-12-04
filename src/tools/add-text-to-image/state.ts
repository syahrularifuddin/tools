// Tool options, kept apart from logic.ts so the page's up-front script stays small.
export type Mode = 'text' | 'caption' | 'meme' | 'watermark';

/** Tool options (toolState defaults) for a mode. */
export const defaults = (mode: Mode) => ({
  text: 'Your text here', caption: 'Your caption here', top: 'When the photo needs words', bottom: 'Add them right here', mark: '© Your name',
  x: 50, y: mode === 'text' ? 100 : 50, size: { text: 8, caption: 5, meme: 10, watermark: 25 }[mode],
  color: '#ffffff', outline: mode === 'text' ? 8 : 0, outlineColor: '#000000', shadow: mode === 'text', font: 'sans', bold: true, align: 'center',
  position: 'bottom', pad: 3, bar: '#ffffff', barText: '#1f2329', upper: true,
  kind: 'text', layout: 'single', anchor: 'br', margin: 4, angle: -30, spacing: 60, opacity: 50,
});
export type State = ReturnType<typeof defaults>;
