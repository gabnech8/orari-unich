// Independent appearance preferences. No network calls or timetable changes.
(() => {
  const key = 'orari-unich-theme';
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const allowed = ['system', 'light', 'dark'];
  let preference = 'system';
  try {
    const stored = localStorage.getItem(key);
    if (allowed.includes(stored)) preference = stored;
  } catch {} // Keep working if storage is unavailable.
  function applyTheme() {
    const dark = preference === 'dark' || (preference === 'system' && media.matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? '#0B111B' : '#eef3f6';
  }
  applyTheme(); // Before the stylesheet, avoiding a flash of the wrong theme.
  if (media.addEventListener) media.addEventListener('change', applyTheme);
  else media.addListener(applyTheme);
  document.addEventListener('DOMContentLoaded', () => {
    const select = document.getElementById('theme');
    select.value = preference;
    select.addEventListener('change', () => {
      preference = allowed.includes(select.value) ? select.value : 'system';
      try { localStorage.setItem(key, preference); } catch {}
      applyTheme();
    });
  });
  window.addEventListener('storage', e => {
    if (e.key !== key && e.key !== null) return;
    preference = allowed.includes(e.newValue) ? e.newValue : 'system';
    const select = document.getElementById('theme');
    if (select) select.value = preference;
    applyTheme();
  });
})();
