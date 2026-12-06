import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { apiUrl, accessTokenKey, validAccessToken, loadAccessToken, persistAccessToken } from '../character-lab/ai-config.js';
import { createGenerationController, requestGeneration } from '../character-lab/ai-client.js';
import { validateAiResponse } from '../character-lab/ai-response-validator.js';
import { createAssetRegistry } from '../character-lab/asset-registry.js';
import { createAnimationPlayer } from '../character-lab/animation-engine.js';
import { createRig } from '../character-lab/rig.js';
import { createAccessory } from '../character-lab/geometry-engine.js';

const read = path => JSON.parse(readFileSync(new URL('../character-lab/' + path, import.meta.url)));
const spec = read('humanoid.json');
const limits = read('ai-limits.json');
const walk = read('samples/animations/walk.json');
const wave = read('samples/animations/wave.json');
const jump = read('samples/animations/one-leg-jump.json');
const sword = read('samples/accessories/sword.json');
const hat = {
  version: 1, id: 'new-hat', name: 'New Hat', socket: 'head',
  nodes: [
    { id: 'brim', type: 'cylinder', dimensions: { radiusTop: .19, radiusBottom: .19, height: .025 } },
    { id: 'top', type: 'cylinder', position: [0,.063,0], dimensions: { radiusTop: .112, radiusBottom: .126, height: .11 } },
  ],
};
const response = (...operations) => ({ version: 1, message: 'Created assets.', operations });
const add = (type, asset) => ({ operation: 'add', type, targetId: null, asset });
const replace = (type, asset, targetId = asset.id) => ({ operation: 'replace', type, targetId, asset });
const remove = (type, targetId) => ({ operation: 'remove', type, targetId });
const context = { accessories: [], animations: [], activeActionId: null };

function setup(overrides = {}) {
  const rig = createRig(spec);
  const player = createAnimationPlayer(rig, walk);
  const disposed = [];
  const registry = createAssetRegistry({
    spec, limits, defaultActionId: walk.id,
    buildAccessory(asset) {
      const handle = createAccessory(asset, rig, { attach: false });
      return {
        attach: () => handle.attach(),
        dispose: () => {
          disposed.push(asset.id);
          handle.dispose();
        },
      };
    },
    selectAnimation: clip => player.select(clip),
    stopAnimation: id => player.stop(id),
    ...overrides,
  });
  return { rig, player, disposed, registry };
}

test('AI request sends only prompt and session JSON with a per-request bearer token', async () => {
  const endpoint = apiUrl(' https://api.example.org/generate.php ');
  assert.equal(endpoint, 'https://api.example.org/generate.php');
  assert.throws(() => apiUrl('https://private:secrets@example.org/generate.php'), /HTTPS/);
  assert.throws(() => apiUrl('https://api.example.org/generate.php?key=bad'), /HTTPS/);
  assert.throws(() => apiUrl('http://api.example.org/generate.php'), /HTTPS/);
  assert.equal(apiUrl('http://127.0.0.1:8000/generate.php', { allowLocal: true }), 'http://127.0.0.1:8000/generate.php');
  const edited = { ...context, accessories: [hat] };
  const controller = new AbortController();
  let calls = 0;
  const options = {
    url: endpoint, prompt: '  Tambahkan mahkota\nBuat animasi lompat.  ', token: 'ephemeral-token',
    context: edited, limits, signal: controller.signal,
    async fetcher(url, options) {
      calls++;
      assert.equal(url, endpoint);
      assert.equal(options.method, 'POST');
      assert.equal(options.headers.Authorization, 'Bearer ephemeral-token');
      assert.equal(options.credentials, 'omit');
      assert.equal(options.redirect, 'error');
      assert.deepEqual(JSON.parse(options.body), {
        version: 1, prompt: 'Tambahkan mahkota\nBuat animasi lompat.', context: edited,
      });
      assert.equal(options.body.includes('ephemeral-token'), false);
      controller.abort();
      assert.equal(options.signal.aborted, true);
      return Response.json(response());
    },
  };
  assert.deepEqual(await requestGeneration(options), response());
  await assert.rejects(requestGeneration({ ...options, token: '' }), /access token/);
  await assert.rejects(requestGeneration({ ...options, prompt: '😃'.repeat(1001) }), /4000 bytes/);
  assert.equal(calls, 1);
});

