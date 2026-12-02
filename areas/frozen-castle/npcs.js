import { createAnimationDistanceGate } from '../../core/animation-distance.js';
import { createHumanoidCharacter } from '../../core/humanoid/character-builder.js';
import { palaceGround } from './palace.js';
import { thronePose } from './decorations.js';
import { buildElsaMagic } from './elsa-magic.js';

const cast = [
  { name: 'Entrance guard', x: -2.65, z: 9, yaw: 0.25, role: 'guard', height: 1.91,
    preset: 'muscular', face: 'square', skin: '#a56d48', hair: '#352a29', coat: '#29476d', trim: '#bcd8ea' },
  { name: 'Hall guard', x: 6.9, z: -7.9, yaw: -0.4, role: 'guard', height: 1.85,
    face: 'square', skin: '#e3ae87', hair: '#573a31', coat: '#33557c', trim: '#d1e9f2' },
  { name: 'Castle steward', x: -8.15, z: -5.1, yaw: 0.95, role: 'worker', height: 1.7,
    preset: 'heavy', face: 'round', skin: '#d89d79', hair: '#584239', coat: '#735d8b', trim: '#e0c4d9' },
  { name: 'Terrace caretaker', x: 16.75, z: 7.3, yaw: -0.85, role: 'worker', height: 1.76,
    face: 'oval', skin: '#8d5c47', hair: '#352926', coat: '#356c6b', trim: '#bde2cd' },
  { name: 'Terrace guard', x: -5.65, z: -18.05, yaw: -0.25, role: 'guard', height: 1.84,
    face: 'oval', skin: '#9b6e56', hair: '#342b2e', coat: '#2b4c71', trim: '#bdddf2', bellGuard: true },
  { name: 'Terrace guard west', x: -9.0, z: -18.06, yaw: 0.34, role: 'guard', height: 1.87,
    face: 'square', skin: '#cc956d', hair: '#462f28', coat: '#2b4c71', trim: '#bdddf2', bellGuard: true },
  { name: 'Terrace guard east', x: -4.27, z: -17.77, yaw: -0.43, role: 'guard', height: 1.78,
    face: 'round', skin: '#704935', hair: '#312629', coat: '#2b4c71', trim: '#bdddf2', bellGuard: true },
  { name: 'Party guest west', x: -2.08, z: 23.2, yaw: 0.41, role: 'guest', height: 1.67,
    preset: 'slim', face: 'oval', skin: '#d3997c', hair: '#5b392c', coat: '#98678e', trim: '#f6cad4' },
  { name: 'Party guest east', x: 2.07, z: 22.96, yaw: -0.48, role: 'guest', height: 1.83,
    face: 'square', skin: '#81553d', hair: '#32272a', coat: '#436482', trim: '#dcceec' },
  { name: 'Party host', x: -5.9, z: 21.9, yaw: 0.30, role: 'guest', height: 1.72,
    face: 'round', skin: '#c78965', hair: '#3c3137', coat: '#627f79', trim: '#f9e2b8' },
  { name: 'Party guest near the stage', x: 4.45, z: 26.22, yaw: -0.42, role: 'guest', height: 1.61,
    preset: 'slim', face: 'round', skin: '#edb99d', hair: '#8a5440', coat: '#906779', trim: '#e6cbf4' },
  { name: 'Elsa', x: -1.20, z: -6.15, yaw: 0.28, role: 'royal', height: 1.78,
    preset: 'slim', face: 'oval', skin: '#f2c8b6', hair: '#f4e3b3', coat: '#64b8cf', trim: '#d6f5ff' },
  { name: 'Anna', x: 1.20, z: -6.15, yaw: -0.3, role: 'royal', height: 1.68,
    preset: 'slim', face: 'round', skin: '#efbb9a', hair: '#9b502f', coat: '#723d72', trim: '#f3b8bb' },
];

