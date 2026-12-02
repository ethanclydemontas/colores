const menuButton = document.querySelector('#menu-toggle');
const menuPanel = document.querySelector('#site-menu');
const menuWrap = document.querySelector('.site-menu-wrap');
const themeButton = document.querySelector('#theme-toggle');
const themeValue = document.querySelector('#theme-value');

function setMenuOpen(isOpen) {
  menuPanel.classList.toggle('is-open', isOpen);
  menuPanel.setAttribute('aria-hidden', String(!isOpen));
  menuButton.setAttribute('aria-expanded', String(isOpen));
}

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
