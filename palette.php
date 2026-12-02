<?php
declare(strict_types=1);

require_once __DIR__ . '/lib/palettes.php';
$copy = require __DIR__ . '/lib/text.php';
$htmlText = static fn (string $key): string => htmlspecialchars($copy['html'][$key], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$paletteCode = $_GET['p'] ?? '';
if (!is_string($paletteCode)) {
    header('Location: index.php', true, 302);
    exit;
}
$paletteCode = strtolower($paletteCode);
if (!preg_match('/^[0-9a-f]{24}$/D', $paletteCode)) {
    header('Location: index.php', true, 302);
    exit;
}
$palette = null;
$loadFailed = false;

try {
    $rows = select_palette_rows(
        'WHERE c1 = :c1 AND c2 = :c2 AND c3 = :c3 AND c4 = :c4',
        [
            ':c1' => substr($paletteCode, 0, 6),
            ':c2' => substr($paletteCode, 6, 6),
            ':c3' => substr($paletteCode, 12, 6),
            ':c4' => substr($paletteCode, 18, 6),
        ],
        'id ASC',
        1
    );
    $palette = $rows[0] ?? null;
    if (is_array($palette)) {
        $palette['age'] = format_palette_age((int) $palette['age_s']);
        unset($palette['age_s']);
    }
} catch (Throwable $error) {
    error_log($error->getMessage());
    $loadFailed = true;
}

if (!$loadFailed && !is_array($palette)) {
    header('Location: create.php?p=' . $paletteCode, true, 302);
    exit;
}

$isFound = is_array($palette);
if (!$isFound) {
    http_response_code($loadFailed ? 500 : 404);
}
$pageTitle = $isFound
    ? str_replace('{id}', (string) $palette['id'], $copy['html']['palette_page_title'])
    : ($loadFailed ? $copy['html']['palette_load_error'] : $copy['html']['palette_missing']) . ' — colores';
$frontendCopy = json_encode(
    ['js' => $copy['js'], 'html' => $copy['html']],
    JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_AMP | JSON_HEX_QUOT | JSON_THROW_ON_ERROR
);
$colors = $isFound
    ? [(string) $palette['c1'], (string) $palette['c2'], (string) $palette['c3'], (string) $palette['c4']]
    : [];
$paletteTags = $isFound
    ? array_values(array_filter(array_map('trim', explode(',', (string) $palette['colors']))))
    : [];
$paletteTags = array_merge(
    $paletteTags,
    $isFound ? array_values(array_filter(array_map('trim', explode(',', (string) $palette['tags'])))) : []
);
$formattedColors = array_map(static fn (string $color): string => '#' . strtoupper($color), $colors);
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#eee9dc">
  <title><?= htmlspecialchars($pageTitle, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?></title>
  <?php include __DIR__ . '/lib/head.php'; ?>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=Playfair+Display:wght@500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="assets/css/style.css?v=<?= filemtime(__DIR__ . '/assets/css/style.css') ?>">
</head>
<body class="palette-page"<?= $isFound ? ' data-palette-id="' . (int) $palette['id'] . '" data-palette-colors="' . htmlspecialchars(implode(',', $colors), ENT_QUOTES, 'UTF-8') . '"' : '' ?> data-frontend-copy="<?= htmlspecialchars($frontendCopy, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?>">
  <?php include __DIR__ . '/lib/header.php'; ?>

  <div class="page-layout">
    <main class="gallery palette-gallery">
      <?php if ($isFound): ?>
        <section class="gallery-heading">
          <div>
            <p class="eyebrow"><?= $htmlText('palette_eyebrow') ?></p>
            <h1><?= htmlspecialchars(str_replace('{id}', (string) $palette['id'], $copy['html']['palette_heading']), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?></h1>
            <?php if ($paletteTags !== []): ?>
              <p class="gallery-subtitle"><?= htmlspecialchars(implode(' · ', $paletteTags), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?></p>
            <?php endif; ?>
          </div>
        </section>

        <article class="artwork palette-frame">
          <div class="art-frame palette-art-frame">
            <div class="mat">
              <div class="swatches">
                <?php foreach ($colors as $color): ?>
                  <div class="swatch" data-color="<?= htmlspecialchars($color, ENT_QUOTES, 'UTF-8') ?>" style="background:#<?= htmlspecialchars($color, ENT_QUOTES, 'UTF-8') ?>">
                    <button class="hex copy-value" type="button" aria-live="polite" aria-label="<?= htmlspecialchars(str_replace('{color}', '#' . strtoupper($color), $copy['js']['copy_color_aria']), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?>"><?= htmlspecialchars('#' . strtoupper($color), ENT_QUOTES, 'UTF-8') ?></button>
                  </div>
                <?php endforeach; ?>
              </div>
            </div>
          </div>
          <div class="plaque">
            <div class="plaque-actions">
              <button class="like-button" type="button" aria-label="<?= $htmlText('like_palette_aria') ?>"><span class="heart emo" aria-hidden="true"></span><span class="like-count"><?= (int) $palette['likes'] ?></span></button>
              <button class="delete-button" type="button" aria-label="<?= htmlspecialchars($copy['js']['delete_palette_aria'], ENT_QUOTES, 'UTF-8') ?>" title="<?= htmlspecialchars($copy['js']['delete_palette_aria'], ENT_QUOTES, 'UTF-8') ?>" hidden><span class="emo" aria-hidden="true">🗑️</span></button>
              <button class="like-button" id="download-image" type="button"><?= $htmlText('image_button') ?></button>
              <button class="like-button" id="copy-link" type="button" aria-live="polite"><?= $htmlText('link_button') ?></button>
            </div>
            <span class="plaque-meta"><?= htmlspecialchars($palette['age'], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?></span>
          </div>
        </article>

        <section class="palette-grid" aria-label="<?= $htmlText('palette_values_aria') ?>">
          <div class="palette-grid-row">
            <?php foreach ($colors as $color): ?>
              <span class="color-dot" style="background:#<?= htmlspecialchars($color, ENT_QUOTES, 'UTF-8') ?>" aria-hidden="true"></span>
            <?php endforeach; ?>
          </div>
          <div class="palette-grid-row">
            <?php foreach ($formattedColors as $hex): ?>
              <button class="copy-value hex" type="button" aria-live="polite" aria-label="<?= htmlspecialchars(str_replace('{color}', $hex, $copy['js']['copy_color_aria']), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?>"><?= htmlspecialchars($hex, ENT_QUOTES, 'UTF-8') ?></button>
            <?php endforeach; ?>
          </div>
          <div class="palette-grid-row">
            <?php foreach ($colors as $color): ?>
              <?php $rgb = sprintf('rgb(%d, %d, %d)', hexdec(substr($color, 0, 2)), hexdec(substr($color, 2, 2)), hexdec(substr($color, 4, 2))); ?>
              <button class="copy-value" type="button" aria-live="polite" aria-label="<?= htmlspecialchars('copy ' . $rgb, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?>"><?= htmlspecialchars($rgb, ENT_QUOTES, 'UTF-8') ?></button>
            <?php endforeach; ?>
          </div>
        </section>
        <p class="palette-message" id="palette-message" role="status" aria-live="polite"></p>
      <?php else: ?>
        <p class="status-message palette-not-found"><?= $htmlText($loadFailed ? 'palette_load_error' : 'palette_missing') ?></p>
      <?php endif; ?>
    </main>
  </div>

  <?php include __DIR__ . '/lib/mobile-nav.php'; ?>

  <?php if ($isFound): ?>
    <script src="assets/js/token.js" defer></script>
    <script src="assets/js/helpers.js?v=<?= filemtime(__DIR__ . '/assets/js/helpers.js') ?>" defer></script>
    <script src="assets/js/palette.js?v=<?= filemtime(__DIR__ . '/assets/js/palette.js') ?>" defer></script>
  <?php endif; ?>
  <script src="assets/js/menu.js?v=<?= filemtime(__DIR__ . '/assets/js/menu.js') ?>" defer></script>
  <script src="assets/js/mobile-nav.js?v=<?= filemtime(__DIR__ . '/assets/js/mobile-nav.js') ?>" defer></script>
</body>
</html>
