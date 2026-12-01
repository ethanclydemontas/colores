const tags = ['pastel', 'vintage', 'retro', 'neon', 'gold', 'light', 'dark', 'warm', 'cold', 'summer', 'fall', 'winter', 'spring', 'happy'];
const state = {
  feed: 'new',
  period: 'month',
  tag: '',
  query: '',
  offset: 0,
  loading: false,
  requestId: 0,
  controller: null,
  hasMore: true,
  palettes: [],
  detail: null,
  liked: new Set(readCollection())
};

const artworks = document.querySelector('#artworks');
const statusMessage = document.querySelector('#status-message');
const loadMoreButton = document.querySelector('#load-more');
const toast = document.querySelector('#toast');

// Browser storage is the visitor's private record of liked palettes.
function readCollection() {
  try {
    const saved = JSON.parse(localStorage.getItem('colores-liked') || '[]');
    return Array.isArray(saved) ? saved.map(Number).filter(Number.isInteger) : [];
  } catch {
    return [];
  }
}

function saveCollection() {
  try {
    localStorage.setItem('colores-liked', JSON.stringify([...state.liked]));
  } catch {
    // Keep the current session usable when browser storage is unavailable.
  }
  document.querySelector('#collection-count').textContent = state.liked.size;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function ageLabel(dateValue) {
  const ageInSeconds = Math.max(0, (Date.now() - new Date(dateValue).getTime()) / 1000);
  if (!Number.isFinite(ageInSeconds)) return 'just now';
  if (ageInSeconds < 3600) return `${Math.max(1, Math.floor(ageInSeconds / 60))} minutes`;
  if (ageInSeconds < 86400) return `${Math.floor(ageInSeconds / 3600)} hours`;
  if (ageInSeconds < 172800) return 'yesterday';
  if (ageInSeconds < 604800) return `${Math.floor(ageInSeconds / 86400)} days`;
  if (ageInSeconds < 2592000) return `${Math.floor(ageInSeconds / 604800)} weeks`;
  return `${Math.floor(ageInSeconds / 2592000)} months`;
}

function paletteMarkup(palette, index) {
  const colors = [palette.c1, palette.c2, palette.c3, palette.c4].map(color => String(color).toLowerCase());
  const paletteTags = String(palette.tags || '').split(',').filter(Boolean);
  const liked = state.liked.has(Number(palette.id));
  const swatches = colors.map(color =>
    `<button class="swatch" type="button" data-color="${escapeHtml(color)}" aria-label="copy ${escapeHtml(color)}" style="background:#${escapeHtml(color)}"><span>${escapeHtml(color)}</span></button>`
  ).join('');
  const labels = colors.map(color => `<span>${escapeHtml(color)}</span>`).join('');
  const tagLabels = paletteTags.map(tag => `<span>${escapeHtml(tag)}</span>`).join('');
  return `<article class="artwork" data-id="${escapeHtml(palette.id)}" style="--tilt:${index % 4 === 1 ? '1.1deg' : index % 4 === 3 ? '-.8deg' : '.2deg'}">
    <div class="art-frame"><div class="mat"><div class="swatches">${swatches}</div></div></div>
    <div class="plaque">
      <div class="plaque-colors">${labels}</div>
      <button class="like-button${liked ? ' liked' : ''}" type="button" aria-label="${liked ? 'unlike' : 'like'} palette"><span class="heart">${liked ? '♥' : '♡'}</span><span class="like-count">${escapeHtml(palette.likes)}</span></button>
      <span class="plaque-meta">${escapeHtml(ageLabel(palette.created_at))}</span>
      <div class="plaque-tags">${tagLabels}</div>
    </div>
  </article>`;
}

function renderPalettes() {
  artworks.innerHTML = state.palettes.map(paletteMarkup).join('');
  loadMoreButton.hidden = !state.hasMore || state.feed === 'collection';
  loadMoreButton.disabled = state.loading;
  if (state.palettes.length === 0 && !state.loading) {
    statusMessage.textContent = state.feed === 'collection' ? 'your collection is waiting for its first color.' : 'nothing on this wall yet. try another search.';
  } else {
    statusMessage.textContent = '';
  }
}

function currentTitle() {
  const title = { new: 'new arrivals', popular: 'most loved', random: 'the unexpected', collection: 'my collection' }[state.feed];
  document.querySelector('#page-title').textContent = title;
  document.querySelector('#gallery-subtitle').textContent = state.tag ? `colors filed under ${state.tag}.` : {
    new: 'freshly hung, just for you.',
    popular: 'the colors visitors come back to.',
    random: 'a different corner of the wall.',
    collection: 'the palettes you have kept close.'
  }[state.feed];
  document.querySelector('#feed-controls').hidden = state.feed !== 'popular';
}

async function loadPalettes(reset = false) {
  if (state.loading && !reset) return;
  if (reset) {
    state.controller?.abort();
    state.offset = 0;
    state.hasMore = true;
    state.palettes = [];
  }
  if (!state.hasMore) return;

  state.loading = true;
  const requestId = ++state.requestId;
  state.controller = new AbortController();
  loadMoreButton.disabled = true;
  if (state.palettes.length === 0) statusMessage.textContent = 'bringing out the colors…';
  const parameters = new URLSearchParams({
    feed: state.feed,
    limit: '12',
    offset: state.feed === 'random' ? '0' : String(state.offset)
  });
  if (state.feed === 'random' && state.palettes.length) {
    parameters.set('exclude', state.palettes.map(palette => palette.id).join(','));
  }
  if (state.feed === 'popular') parameters.set('period', state.period);
  if (state.feed === 'collection') parameters.set('ids', [...state.liked].join(','));
  if (state.query) parameters.set('q', state.query);
  if (state.tag) parameters.set('tag', state.tag);

  try {
    const response = await fetch(`api/palettes.php?${parameters}`, { signal: state.controller.signal });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'unable to load palettes');
    if (requestId !== state.requestId) return;
    const results = Array.isArray(data.palettes) ? data.palettes : [];
    if (state.feed === 'collection') {
      const positions = new Map([...state.liked].map((id, index) => [id, index]));
      results.sort((first, second) => positions.get(Number(first.id)) - positions.get(Number(second.id)));
      state.palettes = results;
      state.hasMore = false;
    } else {
      state.palettes = reset ? results : state.palettes.concat(results);
      state.offset += results.length;
      state.hasMore = results.length === 12;
    }
  } catch (error) {
    if (requestId === state.requestId && error.name !== 'AbortError') {
      statusMessage.textContent = error.message || 'the gallery is having a quiet moment.';
    }
  } finally {
    if (requestId === state.requestId) {
      state.loading = false;
      state.controller = null;
      renderPalettes();
    }
  }
}

