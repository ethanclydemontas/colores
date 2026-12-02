const menuButton = document.querySelector('#menu-toggle');
const menuPanel = document.querySelector('#site-menu');
const menuWrap = document.querySelector('.site-menu-wrap');
const themeButton = document.querySelector('#theme-toggle');
const themeValue = document.querySelector('#theme-value');
let cleanupMenuTransition = null;

function setMenuOpen(isOpen) {
  const wasOpen = menuPanel.classList.contains('is-open');
  menuPanel.setAttribute('aria-hidden', String(!isOpen));
  menuButton.setAttribute('aria-expanded', String(isOpen));
  menuPanel.inert = !isOpen;
  if (wasOpen === isOpen) return;

  cleanupMenuTransition?.();
  cleanupMenuTransition = null;
  if (!isOpen && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const cleanup = () => {
      menuPanel.removeEventListener('transitionend', finish);
      menuPanel.removeEventListener('transitioncancel', cancel);
    };
    const finish = event => {
      if (event.target !== menuPanel || event.propertyName !== 'opacity') return;
      cleanup();
      cleanupMenuTransition = null;
    };
    const cancel = event => {
      if (event.target !== menuPanel || event.propertyName !== 'opacity') return;
      cleanup();
      cleanupMenuTransition = null;
    };
    menuPanel.addEventListener('transitionend', finish);
    menuPanel.addEventListener('transitioncancel', cancel);
    cleanupMenuTransition = cleanup;
  }

  menuPanel.classList.toggle('is-open', isOpen);
}

setMenuOpen(menuPanel.classList.contains('is-open'));
menuButton.addEventListener('click', () => setMenuOpen(!menuPanel.classList.contains('is-open')));

menuPanel.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => setMenuOpen(false));
});

document.addEventListener('click', event => {
  if (!menuWrap.contains(event.target)) setMenuOpen(false);
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuPanel.classList.contains('is-open')) {
    setMenuOpen(false);
    menuButton.focus();
  }
});

themeValue.textContent = window.coloresTheme.current();
themeButton.addEventListener('click', () => {
  themeValue.textContent = window.coloresTheme.toggle();
});
