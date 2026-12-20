import { laundry } from './laundry-layout.js';

const { blue, blueDark, blueLight, white, cream, steel, steelDark, yellow, orange, pink, green, greenDark, red, purple, glass, wood, woodDark, charcoal } = laundry;

// Furniture models of the Laundry. Like the other shops, models face +Z at turn 0 and the origin is the middle of the
// floor footprint. Machines are built big and simple; a tap area box covers every piece the visit will use, so a tap
// on any part of it counts. The machine pieces keep their moving parts in `root.userData` (drum, door) for the visit.
export function createLaundryModels(THREE, kit) {
  const cylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 18);
  const box = (root, color, size, position) => kit.mesh(kit.box, kit.matte(color), ...position, ...size, root);
  const disc = (root, color, size, position) => kit.mesh(cylinder, kit.matte(color), ...position, ...size, root);
  const ball = (root, color, size, position) => kit.mesh(kit.round, kit.matte(color), ...position, ...size, root);
  // A round part facing +Z (a drum, a porthole, a knob).
  const faceDisc = (root, color, diameter, depth, position) => {
    const mesh = disc(root, color, [diameter, depth, diameter], position);
    mesh.rotation.x = Math.PI / 2;
    return mesh;
  };
  const group = (root, name, [x, y, z]) => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(x, y, z);
    root.add(g);
    return g;
  };
  const hitMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  function hitBox(root, size, position) {
    const mesh = kit.mesh(kit.box, hitMaterial, ...position, ...size, root);
    mesh.name = 'Tap area';
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    return mesh;
  }
  // A pile of colourful clothes (flat blocks) used on carts, baskets and the table.
  function clothes(root, [x, y, z], width, colors, step = 0.07) {
    colors.forEach((color, i) => box(root, color, [width - (i % 2) * 0.04, step * 0.9, width * 0.8], [x + (i % 2) * 0.02, y + step * (i + 0.5), z]));
  }

  // A front-loading machine: white body, a blue control strip with three knobs, a soap drawer and a big round porthole
  // door. `accent` colours the strip. The drum (paddles inside the glass) turns for the visit.
  function machine(root, { accent, body = white, dryer = false }) {
    box(root, body, [1.0, 1.1, 0.95], [0, 0.6, 0]);
    box(root, steelDark, [0.9, 0.05, 0.85], [0, 0.025, 0]);
    box(root, accent, [1.0, 0.24, 0.05], [0, 1.0, 0.5]);
    box(root, steel, [1.04, 0.05, 0.99], [0, 1.16, 0]);
    [-0.3, 0, 0.3].forEach((x, i) => faceDisc(root, i === 1 ? yellow : white, 0.13, 0.05, [x, 1.0, 0.54]));
    box(root, blueLight, [0.22, 0.1, 0.03], [0.34, 1.0, 0.53]);
    faceDisc(root, steel, 0.74, 0.07, [0, 0.55, 0.49]);
    faceDisc(root, dryer ? orange : blueDark, 0.64, 0.08, [0, 0.55, 0.5]);
    const glassMesh = faceDisc(root, glass, 0.54, 0.09, [0, 0.55, 0.52]);
    glassMesh.material = glassMesh.material.clone();
    const drum = group(root, 'Drum', [0, 0.55, 0.585]);
    for (const [x, y, color] of [[0, 0.16, pink], [-0.14, -0.08, yellow], [0.14, -0.08, green]]) ball(drum, color, [0.1, 0.1, 0.05], [x, y, 0]);
    box(drum, white, [0.38, 0.05, 0.05], [0, 0, 0]);
    hitBox(root, [1.3, 1.5, 1.3], [0, 0.75, 0.1]);
    root.userData.drum = drum;
    root.userData.glass = glassMesh;
    return drum;
  }
  function washingMachine(root) { machine(root, { accent: blue }); }
  function dryingMachine(root) { machine(root, { accent: orange, body: cream, dryer: true }); }

  // Iron and fold table: one wide wooden-leg table. The left half is the folding top with neat stacks of clothes, the
  // right half the ironing board with a padded blue cover and a steaming iron. Both halves are one tap area.
  function ironTable(root) {
    for (const x of [-1.0, 1.0]) for (const z of [-0.4, 0.4]) box(root, woodDark, [0.08, 0.8, 0.08], [x, 0.4, z]);
    box(root, wood, [2.2, 0.08, 1.0], [0, 0.84, 0]);
    box(root, white, [1.0, 0.03, 0.8], [-0.55, 0.9, 0]);
    box(root, blueDark, [1.0, 0.04, 0.8], [0.55, 0.9, 0]);
    box(root, blue, [0.9, 0.03, 0.7], [0.55, 0.93, 0]);
    const stack = group(root, 'Folded stack', [-0.55, 0.915, 0]);
    clothes(stack, [-0.22, 0, 0.06], 0.4, [yellow, white, pink, blueLight]);
    clothes(stack, [0.22, 0, -0.04], 0.36, [green, cream, purple]);
    const iron = group(root, 'Iron', [0.45, 0.95, 0.05]);
    box(iron, steel, [0.34, 0.05, 0.2], [0, 0.025, 0]);
    box(iron, yellow, [0.3, 0.1, 0.18], [0, 0.1, 0]);
    box(iron, charcoal, [0.2, 0.06, 0.06], [-0.02, 0.19, 0]);
    box(iron, red, [0.05, 0.04, 0.05], [0.12, 0.17, 0]);
    box(root, steelDark, [0.1, 0.06, 0.1], [0.95, 1.0, -0.3]);
    hitBox(root, [2.6, 1.4, 1.5], [0, 0.7, 0.1]);
    root.userData.iron = iron;
    root.userData.stack = stack;
  }

  // Detergent shelf: an open white shelf with bottles and boxes of soap in bright colours.
  function detergentShelf(root) {
    for (const x of [-0.66, 0.66]) box(root, blueDark, [0.07, 1.7, 0.5], [x, 0.85, 0]);
    for (const y of [0.04, 0.58, 1.12, 1.7]) box(root, y === 1.7 ? blue : white, [1.4, 0.07, 0.5], [0, y, 0]);
    box(root, blueLight, [1.32, 1.66, 0.04], [0, 0.86, -0.23]);
    const bottles = [];
    [-0.45, -0.15, 0.15, 0.45].forEach((x, i) => {
      bottles.push(box(root, [blue, pink, green, yellow][i], [0.2, 0.34, 0.16], [x, 0.78, 0.02]));
      bottles.push(box(root, white, [0.1, 0.1, 0.17], [x, 0.9, 0.02]));
      bottles.push(disc(root, [orange, purple, blue, red][i], [0.16, 0.3, 0.16], [x, 1.3, 0.02]));
      bottles.push(box(root, white, [0.1, 0.06, 0.1], [x, 1.5, 0.02]));
    });
    root.userData.bottles = bottles;
    for (const x of [-0.4, 0.1]) box(root, [pink, blue][x < 0 ? 0 : 1], [0.4, 0.26, 0.36], [x, 0.2, 0]);
    box(root, yellow, [0.4, 0.26, 0.36], [0.5, 0.2, 0]);
    hitBox(root, [1.6, 1.9, 0.9], [0, 0.95, 0.1]);
  }

  // Laundry cart: a wheeled white wire basket on a blue frame, overflowing with colourful clothes.
  function laundryCart(root) {
    box(root, blueDark, [0.9, 0.06, 0.7], [0, 0.2, 0]);
    for (const [x, z] of [[-0.38, -0.28], [0.38, -0.28], [-0.38, 0.28], [0.38, 0.28]]) ball(root, charcoal, [0.07, 0.07, 0.07], [x, 0.07, z]);
    box(root, white, [0.9, 0.5, 0.7], [0, 0.5, 0]);
    box(root, blueLight, [0.82, 0.5, 0.62], [0, 0.53, 0]);
    for (const y of [0.45, 0.6]) box(root, steel, [0.92, 0.03, 0.72], [0, y, 0]);
    box(root, blueDark, [0.9, 0.06, 0.06], [0, 0.9, -0.34]);
    for (const x of [-0.42, 0.42]) box(root, blueDark, [0.06, 0.6, 0.06], [x, 0.6, -0.34]);
    const pile = [[-0.22, pink], [0.05, yellow], [0.25, green]].map(([x, color], i) => ball(root, color, [0.22, 0.14, 0.22], [x, 0.78 + (i % 2) * 0.05, 0.02]));
    pile.push(box(root, white, [0.3, 0.08, 0.26], [0.0, 0.92, 0.1]));
    root.userData.pile = pile;
    hitBox(root, [1.1, 1.2, 0.9], [0, 0.6, 0]);
  }

  // Drying rack: a folding white frame with shirts and socks hung to dry. A tap swings the clothes.
  function dryingRack(root) {
    for (const x of [-0.62, 0.62]) {
      box(root, steel, [0.05, 1.3, 0.05], [x, 0.65, -0.18]).rotation.z = x < 0 ? -0.08 : 0.08;
      box(root, steel, [0.05, 1.3, 0.05], [x, 0.65, 0.18]).rotation.z = x < 0 ? -0.08 : 0.08;
      box(root, steelDark, [0.06, 0.04, 0.5], [x, 0.04, 0]);
    }
    const hung = [];
    [1.25, 0.95, 0.65].forEach((y, row) => {
      box(root, steel, [1.3, 0.04, 0.04], [0, y, 0]);
      const g = group(root, 'Hung clothes', [0, y, 0]);
      [[-0.4, pink], [0.0, yellow], [0.4, blueLight]].forEach(([x, color], i) => {
        if ((row + i) % 3 === 2) { box(g, red, [0.1, 0.18, 0.04], [x - 0.05, -0.1, 0.03]); box(g, white, [0.1, 0.18, 0.04], [x + 0.07, -0.1, 0.03]); }
        else { box(g, color, [0.3, 0.3, 0.05], [x, -0.17, 0.03]); box(g, color, [0.1, 0.16, 0.05], [x - 0.2, -0.1, 0.03]); box(g, color, [0.1, 0.16, 0.05], [x + 0.2, -0.1, 0.03]); }
      });
      hung.push(g);
    });
    hitBox(root, [1.6, 1.5, 0.9], [0, 0.75, 0]);
    root.userData.hung = hung;
  }

  // Soap machine: a tall blue vending box with a lit window of soap packets, a coin slot and a big button. A tap lights it.
  function soapMachine(root) {
    box(root, blueDark, [0.8, 1.5, 0.7], [0, 0.75, 0]);
    box(root, blue, [0.7, 1.4, 0.04], [0, 0.78, 0.35]);
    const window = box(root, blueLight, [0.5, 0.64, 0.03], [0, 1.0, 0.37]);
    window.material = window.material.clone();
    for (const [x, y, color] of [[-0.14, 1.2, pink], [0.14, 1.2, yellow], [-0.14, 0.95, green], [0.14, 0.95, orange], [-0.14, 0.72, purple], [0.14, 0.72, red]])
      box(root, color, [0.2, 0.16, 0.04], [x, y, 0.39]);
    box(root, charcoal, [0.5, 0.1, 0.05], [0, 0.4, 0.37]);
    box(root, yellow, [0.12, 0.12, 0.05], [0.22, 0.24, 0.38]);
    box(root, steel, [0.1, 0.02, 0.05], [-0.2, 0.26, 0.38]);
    box(root, white, [0.84, 0.05, 0.74], [0, 1.52, 0]);
    hitBox(root, [1.0, 1.7, 0.9], [0, 0.85, 0.05]);
    root.userData.window = window;
  }

  // Basket stack: three round wicker-coloured baskets with towels and socks, standing together.
  function basketStack(root) {
    [[-0.1, -0.05, 0.62, blue], [0.1, 0.12, 0.52, pink]].forEach(([x, z, d, color]) => {
      disc(root, color, [d, 0.42, d], [x, 0.21, z]);
      disc(root, white, [d - 0.06, 0.03, d - 0.06], [x, 0.43, z]);
    });
    clothes(root, [-0.1, 0.43, -0.05], 0.42, [yellow, green, white]);
    ball(root, red, [0.1, 0.08, 0.1], [0.1, 0.48, 0.12]);
    disc(root, green, [0.48, 0.3, 0.48], [0.0, 0.57, 0.0]).visible = false;
    hitBox(root, [1.0, 0.9, 0.9], [0, 0.45, 0]);
  }

  // Waiting bench: a low blue bench for two with a white back rail and two round cushions to sit on.
  function waitingBench(root) {
    for (const x of [-0.6, 0.6]) for (const z of [-0.2, 0.2]) box(root, steelDark, [0.07, 0.4, 0.07], [x, 0.2, z]);
    box(root, blue, [1.4, 0.1, 0.6], [0, 0.42, 0]);
    box(root, blueDark, [1.4, 0.08, 0.08], [0, 0.82, -0.27]);
    for (const x of [-0.6, 0.6]) box(root, steelDark, [0.07, 0.4, 0.07], [x, 0.62, -0.27]);
    box(root, blueDark, [1.3, 0.3, 0.06], [0, 0.66, -0.27]);
    [-0.35, 0.35].forEach((x, i) => { disc(root, i ? yellow : pink, [0.46, 0.08, 0.46], [x, 0.51, 0.02]); });
  }

  function plant(root) {
    disc(root, orange, [0.46, 0.4, 0.46], [0, 0.2, 0]);
    disc(root, woodDark, [0.4, 0.04, 0.4], [0, 0.4, 0]);
    root.userData.leaves = [[0, 0.8, 0, 0.5], [-0.18, 0.62, 0.05, 0.34], [0.18, 0.66, -0.04, 0.36], [0.02, 1.08, 0.04, 0.3]].map(([x, y, z, s]) => ball(root, y > 1 ? greenDark : green, [s, s * 0.8, s], [x, y, z]));
    box(root, greenDark, [0.06, 0.4, 0.06], [0, 0.6, 0]);
    hitBox(root, [0.9, 1.4, 0.9], [0, 0.7, 0]);
  }

  // Trash bin: a steel can with a blue lid and a round opening ring.
  function trashBin(root) {
    disc(root, steel, [0.5, 0.7, 0.5], [0, 0.35, 0]);
    const lid = group(root, 'Trash lid', [0, .74, -.26]);
    disc(lid, blue, [0.54, 0.08, 0.54], [0, 0, .26]);
    disc(lid, charcoal, [0.3, 0.02, 0.3], [0, .05, .26]);
    root.userData.lid = lid;
    box(root, steelDark, [0.34, 0.05, 0.02], [0, 0.45, 0.25]);
  }

  function entranceMat(root) {
    box(root, charcoal, [1.1, 0.025, 1.6], [0, 0.0125, 0]);
    box(root, blue, [0.94, 0.03, 1.44], [0, 0.015, 0]);
    for (const z of [-0.45, 0, 0.45]) box(root, white, [0.7, 0.032, 0.12], [0, 0.017, z]);
  }

  return { washingMachine, dryingMachine, ironTable, detergentShelf, laundryCart, dryingRack, soapMachine, basketStack, waitingBench, plant, trashBin, entranceMat };
}
