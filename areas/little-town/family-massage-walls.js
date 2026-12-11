import { createWallMount } from '../../core/room/wall-mount.js';
import { wallPlanes } from './shop-room.js';
import { massage, massageLayout, massageWallArea } from './family-massage-layout.js';

const { black, lacquer, red, redDark, redLight, cream, shoji, gold, wood, green, greenLight, white, pink, stone } = massage;

// Eight movable wall decorations in all (the player's whole decoration set), each a toggle run on tap.
function createMassageWallModels(THREE, block) {
  const clone = mesh => { mesh.material = mesh.material.clone(); return mesh; };
  return {
    scroll: face => {
      block(face, 'Scroll roller', black, [0, 0.62, 0.04], [0.5, 0.05, 0.05]);
      block(face, 'Scroll paper', cream, [0, 0.0, 0.03], [0.4, 1.2, 0.02]);
      block(face, 'Scroll brocade', red, [0, 0.0, 0.025], [0.5, 1.28, 0.015]);
      block(face, 'Scroll bottom', black, [0, -0.62, 0.04], [0.5, 0.05, 0.05]);
      const sun = clone(block(face, 'Scroll sun', red, [0.0, 0.3, 0.05], [0.18, 0.18, 0.015]));
      block(face, 'Scroll mountain', black, [0, -0.1, 0.05], [0.3, 0.3, 0.015]).rotation.z = Math.PI / 4;
      block(face, 'Scroll stamp', red, [0.1, -0.45, 0.05], [0.06, 0.06, 0.015]);
      return on => sun.material.color.setHex(on ? 0xf0b429 : red);
    },
    lanterns: face => {
      block(face, 'Lantern string', black, [0, 0.38, 0.03], [0.9, 0.025, 0.02]);
      const lamps = [];
      for (const [x, y, size] of [[-0.3, 0.1, 0.34], [0, -0.02, 0.4], [0.3, 0.1, 0.34]]) {
        lamps.push(clone(block(face, 'Lantern body', red, [x, y, 0.1], [size * 0.8, size, size * 0.8])));
        block(face, 'Lantern cap', black, [x, y + size / 2 + 0.02, 0.1], [size * 0.5, 0.04, size * 0.5]);
        block(face, 'Lantern foot', black, [x, y - size / 2 - 0.02, 0.1], [size * 0.5, 0.04, size * 0.5]);
        block(face, 'Lantern band', gold, [x, y, 0.1], [size * 0.84, 0.03, size * 0.84]);
        block(face, 'Lantern tassel', gold, [x, y - size / 2 - 0.1, 0.1], [0.03, 0.12, 0.03]);
      }
      return on => lamps.forEach(lamp => lamp.material.color.setHex(on ? 0xff8a3d : red));
    },
    fan: face => {
      block(face, 'Fan board', black, [0, 0, 0.03], [1.0, 0.7, 0.05]);
      const ribs = [];
      for (let i = -3; i <= 3; i++) {
        const blade = clone(block(face, 'Fan blade', i % 2 ? cream : red, [i * 0.1, 0.0, 0.07], [0.1, 0.5, 0.02]));
        blade.position.y = -0.05 + 0.04 * (3 - Math.abs(i));
        blade.rotation.z = -i * 0.22;
        ribs.push(blade);
      }
      block(face, 'Fan pivot', gold, [0, -0.28, 0.1], [0.08, 0.08, 0.03]);
      return on => ribs.forEach((blade, i) => { blade.rotation.z = -(i - 3) * (on ? 0.3 : 0.22); });
    },
    fusuma: face => {
      block(face, 'Panel frame', black, [0, 0, 0.03], [1.2, 0.9, 0.06]);
      block(face, 'Panel paper', shoji, [0, 0, 0.065], [1.12, 0.82, 0.02]);
      const waves = [];
      for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) {
        const x = -0.42 + col * 0.28 + (row % 2) * 0.14, y = 0.22 - row * 0.22;
        waves.push(clone(block(face, 'Wave scale', row % 2 ? redLight : red, [x, y, 0.085], [0.2, 0.2, 0.012])));
        block(face, 'Wave scale core', shoji, [x, y - 0.02, 0.095], [0.12, 0.12, 0.012]);
      }
      return on => waves.forEach(wave => wave.material.color.setHex(on ? 0xd94a3c : red));
    },
    'sakura-frame': face => {
      block(face, 'Sakura frame', gold, [0, 0, 0.035], [0.9, 0.9, 0.07]);
      block(face, 'Sakura mat', cream, [0, 0, 0.075], [0.78, 0.78, 0.02]);
      block(face, 'Sakura branch', 0x5a3b2a, [0, -0.1, 0.09], [0.6, 0.05, 0.02]).rotation.z = 0.35;
      const petals = [];
      for (const [x, y] of [[-0.22, 0.0], [0.0, 0.1], [0.22, 0.22], [-0.05, 0.28], [0.25, -0.02]]) {
        petals.push(clone(block(face, 'Blossom', pink, [x, y, 0.1], [0.16, 0.16, 0.02])));
        block(face, 'Blossom center', gold, [x, y, 0.112], [0.05, 0.05, 0.015]);
      }
      return on => petals.forEach(petal => petal.material.color.setHex(on ? 0xf48fb1 : pink));
    },
    clock: face => {
      block(face, 'Clock frame', black, [0, 0, 0.04], [0.62, 0.62, 0.07]);
      block(face, 'Clock face', shoji, [0, 0, 0.085], [0.5, 0.5, 0.03]);
      const hands = new THREE.Group();
      hands.position.set(0, 0, 0.11);
      face.add(hands);
      block(hands, 'Clock minute hand', black, [0, 0.1, 0], [0.035, 0.22, 0.015]);
      block(hands, 'Clock hour hand', red, [0.07, 0, 0.004], [0.16, 0.035, 0.015]);
      block(face, 'Clock hub', gold, [0, 0, 0.125], [0.07, 0.07, 0.015]);
      return on => { hands.rotation.z = on ? -1.1 : 0; };
    },
    shelf: face => {
      block(face, 'Shelf board', black, [0, -0.1, 0.1], [1.2, 0.06, 0.2]);
      block(face, 'Shelf bracket', lacquer, [-0.45, -0.22, 0.06], [0.05, 0.2, 0.08]);
      block(face, 'Shelf bracket', lacquer, [0.45, -0.22, 0.06], [0.05, 0.2, 0.08]);
      block(face, 'Shelf back', red, [0, 0.12, 0.03], [1.2, 0.5, 0.04]);
      block(face, 'Vase', white, [-0.35, 0.05, 0.12], [0.16, 0.26, 0.14]);
      block(face, 'Vase rim', red, [-0.35, 0.2, 0.12], [0.18, 0.04, 0.16]);
      const teapot = clone(block(face, 'Shelf teapot', cream, [0.0, 0.0, 0.12], [0.24, 0.2, 0.16]));
      block(face, 'Teapot lid', gold, [0, 0.12, 0.12], [0.1, 0.05, 0.08]);
      for (const x of [0.3, 0.45]) block(face, 'Shelf cup', white, [x, -0.03, 0.12], [0.1, 0.1, 0.1]);
      return on => teapot.material.color.setHex(on ? 0xe0705f : cream);
    },
    'lucky-cat': face => {
      block(face, 'Cat plaque', lacquer, [0, 0, 0.03], [0.76, 0.84, 0.05]);
      block(face, 'Cat plaque rim', gold, [0, 0, 0.06], [0.7, 0.78, 0.02]);
      block(face, 'Cat body', white, [0, -0.12, 0.09], [0.32, 0.36, 0.04]);
      block(face, 'Cat head', white, [0, 0.15, 0.1], [0.34, 0.28, 0.04]);
      for (const x of [-0.12, 0.12]) block(face, 'Cat ear', white, [x, 0.32, 0.1], [0.09, 0.1, 0.03]);
      for (const x of [-0.07, 0.07]) block(face, 'Cat eye', black, [x, 0.17, 0.125], [0.04, 0.04, 0.012]);
      block(face, 'Cat nose', pink, [0, 0.11, 0.125], [0.05, 0.03, 0.012]);
      block(face, 'Cat collar', red, [0, 0.0, 0.115], [0.34, 0.06, 0.03]);
      block(face, 'Cat bell', gold, [0, -0.04, 0.13], [0.07, 0.07, 0.02]);
      const paw = new THREE.Group();
      paw.position.set(0.2, 0.0, 0.11);
      face.add(paw);
      block(paw, 'Cat paw', white, [0.0, 0.1, 0], [0.12, 0.24, 0.04]);
      block(face, 'Cat coin', gold, [-0.0, -0.3, 0.12], [0.16, 0.16, 0.02]);
      return on => { paw.rotation.z = on ? -0.5 : 0; };
    },
  };
}

