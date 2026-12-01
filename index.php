<?php
$copy = require __DIR__ . '/includes/text.php';
$htmlText = static fn (string $key): string => htmlspecialchars($copy['html'][$key], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$frontendCopy = json_encode(
    ['tags' => $copy['tags'], 'color_tags' => $copy['color_tags'], 'js' => $copy['js'], 'html' => $copy['html']],
    JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_AMP | JSON_HEX_QUOT | JSON_THROW_ON_ERROR
);
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#eee9dc">
  <title><?= $htmlText('document_title') ?></title>
  <?php include __DIR__ . '/includes/theme-head.php'; ?>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=Playfair+Display:wght@500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="css/style.css">
</head>
<body data-frontend-copy="<?= htmlspecialchars($frontendCopy, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?>">
  <?php include __DIR__ . '/includes/site-header.php'; ?>

  <div class="page-layout">
    <?php include __DIR__ . '/includes/sidebar.php'; ?>

    <main class="gallery wall-gallery" aria-label="<?= $htmlText('palette_gallery_aria') ?>">
      <p class="status-message" id="status-message" role="status" aria-live="polite"></p>
      <section class="artworks" id="artworks"></section>
      <div id="wall-sentinel" aria-hidden="true"></div>
    </main>
  </div>

  <div class="modal" id="detail-modal" role="dialog" aria-modal="true" aria-labelledby="detail-title" hidden>
    <div class="modal-backdrop" data-close="detail"></div>
    <section class="modal-card detail-card">
      <button class="modal-close" data-close="detail" type="button" aria-label="<?= $htmlText('detail_close') ?>"><?= $htmlText('close_icon') ?></button>
      <p class="eyebrow"><?= $htmlText('detail_eyebrow') ?></p>
      <h2 id="detail-title"><?= $htmlText('detail_heading') ?></h2>
      <div class="detail-colors" id="detail-colors"></div>
      <div class="detail-actions">
        <button class="secondary-button" id="copy-all" type="button"><?= $htmlText('copy_all_colors') ?></button>
        <button class="like-button detail-like" id="detail-like" type="button"></button>
      </div>
    </section>
  </div>

  <div class="toast" id="toast" role="status" aria-live="polite"></div>
  <script src="js/owner-token.js" defer></script>
  <script src="js/shared.js" defer></script>
  <script src="js/app.js" defer></script>
  <script src="js/site-menu.js" defer></script>
</body>
</html>
