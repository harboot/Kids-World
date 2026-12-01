<?php

declare(strict_types=1);

namespace CharacterLab;

use JsonException;
use RuntimeException;
use stdClass;
use Throwable;

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/rate-limit.php';
require_once __DIR__ . '/openai.php';

final class ApiError extends RuntimeException
{
    public function __construct(public readonly int $status, string $message, public readonly ?int $retryAfter = null)
    {
        parent::__construct($message);
    }
}

function assetId(mixed $id): bool
{
    return is_string($id) && preg_match('/^[a-z][a-zA-Z0-9-]{0,47}$/D', $id) === 1;
}

function parseRequest(string $raw, stdClass $limits): stdClass
{
    try {
        $request = json_decode($raw, false, 64, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        throw new ApiError(400, 'Send a valid JSON request.');
    }
    if (!$request instanceof stdClass || count((array) $request) !== 3 || ($request->version ?? null) !== 1 ||
        !is_string($request->prompt ?? null) || trim($request->prompt) === '' || strlen($request->prompt) > $limits->promptBytes ||
        !(($request->context ?? null) instanceof stdClass)) {
        throw new ApiError(400, 'Invalid generation request or prompt length.');
    }

    $context = $request->context;
    if (array_diff(array_keys((array) $context), ['accessories','animations','activeActionId','character']) || !is_array($context->accessories ?? null) ||
        !is_array($context->animations ?? null) || !property_exists($context, 'activeActionId') ||
        count($context->accessories) > $limits->accessories || count($context->animations) > $limits->animations ||
        strlen(encode($context)) > $limits->contextBytes) {
        throw new ApiError(400, 'Invalid or excessive session context.');
    }
    if (property_exists($context, 'character')) {
        $appearance = $context->character;
        if (!$appearance instanceof stdClass || ($appearance->version ?? null) !== 1 ||
            ($appearance->id ?? null) !== 'character-base' || strlen(encode($appearance)) > 16384 ||
            array_diff(array_keys((array) $appearance), ['version','id','body','skin','face','hair','clothing'])) {
            throw new ApiError(400, 'Invalid character appearance context.');
        }
        foreach (['body','skin','face','hair','clothing'] as $section) {
            if (property_exists($appearance, $section) && !($appearance->$section instanceof stdClass)) {
                throw new ApiError(400, 'Invalid character appearance section.');
            }
        }
    }
    $ids = [];
    $nodes = 0;
    $keyframes = 0;
    foreach (['accessory' => $context->accessories, 'animation' => $context->animations] as $type => $assets) {
        $field = $type === 'accessory' ? 'nodes' : 'tracks';
        foreach ($assets as $asset) {
            if (!$asset instanceof stdClass || ($asset->version ?? null) !== 1 || !assetId($asset->id ?? null) ||
                in_array($asset->id, ['walk','character-base'], true) || isset($ids[$asset->id]) || !is_string($asset->name ?? null) ||
                !is_array($asset->$field ?? null)) {
                throw new ApiError(400, 'Invalid asset in session context.');
            }
            $ids[$asset->id] = $type;
            if ($type === 'accessory') {
                $nodes += count($asset->nodes);
            } else {
                foreach ($asset->tracks as $track) {
                    if (!is_array($track->keys ?? null)) {
                        throw new ApiError(400, 'Invalid animation in session context.');
                    }
                    $keyframes += count($track->keys);
                }
            }
        }
    }
    if ($nodes > $limits->nodes || $keyframes > $limits->keyframes) {
        throw new ApiError(400, 'The session exceeds its resource limits.');
    }
    $active = $context->activeActionId;
    if ($active !== null && (!assetId($active) || ($ids[$active] ?? null) !== 'animation')) {
        throw new ApiError(400, 'Invalid active action in session context.');
    }
    $request->prompt = trim($request->prompt);
    return $request;
}

function serveGeneration(?callable $transport = null, ?int $now = null): void
{
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    header('Vary: Origin');
    header('Allow: POST, OPTIONS');
    try {
        $config = loadConfig();
        $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
        if (!in_array($origin, $config['origins'], true)) {
            throw new ApiError(403, 'Origin is not allowed.');
        }
        header('Access-Control-Allow-Origin: ' . $origin);
        $method = $_SERVER['REQUEST_METHOD'] ?? '';
        if ($method === 'OPTIONS') {
            if (($_SERVER['HTTP_ACCESS_CONTROL_REQUEST_METHOD'] ?? '') !== 'POST') {
                throw new ApiError(405, 'Use POST to generate assets.');
            }
            header('Access-Control-Allow-Methods: POST');
            header('Access-Control-Allow-Headers: Authorization, Content-Type');
            header('Access-Control-Max-Age: 600');
            http_response_code(204);
            return;
        }
        if ($method !== 'POST') {
            throw new ApiError(405, 'Use POST to generate assets.');
        }
        $authorization = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
        if (!preg_match('/^Bearer ([!-~]{1,256})$/Di', $authorization, $match) ||
            !hash_equals($config['token'], $match[1])) {
            throw new ApiError(401, 'A valid access token is required.');
        }
        $type = strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '', 2)[0]));
        if ($type !== 'application/json') {
            throw new ApiError(415, 'Send an application/json request.');
        }
        $limits = readDefinition('ai-limits.json');
        if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > $limits->requestBytes) {
            throw new ApiError(413, 'The generation request is too large.');
        }
        $raw = file_get_contents('php://input', false, null, 0, $limits->requestBytes + 1);
        if ($raw === false || strlen($raw) > $limits->requestBytes) {
            throw new ApiError(413, 'The generation request is too large.');
        }
        $instruction = parseRequest($raw, $limits);
        $payload = responsesRequest($config, $instruction, $limits);
        reserveGeneration($config, $now ?? time());
        $output = ($transport ?? __NAMESPACE__ . '\\callOpenAi')($config, $payload);
        echo encode(extractOpenAiOutput($output, $limits->operations));
    } catch (ApiError $error) {
        http_response_code($error->status);
        if ($error->retryAfter !== null) {
            header('Retry-After: ' . $error->retryAfter);
        }
        echo encode(['error' => ['message' => $error->getMessage()]]);
    } catch (Throwable $error) {
        error_log('Character Lab generation failed (' . get_class($error) . ').');
        http_response_code(503);
        echo '{"error":{"message":"The generation service is unavailable."}}';
    }
}
