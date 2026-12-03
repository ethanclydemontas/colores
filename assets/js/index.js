const frontendCopy = JSON.parse(document.body.dataset.frontendCopy);
const text = frontendCopy.js;
const htmlText = frontendCopy.html;
const colorTags = frontendCopy.color_tags;
const moodTags = frontendCopy.tags;
const { fetchJson, debounce, formatHex, bandLabelColors, copyValue, findBandAtPoint, clearOnBands, animateFrame } = window.colores;
const PAGE_SIZE = 12;
const MAX_PAGE_SIZE = 48;
const LAZY_ROOT_MARGIN = 250;

function readCollection() {
  try {
    const saved = JSON.parse(localStorage.getItem('colores-liked') || '[]');
    return Array.isArray(saved) ? saved.map(Number).filter(Number.isInteger) : [];
  } catch {
    return [];
  }
}

const state = {
  feed: 'new',
  period: 'month',
  tag: '',
  colorTag: '',
  query: '',
  offset: 0,
  loading: false,
  requestId: 0,
  controller: null,
  hasMore: true,
  palettes: [],
  renderedCount: 0,
  ownerToken: undefined,
  ownerTokenWarningShown: false,
  error: '',
  liked: new Set(readCollection())
};

const elements = {
  gallery: document.querySelector('.gallery'),
  artworks: document.querySelector('#artworks'),
  statusMessage: document.querySelector('#status-message'),
  sentinel: document.querySelector('#wall-sentinel'),
  search: document.querySelector('#search'),
  mobileSearch: document.querySelector('#mobile-search'),
  mobileSearchForm: document.querySelector('.mobile-search-form'),
  mobilePopular: document.querySelector('.mobile-nav [data-mobile-panel="period"]'),
  popularDropdown: document.querySelector('#popular-dropdown'),
  popularToggle: document.querySelector('#popular-toggle'),
  periodOptions: document.querySelector('#period-options')
};
const navLinks = [...document.querySelectorAll('.directory .nav-link, .mobile-nav a[data-feed]')];
const periodButtons = [...elements.periodOptions.querySelectorAll('[data-period]')];
const tagChips = [...document.querySelectorAll('[data-tag]')];
const colorTagChips = [...document.querySelectorAll('[data-color-tag]')];
const searchInputs = [elements.search, elements.mobileSearch].filter(Boolean);

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function saveCollection() {
  try {
    localStorage.setItem('colores-liked', JSON.stringify([...state.liked]));
  } catch {
  }
}

function normalizeSearchQuery(value) {
  const query = value.trim().toLowerCase();
  return /^#?[a-f0-9]{1,6}$/.test(query) ? query.replace(/^#/, '') : query;
}

function ownerToken() {
  if (state.ownerToken !== undefined) return state.ownerToken;
  try {
    state.ownerToken = window.coloresOwnerToken(text);
  } catch (error) {
    state.ownerToken = null;
    if (!state.ownerTokenWarningShown) {
      elements.statusMessage.textContent = error.message;
      state.ownerTokenWarningShown = true;
    }
  }
  return state.ownerToken;
}

