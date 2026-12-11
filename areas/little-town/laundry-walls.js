import { createWallMount } from '../../core/room/wall-mount.js';
import { wallPlanes } from './shop-room.js';
import { laundry, laundryLayout, laundryWallArea } from './laundry-layout.js';

const { blue, blueDark, blueLight, white, cream, yellow, orange, pink, green, red, purple, steel, charcoal } = laundry;

// Five movable wall decorations in all (the player's whole decoration set), each a toggle run on tap.
function createLaundryWallModels(THREE, block) {
  const clone = mesh => { mesh.material = mesh.material.clone(); return mesh; };
  return {
    'wall-clock': face => {
      block(face, 'Clock rim', blue, [0, 0, 0.03], [0.8, 0.8, 0.06]);
      block(face, 'Clock face', white, [0, 0, 0.068], [0.68, 0.68, 0.02]);
      for (const [x, y] of [[0, 0.27], [0, -0.27], [0.27, 0], [-0.27, 0]]) block(face, 'Clock tick', charcoal, [x, y, 0.09], [0.05, 0.05, 0.015]);
      const hand = clone(block(face, 'Clock minute hand', charcoal, [0, 0.12, 0.1], [0.05, 0.28, 0.015]));
      block(face, 'Clock hour hand', charcoal, [0.08, 0.0, 0.1], [0.2, 0.05, 0.015]);
      block(face, 'Clock hub', yellow, [0, 0, 0.115], [0.07, 0.07, 0.015]);
      return on => hand.material.color.setHex(on ? red : charcoal);
    },
    'shirt-poster': face => {
      block(face, 'Poster frame', blueDark, [0, 0, 0.03], [0.8, 1.0, 0.06]);
      block(face, 'Poster paper', cream, [0, 0, 0.068], [0.7, 0.9, 0.02]);
      const shirt = clone(block(face, 'Poster shirt body', yellow, [0, -0.04, 0.09], [0.34, 0.4, 0.02]));
      for (const x of [-0.22, 0.22]) block(face, 'Poster shirt sleeve', yellow, [x, 0.08, 0.09], [0.14, 0.16, 0.02]).rotation.z = x < 0 ? 0.5 : -0.5;
      block(face, 'Poster shirt neck', cream, [0, 0.17, 0.1], [0.12, 0.06, 0.02]);
      block(face, 'Poster heart', red, [0, -0.04, 0.105], [0.12, 0.12, 0.01]).rotation.z = Math.PI / 4;
      block(face, 'Poster line', blue, [0, -0.36, 0.09], [0.46, 0.05, 0.02]);
      return on => shirt.material.color.setHex(on ? 0xf29a4a : yellow);
    },
    'bubble-frame': face => {
      block(face, 'Bubble frame', blue, [0, 0, 0.035], [0.9, 0.9, 0.07]);
      block(face, 'Bubble backdrop', blueLight, [0, 0, 0.075], [0.78, 0.78, 0.02]);
      const bubbles = [];
      for (const [x, y, s] of [[-0.2, -0.15, 0.3], [0.18, 0.05, 0.36], [-0.08, 0.22, 0.2], [0.24, -0.25, 0.16]]) {
        bubbles.push(clone(block(face, 'Soap bubble', white, [x, y, 0.1], [s, s, 0.02])));
        block(face, 'Soap bubble shine', blueLight, [x - s * 0.18, y + s * 0.18, 0.115], [s * 0.2, s * 0.2, 0.01]);
      }
      return on => bubbles.forEach(bubble => bubble.material.color.setHex(on ? 0xfff2a8 : white));
    },
    'hanger-frame': face => {
      block(face, 'Hanger board', green, [0, 0, 0.03], [0.9, 0.8, 0.05]);
      block(face, 'Hanger rim', cream, [0, 0, 0.06], [0.82, 0.72, 0.02]);
      const hanger = new THREE.Group();
      hanger.position.set(0, 0.0, 0.09);
      face.add(hanger);
      block(hanger, 'Hanger hook', steel, [0, 0.26, 0], [0.04, 0.12, 0.02]);
      block(hanger, 'Hanger arm', pink, [-0.18, 0.1, 0], [0.4, 0.05, 0.02]).rotation.z = 0.4;
      block(hanger, 'Hanger arm', pink, [0.18, 0.1, 0], [0.4, 0.05, 0.02]).rotation.z = -0.4;
      block(hanger, 'Hanger bar', pink, [0, -0.04, 0], [0.62, 0.05, 0.02]);
      block(hanger, 'Hanger dress', yellow, [0, -0.2, 0.01], [0.3, 0.3, 0.02]);
      return on => { hanger.rotation.z = on ? 0.18 : 0; };
    },
    'sock-bunting': face => {
      block(face, 'Bunting string', charcoal, [0, 0.25, 0.03], [1.0, 0.025, 0.02]);
      const socks = [];
      [[-0.36, pink], [-0.12, yellow], [0.12, blueLight], [0.36, green]].forEach(([x, color], i) => {
        const sock = new THREE.Group();
        sock.position.set(x, 0.25, 0.05);
        face.add(sock);
        block(sock, 'Sock leg', color, [0, -0.15, 0], [0.12, 0.3, 0.03]);
        block(sock, 'Sock foot', color, [0.06, -0.3, 0], [0.22, 0.12, 0.03]);
        block(sock, 'Sock cuff', i % 2 ? red : white, [0, -0.02, 0.01], [0.14, 0.06, 0.03]);
        socks.push(sock);
      });
      return on => socks.forEach((sock, i) => { sock.rotation.z = on ? (i % 2 ? -0.2 : 0.2) : 0; });
    },
  };
}