// The door dressing: a cream shoji panel with a black lattice over the wooden door and a red noren curtain (three
// cloth strips with a gold emblem; pictures only, no letters) hung from a rod. Both swing with the door.
function addDoorDressing(THREE, block, doorAssembly) {
  const door = doorAssembly.getObjectByName('Living room door');
  if (!door) return;
  block(door, 'Shoji panel', shoji, [0.07, 1.2, 0.59], [0.03, 1.7, 0.96]);
  for (let i = 0; i <= 4; i++) block(door, 'Shoji upright', black, [0.088, 1.2, 0.11 + i * 0.24], [0.02, 1.7, 0.03]);
  for (let i = 0; i <= 5; i++) block(door, 'Shoji rail', black, [0.088, 0.37 + i * 0.34, 0.59], [0.02, 0.03, 0.98]);
  block(door, 'Noren rod', black, [0.11, 2.1, 0.59], [0.04, 0.04, 1.1]);
  for (const z of [0.3, 0.59, 0.88]) {
    block(door, 'Noren strip', red, [0.115, 1.74, z], [0.015, 0.7, 0.27]);
    block(door, 'Noren hem', black, [0.123, 1.42, z], [0.015, 0.05, 0.27]);
  }
  block(door, 'Noren emblem', gold, [0.128, 1.8, 0.59], [0.012, 0.22, 0.22]);
  block(door, 'Noren emblem core', black, [0.134, 1.8, 0.59], [0.012, 0.12, 0.12]);
}

