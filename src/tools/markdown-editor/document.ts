// A standalone HTML file around rendered Markdown. Pure; loaded with the renderer.

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/** A standalone HTML file around an already sanitised body. */
export function htmlDocument(body: string, title: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title || 'Document')}</title>
<style>
body { max-width: 46rem; margin: 2rem auto; padding: 0 1rem; font: 16px/1.6 system-ui, sans-serif; }
pre { overflow: auto; padding: 1rem; background: #f5f6f8; border-radius: 6px; }
code { font-family: ui-monospace, Menlo, Consolas, monospace; }
table { border-collapse: collapse; }
th, td { border: 1px solid #c4c8ce; padding: .3rem .6rem; }
blockquote { margin-left: 0; padding-left: 1rem; border-left: 3px solid #c4c8ce; color: #565c66; }
img { max-width: 100%; }
</style>
</head>
<body>
${body.trim()}
</body>
</html>
`;
}