// The sign on the glass door: a shirt emblem and a row of block letters (Laundry).
function addDoorSign(THREE, block, doorAssembly) {
  const door = doorAssembly.getObjectByName('Living room door');
  if (!door) return;
  const sign = new THREE.Group();
  sign.name = 'Laundry door sign';
  sign.position.set(0.06, 1.96, 0.59);
  sign.rotation.y = Math.PI / 2;
  door.add(sign);
  block(sign, 'Door sign board', blue, [0, 0, 0], [0.96, 0.36, 0.04]);
  block(sign, 'Door sign rim', white, [0, 0, 0.02], [0.9, 0.3, 0.02]);
  block(sign, 'Door sign shirt', yellow, [-0.36, 0.0, 0.04], [0.14, 0.14, 0.02]);
  for (const x of [-0.45, -0.27]) block(sign, 'Door sign sleeve', yellow, [x, 0.04, 0.04], [0.08, 0.08, 0.02]).rotation.z = x < -0.4 ? 0.5 : -0.5;
  for (let i = 0; i < 7; i++) block(sign, `Door sign letter ${i}`, blueDark, [-0.2 + i * 0.1, 0, 0.04], [0.065, 0.12, 0.02]);
}

export function createLaundryWalls(THREE, { scene, sceneId, doorAssembly, toggleDoor, thickGuide }) {
  const { mount, decorate, block, complete } = createWallMount(THREE, { scene, sceneId, thickGuide, shared: laundryWallArea, ...wallPlanes(laundryLayout) });
  const fit = (root, assembly) => { assembly.position.sub(root.position); root.add(assembly); };
  mount({ id: 'door', name: 'Door', side: true, horizontal: laundryLayout.doorZ, height: 1.22, span: 0.73,
    vertical: 1.24, fixed: true, build(root) { fit(root, doorAssembly); return toggleDoor; } });
  addDoorSign(THREE, block, doorAssembly);
  const models = createLaundryWallModels(THREE, block);
  // The back wall's start places keep clear of the machines' tops and the tall soap machine.
  decorate('wall-clock', 'Wall Clock', { horizontal: 0, height: 2.15, span: 0.4, vertical: 0.4 }, models['wall-clock']);
  decorate('shirt-poster', 'Shirt Poster', { horizontal: -3.6, height: 2.3, span: 0.4, vertical: 0.5 }, models['shirt-poster']);
  decorate('bubble-frame', 'Bubble Frame', { horizontal: 3.6, height: 2.3, span: 0.45, vertical: 0.45 }, models['bubble-frame']);
  decorate('hanger-frame', 'Hanger Frame', { wall: 'right', horizontal: -1.3, height: 2.0, span: 0.45, vertical: 0.4 }, models['hanger-frame']);
  decorate('sock-bunting', 'Sock Bunting', { wall: 'right', horizontal: 1.3, height: 2.0, span: 0.5, vertical: 0.4 }, models['sock-bunting']);
  return complete();
}
