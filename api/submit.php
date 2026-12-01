<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    json_response(['error' => 'method not allowed'], 405);
}

$body = request_json();
$colors = $body['colors'] ?? null;
$allowedTags = ['pastel', 'vintage', 'retro', 'neon', 'gold', 'light', 'dark', 'warm', 'cold', 'summer', 'fall', 'winter', 'spring', 'happy'];
if (!is_array($colors) || count($colors) !== 4) {
    json_response(['error' => 'please provide four colors'], 400);
}
$colors = array_values($colors);
if (array_filter($colors, static fn ($color): bool => !is_string($color)) !== []) {
    json_response(['error' => 'each color must be a hex string'], 400);
}
$colors = array_map(static fn ($color): string => strtolower(trim((string) $color)), $colors);
foreach ($colors as $color) {
    if (!preg_match('/^[a-f0-9]{6}$/', $color)) {
        json_response(['error' => 'each color must be a six digit hex code'], 400);
    }
}
if (count(array_unique($colors)) !== 4) {
    json_response(['error' => 'colors must be different'], 400);
}
$tags = $body['tags'] ?? [];
if (!is_array($tags) || count($tags) > count($allowedTags)) {
    json_response(['error' => 'invalid tags'], 400);
}
$tags = array_values($tags);
if (array_filter($tags, static fn ($tag): bool => !is_string($tag)) !== []) {
    json_response(['error' => 'invalid tags'], 400);
}
$tags = array_values(array_unique(array_map(static fn ($tag): string => strtolower(trim((string) $tag)), $tags)));
if (array_diff($tags, $allowedTags) !== []) {
    json_response(['error' => 'choose tags from the list'], 400);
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
    $duplicateCheck = $database->prepare(
        'SELECT c1, c2, c3, c4 FROM palettes WHERE ' . implode(' OR ', $colorPlaceholders)
    );
    $duplicateCheck->execute($duplicateParameters);
    $canonical = $colors;
    sort($canonical);
    foreach ($duplicateCheck->fetchAll() as $existing) {
        $candidate = [$existing['c1'], $existing['c2'], $existing['c3'], $existing['c4']];
        sort($candidate);
        if ($candidate === $canonical) {
            json_response(['error' => 'that palette is already on the wall'], 409);
        }
    }

    $insert = $database->prepare(
        'INSERT INTO palettes (c1, c2, c3, c4, tags) VALUES (:c1, :c2, :c3, :c4, :tags)'
    );
    $insert->execute([
        ':c1' => $colors[0],
        ':c2' => $colors[1],
        ':c3' => $colors[2],
        ':c4' => $colors[3],
        ':tags' => implode(',', $tags),
    ]);
    json_response(['id' => (int) $database->lastInsertId()], 201);
} catch (Throwable $error) {
    error_log($error->getMessage());
    json_response(['error' => 'unable to submit palette'], 500);
}
