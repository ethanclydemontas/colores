<?php
declare(strict_types=1);

$copy = require __DIR__ . '/lib/text.php';
$htmlText = static fn (string $key): string => htmlspecialchars($copy['html'][$key], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#eee9dc">
  <title><?= $htmlText('about_page_title') ?></title>
  <?php include __DIR__ . '/lib/head.php'; ?>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=Playfair+Display:wght@500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="assets/css/style.css?v=<?= filemtime(__DIR__ . '/assets/css/style.css') ?>">
</head>
<body class="about-page">
  <?php include __DIR__ . '/lib/header.php'; ?>

  <div class="page-layout">
    <main class="gallery about-gallery">
      <article class="about-content">
        <p class="eyebrow"><?= $htmlText('about_eyebrow') ?></p>
        <h1><?= $htmlText('about_heading') ?></h1>
        <p class="about-description"><?= $htmlText('about_description') ?></p>
        <p class="about-credit"><?= $htmlText('about_credit') ?></p>
      </article>
    </main>
  </div>

  <?php include __DIR__ . '/lib/mobile-nav.php'; ?>

  <script src="assets/js/helpers.js?v=<?= filemtime(__DIR__ . '/assets/js/helpers.js') ?>" defer></script>
  <script src="assets/js/menu.js?v=<?= filemtime(__DIR__ . '/assets/js/menu.js') ?>" defer></script>
  <script src="assets/js/mobile-nav.js?v=<?= filemtime(__DIR__ . '/assets/js/mobile-nav.js') ?>" defer></script>
</body>
</html>
