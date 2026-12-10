import { salon } from './beauty-salon-layout.js';

const { rose, roseDark, roseLight, cream, white, gold, lilac, lilacDark, mint, steel, charcoal, yellow, glass, wood } = salon;

// Furniture models of the Beauty Salon. Like the other shops, models face +Z at turn 0 (the FRONT carries
// drawers and handles) and the origin is the middle of the floor footprint. Everything a child will tap later
// (combs, ribbons, clips, hair bands) is built big on purpose.
export function createSalonModels(THREE, kit) {
  const cylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 18);
  const ring = new THREE.TorusGeometry(0.5, 0.14, 6, 16);
  const box = (root, color, size, position) => kit.mesh(kit.box, kit.matte(color), ...position, ...size, root);
  const disc = (root, color, size, position) => kit.mesh(cylinder, kit.matte(color), ...position, ...size, root);
  const ball = (root, color, size, position) => kit.mesh(kit.round, kit.matte(color), ...position, ...size, root);
  const band = (root, color, size, position) => kit.mesh(ring, kit.matte(color), ...position, ...size, root);

  function drawers(root, { x = 0, y, width, height, z, count, face = rose, handle = white }) {
    const slot = width / count;
    for (let i = 0; i < count; i++) {
      const cx = x - width / 2 + slot * (i + 0.5);
      box(root, face, [slot - 0.05, height, 0.04], [cx, y, z + 0.02]);
      box(root, handle, [Math.min(0.26, slot * 0.5), 0.035, 0.05], [cx, y + height * 0.28, z + 0.06]);
    }
  }
  // One counter body (1.2 wide per module) shared by every counter piece so they join into one line.
  function counterBody(root, modules) {
    const width = 1.2 * modules;
    box(root, white, [width, 0.9, 0.7], [0, 0.45, 0]);
    box(root, roseLight, [width, 0.08, 0.8], [0, 0.94, 0]);
    box(root, rose, [width - 0.1, 0.07, 0.04], [0, 0.7, 0.355]);
    drawers(root, { y: 0.32, width: width - 0.06, height: 0.42, z: 0.35, count: 2 * modules });
  }

  // Swivel chair: a round foot, a post and a cushioned seat with a high back, arm rests and a footrest.
  // Everything that turns is in `swivel`, so the chair can spin to face the mirror.
  function swivelChair(root) {
    disc(root, charcoal, [0.9, 0.06, 0.9], [0, 0.03, 0]);
    disc(root, steel, [0.16, 0.4, 0.16], [0, 0.26, 0]);
    const swivel = new THREE.Group();
    swivel.name = 'Chair swivel';
    root.add(swivel);
    box(swivel, roseDark, [0.62, 0.1, 0.56], [0, 0.42, 0]);
    box(swivel, rose, [0.74, 0.16, 0.7], [0, 0.55, 0.02]);
    box(swivel, rose, [0.74, 1.0, 0.16], [0, 1.1, -0.32]);
    box(swivel, roseLight, [0.5, 0.26, 0.18], [0, 1.66, -0.32]);
    box(swivel, roseDark, [0.74, 0.1, 0.5], [0, 0.4, 0.62]);
    box(swivel, steel, [0.08, 0.2, 0.08], [0, 0.32, 0.42]);
    for (const side of [-1, 1]) {
      box(swivel, steel, [0.07, 0.3, 0.07], [side * 0.45, 0.72, 0.1]);
      box(swivel, white, [0.12, 0.09, 0.56], [side * 0.45, 0.88, 0.08]);
    }
    box(swivel, gold, [0.2, 0.05, 0.02], [0, 0.55, 0.38]);
    return swivel;
  }

  // Hair-wash chair: a reclined chair whose headrest rests over a basin that stands behind it (toward the
  // wall). `water` is a thin blue stream from the tap, shown while the chair is switched on.
  function washChair(root) {
    box(root, charcoal, [0.9, 0.1, 0.8], [0, 0.05, 0.38]);
    box(root, steel, [0.16, 0.34, 0.16], [0, 0.26, 0.3]);
    box(root, roseDark, [0.6, 0.1, 0.5], [0, 0.46, 0.32]);
    box(root, rose, [0.74, 0.16, 0.7], [0, 0.56, 0.34]);
    box(root, rose, [0.74, 0.9, 0.14], [0, 0.9, -0.04]).rotation.x = -0.6;
    box(root, roseLight, [0.46, 0.2, 0.14], [0, 1.2, -0.38]).rotation.x = -0.6;
    box(root, roseDark, [0.74, 0.1, 0.5], [0, 0.4, 0.78]).rotation.x = 0.3;
    for (const side of [-1, 1]) box(root, white, [0.1, 0.08, 0.5], [side * 0.45, 0.76, 0.34]);
    // Basin unit behind the headrest.
    box(root, white, [0.9, 0.62, 0.5], [0, 0.31, -0.64]);
    box(root, roseLight, [0.96, 0.06, 0.56], [0, 0.65, -0.64]);
    disc(root, white, [0.56, 0.1, 0.44], [0, 0.72, -0.62]);
    disc(root, glass, [0.42, 0.04, 0.32], [0, 0.75, -0.62]);
    box(root, rose, [0.8, 0.07, 0.04], [0, 0.45, -0.385]);
    disc(root, steel, [0.06, 0.5, 0.06], [0, 0.95, -0.86]);
    box(root, steel, [0.06, 0.06, 0.24], [0, 1.18, -0.76]);
    for (const x of [-0.12, 0.12]) disc(root, gold, [0.07, 0.07, 0.07], [x, 1.24, -0.86]);
    const water = box(root, 0x8fd3f4, [0.04, 0.4, 0.04], [0, 0.96, -0.66]);
    water.visible = false;
    return { water, glow: on => { water.visible = on; } };
  }

  // A big comb: a handle and four fat teeth, large enough to tap easily. Lies flat (origin at its middle).
  function comb(root, color, [x, y, z], turn = 0) {
    const group = new THREE.Group();
    group.name = 'Comb';
    group.position.set(x, y, z);
    group.rotation.y = turn;
    root.add(group);
    box(group, color, [0.56, 0.06, 0.14], [0, 0, 0]);
    box(group, white, [0.5, 0.07, 0.05], [0, 0.003, -0.02]);
    for (let i = 0; i < 6; i++) box(group, color, [0.045, 0.05, 0.12], [-0.25 + i * 0.1, -0.005, 0.12]);
    return group;
  }

  // Comb trolley: a wide tray on four legs with three big combs, a spray bottle and a towel on the shelf below.
  function combTrolley(root) {
    box(root, roseDark, [1.2, 0.05, 0.74], [0, 0.3, 0]);
    for (const x of [-0.52, 0.52]) for (const z of [-0.3, 0.3]) box(root, steel, [0.05, 0.6, 0.05], [x, 0.55, z]);
    box(root, white, [1.2, 0.06, 0.78], [0, 0.88, 0]);
    box(root, roseLight, [1.08, 0.02, 0.66], [0, 0.925, 0]);
    box(root, rose, [1.2, 0.05, 0.04], [0, 0.93, 0.38]);
    box(root, rose, [1.2, 0.05, 0.04], [0, 0.93, -0.38]);
    comb(root, rose, [-0.3, 0.96, 0.12], 0.2);
    comb(root, mint, [0.25, 0.96, 0.14], -0.15);
    comb(root, yellow, [-0.05, 0.96, -0.17], 0.05);
    disc(root, glass, [0.14, 0.26, 0.14], [0.45, 1.05, -0.16]);
    box(root, lilac, [0.07, 0.1, 0.07], [0.45, 1.23, -0.16]);
    box(root, white, [0.5, 0.12, 0.5], [-0.25, 0.4, 0]);
    box(root, roseLight, [0.5, 0.05, 0.5], [-0.25, 0.48, 0]);
    box(root, mint, [0.3, 0.2, 0.3], [0.3, 0.42, 0]);
    for (const x of [-0.52, 0.52]) for (const z of [-0.28, 0.28]) disc(root, charcoal, [0.12, 0.05, 0.12], [x, 0.06, z]).rotation.z = Math.PI / 2;
  }

  // The three hair styles' accessories, each large: a ribbon bow, a butterfly clip and a hair band.
  function ribbon(root, color, [x, y, z]) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    root.add(group);
    for (const side of [-1, 1]) box(group, color, [0.2, 0.22, 0.05], [side * 0.14, 0, 0]).rotation.z = side * 0.35;
    box(group, roseDark, [0.1, 0.12, 0.07], [0, 0, 0.01]);
    for (const side of [-1, 1]) box(group, color, [0.07, 0.26, 0.04], [side * 0.05, -0.2, 0]).rotation.z = side * 0.22;
    return group;
  }
  function butterflyClip(root, color, [x, y, z]) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    root.add(group);
    for (const side of [-1, 1]) {
      ball(group, color, [0.13, 0.14, 0.03], [side * 0.12, 0.07, 0]);
      ball(group, lilacDark, [0.09, 0.1, 0.03], [side * 0.1, -0.08, 0]);
    }
    box(group, charcoal, [0.05, 0.3, 0.06], [0, 0, 0.01]);
    return group;
  }
  function hairBand(root, color, [x, y, z]) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    root.add(group);
    band(group, color, [0.4, 0.4, 0.4], [0, 0, 0]);
    box(group, gold, [0.1, 0.1, 0.07], [0, 0.2, 0.01]);
    return group;
  }

  // Accessory rack: a standing board on feet with three rows of big accessories: ribbons, clips and hair bands.
  function accessoryRack(root) {
    box(root, wood, [1.5, 0.07, 0.5], [0, 0.04, 0]);
    for (const x of [-0.7, 0.7]) box(root, wood, [0.08, 1.8, 0.1], [x, 0.94, -0.12]);
    box(root, white, [1.42, 1.7, 0.05], [0, 0.95, -0.16]);
    box(root, roseLight, [1.34, 1.62, 0.02], [0, 0.95, -0.125]);
    box(root, rose, [1.5, 0.14, 0.12], [0, 1.88, -0.12]);
    [[1.52, 'ribbon'], [1.0, 'clip'], [0.48, 'band']].forEach(([y, kind]) => {
      box(root, wood, [1.34, 0.05, 0.22], [0, y - 0.22, -0.03]);
      [[-0.42, rose], [0, lilac], [0.42, yellow]].forEach(([x, color]) => {
        const place = [x, y, -0.05];
        if (kind === 'ribbon') ribbon(root, color, place);
        else if (kind === 'clip') butterflyClip(root, color, place);
        else hairBand(root, color, place);
      });
    });
  }

  function receptionDesk(root) {
    box(root, white, [2.4, 0.9, 0.7], [0, 0.45, 0]);
    box(root, roseLight, [2.4, 0.08, 0.8], [0, 0.94, 0]);
    box(root, rose, [2.3, 0.07, 0.04], [0, 0.7, 0.355]);
    drawers(root, { y: 0.32, width: 2.26, height: 0.42, z: 0.35, count: 4 });
    // Cash register at the left end, with a gold bell and a jar of hair clips.
    box(root, charcoal, [0.46, 0.14, 0.36], [-0.95, 1.05, 0]);
    box(root, steel, [0.4, 0.04, 0.3], [-0.95, 1.14, 0.02]);
    box(root, glass, [0.36, 0.2, 0.03], [-0.95, 1.3, -0.1]).rotation.x = -0.35;
    box(root, yellow, [0.14, 0.04, 0.1], [-0.9, 1.17, 0.1]);
    disc(root, gold, [0.14, 0.07, 0.14], [0.3, 1.0, 0.1]);
    disc(root, glass, [0.22, 0.26, 0.22], [1.0, 1.1, 0]);
    for (const [x, color] of [[0.95, rose], [1.05, lilac]]) ball(root, color, [0.06, 0.06, 0.06], [x, 1.2, 0]);
    box(root, rose, [0.24, 0.2, 0.04], [0.6, 1.0, -0.2]);
  }

  // A counter with a big mirror above it, joinable with the other counters (same body, height and top).
  function stylingMirror(root) {
    counterBody(root, 1);
    box(root, gold, [1.1, 1.5, 0.07], [0, 1.82, -0.32]);
    box(root, glass, [0.96, 1.36, 0.03], [0, 1.82, -0.285]);
    box(root, white, [0.3, 0.05, 0.02], [-0.2, 2.2, -0.265]).rotation.z = 0.7;
    box(root, white, [0.14, 0.05, 0.02], [-0.05, 2.0, -0.265]).rotation.z = 0.7;
    for (let i = 0; i < 5; i++) ball(root, yellow, [0.05, 0.05, 0.05], [-0.48 + i * 0.24, 2.6, -0.3]);
    for (const [x, color] of [[-0.35, rose], [0.35, lilac]]) disc(root, color, [0.14, 0.2, 0.14], [x, 1.08, 0.05]);
    box(root, white, [0.1, 0.03, 0.34], [0.05, 0.98, 0.05]);
  }

  const supplyFront = root => counterBody(root, 1);
  const supplyCorner = root => {
    box(root, white, [1.5, 0.9, 0.7], [0, 0.45, -0.35]);
    box(root, white, [0.7, 0.9, 0.75], [-0.35, 0.45, 0.375]);
    box(root, roseLight, [1.5, 0.08, 0.8], [0, 0.94, -0.35]);
    box(root, roseLight, [0.8, 0.08, 0.7], [-0.35, 0.94, 0.4]);
  };

  function towelShelf(root) {
    for (const x of [-0.66, 0.66]) box(root, wood, [0.07, 1.75, 0.5], [x, 0.875, 0]);
    box(root, wood, [1.4, 0.07, 0.5], [0, 0.04, 0]);
    box(root, wood, [1.4, 0.07, 0.5], [0, 1.75, 0]);
    box(root, wood, [1.32, 1.7, 0.04], [0, 0.88, -0.23]);
    for (const y of [0.6, 1.15]) box(root, wood, [1.32, 0.05, 0.5], [0, y, 0]);
    // Folded towels, tissue boxes and a basket of bottles.
    [[-0.4, 0.04, white], [-0.4, 0.2, roseLight], [0.05, 0.04, rose], [0.05, 0.19, mint], [0.45, 0.04, yellow]].forEach(([x, y, color]) =>
      box(root, color, [0.34, 0.13, 0.36], [x, 0.1 + y, 0]));
    for (const x of [-0.4, 0.1]) box(root, white, [0.3, 0.2, 0.22], [x, 0.7, 0]), box(root, rose, [0.2, 0.02, 0.02], [x, 0.76, 0.12]);
    box(root, wood, [0.4, 0.2, 0.34], [0.45, 0.7, 0]);
    [[-0.45, rose], [-0.15, mint], [0.2, lilac], [0.5, yellow]].forEach(([x, color]) => disc(root, color, [0.2, 0.3, 0.2], [x, 1.33, 0]));
    box(root, white, [0.4, 0.22, 0.3], [0.0, 1.89, 0]);
  }

  // A standing hair dryer: a round foot, a tall post and a big dome hood on an arm.
  function dryerStand(root) {
    disc(root, charcoal, [0.8, 0.06, 0.8], [0, 0.03, 0]);
    disc(root, steel, [0.1, 1.6, 0.1], [0, 0.85, -0.05]);
    box(root, steel, [0.08, 0.08, 0.5], [0, 1.62, 0.18]);
    ball(root, lilac, [0.46, 0.38, 0.46], [0, 1.5, 0.4]);
    disc(root, lilacDark, [0.58, 0.08, 0.58], [0, 1.3, 0.4]);
    disc(root, white, [0.3, 0.04, 0.3], [0, 1.27, 0.4]);
    box(root, rose, [0.2, 0.12, 0.06], [0, 1.62, 0.7]);
  }

  // A bench with three seats (or two on the low child version).
  function bench(root, { seats = 3, long = 2.0, seatHeight = 0.46, colors = [rose, lilac, mint] } = {}) {
    for (const x of [-long / 2 + 0.08, long / 2 - 0.08]) for (const z of [-0.2, 0.2]) box(root, steel, [0.06, seatHeight - 0.06, 0.06], [x, (seatHeight - 0.06) / 2, z]);
    box(root, roseDark, [long, 0.1, 0.55], [0, seatHeight - 0.05, 0.04]);
    box(root, rose, [long, seatHeight * 0.9, 0.08], [0, seatHeight + 0.2, -0.24]);
    const slot = long / seats;
    for (let i = 0; i < seats; i++) box(root, colors[i % colors.length], [slot - 0.1, 0.09, 0.46], [-long / 2 + slot * (i + 0.5), seatHeight + 0.04, 0.05]);
  }

  // Same can as the Burger Shop: a body that widens toward the top, bands, a foot pedal and a domed lid that
  // hinges at the back edge (`lid` is returned so a later service can swing it).
  const canBody = new THREE.CylinderGeometry(0.3, 0.24, 0.8, 18);
  function trashBin(root) {
    kit.mesh(canBody, kit.matte(steel), 0, 0.4, 0, 1, 1, 1, root);
    disc(root, charcoal, [0.5, 0.04, 0.5], [0, 0.02, 0]);
    disc(root, rose, [0.55, 0.05, 0.55], [0, 0.3, 0]);
    disc(root, rose, [0.59, 0.05, 0.59], [0, 0.6, 0]);
    disc(root, charcoal, [0.64, 0.06, 0.64], [0, 0.81, 0]);
    box(root, charcoal, [0.22, 0.04, 0.12], [0, 0.04, 0.3]);
    box(root, charcoal, [0.12, 0.1, 0.05], [0, 0.78, -0.31]);
    const lid = new THREE.Group();
    lid.name = 'Trash lid';
    lid.position.set(0, 0.84, -0.31);
    root.add(lid);
    disc(lid, rose, [0.68, 0.06, 0.68], [0, 0.0, 0.31]);
    disc(lid, rose, [0.5, 0.06, 0.5], [0, 0.06, 0.31]);
    disc(lid, charcoal, [0.3, 0.05, 0.3], [0, 0.11, 0.31]);
    box(lid, charcoal, [0.24, 0.04, 0.07], [0, 0.17, 0.31]);
    return lid;
  }

  function doorMat(root) {
    box(root, charcoal, [1.1, 0.025, 1.6], [0, 0.0125, 0]);
    box(root, rose, [0.94, 0.03, 1.44], [0, 0.015, 0]);
    for (const z of [-0.45, 0, 0.45]) box(root, cream, [0.7, 0.032, 0.12], [0, 0.017, z]);
  }

  // A potted plant whose leaves sit in `leaves` (origin at the soil): the scene spins and stretches it on tap.
  function plant(root) {
    disc(root, lilacDark, [0.5, 0.4, 0.5], [0, 0.2, 0]);
    disc(root, 0x6b4a33, [0.44, 0.04, 0.44], [0, 0.4, 0]);
    const leaves = new THREE.Group();
    leaves.name = 'Plant leaves';
    leaves.position.y = 0.4;
    root.add(leaves);
    box(leaves, 0x4f8a45, [0.05, 0.3, 0.05], [0, 0.15, 0]);
    for (const [x, y, z, h, tilt] of [[0, 0.35, 0, 0.7, 0], [-0.14, 0.3, 0.05, 0.6, 0.45], [0.14, 0.3, -0.03, 0.6, -0.45], [0.03, 0.26, 0.14, 0.5, 0.3]])
      ball(leaves, 0x6fae62, [0.14, h / 2, 0.14], [x, y, z]).rotation.z = tilt;
    ball(leaves, rose, [0.1, 0.1, 0.1], [0, 0.72, 0]);
    return leaves;
  }

  function magazineRack(root) {
    box(root, wood, [0.8, 0.06, 0.4], [0, 0.03, 0]);
    box(root, wood, [0.8, 0.5, 0.05], [0, 0.3, -0.17]);
    for (const x of [-0.38, 0.38]) box(root, wood, [0.05, 0.5, 0.4], [x, 0.28, 0]);
    box(root, wood, [0.8, 0.2, 0.05], [0, 0.13, 0.18]);
    [[-0.25, rose], [0, lilac], [0.25, mint]].forEach(([x, color]) => {
      box(root, color, [0.2, 0.4, 0.03], [x, 0.38, -0.05]).rotation.x = -0.18;
      box(root, white, [0.12, 0.1, 0.01], [x, 0.44, -0.03]).rotation.x = -0.18;
    });
  }

  return { box, disc, ball, comb, ribbon, butterflyClip, hairBand, swivelChair, washChair, combTrolley, accessoryRack, receptionDesk, stylingMirror,
    supplyFront, supplyCorner, towelShelf, dryerStand, bench, trashBin, doorMat, plant, magazineRack };
}
