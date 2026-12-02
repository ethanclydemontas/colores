<?php
$mobileFeed = $currentPage === 'index.php' ? $currentFeed : '';
$mobilePeriod = $_GET['period'] ?? 'month';
$mobileNewIsActive = $currentPage === 'index.php' && $mobileFeed === 'new';
$mobilePopularIsActive = $mobileFeed === 'popular';
?>
<nav class="mobile-nav" id="mobile-nav" aria-label="<?= $htmlText('mobile_nav_aria') ?>">
  <a class="mobile-nav-item<?= $mobileNewIsActive ? ' active' : '' ?>" href="index.php?feed=new" data-feed="new"<?= $mobileNewIsActive ? ' aria-current="page"' : '' ?>>
    <span class="emo" aria-hidden="true">✨</span><span><?= $htmlText('mobile_nav_new') ?></span>
  </a>
  <button class="mobile-nav-item<?= $mobilePopularIsActive ? ' active' : '' ?>" type="button" data-mobile-panel="period" aria-controls="mobile-nav-period-panel" aria-expanded="<?= $mobilePopularIsActive ? 'true' : 'false' ?>" aria-label="<?= $htmlText('feed_popular') ?>"<?= $mobilePopularIsActive ? ' aria-current="page"' : '' ?>>
    <span class="emo" aria-hidden="true">🔥</span><span><?= $htmlText('mobile_nav_popular') ?></span>
  </button>
  <button class="mobile-nav-item mobile-nav-search" type="button" data-mobile-search-toggle aria-controls="mobile-nav-search-panel" aria-expanded="false" aria-label="<?= $htmlText('search_aria') ?>">
    <span class="emo" aria-hidden="true">🔍</span><span><?= $htmlText('mobile_nav_search') ?></span>
  </button>
  <a class="mobile-nav-item<?= $mobileFeed === 'random' ? ' active' : '' ?>" href="index.php?feed=random" data-feed="random"<?= $mobileFeed === 'random' ? ' aria-current="page"' : '' ?>>
    <span class="emo" aria-hidden="true">🎲</span><span><?= $htmlText('mobile_nav_random') ?></span>
  </a>
  <a class="mobile-nav-item<?= $mobileFeed === 'collection' ? ' active' : '' ?>" href="index.php?feed=collection" data-feed="collection"<?= $mobileFeed === 'collection' ? ' aria-current="page"' : '' ?>>
    <span class="emo" aria-hidden="true">🖼️</span><span><?= $htmlText('mobile_nav_collection') ?></span>
  </a>
</nav>
<div class="mobile-nav-panel mobile-period-popup<?= $mobilePopularIsActive ? ' is-open' : '' ?>" id="mobile-nav-period-panel" aria-hidden="<?= $mobilePopularIsActive ? 'false' : 'true' ?>"<?= $mobilePopularIsActive ? '' : ' inert' ?>>
  <section class="mobile-nav-panel-content mobile-period-options" data-panel-content="period" role="group" aria-label="<?= $htmlText('popular_periods_aria') ?>"<?= $mobilePopularIsActive ? '' : ' hidden' ?>>
    <?php foreach (['month', 'year', 'all'] as $period): ?>
      <a class="mobile-period-option<?= $mobileFeed === 'popular' && $mobilePeriod === $period ? ' active' : '' ?>" data-period="<?= $period ?>" href="index.php?feed=popular&amp;period=<?= $period ?>"><?= $htmlText('period_' . $period) ?></a>
    <?php endforeach; ?>
  </section>
</div>
<div class="mobile-nav-panel mobile-search-popup" id="mobile-nav-search-panel" aria-hidden="true" inert>
  <section class="mobile-nav-panel-content mobile-search-content" data-panel-content="search" aria-label="<?= $htmlText('search_aria') ?>" hidden>
    <div class="mobile-search-tags"><?php include __DIR__ . '/tag-filters.php'; ?></div>
    <form class="mobile-search-form" action="index.php" method="get">
      <div class="search-box mobile-search-box">
        <label class="visually-hidden" for="mobile-search"><?= $htmlText('search_aria') ?></label>
        <input id="mobile-search" name="q" type="search" placeholder="<?= $htmlText('search_placeholder') ?>" autocomplete="off">
        <button class="mobile-search-submit" type="submit" aria-label="<?= $htmlText('search_submit_aria') ?>"><span class="emo" aria-hidden="true"><?= $htmlText('search_icon') ?></span></button>
      </div>
    </form>
  </section>
</div>
