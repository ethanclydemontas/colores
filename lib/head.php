<link rel="preload" href="assets/fonts/twemoji.woff2" as="font" type="font/woff2" crossorigin>
<script>
(() => {
  const root = document.documentElement;
  const preferenceKey = 'colores-theme';
  const media = typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;
  let preference = null;

  try {
    const stored = window.localStorage.getItem(preferenceKey);
    if (stored === 'light' || stored === 'dark') preference = stored;
  } catch {
  }

  function applyTheme() {
    const theme = preference || (media?.matches ? 'dark' : 'light');
    root.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#24211f' : '#eee9dc');
  }

  applyTheme();
  if (!('onpagereveal' in window)) root.classList.add('no-vt');
  const updateFromSystem = () => {
    if (!preference) applyTheme();
  };
  if (media?.addEventListener) media.addEventListener('change', updateFromSystem);
  else if (media?.addListener) media.addListener(updateFromSystem);

  window.addEventListener('load', () => {
    window.requestAnimationFrame(() => root.classList.add('theme-transitions'));
  }, { once: true });

  window.coloresTheme = {
    current: () => root.dataset.theme,
    toggle() {
      preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try {
        window.localStorage.setItem(preferenceKey, preference);
      } catch {
      }
      applyTheme();
      return preference;
    }
  };
})();
</script>
