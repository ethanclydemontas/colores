<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/db.php';
$copy = require __DIR__ . '/../includes/text.php';
require_once __DIR__ . '/../includes/colors.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    json_response(['error' => $copy['api']['method_not_allowed']], 405);
}

$body = request_json();
$colors = $body['colors'] ?? null;
$ownerToken = validate_input($body['token'] ?? null, 'owner_token');
$allowedTags = $copy['tags'];
if ($ownerToken === null) {
    json_response(['error' => $copy['api']['invalid_owner_token']], 400);
}
if (!is_array($colors) || count($colors) !== 4) {
    json_response(['error' => $copy['api']['four_colors_required']], 400);
}
$colors = array_values($colors);
if (array_filter($colors, static fn ($color): bool => validate_input($color, 'string') === null) !== []) {
    json_response(['error' => $copy['api']['color_hex_string_required']], 400);
}
$colors = array_map(
    static fn ($color): string => strtolower(preg_replace('/^#/', '', trim((string) $color))),
    $colors
);
foreach ($colors as $color) {
    if (!preg_match('/^[a-f0-9]{6}$/', $color)) {
        json_response(['error' => $copy['api']['six_digit_hex_required']], 400);
    }
}
if (count(array_unique($colors)) !== 4) {
    json_response(['error' => $copy['api']['colors_must_differ']], 400);
}
$tags = validate_input($body['tags'] ?? [], 'string_list');
if ($tags === null) {
    json_response(['error' => $copy['api']['invalid_tags']], 400);
}
if (array_diff($tags, $allowedTags) !== []) {
    json_response(['error' => $copy['api']['choose_tags_from_list']], 400);
}
if (count($tags) < 1) {
    json_response(['error' => $copy['api']['mood_required']], 422);
}
if (count($tags) > 5) {
    json_response(['error' => $copy['api']['mood_limit']], 422);
}

try {
    $database = db();
    $colorPlaceholders = [];
    $duplicateParameters = [];
    foreach (['c1', 'c2', 'c3', 'c4'] as $column) {
        $placeholders = [];
        foreach ($colors as $colorIndex => $color) {
            $key = ':' . $column . '_' . $colorIndex;
            $placeholders[] = $key;
            $duplicateParameters[$key] = $color;
        }
        $colorPlaceholders[] = $column . ' IN (' . implode(',', $placeholders) . ')';
    }
    $duplicateCheck = db_execute(
        'SELECT c1, c2, c3, c4 FROM palettes WHERE ' . implode(' OR ', $colorPlaceholders),
        $duplicateParameters
    );
    $canonical = $colors;
    sort($canonical);
    foreach ($duplicateCheck->fetchAll() as $existing) {
        $candidate = [$existing['c1'], $existing['c2'], $existing['c3'], $existing['c4']];
        sort($candidate);
        if ($candidate === $canonical) {
            json_response(['error' => $copy['api']['duplicate_palette']], 409);
        }
    }

    db_execute(
        'INSERT INTO palettes (c1, c2, c3, c4, tags, colors, owner_hash) VALUES (:c1, :c2, :c3, :c4, :tags, :colors, :owner_hash)',
        [
            ':c1' => $colors[0],
            ':c2' => $colors[1],
            ':c3' => $colors[2],
            ':c4' => $colors[3],
            ':tags' => implode(',', $tags),
            ':colors' => implode(',', palette_color_tags($colors)),
            ':owner_hash' => hash('sha256', $ownerToken),
        ]
    );
    json_response(['id' => (int) $database->lastInsertId()], 201);
} catch (Throwable $error) {
    error_log($error->getMessage());
    json_response(['error' => $copy['api']['submit_failed']], 500);
}
