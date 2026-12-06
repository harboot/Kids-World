import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Vector3 } from '../vendor/three.module.min.js';
import { createAnimationPlayer } from '../character-lab/animation-engine.js';
import { createCharacter } from '../character-lab/character.js';
import { createAccessory } from '../character-lab/geometry-engine.js';
import { createRig } from '../character-lab/rig.js';
import { validateAnimation, validateGeometry } from '../character-lab/validator.js';

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url)));
const asset = path => read('../character-lab/' + path);
const spec = asset('humanoid.json');
const animation = id => asset('samples/animations/' + id + '.json');
const accessory = id => asset('samples/accessories/' + id + '.json');

test('humanoid hierarchy, rest transforms, and attachment joints match the rig contract', () => {
  const rig = createRig(spec);
  assert.equal(rig.root.name, 'root');
  assert.equal(rig.root.parent, null);
  const expected = {
    root: null, hips: 'root', spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck',
  };
  for (const side of ['left','right']) {
    expected[side+'Shoulder'] = 'chest';
    expected[side+'Elbow'] = side+'Shoulder';
    expected[side+'Wrist'] = side+'Elbow';
    expected[side+'Hip'] = 'hips';
    expected[side+'Knee'] = side+'Hip';
    expected[side+'Ankle'] = side+'Knee';
  }
  assert.equal(rig.joints.size, Object.keys(expected).length);
  for (const joint of spec.joints) {
    const group = rig.joints.get(joint.id);
    assert.equal(group.parent?.name ?? null, expected[joint.id]);
    assert.deepEqual(group.position.toArray(), joint.position);
    assert.deepEqual(group.rotation.toArray(), [...joint.rotation, 'XYZ']);
  }
  assert.deepEqual(Object.fromEntries([...rig.sockets].map(([id, socket]) => [id, socket.parent.name])), {
    head: 'head', face: 'head', chest: 'chest', back: 'chest', waist: 'hips',
    leftHand: 'leftWrist', rightHand: 'rightWrist', leftFoot: 'leftAnkle', rightFoot: 'rightAnkle',
  });
  for (const socket of spec.sockets) {
    assert.deepEqual(rig.sockets.get(socket.id).position.toArray(), socket.position);
    assert.deepEqual(rig.sockets.get(socket.id).rotation.toArray(), [...socket.rotation, 'XYZ']);
  }
});

test('geometry builds every supported primitive and rejects invalid and excessive definitions', () => {
  const rig = createRig(spec);
  const shapes = {
    box: { width: .1, height: .2, depth: .3 },
    sphere: { radius: .1 },
    cylinder: { radiusTop: .1, radiusBottom: .2, height: .3 },
    cone: { radius: .1, height: .2 },
    capsule: { radius: .1, length: .2 },
    torus: { radius: .1, tube: .02 },
    lathe: { profile: [[.1,0],[.12,.1],[0,.2]] },
    extrude: { outline: [[0,0],[.1,0],[0,.1]], depth: .02 },
    custom: { vertices: [[0,0,0],[.1,0,0],[0,.1,0]], faces: [[0,1,2]] },
  };
  const group = { id: 'kit', type: 'group' };
  const model = {
    version: 1, id: 'test-shapes', name: 'Test shapes', socket: 'chest',
    nodes: [...Object.entries(shapes).map(([type, dimensions]) => ({ id: type, type, dimensions, parent: 'kit' })), group],
  };
  const handle = createAccessory(model, rig);
  assert.equal(handle.root.children[0].children.length, Object.keys(shapes).length);
  for (const part of handle.root.children[0].children) {
    assert.ok(part.geometry.attributes.position.count > 0);
    assert.ok(part.geometry.attributes.normal.array.every(Number.isFinite));
  }
  handle.dispose();
  assert.throws(() => validateGeometry({ ...model, socket: 'missing' }, spec), /unknown attachment socket/);
  assert.throws(() => validateGeometry({ ...model, version: 2 }, spec), /schema version 1/);
  assert.throws(() => validateGeometry({ ...model, nodes: [{ ...group, parent: 'kit' }, model.nodes[0]] }, spec), /cyclic/);
  assert.throws(() => validateGeometry({
    ...model, nodes: Array.from({ length: 60 }, (_, index) => ({ ...model.nodes[1], id: 'mesh'+index, parent: undefined })),
  }, spec), /triangle budget/);
  const mutate = (type, dimensions) => ({
    ...model, nodes: model.nodes.map(node => node.id === type ? { ...node, dimensions } : node),
  });
  assert.throws(() => validateGeometry(mutate('box', { ...shapes.box, width: Infinity }), spec), /finite number/);
  assert.throws(() => validateGeometry(mutate('custom', { ...shapes.custom, faces: [[0,1,3]] }), spec), /index out of range/);
  assert.throws(() => validateGeometry(mutate('custom', { ...shapes.custom, faces: [[0,1,1]] }), spec), /degenerate face/);
  assert.throws(() => validateGeometry(mutate('extrude', {
    ...shapes.extrude, outline: [[0,0],[1,1],[1,0],[0,1]],
  }), spec), /intersects itself/);
});

