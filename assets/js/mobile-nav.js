const navigation = document.querySelector('#mobile-nav');
const periodPanel = document.querySelector('#mobile-nav-period-panel');
const searchPanel = document.querySelector('#mobile-nav-search-panel');

if (navigation && periodPanel && searchPanel) {
  const periodTrigger = navigation.querySelector('[data-mobile-panel="period"]');
  const searchToggle = navigation.querySelector('[data-mobile-search-toggle]');
  const periodContent = periodPanel.querySelector('[data-panel-content="period"]');
  const searchContent = searchPanel.querySelector('[data-panel-content="search"]');
  const isPopularActive = () => periodTrigger?.classList.contains('active') ?? false;
  const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let periodOpen = periodPanel.classList.contains('is-open');
  let searchOpen = false;
  let positionFrame = 0;
  let focusFrame = 0;
  const pendingTransitions = new Map();

  function clearPendingTransition(popup) {
    pendingTransitions.get(popup)?.();
    pendingTransitions.delete(popup);
  }

  function hideContentAfterFade(popup, content) {
    const cleanup = () => {
      popup.removeEventListener('transitionend', finish);
    };
    const finish = event => {
      if (event.target !== popup || event.propertyName !== 'opacity') return;
      const shouldHide = !popup.classList.contains('is-open');
      cleanup();
      pendingTransitions.delete(popup);
      if (shouldHide) {
        content.hidden = true;
        if (popup === searchPanel && !periodOpen) {
          popup.style.removeProperty('--mobile-period-popup-height');
        }
      }
    };
    popup.addEventListener('transitionend', finish);
    pendingTransitions.set(popup, cleanup);
  }

  function setPopupOpen(popup, content, open) {
    const wasOpen = popup.classList.contains('is-open');
    popup.setAttribute('aria-hidden', String(!open));
    popup.inert = !open;
    if (wasOpen === open) return;

    clearPendingTransition(popup);
    if (open) {
      content.hidden = false;
    } else if (prefersReducedMotion()) {
      content.hidden = true;
    } else {
      hideContentAfterFade(popup, content);
    }

    popup.classList.toggle('is-open', open);
  }

  function setPeriodOpen(open) {
    if (periodOpen === open) return;
    periodOpen = open;
    setPopupOpen(periodPanel, periodContent, open);
    periodTrigger?.setAttribute('aria-expanded', String(open));
    syncSearchPosition();
  }

  function setSearchOpen(open) {
    if (searchOpen === open) return;
    searchOpen = open;
    setPopupOpen(searchPanel, searchContent, open);
    searchToggle?.classList.toggle('is-open', open);
    searchToggle?.setAttribute('aria-expanded', String(open));
    if (focusFrame) {
      window.cancelAnimationFrame(focusFrame);
      focusFrame = 0;
    }
    if (open) {
      focusFrame = window.requestAnimationFrame(() => {
        focusFrame = 0;
        if (searchOpen) searchPanel.querySelector('#mobile-search')?.focus();
      });
    }
  }

  function syncSearchPosition() {
    if (positionFrame) window.cancelAnimationFrame(positionFrame);
    positionFrame = window.requestAnimationFrame(() => {
      positionFrame = 0;
      const height = periodOpen ? periodPanel.getBoundingClientRect().height : 0;
      if (periodOpen || searchOpen) {
        searchPanel.style.setProperty('--mobile-period-popup-height', `${height}px`);
      } else {
        searchPanel.style.removeProperty('--mobile-period-popup-height');
      }
    });
  }

  periodPanel.inert = !periodOpen;
  searchPanel.inert = true;
  const initialHeight = periodOpen ? periodPanel.getBoundingClientRect().height : 0;
  if (periodOpen) searchPanel.style.setProperty('--mobile-period-popup-height', `${initialHeight}px`);
  window.addEventListener('resize', syncSearchPosition);

  navigation.addEventListener('click', event => {
    const searchButton = event.target.closest('[data-mobile-search-toggle]');
    if (searchButton) {
      setSearchOpen(!searchOpen);
      return;
    }

    const periodButton = event.target.closest('[data-mobile-panel="period"]');
    if (periodButton) {
      setPeriodOpen(isPopularActive() || !periodOpen);
      return;
    }

    if (event.target.closest('a[data-feed]')) {
      setSearchOpen(false);
      setPeriodOpen(false);
    }
  });

  searchPanel.addEventListener('click', event => {
    if (event.target.closest('a, button[type="submit"]')) setSearchOpen(false);
  });

  searchPanel.addEventListener('submit', () => setSearchOpen(false));

  searchPanel.addEventListener('focusout', event => {
    const nextTarget = event.relatedTarget;
    if (nextTarget && (
      navigation.contains(nextTarget)
      || periodPanel.contains(nextTarget)
      || searchPanel.contains(nextTarget)
    )) return;
    setSearchOpen(false);
  });

  document.addEventListener('click', event => {
    if (navigation.contains(event.target)
      || periodPanel.contains(event.target)
      || searchPanel.contains(event.target)) return;
    setSearchOpen(false);
    if (periodOpen && !isPopularActive()) setPeriodOpen(false);
  });

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (searchOpen) {
      setSearchOpen(false);
      searchToggle?.focus();
      return;
    }
    if (periodOpen && !isPopularActive()) {
      setPeriodOpen(false);
      periodTrigger?.focus();
    }
  });
}
