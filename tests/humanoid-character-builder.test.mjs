import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createHumanoidCharacter } from '../core/humanoid/character-builder.js';
import { createCharacter } from '../character-lab/character.js';
import { createAnimationPlayer } from '../character-lab/animation-engine.js';
import { buildCoolie } from '../areas/kung-fu-hustle/coolie.js';

const read = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url)));
const sample = path => read('character-lab/samples/' + path + '.json');
const part = (character, joint, name) => character.joints.get(joint).children.find(mesh => mesh.isMesh && mesh.name === name);
const near = (actual, expected) => assert.ok(Math.abs(actual-expected) < 1e-6, `${actual} vs ${expected}`);
const point = new THREE.Vector3();

function create(t, config, options) {
  const character = createHumanoidCharacter(config, options);
  t.after(character.dispose);
  return character;
}

function floor(character, side = 'left') {
  character.root.updateWorldMatrix(true,true);
  return Math.min(...character.contacts.filter(([mesh]) => mesh.parent.name === side+'Ankle')
    .map(([mesh, vertex]) => point.copy(vertex).applyMatrix4(mesh.matrixWorld).y));
}

test('the shared default retains its canonical profile and the Lab grounds its barefoot base', t => {
  const lab = createCharacter();
  t.after(lab.dispose);
  const shared = create(t);
  const canonical = read('character-lab/humanoid.json');
  assert.deepEqual(shared.spec, canonical);
  assert.equal(part(shared,'chest','jacket').material.color.getHex(), 0xc25135);
  assert.equal(part(shared,'leftAnkle','sole').geometry.attributes.position.count, 40);
  near(shared.footClearance, .106);
  near(floor(shared), 0);
  for (const character of [lab, shared]) {
    assert.equal(character.config.hair.style, 'side_parted');
    assert.equal(part(character,'head','face').material.color.getHex(), 0xb87852);
    assert.equal(part(character,'head','eyebrow').material.color.getHex(), 0x2b2429);
  }
  assert.equal(lab.spec.id, 'character-base');
  assert.equal(lab.config.clothing.top.style, 'bare');
  assert.equal(part(lab,'leftHip','underwear leg').material.color.getHex(), 0x414650);
  assert.equal(part(lab,'leftAnkle','bare foot').geometry.attributes.position.count, 40);
  near(lab.footClearance, .045);
  near(floor(lab), 0);
});

test('body presets produce different silhouettes, and custom dimensions update joints, meshes and sockets', t => {
  const [slim, normal, muscular, heavy] = ['slim','normal','muscular','heavy']
    .map(preset => create(t,{ body: { preset } }));
  assert.ok(slim.spec.dimensions.shoulderWidth < normal.spec.dimensions.shoulderWidth);
  assert.ok(muscular.spec.dimensions.shoulderWidth > normal.spec.dimensions.shoulderWidth);
  assert.ok(part(muscular,'leftShoulder','upper sleeve').scale.x > part(normal,'leftShoulder','upper sleeve').scale.x);
  assert.ok(part(heavy,'spine','waist').scale.x > part(muscular,'spine','waist').scale.x);
  assert.ok(part(heavy,'chest','jacket').scale.z > part(slim,'chest','jacket').scale.z);
  const bespoke = create(t, {
    body: { preset:'muscular', height:2, shoulderWidth:.59, hipWidth:.29, armLength:1.18,
      legLength:1.14, armThickness:.93, handSize:1.2, footSize:1.19, headSize:1.14, neckThickness:1.23 },
    face: { headWidth:1.18, headDepth:1.15 },
  });
  const { spec, joints, sockets } = bespoke;
  assert.equal(spec.dimensions.height, 2);
  assert.equal(joints.get('leftShoulder').position.x, .295);
  assert.equal(joints.get('rightHip').position.x, -.145);
  near(joints.get('leftElbow').position.y, -.285*1.18*2/1.82);
  near(joints.get('rightKnee').position.y, -.389*1.14*2/1.82);
  near(part(bespoke,'leftShoulder','upper sleeve').scale.y, spec.dimensions.upperArmLength/.285);
  near(part(bespoke,'leftShoulder','upper sleeve').scale.x, .93*2/1.82);
  assert.ok(part(bespoke,'neck','skin').scale.x > part(normal,'neck','skin').scale.x);
  near(sockets.get('rightHand').position.y, -.065*1.2*2/1.82);
  near(sockets.get('face').position.z, .116*1.14*1.15*2/1.82);
  near(sockets.get('leftFoot').position.z, .074*1.19*2/1.82);
  near(floor(bespoke), 0);
  near(floor(bespoke,'right'), 0);
});

