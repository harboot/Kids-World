import { createWallMount } from '../../core/room/wall-mount.js';
import { wallPlanes } from './shop-room.js';
import { salon, salonLayout, salonWallArea } from './beauty-salon-layout.js';

const { rose, roseDark, roseLight, cream, white, gold, lilac, lilacDark, mint, charcoal, yellow, skin, brown, wood } = salon;

// Eight movable wall decorations in all (the player's whole decoration set), each a toggle run on tap.
function createSalonWallModels(THREE, block) {
  const clone = mesh => { mesh.material = mesh.material.clone(); return mesh; };
  // A little girl's head: face, two eyes, a smile and a block of hair (used by the poster and the style board).
  const head = (face, [x, y, z], scale, hair) => {
    block(face, 'Head hair', hair, [x, y + 0.02 * scale, z], [0.34 * scale, 0.36 * scale, 0.02]);
    block(face, 'Head face', skin, [x, y - 0.02 * scale, z + 0.012], [0.26 * scale, 0.26 * scale, 0.02]);
    for (const dx of [-0.05, 0.05]) block(face, 'Head eye', charcoal, [x + dx * scale, y, z + 0.026], [0.03 * scale, 0.04 * scale, 0.01]);
    block(face, 'Head smile', rose, [x, y - 0.08 * scale, z + 0.026], [0.09 * scale, 0.02 * scale, 0.01]);
  };
  return {
    'style-poster': face => {
      block(face, 'Poster frame', rose, [0, 0, 0.03], [0.8, 1.1, 0.06]);
      block(face, 'Poster paper', cream, [0, 0, 0.068], [0.7, 1.0, 0.02]);
      head(face, [0, 0.1, 0.085], 1.5, brown);
      const bow = clone(block(face, 'Poster bow', lilac, [0.16, 0.3, 0.1], [0.18, 0.12, 0.02]));
      block(face, 'Poster title', roseDark, [0, 0.42, 0.09], [0.5, 0.07, 0.02]);
      block(face, 'Poster line', gold, [0, -0.42, 0.09], [0.4, 0.04, 0.02]);
      return on => bow.material.color.setHex(on ? 0xf0b429 : lilac);
    },
    'hairstyle-board': face => {
      block(face, 'Styles frame', wood, [0, 0, 0.03], [1.3, 0.8, 0.06]);
      block(face, 'Styles board', cream, [0, 0, 0.07], [1.2, 0.7, 0.02]);
      const tiles = [];
      [[-0.4, brown, roseLight], [0, 0xd8a23a, 0xe3d9f3], [0.4, 0x2f2a2a, 0xd8efe6]].forEach(([x, hair, back], i) => {
        tiles.push(clone(block(face, 'Style tile', back, [x, 0, 0.085], [0.34, 0.5, 0.02])));
        head(face, [x, 0.02, 0.1], 1.0, hair);
        // Each style has its own accessory: a ribbon, a clip or a band.
        block(face, 'Style accessory', [rose, lilac, gold][i], [x + 0.13, 0.17, 0.12], [0.1, 0.07, 0.02]).rotation.z = 0.4 * (i - 1);
      });
      block(face, 'Styles title', rose, [0, 0.29, 0.09], [0.6, 0.05, 0.02]);
      const colors = tiles.map(tile => tile.material.color.getHex());
      return on => tiles.forEach((tile, i) => tile.material.color.setHex(colors[(i + (on ? 1 : 0)) % colors.length]));
    },
    'wall-clock': face => {
      block(face, 'Clock frame', rose, [0, 0, 0.04], [0.62, 0.62, 0.07]);
      block(face, 'Clock face', white, [0, 0, 0.085], [0.5, 0.5, 0.03]);
      const hands = new THREE.Group();
      hands.position.set(0, 0, 0.11);
      face.add(hands);
      block(hands, 'Clock minute hand', charcoal, [0, 0.1, 0], [0.035, 0.22, 0.015]);
      block(hands, 'Clock hour hand', charcoal, [0.07, 0, 0.004], [0.16, 0.035, 0.015]);
      block(face, 'Clock hub', gold, [0, 0, 0.125], [0.07, 0.07, 0.015]);
      return on => { hands.rotation.z = on ? -1.1 : 0; };
    },
    'scissors-sign': face => {
      block(face, 'Scissors board', lilac, [0, 0, 0.03], [0.95, 0.8, 0.05]);
      block(face, 'Scissors rim', cream, [0, 0, 0.06], [0.87, 0.72, 0.02]);
      const blades = [];
      for (const side of [-1, 1]) {
        const blade = new THREE.Group();
        blade.position.set(0, 0, 0.09);
        face.add(blade);
        block(blade, 'Scissors blade', 0xc9d3d9, [side * 0.1, 0.12, 0], [0.07, 0.42, 0.02]);
        block(blade, 'Scissors ring', rose, [side * 0.12, -0.2, 0], [0.16, 0.16, 0.02]);
        block(blade, 'Scissors hole', cream, [side * 0.12, -0.2, 0.012], [0.08, 0.08, 0.02]);
        blade.rotation.z = side * 0.18;
        blades.push([blade, side]);
      }
      block(face, 'Scissors screw', gold, [0, 0.0, 0.11], [0.06, 0.06, 0.02]);
      return on => blades.forEach(([blade, side]) => { blade.rotation.z = side * (on ? 0.4 : 0.18); });
    },
    'heart-frame': face => {
      block(face, 'Heart frame', gold, [0, 0, 0.035], [0.9, 0.9, 0.07]);
      block(face, 'Heart mat', cream, [0, 0, 0.075], [0.78, 0.78, 0.02]);
      const heart = [];
      heart.push(clone(block(face, 'Heart body', rose, [0, -0.02, 0.09], [0.3, 0.3, 0.02])));
      heart[0].rotation.z = Math.PI / 4;
      for (const x of [-0.105, 0.105]) heart.push(clone(block(face, 'Heart lobe', rose, [x, 0.13, 0.09], [0.21, 0.21, 0.02])));
      return on => heart.forEach(mesh => mesh.material.color.setHex(on ? 0xd94a7a : rose));
    },
    'price-list': face => {
      block(face, 'Price frame', wood, [0, 0, 0.03], [1.0, 0.76, 0.06]);
      block(face, 'Price board', 0x3a3340, [0, 0, 0.07], [0.9, 0.66, 0.02]);
      block(face, 'Price title', rose, [0, 0.22, 0.09], [0.6, 0.09, 0.02]);
      for (const y of [0.06, -0.08, -0.22]) {
        block(face, 'Price line', white, [-0.12, y, 0.09], [0.5, 0.04, 0.02]);
        block(face, 'Price tag', white, [0.3, y, 0.09], [0.14, 0.04, 0.02]);
      }
      const dot = clone(block(face, 'Price dot', lilac, [0.34, 0.22, 0.095], [0.1, 0.1, 0.02]));
      return on => dot.material.color.setHex(on ? 0x76a85a : lilac);
    },
    'flower-art': face => {
      block(face, 'Flower frame', cream, [0, 0, 0.035], [0.9, 1.0, 0.07]);
      block(face, 'Flower mat', mint, [0, 0, 0.075], [0.78, 0.88, 0.02]);
      block(face, 'Flower vase', lilacDark, [0, -0.28, 0.09], [0.22, 0.3, 0.02]);
      const petals = [];
      for (const [x, y, color] of [[-0.18, 0.08, rose], [0.18, 0.1, yellow], [0, 0.22, lilac]]) {
        block(face, 'Flower stem', 0x4f8a45, [x * 0.5, y - 0.2, 0.09], [0.03, 0.4, 0.02]).rotation.z = -x * 0.6;
        petals.push(clone(block(face, 'Flower head', color, [x, y, 0.1], [0.2, 0.2, 0.02])));
        block(face, 'Flower center', gold, [x, y, 0.112], [0.07, 0.07, 0.02]);
      }
      const colors = petals.map(petal => petal.material.color.getHex());
      return on => petals.forEach((petal, i) => petal.material.color.setHex(colors[(i + (on ? 1 : 0)) % colors.length]));
    },
    'bow-sign': face => {
      block(face, 'Bow plaque', roseLight, [0, 0, 0.03], [0.9, 0.8, 0.05]);
      const wings = [];
      for (const side of [-1, 1]) {
        const wing = clone(block(face, 'Bow wing', rose, [side * 0.2, 0.02, 0.07], [0.3, 0.3, 0.03]));
        wing.rotation.z = side * 0.3;
        wings.push([wing, side]);
        block(face, 'Bow tail', roseDark, [side * 0.1, -0.24, 0.07], [0.1, 0.3, 0.02]).rotation.z = side * 0.25;
      }
      block(face, 'Bow knot', roseDark, [0, 0.02, 0.095], [0.16, 0.2, 0.04]);
      return on => wings.forEach(([wing, side]) => { wing.rotation.z = side * (on ? 0.6 : 0.3); });
    },
  };
}

