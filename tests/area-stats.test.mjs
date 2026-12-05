import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { setImmediate } from 'node:timers/promises';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { areas as registry } from '../game.js';
import { generateAreaStats } from '../scripts/generate-area-stats.mjs';

const root = new URL('../', import.meta.url);

async function fixture(t, files) {
  const directory = await mkdtemp(join(tmpdir(), 'kids-world-area-stats-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await Promise.all(Object.entries(files).map(async ([name, contents]) => {
    const file = join(directory, name);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, contents);
  }));
  return directory;
}

test('reads public and hidden definitions, owns only area files, and counts file sizes and formats', async t => {
  const snow = [
    "import { DEPTH as SIZE } from './winter-yard/layout.js';",
    "import '../../irrelevant-runtime.js';",
    "throw new Error('Modules must never run');",
    'const WIDTH = 12.5;',
    'export const snow = {',
    "  title: \"Snow's Basin\",",
    '  width: WIDTH, depth: SIZE, sceneCount: 3,',
    '  load() { return { width: 999, depth: 888 }; },',
    '};',
  ].join('\n') + '\n';
  const layout = 'export const DEPTH = 24;\r\n\r\n// Last line without a newline';
  const secret = [
    '/* export const secret = { title: "Decoy", width: 999 }; */',
    'const token = /[{}]/;',
    'const message = `ignore ${`nested ${token}`}`;',
    'export const secret = { title: "Secret Area", width: 7, get width() { return 99; }, depth: 4 };',
  ].join('\n');
  const directory = await fixture(t, {
    'game.js': [
      "import { snow as winter } from './areas/winter-yard.js';",
      "import { secret } from './areas/secret/index.js';",
      'function publicArea(area, folder) { return { ...area, show: true, thumbnail: folder }; }',
      'export const areas = {',
      "  snow: publicArea(winter, 'winter-yard'),",
      "  'secret-area': { ...secret, show: false },",
      '};',
    ].join('\n'),
    'areas/winter-yard.js': snow,
    'areas/winter-yard/layout.js': layout,
    'areas/winter-yard/empty.mjs': '',
    'areas/winter-yard/pics/one.JPEG': Buffer.alloc(13),
    'areas/winter-yard/pics/two.jpg': Buffer.alloc(21),
    'areas/winter-yard/pics/three.PNG': Buffer.alloc(34),
    'areas/winter-yard/pics/four.webp': Buffer.alloc(7),
    'areas/winter-yard/pics/notes.txt': 'area notes',
    'areas/secret/index.js': secret,
    'areas/shared/shared.js': 'excluded',
    'areas/unregistered.js': 'excluded',
    'core/engine.js': 'excluded',
    'vendor/three.js': 'excluded',
    'assets/global.png': Buffer.alloc(1024),
    'style.css': 'body{}',
    'tests/test.js': 'excluded test',
    'core/docs/notes.md': 'excluded documentation',
    'node_modules/pkg/index.js': 'excluded dependency',
    'area-stats.json': '{}',
  });

  const stats = await generateAreaStats(directory);
  const winterBytes = Buffer.byteLength(snow + layout);
  const winterFolder = winterBytes + 75 + Buffer.byteLength('area notes');
  const secretBytes = Buffer.byteLength(secret);
  assert.deepEqual(stats.areas, [{
    id: 'secret-area', name: 'Secret Area', visibility: 'Hidden', thumbnail: null, sceneCount: null,
    folderBytes: secretBytes, totalFiles: 1, jsFiles: 1, jsBytes: secretBytes,
    imageFiles: 0, imageBytes: 0, imageFormats: [],
  }, {
    id: 'snow', name: "Snow's Basin", visibility: 'Public', thumbnail: './areas/winter-yard/winter-yard.jpg', sceneCount: 3,
    folderBytes: winterFolder, totalFiles: 8, jsFiles: 3, jsBytes: winterBytes,
    imageFiles: 4, imageBytes: 75, imageFormats: ['JPG', 'PNG', 'WebP'],
  }]);
  assert.deepEqual(stats.summary, {
    totalAreas: 2, publicAreas: 1, hiddenAreas: 1, totalScenes: 3, publicScenes: 3, hiddenScenes: 0, totalFiles: 9,
    totalBytes: winterFolder + secretBytes,
    projectBytes: winterFolder + secretBytes + 4 * Buffer.byteLength('excluded') + 1024 + Buffer.byteLength('body{}') + (await readFile(join(directory,'game.js'))).length,
  });
  assert.equal(JSON.stringify(stats), JSON.stringify(await generateAreaStats(directory)));
});

