const frontendCopy = JSON.parse(document.body.dataset.frontendCopy);
const text = frontendCopy.js;
const { fetchJson, bandLabelColors, copyValue, findBandAtPoint, clearOnBands, animateFrame } = window.colores;
const paletteId = Number(document.body.dataset.paletteId);
const colors = document.body.dataset.paletteColors.split(',');
const elements = {
  frame: document.querySelector('.palette-art-frame'),
  likeButton: document.querySelector('.like-button'),
  count: document.querySelector('.like-count'),
  deleteButton: document.querySelector('.delete-button'),
  download: document.querySelector('#download-image'),
  copyLink: document.querySelector('#copy-link'),
  message: document.querySelector('#palette-message')
};

function readLiked() {
  try {
    const saved = JSON.parse(localStorage.getItem('colores-liked') || '[]');
    return Array.isArray(saved) ? saved.map(Number).filter(Number.isInteger) : [];
  } catch {
    return [];
  }
}

function saveLiked(ids) {
  try {
    localStorage.setItem('colores-liked', JSON.stringify(ids));
  } catch {
  }
}

let likedIds = readLiked();
let liked = likedIds.includes(paletteId);
let likes = Number(elements.count.textContent);

function updateLikeButton() {
  elements.likeButton.setAttribute('aria-label', liked ? text.unlike_aria : text.like_aria);
  elements.likeButton.querySelector('.heart').classList.toggle('liked', liked);
  elements.count.textContent = String(likes);
}

function setBandLabelColors() {
  elements.frame.querySelectorAll('.swatch').forEach((swatch, index) => {
    const labelColors = bandLabelColors(colors[index]);
    swatch.style.setProperty('--c', `#${colors[index]}`);
    swatch.style.setProperty('--chip', labelColors.chip);
    swatch.style.setProperty('--on', labelColors.on);
  });
}

function setMessage(message = '') {
  elements.message.textContent = message;
}

async function checkOwnership() {
  try {
    const token = window.coloresOwnerToken(text);
    const data = await fetchJson('api/check.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: paletteId, token })
    }, text.palette_owner_error);
    elements.deleteButton.hidden = !data.owned;
  } catch (error) {
    setMessage(error.message || text.palette_owner_error);
  }
}

async function toggleLike() {
  const wasLiked = liked;
  const previousLikes = likes;
  liked = !liked;
  likes = Math.max(0, likes + (liked ? 1 : -1));
  likedIds = liked ? [...new Set([...likedIds, paletteId])] : likedIds.filter(id => id !== paletteId);
  saveLiked(likedIds);
  updateLikeButton();

  try {
    const data = await fetchJson('api/like.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: paletteId, liked })
    }, text.save_like_error);
    likes = Number(data.likes);
    updateLikeButton();
    setMessage();
  } catch {
    liked = wasLiked;
    likes = previousLikes;
    likedIds = wasLiked ? [...new Set([...likedIds, paletteId])] : likedIds.filter(id => id !== paletteId);
    saveLiked(likedIds);
    updateLikeButton();
    setMessage(text.save_like_error);
  }
}

async function deletePalette() {
  if (!window.confirm(text.confirm_delete_palette)) return;
  let token;
  try {
    token = window.coloresOwnerToken(text);
  } catch (error) {
    setMessage(error.message);
    return;
  }

  elements.deleteButton.disabled = true;
  try {
    await fetchJson('api/delete.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: paletteId, token })
    }, text.delete_error);
    likedIds = likedIds.filter(id => id !== paletteId);
    saveLiked(likedIds);
    window.location.assign('index.php');
  } catch (error) {
    elements.deleteButton.disabled = false;
    setMessage(error.message || text.delete_error);
  }
}

async function downloadImage() {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 1500;
    const context = canvas.getContext('2d');
    if (!context) throw new Error(text.palette_image_error);

    colors.forEach((color, index) => {
      const top = index * 375;
      context.fillStyle = `#${color}`;
      context.fillRect(0, top, 1200, 375);
    });

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(image => image ? resolve(image) : reject(new Error(text.palette_image_error)), 'image/png');
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = frontendCopy.html.palette_image_name.replace('{colors}', colors.map(color => color.toUpperCase()).join('-'));
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage();
  } catch (error) {
    setMessage(error.message || text.palette_image_error);
  }
}

function copyPaletteValue(event) {
  const button = event.target.closest('.copy-value, #copy-link');
  if (!button) return;
  const value = button === elements.copyLink ? window.location.href : button.textContent;
  copyValue(button, value, text.copied, event).then(setMessage.bind(null, '')).catch(error => {
    setMessage(error.message);
  });
}

elements.frame.addEventListener('click', event => {
  if (!window.matchMedia('(hover: none)').matches || event.target.closest('.hex')) return;
  const band = findBandAtPoint(elements.frame, event.clientX, event.clientY);
  if (!band) {
    clearOnBands(elements.frame);
    return;
  }
  const wasSelected = band.classList.contains('on');
  clearOnBands(elements.frame);
  band.classList.toggle('on', !wasSelected);
  event.preventDefault();
});

document.addEventListener('click', event => {
  if (!event.target.closest('.swatch')) clearOnBands(elements.frame);
});

elements.likeButton.addEventListener('click', toggleLike);
elements.deleteButton.addEventListener('click', deletePalette);
elements.download.addEventListener('click', downloadImage);
document.querySelector('.palette-page').addEventListener('click', copyPaletteValue);

updateLikeButton();
setBandLabelColors();
animateFrame(elements.frame.closest('.palette-frame'));
checkOwnership();