// Update the navigation and restart the current page when a feed changes.
function setFeed(feed) {
  state.feed = feed;
  document.querySelectorAll('.nav-link').forEach(button => button.classList.toggle('active', button.dataset.feed === feed));
  currentTitle();
  loadPalettes(true);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => toast.classList.remove('visible'), 1900);
}

async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value);
  } catch {
    const field = document.createElement('textarea');
    field.value = value;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.append(field);
    field.select();
    document.execCommand('copy');
    field.remove();
  }
  showToast(`${value} copied to your pocket.`);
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
    button.classList.toggle('liked', !wasLiked);
    button.setAttribute('aria-label', wasLiked ? 'like palette' : 'unlike palette');
    button.querySelector('.heart').textContent = wasLiked ? '♡' : '♥';
    const count = button.querySelector('.like-count');
    if (count) count.textContent = newCount;
  }
  if (state.feed === 'collection' && wasLiked) renderPalettes();
  try {
    const response = await fetch('api/like.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, liked: !wasLiked })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'unable to save your like');
    palette.likes = Number(data.likes);
    const card = artworks.querySelector(`[data-id="${id}"]`);
    const count = card?.querySelector('.like-count');
    if (count) count.textContent = palette.likes;
    if (state.detail?.id === id) updateDetailLike();
  } catch {
    if (wasLiked) state.liked.add(id);
    else state.liked.delete(id);
    palette.likes = previousCount;
    saveCollection();
    if (state.feed === 'collection') renderPalettes();
    else if (button?.isConnected) {
      button.classList.toggle('liked', wasLiked);
      button.setAttribute('aria-label', wasLiked ? 'unlike palette' : 'like palette');
      button.querySelector('.heart').textContent = wasLiked ? '♥' : '♡';
      const count = button.querySelector('.like-count');
      if (count) count.textContent = previousCount;
    }
    showToast('that like did not reach the gallery. try again?');
  }
}

function openDetail(palette) {
  state.detail = palette;
  document.querySelector('#detail-title').textContent = `palette no. ${palette.id}`;
  document.querySelector('#detail-colors').innerHTML = [palette.c1, palette.c2, palette.c3, palette.c4]
    .map(color => `<div class="detail-color" style="background:#${escapeHtml(String(color).toLowerCase())}"><code>${escapeHtml(String(color).toLowerCase())}</code></div>`)
    .join('');
  updateDetailLike();
  document.querySelector('#detail-modal').hidden = false;
}

function updateDetailLike() {
  const button = document.querySelector('#detail-like');
  if (!state.detail) return;
  const liked = state.liked.has(Number(state.detail.id));
  button.classList.toggle('liked', liked);
  button.innerHTML = `<span class="heart">${liked ? '♥' : '♡'}</span><span class="like-count">${escapeHtml(state.detail.likes)}</span>`;
  button.setAttribute('aria-label', liked ? 'unlike palette' : 'like palette');
}

function closeModal(name) {
  document.querySelector(`#${name}-modal`).hidden = true;
}