test('AI client handles API and decoding errors without retrying', async () => {
  const options = { url: 'https://api.example.org', prompt: 'Jump', token: 'token', context, limits };
  let calls = 0;
  const send = (promise) => requestGeneration({ ...options, fetcher: async () => { calls++; return promise; } });
  await assert.rejects(send(Response.json({ error: { message: 'Too many requests.' } }, { status: 429 })), /Too many requests/);
  await assert.rejects(send(new Response('partial {')), /invalid JSON/);
  await assert.rejects(requestGeneration({ ...options, fetcher: async () => { throw new TypeError('network'); } }), /could not be reached/);
  assert.equal(calls, 2);
});

test('response envelope rejects unknown fields, missing payloads, removal data, and excessive operations', () => {
  const payload = response(add('accessory', hat));
  assert.equal(validateAiResponse(payload, 10), payload);
  for (const bad of [
    null, { ...payload, version: '1' }, { ...payload, surprise: 1 }, { ...payload, message: ' ' },
    { ...payload, activeActionId: [] }, response(add('script', hat)),
    response({ operation: 'remove', type: 'accessory', targetId: hat.id, asset: null }),
    response({ operation: 'add', type: 'accessory', targetId: null }),
    response({ operation: 'add', type: 'accessory', asset: hat }),
  ]) assert.throws(() => validateAiResponse(bad, 10));
  assert.throws(() => validateAiResponse(payload, 0), /operation count/);
});

test('registry adds multiple assets, replaces by stable ID, removes and disposes only requested assets', () => {
  const { rig, registry, disposed, player } = setup();
  registry.apply(response(add('accessory', hat), add('accessory', sword), add('animation', jump), add('animation', wave)));
  assert.equal(rig.sockets.get('head').children[0].name, hat.id);
  assert.equal(rig.sockets.get('rightHand').children[0].name, sword.id);
  assert.equal(registry.context().activeActionId, wave.id);
  assert.equal(player.status, walk.name);
  assert.equal(player.trigger(), true);
  assert.equal(player.status, wave.name);
  player.update(3);
  assert.equal(player.status, walk.name);

  const oldSword = rig.sockets.get('rightHand').children[0];
  const red = { ...hat, nodes: hat.nodes.map(node => ({ ...node, color: '#ff2222' })) };
  registry.apply(response(replace('accessory', red)));
  assert.deepEqual(disposed, [hat.id]);
  assert.equal(registry.context().accessories[0].id, hat.id);
  assert.equal(rig.sockets.get('head').children[0].children[0].material.color.getHexString(), 'ff2222');
  assert.equal(rig.sockets.get('rightHand').children[0], oldSword);
  assert.equal(registry.context().activeActionId, wave.id);
  assert.equal(registry.select(jump.id), true);
  registry.apply(response(remove('accessory', sword.id), remove('animation', jump.id)));
  assert.equal(registry.context().activeActionId, null);
  assert.equal(player.trigger(), false);
  assert.equal(rig.sockets.get('rightHand').children.length, 0);
  assert.deepEqual(disposed, [hat.id, sword.id]);
  registry.reset();
  assert.deepEqual(registry.context(), context);
  assert.equal(rig.sockets.get('head').children.length, 0);
});

test('registry validates every operation, limits, references, and active selection before allocation', () => {
  const { registry, rig } = setup({ limits: { ...limits, accessories: 1, keyframes: 80 } });
  registry.apply(response(add('accessory', hat), add('animation', wave)));
  const before = registry.context();
  const head = rig.sockets.get('head').children[0];
  const invalidClip = structuredClone(jump);
  invalidClip.tracks[0].keys[0][1] = 1;
  const invalidHat = { ...hat, socket: 'unknown' };
  for (const bad of [
    response(remove('accessory', hat.id), add('animation', invalidClip)),
    response(replace('accessory', invalidHat)),
    response(replace('animation', jump, wave.id)),
    response(add('accessory', sword)),
    response(add('animation', jump)),
    response(remove('animation', hat.id)),
    response(add('accessory', hat)),
    response(replace('accessory', hat), remove('accessory', hat.id)),
    response(add('animation', walk)),
    { ...response(), activeActionId: hat.id },
    { ...response(), activeActionId: 'missing' },
  ]) {
    assert.throws(() => registry.apply(bad));
    assert.deepEqual(registry.context(), before);
    assert.equal(rig.sockets.get('head').children[0], head);
  }
  const { registry: selection } = setup();
  selection.apply({ ...response(add('animation', wave), add('animation', jump)), activeActionId: wave.id });
  assert.equal(selection.context().activeActionId, wave.id);
  selection.apply({ ...response(), activeActionId: null });
  assert.equal(selection.context().activeActionId, null);
});