export function buildCastleNpcs(THREE, builder, services) {
  const { group, part, beam, ice, solid, materials } = builder;
  let elsa;
  let goodElsa;
  let frozen = false;
  const freezeBodies = [];
  const iceBlockGeometry = new THREE.CylinderGeometry(0.36, 0.48, 1, 7, 1);
  const iceBlockMaterial = new THREE.MeshLambertMaterial({
    color: 0x88cee9, emissive: 0x173e55, flatShading: true,
    transparent: true, opacity: 0.61, depthWrite: false,
  });
  const navy = ice(0x303d55);
  const skirtGeometry = new THREE.CylinderGeometry(0.15, 0.31, 1, 10);
  const poses = cast.map((site, index) => {
    const { name, x, z, yaw, role, height, preset = 'normal', face, skin, hair, coat, trim } = site;
    const royal = role === 'royal';
    const guard = role === 'guard';
    const guest = role === 'guest';
    const person = group(name, x, palaceGround(x, z), z);
    person.rotation.y = yaw;
    const rig = createHumanoidCharacter({
      id: 'castle-' + name.toLowerCase().replaceAll(' ', '-'),
      body: { preset, height, headSize: 1.09 },
      skin: { color: skin },
      face: { preset: face, expression: guard ? 'neutral' : 'smile', eyeColor: royal ? '#437c8e' : '#47332d' },
      hair: { style: name === 'Elsa' || (guest && preset === 'slim') ? 'bun' : 'side_parted', color: hair },
      clothing: {
        top: { style: 'jacket', color: coat, trimColor: trim },
        bottom: { style: 'trousers', color: royal ? coat : '#364357' },
        footwear: { style: 'boots', color: '#343845', trimColor: trim },
      },
    });
    person.add(rig.root);
    const head = rig.joints.get('head');
    const chest = rig.joints.get('chest');
    const hips = rig.joints.get('hips');
    const scale = height / 1.82;
    const collar = ice(trim);
    const fabric = ice(coat);
    let skirt;
    if (royal) {
      skirt = new THREE.Mesh(skirtGeometry, name === 'Elsa' ? fabric : ice(0x31558a));
      skirt.name = 'Winter gown';
      skirt.scale.set(scale, hips.position.y - 0.1, scale * 0.82);
      skirt.position.y = -skirt.scale.y / 2;
      hips.add(skirt);
      part(chest, 'gem', materials.silver, 0, 0.125 * scale, 0.133 * scale, 0.055, 0.082, 0.033);
      const braid = ice(hair);
      const sides = name === 'Elsa' ? [-1] : [-1, 1];
      for (const side of sides) {
        for (let link = 0; link < 6; link++) {
          const t = link / 5;
          const strand = part(head, 'ball', braid, side * (0.101 + 0.044 * t) * scale,
            (0.11 - 0.33 * t) * scale, (-0.059 + 0.18 * t) * scale, 0.035 - t * 0.012, 0.053, 0.035);
          strand.rotation.z = side * (link % 2 ? 0.22 : -0.22);
        }
        part(head, 'drum', collar, side * 0.142 * scale, -0.248 * scale, 0.129 * scale, 0.022, 0.018, 0.02);
      }
    } else {
      if (!guest) {
        part(head, 'drum', collar, 0, 0.208 * scale, 0, 0.132 * scale, 0.053 * scale, 0.122 * scale);
        part(head, 'ball', fabric, 0, 0.255 * scale, -0.008, 0.126 * scale, 0.085 * scale, 0.112 * scale);
      }
      part(chest, 'drum', collar, 0, 0.207 * scale, 0, 0.123 * scale, 0.054 * scale, 0.105 * scale);
      if (guard) {
        part(chest, 'gem', materials.silver, 0.094 * scale, 0.125 * scale, 0.129 * scale, 0.056, 0.067, 0.024);
      } else if (guest) {
        part(chest, 'gem', collar, 0.105 * scale, 0.129 * scale, 0.137 * scale, 0.055, 0.063, 0.031);
        part(chest, 'ball', materials.silver, 0.107 * scale, 0.142 * scale, 0.153 * scale, 0.020, 0.021, 0.018);
      } else {
        beam(chest, collar, [0.06, 0.22 * scale, 0.101], [0.092, 0.015, 0.137], 0.072, 0.035);
        part(chest, 'box', navy, 0, -0.04, 0.122, 0.16 * scale, 0.13 * scale, 0.036);
      }
    }

    solid(x, z, 0.68, 0.61, person.position.y + height);
    const rightShoulder = rig.joints.get('rightShoulder');
    const rightElbow = rig.joints.get('rightElbow');
    const leftShoulder = rig.joints.get('leftShoulder');
    const leftElbow = rig.joints.get('leftElbow');
    if (name === 'Elsa') {
      goodElsa = { actor: person, joints: rig.joints };
      const arms = [[-1, rightShoulder, rightElbow], [1, leftShoulder, leftElbow]];
      elsa = buildElsaMagic(THREE, builder, { person, head, chest, skirt, arms, yaw }, services);
    } else {
      freezeBodies.push(buildFrozenBody(THREE, builder, person, head, iceBlockGeometry, iceBlockMaterial));
    }
    const facingThrone = Math.atan2(thronePose.x - x, thronePose.z - z);
    const shouldPose = createAnimationDistanceGate();
    let wasFrozen = false;
    let wasSaluting = false;
    return (elapsed, still, throneOccupied, bellRinging, player, dt) => {
      if (frozen && person !== goodElsa?.actor) { wasFrozen = true; return; }
      const saluting = Boolean(site.bellGuard && bellRinging);
      const force = wasFrozen || still || royal || saluting || wasSaluting;
      wasFrozen = false;
      wasSaluting = saluting;
      if (!shouldPose(dt, player, person.position, force)) return;
      const phase = elapsed * 1.2 + index * 1.73;
      const glance = still ? 0 : Math.sin(phase);
      const dancing = royal && throneOccupied;
      const salute = site.bellGuard && bellRinging;
      const sway = dancing && !still ? Math.sin(elapsed * 4.6 + index * Math.PI) : 0;
      const beat = dancing && !still ? Math.cos(elapsed * 4.6 + index * Math.PI) : 0;
      person.rotation.y = dancing ? facingThrone : yaw;
      head.rotation.y = dancing ? 0 : (royal ? 0.23 : 0.14) * glance;
      head.rotation.x = dancing ? -0.08 + 0.06 * beat : 0.035 * glance;
      hips.rotation.z = 0.045 * sway;
      chest.rotation.z = 0.055 * sway;
      if (dancing) {
        rightShoulder.rotation.set(-0.62 - 0.42 * sway, 0, -0.42 - 0.16 * beat);
        rightElbow.rotation.x = -0.68 + 0.24 * sway;
        leftShoulder.rotation.set(-0.62 + 0.42 * sway, 0, 0.42 - 0.16 * beat);
        leftElbow.rotation.x = -0.68 - 0.24 * sway;
      } else {
        rightShoulder.rotation.set(salute ? -1.18 : guard ? -0.11 : -0.22 - 0.08 * glance, 0, salute ? -0.32 : 0);
        rightElbow.rotation.x = salute ? -1.46 : guard ? -0.16 : -0.35 - 0.19 * glance;
        leftShoulder.rotation.set(0, 0, 0);
        leftElbow.rotation.x = 0;
      }
    };
  });
  return {
    interaction: elsa.interaction,
    goodElsa,
    setFrozen(value) {
      frozen = value;
      for (const freeze of freezeBodies) freeze(value);
    },
    reset: elsa.reset,
    update(dt, elapsed, still, throneOccupied, bellRinging, player) {
      poses.forEach(pose => pose(elapsed, still, throneOccupied, bellRinging, player, dt));
      elsa.update(dt, still, throneOccupied, player);
    },
  };
}

function buildFrozenBody(THREE, { group, part, materials }, person, head, geometry, material) {
  const position = person.position;
  const shell = group('Frozen body: ' + person.name, position.x, position.y, position.z);
  shell.visible = false;
  shell.rotation.y = person.rotation.y;
  const height = head.getWorldPosition(new THREE.Vector3()).y - position.y - 0.045;
  const block = new THREE.Mesh(geometry, material);
  block.name = 'Translucent ice shell';
  block.position.y = height / 2;
  block.scale.set(1.09, height, 0.95);
  shell.add(block);
  for (const side of [-1, 1]) {
    const shard = part(shell, 'gem', materials.pearl, side * 0.35, 0.30, 0.16, 0.19, 0.36, 0.23);
    shard.rotation.z = side * 0.19;
  }
  part(shell, 'gem', materials.frost, 0.12, height * 0.68, 0.33, 0.075, 0.19, 0.044);

  return frozen => { shell.visible = frozen; };
}
