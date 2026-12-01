window.colores = {
  async fetchJson(url, options, fallbackMessage) {
    const response = await fetch(url, options);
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
