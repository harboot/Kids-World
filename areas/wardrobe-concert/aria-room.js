import { createProceduralPose } from '../../core/humanoid/pose.js';

const cream = 0xffeee1;
const gold = 0xf5c77e;
const plum = 0x805daf;
const lining = 0xb28ecc;
const back = -.98;
const displayDepth = -.49;

const garmentPlaces = {
  'aria-t_shirt': [-2.01, 1.99],
  'aria-jacket': [-1.67, 1.99],
  'aria-long_sleeve_shirt': [-1.33, 1.99],
  'aria-sleeveless_vest': [-.99, 1.99],
  'aria-ivory-jacket': [-2.01, 1.40],
  'aria-dress': [-1.67, 1.40],
  'aria-skirt': [-1.33, 1.40],
  'aria-trousers': [-.99, 1.40],
  'aria-shorts': [-1.93, .79],
  'aria-mint-skirt': [-1.50, .79],
  'aria-cream-trousers': [-1.07, .79],
};
const shelfPlaces = {
  bow: [1.40, 1.50],
  wand: [1.17, .96],
  bag: [1.63, .96],
  shoes: [1.16, .45],
  boots: [1.64, .45],
};

export function buildAriaRoom({ THREE, scene }, panel) {
  // The alcove sits behind the standing space and its warm border frames Aria.
  panel(cream, [1.55, 1.97, .08], [0, 1.16, -1.57]);
  panel(0xdac1ed, [1.41, 1.83, .045], [0, 1.16, -1.51]);
  panel(0xeddbf6, [1.27, 1.67, .035], [0, 1.16, -1.47]);
  panel(gold, [1.43, .043, .035], [0, 2.11, -1.47]);
  for (const x of [-.64, .64]) {
    panel(0xf8d89d, [.026, 1.63, .025], [x, 1.16, -1.43]);
  }

  const oak = [0xe4c9ac, 0xe9d1b5, 0xe0c1a3, 0xecd5bc];
  const planks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ roughness: .83 }), 56);
  const grain = new THREE.InstancedMesh(new THREE.BoxGeometry(.44, .0004, .007),
    new THREE.MeshStandardMaterial({ color: 0xdcc0a5, roughness: .88 }), 56);
  const tile = new THREE.Matrix4();
  const color = new THREE.Color();
  let plank = 0;
  for (let row = 0; row < 8; row++) {
    for (let column = -3; column <= 3; column++) {
      const x = column * 1.16 + (row % 2) * .58;
      const z = -1.42 + row * .34;
      const tone = (row * 3 + column + 4) % oak.length;
      planks.setMatrixAt(plank, tile.makeScale(1.152, .009, .332).setPosition(x, -.0042, z));
      planks.setColorAt(plank, color.set(oak[tone]));
      grain.setMatrixAt(plank, tile.makeTranslation(x + .19, .00065, z + .058));
      plank++;
    }
  }
  scene.add(planks, grain);

  panel(0xc9a8de, [1.46, .019, 1.04], [0, -.0085, .04]);
  panel(0xf4dfad, [1.34, .018, .92], [0, -.007, .04]);
  panel(0xb291d1, [1.23, .017, .82], [0, -.0055, .04]);

  for (const [x, width] of [[-1.50, 1.40], [1.40, 1.10]]) {
    panel(lining, [width, 1.86, .07], [x, 1.23, back]);
    for (const side of [-1, 1]) {
      panel(cream, [.066, 1.93, .54], [x + side * width / 2, 1.22, -.72]);
      panel(gold, [.022, 1.80, .022], [x + side * width / 2, 1.22, -.438]);
    }
    panel(cream, [width + .09, .09, .60], [x, 2.15, -.70]);
    panel(plum, [width + .07, .053, .57], [x, 2.08, -.70]);
    panel(plum, [width + .07, .09, .57], [x, .27, -.70]);
    panel(cream, [width - .075, .128, .055], [x, .128, -.49]);
    panel(0xd4b9e7, [width - .15, .086, .025], [x, .128, -.459]);
    panel(gold, [.16, .024, .032], [x, .133, -.435]);
    for (const side of [-1, 1]) {
      panel(plum, [.14, .07, .39], [x + side * (width / 2 - .095), .035, -.70]);
      panel(gold, [.045, .042, .029], [x + side * (width / 2 - .075), 2.071, -.400]);
    }
  }
  for (const y of [1.99, 1.40, .79]) panel(gold, [1.39, .029, .029], [-1.50, y, displayDepth]);
  for (const top of [.45, .96, 1.50]) {
    panel(cream, [1.04, .065, .50], [1.40, top - .0325, -.70]);
    panel(gold, [1.04, .017, .020], [1.40, top - .02, -.444]);
  }

  const hangerMaterial = new THREE.MeshStandardMaterial({ color: 0xe2a651, flatShading: true });
  const hangerBar = new THREE.CylinderGeometry(.009, .009, 1, 6);
  const hookGeometry = new THREE.TorusGeometry(.026, .008, 6, 12, Math.PI * 1.52);
  function bar(holder, x1, y1, x2, y2) {
    const piece = new THREE.Mesh(hangerBar, hangerMaterial);
    piece.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0);
    piece.scale.y = Math.hypot(x2 - x1, y2 - y1);
    piece.rotation.z = Math.atan2(x1 - x2, y2 - y1);
    holder.add(piece);
  }

  function arrange(item, object) {
    const rail = garmentPlaces[item.id];
    const [x, anchor] = rail ?? shelfPlaces[item.style];
    object.scale.setScalar(rail ? .84 : 1.06);
    const bounds = new THREE.Box3().setFromObject(object);
    if (!rail) {
      object.position.set(x, anchor - bounds.min.y + .004, displayDepth);
      return;
    }
    const shoulder = anchor - .113;
    object.position.set(x, shoulder - bounds.max.y + .008, displayDepth);
    const hanger = new THREE.Group();
    hanger.name = `Hanger for ${item.name}`;
    hanger.position.set(x, anchor, displayDepth);
    const hook = new THREE.Mesh(hookGeometry, hangerMaterial);
    hook.rotation.z = Math.PI * .20;
    hanger.add(hook);
    bar(hanger, 0, -.025, 0, -.062);
    bar(hanger, 0, -.062, -.119, -.13);
    bar(hanger, 0, -.062, .119, -.13);
    bar(hanger, -.119, -.13, .119, -.13);
    scene.add(hanger);
  }

  return { arrange, reactionDuration: 1.05, makeReaction: makeAriaPose };
}

function makeAriaPose(character) {
  const pose = createProceduralPose(character);
  return progress => {
    // Ease into a presentation pose, hold briefly, then relax with feet planted.
    const phase = Math.min(1, progress / .30, (1 - progress) / .34);
    const blend = phase * phase * (3 - 2 * phase);
    pose.rotate('chest', .045 * blend, -.24 * blend, -.07 * blend);
    pose.rotate('head', -.035 * blend, .22 * blend, .13 * blend);
    pose.rotate('leftShoulder', -.27 * blend, 0, .44 * blend);
    pose.rotate('leftElbow', -.85 * blend);
    pose.rotate('rightShoulder', -.15 * blend, 0, -.11 * blend);
  };
}
