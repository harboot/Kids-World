import { createWallMount } from '../../core/room/wall-mount.js';
import { wallPlanes } from './shop-room.js';
import { burgerLayout, burgerWallArea } from './burger-shop-layout.js';

// Wall models for the Burger Shop. Each returns a toggle that is run on tap.
function createBurgerWallModels(THREE, block) {
  return {
    'menu-board': face => {
      block(face, 'Menu frame', 0x6e4a33, [0, 0, 0.04], [1.7, 1.0, 0.09]);
      block(face, 'Menu board', 0x34423b, [0, 0, 0.095], [1.58, 0.88, 0.03]);
      const tiles = [[-0.5, 0xe0a14d], [0, 0xf1c453], [0.5, 0xd9533f]];
      for (const [x, color] of tiles) {
        block(face, 'Menu picture', 0xf6e6c8, [x, 0.08, 0.125], [0.42, 0.42, 0.02]);
        block(face, 'Menu food bun', color, [x, 0.12, 0.14], [0.3, 0.14, 0.02]);
        block(face, 'Menu food patty', 0x6b3f2a, [x, 0.02, 0.14], [0.32, 0.07, 0.02]);
      }
      const star = block(face, 'Menu highlight', 0xf1c453, [0.5, -0.33, 0.13], [0.34, 0.08, 0.02]);
      return on => { star.scale.x = on ? 0.5 : 0.34; };
    },
    'burger-lamp': face => {
      block(face, 'Lamp bracket', 0x3d3a3f, [0, 0.3, 0.05], [0.07, 0.3, 0.06]);
      const lamp = new THREE.Group();
      lamp.position.set(0, -0.02, 0.22);
      face.add(lamp);
      const parts = [
        ['Lamp top bun', 0xe0a14d, 0.2, 0.18], ['Lamp lettuce', 0x76a85a, 0.1, 0.07],
        ['Lamp patty', 0x6b3f2a, 0.04, 0.12], ['Lamp bottom bun', 0xd9a15a, -0.12, 0.1],
      ];
      const glow = [];
      for (const [name, color, y, h] of parts) {
        const mesh = block(lamp, name, color, [0, y - 0.06, 0], [0.5, h, 0.3]);
        mesh.material = mesh.material.clone();
        mesh.material.emissive.setHex(0xffa23a);
        mesh.material.emissiveIntensity = 0;
        glow.push(mesh.material);
      }
      return on => { for (const material of glow) material.emissiveIntensity = on ? 0.7 : 0; };
    },
    'poster': face => {
      block(face, 'Poster frame', 0x6e4a33, [0, 0, 0.03], [0.62, 0.9, 0.06]);
      block(face, 'Poster paper', 0xf7ead5, [0, 0, 0.068], [0.54, 0.82, 0.02]);
      block(face, 'Poster sun', 0xf1c453, [0, 0.22, 0.09], [0.3, 0.3, 0.014]).rotation.z = Math.PI / 4;
      block(face, 'Poster bun', 0xe0a14d, [0, -0.04, 0.1], [0.36, 0.16, 0.02]);
      block(face, 'Poster patty', 0x6b3f2a, [0, -0.15, 0.1], [0.38, 0.08, 0.02]);
      const banner = block(face, 'Poster banner', 0xd9533f, [0, -0.3, 0.1], [0.46, 0.1, 0.02]);
      banner.material = banner.material.clone();
      return on => banner.material.color.setHex(on ? 0x76a85a : 0xd9533f);
    },
    'neon-open': face => {
      block(face, 'Neon plate', 0x2b2528, [0, 0, 0.03], [1.0, 0.5, 0.05]);
      const lit = [];
      const bar = (name, color, position, size) => {
        const mesh = block(face, name, color, position, size);
        mesh.material = mesh.material.clone();
        mesh.material.emissive.setHex(color);
        mesh.material.emissiveIntensity = 0;
        lit.push(mesh.material);
      };
      bar('Neon top', 0xff6a55, [0, 0.2, 0.07], [0.9, 0.03, 0.02]);
      bar('Neon bottom', 0xff6a55, [0, -0.2, 0.07], [0.9, 0.03, 0.02]);
      for (const [i, x] of [-0.3, -0.1, 0.1, 0.3].entries()) {
        bar('Neon letter ' + i, 0xfff0b0, [x, 0, 0.07], [0.12, 0.22, 0.02]);
        block(face, 'Neon letter gap', 0x2b2528, [x, 0.02, 0.085], [0.05, 0.1, 0.02]);
      }
      return on => { for (const material of lit) material.emissiveIntensity = on ? 0.9 : 0; };
    },
    'photo-frames': face => {
      const pictures = [];
      for (const [x, y, w, h, frame, tint] of [[-0.34, 0.06, 0.34, 0.44, 0x6e4a33, 0xe0a14d], [0.04, -0.06, 0.4, 0.3, 0xd1503f, 0x7fb6c4], [0.4, 0.08, 0.3, 0.4, 0x3d3a3f, 0xd9533f]]) {
        block(face, 'Small frame', frame, [x, y, 0.035], [w, h, 0.06]);
        block(face, 'Small frame mat', 0xf7f3ea, [x, y, 0.07], [w - 0.07, h - 0.07, 0.02]);
        pictures.push(block(face, 'Small frame picture', tint, [x, y, 0.085], [w - 0.15, h - 0.15, 0.02]));
      }
      for (const picture of pictures) picture.material = picture.material.clone();
      const colors = pictures.map(picture => picture.material.color.getHex());
      return on => pictures.forEach((picture, i) => picture.material.color.setHex(colors[(i + (on ? 1 : 0)) % colors.length]));
    },
    'fries-sign': face => {
      block(face, 'Fries sign board', 0xf2c14e, [0, 0, 0.03], [0.76, 0.86, 0.05]);
      block(face, 'Fries sign rim', 0xd1503f, [0, 0, 0.06], [0.64, 0.74, 0.02]);
      block(face, 'Fries box', 0xd1503f, [0, -0.14, 0.09], [0.36, 0.3, 0.02]);
      const fries = [];
      for (const [i, x] of [-0.12, -0.04, 0.04, 0.12].entries()) fries.push(block(face, 'Sign fry', 0xf6d65a, [x, 0.12 + (i % 2) * 0.03, 0.09], [0.06, 0.34, 0.02]));
      return on => fries.forEach((fry, i) => { fry.rotation.z = on ? (i - 1.5) * 0.18 : 0; });
    },
    'specials-board': face => {
      block(face, 'Specials frame', 0xb88455, [0, 0, 0.03], [1.0, 0.76, 0.06]);
      block(face, 'Specials chalkboard', 0x2f3a34, [0, 0, 0.07], [0.9, 0.66, 0.02]);
      block(face, 'Specials title', 0xe8b84a, [0, 0.22, 0.09], [0.6, 0.09, 0.02]);
      for (const y of [0.06, -0.08, -0.22]) {
        block(face, 'Specials line', 0xf3f0ea, [-0.12, y, 0.09], [0.5, 0.04, 0.02]);
        block(face, 'Specials price', 0xf3f0ea, [0.3, y, 0.09], [0.14, 0.04, 0.02]);
      }
      const star = block(face, 'Specials star', 0xd1503f, [0.34, 0.22, 0.095], [0.1, 0.1, 0.02]);
      star.rotation.z = Math.PI / 4;
      return on => { star.rotation.z = on ? 0 : Math.PI / 4; };
    },
    'soda-sign': face => {
      block(face, 'Soda sign board', 0xf7f3ea, [0, 0, 0.03], [0.62, 0.9, 0.05]);
      block(face, 'Soda sign rim', 0x4fa3a5, [0, 0, 0.06], [0.54, 0.82, 0.02]);
      block(face, 'Soda cup', 0xf7f3ea, [0, -0.04, 0.09], [0.26, 0.4, 0.02]);
      block(face, 'Soda cup stripe', 0xd1503f, [0, -0.02, 0.1], [0.26, 0.1, 0.02]);
      block(face, 'Soda lid', 0xd1503f, [0, 0.19, 0.1], [0.3, 0.05, 0.02]);
      const straw = block(face, 'Soda straw', 0xd1503f, [0.05, 0.31, 0.1], [0.035, 0.22, 0.02]);
      return on => { straw.rotation.z = on ? -0.4 : 0; };
    },
    'bunting': face => {
      block(face, 'Bunting string', 0x3d3a3f, [0, 0.1, 0.03], [1.8, 0.025, 0.02]);
      const flags = [];
      for (let i = 0; i < 7; i++) {
        const flag = block(face, 'Bunting flag', [0xd1503f, 0xf7f3ea, 0xe8b84a][i % 3], [-0.75 + i * 0.25, -0.02, 0.04], [0.17, 0.17, 0.015]);
        flag.rotation.z = Math.PI / 4;
        flag.material = flag.material.clone();
        flags.push(flag);
      }
      const colors = flags.map(flag => flag.material.color.getHex());
      return on => flags.forEach((flag, i) => flag.material.color.setHex(colors[(i + (on ? 1 : 0)) % colors.length]));
    },
    'wall-clock': face => {
      block(face, 'Clock frame', 0xd1503f, [0, 0, 0.04], [0.62, 0.62, 0.07]);
      block(face, 'Clock face', 0xf7f3ea, [0, 0, 0.085], [0.5, 0.5, 0.03]);
      const hands = new THREE.Group();
      hands.position.set(0, 0, 0.11);
      face.add(hands);
      block(hands, 'Clock minute hand', 0x3d3a3f, [0, 0.1, 0], [0.035, 0.22, 0.015]);
      block(hands, 'Clock hour hand', 0x3d3a3f, [0.07, 0, 0.004], [0.16, 0.035, 0.015]);
      block(face, 'Clock hub', 0xe8b84a, [0, 0, 0.125], [0.07, 0.07, 0.015]);
      return on => { hands.rotation.z = on ? -1.1 : 0; };
    },
    'combo-poster': face => {
      block(face, 'Combo frame', 0x6e4a33, [0, 0, 0.03], [0.74, 1.0, 0.06]);
      block(face, 'Combo paper', 0xf2c14e, [0, 0, 0.068], [0.66, 0.92, 0.02]);
      block(face, 'Combo fries box', 0xd1503f, [-0.14, -0.1, 0.1], [0.24, 0.26, 0.02]);
      for (const x of [-0.2, -0.14, -0.08]) block(face, 'Combo fry', 0xf6d65a, [x, 0.08, 0.1], [0.045, 0.2, 0.02]);
      block(face, 'Combo cup', 0xf7f3ea, [0.16, -0.1, 0.1], [0.2, 0.3, 0.02]);
      block(face, 'Combo cup stripe', 0xd1503f, [0.16, -0.08, 0.112], [0.2, 0.08, 0.02]);
      const title = block(face, 'Combo title', 0xd1503f, [0, 0.33, 0.1], [0.5, 0.12, 0.02]);
      title.material = title.material.clone();
      return on => title.material.color.setHex(on ? 0x76a85a : 0xd1503f);
    },
  };
}

