<?php
declare(strict_types=1);

function db(): PDO
{
    static $connection = null;
    if ($connection instanceof PDO) {
        return $connection;
    }

    try {
        $connection = open_database_connection(true);
    } catch (PDOException $error) {
        if (mysql_error_number($error) !== 1049) {
            throw $error;
        }
        install_database_once();
        $connection = open_database_connection(true);
    }

    return $connection;
}

function db_execute(string $sql, array $parameters = [], array $types = []): PDOStatement
{
    try {
        return execute_prepared_query($sql, $parameters, $types);
    } catch (PDOException $error) {
        if (mysql_error_number($error) === 1146) {
            install_database_once();
            try {
                return execute_prepared_query($sql, $parameters, $types);
            } catch (PDOException $retryError) {
                if (is_mysql_unreachable($retryError)) {
                    database_unavailable();
                }
                throw $retryError;
            }
        }
        if (is_mysql_unreachable($error)) {
            database_unavailable();
        }
        throw $error;
    }
}

function open_database_connection(bool $selectDatabase): PDO
{
    $host = getenv('DB_HOST') ?: 'localhost';
    $name = getenv('DB_NAME') ?: 'colores';
    $user = getenv('DB_USER') ?: 'root';
    $password = getenv('DB_PASS') ?: '';
    $dsn = "mysql:host={$host};charset=utf8mb4";
    if ($selectDatabase) {
        $dsn .= ';dbname=' . $name;
    }

    try {
        return new PDO($dsn, $user, $password, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    } catch (PDOException $error) {
        if (is_mysql_unreachable($error)) {
            database_unavailable();
        }
        throw $error;
    }
}

function execute_prepared_query(string $sql, array $parameters, array $types): PDOStatement
{
    $statement = db()->prepare($sql);
    foreach ($parameters as $key => $value) {
        $type = $types[$key] ?? match (true) {
            is_int($value) => PDO::PARAM_INT,
            is_bool($value) => PDO::PARAM_BOOL,
            $value === null => PDO::PARAM_NULL,
            default => PDO::PARAM_STR,
        };
        $statement->bindValue($key, $value, $type);
    }
    $statement->execute();
    return $statement;
}

function install_database_once(): void
{
    static $attempted = false;
    if ($attempted) {
        return;
    }
    $attempted = true;

    $name = getenv('DB_NAME') ?: 'colores';
    if (!preg_match('/^[a-zA-Z0-9_-]{1,64}$/', $name)) {
        throw new RuntimeException('invalid database name');
    }
    $databaseIdentifier = '`' . $name . '`';
    $installer = open_database_connection(false);
    $installer->exec("CREATE DATABASE IF NOT EXISTS {$databaseIdentifier} CHARACTER SET utf8mb4");
    $installer->exec("USE {$databaseIdentifier}");
    execute_sql_file($installer, __DIR__ . '/../sql/schema.sql');

    $paletteCount = (int) $installer->query('SELECT COUNT(*) FROM palettes')->fetchColumn();
    if ($paletteCount === 0) {
        execute_sql_file($installer, __DIR__ . '/../sql/seed.sql');
    }
}

function execute_sql_file(PDO $connection, string $path): void
{
    $sql = file_get_contents($path);
    if ($sql === false) {
        throw new RuntimeException('unable to read database setup file');
    }
    $connection->exec($sql);
}

function mysql_error_number(PDOException $error): ?int
{
    $errorInfo = $error->errorInfo ?? null;
    if (is_array($errorInfo) && isset($errorInfo[1]) && is_numeric($errorInfo[1])) {
        return (int) $errorInfo[1];
    }
    return is_numeric($error->getCode()) ? (int) $error->getCode() : null;
}

function is_mysql_unreachable(PDOException $error): bool
{
    return in_array(mysql_error_number($error), [2002, 2003, 2006, 2013], true);
}

function database_unavailable(): void
{
    http_response_code(503);
    header('Content-Type: text/plain; charset=utf-8');
    header('Cache-Control: no-store');
    echo 'start mysql in xampp, then refresh.';
    exit;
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