test('preserves the timestamp until the statistics change and rejects stale data in check mode', async t => {
  const script = 'scripts/generate-area-stats.mjs';
  const directory = await fixture(t, {
    [script]: await readFile(new URL(script, root)),
    'game.js': "import { metadata } from './areas/example/metadata.js';\n" +
      "export const areas = { example: { ...metadata, show: false, loadModule: () => import('./areas/example/index.js') } };\n",
    'areas/example/metadata.js': 'export const metadata = { title: "Example", sceneCount: 3 };\n',
    'areas/example/index.js': 'throw new Error("Area implementations must not run");\n',
    'area-stats.json': '{}\n',
  });
  function generate(...args) {
    return execFileSync(process.execPath, [script, ...args], { cwd: directory, stdio: 'pipe' });
  }
  assert.throws(() => generate('--check'), /area-stats\.json is out of date/);
  generate();
  const first = await readFile(join(directory, 'area-stats.json'), 'utf8');
  assert.equal(JSON.parse(first).areas[0].sceneCount, 3);
  assert.equal(JSON.parse(first).areas[0].totalFiles, 2);
  generate();
  assert.equal(await readFile(join(directory, 'area-stats.json'), 'utf8'), first);
  assert.doesNotThrow(() => generate('--check'));

  await writeFile(join(directory, 'areas/example/metadata.js'),
    'export const metadata = { title: "Example", sceneCount: 5 };\n');
  assert.throws(() => generate('--check'), /area-stats\.json is out of date/);
  assert.equal(await readFile(join(directory, 'area-stats.json'), 'utf8'), first);
  generate();
  const changed = JSON.parse(await readFile(join(directory, 'area-stats.json'), 'utf8'));
  assert.equal(changed.areas[0].sceneCount, 5);
  assert.ok(Date.parse(changed.updatedAt) > Date.parse(JSON.parse(first).updatedAt));
  assert.doesNotThrow(() => generate('--check'));
});

class Element extends EventTarget {
  children = [];
  attributes = new Map();
  classList = { add() {} };
  dataset = {};
  value = '';
  disabled = true;
  hidden = true;
  textContent = '';

  append(...children) { this.children.push(...children); }
  insertCell() {
    const cell = new Element();
    this.append(cell);
    return cell;
  }
  replaceChildren(...children) { this.children = children; }
  setAttribute(name, value) { this.attributes.set(name, value); }
  removeAttribute(name) { this.attributes.delete(name); }
  querySelector() { return this.children[0]; }
  querySelectorAll(selector) {
    return this.children.flatMap(child => child instanceof Element
      ? [child, ...child.querySelectorAll(selector)].filter(element => '.' + element.className === selector)
      : []);
  }
}

