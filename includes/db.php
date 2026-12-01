<?php
declare(strict_types=1);

function db(): PDO
{
    static $connection = null;
    if ($connection instanceof PDO) {
        return $connection;
    }

    $host = getenv('DB_HOST') ?: '127.0.0.1';
    $name = getenv('DB_NAME') ?: 'colores';
    $user = getenv('DB_USER') ?: 'root';
    $password = getenv('DB_PASSWORD') ?: '';
    $connection = new PDO(
        "mysql:host={$host};dbname={$name};charset=utf8mb4",
        $user,
        $password,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]
    );
    return $connection;
}

function json_response(array $payload, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: no-store, private');
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function request_json(): array
{
    $body = json_decode((string) file_get_contents('php://input'), true);
    return is_array($body) ? $body : [];
}

function validate_input(mixed $value, string $type, array $options = []): mixed
{
    switch ($type) {
        case 'id':
            return filter_var($value, FILTER_VALIDATE_INT) !== false && (int) $value > 0
                ? (int) $value
                : null;
        case 'integer':
            $integer = filter_var($value, FILTER_VALIDATE_INT);
            if ($integer === false) {
                return null;
            }
            if (isset($options['min']) && $integer < $options['min']) {
                return null;
            }
            if (isset($options['max']) && $integer > $options['max']) {
                return null;
            }
            return $integer;
        case 'string':
            return is_string($value) ? $value : null;
        case 'enum':
            return is_string($value) && in_array($value, $options['values'], true) ? $value : null;
        case 'boolean':
            return is_bool($value) ? $value : null;
        case 'owner_token':
            return is_string($value)
                && preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i', $value)
                    ? strtolower($value)
                    : null;
        case 'string_list':
            if (!is_array($value)) {
                return null;
            }
            foreach ($value as $item) {
                if (!is_string($item)) {
                    return null;
                }
            }
            return array_values(array_unique(array_map(
                static fn (string $item): string => strtolower(trim($item)),
                $value
            )));
        default:
            throw new InvalidArgumentException('unknown input validation type');
    }
}
