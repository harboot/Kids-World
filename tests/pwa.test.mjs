import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { appendFile, cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { areas } from '../game.js';
import { createReleaseCache } from '../pwa/cache.js';
import { assetBase, sha256, validateManifest, versionFor } from '../pwa/release.js';

const manifest = JSON.parse(await readFile(new URL('../version.json', import.meta.url), 'utf8'));
const scope = new URL('https://example.test/Kids-World/');
const root = new URL('../', import.meta.url);
const snowEntry = './areas/snow-basin/index.js';
const previousSnowEntry = './areas/snow-basin.js';
const hiddenEntry = './areas/secret-apartment/index.js';
const hiddenThumbnail = './areas/secret-apartment/secret-apartment.jpg';

class MemoryStorage {
  caches = new Map();

  async keys() { return [...this.caches.keys()]; }

  async match(url, { cacheName }) {
    const entry = this.caches.get(cacheName)?.get(String(url));
    if (!entry) return undefined;
    return new Response(entry.body.slice(0), entry.init);
  }

  async delete(name) { return this.caches.delete(name); }

  async open(name) {
    if (!this.caches.has(name)) this.caches.set(name, new Map());
    const entries = this.caches.get(name);
    return { async put(url, response) {
      // CacheStorage persists bytes, not a chain of cloned live streams.
      const body = await response.arrayBuffer();
      entries.set(String(url), { body, init: { status: response.status, statusText: response.statusText, headers: [...response.headers] } });
    } };
  }
}

async function fixture(changes = {}, entries = manifest.files, optionalEntries = manifest.onDemandFiles) {
  const payloads = new Map();
  const hash = async ({ path }) => {
    const body = changes[path] ?? path;
    payloads.set(new URL(path, scope).href, body);
    return { path, revision: await sha256(new TextEncoder().encode(body)) };
  };
  const files = await Promise.all(entries.map(hash));
  const onDemandFiles = optionalEntries === null ? undefined : await Promise.all(optionalEntries.map(hash));
  return { manifest: { version: await versionFor(files, onDemandFiles), files, onDemandFiles }, payloads };
}

test('checked-in release matches the active areas and excludes removed areas', () => {
  execFileSync(process.execPath, ['scripts/generate-pwa-manifest.mjs', '--check'], { cwd: root });
  const paths = [...manifest.files, ...manifest.onDemandFiles].map(file => file.path);
  assert.ok(paths.includes('./areas/flower-garden/index.js'));
  assert.deepEqual([...new Set(paths.filter(path => path.startsWith('./areas/')).map(path => path.split('/')[2]))], ['flower-garden', 'home-decor', 'imagination', 'little-town', 'wardrobe-concert']);
});

test('the game entry and pinned Three.js resolve from local modules', async () => {
  const { startGame } = await import('../game.js');
  const { REVISION } = await import('../vendor/three.module.min.js');
  assert.equal(typeof startGame, 'function');
  assert.equal(REVISION, '179');
});

async function releaseWorkspace(t) {
  const fixtureRoot = await mkdtemp(join(tmpdir(), 'kids-world-release-'));
  t.after(() => rm(fixtureRoot, { recursive: true, force: true }));
  const files = ['version.json', 'sw.js', 'package.json', 'scripts',
    ...[...manifest.files, ...manifest.onDemandFiles].map(file => file.path)];
  await Promise.all(files.map(file => cp(new URL(file, root), join(fixtureRoot, file), { recursive: true })));
  await symlink(fileURLToPath(new URL('node_modules', root)), join(fixtureRoot, 'node_modules'), 'junction');
  function generate(...args) {
    return execFileSync(process.execPath, ['scripts/generate-pwa-manifest.mjs', ...args], {
      cwd: fixtureRoot, stdio: 'pipe',
    });
  }
  return { fixtureRoot, generate };
}

test('rejects invalid, duplicate, missing and out-of-scope manifest entries', async () => {
  await validateManifest(manifest);
  await assert.rejects(validateManifest({ version: '1.0.0', files: [] }));
  for (const files of [
    manifest.files.filter(file => file.path !== './area-catalog.js'),
    manifest.files.filter(file => file.path !== './area-stats.json'),
    manifest.files.filter(file => file.path !== './stats.html'),
    [...manifest.files, manifest.files.at(-1)],
    [{ path: './pwa/../version.json', revision: manifest.files[0].revision }, ...manifest.files],
  ]) {
    await assert.rejects(validateManifest({ version: await versionFor(files), files }));
  }
  for (const onDemandFiles of [
    [manifest.files[0], ...manifest.onDemandFiles],
    [...manifest.onDemandFiles, manifest.onDemandFiles.at(-1)],
    [{ ...manifest.onDemandFiles[0], path: './areas/../core/game.js' }],
  ]) {
    const version = await versionFor(manifest.files, onDemandFiles);
    await assert.rejects(validateManifest({ version, files: manifest.files, onDemandFiles }), /Invalid release file entry/);
  }
  await assert.rejects(validateManifest({ ...manifest, onDemandFiles: [] }), /fingerprint/);
});

test('keeps releases with the previous Snow Basin layout available as cached fallbacks', async () => {
  const previousEntries = [...manifest.files.map(({ path }) => ({ path })), { path: previousSnowEntry }]
    .sort((a, b) => a.path < b.path ? -1 : Number(a.path > b.path));
  const previous = await fixture({}, previousEntries, null);
  await assert.rejects(validateManifest(previous.manifest), /manifest is incomplete/);

  const cache = createReleaseCache({
    scope, storage: new MemoryStorage(),
    async fetchAsset(url) { return new Response(previous.payloads.get(url)); },
  });
  const saved = await cache.install(previous.manifest, null, () => {});
  assert.equal((await cache.ready())[0].tag, saved.tag);
  assert.equal(await (await cache.read(saved.tag, new URL(previousSnowEntry, scope))).text(), previousSnowEntry);
});

test('stages a verified release, reports only stored files, and reuses matching revisions', async () => {
  const storage = new MemoryStorage();
  let current = await fixture();
  const requests = [];
  const progress = [];
  const cache = createReleaseCache({
    scope, storage,
    fetchAsset(url, options) {
      assert.equal(options.cache, 'no-store');
      requests.push(url);
      return Promise.resolve(new Response(current.payloads.get(url)));
    },
  });

  const original = await cache.install(current.manifest, null, status => progress.push(status));
  assert.equal(progress[0].completed, 0);
  assert.equal(progress.at(-1).stage, 'verifying');
  assert.equal(progress.at(-1).completed, manifest.files.length);
  assert.equal(progress.at(-1).downloaded, requests.length);
  assert.equal((await cache.ready()).length, 1);

  current = await fixture({ './game.js': 'new game release' });
  requests.length = 0;
  progress.length = 0;
  const newer = await cache.install(current.manifest, original, status => progress.push(status));
  assert.deepEqual(requests, [new URL('game.js', scope).href]);
  assert.equal(progress.at(-1).downloaded, 1);
  assert.equal(progress.at(-1).completed, manifest.files.length);
  assert.notEqual(original.tag, newer.tag);
  assert.equal(await (await cache.read(original.tag, new URL('game.js', scope))).text(), './game.js');
  assert.equal(await (await cache.read(newer.tag, new URL('game.js', scope))).text(), 'new game release');
  assert.ok(assetBase(scope, newer.tag).pathname.startsWith('/Kids-World/__kids-world__/'));
});

test('interrupted, missing, opaque or mismatched files leave the previous ready release intact', async () => {
  const storage = new MemoryStorage();
  let current = await fixture();
  let failure;
  const cache = createReleaseCache({
    scope, storage,
    async fetchAsset(url) {
      if (failure && url.endsWith('/game.js')) {
        if (failure === 'interrupted') throw new DOMException('Connection lost', 'AbortError');
        if (failure === 'missing') return new Response(null, { status: 404 });
        if (failure === 'server') return new Response(null, { status: 500 });
        if (failure === 'opaque') return { status: 200, type: 'opaque' };
        return new Response('different content');
      }
      return new Response(current.payloads.get(url));
    },
  });
  const original = await cache.install(current.manifest, null, () => {});
  current = await fixture({ './game.js': 'new release' });
  for (failure of ['interrupted', 'missing', 'server', 'opaque', 'mismatch']) {
    await assert.rejects(cache.install(current.manifest, original, () => {}));
    assert.deepEqual(await storage.keys(), [original.cacheName]);
    assert.deepEqual((await cache.ready()).map(release => release.tag), [original.tag]);
  }
});

test('a stalled download can time out and retry without publishing a partial release', { timeout: 10_000 }, async t => {
  const storage = new MemoryStorage();
  const release = await fixture();
  const started = Promise.withResolvers();
  let stall = true;
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const cache = createReleaseCache({
    scope, storage, downloadTimeout: 300,
    async fetchAsset(url, { signal }) {
      if (stall && url.endsWith('/game.js')) {
        return new Promise((_, reject) => {
          signal.addEventListener('abort', () => reject(signal.reason), { once: true });
          started.resolve(signal);
        });
      }
      return new Response(release.payloads.get(url));
    },
  });
  const timedOut = assert.rejects(cache.install(release.manifest, null, () => {}), /timed out/);
  const signal = await started.promise;
  t.mock.timers.tick(299);
  assert.equal(signal.aborted, false);
  t.mock.timers.tick(1);
  await timedOut;
  assert.deepEqual(await storage.keys(), []);
  stall = false;
  const ready = await cache.install(release.manifest, null, () => {});
  assert.equal((await cache.ready())[0].tag, ready.tag);
});

test('optional files are allowlisted, verified again on reuse, and isolated by release', async () => {
  const storage = new MemoryStorage();
  const entry = new URL(hiddenEntry, scope).href;
  const assetPath = './areas/secret-apartment/poster.png';
  const entries = [...manifest.onDemandFiles, { path: hiddenEntry }, { path: assetPath }].sort((a, b) => a.path < b.path ? -1 : 1);
  const original = await fixture({}, manifest.files, entries);
  let network = original;
  let unavailable = false;
  let redirect = false;
  const requests = [];
  const cache = createReleaseCache({
    scope, storage,
    async fetchAsset(url, options) {
      requests.push(url);
      assert.equal(options.redirect, 'error');
      if (unavailable) throw new TypeError('Offline');
      const response = new Response(network.payloads.get(url));
      if (redirect) Object.defineProperty(response, 'redirected', { value: true });
      return response;
    },
  });
  const progress = [];
  const installed = await cache.install(original.manifest, null, status => progress.push(status));
  assert.equal(requests.length, manifest.files.length);
  assert.deepEqual(requests.filter(url => url.includes('/secret-apartment/')), []);
  assert.equal(progress.at(-1).total, manifest.files.length);
  assert.equal(progress.at(-1).downloaded, manifest.files.length);

  assert.equal((await cache.readAsset(installed.tag, './unlisted.js')).status, 404);
  assert.equal(requests.length, manifest.files.length);
  unavailable = true;
  assert.equal((await cache.readAsset(installed.tag, hiddenEntry)).status, 503);
  unavailable = false;
  redirect = true;
  assert.equal((await cache.readAsset(installed.tag, hiddenEntry)).status, 503);
  redirect = false;

  requests.length = 0;
  const results = await Promise.all([cache.readAsset(installed.tag, hiddenEntry), cache.readAsset(installed.tag, hiddenEntry)]);
  assert.deepEqual(requests, [entry]);
  for (const { response } of results) assert.equal(await response.text(), hiddenEntry);
  unavailable = true;
  assert.equal(await (await cache.readAsset(installed.tag, hiddenEntry)).response.text(), hiddenEntry);
  assert.deepEqual(requests, [entry]);
  const asset = await cache.readAsset(installed.tag, assetPath);
  assert.equal(asset.status, 503, 'only requested files were cached');
  await (await storage.open(installed.cacheName)).put(entry, new Response('tampered cached bytes'));
  assert.equal((await cache.readAsset(installed.tag, hiddenEntry)).status, 503);
  assert.equal((await cache.ready())[0].tag, installed.tag);

  unavailable = false;
  network = await fixture({ [hiddenEntry]: '// Different version' }, manifest.files, entries);
  assert.equal((await cache.readAsset(installed.tag, hiddenEntry)).status, 409);
  assert.equal((await cache.ready())[0].tag, installed.tag);
  const latest = await cache.install(network.manifest, installed, () => {});
  const matched = await cache.readAsset(latest.tag, hiddenEntry);
  assert.equal(await matched.response.text(), '// Different version');
  await cache.prune([installed.tag, latest.tag]);
  assert.ok(await cache.read(installed.tag, new URL('game.js', scope)));
  assert.ok(await cache.read(latest.tag, new URL('game.js', scope)));
});

test('ignores incomplete caches and prunes scoped caches while preserving the selected release', async () => {
  const storage = new MemoryStorage();
  let current = await fixture();
  const cache = createReleaseCache({
    scope, storage,
    fetchAsset: async url => new Response(current.payloads.get(url)),
  });
  const active = await cache.install(current.manifest, null, () => {});
  for (let i = 1; i <= 3; i++) {
    await new Promise(resolve => setTimeout(resolve, 2));
    current = await fixture({ './game.js': `release ${i}` });
    await cache.install(current.manifest, active, () => {});
  }
  const abandoned = `kids-world:%2FKids-World%2F:${current.manifest.version}-${crypto.randomUUID()}`;
  await storage.open(abandoned);
  await storage.open('unrelated');
  await storage.open('kids-world:%2FOtherGame%2F:test');
  await storage.open('kids-world:%2FKids-World%2F:other-storage');
  assert.equal(await cache.read(abandoned.split(':').at(-1), new URL('index.html', scope)), undefined);
  assert.equal((await cache.ready()).length, 4);

  await cache.prune([active.tag], () => false);
  assert.ok((await storage.keys()).includes(abandoned));
  assert.equal((await cache.ready()).length, 4);
  await cache.prune([active.tag]);
  assert.ok(await cache.read(active.tag, new URL('game.js', scope)));
  assert.equal((await cache.ready()).length, 3);
  assert.ok((await storage.keys()).includes('unrelated'));
  assert.ok((await storage.keys()).includes('kids-world:%2FOtherGame%2F:test'));
  assert.ok((await storage.keys()).includes('kids-world:%2FKids-World%2F:other-storage'));
  assert.ok(!(await storage.keys()).includes(abandoned));

  storage.caches.get(active.cacheName).delete(new URL('index.html', scope).href);
  assert.ok(!(await cache.ready()).some(release => release.tag === active.tag));
});
