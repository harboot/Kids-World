<?php

declare(strict_types=1);

namespace CharacterLab;

use RuntimeException;

function reserveGeneration(array $config, int $now): void
{
    $dir = realpath($config['stateDir']);
    if ($dir === false || !is_dir($dir) || !is_writable($dir)) {
        throw new RuntimeException('Private rate-limit directory is unavailable.');
    }
    $lock = fopen($dir . '/quota.lock', 'c');
    if ($lock === false) {
        throw new RuntimeException('Could not open the quota lock.');
    }
    try {
        if (!flock($lock, LOCK_EX)) {
            throw new RuntimeException('Could not acquire the quota lock.');
        }
        $day = gmdate('Y-m-d', $now);
        $path = $dir . '/quota.json';
        $state = ['day' => $day, 'count' => 0, 'recent' => []];
        if (file_exists($path)) {
            $stored = json_decode((string) file_get_contents($path), true, 8, JSON_THROW_ON_ERROR);
            if (!is_array($stored) || !is_string($stored['day'] ?? null) || !is_int($stored['count'] ?? null) ||
                $stored['count'] < 0 || !is_array($stored['recent'] ?? null)) {
                throw new RuntimeException('Invalid quota state.');
            }
            $state['recent'] = $stored['recent'];
            if ($stored['day'] === $day) {
                $state['count'] = $stored['count'];
            }
        }
        $state['recent'] = array_values(array_filter(
            $state['recent'],
            static fn (int $stamp): bool => $stamp > $now - 60,
        ));
        if ($state['count'] >= $config['perDay']) {
            throw new ApiError(429, 'The daily generation limit has been reached.', 86400 - ($now % 86400));
        }
        if (count($state['recent']) >= $config['perMinute']) {
            throw new ApiError(429, 'Too many generation requests. Try again shortly.', max(1, $state['recent'][0] + 60 - $now));
        }
        $state['count']++;
        $state['recent'][] = $now;
        $temporary = tempnam($dir, 'quota-');
        if ($temporary === false) {
            throw new RuntimeException('Could not stage quota state.');
        }
        try {
            $data = json_encode($state, JSON_THROW_ON_ERROR);
            if (file_put_contents($temporary, $data) !== strlen($data) || !rename($temporary, $path)) {
                throw new RuntimeException('Could not save quota state.');
            }
        } finally {
            if (file_exists($temporary)) {
                unlink($temporary);
            }
        }
    } finally {
        fclose($lock);
    }
}
