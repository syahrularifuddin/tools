(function () {
  var d = document.documentElement, s = {}, c = null;
  try { s = JSON.parse(localStorage.getItem('ht:settings') || '{}'); c = localStorage.getItem('ht:sidebar'); } catch {}
  var t = s.theme === 'dark' || s.theme === 'light' ? s.theme : (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  d.dataset.theme = t;
  if (c === '"collapsed"') d.dataset.sidebar = 'collapsed';
})();