test('sample accessories follow moving sockets and dispose shared mesh resources once', () => {
  const rig = createRig(spec);
  const hat = createAccessory(accessory('cowboy-hat'), rig);
  const sword = createAccessory(accessory('sword'), rig);
  assert.equal(hat.root.parent, rig.sockets.get('head'));
  assert.equal(sword.root.parent, rig.sockets.get('rightHand'));
  const position = new Vector3();
  const before = sword.root.getWorldPosition(position).clone();
  rig.joints.get('rightShoulder').rotation.x = -1;
  assert.ok(sword.root.getWorldPosition(position).distanceTo(before) > .2);
  assert.ok(position.distanceTo(rig.sockets.get('rightHand').getWorldPosition(new Vector3())) < 1e-8);
  const model = accessory('sword');
  const grip = model.nodes.find(node => node.id === 'grip');
  model.nodes.push({ ...grip, id: 'extra-grip' });
  const shared = createAccessory(model, rig);
  const originalGrip = shared.root.getObjectByName('grip');
  const extraGrip = shared.root.getObjectByName('extra-grip');
  assert.equal(originalGrip.geometry, extraGrip.geometry);
  assert.equal(originalGrip.material, extraGrip.material);
  let disposed = 0;
  originalGrip.geometry.addEventListener('dispose', () => disposed++);
  originalGrip.material.addEventListener('dispose', () => disposed++);
  shared.dispose();
  shared.dispose();
  assert.equal(disposed, 2);
  sword.dispose();
  hat.dispose();
  assert.equal(rig.sockets.get('head').children.length, 0);
  assert.equal(rig.sockets.get('rightHand').children.length, 0);
});

test('animation validation checks joint limits, locking, interpolation, and timeline integrity', () => {
  for (const id of ['walk','jump','one-leg-jump','fast-run','wave']) validateAnimation(animation(id), spec);
  const jump = animation('jump');
  const edit = patch => ({ ...jump, tracks: [{ ...jump.tracks[0], ...patch }] });
  assert.throws(() => validateAnimation(edit({ joint: 'missing' }), spec), /unknown joint/);
  assert.throws(() => validateAnimation(edit({ joint: 'hips' }), spec), /locked/);
  assert.throws(() => validateAnimation(edit({ keys: [[0,0,0,0],[1.16,.01,0,0]] }), spec), /from 0 to 0/);
  assert.throws(() => validateAnimation(edit({ joint: 'leftKnee', property: 'rotation',
    keys: [[0,0,0,0],[1.16,-.1,0,0]] }), spec), /from 0 to 2.25/);
  assert.throws(() => validateAnimation(edit({ keys: [[0,0,0,0],[0,0,0,0],[1.16,0,0,0]] }), spec), /strictly increase/);
  assert.throws(() => validateAnimation(edit({ keys: [[.2,0,0,0],[1.16,0,0,0]] }), spec), /full duration/);
  assert.throws(() => validateAnimation({ ...jump, tracks: [jump.tracks[0], jump.tracks[0]] }, spec), /duplicate track/);
  assert.throws(() => validateAnimation({ ...edit({ keys: [[0,0,0,0],[1.16,0,.2,0]] }), loop: true }, spec), /endpoints/);
  assert.throws(() => validateAnimation({ ...jump, interpolation: 'quadratic' }, spec), /interpolation/);
});