function initializeSubmitForm() {
  document.querySelector('#color-inputs').innerHTML = [1, 2, 3, 4].map((number, index) =>
    `<label class="color-input">color ${number}<input name="color${number}" value="${['e8b4bc', 'f2d5a0', 'b7c9a8', '829c9b'][index]}" maxlength="6" inputmode="text" autocomplete="off" aria-label="color ${number} hex code"></label>`
  ).join('');
  document.querySelector('#submit-tags').innerHTML = tags.map(tag =>
    `<label class="submit-tag"><input type="checkbox" name="tags" value="${tag}">${tag}</label>`
  ).join('');
  updateSubmitPreview();
}

function updateSubmitPreview() {
  const values = [...document.querySelectorAll('#color-inputs input')].map(input => input.value.trim().replace(/^#/, '').toLowerCase());
  document.querySelector('#submit-preview').innerHTML = values.map(value =>
    `<span style="background:${/^[a-f0-9]{6}$/.test(value) ? `#${value}` : '#ddd'}"></span>`
  ).join('');
}

document.querySelector('#tag-list').innerHTML = tags.map(tag => `<button class="tag-chip" type="button" data-tag="${tag}">${tag}</button>`).join('');
document.querySelectorAll('.nav-link').forEach(button => button.addEventListener('click', () => setFeed(button.dataset.feed)));
document.querySelector('#tag-list').addEventListener('click', event => {
  const button = event.target.closest('[data-tag]');
  if (!button) return;
  state.tag = state.tag === button.dataset.tag ? '' : button.dataset.tag;
  document.querySelectorAll('.tag-chip').forEach(chip => chip.classList.toggle('active', chip.dataset.tag === state.tag));
  currentTitle();
  loadPalettes(true);
});
document.querySelector('#period').addEventListener('change', event => {
  state.period = event.target.value;
  loadPalettes(true);
});
document.querySelector('#search').addEventListener('input', event => {
  window.clearTimeout(document.querySelector('#search').debounce);
  document.querySelector('#search').debounce = window.setTimeout(() => {
    state.query = event.target.value.trim().toLowerCase();
    loadPalettes(true);
  }, 250);
});
loadMoreButton.addEventListener('click', () => loadPalettes());
artworks.addEventListener('click', event => {
  const card = event.target.closest('.artwork');
  if (!card) return;
  const palette = state.palettes.find(item => Number(item.id) === Number(card.dataset.id));
  if (!palette) return;
  const swatch = event.target.closest('.swatch');
  if (swatch) {
    event.stopPropagation();
    copyText(swatch.dataset.color);
    return;
  }
  const likeButton = event.target.closest('.like-button');
  if (likeButton) {
    event.stopPropagation();
    toggleLike(palette, likeButton);
    return;
  }
  openDetail(palette);
});
document.querySelector('#detail-like').addEventListener('click', () => {
  if (state.detail) toggleLike(state.detail, document.querySelector('#detail-like'));
});
document.querySelector('#copy-all').addEventListener('click', () => {
  if (state.detail) copyText([state.detail.c1, state.detail.c2, state.detail.c3, state.detail.c4].map(color => String(color).toLowerCase()).join(', '));
});
document.querySelector('#submit-open').addEventListener('click', () => {
  document.querySelector('#submit-modal').hidden = false;
  document.querySelector('#sidebar').classList.remove('open');
  document.querySelector('#menu-toggle').setAttribute('aria-expanded', 'false');
});
document.querySelector('#color-inputs').addEventListener('input', updateSubmitPreview);
document.querySelector('#submit-form').addEventListener('submit', async event => {
  event.preventDefault();
  const colors = [...document.querySelectorAll('#color-inputs input')].map(input => input.value.trim().replace(/^#/, '').toLowerCase());
  const message = document.querySelector('#form-message');
  if (colors.some(color => !/^[a-f0-9]{6}$/.test(color))) {
    message.textContent = 'please use six digit hex codes, like e8b4bc.';
    return;
  }
  if (new Set(colors).size !== colors.length) {
    message.textContent = 'give each color its own moment.';
    return;
  }
  const selectedTags = [...document.querySelectorAll('#submit-tags input:checked')].map(input => input.value);
  message.textContent = '';
  try {
    const response = await fetch('api/submit.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ colors, tags: selectedTags })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'could not hang this palette');
    closeModal('submit');
    showToast('your palette is on the wall.');
    document.querySelector('#submit-form').reset();
    updateSubmitPreview();
    setFeed('new');
  } catch (error) {
    message.textContent = error.message;
  }
});
document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => closeModal(button.dataset.close)));
document.querySelector('#menu-toggle').addEventListener('click', event => {
  const sidebar = document.querySelector('#sidebar');
  const isOpen = sidebar.classList.toggle('open');
  event.currentTarget.setAttribute('aria-expanded', String(isOpen));
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    closeModal('detail');
    closeModal('submit');
  }
});

saveCollection();
initializeSubmitForm();
currentTitle();
loadPalettes(true);