test('transaction rolls back staged resources after construction, attachment, or selection failure', () => {
  for (const failure of ['construction', 'attachment', 'selection']) {
    const attached = new Set();
    let selected = null;
    const { registry } = setup({
      buildAccessory(asset) {
        if (failure === 'construction' && asset.id === sword.id) throw new Error(failure);
        return {
          attach() {
            attached.add(asset);
            if (failure === 'attachment' && asset.id === sword.id) throw new Error(failure);
          },
          dispose() { attached.delete(asset); },
        };
      },
      selectAnimation(clip) {
        if (failure === 'selection' && clip?.id === jump.id) throw new Error(failure);
        selected = clip?.id;
      },
    });
    registry.apply(response(add('accessory', hat), add('animation', wave)));
    const before = registry.context();
    const red = { ...hat, name: 'Red Hat' };
    assert.throws(() => registry.apply(response(
      replace('accessory', red), add('accessory', sword), add('animation', jump),
    )), new RegExp(failure));
    assert.deepEqual(registry.context(), before);
    assert.deepEqual([...attached], [before.accessories[0]]);
    assert.equal(selected, wave.id);
  }
});

test('Reset invalidates delayed results and permits a fresh generation', async () => {
  const { registry } = setup();
  const statuses = [];
  const inFlight = [];
  const controller = createGenerationController({
    registry,
    report: status => statuses.push(status),
    request: options => new Promise(resolve => inFlight.push({ ...options, resolve })),
  });
  registry.apply(response(add('accessory', hat)));
  const stale = controller.generate('Edit hat', 'private-token');
  assert.deepEqual(inFlight[0].context.accessories, [hat]);
  assert.equal(await controller.generate('Duplicate', 'private-token'), false);
  controller.reset();
  assert.equal(inFlight[0].signal.aborted, true);
  assert.deepEqual(registry.context(), context);
  const fresh = controller.generate('Create a wave', 'private-token');
  inFlight[0].resolve(response(add('accessory', sword)));
  inFlight[1].resolve(response(add('animation', wave)));
  assert.equal(await stale, false);
  assert.equal(await fresh, true);
  assert.deepEqual(registry.context().accessories, []);
  assert.equal(registry.context().activeActionId, wave.id);
  assert.deepEqual(statuses, ['Generating...', '', 'Generating...', 'Validating...', 'Completed']);
});

test('Reset between receipt and validation prevents a response from committing', async () => {
  const { registry } = setup();
  const statuses = [];
  let resume;
  const controller = createGenerationController({
    registry,
    report: status => statuses.push(status),
    request: async () => response(add('accessory', hat)),
    yieldForStatus: () => new Promise(resolve => { resume = resolve; }),
  });
  const pending = controller.generate('Add hat', 'private-token');
  await Promise.resolve();
  assert.equal(statuses.at(-1), 'Validating...');
  controller.reset();
  resume();
  assert.equal(await pending, false);
  assert.deepEqual(registry.context(), context);
  assert.deepEqual(statuses, ['Generating...', 'Validating...', '']);
});

test('deployment configuration and PHP backend are excluded from the PWA inventory', () => {
  const manifest = JSON.parse(readFileSync(new URL('../version.json', import.meta.url)));
  const goesInRelease = ({ path }) => path.startsWith('./character-lab/backend/') ||
    path === './character-lab/ai-deployment.json';
  assert.equal([...manifest.files, ...manifest.onDemandFiles].some(goesInRelease), false);
  assert.deepEqual(manifest.files.filter(({ path }) => path.startsWith('./character-lab/')).map(({ path }) => path),
    ['./character-lab/humanoid.json']);
  assert.ok(manifest.files.some(({ path }) => path === './character-lab/humanoid.json'));
  assert.ok(manifest.onDemandFiles.some(({ path }) => path === './character-lab/asset-registry.js'));
});

test('each export is a formatted and complete current asset definition', () => {
  const { registry } = setup();
  const revised = { ...hat, nodes: hat.nodes.map(node => ({ ...node, color: '#ff2222' })) };
  registry.apply(response(add('accessory', hat), add('animation', jump)));
  registry.apply(response(replace('accessory', revised)));
  for (const asset of [revised, jump]) {
    const { filename, json } = registry.export(asset.id);
    assert.equal(filename, asset.id + '.json');
    assert.equal(json, JSON.stringify(asset, null, 2) + '\n');
    assert.deepEqual(JSON.parse(json), asset);
  }
  assert.equal(registry.export('missing'), null);
  assert.equal(registry.export(walk.id), null);
});