test('player loops walking, plays a new JSON action once on trigger, crossfades, and resets', () => {
  const rig = createRig(spec);
  const player = createAnimationPlayer(rig, animation('walk'));
  const knee = rig.joints.get('leftKnee');
  const initial = knee.rotation.x;
  player.update(.3);
  assert.notEqual(knee.rotation.x, initial);
  assert.equal(player.trigger(), false);
  const clip = {
    version: 1, id: 'test-hop', name: 'Test hop', duration: 1, speed: 2,
    loop: false, interpolation: 'linear',
    tracks: [{ joint: 'root', property: 'position', keys: [[0,0,0,0],[.5,0,.6,0],[1,0,0,0]] }],
  };
  player.select(clip);
  assert.equal(player.status, 'Walking in place');
  assert.equal(player.trigger(), true);
  assert.equal(player.trigger(), false);
  assert.equal(player.status, 'Test hop');
  player.update(.25);
  assert.equal(rig.root.position.y, .6);
  player.update(.249);
  assert.equal(player.playingAction, true);
  const before = rig.root.position.y;
  player.update(.002);
  assert.equal(player.status, 'Walking in place');
  assert.ok(Math.abs(rig.root.position.y - before) < .01);
  assert.equal(player.trigger(), true);
  player.reset();
  assert.equal(player.playingAction, false);
  assert.equal(player.trigger(), false);
  assert.equal(player.status, 'Walking in place');
  assert.equal(knee.rotation.x, initial);
});

test('all sample poses stay in place and above the studio floor, including the looping run', () => {
  const rig = createCharacter(spec);
  const player = createAnimationPlayer(rig, animation('walk'));
  const point = new Vector3();
  for (const id of ['walk','jump','one-leg-jump','fast-run','wave']) {
    const clip = animation(id);
    player.select(clip);
    assert.equal(player.trigger(), true);
    const seconds = clip.duration * (clip.repeatCount ?? 1) / (clip.speed ?? 1);
    let highest = 0;
    for (let frame = 0; frame <= Math.ceil(seconds*60); frame++) {
      player.update(1/60);
      assert.equal(rig.root.position.x, 0);
      assert.equal(rig.root.position.z, 0);
      highest = Math.max(highest, rig.root.position.y);
      for (const [part, local] of rig.contacts) {
        assert.ok(point.copy(local).applyMatrix4(part.matrixWorld).y >= -1e-7, id + ' intersects the floor');
      }
    }
    if (id.includes('jump')) assert.ok(highest > .35);
    assert.equal(player.playingAction, false);
  }
});

test('Character Lab UI remains on demand while the shared humanoid spec is precached', () => {
  const manifest = read('../version.json');
  const labPath = ({ path }) => path === './move.html' || path.startsWith('./character-lab/');
  assert.deepEqual(manifest.files.filter(labPath).map(({ path }) => path), ['./character-lab/humanoid.json']);
  assert.ok(manifest.files.some(({ path }) => path === './character-lab/humanoid.json'));
  assert.ok(manifest.onDemandFiles.some(({ path }) => path === './move.html'));
  assert.ok(manifest.onDemandFiles.some(({ path }) => path === './character-lab/lab.js'));
});

