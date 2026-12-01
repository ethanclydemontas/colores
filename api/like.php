<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/db.php';
$copy = require __DIR__ . '/../includes/text.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    json_response(['error' => $copy['api']['method_not_allowed']], 405);
}

$body = request_json();
$id = validate_input($body['id'] ?? null, 'id');
$liked = validate_input($body['liked'] ?? null, 'boolean');
if ($id === null || $liked === null) {
    json_response(['error' => $copy['api']['invalid_like_request']], 400);
}

try {
    $sql = $liked
        ? 'UPDATE palettes SET likes = likes + 1 WHERE id = :id'
        : 'UPDATE palettes SET likes = GREATEST(likes - 1, 0) WHERE id = :id';
    $statement = db()->prepare($sql);
    $statement->execute([':id' => $id]);
    $count = db()->prepare('SELECT likes FROM palettes WHERE id = :id');
    $count->execute([':id' => $id]);
    $likes = $count->fetchColumn();
    if ($likes === false) {
        json_response(['error' => $copy['api']['palette_not_found']], 404);
    }
    json_response(['likes' => (int) $likes]);
} catch (Throwable $error) {
    error_log($error->getMessage());
    json_response(['error' => $copy['api']['save_like_failed']], 500);
}
