const frontendCopy = JSON.parse(document.body.dataset.frontendCopy);
const text = frontendCopy.js;
const tags = frontendCopy.tags;
const { fetchJson, render, formatHex, toneOnToneColor, animateFrame } = window.colores;
const PALETTE_PRESETS = [
  ['5C913B', '3B88C3', 'DD2E44', 'FFCC4D'],
  ['E8B4BC', 'F2D5A0', 'B7C9A8', '829C9B']
];
const selectedTags = new Set();
const elements = {
  form: document.querySelector('#create-form'),
  message: document.querySelector('#form-message'),
  submitButton: document.querySelector('#create-submit'),
  suggestions: document.querySelector('#tag-suggestions'),
  selectedTags: document.querySelector('#selected-tags'),
  tagPicker: document.querySelector('#create-tags'),
  search: document.querySelector('#tag-search'),
  swatches: document.querySelector('#create-swatches')
};
const colorInputs = [...elements.swatches.querySelectorAll('[data-color-hex]')];
const colorEditors = [...elements.swatches.querySelectorAll('[data-color-editor]')].map(swatch => ({
  swatch,
  picker: swatch.querySelector('[data-color-picker]'),
  hexInput: swatch.querySelector('[data-color-hex]')
}));
let submitting = false;

function updateColorSwatches(event) {
  colorEditors.forEach(({ swatch, picker, hexInput }) => {
    if (event?.target === picker) hexInput.value = formatHex(picker.value);
    const color = hexInput.value.trim().replace(/^#/, '').toLowerCase();
    const isValid = /^[a-f0-9]{6}$/.test(color);
    swatch.style.backgroundColor = isValid ? `#${color}` : '#ddd';
    if (isValid) {
      swatch.style.setProperty('--on', toneOnToneColor(color));
      if (picker.value.toLowerCase() !== `#${color}`) picker.value = `#${color}`;
    } else {
      swatch.style.setProperty('--on', '#000');
    }
  });
}

function currentColors() {
  return colorInputs.map(input => input.value.trim().replace(/^#/, '').toLowerCase());
}

function updateValidation() {
  const colors = currentColors();
  const invalidColor = colors.some(color => !/^[a-f0-9]{6}$/.test(color));
  const duplicateColor = !invalidColor && new Set(colors).size !== colors.length;
  let error = '';

  if (selectedTags.size > 5) error = text.mood_limit;
  else if (invalidColor) error = text.invalid_color_message;
  else if (duplicateColor) error = text.duplicate_color_message;

  elements.message.textContent = error;
  elements.submitButton.disabled = submitting || selectedTags.size < 1 || Boolean(error);
  return selectedTags.size >= 1 && !error;
}

function renderTags(showSuggestions = false) {
  render(elements.selectedTags, [...selectedTags].map(tag =>
    `<button class="selected-tag" type="button" data-remove-tag="${tag}" aria-label="${text.remove_tag_aria.replace('{tag}', tag)}">${tag}<span aria-hidden="true">${frontendCopy.html.close_icon}</span></button>`
  ).join(''));

  const query = elements.search.value.trim().toLowerCase();
  const availableTags = tags.filter(tag => !selectedTags.has(tag) && tag.includes(query));
  render(elements.suggestions, availableTags.length
    ? availableTags.map(tag => `<button class="tag-suggestion" type="button" data-add-tag="${tag}">${tag}</button>`).join('')
    : `<p class="tag-suggestions-empty">${text.no_tag_matches}</p>`);
  elements.suggestions.hidden = !showSuggestions;
  updateValidation();
}

elements.swatches.addEventListener('input', event => {
  updateColorSwatches(event);
  updateValidation();
});
elements.swatches.addEventListener('focusout', event => {
  const input = event.target.closest('[data-color-hex]');
  if (input && /^[#]?[a-f0-9]{6}$/i.test(input.value.trim())) {
    input.value = formatHex(input.value);
  }
});

elements.tagPicker.addEventListener('click', event => {
  const removeButton = event.target.closest('[data-remove-tag]');
  if (removeButton) {
    selectedTags.delete(removeButton.dataset.removeTag);
    renderTags(false);
    elements.search.focus();
    return;
  }
  const addButton = event.target.closest('[data-add-tag]');
  if (!addButton) return;
  selectedTags.add(addButton.dataset.addTag);
  elements.search.value = '';
  renderTags(true);
  elements.search.focus();
});

elements.search.addEventListener('focus', () => renderTags(true));
elements.search.addEventListener('input', () => renderTags(true));
elements.search.addEventListener('keydown', event => {
  if (event.key === 'Enter') {
    event.preventDefault();
    elements.suggestions.querySelector('[data-add-tag]')?.click();
  } else if (event.key === 'Escape' && !elements.suggestions.hidden) {
    elements.suggestions.hidden = true;
    event.stopPropagation();
  }
});
elements.search.addEventListener('blur', () => {
  window.setTimeout(() => {
    if (!elements.tagPicker.contains(document.activeElement)) renderTags(false);
  });
});

elements.form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!updateValidation()) return;

  let token;
  try {
    token = window.coloresOwnerToken(text);
  } catch (error) {
    elements.message.textContent = error.message;
    return;
  }

  submitting = true;
  updateValidation();
  try {
    await fetchJson('api/submit.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ colors: currentColors(), tags: [...selectedTags], token })
    }, text.submit_error);
    window.location.assign('index.php?submitted=1');
  } catch (error) {
    submitting = false;
    elements.message.textContent = error.message || text.submit_error;
    elements.submitButton.disabled = false;
  }
});

const requestedPalette = document.body.dataset.paletteColors;
const initialPalette = requestedPalette
  ? Array.from({ length: 4 }, (_, index) => requestedPalette.slice(index * 6, (index + 1) * 6).toUpperCase())
  : PALETTE_PRESETS[Math.floor(Math.random() * PALETTE_PRESETS.length)];
colorInputs.forEach((input, index) => {
  input.value = formatHex(initialPalette[index]);
});
updateColorSwatches();
renderTags();
document.documentElement.classList.remove('create-preset-pending');
animateFrame(document.querySelector('.create-artwork'));
