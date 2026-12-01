<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    header('Allow: GET');
    json_response(['error' => 'method not allowed'], 405);
}

try {
    $feed = $_GET['feed'] ?? 'new';
    if (!is_string($feed)) {
        json_response(['error' => 'invalid feed'], 400);
    }
    if (!in_array($feed, ['new', 'popular', 'random', 'collection'], true)) {
        json_response(['error' => 'invalid feed'], 400);
    }
    $limit = filter_var($_GET['limit'] ?? 12, FILTER_VALIDATE_INT);
    $offset = filter_var($_GET['offset'] ?? 0, FILTER_VALIDATE_INT);
    if ($limit === false || $limit < 1 || $limit > 48 || $offset === false || $offset < 0) {
        json_response(['error' => 'invalid page'], 400);
    }

    $conditions = [];
    $parameters = [];
    if ($feed === 'collection') {
        $collectionIds = $_GET['ids'] ?? '';
        if (!is_string($collectionIds)) {
            json_response(['error' => 'invalid collection'], 400);
        }
        $ids = array_values(array_filter(
            array_map('valid_palette_id', explode(',', $collectionIds)),
            static fn (?int $id): bool => $id !== null
        ));
        if ($ids === []) {
            json_response(['palettes' => []]);
        }
        $placeholders = [];
        $orderedIds = array_slice(array_unique($ids), 0, 500);
        foreach ($orderedIds as $index => $id) {
            $key = ':collection' . $index;
            $placeholders[] = $key;
            $parameters[$key] = $id;
        }
        $conditions[] = 'id IN (' . implode(',', $placeholders) . ')';
        $order = 'FIELD(id, ' . implode(',', array_map('intval', $orderedIds)) . ')';
    } elseif ($feed === 'popular') {
        $period = $_GET['period'] ?? 'month';
        if (!is_string($period)) {
            json_response(['error' => 'invalid period'], 400);
        }
        if (!in_array($period, ['month', 'year', 'all'], true)) {
            json_response(['error' => 'invalid period'], 400);
        }
        if ($period === 'month') {
            $conditions[] = 'created_at >= DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 MONTH)';
        } elseif ($period === 'year') {
            $conditions[] = 'created_at >= DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 YEAR)';
        }
        $order = 'likes DESC, created_at DESC';
    } elseif ($feed === 'random') {
        $excludedIds = $_GET['exclude'] ?? '';
        if (!is_string($excludedIds)) {
            json_response(['error' => 'invalid random page'], 400);
        }
        $excludedIds = array_slice(array_unique(array_filter(
            array_map('valid_palette_id', explode(',', $excludedIds)),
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

    $query = $_GET['q'] ?? '';
    if (!is_string($query)) {
        json_response(['error' => 'invalid search'], 400);
    }
    $query = trim($query);
    if ($query !== '') {
        $conditions[] = '(tags LIKE :tag_search OR c1 LIKE :hex1 OR c2 LIKE :hex2 OR c3 LIKE :hex3 OR c4 LIKE :hex4)';
        $parameters[':tag_search'] = '%' . $query . '%';
        foreach (['c1', 'c2', 'c3', 'c4'] as $index => $_column) {
            $parameters[':hex' . ($index + 1)] = '%' . ltrim($query, '#') . '%';
        }
    }
    $tag = $_GET['tag'] ?? '';
    if (!is_string($tag)) {
        json_response(['error' => 'invalid tag'], 400);
    }
    $tag = strtolower(trim($tag));
    if ($tag !== '') {
        if (!preg_match('/^[a-z-]{1,30}$/', $tag)) {
            json_response(['error' => 'invalid tag'], 400);
        }
        $conditions[] = "FIND_IN_SET(:tag, tags) > 0";
        $parameters[':tag'] = $tag;
    }

    $where = $conditions === [] ? '' : 'WHERE ' . implode(' AND ', $conditions);
    $statement = db()->prepare("SELECT id, c1, c2, c3, c4, tags, likes, created_at FROM palettes {$where} ORDER BY {$order} LIMIT :limit OFFSET :offset");
    foreach ($parameters as $key => $value) {
        $statement->bindValue($key, $value, PDO::PARAM_STR);
    }
    $statement->bindValue(':limit', $limit, PDO::PARAM_INT);
    $statement->bindValue(':offset', $offset, PDO::PARAM_INT);
    $statement->execute();
    json_response(['palettes' => $statement->fetchAll()]);
} catch (Throwable $error) {
    error_log($error->getMessage());
    json_response(['error' => 'unable to load palettes'], 500);
}