test('face presets, colors and feature choices change the geometry independently', t => {
  const oval = create(t);
  const round = create(t,{face:{preset:'round',noseShape:'button',eyeSize:1.2,mouthShape:'smile'}});
  const square = create(t,{skin:{color:'#795134',shadow:'#5f351c'},face:{
    preset:'square', expression:'serious', eyeColor:'#1f6b6f', eyeSpacing:1.2, eyebrowColor:'#733021',
    noseShape:'aquiline', noseSize:1.08, mouthWidth:1.13, earSize:.9, facialHair:'goatee',
  }, clothing:{top:{style:'sleeveless_vest'}}});
  const vertices = c => part(c,'head','face').geometry.attributes.position.array;
  assert.notDeepEqual(vertices(oval), vertices(round));
  assert.notDeepEqual(vertices(round), vertices(square));
  assert.notEqual(part(round,'head','nose').scale.x, part(square,'head','nose').scale.x);
  assert.ok(part(square,'head','eye').position.x > part(oval,'head','eye').position.x);
  assert.ok(part(round,'head','mouth corner'));
  assert.ok(part(square,'head','beard'));
  assert.equal(part(square,'head','iris').material.color.getHex(), 0x1f6b6f);
  assert.equal(part(square,'head','eyebrow').material.color.getHex(), 0x733021);
  assert.equal(part(square,'head','innerEar').material.color.getHex(), 0x5f351c);
  assert.equal(part(square,'head','face').material, part(square,'leftShoulder','upper arm').material);
  assert.equal(part(square,'head','face').material.color.getHex(), 0x795134);
});

test('hairstyles and clothing mount on their intended joints, with shoe and sandal soles on the floor', t => {
  const styles = ['bald','buzz_cut','short','side_parted','long','ponytail','bun'];
  const hair = styles.map(style => create(t,{hair:{style,color:'#624bd2'}}));
  assert.equal(part(hair[0],'head','hair'), undefined);
  for (const character of hair.slice(1)) assert.equal(part(character,'head','hair').material.color.getHex(), 0x624bd2);
  assert.notDeepEqual(part(hair[1],'head','hair').geometry.attributes.position.array,
    part(hair[2],'head','hair').geometry.attributes.position.array);
  assert.ok(part(hair[4],'head','long hair'));
  assert.ok(part(hair[5],'head','ponytail'));
  assert.ok(part(hair[6],'head','bun'));

  const tee = create(t,{clothing:{top:{style:'t_shirt',color:'#008a55'},bottom:{style:'shorts'},footwear:{style:'sandals'}}});
  assert.equal(part(tee,'leftShoulder','short sleeve').material.color.getHex(), 0x008a55);
  assert.ok(part(tee,'leftKnee','exposed shin'));
  near(tee.footClearance,.055);
  near(floor(tee),0);
  const long = create(t,{clothing:{top:{style:'long_sleeve_shirt'},footwear:{style:'shoes'}}});
  assert.ok(part(long,'leftElbow','fore sleeve'));
  assert.ok(part(long,'leftAnkle','shoe upper'));
  near(long.footClearance,.095);
  near(floor(long),0);
});

test('accessory definitions follow their sockets and remain compatible with existing JSON clips', t => {
  const hat = sample('accessories/cowboy-hat');
  const sword = sample('accessories/sword');
  const config = { accessories: [
    { asset:hat, position:[0,.02,0], rotation:[0,.15,0], scale:[1.1,1.05,1.1] },
    { asset:sword },
  ] };
  const character = create(t,config);
  config.accessories[0].position[1] = 2;
  const attached = character.accessories.get(hat.id).root;
  assert.equal(attached.parent, character.sockets.get('head'));
  assert.deepEqual(attached.position.toArray(),[0,.02,0]);
  assert.deepEqual(attached.scale.toArray(),[1.1,1.05,1.1]);
  assert.equal(attached.rotation.y,.15);
  const grip = character.accessories.get(sword.id).root;
  assert.equal(grip.parent, character.sockets.get('rightHand'));
  const player = createAnimationPlayer(character,sample('animations/walk'));
  const before = grip.getWorldPosition(new THREE.Vector3());
  player.select(sample('animations/wave'));
  assert.ok(player.trigger());
  player.update(1);
  assert.ok(grip.getWorldPosition(new THREE.Vector3()).distanceTo(before) > .15);
  player.update(3);
  assert.equal(player.status,'Walking in place');
  player.reset();
  character.reset();
  near(floor(character),0);
});

