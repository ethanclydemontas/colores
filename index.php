<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#eee9dc">
  <title>colores — a wall of color</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=Playfair+Display:wght@500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  <header class="site-header">
    <a class="wordmark" href="./" aria-label="colores home">colores<span>.</span></a>
    <p class="header-note">a little gallery of color</p>
    <button class="menu-toggle" id="menu-toggle" type="button" aria-expanded="false">browse collections</button>
  </header>

  <div class="page-layout">
    <aside class="sidebar" id="sidebar">
      <nav class="directory" aria-label="gallery">
        <p class="eyebrow">the collection</p>
        <button class="nav-link active" data-feed="new" type="button">new arrivals</button>
        <button class="nav-link" data-feed="popular" type="button">most loved</button>
        <button class="nav-link" data-feed="random" type="button">the unexpected</button>
        <button class="nav-link" data-feed="collection" type="button">my collection <span id="collection-count">0</span></button>
      </nav>
      <div class="tag-directory">
        <p class="eyebrow">wander by mood</p>
        <div class="tag-list" id="tag-list"></div>
      </div>
      <button class="submit-open" id="submit-open" type="button">＋ hang a palette</button>
      <p class="sidebar-foot">curated with feeling<br>since twenty twenty-four</p>
    </aside>

    <main class="gallery">
      <section class="gallery-heading">
        <div>
          <p class="eyebrow">the gallery wall</p>
          <h1 id="page-title">new arrivals</h1>
          <p class="gallery-subtitle" id="gallery-subtitle">freshly hung, just for you.</p>
        </div>
        <label class="search-box">
          <span class="visually-hidden">search colors and tags</span>
          <input id="search" type="search" placeholder="search a color or feeling…" autocomplete="off">
          <span aria-hidden="true">⌕</span>
        </label>
      </section>

      <div class="feed-controls" id="feed-controls" hidden>
        <label for="period">from</label>
        <select id="period">
          <option value="month">this month</option>
          <option value="year">this year</option>
          <option value="all">all time</option>
        </select>
      </div>
      <p class="status-message" id="status-message" role="status" aria-live="polite"></p>
      <section class="artworks" id="artworks" aria-label="color palettes"></section>
      <button class="load-more" id="load-more" type="button">show me more</button>
    </main>
  </div>

  <div class="modal" id="detail-modal" role="dialog" aria-modal="true" aria-labelledby="detail-title" hidden>
    <div class="modal-backdrop" data-close="detail"></div>
    <section class="modal-card detail-card">
      <button class="modal-close" data-close="detail" type="button" aria-label="close">×</button>
      <p class="eyebrow">a closer look</p>
      <h2 id="detail-title">palette details</h2>
      <div class="detail-colors" id="detail-colors"></div>
      <div class="detail-actions">
        <button class="secondary-button" id="copy-all" type="button">copy all colors</button>
        <button class="like-button detail-like" id="detail-like" type="button"></button>
      </div>
    </section>
  </div>

  <div class="modal" id="submit-modal" role="dialog" aria-modal="true" aria-labelledby="submit-title" hidden>
    <div class="modal-backdrop" data-close="submit"></div>
    <section class="modal-card submit-card">
      <button class="modal-close" data-close="submit" type="button" aria-label="close">×</button>
      <p class="eyebrow">share your eye</p>
      <h2 id="submit-title">hang a palette</h2>
      <form id="submit-form">
        <div class="color-inputs" id="color-inputs"></div>
        <div class="submit-preview" id="submit-preview" aria-label="palette preview"></div>
        <fieldset>
          <legend>choose a few moods</legend>
          <div class="submit-tags" id="submit-tags"></div>
        </fieldset>
        <p class="form-message" id="form-message" role="alert"></p>
        <button class="primary-button" type="submit">send to the gallery</button>
      </form>
    </section>
  </div>

  <div class="toast" id="toast" role="status" aria-live="polite"></div>
  <script src="js/app.js" defer></script>
</body>
</html>