function paletteMarkup(palette) {
  const colors = [palette.c1, palette.c2, palette.c3, palette.c4].map(color => String(color).toLowerCase());
  const id = Number(palette.id);
  const liked = state.liked.has(id);
  const swatches = colors.map(color => {
    const formatted = formatHex(color);
    const labelColors = bandLabelColors(color);
    return `<div class="swatch" data-color="${escapeHtml(color)}" style="background:#${escapeHtml(color)};--c:#${escapeHtml(color)};--chip:${labelColors.chip};--on:${labelColors.on}"><button class="hex copy-value" type="button" aria-live="polite" aria-label="${escapeHtml(text.copy_color_aria.replace('{color}', formatted))}">${escapeHtml(formatted)}</button></div>`;
  }
  ).join('');
  const deleteButton = palette.is_mine
    ? `<button class="delete-button" type="button" aria-label="${escapeHtml(text.delete_palette_aria)}" title="${escapeHtml(text.delete_palette_aria)}"><span class="emo" aria-hidden="true">🗑️</span></button>`
    : '';
  const paletteCode = colors.join('');

  return `<article class="artwork" data-id="${escapeHtml(palette.id)}">
    <div class="art-frame palette-art-frame"><div class="mat"><div class="swatches">${swatches}</div></div><a class="open" href="palette.php?p=${paletteCode}" aria-label="open palette no. ${escapeHtml(palette.id)}"></a></div>
    <div class="plaque">
      <div class="plaque-actions">
        <button class="like-button" type="button" aria-label="${liked ? text.unlike_aria : text.like_aria}"><span class="heart emo${liked ? ' liked' : ''}" aria-hidden="true"></span><span class="like-count">${escapeHtml(palette.likes)}</span></button>
        ${deleteButton}
      </div>
      <span class="plaque-meta">${escapeHtml(palette.age)}</span>
    </div>
  </article>`;
}

function updateGalleryStatus() {
  if (state.error) {
    elements.statusMessage.textContent = state.error;
  } else if (state.palettes.length === 0 && !state.loading) {
    elements.statusMessage.textContent = state.feed === 'collection' && !state.tag && !state.colorTag && !state.query
      ? text.status_collection_empty
      : text.status_search_empty;
  } else {
    elements.statusMessage.textContent = '';
  }
}

function syncUrl(replace = false) {
  const params = new URLSearchParams();
  if (state.feed !== 'new') params.set('feed', state.feed);
  if (state.feed === 'popular') params.set('period', state.period);
  if (state.tag) params.set('tag', state.tag);
  if (state.colorTag) params.set('color_tag', state.colorTag);
  if (state.query) params.set('q', state.query);

  const queryString = params.toString();
  const nextUrl = queryString ? `index.php?${queryString}` : 'index.php';
  const currentFile = window.location.pathname.split('/').pop() || 'index.php';
  const currentUrl = `${currentFile}${window.location.search}`;
  if (nextUrl !== currentUrl) {
    window.history[replace ? 'replaceState' : 'pushState'](null, '', nextUrl);
  }
}

function syncFilters() {
  navLinks.forEach(link => {
    const active = link.dataset.feed === state.feed;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  const popularIsActive = state.feed === 'popular';
  elements.popularDropdown.classList.toggle('active', popularIsActive);
  elements.popularToggle.setAttribute('aria-expanded', String(popularIsActive));
  elements.periodOptions.inert = !popularIsActive;
  elements.mobilePopular.classList.toggle('active', popularIsActive);
  if (popularIsActive) elements.mobilePopular.setAttribute('aria-current', 'page');
  else elements.mobilePopular.removeAttribute('aria-current');
  periodButtons.forEach(button => {
    const active = button.dataset.period === state.period;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  document.querySelectorAll('.mobile-period-option').forEach(button => {
    button.classList.toggle('active', button.dataset.period === state.period && popularIsActive);
  });
  tagChips.forEach(chip => {
    chip.classList.toggle('active', chip.dataset.tag === state.tag);
  });
  colorTagChips.forEach(chip => {
    chip.classList.toggle('active', chip.dataset.colorTag === state.colorTag);
  });

  const feedTitles = {
    popular: `${htmlText.feed_popular} — colores`,
    random: `${htmlText.feed_random} — colores`,
    collection: `${htmlText.feed_collection} — colores`
  };
  document.title = feedTitles[state.feed] || htmlText.document_title;
}

function visibleCardCount(extraHeight = 0) {
  const styles = getComputedStyle(elements.artworks);
  const columns = styles.gridTemplateColumns.split(/\s+/).length;
  const gap = parseFloat(styles.columnGap) || 0;
  const cardWidth = (elements.artworks.clientWidth - gap * (columns - 1)) / columns;
  const rootFontSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const controlHeight = rootFontSize * 1.8 + 2;
  const plaquePadding = window.matchMedia('(max-width: 650px)').matches ? 7 : 9;
  const plaqueHeight = controlHeight + plaquePadding;
  const cardHeight = cardWidth * 1.25 + plaqueHeight;
  const rowGap = parseFloat(styles.rowGap) || 0;
  const visibleHeight = elements.gallery.scrollTop + elements.gallery.clientHeight + extraHeight;
  const rows = Math.max(1, Math.ceil((visibleHeight + rowGap) / (cardHeight + rowGap)));
  return rows * columns;
}

const frameObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    frameObserver.unobserve(entry.target);
    animateFrame(entry.target);
  });
}, { root: elements.gallery });

