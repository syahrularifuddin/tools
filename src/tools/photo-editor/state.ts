// Tool options (toolState defaults). The edit history itself is not tool state: it holds image coordinates.
export const defaults = () => ({
  tool: 'rect', color: '#e5484d', width: 3, fill: false, text: 'Your text', size: 8, font: 'sans',
  ratio: 'free', format: 'auto', quality: 90,
});
export type State = ReturnType<typeof defaults>;