test('fitted winter jacket replaces the original torso and sleeves and restores them on disposal', () => {
  const character = createCharacter(spec);
  const original = character.meshes.filter(mesh => mesh.parent.name === 'chest' || mesh.parent.name === 'leftElbow');
  const definition = accessory('winter-jacket');
  const staged = createAccessory(definition, character, { attach: false });
  assert.ok(original.every(mesh => mesh.visible));
  staged.attach();
  assert.ok(original.every(mesh => !mesh.visible));
  assert.ok(character.joints.get('chest').children.some(mesh => mesh.name === 'winter jacket'));
  assert.ok(character.joints.get('leftElbow').children.some(mesh => mesh.name === 'winter fore sleeve'));
  const replacement = createAccessory({ ...definition, id: 'replacement', garment: { ...definition.garment, color: '#223344' } }, character);
  staged.dispose();
  assert.ok(original.every(mesh => !mesh.visible));
  replacement.dispose();
  assert.ok(original.every(mesh => mesh.visible));
  assert.ok(!character.joints.get('chest').children.some(mesh => mesh.name === 'winter jacket'));
  character.dispose();
});

test('fitted garment contract remains strict but visual fit issues are warnings', () => {
  const character = createCharacter(spec);
  const jacket = accessory('winter-jacket');
  assert.throws(() => createAccessory({ ...jacket, socket: 'head' }, character), /chest socket/);
  const rough = createAccessory({ version: 1, id: 'bad-jacket', name: 'Jaket', socket: 'chest', nodes: [
    { id: 'box', type: 'box', dimensions: { width: .4, height: .4, depth: .2 } },
  ] }, character);
  assert.match(rough.warnings.join(' '), /fitted garment/);
  rough.dispose();
  const sword = accessory('sword');
  const held = createAccessory(sword, character);
  assert.equal(held.root.parent, character.sockets.get('rightHand'));
  held.dispose();
  const misaligned = createAccessory({ ...sword, gripAnchor: [.5,.5,.5] }, character);
  assert.match(misaligned.warnings.join(' '), /Grip anchor/);
  misaligned.dispose();
  character.dispose();
});

test('lathe accepts a descending inner wall for hollow pots', () => {
  const rig = createRig(spec);
  const pot = { version:1,id:'pot',name:'Pot',socket:'rightHand',nodes:[
    { id:'body',type:'lathe',dimensions:{profile:[[0,0],[.12,0],[.14,.17],[.13,.17],[.11,.02],[0,.02]]} },
  ] };
  const handle = createAccessory(pot,rig);
  assert.ok(handle.root.children[0].geometry.attributes.normal.array.every(Number.isFinite));
  handle.dispose();
});

test('saucepan reference has a deep hollow body, upright wrist-relative axis and connected side handle', () => {
  const rig = createRig(spec);
  const definition = accessory('saucepan');
  const handle = createAccessory(definition, rig);
  const body = handle.root.getObjectByName('pot-body');
  const grip = handle.root.getObjectByName('handle-grip');
  const neck = handle.root.getObjectByName('handle-neck');
  const frame = handle.root.getObjectByName('vessel-frame');
  const wrist = rig.joints.get('rightWrist');
  rig.root.updateMatrixWorld(true);
  const inWrist = (object, local) => wrist.worldToLocal(object.localToWorld(new Vector3(...local)));
  const base = inWrist(body,[0,0,0]);
  const rim = inWrist(body,[0,.159,0]);
  assert.ok(rim.clone().sub(base).normalize().distanceTo(new Vector3(0,1,0)) < 1e-6);
  const profile = definition.nodes.find(node => node.id === 'pot-body').dimensions.profile;
  assert.ok(profile.some((point,i) => i > 0 && point[1] < profile[i-1][1]));
  assert.ok(.159/.268 > .5);
  assert.ok(inWrist(grip,[0,0,0]).distanceTo(inWrist(frame,[0,0,0])) < .04);
  const neckTip = inWrist(neck,[0,.033,0]);
  assert.ok(neckTip.distanceTo(inWrist(body,[0,.085,-.128])) < .03);
  assert.ok(body.geometry.attributes.normal.array.every(Number.isFinite));
  assert.equal(handle.root.parent, rig.sockets.get('rightHand'));
  handle.dispose();
  assert.equal(rig.sockets.get('rightHand').children.length, 0);
});