// The sign on the glass door: a scissors emblem and two rows of block letters (Beauty / Salon).
function addDoorSign(THREE, block, doorAssembly) {
  const door = doorAssembly.getObjectByName('Living room door');
  if (!door) return;
  const sign = new THREE.Group();
  sign.name = 'Beauty Salon door sign';
  sign.position.set(0.06, 1.96, 0.59);
  sign.rotation.y = Math.PI / 2;
  door.add(sign);
  block(sign, 'Door sign board', rose, [0, 0, 0], [0.96, 0.36, 0.04]);
  block(sign, 'Door sign rim', white, [0, 0, 0.02], [0.9, 0.3, 0.02]);
  for (const angle of [0.5, -0.5]) block(sign, 'Door sign scissors', lilacDark, [-0.36, 0.02, 0.04], [0.05, 0.22, 0.02]).rotation.z = angle;
  block(sign, 'Door sign scissors pin', gold, [-0.36, 0.0, 0.05], [0.04, 0.04, 0.02]);
  for (const [row, count, y] of [[0, 6, 0.07], [1, 5, -0.07]]) {
    for (let i = 0; i < count; i++) block(sign, `Door sign letter ${row}-${i}`, row ? lilacDark : roseDark, [-0.17 + i * 0.12, y, 0.04], [0.075, 0.1, 0.02]);
  }
}