function appendAvailablePalettes(extraHeight = 0) {
  const targetCount = Math.min(state.palettes.length, visibleCardCount(extraHeight));
  if (targetCount <= state.renderedCount) return 0;

  const template = document.createElement('template');
  template.innerHTML = state.palettes
    .slice(state.renderedCount, targetCount)
    .map(paletteMarkup)
    .join('');
  const cards = [...template.content.querySelectorAll('.artwork')];
  cards.forEach(card => {
    card.classList.add('waiting-frame');
    card.inert = true;
  });
  elements.artworks.append(template.content);
  state.renderedCount = targetCount;
  cards.forEach(card => frameObserver.observe(card));
  return cards.length;
}

function removePalette(id) {
  const index = state.palettes.findIndex(item => Number(item.id) === Number(id));
  if (index === -1) return;
  const wasRendered = index < state.renderedCount;
  if (wasRendered) {
    const card = elements.artworks.querySelector(`[data-id="${Number(id)}"]`);
    if (card) {
      frameObserver.unobserve(card);
      card.remove();
    }
    state.renderedCount -= 1;
  }
  state.palettes.splice(index, 1);
  if (wasRendered) loadPalettes();
}

async function loadPalettes(reset = false) {
  if (state.loading && !reset) return;
  if (reset) {
    state.controller?.abort();
    frameObserver.disconnect();
    elements.artworks.replaceChildren();
    state.offset = 0;
    state.hasMore = true;
    state.palettes = [];
    state.renderedCount = 0;
    state.error = '';
  }
  if (!reset) {
    appendAvailablePalettes(LAZY_ROOT_MARGIN + 1);
    if (state.renderedCount >= visibleCardCount(LAZY_ROOT_MARGIN + 1) || !state.hasMore) return;
  }
  if (!state.hasMore) return;

  state.error = '';
  state.loading = true;
  const requestId = ++state.requestId;
  state.controller = new AbortController();
  if (state.palettes.length === 0) elements.statusMessage.textContent = text.status_loading;
  const requestLimit = reset
    ? Math.min(MAX_PAGE_SIZE, Math.max(PAGE_SIZE, visibleCardCount()))
    : PAGE_SIZE;
  const parameters = new URLSearchParams({
    feed: state.feed,
    limit: String(requestLimit),
    offset: state.feed === 'random' ? '0' : String(state.offset)
  });
  if (state.feed === 'random' && state.palettes.length) {
    parameters.set('exclude', state.palettes.map(palette => palette.id).join(','));
  }
  if (state.feed === 'popular') parameters.set('period', state.period);
  if (state.query) parameters.set('q', state.query);
  if (state.tag) parameters.set('tag', state.tag);
  if (state.colorTag) parameters.set('color_tag', state.colorTag);

  const token = ownerToken();
  const isCollection = state.feed === 'collection';
  const headers = {};
  if (token) headers['X-Owner-Token'] = token;
  const request = { signal: state.controller.signal, headers };
  if (isCollection) {
    request.method = 'POST';
    headers['Content-Type'] = 'application/json';
    request.body = JSON.stringify({ ids: [...state.liked], token });
  }
  let requestSucceeded = false;
  try {
    const data = await fetchJson(`api/list.php?${parameters}`, request, text.load_error);
    if (requestId !== state.requestId) return;
    requestSucceeded = true;
    const results = Array.isArray(data.palettes) ? data.palettes : [];
    state.palettes = reset ? results : state.palettes.concat(results);
    state.offset += results.length;
    state.hasMore = results.length === requestLimit;
    appendAvailablePalettes(reset ? 0 : LAZY_ROOT_MARGIN + 1);
  } catch (error) {
    if (requestId === state.requestId && error.name !== 'AbortError') {
      state.error = error.message || text.status_load_error;
    }
  } finally {
    if (requestId === state.requestId) {
      state.loading = false;
      state.controller = null;
      updateGalleryStatus();
      if (requestSucceeded) {
        wallObserver.unobserve(elements.sentinel);
        wallObserver.observe(elements.sentinel);
      }
    }
  }
}