test('deleting one accessory detaches it and disposes its geometry and materials once', () => {
  const { rig, registry, disposed } = setup();
  registry.apply(response(add('accessory', hat), add('accessory', sword), add('animation', wave)));
  const model = rig.sockets.get('head').children[0];
  const held = rig.sockets.get('rightHand').children[0];
  const resources = new Set();
  model.traverse(part => {
    if (part.isMesh) {
      resources.add(part.geometry);
      resources.add(part.material);
    }
  });
  const released = [];
  for (const resource of resources) resource.addEventListener('dispose', () => released.push(resource));
  assert.equal(registry.delete(hat.id), true);
  assert.equal(model.parent, null);
  assert.equal(released.length, resources.size);
  assert.deepEqual(new Set(released), resources);
  assert.equal(registry.delete(hat.id), false);
  assert.equal(registry.export(hat.id), null);
  assert.equal(rig.sockets.get('rightHand').children[0], held);
  assert.deepEqual(registry.context(), { accessories: [sword], animations: [wave], activeActionId: wave.id });

  registry.reset();
  assert.deepEqual(registry.context(), context);
  assert.equal(registry.export(sword.id), null);
  assert.equal(registry.export(wave.id), null);
  assert.equal(held.parent, null);
  assert.deepEqual(disposed, [hat.id, sword.id]);
  assert.equal(released.length, resources.size);
});

test('deleting the selected action clears selection and blends the playing pose back to walking', () => {
  const { rig, registry, player } = setup();
  registry.apply(response(add('animation', wave), add('animation', jump)));
  assert.equal(player.trigger(), true);
  player.update(.5);
  const height = rig.root.position.y;
  assert.ok(height > .3);
  assert.equal(registry.delete(jump.id), true);
  assert.deepEqual(registry.context(), { accessories: [], animations: [wave], activeActionId: null });
  player.update(0);
  assert.equal(rig.root.position.y, height);
  player.update(.09);
  assert.ok(rig.root.position.y < height);
  assert.ok(player.playingAction);
  player.update(.1);
  assert.equal(player.status, walk.name);
  assert.equal(player.playingAction, false);
  assert.equal(player.trigger(), false);
});

test('local and AI removal stop only the removed clip, even after selecting a different action', () => {
  for (const useAi of [false, true]) {
    const { registry, player } = setup();
    registry.apply(response(add('animation', wave), add('animation', jump)));
    assert.equal(player.trigger(), true);
    assert.equal(registry.select(wave.id), true);
    if (useAi) registry.apply(response(remove('animation', jump.id)));
    else assert.equal(registry.delete(jump.id), true);
    assert.equal(registry.context().activeActionId, wave.id);
    assert.equal(player.trigger(), false);
    player.update(.2);
    assert.equal(player.status, walk.name);
    assert.equal(player.trigger(), true);
    assert.equal(player.status, wave.name);
    registry.apply(response(add('animation', jump)));
    assert.equal(registry.delete(jump.id), true);
    player.update(.2);
    assert.equal(player.status, wave.name);
    assert.equal(registry.context().activeActionId, null);

    registry.reset();
    player.reset();
    assert.deepEqual(registry.context(), context);
    assert.equal(player.status, walk.name);
    assert.equal(player.trigger(), false);
  }
});

test('access token persistence is namespaced, validates tokens, and supports clearing', () => {
  const values = new Map([['unrelated', 'keep']]);
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  };
  const token = 'testing-token-1234567890abcdef';
  assert.equal(loadAccessToken(storage), '');
  assert.equal(validAccessToken(token), true);
  assert.equal(persistAccessToken(token, storage), true);
  assert.equal(values.get(accessTokenKey), token);
  assert.equal(loadAccessToken(storage), token);
  assert.equal(persistAccessToken('bad token', storage), false);
  assert.equal(validAccessToken(token + '\n'), false);
  assert.equal(loadAccessToken(storage), token);
  assert.equal(persistAccessToken('', storage), true);
  assert.equal(loadAccessToken(storage), '');
  assert.equal(values.get('unrelated'), 'keep');
  const denied = {
    getItem() { throw Error('denied'); },
    setItem() { throw Error('denied'); },
    removeItem() { throw Error('denied'); },
  };
  assert.equal(loadAccessToken(denied), '');
  assert.equal(persistAccessToken(token, denied), false);
  assert.equal(persistAccessToken('', denied), false);
});

