import { teeth } from './happy-teeth-layout.js';

const { teal, tealDark, tealLight, white, cream, steel, charcoal, yellow, pink, mint, glass, wood } = teeth;

// Furniture models of Happy Teeth. Like the Burger Shop, models face +Z at turn 0 (the FRONT carries
// drawers and handles) and the origin is the middle of the floor footprint.
export function createTeethModels(THREE, kit) {
  const cylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 16);
  const box = (root, color, size, position) => kit.mesh(kit.box, kit.matte(color), ...position, ...size, root);
  const disc = (root, color, size, position) => kit.mesh(cylinder, kit.matte(color), ...position, ...size, root);
  const ball = (root, color, size, position) => kit.mesh(kit.round, kit.matte(color), ...position, ...size, root);

  function drawers(root, { x = 0, y, width, height, z, count, face = teal, handle = white }) {
    const slot = width / count;
    for (let i = 0; i < count; i++) {
      const cx = x - width / 2 + slot * (i + 0.5);
      box(root, face, [slot - 0.05, height, 0.04], [cx, y, z + 0.02]);
      box(root, handle, [Math.min(0.26, slot * 0.5), 0.035, 0.05], [cx, y + height * 0.28, z + 0.06]);
    }
  }

  // Exam chair: reclined back with a headrest at the back (-Z, where the doctor stands) and a footrest
  // toward the camera. Everything above the base is in `lift`, which the scene raises slowly. The exam lamp
  // is part of the chair: a post rises from the back corner of its base, bends over the headrest and ends in a
  // lamp head above the patient's chest. `glow(on)` lights the lamp.
  function examChair(root) {
    box(root, charcoal, [0.9, 0.1, 1.1], [0, 0.05, -0.02]);
    box(root, steel, [0.5, 0.1, 0.6], [0, 0.15, -0.02]);
    const lift = new THREE.Group();
    lift.name = 'Chair lift';
    root.add(lift);
    disc(lift, steel, [0.2, 0.7, 0.2], [0, 0.1, 0]);
    box(lift, tealDark, [0.6, 0.1, 0.5], [0, 0.45, 0]);
    box(lift, teal, [0.74, 0.16, 0.78], [0, 0.52, 0.1]);
    box(lift, teal, [0.74, 1.0, 0.16], [0, 1.0, -0.42]).rotation.x = -0.45;
    box(lift, white, [0.46, 0.26, 0.18], [0, 1.56, -0.78]).rotation.x = -0.45;
    box(lift, tealDark, [0.74, 0.1, 0.5], [0, 0.34, 0.66]).rotation.x = 0.3;
    box(lift, steel, [0.08, 0.3, 0.08], [0, 0.4, 0.4]);
    for (const side of [-1, 1]) {
      box(lift, steel, [0.08, 0.26, 0.08], [side * 0.46, 0.65, 0.08]);
      box(lift, white, [0.12, 0.09, 0.56], [side * 0.46, 0.8, 0.08]);
    }
    // Lamp: fixed to the base (it does not rise with the seat).
    box(root, tealDark, [0.2, 0.08, 0.2], [0.42, 0.14, -0.7]);
    disc(root, steel, [0.07, 2.1, 0.07], [0.42, 1.2, -0.7]);
    ball(root, steel, [0.07, 0.07, 0.07], [0.42, 2.27, -0.7]);
    box(root, steel, [0.5, 0.06, 0.06], [0.2, 2.3, -0.7]);
    ball(root, steel, [0.07, 0.07, 0.07], [-0.05, 2.3, -0.7]);
    box(root, steel, [0.06, 0.06, 1.0], [-0.05, 2.3, -0.2]);
    box(root, steel, [0.06, 0.24, 0.06], [-0.05, 2.19, 0.3]);
    disc(root, white, [0.56, 0.16, 0.56], [-0.05, 2.05, 0.3]);
    const bulb = disc(root, yellow, [0.4, 0.04, 0.4], [-0.05, 1.96, 0.3]);
    bulb.material = bulb.material.clone();
    bulb.material.emissive.setHex(0xffe08a);
    bulb.material.emissiveIntensity = 0;
    return { lift, glow: on => { bulb.material.emissiveIntensity = on ? 0.9 : 0; } };
  }

  // A cart with a wide tray; tooth brush and hand mirror lie on the tray (see happy-teeth-items.js).
  function toolCart(root) {
    box(root, tealDark, [1.2, 0.05, 0.74], [0, 0.3, 0]);
    for (const x of [-0.52, 0.52]) for (const z of [-0.3, 0.3]) box(root, steel, [0.05, 0.6, 0.05], [x, 0.55, z]);
    box(root, white, [1.2, 0.06, 0.78], [0, 0.88, 0]);
    box(root, tealLight, [1.08, 0.02, 0.66], [0, 0.925, 0]);
    box(root, teal, [1.2, 0.05, 0.04], [0, 0.93, 0.38]);
    box(root, teal, [1.2, 0.05, 0.04], [0, 0.93, -0.38]);
    box(root, white, [0.5, 0.2, 0.6], [0.3, 0.6, 0]);
    box(root, teal, [0.2, 0.03, 0.04], [0.3, 0.64, 0.32]);
    for (const x of [-0.52, 0.52]) for (const z of [-0.28, 0.28]) disc(root, charcoal, [0.12, 0.05, 0.12], [x, 0.06, z]).rotation.z = Math.PI / 2;
  }

  // A big smiling tooth model on a round stand.
  function toothModel(root) {
    disc(root, tealLight, [0.9, 0.08, 0.9], [0, 0.04, 0]);
    for (const x of [-0.2, 0.2]) box(root, cream, [0.26, 0.55, 0.26], [x, 0.4, 0]).rotation.z = -x * 0.5;
    const bodies = [ball(root, white, [0.5, 0.45, 0.42], [0, 1.0, 0]), box(root, white, [0.8, 0.5, 0.7], [0, 0.95, 0])];
    for (const x of [-0.17, 0.17]) disc(root, charcoal, [0.09, 0.02, 0.12], [x, 1.08, 0.36]).rotation.x = Math.PI / 2;
    for (const x of [-0.3, 0.3]) disc(root, pink, [0.12, 0.02, 0.08], [x, 0.97, 0.36]).rotation.x = Math.PI / 2;
    box(root, pink, [0.26, 0.04, 0.03], [0, 0.88, 0.36]);
    box(root, pink, [0.05, 0.05, 0.03], [-0.15, 0.91, 0.36]);
    box(root, pink, [0.05, 0.05, 0.03], [0.15, 0.91, 0.36]);
    // Tapping the tooth lights it up: the body glows warm white.
    for (const mesh of bodies) { mesh.material = mesh.material.clone(); mesh.material.emissive.setHex(0xfff3c4); mesh.material.emissiveIntensity = 0; }
    return on => { for (const mesh of bodies) mesh.material.emissiveIntensity = on ? 0.75 : 0; };
  }

  function receptionDesk(root) {
    box(root, white, [2.4, 0.9, 0.7], [0, 0.45, 0]);
    box(root, tealLight, [2.4, 0.08, 0.8], [0, 0.94, 0]);
    box(root, teal, [2.3, 0.07, 0.04], [0, 0.7, 0.355]);
    drawers(root, { y: 0.32, width: 2.26, height: 0.42, z: 0.35, count: 4 });
    // Cash register at the left end, with a bell and a small tooth sign.
    box(root, charcoal, [0.46, 0.14, 0.36], [-0.95, 1.05, 0]);
    box(root, steel, [0.4, 0.04, 0.3], [-0.95, 1.14, 0.02]);
    box(root, glass, [0.36, 0.2, 0.03], [-0.95, 1.3, -0.1]).rotation.x = -0.35;
    box(root, yellow, [0.14, 0.04, 0.1], [-0.9, 1.17, 0.1]);
    disc(root, yellow, [0.14, 0.07, 0.14], [0.3, 1.0, 0.1]);
    ball(root, white, [0.1, 0.1, 0.1], [1.0, 1.1, 0]);
    box(root, teal, [0.24, 0.2, 0.04], [1.0, 1.0, -0.2]);
  }

  const supplyFront = root => {
    box(root, white, [1.2, 0.9, 0.7], [0, 0.45, 0]);
    box(root, tealLight, [1.2, 0.08, 0.8], [0, 0.94, 0]);
    box(root, teal, [1.1, 0.07, 0.04], [0, 0.7, 0.355]);
    drawers(root, { y: 0.32, width: 1.14, height: 0.42, z: 0.35, count: 2 });
  };
  const supplyCorner = root => {
    box(root, white, [1.5, 0.9, 0.7], [0, 0.45, -0.35]);
    box(root, white, [0.7, 0.9, 0.75], [-0.35, 0.45, 0.375]);
    box(root, tealLight, [1.5, 0.08, 0.8], [0, 0.94, -0.35]);
    box(root, tealLight, [0.8, 0.08, 0.7], [-0.35, 0.94, 0.4]);
  };

  function towelShelf(root) {
    for (const x of [-0.66, 0.66]) box(root, wood, [0.07, 1.75, 0.5], [x, 0.875, 0]);
    box(root, wood, [1.4, 0.07, 0.5], [0, 0.04, 0]);
    box(root, wood, [1.4, 0.07, 0.5], [0, 1.75, 0]);
    box(root, wood, [1.32, 1.7, 0.04], [0, 0.88, -0.23]);
    for (const y of [0.6, 1.15]) box(root, wood, [1.32, 0.05, 0.5], [0, y, 0]);
    // Folded towels, tissue boxes and a basket of supplies.
    [[-0.4, 0.04, white], [-0.4, 0.2, tealLight], [0.05, 0.04, pink], [0.05, 0.19, mint], [0.45, 0.04, yellow]].forEach(([x, y, color]) =>
      box(root, color, [0.34, 0.13, 0.36], [x, 0.1 + y, 0]));
    for (const x of [-0.4, 0.1]) box(root, white, [0.3, 0.2, 0.22], [x, 0.7, 0]), box(root, teal, [0.2, 0.02, 0.02], [x, 0.76, 0.12]);
    box(root, wood, [0.4, 0.2, 0.34], [0.45, 0.7, 0]);
    [[-0.45, pink], [-0.15, mint], [0.2, tealLight], [0.5, yellow]].forEach(([x, color]) => box(root, color, [0.22, 0.3, 0.3], [x, 1.33, 0]));
    box(root, white, [0.4, 0.22, 0.3], [0.0, 1.89, 0]);
  }

  // Same body, height and top as the supply cabinets so it joins them.
  function sinkMirror(root) {
    box(root, white, [1.2, 0.9, 0.7], [0, 0.45, 0]);
    box(root, tealLight, [1.2, 0.08, 0.8], [0, 0.94, 0]);
    box(root, teal, [1.1, 0.07, 0.04], [0, 0.7, 0.355]);
    drawers(root, { y: 0.32, width: 1.14, height: 0.42, z: 0.35, count: 2 });
    box(root, glass, [0.6, 0.03, 0.4], [-0.1, 0.985, 0.04]);
    disc(root, steel, [0.05, 0.3, 0.05], [-0.1, 1.12, -0.26]);
    box(root, steel, [0.05, 0.05, 0.2], [-0.1, 1.27, -0.17]);
    disc(root, white, [0.14, 0.16, 0.14], [0.4, 1.06, 0.05]);
    box(root, teal, [0.03, 0.2, 0.03], [0.42, 1.18, 0.05]).rotation.z = 0.3;
    box(root, wood, [0.96, 0.84, 0.06], [0, 1.74, -0.32]);
    box(root, glass, [0.86, 0.74, 0.03], [0, 1.74, -0.285]);
    box(root, white, [0.3, 0.05, 0.02], [-0.18, 1.9, -0.268]).rotation.z = 0.7;
  }

  // A bench with three seats (or two on the low child version).
  function bench(root, { seats = 3, long = 2.0, seatHeight = 0.46, colors = [yellow, pink, mint] } = {}) {
    for (const x of [-long / 2 + 0.08, long / 2 - 0.08]) for (const z of [-0.2, 0.2]) box(root, steel, [0.06, seatHeight - 0.06, 0.06], [x, (seatHeight - 0.06) / 2, z]);
    box(root, tealDark, [long, 0.1, 0.55], [0, seatHeight - 0.05, 0.04]);
    box(root, teal, [long, seatHeight * 0.9, 0.08], [0, seatHeight + 0.2, -0.24]);
    const slot = long / seats;
    for (let i = 0; i < seats; i++) box(root, colors[i % colors.length], [slot - 0.1, 0.09, 0.46], [-long / 2 + slot * (i + 0.5), seatHeight + 0.04, 0.05]);
  }

  function trashBin(root) {
    disc(root, steel, [0.52, 0.8, 0.52], [0, 0.4, 0]);
    // The lid hinges at the back edge so a later service can swing it open.
    const lid = new THREE.Group();
    lid.name = 'Trash lid';
    lid.position.set(0, 0.84, -0.28);
    root.add(lid);
    disc(lid, teal, [0.56, 0.08, 0.56], [0, 0, 0.28]);
    box(lid, teal, [0.22, 0.04, 0.08], [0, 0.06, 0.4]);
    box(root, teal, [0.3, 0.2, 0.02], [0, 0.45, 0.265]);
    return lid;
  }

  function doorMat(root) {
    box(root, charcoal, [1.1, 0.025, 1.6], [0, 0.0125, 0]);
    box(root, teal, [0.94, 0.03, 1.44], [0, 0.015, 0]);
    for (const z of [-0.45, 0, 0.45]) box(root, white, [0.7, 0.032, 0.12], [0, 0.017, z]);
  }

  // A potted plant whose leaves sit in `leaves` (origin at the soil): the scene spins and stretches it on tap.
  function plant(root) {
    disc(root, tealDark, [0.5, 0.4, 0.5], [0, 0.2, 0]);
    disc(root, 0x6b4a33, [0.44, 0.04, 0.44], [0, 0.4, 0]);
    const leaves = new THREE.Group();
    leaves.name = 'Plant leaves';
    leaves.position.y = 0.4;
    root.add(leaves);
    box(leaves, 0x4f8a45, [0.05, 0.3, 0.05], [0, 0.15, 0]);
    for (const [x, y, z, h, tilt] of [[0, 0.35, 0, 0.7, 0], [-0.14, 0.3, 0.05, 0.6, 0.45], [0.14, 0.3, -0.03, 0.6, -0.45], [0.03, 0.26, 0.14, 0.5, 0.3]])
      ball(leaves, 0x6fae62, [0.14, h / 2, 0.14], [x, y, z]).rotation.z = tilt;
    return leaves;
  }

  function magazineRack(root) {
    box(root, wood, [0.8, 0.06, 0.4], [0, 0.03, 0]);
    box(root, wood, [0.8, 0.5, 0.05], [0, 0.3, -0.17]);
    for (const x of [-0.38, 0.38]) box(root, wood, [0.05, 0.5, 0.4], [x, 0.28, 0]);
    box(root, wood, [0.8, 0.2, 0.05], [0, 0.13, 0.18]);
    [[-0.25, pink], [0, yellow], [0.25, mint]].forEach(([x, color]) => {
      box(root, color, [0.2, 0.4, 0.03], [x, 0.38, -0.05]).rotation.x = -0.18;
      box(root, white, [0.12, 0.1, 0.01], [x, 0.44, -0.03]).rotation.x = -0.18;
    });
  }

  // The sticker dispenser: a two-module counter (same body and top as the cabinets, so it joins them) with a slanted display holding three big stickers (items are separate).
  function stickerDispenser(root) {
    box(root, white, [2.4, 0.9, 0.7], [0, 0.45, 0]);
    box(root, tealLight, [2.4, 0.08, 0.8], [0, 0.94, 0]);
    box(root, teal, [2.3, 0.07, 0.04], [0, 0.7, 0.355]);
    drawers(root, { y: 0.32, width: 2.26, height: 0.42, z: 0.35, count: 4 });
    const panel = box(root, white, [1.64, 0.07, 0.66], [0, 1.1, -0.02]);
    panel.rotation.x = 0.5;
    for (const x of [-0.7, 0.7]) box(root, steel, [0.06, 0.34, 0.06], [x, 1.0, -0.3]);
    box(root, tealDark, [1.7, 0.14, 0.2], [0, 1.52, -0.28]);
    box(root, yellow, [0.4, 0.06, 0.02], [0, 1.52, -0.17]);
    return { panelCenter: [0, 1.1, -0.02], tilt: 0.5 };
  }

  return { box, disc, ball, examChair, toolCart, toothModel, receptionDesk, supplyFront, supplyCorner, towelShelf,
    sinkMirror, bench, trashBin, doorMat, plant, magazineRack, stickerDispenser };
}
