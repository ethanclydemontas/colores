(function () {
const copyFeedback = new WeakMap();

function formatHex(value) {
  return `#${String(value).trim().replace(/^#/, '').toUpperCase()}`;
}

function colorChannels(value) {
  const hex = String(value).trim().replace(/^#/, '');
  return [0, 2, 4].map(index => parseInt(hex.slice(index, index + 2), 16));
}

function relativeLuminance(channels) {
  const linear = channels.map(channel => {
    const srgb = channel / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return (0.2126 * linear[0]) + (0.7152 * linear[1]) + (0.0722 * linear[2]);
}

function contrastRatio(first, second) {
  const luminances = [relativeLuminance(first), relativeLuminance(second)].sort((a, b) => b - a);
  return (luminances[0] + 0.05) / (luminances[1] + 0.05);
}

function rgbToHsl(channels) {
  const [red, green, blue] = channels.map(channel => channel / 255);
  const maximum = Math.max(red, green, blue);
  const minimum = Math.min(red, green, blue);
  const delta = maximum - minimum;
  let hue = 0;
  let saturation = 0;
  const lightness = (maximum + minimum) / 2;

  if (delta !== 0) {
    saturation = delta / (1 - Math.abs((2 * lightness) - 1));
    if (maximum === red) hue = ((green - blue) / delta) % 6;
    else if (maximum === green) hue = ((blue - red) / delta) + 2;
    else hue = ((red - green) / delta) + 4;
    hue *= 60;
    if (hue < 0) hue += 360;
  }

  return { hue, saturation, lightness: lightness * 100 };
}

function hslToChannels(hue, saturation, lightness) {
  const chroma = (1 - Math.abs((2 * lightness) - 1)) * saturation;
  const section = hue / 60;
  const second = chroma * (1 - Math.abs((section % 2) - 1));
  const [red, green, blue] = section < 1 ? [chroma, second, 0]
    : section < 2 ? [second, chroma, 0]
      : section < 3 ? [0, chroma, second]
        : section < 4 ? [0, second, chroma]
          : section < 5 ? [second, 0, chroma]
            : [chroma, 0, second];
  const offset = lightness - (chroma / 2);
  return [red, green, blue].map(channel => Math.round((channel + offset) * 255));
}

function channelsToHex(channels) {
  return `#${channels.map(channel => channel.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

function steppedToneColor(hue, saturation, lightness, direction, against) {
  let previousLightness = lightness;

  for (let step = 1; step <= 50; step += 1) {
    const candidateLightness = Math.max(0, Math.min(100, lightness + (direction * step * 2)));
    if (candidateLightness === previousLightness) break;
    const candidate = hslToChannels(hue, saturation, candidateLightness / 100);
    if (contrastRatio(candidate, against) >= 4.5) return candidate;
    previousLightness = candidateLightness;
  }

  const black = [0, 0, 0];
  const white = [255, 255, 255];
  return contrastRatio(black, against) >= contrastRatio(white, against) ? black : white;
}

function toneOnToneColor(value) {
  const channels = colorChannels(value);
  const { hue, saturation, lightness } = rgbToHsl(channels);
  const direction = relativeLuminance(channels) > 0.179 ? -1 : 1;
  return channelsToHex(steppedToneColor(hue, saturation, lightness, direction, channels));
}

function bandLabelColors(value) {
  const channels = colorChannels(value);
  const { hue, saturation, lightness } = rgbToHsl(channels);
  const direction = relativeLuminance(channels) > 0.179 ? -1 : 1;
  const chipLightness = Math.max(0, Math.min(100, lightness - (direction * 12)));
  const chip = hslToChannels(hue, saturation, chipLightness / 100);
  const text = steppedToneColor(hue, saturation, lightness, direction, chip);
  return { chip: channelsToHex(chip), on: channelsToHex(text) };
}

async function copyValue(button, value, copiedLabel, activationEvent) {
  const blurAfterCopy = activationEvent?.detail > 0;
  const existingFeedback = copyFeedback.get(button);
  const copyText = existingFeedback ? existingFeedback.value : value;
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(copyText);
    } catch (error) {
      if (!document.execCommand) throw error;
      fallbackCopy(copyText);
    }
  } else {
    fallbackCopy(copyText);
  }

  const feedback = existingFeedback || {
    label: button.textContent,
    value: copyText,
    minWidth: `${button.getBoundingClientRect().width}px`,
    timeout: 0
  };
  window.clearTimeout(feedback.timeout);
  button.style.minWidth = feedback.minWidth;
  button.textContent = copiedLabel;
  button.classList.add('copied');
  feedback.timeout = window.setTimeout(() => {
    button.textContent = feedback.label;
    button.style.minWidth = '';
    button.classList.remove('copied');
    copyFeedback.delete(button);
    if (blurAfterCopy) button.blur();
  }, 1200);
  copyFeedback.set(button, feedback);
}

function fallbackCopy(value) {
  const field = document.createElement('textarea');
  field.value = value;
  field.setAttribute('readonly', '');
  field.style.position = 'fixed';
  field.style.opacity = '0';
  document.body.append(field);
  field.select();
  const copied = document.execCommand('copy');
  field.remove();
  if (!copied) throw new Error('unable to copy value');
}

function findBandAtPoint(frame, x, y) {
  return [...frame.querySelectorAll('.swatch')].find(swatch => {
    const bounds = swatch.getBoundingClientRect();
    return x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom;
  }) || null;
}

function clearOnBands(container = document) {
  container.querySelectorAll('.swatch.on').forEach(swatch => swatch.classList.remove('on'));
}

function animateFrame(frame) {
  if (!frame) return;
  frame.classList.remove('waiting-frame');
  frame.inert = false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  frame.classList.add('in');
  const finish = () => {
    frame.classList.remove('in');
    frame.removeEventListener('animationend', finish);
    frame.removeEventListener('animationcancel', finish);
  };
  frame.addEventListener('animationend', finish);
  frame.addEventListener('animationcancel', finish);
}

window.colores = {
  formatHex,
  toneOnToneColor,
  bandLabelColors,
  copyValue,
  findBandAtPoint,
  clearOnBands,
  animateFrame,
  async fetchJson(url, options, fallbackMessage) {
    const response = await fetch(url, options);
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('json')) {
      const message = (await response.text()).trim();
      throw new Error(message || fallbackMessage);
    }
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || fallbackMessage);
    return data;
  },
  render(element, markup) {
    element.innerHTML = markup;
  },
  debounce(callback, delay) {
    let timeout;
    return (...args) => {
      window.clearTimeout(timeout);
      timeout = window.setTimeout(() => callback(...args), delay);
    };
  }
};

if (!('onpagereveal' in window)) {
  const main = document.querySelector('main');
  if (main) {
    window.addEventListener('pageshow', () => {
      main.style.opacity = '';
      main.style.transition = '';
    });

    document.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const link = event.target.closest('a[href]');
      if (!link || link.target === '_blank' || link.hasAttribute('download')) return;

      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const duration = parseFloat(
        window.getComputedStyle(document.documentElement).getPropertyValue('--motion-duration')
      ) || 300;

      event.preventDefault();
      main.style.transition = 'opacity var(--motion-duration) var(--motion-ease)';
      main.style.opacity = '0';
      window.setTimeout(() => {
        window.location.href = link.href;
      }, duration);
    });
  }
}
})();
