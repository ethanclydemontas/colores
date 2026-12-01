const frontendCopy = JSON.parse(document.body.dataset.frontendCopy);
const text = frontendCopy.js;
const colorTags = frontendCopy.color_tags;
const moodTags = frontendCopy.tags;
const { fetchJson, render, debounce, formatHex, bandLabelColors, copyValue } = window.colores;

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
  ownerToken: undefined,
  ownerTokenWarningShown: false,
  error: '',
  liked: new Set(readCollection())
};

const elements = {
  sidebar: document.querySelector('#sidebar'),
  sidebarToggle: document.querySelector('#sidebar-toggle'),
  gallery: document.querySelector('.gallery'),
  artworks: document.querySelector('#artworks'),
  statusMessage: document.querySelector('#status-message'),
  sentinel: document.querySelector('#wall-sentinel'),
  search: document.querySelector('#search'),
  popularDropdown: document.querySelector('#popular-dropdown'),
  popularToggle: document.querySelector('#popular-toggle'),
  periodOptions: document.querySelector('#period-options'),
  tagList: document.querySelector('#tag-list'),
  colorTagList: document.querySelector('#color-tag-list')
};
const navLinks = [...elements.sidebar.querySelectorAll('.nav-link')];
const periodButtons = [...elements.periodOptions.querySelectorAll('[data-period]')];
const tagChips = [...elements.tagList.querySelectorAll('[data-tag]')];
const colorTagChips = [...elements.colorTagList.querySelectorAll('[data-color-tag]')];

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
    return `<div class="swatch" data-color="${escapeHtml(color)}" style="background:#${escapeHtml(color)};--chip:${labelColors.chip};--on:${labelColors.on}"><button class="hex copy-value" type="button" aria-live="polite" aria-label="${escapeHtml(text.copy_color_aria.replace('{color}', formatted))}">${escapeHtml(formatted)}</button></div>`;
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
        <button class="like-button" type="button" aria-label="${liked ? text.unlike_aria : text.like_aria}"><span class="heart emo" aria-hidden="true">${liked ? text.liked_symbol : text.unliked_symbol}</span><span class="like-count">${escapeHtml(palette.likes)}</span></button>
        ${deleteButton}
      </div>
      <span class="plaque-meta">${escapeHtml(palette.age)}</span>
    </div>
  </article>`;
}

function renderPalettes() {
  render(elements.artworks, state.palettes.map(paletteMarkup).join(''));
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
  elements.periodOptions.hidden = !popularIsActive;
  periodButtons.forEach(button => {
    const active = button.dataset.period === state.period;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  tagChips.forEach(chip => {
    chip.classList.toggle('active', chip.dataset.tag === state.tag);
  });
  colorTagChips.forEach(chip => {
    chip.classList.toggle('active', chip.dataset.colorTag === state.colorTag);
  });
}

async function loadPalettes(reset = false) {
  if (state.loading && !reset) return;
  if (reset) {
    state.controller?.abort();
    state.offset = 0;
    state.hasMore = true;
    state.palettes = [];
    state.error = '';
  }
  if (!state.hasMore) return;

  state.error = '';
  state.loading = true;
  const requestId = ++state.requestId;
  state.controller = new AbortController();
  if (state.palettes.length === 0) elements.statusMessage.textContent = text.status_loading;
  const parameters = new URLSearchParams({
    feed: state.feed,
    limit: '12',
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
  try {
    const data = await fetchJson(`api/palettes.php?${parameters}`, request, text.load_error);
    if (requestId !== state.requestId) return;
    const results = Array.isArray(data.palettes) ? data.palettes : [];
    state.palettes = reset ? results : state.palettes.concat(results);
    state.offset += results.length;
    state.hasMore = results.length === 12;
  } catch (error) {
    if (requestId === state.requestId && error.name !== 'AbortError') {
      state.error = error.message || text.status_load_error;
    }
  } finally {
    if (requestId === state.requestId) {
      state.loading = false;
      state.controller = null;
      renderPalettes();
    }
  }
}

function setFeed(feed) {
  state.feed = feed;
  syncFilters();
  loadPalettes(true);
}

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
    button.querySelector('.heart').textContent = wasLiked ? text.unliked_symbol : text.liked_symbol;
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
      state.palettes = state.palettes.filter(item => Number(item.id) !== id);
      renderPalettes();
    }
  } catch {
    if (wasLiked) state.liked.add(id);
    else state.liked.delete(id);
    palette.likes = previousCount;
    saveCollection();
    if (state.feed === 'collection') renderPalettes();
    else if (button?.isConnected) {
      button.setAttribute('aria-label', wasLiked ? text.unlike_aria : text.like_aria);
      button.querySelector('.heart').textContent = wasLiked ? text.liked_symbol : text.unliked_symbol;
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
    state.palettes = state.palettes.filter(item => Number(item.id) !== Number(palette.id));
    renderPalettes();
  } catch (error) {
    button.disabled = false;
    elements.statusMessage.textContent = error.message || text.delete_error;
  }
}

elements.sidebar.addEventListener('click', event => {
  const control = event.target.closest('.nav-link, [data-tag], [data-color-tag], [data-period]');
  if (!control) return;

  if (control.matches('.nav-link')) {
    event.preventDefault();
    setFeed(control.dataset.feed);
  } else if (control.hasAttribute('data-tag')) {
    event.preventDefault();
    state.tag = state.tag === control.dataset.tag ? '' : control.dataset.tag;
    syncFilters();
    loadPalettes(true);
  } else if (control.hasAttribute('data-color-tag')) {
    event.preventDefault();
    state.colorTag = state.colorTag === control.dataset.colorTag ? '' : control.dataset.colorTag;
    syncFilters();
    loadPalettes(true);
  } else {
    state.feed = 'popular';
    state.period = control.dataset.period;
    syncFilters();
    loadPalettes(true);
  }
});

const searchPalettes = debounce(query => {
  state.query = normalizeSearchQuery(query);
  loadPalettes(true);
}, 250);
elements.search.addEventListener('input', () => searchPalettes(elements.search.value));

elements.artworks.addEventListener('click', event => {
  const card = event.target.closest('.artwork');
  if (!card) return;
  const palette = state.palettes.find(item => Number(item.id) === Number(card.dataset.id));
  if (!palette) return;
  const hexButton = event.target.closest('.hex');
  if (hexButton) {
    copyValue(hexButton, hexButton.textContent, text.copied).catch(error => {
      elements.statusMessage.textContent = error.message;
    });
    return;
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
elements.sidebarToggle.addEventListener('click', event => {
  const isOpen = elements.sidebar.classList.toggle('open');
  event.currentTarget.setAttribute('aria-expanded', String(isOpen));
});
const parameters = new URLSearchParams(window.location.search);
if (['new', 'popular', 'random', 'collection'].includes(parameters.get('feed'))) {
  state.feed = parameters.get('feed');
}
if (['month', 'year', 'all'].includes(parameters.get('period'))) {
  state.period = parameters.get('period');
}
if (moodTags.includes(parameters.get('tag'))) state.tag = parameters.get('tag');
if (colorTags.includes(parameters.get('color_tag'))) state.colorTag = parameters.get('color_tag');
state.query = normalizeSearchQuery(parameters.get('q') || '');
elements.search.value = state.query;
syncFilters();

const wallObserver = new IntersectionObserver(entries => {
  if (entries.some(entry => entry.isIntersecting)) loadPalettes();
}, { root: elements.gallery, rootMargin: '280px 0px' });
wallObserver.observe(elements.sentinel);

if (parameters.get('submitted') === '1') {
  elements.statusMessage.textContent = text.submit_success;
  window.history.replaceState(null, '', 'index.php');
}

loadPalettes(true);
