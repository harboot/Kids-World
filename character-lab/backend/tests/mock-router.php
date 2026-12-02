<?php

declare(strict_types=1);

namespace CharacterLab;

require dirname(__DIR__) . '/service.php';

ini_set('display_errors', '0');

serveGeneration(static function (array $config, array $payload): string {
    file_put_contents(getenv('TEST_CALLS_FILE'), encode([
        'timeout' => $config['timeout'],
        'payload' => $payload,
    ]) . "\n", FILE_APPEND | LOCK_EX);
    $text = $payload['input'][0]['content'][0]['text'];
    $prefix = "Return a valid JSON object only.\n\n";
    if (!str_starts_with($text, $prefix)) {
        throw new \RuntimeException('Unexpected provider input format.');
    }
    $input = json_decode(substr($text, strlen($prefix)), false, 64, JSON_THROW_ON_ERROR);
    if ($input->instruction === 'provider timeout') {
        throw new ApiError(504, 'Generation timed out.');
    }
    if ($input->instruction === 'provider failure') {
        throw new ApiError(502, 'The generation provider could not complete the request.');
    }
    if ($input->instruction === 'internal failure') {
        throw new \RuntimeException('private upstream diagnostic');
    }
    $result = encode([
        'version' => 1,
        'message' => 'Mocked generation completed.',
        'operations' => [],
    ]);
    $part = ['type' => 'output_text', 'text' => $result];
    $response = [
        'status' => 'completed',
        'output' => [
            ['type' => 'reasoning', 'summary' => []],
            ['type' => 'message', 'role' => 'assistant', 'status' => 'completed', 'content' => [$part]],
        ],
    ];
    switch ($input->instruction) {
        case 'truncated response':
            $response['status'] = 'incomplete';
            $response['incomplete_details'] = ['reason' => 'max_output_tokens'];
            break;
        case 'refused response':
            $response['output'][1]['content'][] = ['type' => 'refusal', 'refusal' => 'private detail'];
            break;
        case 'partial JSON':
            $response['output'][1]['content'][0]['text'] = '{"version":1';
            break;
        case 'invalid envelope':
            $response['output'][1]['content'][0]['text'] = '{"version":2,"operations":[]}';
            break;
    }
    return encode($response);
}, isset($_SERVER['HTTP_X_TEST_TIME']) ? (int) $_SERVER['HTTP_X_TEST_TIME'] : null);