function setFeed(feed, { updateUrl = true } = {}) {
  state.feed = feed;
  syncFilters();
  if (updateUrl) syncUrl();
  loadPalettes(true);
}

elements.mobilePopular.addEventListener('click', () => {
  if (state.feed !== 'popular') setFeed('popular');
});

async function toggleLike(palette, button) {
  const id = Number(palette.id);
  const wasLiked = state.liked.has(id);
  const previousCount = Number(palette.likes);
  const newCount = Math.max(0, previousCount + (wasLiked ? -1 : 1));
  if (wasLiked) state.liked.delete(id);
  else state.liked.add(id);
  palette.likes = newCount;
  saveCollection();
  if (button) {
    button.setAttribute('aria-label', wasLiked ? text.like_aria : text.unlike_aria);
    button.querySelector('.heart').classList.toggle('liked', !wasLiked);
    const count = button.querySelector('.like-count');
    if (count) count.textContent = newCount;
  }
  try {
    const data = await fetchJson('api/like.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, liked: !wasLiked })
    }, text.save_like_error);
    palette.likes = Number(data.likes);
    const card = elements.artworks.querySelector(`[data-id="${id}"]`);
    const count = card?.querySelector('.like-count');
    if (count) count.textContent = palette.likes;
    if (state.feed === 'collection' && wasLiked && !palette.is_mine) {
      removePalette(id);
    }
  } catch {
    if (wasLiked) state.liked.add(id);
    else state.liked.delete(id);
    palette.likes = previousCount;
    saveCollection();
    if (button?.isConnected) {
      button.setAttribute('aria-label', wasLiked ? text.unlike_aria : text.like_aria);
      button.querySelector('.heart').classList.toggle('liked', wasLiked);
      const count = button.querySelector('.like-count');
      if (count) count.textContent = previousCount;
    }
    elements.statusMessage.textContent = text.save_like_error;
  }
}

async function deletePalette(palette, button) {
  if (!window.confirm(text.confirm_delete_palette)) return;
  const token = ownerToken();
  if (!token) return;

  button.disabled = true;
  try {
    const data = await fetchJson('api/delete.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: Number(palette.id), token })
    }, text.delete_error);
    state.controller?.abort();
    state.requestId += 1;
    state.loading = false;
    state.controller = null;
    state.liked.delete(Number(palette.id));
    saveCollection();
    removePalette(palette.id);
  } catch (error) {
    button.disabled = false;
    elements.statusMessage.textContent = error.message || text.delete_error;
  }
}

document.addEventListener('click', event => {
  const control = event.target.closest('.directory .nav-link, .mobile-nav a[data-feed], [data-tag], [data-color-tag], .period-option, .mobile-period-option');
  if (!control) return;

  if (control.matches('.directory .nav-link, .mobile-nav a[data-feed]')) {
    event.preventDefault();
    setFeed(control.dataset.feed);
  } else if (control.hasAttribute('data-tag')) {
    event.preventDefault();
    state.tag = state.tag === control.dataset.tag ? '' : control.dataset.tag;
    syncFilters();
    syncUrl();
    loadPalettes(true);
  } else if (control.hasAttribute('data-color-tag')) {
    event.preventDefault();
    state.colorTag = state.colorTag === control.dataset.colorTag ? '' : control.dataset.colorTag;
    syncFilters();
    syncUrl();
    loadPalettes(true);
  } else {
    event.preventDefault();
    state.feed = 'popular';
    state.period = control.dataset.period;
    syncFilters();
    syncUrl();
    loadPalettes(true);
  }
});

