<?php

declare(strict_types=1);

namespace CharacterLab;

use RuntimeException;

function env(string $name, string $default = ''): string
{
    $value = getenv($name);
    return $value === false ? $default : trim($value);
}

function integerEnv(string $name, int $default, int $min, int $max): int
{
    $value = filter_var(env($name, (string) $default), FILTER_VALIDATE_INT, [
        'options' => ['min_range' => $min, 'max_range' => $max],
    ]);
    if ($value === false) {
        throw new RuntimeException('Invalid numeric configuration.');
    }
    return $value;
}

function loadConfig(): array
{
    $settings = [
        'key' => env('OPENAI_API_KEY'),
        'model' => env('OPENAI_MODEL', 'gpt-6-luna'),
        'reasoning' => env('OPENAI_REASONING_EFFORT', 'low'),
        'maxTokens' => integerEnv('OPENAI_MAX_OUTPUT_TOKENS', 6000, 512, 32000),
        'store' => filter_var(env('OPENAI_STORE', 'false'), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE),
        'timeout' => integerEnv('OPENAI_TIMEOUT', 90, 1, 300),
        'token' => env('CHARACTER_LAB_ACCESS_TOKEN'),
        'stateDir' => env('CHARACTER_LAB_STATE_DIR', dirname(__DIR__) . '/.character-lab-state'),
        'perMinute' => integerEnv('CHARACTER_LAB_RATE_LIMIT', 6, 1, 120),
        'perDay' => integerEnv('CHARACTER_LAB_DAILY_LIMIT', 50, 1, 10000),
    ];
    $settings['origins'] = array_values(array_filter(array_map('trim', explode(',', env('CHARACTER_LAB_ALLOWED_ORIGINS')))));
    if (!preg_match('/^[!-~]{1,512}$/D', $settings['key']) ||
        !preg_match('/^[!-~]{24,256}$/D', $settings['token']) ||
        !preg_match('/^[a-zA-Z0-9_.:-]{1,120}$/D', $settings['model']) ||
        !in_array($settings['reasoning'], ['none', 'minimal', 'low', 'medium', 'high', 'xhigh'], true) ||
        $settings['store'] === null || !$settings['origins'] || !str_starts_with($settings['stateDir'], '/')) {
        throw new RuntimeException('Missing or invalid service configuration.');
    }
    foreach ($settings['origins'] as $origin) {
        if (!preg_match('~^https?://(?:[a-zA-Z0-9.-]+|\[[a-fA-F0-9:]+\])(?::[0-9]{1,5})?$~D', $origin)) {
            throw new RuntimeException('Invalid allowed origin.');
        }
    }
    return $settings;
}
