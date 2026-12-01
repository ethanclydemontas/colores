<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    json_response(['error' => 'method not allowed'], 405);
}

$body = request_json();
$id = valid_palette_id($body['id'] ?? null);
$liked = $body['liked'] ?? null;
if ($id === null || !is_bool($liked)) {
    json_response(['error' => 'a valid id and liked value are required'], 400);
}

try {
    $sql = $liked
        ? 'UPDATE palettes SET likes = likes + 1 WHERE id = :id'
        : 'UPDATE palettes SET likes = GREATEST(likes - 1, 0) WHERE id = :id';
    $statement = db()->prepare($sql);
    $statement->execute([':id' => $id]);
    if ($statement->rowCount() === 0) {
        $exists = db()->prepare('SELECT likes FROM palettes WHERE id = :id');
        $exists->execute([':id' => $id]);
        $count = $exists->fetchColumn();
        if ($count === false) {
            json_response(['error' => 'palette not found'], 404);
        }
    }
    $count = db()->prepare('SELECT likes FROM palettes WHERE id = :id');
    $count->execute([':id' => $id]);
    json_response(['likes' => (int) $count->fetchColumn()]);
} catch (Throwable $error) {
    error_log($error->getMessage());
    json_response(['error' => 'unable to update like'], 500);
}
