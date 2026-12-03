<?php
$copy = require __DIR__ . '/lib/text.php';
$htmlText = static fn (string $key): string => htmlspecialchars($copy['html'][$key], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$currentFeed = $_GET['feed'] ?? 'new';
$feedTitles = [
    'popular' => $copy['html']['feed_popular'] . ' — colores',
    'random' => $copy['html']['feed_random'] . ' — colores',
    'collection' => $copy['html']['feed_collection'] . ' — colores',
];
$documentTitle = $feedTitles[$currentFeed] ?? $copy['html']['document_title'];
$frontendCopy = json_encode(
    ['tags' => $copy['tags'], 'color_tags' => $copy['color_tags'], 'js' => $copy['js'], 'html' => $copy['html']],
    JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_AMP | JSON_HEX_QUOT | JSON_THROW_ON_ERROR
);
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#eee9dc">
  <title><?= htmlspecialchars($documentTitle, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?></title>
  <?php include __DIR__ . '/lib/head.php'; ?>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=Playfair+Display:wght@500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="assets/css/style.css?v=<?= filemtime(__DIR__ . '/assets/css/style.css') ?>">
</head>
<body data-frontend-copy="<?= htmlspecialchars($frontendCopy, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?>">
  <?php include __DIR__ . '/lib/header.php'; ?>

  <div class="page-layout">
    <?php include __DIR__ . '/lib/sidebar.php'; ?>

    <main class="gallery wall-gallery" aria-label="<?= $htmlText('palette_gallery_aria') ?>">
      <p class="status-message" id="status-message" role="status" aria-live="polite"></p>
      <section class="artworks" id="artworks"></section>
      <div id="wall-sentinel" aria-hidden="true"></div>
    </main>
  </div>

  <?php include __DIR__ . '/lib/mobile-nav.php'; ?>

  <script src="assets/js/token.js" defer></script>
  <script src="assets/js/helpers.js?v=<?= filemtime(__DIR__ . '/assets/js/helpers.js') ?>" defer></script>
  <script src="assets/js/index.js?v=<?= filemtime(__DIR__ . '/assets/js/index.js') ?>" defer></script>
  <script src="assets/js/menu.js?v=<?= filemtime(__DIR__ . '/assets/js/menu.js') ?>" defer></script>
  <script src="assets/js/mobile-nav.js?v=<?= filemtime(__DIR__ . '/assets/js/mobile-nav.js') ?>" defer></script>
</body>
</html>