test('the dashboard renders the last update, grouped metrics, and links to images and areas', async () => {
  const html = await readFile(new URL('stats.html', root), 'utf8');
  const json = await readFile(new URL('area-stats.json', root), 'utf8');
  const { areas, summary } = JSON.parse(json);
  const manifest = JSON.parse(await readFile(new URL('version.json', root), 'utf8'));
  const precachedPaths = new Set(manifest.files.map(file => file.path));
  const page = new URL('https://example.test/Kids-World/stats.html');
  const script = html.match(/<script type="module">([\s\S]+)<\/script>/)[1].replace('await import(', 'await importGame(');
  const dataPath = html.match(/data-stats-url="([^"]+)"/)[1];
  assert.match(html, /scope="col" class="json-heading">JSON<\/th>\s*<\/tr>/);
  const buttons = [...html.matchAll(/data-sort="([^"]+)"/g)].map(([, property]) => {
    const button = new Element();
    button.dataset = { sort: property };
    button.parentElement = new Element();
    button.append(new Element());
    return button;
  });
  assert.deepEqual(buttons.map(button => button.dataset.sort), [
    'name', 'visibility', 'sceneCount', 'jsBytes', 'imageBytes',
  ]);
  const selectors = Object.fromEntries(['tbody', '.summary', '.table-scroll'].map(name => [name, new Element()]));
  const ids = Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(([, id]) => [id, new Element()]));
  const requests = [];
  const imports = [];
  const exports = [];
  let download;
  const pinnedStatsPath = new URL('__kids-world__/release/area-stats.json', page).pathname;
  await runInNewContext(`(async () => {${script}\n})()`, {
    console: { error() {} },
    URL,
    async importGame(url) {
      imports.push(url);
      return { exportArea(id, index) { exports.push([id, index]); return download.promise; } };
    },
    document: {
      baseURI: page.href,
      documentElement: { dataset: { statsUrl: pinnedStatsPath } },
      createElement: tagName => Object.assign(new Element(), { tagName }),
      getElementById: id => ids[id],
      querySelector: selector => selectors[selector],
      querySelectorAll: () => buttons,
    },
    fetch(path) {
      requests.push(path);
      return Promise.resolve(Response.json({ areas, summary, updatedAt: '2026-11-23T18:10:00.000Z' }));
    },
  });
  assert.equal(dataPath, './area-stats.json');
  assert.deepEqual(requests, [pinnedStatsPath]);
  assert.deepEqual(imports, []);
  const [updated] = ids['last-update'].children;
  assert.equal(updated.tagName, 'time');
  assert.equal(updated.attributes.get('datetime'), '2026-11-23T18:10:00.000Z');
  assert.equal(updated.textContent, '24 Nov 2026');
  assert.equal(updated.children[0].textContent, '01:10 WIB');
  assert.equal(ids['visibility-counts'].textContent, `${summary.publicAreas} / ${summary.hiddenAreas}`);
  assert.equal(ids['total-scenes'].textContent, String(summary.totalScenes));
  assert.equal(ids['scene-counts'].textContent, `${summary.publicScenes} / ${summary.hiddenScenes}`);
  assert.match(html, /<dt>Total Size<\/dt>/);
  assert.ok(summary.projectBytes > summary.totalBytes);
  assert.match(ids['total-size'].textContent, /^[\d,.]+ [KM]B$/);
  assert.equal(selectors['.summary'].hidden, false);
  assert.equal(selectors['.table-scroll'].hidden, false);
  const rows = () => selectors.tbody.children;
  const identityFor = row => row.children[0].children[0];
  const linkFor = row => identityFor(row).children.at(-1);
  const titleFor = row => linkFor(row).textContent;
  assert.equal(rows().length, areas.length);
  for (const area of areas) {
    const row = rows().find(row => linkFor(row).href === `./index.html?area=${encodeURIComponent(area.id)}`);
    assert.ok(row, area.id);
    assert.equal(titleFor(row), area.name);
    const identity = identityFor(row);
    const registeredThumbnail = registry[area.id].thumbnail;
    if (registeredThumbnail) {
      const expected = registeredThumbnail;
      assert.equal(new URL(area.thumbnail, root).href, expected);
      assert.ok(precachedPaths.has(area.thumbnail));
      const [preview] = identity.children;
      const [thumbnail] = preview.children;
      assert.equal(preview.tagName, 'a');
      assert.equal(preview.href, new URL(area.thumbnail, new URL(pinnedStatsPath, page)).href);
      assert.equal(preview.target, '_blank');
      assert.equal(thumbnail.tagName, 'img');
      assert.equal(thumbnail.src, preview.href);
      assert.equal(thumbnail.alt, '');
      assert.equal(thumbnail.width, 160);
      assert.equal(thumbnail.height, 90);
    } else {
      assert.equal(area.thumbnail, null);
      assert.deepEqual(identity.children, [linkFor(row)]);
    }
    assert.equal(row.children[1].children[0].textContent, area.visibility);
    assert.equal(row.children.length, buttons.length + 1);
    const [, , scenes, javascript, images, jsonCell] = row.children;
    const exportButton = jsonCell.children.at(-1);
    if (area.sceneCount > 1) {
      const picker = jsonCell.children[0];
      assert.equal(picker.tagName, 'select');
      assert.deepEqual(picker.children.map(option => option.textContent),
        Array.from({length:area.sceneCount}, (_,i)=>`Scene ${i+1}`));
    } else assert.equal(jsonCell.children.length, 1);
    assert.equal(exportButton.tagName, 'button');
    assert.equal(exportButton.textContent, 'EXPORT');
    assert.equal(exportButton.disabled, false);
    assert.equal(scenes.children[1], String(registry[area.id].sceneCount));
    assert.ok([javascript, images].every(cell => cell.children[1] && !/NaN|undefined/.test(cell.children[1])));
    assert.equal(javascript.children[1], `${area.jsFiles} ${area.jsFiles === 1 ? 'file' : 'files'}`);
    assert.match(javascript.children[2].textContent, /^[\d,.]+ [KM]B$/);
  }

  ids.filter.value = 'Hidden';
  ids.filter.dispatchEvent(new Event('change'));
  assert.equal(rows().length, summary.hiddenAreas);
  ids.filter.value = '';
  ids.filter.dispatchEvent(new Event('change'));
  const exportButtons = () => selectors.tbody.querySelectorAll('.export-button');
  download = Promise.withResolvers();
  exportButtons()[0].dispatchEvent(new Event('click'));
  await setImmediate();
  assert.deepEqual(exports, [['flower-garden', 0]]);
  download.resolve();
  await setImmediate();
  assert.equal(ids['export-error'].hidden, true);

  ids.search.value = 'missing area name';
  ids.search.dispatchEvent(new Event('input'));
  assert.equal(rows().length, 0);
  assert.match(ids.status.textContent, /No areas match/);

  ids.search.value = '';
  ids.filter.value = '';
  const sceneSort = buttons.find(button => button.dataset.sort === 'sceneCount');
  sceneSort.dispatchEvent(new Event('click'));
  sceneSort.dispatchEvent(new Event('click'));
  assert.equal(sceneSort.parentElement.attributes.get('aria-sort'), 'descending');
  assert.equal(titleFor(rows()[0]), 'Flower Garden');
});