export function createSalonWalls(THREE, { scene, sceneId, doorAssembly, toggleDoor, thickGuide }) {
  const { mount, decorate, block, complete } = createWallMount(THREE, { scene, sceneId, thickGuide, shared: salonWallArea, ...wallPlanes(salonLayout) });
  const fit = (root, assembly) => { assembly.position.sub(root.position); root.add(assembly); };
  mount({ id: 'door', name: 'Door', side: true, horizontal: salonLayout.doorZ, height: 1.22, span: 0.73,
    vertical: 1.24, fixed: true, build(root) { fit(root, doorAssembly); return toggleDoor; } });
  addDoorSign(THREE, block, doorAssembly);
  const models = createSalonWallModels(THREE, block);
  // The back wall's start places keep clear of the two big mirrors behind the chairs (x = -2.4 and 2.4).
  decorate('style-poster', 'Style Poster', { horizontal: -5.1, height: 2.15, span: 0.42, vertical: 0.57 }, models['style-poster']);
  decorate('hairstyle-board', 'Hairstyle Board', { horizontal: -3.9, height: 2.0, span: 0.62, vertical: 0.42 }, models['hairstyle-board']);
  decorate('wall-clock', 'Wall Clock', { horizontal: 0, height: 2.4, span: 0.34, vertical: 0.34 }, models['wall-clock']);
  decorate('scissors-sign', 'Scissors Sign', { horizontal: 3.9, height: 2.0, span: 0.5, vertical: 0.42 }, models['scissors-sign']);
  decorate('heart-frame', 'Heart Frame', { horizontal: 5.2, height: 2.1, span: 0.47, vertical: 0.47 }, models['heart-frame']);
  decorate('price-list', 'Price List', { side: true, horizontal: -0.6, height: 2.0, span: 0.52, vertical: 0.4 }, models['price-list']);
  decorate('flower-art', 'Flower Art', { wall: 'right', horizontal: -1.3, height: 2.0, span: 0.47, vertical: 0.52 }, models['flower-art']);
  decorate('bow-sign', 'Bow Sign', { wall: 'right', horizontal: 1.3, height: 2.0, span: 0.47, vertical: 0.42 }, models['bow-sign']);
  return complete();
}
