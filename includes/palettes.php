<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

function select_palette_rows(
    string $where,
    array $parameters,
    string $order,
    ?int $limit = null,
    int $offset = 0
): array {
    $pagination = '';
    $types = [];
    if ($limit !== null) {
        $pagination = ' LIMIT :limit OFFSET :offset';
        $parameters[':limit'] = $limit;
        $parameters[':offset'] = $offset;
        $types = [':limit' => PDO::PARAM_INT, ':offset' => PDO::PARAM_INT];
    }

    $statement = db_execute(
        "SELECT id, c1, c2, c3, c4, tags, colors, owner_hash, likes, created_at, TIMESTAMPDIFF(SECOND, created_at, NOW()) AS age_s FROM palettes {$where} ORDER BY {$order}{$pagination}",
        $parameters,
        $types
    );
    return $statement->fetchAll();
}

function format_palette_age(int $ageSeconds): string
{
    $ageSeconds = max(0, $ageSeconds);
    if ($ageSeconds < 60) {
        return 'just now';
    }

    foreach ([
        31536000 => 'year',
        2592000 => 'month',
        604800 => 'week',
        86400 => 'day',
        3600 => 'hour',
        60 => 'minute',
    ] as $seconds => $unit) {
        if ($ageSeconds >= $seconds) {
            $count = intdiv($ageSeconds, $seconds);
            return $count . ' ' . $unit . ($count === 1 ? '' : 's');
        }
    }

    return 'just now';
}