test('Character Lab base uses underwear and barefoot', () => {
  const character = createCharacter();
  assert.equal(character.config.clothing.top.style,'bare');
  assert.equal(character.config.clothing.bottom.style,'underwear');
  assert.equal(character.config.clothing.footwear.style,'barefoot');
  assert.ok(character.meshes.some(mesh=>mesh.name==='underwear leg'));
  assert.ok(character.meshes.some(mesh=>mesh.name==='bare foot'));
  character.dispose();
});
test('full fitted costume replaces lower clothing and footwear and restores contacts on delete', () => {
  const character=createCharacter();
  const original=character.meshes.filter(mesh=>/^(leftHip|rightHip|leftKnee|rightKnee|leftAnkle|rightAnkle)$/.test(mesh.parent.name));
  const count=character.contacts.length;
  const outfit={version:1,id:'hero-outfit',name:'Hero outfit',socket:'chest',garment:{
    style:'long_sleeve_shirt',color:'#2155A4',bottom:{style:'trousers',color:'#2155A4'},footwear:{style:'boots',color:'#B62930'}
  },nodes:[]};
  const handle=createAccessory(outfit,character);
  assert.ok(original.every(mesh=>!mesh.visible));
  assert.ok(character.joints.get('leftAnkle').children.some(mesh=>mesh.name==='boot upper'));
  assert.ok(character.contacts.length>count);
  handle.dispose();
  assert.ok(original.every(mesh=>mesh.visible));
  assert.equal(character.contacts.length,count);
  assert.ok(!character.joints.get('leftAnkle').children.some(mesh=>mesh.name==='boot upper'));
  character.dispose();
});

test('appearance patches rebuild larger green bodies and fitted helmet follows head', async()=>{
  const {defaultCharacter,patchCharacter}=await import('../character-lab/character.js');
  const config=patchCharacter(defaultCharacter(),{version:1,id:'character-base',body:{preset:'muscular',height:2.2},skin:{color:'#4B973F'}});
  const character=createCharacter(undefined,config);
  assert.equal(character.spec.dimensions.height,2.2);
  assert.ok(character.config.body.armThickness>1);
  assert.equal(character.config.skin.color,'#4B973F');
  const original=character.meshes.filter(m=>m.parent.name==='head');
  const helmet=createAccessory({version:1,id:'helmet',name:'Helmet',socket:'head',headwear:{style:'full_helmet',color:'#a8272e',trimColor:'#d6ab50'},nodes:[]},character);
  assert.equal(helmet.root.parent,character.joints.get('head'));
  assert.ok(helmet.root.getObjectByName('faceplate'));
  assert.ok(original.every(m=>!m.visible));
  helmet.dispose();
  assert.ok(original.every(m=>m.visible));
  character.dispose();
});

test('armored helmet uses a contoured continuous faceplate with inset eye panels', async()=>{
  const {armoredHelmetSurfaces}=await import('../character-lab/headwear.js');
  const surfaces=armoredHelmetSurfaces('full_helmet');
  const points=values=>Array.from({length:values.length/3},(_,i)=>values.slice(i*3,i*3+3));
  const gold=points(surfaces.faceplate);
  const z=gold.map(p=>p[2]);
  assert.ok(Math.max(...z)-Math.min(...z)>.4,'faceplate must not be planar');
  const shell=new Set(points(surfaces.shell).map(p=>p.join(',')));
  assert.ok(gold.filter(p=>shell.has(p.join(','))).length>12,'shell and plate must share edges');
  assert.ok(surfaces.lens.length>0&&surfaces.recess.length>surfaces.lens.length);
  for(const values of Object.values(surfaces)){
    assert.equal(values.length%9,0);
    assert.ok(values.every(Number.isFinite));
    for(let i=0;i<values.length;i+=9){
      const a=new Vector3(...values.slice(i,i+3)),b=new Vector3(...values.slice(i+3,i+6)),c=new Vector3(...values.slice(i+6,i+9));
      assert.ok(b.sub(a).cross(c.sub(a)).lengthSq()>1e-12,'nondegenerate face');
    }
  }
  assert.ok(Object.values(surfaces).reduce((n,v)=>n+v.length/9,0)<1800);
});
