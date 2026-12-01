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
$ownerToken = validate_input($body['token'] ?? null, 'owner_token');
if ($id === null || $ownerToken === null) {
    json_response(['error' => $copy['api']['invalid_delete_request']], 400);
}

try {
    $statement = db()->prepare('DELETE FROM palettes WHERE id = :id AND owner_hash = :owner_hash');
    $statement->execute([
        ':id' => $id,
        ':owner_hash' => hash('sha256', $ownerToken),
    ]);
    if ($statement->rowCount() !== 1) {
        json_response(['error' => $copy['api']['delete_forbidden']], 403);
    }
    json_response(['deleted' => true, 'id' => $id]);
} catch (Throwable $error) {
    error_log($error->getMessage());
    json_response(['error' => $copy['api']['delete_failed']], 500);
}
