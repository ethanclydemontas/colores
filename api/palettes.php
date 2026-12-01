<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/db.php';
$copy = require __DIR__ . '/../includes/text.php';

try {
    $feed = validate_input($_GET['feed'] ?? 'new', 'enum', [
        'values' => ['new', 'popular', 'random', 'collection'],
    ]);
    if ($feed === null) {
        json_response(['error' => $copy['api']['invalid_feed']], 400);
    }
    $collectionBody = [];
    $expectedMethod = $feed === 'collection' ? 'POST' : 'GET';
    if ($_SERVER['REQUEST_METHOD'] !== $expectedMethod) {
        header('Allow: ' . $expectedMethod);
        json_response(['error' => $copy['api']['method_not_allowed']], 405);
    }
    if ($feed === 'collection') {
        $collectionBody = request_json();
    }
    $limit = validate_input($_GET['limit'] ?? 12, 'integer', ['min' => 1, 'max' => 48]);
    $offset = validate_input($_GET['offset'] ?? 0, 'integer', ['min' => 0]);
    if ($limit === null || $offset === null) {
        json_response(['error' => $copy['api']['invalid_page']], 400);
    }

    $conditions = [];
    $parameters = [];
    $ownerToken = $_SERVER['HTTP_X_OWNER_TOKEN'] ?? ($collectionBody['token'] ?? null);
    $ownerHash = null;
    if ($ownerToken !== null && $ownerToken !== '') {
        $ownerToken = validate_input($ownerToken, 'owner_token');
        if ($ownerToken !== null) {
            $ownerHash = hash('sha256', $ownerToken);
        } elseif ($feed === 'collection') {
            json_response(['error' => $copy['api']['invalid_owner_token']], 400);
        }
    }

    if ($feed === 'collection') {
        $collectionIds = $collectionBody['ids'] ?? [];
        if (!is_array($collectionIds)) {
            json_response(['error' => $copy['api']['invalid_collection']], 400);
        }
        $ids = array_values(array_filter(
            array_map(static fn ($id): ?int => validate_input($id, 'id'), $collectionIds),
            static fn (?int $id): bool => $id !== null
        ));
        $ids = array_slice(array_values(array_unique($ids)), 0, 500);
        $collectionConditions = [];
        if ($ids !== []) {
            $placeholders = [];
            foreach ($ids as $index => $id) {
                $key = ':collection' . $index;
                $placeholders[] = $key;
                $parameters[$key] = $id;
            }
            $collectionConditions[] = 'id IN (' . implode(',', $placeholders) . ')';
        }
        if ($ownerHash !== null) {
            $collectionConditions[] = 'owner_hash = :collection_owner_hash';
            $parameters[':collection_owner_hash'] = $ownerHash;
        }
        if ($collectionConditions === []) {
            json_response(['palettes' => []]);
        }
        $conditions[] = '(' . implode(' OR ', $collectionConditions) . ')';
        $order = 'created_at DESC, id DESC';
    } elseif ($feed === 'popular') {
        $period = validate_input($_GET['period'] ?? 'month', 'enum', [
            'values' => ['month', 'year', 'all'],
        ]);
        if ($period === null) {
            json_response(['error' => $copy['api']['invalid_period']], 400);
        }
        if ($period === 'month') {
            $conditions[] = 'created_at >= DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 MONTH)';
        } elseif ($period === 'year') {
            $conditions[] = 'created_at >= DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 YEAR)';
        }
        $order = 'likes DESC, created_at DESC';
    } elseif ($feed === 'random') {
        $excludedIds = $_GET['exclude'] ?? '';
        if (validate_input($excludedIds, 'string') === null) {
            json_response(['error' => $copy['api']['invalid_random_page']], 400);
        }
        $excludedIds = array_slice(array_unique(array_filter(
            array_map(static fn (string $id): ?int => validate_input($id, 'id'), explode(',', $excludedIds)),
            static fn (?int $id): bool => $id !== null
        )), 0, 500);
        if ($excludedIds !== []) {
            $placeholders = [];
            foreach ($excludedIds as $index => $id) {
                $key = ':exclude' . $index;
                $placeholders[] = $key;
                $parameters[$key] = $id;
            }
            $conditions[] = 'id NOT IN (' . implode(',', $placeholders) . ')';
        }
        $order = 'RAND()';
    } else {
        $order = 'created_at DESC, id DESC';
    }

    $query = validate_input($_GET['q'] ?? '', 'string');
    if ($query === null) {
        json_response(['error' => $copy['api']['invalid_search']], 400);
    }
    $query = trim($query);
    if ($query !== '') {
        $conditions[] = '(tags LIKE :tag_search OR colors LIKE :color_search OR c1 LIKE :hex1 OR c2 LIKE :hex2 OR c3 LIKE :hex3 OR c4 LIKE :hex4)';
        $parameters[':tag_search'] = '%' . $query . '%';
        $parameters[':color_search'] = '%' . $query . '%';
        foreach (['c1', 'c2', 'c3', 'c4'] as $index => $_column) {
            $parameters[':hex' . ($index + 1)] = '%' . ltrim($query, '#') . '%';
        }
    }
    $tag = validate_input($_GET['tag'] ?? '', 'string');
    if ($tag === null) {
        json_response(['error' => $copy['api']['invalid_tag']], 400);
    }
    $tag = strtolower(trim($tag));
    if ($tag !== '') {
        if (!preg_match('/^[a-z-]{1,30}$/', $tag)) {
            json_response(['error' => $copy['api']['invalid_tag']], 400);
        }
        $conditions[] = "FIND_IN_SET(:tag, tags) > 0";
        $parameters[':tag'] = $tag;
    }

    $colorTag = validate_input($_GET['color_tag'] ?? '', 'string');
    if ($colorTag === null) {
        json_response(['error' => $copy['api']['invalid_color_tag']], 400);
    }
    $colorTag = strtolower(trim($colorTag));
    if ($colorTag !== '') {
        if (!in_array($colorTag, $copy['color_tags'], true)) {
            json_response(['error' => $copy['api']['invalid_color_tag']], 400);
        }
        $conditions[] = 'FIND_IN_SET(:color_tag, colors) > 0';
        $parameters[':color_tag'] = $colorTag;
    }

    $where = $conditions === [] ? '' : 'WHERE ' . implode(' AND ', $conditions);
    $statement = db()->prepare("SELECT id, c1, c2, c3, c4, tags, colors, owner_hash, likes, created_at FROM palettes {$where} ORDER BY {$order} LIMIT :limit OFFSET :offset");
    foreach ($parameters as $key => $value) {
        $statement->bindValue($key, $value, PDO::PARAM_STR);
    }
    $statement->bindValue(':limit', $limit, PDO::PARAM_INT);
    $statement->bindValue(':offset', $offset, PDO::PARAM_INT);
    $statement->execute();
    $palettes = $statement->fetchAll();
    foreach ($palettes as &$palette) {
        $palette['is_mine'] = $ownerHash !== null
            && is_string($palette['owner_hash'])
            && hash_equals($palette['owner_hash'], $ownerHash);
        unset($palette['owner_hash']);
    }
    unset($palette);
    json_response(['palettes' => $palettes]);
} catch (Throwable $error) {
    error_log($error->getMessage());
    json_response(['error' => $copy['api']['load_failed']], 500);
}
