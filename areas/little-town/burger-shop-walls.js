import { createWallMount } from '../../core/room/wall-mount.js';
import { shopLayout, wallPlanes } from './shop-room.js';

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
  };
}

export function createBurgerShopWalls(THREE, { scene, sceneId, windowAssembly, doorAssembly, toggleCurtains, toggleDoor }) {
  const { mount, decorate, block, complete } = createWallMount(THREE, { scene, sceneId, ...wallPlanes(shopLayout) });
  const fit = (root, assembly) => { assembly.position.sub(root.position); root.add(assembly); };
  mount({ id: 'door', name: 'Door', side: true, horizontal: shopLayout.doorZ, height: 1.22, span: 0.73,
    vertical: 1.24, fixed: true, build(root) { fit(root, doorAssembly); return toggleDoor; } });
  mount({ id: 'curtains', name: 'Window and curtains', horizontal: shopLayout.windowX, height: 1.92,
    span: 1.48, vertical: 0.89, fixed: true, build(root) { fit(root, windowAssembly); return toggleCurtains; } });
  const models = createBurgerWallModels(THREE, block);
  decorate('menu-board', 'Picture Menu Board', { horizontal: 1.45, height: 2.1, span: 0.85, vertical: 0.5 }, models['menu-board']);
  decorate('burger-lamp', 'Burger Lamp', { horizontal: 3.45, height: 2.4, span: 0.4, vertical: 0.4 }, models['burger-lamp']);
  decorate('poster', 'Shop Poster', { side: true, horizontal: -1.9, height: 1.9, span: 0.32, vertical: 0.46 }, models['poster']);
  return complete();
}
