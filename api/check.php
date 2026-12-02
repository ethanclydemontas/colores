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
    json_response(['error' => $copy['api']['invalid_owner_check_request']], 400);
}

try {
    $statement = db_execute(
        'SELECT id FROM palettes WHERE id = :id AND owner_hash = :owner_hash LIMIT 1',
        [':id' => $id, ':owner_hash' => hash('sha256', $ownerToken)]
    );
    json_response(['owned' => $statement->fetchColumn() !== false]);
} catch (Throwable $error) {
    error_log($error->getMessage());
    json_response(['error' => $copy['api']['ownership_check_failed']], 500);
}