test('AI geometry repairs pot edits and short transforms in multi-asset requests', () => {
  const {registry,rig} = setup();
  const pot = {version:1,id:'pot',name:'Pot',socket:'rightHand',nodes:[
    {id:'body',type:'lathe',dimensions:{profile:[[0,0],[.12,0],[.14,.17],[.13,.17],[.11,.02],[0,.02]]}},
  ]};
  registry.apply(response(add('accessory',pot)));
  const edited=structuredClone(pot);
  edited.nodes[0].dimensions.profile.splice(3,0,[.14,.17]);
  edited.nodes[0].color='#123456';
  const warnings=registry.apply(response(replace('accessory',edited)));
  assert.match(warnings.join(' '),/lathe/);
  assert.deepEqual(JSON.parse(registry.export('pot').json).nodes[0].dimensions.profile,pot.nodes[0].dimensions.profile);
  const hammer={version:1,id:'hammer',name:'Hammer',socket:'leftHand',nodes:[
    {id:'handle',type:'cylinder',position:[0,.1],dimensions:{radiusTop:.02,radiusBottom:.02,height:.2}},
    {id:'head',type:'box',position:[0,.2,0,1],dimensions:{width:.16,height:.05,depth:.05}}
  ]};
  const notes=registry.apply(response(remove('accessory','pot'),add('accessory',sword),add('accessory',hammer)));
  assert.match(notes.join(' '),/position corrected/);
  assert.equal(rig.sockets.get('rightHand').children.length,1);
  assert.equal(rig.sockets.get('leftHand').children.length,1);
  assert.deepEqual(JSON.parse(registry.export('hammer').json).nodes.map(n=>n.position),[[0,.1,0],[0,.2,0]]);
  assert.equal(hammer.nodes[0].position.length,2);
  registry.reset();
});

test('self-crossing emblem outlines are repaired and exported without rejecting the costume', () => {
  const {registry}=setup();
  const emblem={version:1,id:'hero-emblem',name:'Hero emblem',socket:'chest',nodes:[
    {id:'badge',type:'extrude',dimensions:{outline:[[-.08,0],[.08,.12],[.08,0],[-.08,.12]],depth:.005},color:'#CC2222'},
    {id:'detail',type:'extrude',dimensions:{outline:[[0,0],[.04,0],[.04,.04],[.02,.02],[0,.04]],depth:.005}}
  ]};
  const notes=registry.apply(response(add('accessory',emblem)));
  assert.match(notes.join(' '),/outline/);
  const saved=JSON.parse(registry.export(emblem.id).json);
  assert.notDeepEqual(saved.nodes[0].dimensions.outline,emblem.nodes[0].dimensions.outline);
  assert.deepEqual(saved.nodes[1].dimensions.outline,emblem.nodes[1].dimensions.outline);
  registry.reset();
});

test('character mutation preserves registry assets, selection and supports reset',()=>{
  let committed=0,selected=null;
  const {registry}=setup({stageCharacter(config){return {
    buildAccessory:()=>({attach(){},dispose(){}}),
    selectAnimation:clip=>{selected=clip?.id??null;},
    commit(){committed++;},dispose(){},
  };}});
  registry.apply(response(add('accessory',hat),add('animation',wave)));
  registry.apply(response(replace('character',{version:1,id:'character-base',skin:{color:'#4B973F'},body:{preset:'muscular'}})));
  assert.equal(registry.context().character.skin.color,'#4B973F');
  assert.equal(registry.context().accessories[0].id,hat.id);
  assert.equal(selected,wave.id);
  assert.equal(committed,1);
  registry.apply(response(replace('character',{version:1,id:'character-base',hair:{style:'bald'}})));
  assert.equal(registry.context().character.skin.color,'#4B973F');
  registry.reset();
  assert.equal(registry.context().character.skin,undefined);
  assert.equal(registry.context().accessories.length,0);
});

test('failed character patch or staging keeps the current registry unchanged',()=>{
  const {registry}=setup({stageCharacter(){throw new Error('staging failed');}});
  registry.apply(response(add('accessory',hat)));
  const before=registry.context();
  assert.throws(()=>registry.apply(response(replace('character',{version:1,id:'character-base',body:{height:99}}))));
  assert.throws(()=>registry.apply(response(replace('character',{version:1,id:'character-base',skin:{color:'#4B973F'}}))),/staging failed/);
  assert.deepEqual(registry.context(),before);
});
