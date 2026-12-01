<?php
declare(strict_types=1);

$copy = require __DIR__ . '/includes/text.php';
$htmlText = static fn (string $key): string => htmlspecialchars($copy['html'][$key], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$defaultColors = ['e8b4bc', 'f2d5a0', 'b7c9a8', '829c9b'];
$frontendCopy = json_encode(
    ['tags' => $copy['tags'], 'js' => $copy['js'], 'html' => $copy['html']],
    JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_AMP | JSON_HEX_QUOT | JSON_THROW_ON_ERROR
);
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#eee9dc">
  <title><?= $htmlText('create_page_title') ?></title>
  <?php include __DIR__ . '/includes/theme-head.php'; ?>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=Playfair+Display:wght@500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="css/style.css">
</head>
<body class="create-page" data-frontend-copy="<?= htmlspecialchars($frontendCopy, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?>">
  <?php include __DIR__ . '/includes/site-header.php'; ?>

  <div class="page-layout">
    <main class="gallery create-gallery">
      <section class="gallery-heading">
        <div>
          <p class="eyebrow"><?= $htmlText('create_eyebrow') ?></p>
          <h1><?= $htmlText('create_page_heading') ?></h1>
          <p class="gallery-subtitle"><?= $htmlText('create_intro') ?></p>
        </div>
      </section>

      <form class="create-form" id="create-form">
        <article class="artwork create-artwork">
          <div class="art-frame">
            <div class="mat">
              <div class="swatches" id="create-swatches" role="group" aria-label="<?= $htmlText('creator_palette_aria') ?>">
                <?php foreach ($defaultColors as $index => $color): ?>
                  <?php $number = $index + 1; ?>
                  <div class="swatch palette-editor-swatch" data-color-editor style="background:#<?= htmlspecialchars($color, ENT_QUOTES, 'UTF-8') ?>">
                    <input class="palette-color-picker" type="color" data-color-picker value="#<?= htmlspecialchars($color, ENT_QUOTES, 'UTF-8') ?>" aria-label="<?= htmlspecialchars(str_replace('{number}', (string) $number, $copy['js']['color_picker_aria']), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?>">
                    <input class="palette-color-hex" type="text" data-color-hex name="color<?= $number ?>" value="<?= htmlspecialchars($color, ENT_QUOTES, 'UTF-8') ?>" maxlength="6" inputmode="text" autocomplete="off" aria-label="<?= htmlspecialchars(str_replace('{number}', (string) $number, $copy['js']['color_hex_aria']), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?>">
                  </div>
                <?php endforeach; ?>
              </div>
            </div>
          </div>
        </article>

        <fieldset>
          <legend><?= $htmlText('choose_moods') ?></legend>
          <div class="tag-picker" id="create-tags">
            <div class="selected-tags" id="selected-tags" role="group" aria-label="<?= $htmlText('selected_moods_aria') ?>"></div>
            <label class="tag-search-box">
              <span class="visually-hidden"><?= $htmlText('tag_search_aria') ?></span>
              <span class="emo" aria-hidden="true"><?= $htmlText('search_icon') ?></span>
              <input id="tag-search" type="search" placeholder="<?= $htmlText('tag_search_placeholder') ?>" autocomplete="off">
            </label>
            <div class="tag-suggestions" id="tag-suggestions" role="group" aria-label="<?= $htmlText('tag_suggestions_aria') ?>" hidden></div>
          </div>
        </fieldset>
        <p class="form-message" id="form-message" role="alert" aria-live="polite"></p>
        <button class="primary-button" id="create-submit" type="submit" disabled><?= $htmlText('submit_button') ?></button>
      </form>
    </main>
  </div>

  <div class="toast" id="toast" role="status" aria-live="polite"></div>
  <script src="js/owner-token.js" defer></script>
  <script src="js/shared.js" defer></script>
  <script src="js/create.js" defer></script>
  <script src="js/site-menu.js" defer></script>
</body>
</html>