export function createMassageWalls(THREE, { scene, sceneId, doorAssembly, toggleDoor, thickGuide }) {
  const { mount, decorate, block, complete } = createWallMount(THREE, { scene, sceneId, thickGuide, shared: massageWallArea, ...wallPlanes(massageLayout) });
  const fit = (root, assembly) => { assembly.position.sub(root.position); root.add(assembly); };
  mount({ id: 'door', name: 'Door', side: true, horizontal: massageLayout.doorZ, height: 1.22, span: 0.73,
    vertical: 1.24, fixed: true, build(root) { fit(root, doorAssembly); return toggleDoor; } });
  addDoorDressing(THREE, block, doorAssembly);
  const models = createMassageWallModels(THREE, block);
  // The back wall's start places keep clear of the folding screen (x = -3.0) and the tall flower stand (x = 2.3).
  decorate('scroll', 'Hanging Scroll', { horizontal: -5.0, height: 2.1, span: 0.27, vertical: 0.66 }, models.scroll);
  decorate('fan', 'Folding Fan', { horizontal: -1.6, height: 2.1, span: 0.5, vertical: 0.36 }, models.fan);
  decorate('clock', 'Wall Clock', { horizontal: 0, height: 2.4, span: 0.34, vertical: 0.34 }, models.clock);
  decorate('sakura-frame', 'Sakura Frame', { horizontal: 1.7, height: 2.05, span: 0.47, vertical: 0.47 }, models['sakura-frame']);
  decorate('lanterns', 'Paper Lanterns', { horizontal: 4.0, height: 2.2, span: 0.47, vertical: 0.4 }, models.lanterns);
  decorate('fusuma', 'Wave Panel', { side: true, horizontal: -0.6, height: 2.0, span: 0.62, vertical: 0.47 }, models.fusuma);
  decorate('shelf', 'Display Shelf', { wall: 'right', horizontal: -1.3, height: 2.0, span: 0.62, vertical: 0.4 }, models.shelf);
  decorate('lucky-cat', 'Lucky Cat Plaque', { wall: 'right', horizontal: 1.3, height: 2.0, span: 0.4, vertical: 0.44 }, models['lucky-cat']);
  return complete();
}
