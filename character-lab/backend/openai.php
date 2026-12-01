<?php

declare(strict_types=1);

namespace CharacterLab;

use JsonException;
use RuntimeException;
use stdClass;

function encode(mixed $value): string
{
    return json_encode($value, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
}

function readDefinition(string $path): mixed
{
    $json = file_get_contents(dirname(__DIR__) . '/' . $path);
    if ($json === false) {
        throw new RuntimeException('A Character Lab definition is unavailable.');
    }
    return json_decode($json, false, 64, JSON_THROW_ON_ERROR);
}

function responsesRequest(array $config, stdClass $instruction, stdClass $limits): array
{
    $template = file_get_contents(__DIR__ . '/system-prompt.txt');
    if ($template === false) {
        throw new RuntimeException('The system prompt is unavailable.');
    }
    $references = [
        'Humanoid rig' => readDefinition('humanoid.json'),
        'Geometry schema' => readDefinition('schemas/geometry.schema.json'),
        'Character appearance patch schema' => readDefinition('schemas/character.schema.json'),
        'Animation schema' => readDefinition('schemas/animation.schema.json'),
        'Response envelope schema' => readDefinition('schemas/ai-response.schema.json'),
        'Session limits' => $limits,
        'Accessory example' => readDefinition('samples/accessories/sword.json'),
        'Fitted garment example' => readDefinition('samples/accessories/winter-jacket.json'),
        'Hollow vessel and side-handle example' => readDefinition('samples/accessories/saucepan.json'),
        'Animation example' => readDefinition('samples/animations/wave.json'),
    ];
    foreach ($references as $name => $definition) {
        $template .= "\n\n" . $name . "\n" . encode($definition);
    }
    return [
        'model' => $config['model'],
        'reasoning' => ['effort' => $config['reasoning']],
        'max_output_tokens' => $config['maxTokens'],
        'store' => $config['store'],
        'text' => ['format' => ['type' => 'json_object']],
        'instructions' => $template,
        'input' => [[
            'role' => 'user',
            'content' => [[
                'type' => 'input_text',
                'text' => "Return a valid JSON object only.\n\n" . encode(['instruction' => $instruction->prompt, 'currentSession' => $instruction->context]),
            ]],
        ]],
    ];
}

function callOpenAi(array $config, array $payload): string
{
    $curl = curl_init('https://api.openai.com/v1/responses');
    if ($curl === false) {
        throw new RuntimeException('Could not initialize OpenAI transport.');
    }
    $response = '';
    curl_setopt_array($curl, [
        CURLOPT_POST => true,
        CURLOPT_HTTPHEADER => [
            'Authorization: Bearer ' . $config['key'],
            'Content-Type: application/json',
        ],
        CURLOPT_POSTFIELDS => encode($payload),
        CURLOPT_CONNECTTIMEOUT => min(10, $config['timeout']),
        CURLOPT_TIMEOUT => $config['timeout'],
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
        CURLOPT_WRITEFUNCTION => static function ($handle, string $chunk) use (&$response): int {
            if (strlen($response) + strlen($chunk) > 2097152) {
                return 0;
            }
            $response .= $chunk;
            return strlen($chunk);
        },
    ]);
    try {
        $success = curl_exec($curl);
        $status = curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
        if ($success === false) {
            if (curl_errno($curl) === CURLE_OPERATION_TIMEDOUT) {
                throw new ApiError(504, 'Generation timed out.');
            }
            throw new ApiError(502, 'The generation provider could not be reached.');
        }
        if ($status === 429) {
            throw new ApiError(503, 'The generation provider is temporarily busy.');
        }
        if ($status < 200 || $status >= 300) {
            $error = json_decode($response, true);
            $details = $error['error'] ?? [];
            error_log('Character Lab OpenAI Error: ' . json_encode([
                'http_status' => $status,
                'model' => $config['model'],
                'type' => $details['type'] ?? 'unknown',
                'code' => $details['code'] ?? 'unknown',
                'param' => $details['param'] ?? null,
            ]));
            throw new ApiError(502, 'The generation provider could not complete the request.');
        }
        return $response;
    } finally {
        unset($curl);
    }
}

function extractOpenAiOutput(string $raw, int $maxOperations): stdClass
{
    try {
        $response = json_decode($raw, false, 64, JSON_THROW_ON_ERROR);
        if (($response->status ?? null) !== 'completed' || !empty($response->incomplete_details) ||
            !empty($response->error) || !is_array($response->output ?? null)) {
            throw new ApiError(502, 'The generation provider returned an incomplete response.');
        }
        $messages = [];
        foreach ($response->output as $item) {
            if (($item->type ?? null) === 'reasoning') {
                continue;
            }
            if (($item->type ?? null) !== 'message' || ($item->role ?? null) !== 'assistant' ||
                ($item->status ?? null) !== 'completed' || !is_array($item->content ?? null)) {
                throw new ApiError(502, 'The generation provider returned an incomplete response.');
            }
            $text = '';
            foreach ($item->content as $part) {
                if (($part->type ?? null) === 'refusal') {
                    throw new ApiError(422, 'The generation provider declined the instruction.');
                }
                if (($part->type ?? null) !== 'output_text' || !is_string($part->text ?? null)) {
                    throw new ApiError(502, 'The generation provider returned an unexpected response.');
                }
                $text .= $part->text;
            }
            $messages[] = $text;
        }
        if (count($messages) !== 1) {
            throw new ApiError(502, 'The generation provider returned an unexpected response.');
        }
        $result = json_decode($messages[0], false, 64, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        throw new ApiError(502, 'The generation provider returned invalid JSON.');
    }
    if (!$result instanceof stdClass || ($result->version ?? null) !== 1 ||
        !is_string($result->message ?? null) || trim($result->message) === '' || strlen($result->message) > 2000 ||
        !is_array($result->operations ?? null) || count($result->operations) > $maxOperations) {
        throw new ApiError(502, 'The generation provider returned an invalid response envelope.');
    }
    return $result;
}
