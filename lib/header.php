<?php
$currentPage = basename($_SERVER['SCRIPT_NAME'] ?? '');
$currentFeed = $_GET['feed'] ?? 'new';
$wallIsActive = $currentPage === 'index.php' && $currentFeed !== 'collection';
$collectionIsActive = $currentPage === 'index.php' && $currentFeed === 'collection';
$createIsActive = $currentPage === 'create.php';
$aboutIsActive = $currentPage === 'about.php';
?>
<header class="site-header">
  <div class="site-header-inner">
    <a class="wordmark" href="index.php" aria-label="<?= $htmlText('wordmark_aria') ?>"><?= $htmlText('wordmark_prefix') ?><span class="emo wordmark-emoji" aria-hidden="true">🎨</span><?= $htmlText('wordmark_suffix') ?><span class="wordmark-dot">.</span></a>
    <div class="header-actions">
      <?php if ($currentPage === 'index.php'): ?>
        <button class="sidebar-toggle" id="sidebar-toggle" type="button" aria-controls="sidebar" aria-expanded="false"><?= $htmlText('sidebar_toggle') ?></button>
      <?php endif; ?>
      <div class="site-menu-wrap">
        <button class="menu-toggle" id="menu-toggle" type="button" aria-label="<?= $htmlText('menu_label') ?>" aria-controls="site-menu" aria-expanded="false">
          <span class="emo" aria-hidden="true">🍔</span>
        </button>
        <div class="site-menu" id="site-menu" aria-hidden="true">
          <nav aria-label="<?= $htmlText('gallery_nav_aria') ?>">
            <div class="site-menu-group">
              <a class="site-menu-link<?= $wallIsActive ? ' active' : '' ?>" href="index.php"<?= $wallIsActive ? ' aria-current="page"' : '' ?>><?= $htmlText('menu_wall') ?></a>
              <a class="site-menu-link<?= $collectionIsActive ? ' active' : '' ?>" href="index.php?feed=collection"<?= $collectionIsActive ? ' aria-current="page"' : '' ?>><?= $htmlText('menu_collection') ?></a>
              <a class="site-menu-link<?= $createIsActive ? ' active' : '' ?>" href="create.php"<?= $createIsActive ? ' aria-current="page"' : '' ?>><?= $htmlText('menu_create') ?></a>
            </div>
            <hr class="site-menu-divider">
            <div class="site-menu-group">
              <button class="site-menu-link site-menu-theme" id="theme-toggle" type="button" aria-label="<?= $htmlText('theme_toggle_aria') ?>">
                <span><?= $htmlText('theme_label') ?></span><span id="theme-value">light</span>
              </button>
            </div>
            <hr class="site-menu-divider">
            <div class="site-menu-group">
              <a class="site-menu-link<?= $aboutIsActive ? ' active' : '' ?>" href="about.php"<?= $aboutIsActive ? ' aria-current="page"' : '' ?>><?= $htmlText('menu_about') ?></a>
            </div>
            <hr class="site-menu-divider">
            <div class="site-menu-group">
              <a class="site-menu-credit" href="https://github.com/ethanclydemontas" target="_blank" rel="noopener noreferrer"><?= $htmlText('menu_credit') ?></a>
            </div>
          </nav>
        </div>
      </div>
    </div>
  </div>
</header>
