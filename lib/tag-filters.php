<div class="tag-directory">
  <p class="eyebrow"><?= $htmlText('color_heading') ?></p>
  <div class="tag-list" role="group" aria-label="<?= $htmlText('color_tags_aria') ?>">
    <?php foreach ($copy['color_tags'] as $tag): ?>
      <a class="tag-chip" data-color-tag="<?= htmlspecialchars($tag, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?>" href="index.php?color_tag=<?= rawurlencode($tag) ?>"><?= htmlspecialchars($tag, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?></a>
    <?php endforeach; ?>
  </div>
</div>
<div class="tag-directory">
  <p class="eyebrow"><?= $htmlText('mood_heading') ?></p>
  <div class="tag-list" role="group" aria-label="<?= $htmlText('mood_tags_aria') ?>">
    <?php foreach ($copy['tags'] as $tag): ?>
      <a class="tag-chip" data-tag="<?= htmlspecialchars($tag, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?>" href="index.php?tag=<?= rawurlencode($tag) ?>"><?= htmlspecialchars($tag, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?></a>
    <?php endforeach; ?>
  </div>
</div>
