<?php

declare(strict_types=1);

ini_set('display_errors', '0');
$privateDir = getenv('CHARACTER_LAB_PRIVATE_DIR') ?: __DIR__;
$service = $privateDir . '/service.php';
if (!is_file($service)) {
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    http_response_code(503);
    echo '{"error":{"message":"The generation service is unavailable."}}';
    return;
}
require $service;
\CharacterLab\serveGeneration();
