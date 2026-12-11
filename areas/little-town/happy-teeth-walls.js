import { createWallMount } from '../../core/room/wall-mount.js';
import { wallPlanes } from './shop-room.js';
import { teeth, teethLayout, teethWallArea } from './happy-teeth-layout.js';

const { teal, tealDark, tealLight, white, cream, yellow, pink, mint, charcoal, wood, glass } = teeth;

// Five movable wall decorations in all (the player's whole decoration set), each a toggle run on tap.
function createTeethWallModels(THREE, block) {
  const clone = mesh => { mesh.material = mesh.material.clone(); return mesh; };
  return {
    'tooth-chart': face => {
      block(face, 'Chart frame', wood, [0, 0, 0.03], [0.8, 1.1, 0.06]);
      block(face, 'Chart paper', white, [0, 0, 0.068], [0.7, 1.0, 0.02]);
      block(face, 'Chart tooth', 0xf3f0e6, [0, 0.12, 0.09], [0.4, 0.46, 0.02]);
      for (const x of [-0.1, 0.1]) block(face, 'Chart tooth root', cream, [x, -0.2, 0.09], [0.12, 0.26, 0.02]);
      block(face, 'Chart title', teal, [0, 0.43, 0.09], [0.5, 0.07, 0.02]);
      const mark = clone(block(face, 'Chart label', pink, [0.22, 0.12, 0.1], [0.14, 0.04, 0.02]));
      block(face, 'Chart line', tealDark, [0.12, 0.12, 0.1], [0.12, 0.012, 0.02]);
      return on => mark.material.color.setHex(on ? 0x76a85a : pink);
    },
    'brushing-poster': face => {
      block(face, 'Brushing frame', teal, [0, 0, 0.03], [1.0, 1.1, 0.06]);
      block(face, 'Brushing paper', white, [0, 0, 0.068], [0.9, 1.0, 0.02]);
      const panels = [];
      for (const [x, y, color] of [[-0.21, 0.23, tealLight], [0.21, 0.23, yellow], [-0.21, -0.23, mint], [0.21, -0.23, 0xf9d3dc]]) {
        panels.push(clone(block(face, 'Brushing panel', color, [x, y, 0.085], [0.38, 0.4, 0.02])));
        block(face, 'Brushing tooth', white, [x, y - 0.02, 0.1], [0.14, 0.17, 0.02]);
        block(face, 'Brushing brush', teal, [x + 0.07, y + 0.07, 0.11], [0.2, 0.04, 0.02]).rotation.z = 0.7;
      }
      const colors = panels.map(panel => panel.material.color.getHex());
      return on => panels.forEach((panel, i) => panel.material.color.setHex(colors[(i + (on ? 1 : 0)) % colors.length]));
    },
    'wall-clock': face => {
      block(face, 'Clock frame', teal, [0, 0, 0.04], [0.62, 0.62, 0.07]);
      block(face, 'Clock face', white, [0, 0, 0.085], [0.5, 0.5, 0.03]);
      const hands = new THREE.Group();
      hands.position.set(0, 0, 0.11);
      face.add(hands);
      block(hands, 'Clock minute hand', charcoal, [0, 0.1, 0], [0.035, 0.22, 0.015]);
      block(hands, 'Clock hour hand', charcoal, [0.07, 0, 0.004], [0.16, 0.035, 0.015]);
      block(face, 'Clock hub', yellow, [0, 0, 0.125], [0.07, 0.07, 0.015]);
      return on => { hands.rotation.z = on ? -1.1 : 0; };
    },
    'smile-sign': face => {
      block(face, 'Smile sign board', tealLight, [0, 0, 0.03], [0.9, 0.8, 0.05]);
      block(face, 'Smile sign tooth', white, [0, 0.04, 0.07], [0.5, 0.5, 0.03]);
      for (const x of [-0.12, 0.12]) block(face, 'Smile sign eye', charcoal, [x, 0.12, 0.095], [0.06, 0.1, 0.02]);
      const smile = clone(block(face, 'Smile sign smile', pink, [0, -0.04, 0.095], [0.26, 0.05, 0.02]));
      for (const x of [-0.15, 0.15]) block(face, 'Smile sign cheek', pink, [x, 0.0, 0.095], [0.07, 0.07, 0.02]);
      return on => { smile.scale.x = on ? 0.38 : 0.26; };
    },
    'reward-chart': face => {
      block(face, 'Reward frame', 0xf4c95d, [0, 0, 0.03], [0.9, 1.0, 0.06]);
      block(face, 'Reward paper', white, [0, 0, 0.068], [0.8, 0.9, 0.02]);
      block(face, 'Reward title', pink, [0, 0.36, 0.09], [0.5, 0.1, 0.02]);
      const stars = [];
      for (const [x, y] of [[-0.22, 0.12], [0.22, 0.12], [-0.22, -0.2], [0.22, -0.2]]) {
        const star = clone(block(face, 'Reward star', 0xd9d9d9, [x, y, 0.09], [0.2, 0.2, 0.02]));
        star.rotation.z = Math.PI / 4;
        stars.push(star);
      }
      return on => stars.forEach((star, i) => star.material.color.setHex(on && i < 3 ? yellow : 0xd9d9d9));
    },
  };
}

