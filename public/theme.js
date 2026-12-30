// Theme switch: light by default, remembers the user's choice. Load it in <head>, before the CSS, so the page never flashes.
(() => {
  const KEY = 'admin-theme', root = document.documentElement;
  const remember = document.currentScript?.dataset.store !== 'off';
  const saved = () => { try { return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light'; } catch { return 'light'; } };
  function label() {
    const light = root.dataset.theme !== 'dark';
    document.querySelectorAll('.theme-toggle').forEach((b) => {
      const text = (light ? b.dataset.toDark : b.dataset.toLight) || (light ? 'Switch to dark theme' : 'Switch to light theme');
      b.setAttribute('aria-label', text);
      b.dataset.tip = text;
    });
  }
  function apply(theme) {
    // Switch every colour at once: transitions would leave cards in the old theme for a moment.
    const freeze = document.createElement('style');
    freeze.textContent = '*, *::before, *::after { transition: none !important; }';
    document.head.append(freeze);
    root.dataset.theme = theme;
    label();
    document.querySelectorAll('body, body *').forEach((el) => getComputedStyle(el).color);
    freeze.remove();
    document.dispatchEvent(new CustomEvent('themechange', { detail: theme }));
  }
  if (remember) root.dataset.theme = saved();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', label); else label();
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.theme-toggle')) return;
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    if (remember) try { localStorage.setItem(KEY, next); } catch { /* storage may be blocked */ }
    apply(next);
  });
  // Other tabs of the same app follow.
  if (remember) addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) apply(saved()); });
})();