export function createBurgerShopWalls(THREE, { scene, sceneId, doorAssembly, toggleDoor, thickGuide }) {
  const { mount, decorate, block, complete } = createWallMount(THREE, { scene, sceneId, thickGuide, shared: burgerWallArea, ...wallPlanes(burgerLayout) });
  const fit = (root, assembly) => { assembly.position.sub(root.position); root.add(assembly); };
  mount({ id: 'door', name: 'Door', side: true, horizontal: burgerLayout.doorZ, height: 1.22, span: 0.73,
    vertical: 1.24, fixed: true, build(root) { fit(root, doorAssembly); return toggleDoor; } });
  const models = createBurgerWallModels(THREE, block);
  decorate('menu-board', 'Picture Menu Board', { horizontal: 2.3, height: 2.1, span: 0.85, vertical: 0.5 }, models['menu-board']);
  decorate('burger-lamp', 'Burger Lamp', { horizontal: 4.5, height: 2.4, span: 0.4, vertical: 0.4 }, models['burger-lamp']);
  decorate('poster', 'Shop Poster', { side: true, horizontal: -2.2, height: 1.9, span: 0.32, vertical: 0.46 }, models['poster']);
  decorate('wall-clock', 'Wall Clock', { horizontal: -0.9, height: 2.3, span: 0.34, vertical: 0.34 }, models['wall-clock']);
  decorate('combo-poster', 'Combo Poster', { horizontal: -3.3, height: 2.1, span: 0.38, vertical: 0.52 }, models['combo-poster']);
  decorate('neon-open', 'Open Neon Sign', { horizontal: -5.5, height: 2.1, span: 0.5, vertical: 0.25 }, models['neon-open']);
  decorate('photo-frames', 'Small Photo Frames', { horizontal: 0.6, height: 1.95, span: 0.55, vertical: 0.3 }, models['photo-frames']);
  decorate('fries-sign', 'Fries Sign', { horizontal: 5.7, height: 2.1, span: 0.38, vertical: 0.43 }, models['fries-sign']);
  decorate('specials-board', 'Specials Board', { side: true, horizontal: -0.5, height: 2.0, span: 0.5, vertical: 0.38 }, models['specials-board']);
  decorate('soda-sign', 'Soda Sign', { wall: 'right', horizontal: -1.5, height: 1.9, span: 0.31, vertical: 0.45 }, models['soda-sign']);
  decorate('bunting', 'Bunting', { wall: 'right', horizontal: 1.4, height: 2.55, span: 0.9, vertical: 0.2 }, models['bunting']);
  return complete();
}
