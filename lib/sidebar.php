<aside class="sidebar" id="sidebar">
  <label class="search-box sidebar-search">
    <span class="visually-hidden"><?= $htmlText('search_aria') ?></span>
    <input id="search" type="search" placeholder="<?= $htmlText('search_placeholder') ?>" autocomplete="off">
    <span class="emo" aria-hidden="true"><?= $htmlText('search_icon') ?></span>
  </label>
  <nav class="directory" aria-label="<?= $htmlText('gallery_nav_aria') ?>">
    <p class="eyebrow"><?= $htmlText('collection_heading') ?></p>
    <a class="nav-link" data-feed="new" href="index.php?feed=new"><?= $htmlText('feed_new') ?></a>
    <div class="popular-dropdown" id="popular-dropdown">
      <button class="nav-link popular-toggle" id="popular-toggle" data-feed="popular" type="button" aria-expanded="false"><?= $htmlText('feed_popular') ?></button>
      <div class="period-options" id="period-options" role="group" aria-label="<?= $htmlText('popular_periods_aria') ?>" inert>
        <div class="period-options-inner">
          <button class="period-option" data-period="month" type="button"><?= $htmlText('period_month') ?></button>
          <button class="period-option" data-period="year" type="button"><?= $htmlText('period_year') ?></button>
          <button class="period-option" data-period="all" type="button"><?= $htmlText('period_all') ?></button>
        </div>
      </div>
    </div>
    <a class="nav-link" data-feed="random" href="index.php?feed=random"><?= $htmlText('feed_random') ?></a>
    <a class="nav-link" data-feed="collection" href="index.php?feed=collection"><?= $htmlText('feed_collection') ?></a>
  </nav>
  <?php include __DIR__ . '/tag-filters.php'; ?>
</aside>