function applySearch(query) {
  state.query = normalizeSearchQuery(query);
  searchInputs.forEach(input => {
    if (input.value !== query) input.value = query;
  });
  syncUrl();
  loadPalettes(true);
}
const searchPalettes = debounce((query, input) => {
  state.query = normalizeSearchQuery(query);
  searchInputs.forEach(searchInput => {
    if (searchInput !== input) searchInput.value = query;
  });
  syncUrl(true);
  loadPalettes(true);
}, 250);
searchInputs.forEach(input => input.addEventListener('input', () => searchPalettes(input.value, input)));
elements.mobileSearchForm.addEventListener('submit', event => {
  event.preventDefault();
  applySearch(elements.mobileSearch.value);
});

elements.artworks.addEventListener('click', event => {
  const card = event.target.closest('.artwork');
  if (!card) return;
  const palette = state.palettes.find(item => Number(item.id) === Number(card.dataset.id));
  if (!palette) return;
  const hexButton = event.target.closest('.hex');
  if (hexButton) {
    copyValue(hexButton, hexButton.textContent, text.copied, event).catch(error => {
      elements.statusMessage.textContent = error.message;
    });
    return;
  }
  if (window.matchMedia('(hover: none)').matches) {
    const frame = event.target.closest('.art-frame');
    if (frame) {
      const band = findBandAtPoint(frame, event.clientX, event.clientY);
      if (!band) {
        clearOnBands(document);
      } else {
        const selected = frame.querySelector('.swatch.on');
        if (selected === band) {
          band.classList.remove('on');
          return;
        }
        clearOnBands(document);
        band.classList.add('on');
        event.preventDefault();
        return;
      }
    }
  }
  const likeButton = event.target.closest('.like-button');
  if (likeButton) {
    event.stopPropagation();
    toggleLike(palette, likeButton);
    return;
  }
  const deleteButton = event.target.closest('.delete-button');
  if (deleteButton) {
    event.stopPropagation();
    deletePalette(palette, deleteButton);
    return;
  }
});
document.addEventListener('click', event => {
  if (!event.target.closest('.swatch, .open')) clearOnBands(document);
});
function applyUrlParameters(search) {
  const parameters = new URLSearchParams(search);
  state.feed = ['new', 'popular', 'random', 'collection'].includes(parameters.get('feed'))
    ? parameters.get('feed')
    : 'new';
  state.period = ['month', 'year', 'all'].includes(parameters.get('period'))
    ? parameters.get('period')
    : 'month';
  state.tag = moodTags.includes(parameters.get('tag')) ? parameters.get('tag') : '';
  state.colorTag = colorTags.includes(parameters.get('color_tag')) ? parameters.get('color_tag') : '';
  state.query = normalizeSearchQuery(parameters.get('q') || '');
  searchInputs.forEach(input => { input.value = state.query; });
  syncFilters();
  return parameters;
}

const initialParameters = applyUrlParameters(window.location.search);

window.addEventListener('popstate', () => {
  applyUrlParameters(window.location.search);
  loadPalettes(true);
});

const wallObserver = new IntersectionObserver(entries => {
  if (entries.some(entry => entry.isIntersecting)) loadPalettes();
}, { root: elements.gallery, rootMargin: `${LAZY_ROOT_MARGIN}px 0px` });
wallObserver.observe(elements.sentinel);

if (initialParameters.get('submitted') === '1') {
  elements.statusMessage.textContent = text.submit_success;
  window.history.replaceState(null, '', 'index.php');
}

loadPalettes(true);
