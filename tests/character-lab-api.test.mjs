import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const root = fileURLToPath(new URL('..', import.meta.url));
const backend = fileURLToPath(new URL('../character-lab/backend/tests/mock-router.php', import.meta.url));
const phpAvailable = spawnSync('php', ['-v'], { stdio: 'ignore' }).status === 0;
const php = { skip: phpAvailable ? false : 'PHP CLI is required for backend tests.' };
const origin = 'https://harboot.github.io';
const token = 'mock-private-token-for-tests-only';
const context = { accessories: [], animations: [], activeActionId: null };
const payload = (prompt = 'Tambahkan mahkota.', current = context) => JSON.stringify({ version: 1, prompt, context: current });
const auth = { Origin: origin, 'Content-Type': 'application/json', Authorization: 'Bearer ' + token };

async function startMock(t, overrides = {}) {
  const directory = await mkdtemp(join(tmpdir(), 'kids-world-php-tests-'));
  const callsFile = join(directory, 'calls.jsonl');
  const socket = createServer().listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const { port } = socket.address();
  socket.close();
  await once(socket, 'close');

  const env = { ...process.env };
  for (const name of Object.keys(env)) {
    if (name.startsWith('CHARACTER_LAB_') || name.startsWith('OPENAI_')) delete env[name];
  }
  const processHandle = spawn('php', ['-S', '127.0.0.1:' + port, '-t', directory, backend], {
    cwd: root,
    env: {
      ...env, OPENAI_API_KEY: 'mock-upstream-key', CHARACTER_LAB_ACCESS_TOKEN: token,
      CHARACTER_LAB_ALLOWED_ORIGINS: origin, CHARACTER_LAB_STATE_DIR: directory,
      CHARACTER_LAB_RATE_LIMIT: '80', TEST_CALLS_FILE: callsFile, ...overrides,
    },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  const stopped = once(processHandle, 'exit');
  t.after(async () => {
    if (processHandle.exitCode === null && processHandle.signalCode === null) processHandle.kill();
    await stopped;
    await rm(directory, { recursive: true, force: true });
  });
  await new Promise((resolve, reject) => {
    let logs = '';
    processHandle.once('error', reject);
    processHandle.once('exit', code => reject(new Error(`PHP server exited (${code}): ${logs}`)));
    processHandle.stderr.on('data', chunk => {
      logs += chunk.toString();
      if (logs.includes('Development Server') && logs.includes('started')) resolve();
    });
  });

  return {
    send: (body = payload(), options = {}) => fetch(`http://127.0.0.1:${port}/generate.php`, {
      method: 'POST', headers: auth, body, ...options,
    }),
    calls: async () => {
      const lines = await readFile(callsFile, 'utf8').catch(error => {
        if (error.code === 'ENOENT') return '';
        throw error;
      });
      return lines.trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
    },
  };
}

test('PHP endpoint enforces the method, exact CORS allowlist, bearer authentication, and request limits', php, async t => {
  const mock = await startMock(t);
  const preflight = await mock.send(null, {
    method: 'OPTIONS',
    headers: { Origin: origin, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization,content-type' },
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('Access-Control-Allow-Origin'), origin);
  assert.equal(preflight.headers.get('Access-Control-Allow-Methods'), 'POST');
  assert.match(preflight.headers.get('Access-Control-Allow-Headers'), /Authorization/);
  assert.equal(preflight.headers.get('Access-Control-Allow-Credentials'), null);
  const lookalike = await mock.send(payload(), { headers: { ...auth, Origin: origin + '.invalid' } });
  assert.equal(lookalike.status, 403);
  assert.equal(lookalike.headers.get('Access-Control-Allow-Origin'), null);
  assert.equal((await mock.send(null, { method: 'GET' })).status, 405);
  assert.equal((await mock.send(payload(), { headers: { ...auth, Authorization: 'Bearer wrong' } })).status, 401);
  assert.equal((await mock.send(payload(), { headers: { Origin: origin, 'Content-Type': 'application/json' } })).status, 401);
  assert.equal((await mock.send(payload(), { headers: { ...auth, 'Content-Type': 'text/plain' } })).status, 415);
  assert.equal((await mock.send('x'.repeat(524289))).status, 413);
  assert.equal((await mock.send(payload('é'.repeat(2001)))).status, 400);
  assert.equal((await mock.send('{"version":1')).status, 400);
  assert.equal((await mock.send(payload('add hat', { ...context, activeActionId: 'missing' }))).status, 400);
  assert.equal((await mock.calls()).length, 0);

  const localAsset = { version: 1, id: 'red-hat', name: 'Topi Merah', socket: 'head', nodes: [] };
  const current = { ...context, accessories: [localAsset] };
  const valid = await mock.send(payload('Perbesar topinya\nTambahkan animasi.', current));
  assert.equal(valid.status, 200);
  assert.equal(valid.headers.get('Cache-Control'), 'no-store');
  assert.deepEqual(await valid.json(), { version: 1, message: 'Mocked generation completed.', operations: [] });
  const calls = await mock.calls();
  assert.equal(calls.length, 1);
  const [{ timeout, payload: request }] = calls;
  assert.equal(timeout, 90);
  assert.equal(request.model, 'gpt-6-luna');
  assert.deepEqual(request.reasoning, { effort: 'low' });
  assert.deepEqual(request.text, { format: { type: 'json_object' } });
  assert.equal(request.max_output_tokens, 6000);
  assert.equal(request.store, false);
  assert.equal(request.input.length, 1);
  assert.equal(request.input[0].role, 'user');
  assert.ok(request.input[0].content[0].text.startsWith('Return a valid JSON object only.\n\n'));
  assert.deepEqual(JSON.parse(request.input[0].content[0].text.split('\n\n')[1]), {
    instruction: 'Perbesar topinya\nTambahkan animasi.', currentSession: current,
  });
  assert.equal(JSON.stringify(request).includes(token), false);
  assert.equal(JSON.stringify(request).includes('mock-upstream-key'), false);
  assert.equal(request.instructions.includes('Perbesar topinya'), false);
  for (const label of ['Humanoid rig','Geometry schema','Character appearance patch schema','Animation schema','Response envelope schema','Session limits','Accessory example','Hollow vessel and side-handle example','Animation example']) {
    assert.ok(request.instructions.includes('\n\n' + label + '\n{'), label);
  }
  assert.ok(request.instructions.includes('"leftKnee"'));
  assert.ok(request.instructions.includes('"rightHand"'));
});

test('PHP reserves rolling-minute and daily quota before making the sole provider request', php, async t => {
  const mock = await startMock(t, { CHARACTER_LAB_RATE_LIMIT: '2', CHARACTER_LAB_DAILY_LIMIT: '3' });
  const at = (timestamp, text = 'Generate') => mock.send(payload(text), { headers: { ...auth, 'X-Test-Time': String(timestamp) } });
  assert.equal((await at(86410)).status, 200);
  assert.equal((await at(86411, 'provider timeout')).status, 504);
  const minute = await at(86412);
  assert.equal(minute.status, 429);
  assert.equal(minute.headers.get('Retry-After'), '58');
  assert.match((await minute.json()).error.message, /Too many/);
  assert.equal((await at(86480)).status, 200);
  const day = await at(86481);
  assert.equal(day.status, 429);
  assert.match((await day.json()).error.message, /daily generation limit/);
  assert.equal((await mock.calls()).length, 3);
  assert.equal((await at(172801)).status, 200);
  assert.equal((await mock.calls()).length, 4);
});

test('PHP rejects provider errors, incomplete output, refusals, and malformed JSON without retrying', php, async t => {
  const mock = await startMock(t, {
    OPENAI_MODEL: 'alternate-model', OPENAI_REASONING_EFFORT: 'medium', OPENAI_MAX_OUTPUT_TOKENS: '4096', OPENAI_TIMEOUT: '33',
  });
  for (const [text, status, message] of [
    ['provider timeout', 504, /timed out/],
    ['provider failure', 502, /could not complete/],
    ['truncated response', 502, /incomplete/],
    ['refused response', 422, /declined/],
    ['partial JSON', 502, /invalid JSON/],
    ['invalid envelope', 502, /invalid response envelope/],
    ['internal failure', 503, /unavailable/],
  ]) {
    const reply = await mock.send(payload(text));
    assert.equal(reply.status, status, text);
    const error = (await reply.json()).error.message;
    assert.match(error, message);
    assert.doesNotMatch(error, /private|upstream diagnostic|max_output_tokens/);
  }
  const calls = await mock.calls();
  assert.equal(calls.length, 7);
  assert.equal(calls[0].timeout, 33);
  assert.equal(calls[0].payload.model, 'alternate-model');
  assert.equal(calls[0].payload.reasoning.effort, 'medium');
  assert.equal(calls[0].payload.max_output_tokens, 4096);
});

test('PHP fails closed when private configuration is missing', php, () => {
  const entry = fileURLToPath(new URL('../character-lab/backend/generate.php', import.meta.url));
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) =>
    !key.startsWith('CHARACTER_LAB_') && !key.startsWith('OPENAI_')));
  const reply = execFileSync('php', [entry], { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  assert.deepEqual(JSON.parse(reply), { error: { message: 'The generation service is unavailable.' } });
});

test('PHP accepts the current character appearance context and forwards it to the provider', php, async t => {
  const mock=await startMock(t);
  const appearance={version:1,id:'character-base',body:{preset:'muscular',height:2.2},skin:{color:'#4B973F'}};
  const current={...context,character:appearance};
  assert.equal((await mock.send(payload('Make the hair shorter',current))).status,200);
  const [{payload:request}]=await mock.calls();
  assert.deepEqual(JSON.parse(request.input[0].content[0].text.split('\n\n')[1]).currentSession.character,appearance);
  assert.equal((await mock.send(payload('Edit',{...context,character:{...appearance,id:'wrong'}}))).status,400);
  assert.equal((await mock.send(payload('Edit',{...context,character:{...appearance,body:[]}}))).status,400);
});