test('invalid character fields and unknown accessory geometry are rejected', () => {
  const invalids = [
    {version:2}, {id:'bad id'}, {body:null}, {face:{noseSize:Infinity}}, {body:{height:12}},
    {body:{preset:'giant'}}, {hair:{style:'unknown'}}, {skin:{color:'#bad'}},
    {clothing:{top:{style:'unknown'}}}, {clothing:{footwear:null}}, {accessories:[{}]},
    {accessories:[{asset:sample('accessories/sword'),scale:[0,1,1]}]},
  ];
  for (const input of invalids) assert.throws(() => createHumanoidCharacter(input), /Invalid character/);
  const invalid = sample('accessories/sword');
  invalid.nodes[0].type = 'torpedo';
  assert.throws(() => createHumanoidCharacter({accessories:[{asset:invalid}]}), /unknown geometry type/);
  const valid = {asset:sample('accessories/sword')};
  assert.throws(() => createHumanoidCharacter({accessories:[valid,valid]}), /Duplicate character accessory/);
});

test('part hooks replace individual meshes, recalculate clearance and obey independent ownership', t => {
  const shape = new THREE.BoxGeometry(.1,.14,.2);
  const paint = new THREE.MeshStandardMaterial({color:0x143520});
  const fitted = create(t,{}, {hooks:{
    parts:{
      foot({mesh}, _default, side) {
        mesh(side+'Ankle',shape,paint,{name:'custom shoe',position:[0,-.075,0]});
      },
    },
    accessories(_character, mount) {
      mount('back', new THREE.BoxGeometry(.15,.13,.07), paint, { name:'custom pack' });
    },
  }});
  assert.equal(part(fitted,'leftAnkle','boot upper'), undefined);
  assert.equal(fitted.sockets.get('back').children[0].name, 'custom pack');
  near(fitted.footClearance,.145);
  near(floor(fitted),0);
  const scene = new THREE.Scene();
  scene.add(fitted.root);
  const another = create(t);
  const a = part(another,'leftHip','thigh'), mirror = part(another,'rightHip','thigh');
  assert.equal(a.geometry,mirror.geometry);
  assert.notEqual(a.geometry,part(fitted,'leftHip','thigh').geometry);
  assert.notEqual(a.material,part(fitted,'leftHip','thigh').material);
  let geometryDisposals = 0, materialDisposals = 0;
  shape.addEventListener('dispose',()=>geometryDisposals++);
  paint.addEventListener('dispose',()=>materialDisposals++);
  fitted.dispose();
  fitted.dispose();
  assert.equal(fitted.root.parent,null);
  assert.equal(fitted.meshes.length,0);
  assert.equal(geometryDisposals,1);
  assert.equal(materialDisposals,1);
  assert.ok(part(another,'leftAnkle','boot upper'));
});

test('Coolie uses shared limbs and fitted sole contacts with his own head and vest', t => {
  const scene = new THREE.Scene();
  const { rig } = buildCoolie(THREE,scene,{solid(){}});
  t.after(rig.dispose);
  const reference = create(t,rig.config);
  assert.equal(rig.config.id,'coolie-porter');
  assert.equal(rig.joints.size,18);
  assert.equal(rig.sockets.size,9);
  for (const [joint,name] of [['leftShoulder','upper arm'],['rightElbow','forearm'],['rightWrist','grip palm'],
    ['leftHip','shorts'],['rightKnee','exposed shin'],['leftAnkle','shoe upper']]) {
    assert.deepEqual(part(rig,joint,name).geometry.attributes.position.array,
      part(reference,joint,name).geometry.attributes.position.array);
  }
  const head = part(rig,'head','Coolie head');
  const exposed = new THREE.Color('#b77c55');
  const paint = head.geometry.attributes.color;
  assert.ok(Array.from({length:paint.count}, (_, i) => i).some(i =>
    Math.abs(paint.getX(i)-exposed.r) < 1e-6 && Math.abs(paint.getY(i)-exposed.g) < 1e-6 &&
    Math.abs(paint.getZ(i)-exposed.b) < 1e-6));
  assert.ok(part(rig,'chest','Coolie faceted body'));
  near(floor(rig),.005);
  near(floor(rig,'right'),.005);
});

test('female preset fits the shared body and clothing without changing joint IDs', t => {
  const make = preset => create(t,{body:{preset},clothing:{top:{style:'long_sleeve_shirt'}}});
  const normal=make('normal'), female=make('female');
  assert.deepEqual([...female.joints.keys()],[...normal.joints.keys()]);
  assert.ok(female.spec.dimensions.shoulderWidth<normal.spec.dimensions.shoulderWidth);
  assert.ok(female.spec.dimensions.hipWidth>normal.spec.dimensions.hipWidth);
  assert.ok(part(female,'spine','waist').scale.x<part(normal,'spine','waist').scale.x);
  const front=character=>{
    const mesh=part(character,'chest','top');
    mesh.geometry.computeBoundingBox();
    return mesh.geometry.boundingBox.max.z*mesh.scale.z;
  };
  assert.ok(front(female)>front(normal)+0.025);
  near(floor(female),0);
});