test('all area thumbnails fit the 480 × 270 JPEG and 25 KB budget', async () => {
  const { areas } = JSON.parse(await readFile(new URL('area-stats.json', root), 'utf8'));
  for (const { thumbnail } of areas) {
    if (!thumbnail) continue;
    const image = await readFile(new URL(thumbnail, root));
    assert.ok(image.length <= 25_000, thumbnail);
    assert.equal(image.readUInt16BE(0), 0xffd8, thumbnail);
    let offset = 2;
    let dimensions;
    while (offset + 8 < image.length && image[offset] === 0xff) {
      const marker = image[offset + 1];
      if (marker === 0xc0 || marker === 0xc2) {
        dimensions = [image.readUInt16BE(offset + 7), image.readUInt16BE(offset + 5)];
        break;
      }
      const length = image.readUInt16BE(offset + 2);
      assert.ok(length >= 2, thumbnail);
      offset += length + 2;
    }
    assert.deepEqual(dimensions, [480, 270], thumbnail);
  }
});

test('multi-scene dashboard exports the chosen scene and preserves selection across sorting', async () => {
  const html = await readFile(new URL('stats.html', root), 'utf8');
  const script = html.match(/<script type="module">([\s\S]+)<\/script>/)[1].replace('await import(', 'await importGame(');
  const selectors = Object.fromEntries(['tbody','.summary','.table-scroll'].map(name=>[name,new Element()]));
  const ids = Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(([,id])=>[id,new Element()]));
  const exported=[];
  const area={id:'garden',name:'Flower Garden',visibility:'Public',thumbnail:null,sceneCount:3,jsFiles:2,jsBytes:100,imageBytes:0};
  await runInNewContext(`(async()=>{${script}\n})()`,{
    console:{error(){}},URL,
    async importGame(){return {exportArea(id,index){exported.push([id,index]);}}},
    document:{baseURI:'https://example.test/stats.html',documentElement:{dataset:{statsUrl:'./area-stats.json'}},
      createElement:tagName=>Object.assign(new Element(),{tagName}),getElementById:id=>ids[id],
      querySelector:selector=>selectors[selector],querySelectorAll:()=>[]},
    fetch:()=>Promise.resolve(Response.json({areas:[area],summary:{publicAreas:1,hiddenAreas:0,totalScenes:3,publicScenes:3,hiddenScenes:0,totalFiles:2,projectBytes:100}})),
  });
  const getPicker=()=>selectors.tbody.querySelectorAll('.scene-picker')[0];
  const picker=getPicker();
  assert.deepEqual(picker.children.map(o=>o.textContent),['Scene 1','Scene 2','Scene 3']);
  picker.value='2';
  picker.dispatchEvent(new Event('change'));
  ids.search.dispatchEvent(new Event('input'));
  assert.equal(getPicker().value,'2');
  selectors.tbody.querySelectorAll('.export-button')[0].dispatchEvent(new Event('click'));
  await setImmediate();
  assert.deepEqual(exported,[['garden',2]]);
});
