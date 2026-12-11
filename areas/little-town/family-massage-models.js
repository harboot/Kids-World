import { massage } from './family-massage-layout.js';

const { black, lacquer, red, redDark, redLight, cream, shoji, gold, tatami, wood, woodLight, steel, stone, stoneDark, green, greenLight, sand, white, pink, water } = massage;

// Furniture models of the Family Massage ryokan. Like the other shops, models face +Z at turn 0 and the origin is
// the middle of the floor footprint. Anything a child may tap later (cups, stones, towels) is built big on purpose.
export function createMassageModels(THREE, kit) {
  const cylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 18);
  const box = (root, color, size, position) => kit.mesh(kit.box, kit.matte(color), ...position, ...size, root);
  const disc = (root, color, size, position) => kit.mesh(cylinder, kit.matte(color), ...position, ...size, root);
  const ball = (root, color, size, position) => kit.mesh(kit.round, kit.matte(color), ...position, ...size, root);
  const group = (root, name, [x, y, z]) => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(x, y, z);
    root.add(g);
    return g;
  };

  // A floor cushion (zabuton): a flat red square with a black edge and a gold button.
  function zabuton(root, [x, y, z], color = red) {
    box(root, black, [0.5, 0.07, 0.5], [x, y + 0.035, z]);
    box(root, color, [0.44, 0.06, 0.44], [x, y + 0.07, z]);
    box(root, gold, [0.07, 0.03, 0.07], [x, y + 0.11, z]);
  }
  // A rolled towel: a fat cream roll with a red band.
  function towelRoll(root, [x, y, z], color = white) {
    const roll = disc(root, color, [0.2, 0.34, 0.2], [x, y, z]);
    roll.rotation.z = Math.PI / 2;
    box(root, red, [0.05, 0.22, 0.22], [x, y, z]);
    return roll;
  }

  // Massage mat: a black lacquer platform with a thick cream futon, a red face pillow at the head (the back wall
  // end) and a folded towel at the feet. Customers lie prone with the face toward the head end.
  function massageMat(root) {
    box(root, black, [1.0, 0.1, 2.1], [0, 0.05, 0]);
    box(root, gold, [0.96, 0.02, 2.06], [0, 0.105, 0]);
    box(root, cream, [0.9, 0.12, 1.96], [0, 0.17, 0]);
    box(root, red, [0.9, 0.03, 0.5], [0, 0.245, 0.45]);
    box(root, redDark, [0.9, 0.035, 0.1], [0, 0.248, 0.7]);
    box(root, red, [0.46, 0.13, 0.34], [0, 0.31, -0.78]);
    box(root, black, [0.14, 0.14, 0.08], [0, 0.31, -0.78]);
    box(root, white, [0.42, 0.06, 0.32], [0, 0.26, 0.95]);
    box(root, gold, [0.44, 0.02, 0.06], [0, 0.295, 0.95]);
  }

  // Massage chair: a black base, a deep red reclined back with a head cushion, black arm rests and a footrest.
  function massageChair(root) {
    box(root, black, [0.9, 0.1, 1.3], [0, 0.05, 0.05]);
    box(root, stoneDark, [0.2, 0.3, 0.2], [0, 0.25, 0]);
    box(root, red, [0.76, 0.2, 0.7], [0, 0.5, 0.0]);
    box(root, redDark, [0.8, 0.1, 0.74], [0, 0.38, 0.0]);
    box(root, red, [0.74, 1.0, 0.18], [0, 1.0, -0.4]).rotation.x = -0.2;
    box(root, redLight, [0.4, 0.28, 0.2], [0, 1.62, -0.5]).rotation.x = -0.2;
    box(root, redDark, [0.74, 0.12, 0.56], [0, 0.34, 0.62]).rotation.x = 0.28;
    for (const side of [-1, 1]) {
      box(root, black, [0.12, 0.1, 0.7], [side * 0.5, 0.78, 0.0]);
      box(root, black, [0.08, 0.3, 0.08], [side * 0.5, 0.58, 0.28]);
    }
    for (const side of [-1, 1]) box(root, gold, [0.04, 0.5, 0.04], [side * 0.3, 1.2, -0.34]);
    box(root, gold, [0.5, 0.05, 0.02], [0, 0.6, 0.35]);
  }

  // Waiting bench: a long low black bench with three zabuton to sit on and a slatted back.
  function waitingBench(root) {
    for (const x of [-0.9, 0.9]) for (const z of [-0.2, 0.2]) box(root, black, [0.07, 0.4, 0.07], [x, 0.2, z]);
    box(root, lacquer, [2.0, 0.08, 0.6], [0, 0.42, 0]);
    box(root, black, [2.0, 0.07, 0.07], [0, 0.78, -0.27]);
    for (const x of [-0.9, 0.9]) box(root, black, [0.07, 0.4, 0.07], [x, 0.62, -0.27]);
    for (const x of [-0.55, -0.18, 0.18, 0.55]) box(root, black, [0.05, 0.28, 0.04], [x, 0.62, -0.27]);
    [-0.65, 0, 0.65].forEach((x, i) => zabuton(root, [x, 0.46, 0.02], i === 1 ? redLight : red));
  }

  // The genkan shoe shelf: a low black cabinet with open slats and slippers and sandals in rows.
  function shoeShelf(root) {
    box(root, black, [1.2, 0.07, 0.5], [0, 0.035, 0]);
    box(root, black, [1.2, 0.07, 0.5], [0, 0.82, 0]);
    box(root, black, [1.2, 0.06, 0.5], [0, 0.44, 0]);
    for (const x of [-0.58, 0.58]) box(root, lacquer, [0.06, 0.82, 0.5], [x, 0.41, 0]);
    box(root, lacquer, [1.12, 0.78, 0.04], [0, 0.42, -0.23]);
    for (const [y, row] of [[0.07, 0], [0.47, 1]]) {
      [-0.38, 0, 0.38].forEach((x, i) => {
        const color = [red, cream, redLight][(i + row) % 3];
        box(root, color, [0.24, 0.05, 0.36], [x, y + 0.025, 0.02]);
        box(root, black, [0.24, 0.1, 0.12], [x, y + 0.07, -0.08]);
      });
    }
    box(root, red, [1.22, 0.05, 0.52], [0, 0.865, 0]);
    box(root, gold, [0.3, 0.04, 0.03], [0, 0.89, 0.2]);
  }

  // Chabudai: a low round black table with a red rim, tea cups on top and four zabuton around it.
  function teaTable(root) {
    disc(root, black, [0.9, 0.06, 0.9], [0, 0.42, 0]);
    disc(root, red, [0.94, 0.03, 0.94], [0, 0.45, 0]);
    disc(root, lacquer, [0.12, 0.4, 0.12], [0, 0.2, 0]);
    disc(root, black, [0.5, 0.05, 0.5], [0, 0.025, 0]);
    for (const [x, z] of [[-0.25, 0.1], [0.25, 0.1], [0, -0.25]]) {
      disc(root, white, [0.15, 0.1, 0.15], [x, 0.53, z]);
      disc(root, 0x6d9a52, [0.11, 0.03, 0.11], [x, 0.575, z]);
    }
    disc(root, gold, [0.18, 0.04, 0.18], [0, 0.5, -0.05]);
    for (const [x, z] of [[-0.72, 0], [0.72, 0], [0, 0.72], [0, -0.72]]) zabuton(root, [x, 0, z]);
  }

  // Tea counter: a low black counter with a red top, a kettle, a teapot, five big cups and a plate of sweets.
  function teaCounter(root) {
    box(root, black, [1.4, 0.7, 0.6], [0, 0.35, 0]);
    box(root, red, [1.46, 0.07, 0.66], [0, 0.735, 0]);
    box(root, gold, [1.3, 0.03, 0.04], [0, 0.55, 0.305]);
    box(root, lacquer, [0.64, 0.4, 0.03], [-0.34, 0.33, 0.31]);
    box(root, lacquer, [0.64, 0.4, 0.03], [0.34, 0.33, 0.31]);
    box(root, gold, [0.05, 0.1, 0.03], [-0.04, 0.36, 0.33]);
    box(root, gold, [0.05, 0.1, 0.03], [0.04, 0.36, 0.33]);
    ball(root, stoneDark, [0.3, 0.26, 0.3], [-0.5, 0.9, 0]);
    box(root, black, [0.05, 0.05, 0.2], [-0.5, 1.08, 0]).rotation.y = 0.4;
    ball(root, cream, [0.26, 0.22, 0.26], [-0.05, 0.9, -0.05]);
    box(root, cream, [0.05, 0.14, 0.14], [0.14, 0.92, -0.05]);
    box(root, gold, [0.06, 0.05, 0.06], [-0.05, 1.03, -0.05]);
    for (let i = 0; i < 5; i++) {
      disc(root, white, [0.15, 0.1, 0.15], [0.12 + i * 0.1 * 0 + (i % 3) * 0.2, 0.82, 0.18 - Math.floor(i / 3) * 0.2]);
    }
    disc(root, black, [0.34, 0.03, 0.34], [0.52, 0.795, 0.05]);
    for (const [x, z, color] of [[0.46, 0.0, pink], [0.58, 0.1, white], [0.5, 0.12, 0x9ac27a]]) ball(root, color, [0.1, 0.07, 0.1], [x, 0.84, z]);
  }

  // Towel shelf: an open black shelf with rolled towels, folded stacks and a basket of soaps.
  function towelShelf(root) {
    for (const x of [-0.66, 0.66]) box(root, black, [0.07, 1.75, 0.5], [x, 0.875, 0]);
    for (const y of [0.04, 0.6, 1.15, 1.75]) box(root, y === 1.75 ? red : lacquer, [1.4, 0.07, 0.5], [0, y, 0]);
    box(root, lacquer, [1.32, 1.7, 0.04], [0, 0.88, -0.23]);
    [-0.4, 0.05, 0.45].forEach((x, i) => {
      box(root, white, [0.34, 0.13, 0.36], [x, 0.14, 0]);
      box(root, i === 1 ? red : cream, [0.34, 0.13, 0.36], [x, 0.27, 0]);
    });
    for (const x of [-0.45, -0.15, 0.15, 0.45]) towelRoll(root, [x, 0.77, 0]);
    for (const x of [-0.35, 0.1]) box(root, white, [0.4, 0.2, 0.36], [x, 1.27, 0]);
    box(root, woodLight, [0.4, 0.2, 0.34], [0.5, 1.27, 0]);
    for (const [x, color] of [[0.4, pink], [0.5, white], [0.6, 0x9ac27a]]) ball(root, color, [0.09, 0.07, 0.09], [x - 0.05, 1.42, 0]);
  }

  // Towel warmer: a black steamer cabinet with a glass front full of rolled towels and a puff of steam on top.
  function towelWarmer(root) {
    box(root, black, [0.9, 0.9, 0.55], [0, 0.45, 0]);
    box(root, red, [0.96, 0.07, 0.6], [0, 0.935, 0]);
    box(root, 0xcfeaf0, [0.7, 0.55, 0.03], [0, 0.5, 0.285]);
    for (const [x, y] of [[-0.18, 0.3], [0.18, 0.3], [-0.18, 0.5], [0.18, 0.5], [0, 0.7]]) towelRoll(root, [x, y, 0.1]);
    box(root, gold, [0.5, 0.04, 0.03], [0, 0.82, 0.29]);
    for (const x of [-0.25, 0.25]) disc(root, gold, [0.08, 0.06, 0.08], [x, 0.1, 0.29]);
    const steam = group(root, 'Steam', [0, 1.0, 0]);
    for (const [x, y, size] of [[0, 0.1, 0.2], [0.08, 0.28, 0.16], [-0.06, 0.44, 0.12]]) ball(steam, white, [size, size, size], [x, y, 0]);
    steam.visible = false;
    return on => { steam.visible = on; };
  }

  // Hot stone tray: a low black table with a dark tray of smooth stacked stones, a bowl of oil and a candle.
  function hotStoneTray(root) {
    box(root, black, [1.0, 0.06, 0.7], [0, 0.5, 0]);
    for (const x of [-0.42, 0.42]) for (const z of [-0.25, 0.25]) box(root, lacquer, [0.06, 0.48, 0.06], [x, 0.24, z]);
    box(root, red, [1.04, 0.03, 0.74], [0, 0.545, 0]);
    box(root, black, [0.62, 0.07, 0.5], [-0.12, 0.6, 0]);
    box(root, stoneDark, [0.5, 0.03, 0.38], [-0.12, 0.64, 0]);
    const stones = [];
    for (const [x, y, z, w] of [[-0.3, 0.7, 0.06, 0.2], [-0.1, 0.7, -0.06, 0.22], [0.06, 0.7, 0.08, 0.2], [-0.2, 0.84, 0.0, 0.18], [-0.02, 0.84, 0.02, 0.16]])
      stones.push(ball(root, stoneDark, [w, w * 0.6, w * 0.9], [x, y - 0.02, z]));
    ball(root, stone, [0.1, 0.07, 0.09], [-0.34, 0.66, -0.12]);
    disc(root, white, [0.2, 0.1, 0.2], [0.38, 0.62, 0.1]);
    disc(root, 0xe5c06a, [0.15, 0.03, 0.15], [0.38, 0.67, 0.1]);
    disc(root, cream, [0.1, 0.12, 0.1], [0.34, 0.62, -0.16]);
    ball(root, 0xffb347, [0.04, 0.07, 0.04], [0.34, 0.72, -0.16]);
    return on => stones.forEach(stone => { stone.material = stone.material.clone(); stone.material.color.setHex(on ? 0x6a4a40 : stoneDark); });
  }

  // Foot bath: a round wooden tub of warm water with petals, and a low stool with a folded towel to sit on.
  function footBath(root) {
    disc(root, woodLight, [0.9, 0.36, 0.9], [0, 0.18, -0.05]);
    disc(root, wood, [0.96, 0.05, 0.96], [0, 0.34, -0.05]);
    disc(root, water, [0.78, 0.02, 0.78], [0, 0.355, -0.05]);
    for (const [x, z, color] of [[-0.12, -0.15, pink], [0.14, 0.0, red], [0.0, -0.3, pink], [-0.2, 0.05, white]]) ball(root, color, [0.1, 0.02, 0.07], [x, 0.37, z]);
    for (const s of [-1, 1]) box(root, black, [0.04, 0.06, 0.6], [s * 0.45, 0.38, -0.05]);
    box(root, black, [0.6, 0.26, 0.3], [0, 0.13, 0.5]);
    box(root, red, [0.64, 0.06, 0.34], [0, 0.29, 0.5]);
    box(root, white, [0.4, 0.05, 0.22], [0, 0.34, 0.5]);
  }

  // Andon: a floor lantern, a paper cube in a black lattice frame on a wooden stand. A tap lights it up.
  function andonLamp(root) {
    box(root, black, [0.46, 0.06, 0.46], [0, 0.03, 0]);
    const paper = box(root, shoji, [0.36, 0.6, 0.36], [0, 0.4, 0]);
    for (const [x, z] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) box(root, black, [0.04, 0.66, 0.04], [x, 0.4, z]);
    for (const y of [0.1, 0.7]) box(root, black, [0.42, 0.04, 0.42], [0, y, 0]);
    for (const y of [0.3, 0.5]) for (const s of [-1, 1]) {
      box(root, black, [0.37, 0.02, 0.02], [0, y, s * 0.185]);
      box(root, black, [0.02, 0.02, 0.37], [s * 0.185, y, 0]);
    }
    box(root, red, [0.2, 0.2, 0.01], [0, 0.4, 0.19]);
    box(root, gold, [0.12, 0.08, 0.06], [0, 0.76, 0]);
    paper.material = paper.material.clone();
    return on => paper.material.color.setHex(on ? 0xffe28a : shoji);
  }

  // Byobu: a three-panel folding screen painted with a red sun, black mountains and a gold frame.
  function byobu(root) {
    [[-0.58, 0.45], [0, -0.45], [0.58, 0.45]].forEach(([x, tilt], i) => {
      const panel = group(root, 'Screen panel', [x, 0, i === 1 ? -0.08 : 0.04]);
      panel.rotation.y = tilt * 0.6;
      box(panel, black, [0.58, 1.6, 0.05], [0, 0.85, 0]);
      box(panel, shoji, [0.5, 1.5, 0.03], [0, 0.85, 0.015]);
      box(panel, gold, [0.5, 0.03, 0.04], [0, 1.52, 0.02]);
      box(panel, gold, [0.5, 0.03, 0.04], [0, 0.2, 0.02]);
      box(panel, black, [0.5, 0.2 + 0.06 * i, 0.04], [0, 0.35 + 0.06 * i * 0.5, 0.025]);
    });
    disc(root, red, [0.34, 0.03, 0.34], [0.05, 1.12, 0.1]).rotation.x = Math.PI / 2;
    box(root, stoneDark, [0.4, 0.3, 0.04], [-0.55, 0.55, 0.1]);
  }

  // Bonsai: a small tree on a low wooden stand: a twisted trunk, round green cloud pads and one red maple pad.
  function bonsai(root) {
    box(root, black, [0.8, 0.06, 0.6], [0, 0.45, 0]);
    for (const x of [-0.33, 0.33]) for (const z of [-0.23, 0.23]) box(root, lacquer, [0.06, 0.42, 0.06], [x, 0.21, z]);
    box(root, red, [0.84, 0.03, 0.64], [0, 0.49, 0]);
    box(root, redDark, [0.46, 0.14, 0.34], [0, 0.57, 0]);
    box(root, 0x6b4a33, [0.4, 0.02, 0.28], [0, 0.65, 0]);
    box(root, wood, [0.09, 0.3, 0.09], [0, 0.8, 0]).rotation.z = 0.2;
    box(root, wood, [0.07, 0.24, 0.07], [0.05, 1.0, 0]).rotation.z = -0.5;
    ball(root, green, [0.4, 0.2, 0.34], [-0.05, 1.12, 0]);
    ball(root, greenLight, [0.3, 0.16, 0.26], [0.2, 1.2, 0.02]);
    ball(root, red, [0.24, 0.14, 0.22], [-0.2, 1.0, 0.04]);
    ball(root, stone, [0.1, 0.06, 0.08], [0.3, 0.66, 0.1]);
  }

  // Zen garden: a black wooden frame of raked white sand with three stones and moss.
  function zenGarden(root) {
    box(root, black, [1.4, 0.14, 1.0], [0, 0.07, 0]);
    box(root, sand, [1.3, 0.05, 0.9], [0, 0.15, 0]);
    for (let i = 0; i < 6; i++) box(root, 0xcfc5a8, [1.2, 0.02, 0.03], [0, 0.18, -0.3 + i * 0.12]);
    for (const [x, z, w] of [[-0.35, -0.05, 0.3], [0.1, 0.15, 0.2], [0.4, -0.1, 0.14]]) {
      ball(root, stone, [w, w * 0.8, w * 0.9], [x, 0.17 + w * 0.2, z]);
      ball(root, greenLight, [w * 0.8, w * 0.25, w * 0.7], [x, 0.16 + w * 0.5, z]);
    }
    box(root, gold, [0.2, 0.03, 0.03], [0, 0.145, 0.46]);
  }

  // Ikebana: a tall black pedestal with a red-rimmed vase, bare branches, pine and red flowers.
  function ikebana(root) {
    box(root, black, [0.46, 0.06, 0.46], [0, 0.03, 0]);
    box(root, lacquer, [0.34, 0.8, 0.34], [0, 0.46, 0]);
    box(root, red, [0.4, 0.04, 0.4], [0, 0.88, 0]);
    disc(root, white, [0.22, 0.28, 0.22], [0, 1.04, 0]);
    disc(root, red, [0.24, 0.04, 0.24], [0, 1.2, 0]);
    box(root, wood, [0.03, 0.8, 0.03], [-0.06, 1.55, 0]).rotation.z = 0.35;
    box(root, wood, [0.03, 0.7, 0.03], [0.08, 1.5, 0]).rotation.z = -0.25;
    for (const [x, y, color] of [[-0.24, 1.82, pink], [-0.14, 1.9, red], [0.2, 1.78, red], [0.1, 1.66, white]]) {
      ball(root, color, [0.14, 0.14, 0.14], [x, y, 0]);
      ball(root, gold, [0.05, 0.05, 0.05], [x, y, 0.06]);
    }
    ball(root, green, [0.22, 0.14, 0.2], [0.0, 1.32, 0]);
  }

  // Bamboo: a square black planter with five tall green stalks, gold joints and a few leaves.
  function bamboo(root) {
    box(root, black, [0.6, 0.4, 0.6], [0, 0.2, 0]);
    box(root, red, [0.64, 0.05, 0.64], [0, 0.42, 0]);
    box(root, stone, [0.5, 0.03, 0.5], [0, 0.44, 0]);
    [[-0.15, -0.1, 1.9], [0.12, -0.14, 1.7], [0.0, 0.08, 1.95], [-0.12, 0.14, 1.55], [0.16, 0.1, 1.75]].forEach(([x, z, h]) => {
      disc(root, green, [0.07, h, 0.07], [x, 0.44 + h / 2, z]);
      for (let y = 0.9; y < h; y += 0.45) disc(root, gold, [0.09, 0.03, 0.09], [x, 0.44 + y, z]);
      ball(root, greenLight, [0.2, 0.05, 0.1], [x + 0.1, 0.44 + h - 0.1, z]).rotation.z = 0.5;
    });
  }

  // Reception desk: a low black desk with a red top, a service bell, a guest book and a tea flask. Not a cashier.
  function receptionDesk(root) {
    box(root, black, [1.6, 0.9, 0.6], [0, 0.45, 0]);
    box(root, red, [1.66, 0.07, 0.66], [0, 0.935, 0]);
    box(root, gold, [1.5, 0.03, 0.04], [0, 0.7, 0.305]);
    box(root, lacquer, [0.7, 0.45, 0.03], [-0.4, 0.38, 0.31]);
    box(root, lacquer, [0.7, 0.45, 0.03], [0.4, 0.38, 0.31]);
    disc(root, gold, [0.16, 0.08, 0.16], [-0.5, 1.02, 0.05]);
    ball(root, gold, [0.1, 0.06, 0.1], [-0.5, 1.07, 0.05]);
    box(root, cream, [0.4, 0.04, 0.3], [0.1, 0.99, 0]);
    box(root, red, [0.04, 0.06, 0.3], [-0.1, 1.0, 0]);
    disc(root, cream, [0.16, 0.34, 0.16], [0.6, 1.14, -0.05]);
    box(root, gold, [0.2, 0.04, 0.1], [0.6, 1.32, -0.05]);
    box(root, red, [0.3, 0.3, 0.04], [-0.1, 1.2, -0.2]);
    ball(root, gold, [0.14, 0.14, 0.03], [-0.1, 1.2, -0.17]);
  }

  // Genkan mat: a dark stone slab with a red border and three cream stepping stones, where shoes come off.
  function genkanMat(root) {
    box(root, stoneDark, [1.1, 0.025, 1.6], [0, 0.0125, 0]);
    box(root, black, [0.94, 0.03, 1.44], [0, 0.015, 0]);
    for (const z of [-0.45, 0, 0.45]) box(root, cream, [0.7, 0.032, 0.3], [0, 0.017, z]);
    box(root, red, [0.94, 0.034, 0.05], [0, 0.017, -0.7]);
    box(root, red, [0.94, 0.034, 0.05], [0, 0.017, 0.7]);
  }

  return { box, disc, ball, zabuton, towelRoll, massageMat, massageChair, waitingBench, shoeShelf, teaTable, teaCounter, towelShelf, towelWarmer,
    hotStoneTray, footBath, andonLamp, byobu, bonsai, zenGarden, ikebana, bamboo, receptionDesk, genkanMat };
}