// The sign on the glass door: a tooth emblem and two rows of block letters (Happy / Teeth).
function addDoorSign(THREE, block, doorAssembly) {
  const door = doorAssembly.getObjectByName('Living room door');
  if (!door) return;
  const sign = new THREE.Group();
  sign.name = 'Happy Teeth door sign';
  sign.position.set(0.06, 1.96, 0.59);
  sign.rotation.y = Math.PI / 2;
  door.add(sign);
  block(sign, 'Door sign board', teal, [0, 0, 0], [0.9, 0.36, 0.04]);
  block(sign, 'Door sign rim', white, [0, 0, 0.02], [0.84, 0.3, 0.02]);
  block(sign, 'Door sign tooth', tealLight, [-0.33, 0.03, 0.04], [0.22, 0.17, 0.02]);
  for (const x of [-0.375, -0.285]) block(sign, 'Door sign tooth root', tealLight, [x, -0.09, 0.04], [0.08, 0.1, 0.02]);
  for (const [row, count, y] of [[0, 5, 0.07], [1, 5, -0.07]]) {
    for (let i = 0; i < count; i++) block(sign, `Door sign letter ${row}-${i}`, row ? pink : tealDark, [-0.1 + i * 0.13, y, 0.04], [0.08, 0.1, 0.02]);
  }
}

export function createTeethWalls(THREE, { scene, sceneId, doorAssembly, toggleDoor, thickGuide }) {
  const { mount, decorate, block, complete } = createWallMount(THREE, { scene, sceneId, thickGuide, shared: teethWallArea, ...wallPlanes(teethLayout) });
  const fit = (root, assembly) => { assembly.position.sub(root.position); root.add(assembly); };
  mount({ id: 'door', name: 'Door', side: true, horizontal: teethLayout.doorZ, height: 1.22, span: 0.73,
    vertical: 1.24, fixed: true, build(root) { fit(root, doorAssembly); return toggleDoor; } });
  addDoorSign(THREE, block, doorAssembly);
  const models = createTeethWallModels(THREE, block);
  decorate('tooth-chart', 'Tooth Chart', { horizontal: -5.0, height: 2.15, span: 0.42, vertical: 0.57 }, models['tooth-chart']);
  decorate('brushing-poster', 'Tooth Brushing Poster', { horizontal: -2.3, height: 2.1, span: 0.52, vertical: 0.57 }, models['brushing-poster']);
  decorate('wall-clock', 'Wall Clock', { horizontal: 0, height: 2.4, span: 0.34, vertical: 0.34 }, models['wall-clock']);
  decorate('smile-sign', 'Smiling Tooth Sign', { horizontal: 4.5, height: 2.1, span: 0.47, vertical: 0.42 }, models['smile-sign']);
  decorate('reward-chart', 'Reward Chart', { side: true, horizontal: -0.6, height: 2.0, span: 0.47, vertical: 0.52 }, models['reward-chart']);
  return complete();
}
