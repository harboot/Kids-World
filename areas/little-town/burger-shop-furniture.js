import { createFurniturePlacement } from '../../core/room/furniture-placement.js';
import { createKitchenCabinetSnaps } from '../../core/room/cabinet-snaps.js';
import { createSceneKit } from '../../core/scene-kit.js';
import { burgerLayout } from './burger-shop-layout.js';
import { createBurgerShopProduction } from './burger-shop-production.js';

const red = 0xd1503f, mustard = 0xe8b84a, cream = 0xf6e6c8, steel = 0xb9c2c8, charcoal = 0x3d3a3f;
const wood = 0xb88455, tomato = 0xd9402f, leaf = 0x76a85a, drawerRed = 0xe36a56, drawerSteel = 0xd6dde1;

// Burger Shop furniture. Models face +Z at turn 0 (the FRONT carries drawers and handles; the
// back is plain), and `turn` starts a piece facing another side. Footprints are half extents of
// the unrotated model. Counters keep both long sides free for visitors (front) and staff (back).
export function createBurgerShopFurniture(THREE, options) {
  // Dropped near either back corner, a joinable cabinet becomes a corner (L) piece without drawers.
  const cornerX = burgerLayout.width / 2 - 0.1 - 0.75, cornerZ = -burgerLayout.depth / 2 + 0.1 + 0.75;
  const snaps = createKitchenCabinetSnaps(THREE, { roomCorners: [
    { x: -cornerX, z: cornerZ, turn: 0 }, { x: cornerX, z: cornerZ, turn: 3 },
  ] });
  let production = null;
  // Tapping the grill or the drink machine makes food (see burger-shop-production.js); other taps go on.
  const onUse = station => production?.use(station) || options.onUse?.(station);
  const { item, complete } = createFurniturePlacement(THREE, { ...options, onUse, dropSnaps: snaps.candidates });
  const kit = createSceneKit(THREE, options.scene, { flatShading: true });
  const cylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 16);
  const box = (root, color, size, position) => kit.mesh(kit.box, kit.matte(color), ...position, ...size, root);
  const disc = (root, color, size, position) => kit.mesh(cylinder, kit.matte(color), ...position, ...size, root);

  // A row of drawer fronts with handles on the +Z face of a body whose front plane is at `z`.
  function drawers(root, { x = 0, y, width, height, z, count, face = drawerRed, handle = cream }) {
    const slot = width / count;
    for (let i = 0; i < count; i++) {
      const cx = x - width / 2 + slot * (i + 0.5);
      box(root, face, [slot - 0.05, height, 0.04], [cx, y, z + 0.02]);
      box(root, handle, [Math.min(0.26, slot * 0.5), 0.035, 0.05], [cx, y + height * 0.28, z + 0.06]);
    }
  }

  item('cashier', 'Cashier Counter', [-5.2, -0.4], [0.75, 0.43], root => {
    box(root, red, [1.5, 0.82, 0.7], [0, 0.41, 0]);
    box(root, cream, [1.6, 0.08, 0.8], [0, 0.86, 0]);
    box(root, mustard, [1.4, 0.07, 0.04], [0, 0.66, 0.355]);
    drawers(root, { y: 0.3, width: 1.36, height: 0.4, z: 0.35, count: 3 });
    box(root, charcoal, [0.42, 0.14, 0.34], [-0.25, 0.97, 0]);
    box(root, 0x7fb6c4, [0.34, 0.16, 0.03], [-0.25, 1.14, -0.04]).rotation.x = -0.35;
    box(root, steel, [0.26, 0.05, 0.22], [0.3, 0.915, 0.05]);
    disc(root, mustard, [0.12, 0.05, 0.12], [0.45, 0.94, -0.2]);
    box(root, 0xf3f0ea, [0.22, 0.08, 0.16], [0.5, 0.94, 0.15]);
  }, { turn: 1 });

  item('grill-prep', 'Grill and Prep Table', [4.4, -3.0], [1.1, 0.48], root => {
    box(root, steel, [2.2, 0.86, 0.8], [0, 0.43, 0]);
    drawers(root, { y: 0.4, width: 2.1, height: 0.5, z: 0.4, count: 4, face: drawerSteel, handle: charcoal });
    box(root, charcoal, [1.05, 0.12, 0.7], [-0.52, 0.92, 0]);
    for (let i = -3; i <= 3; i++) box(root, 0x1f1d20, [0.04, 0.03, 0.62], [-0.52 + i * 0.14, 0.99, 0]);
    box(root, 0x6b3f2a, [0.26, 0.05, 0.26], [-0.75, 1.03, 0.03]);
    box(root, 0x6b3f2a, [0.26, 0.05, 0.26], [-0.4, 1.03, -0.05]);
    box(root, wood, [0.7, 0.05, 0.5], [0.62, 0.9, 0.04]);
    disc(root, tomato, [0.2, 0.08, 0.2], [0.47, 0.96, 0.08]);
    disc(root, leaf, [0.22, 0.05, 0.22], [0.76, 0.95, 0.05]);
    box(root, charcoal, [1.2, 0.1, 0.45], [-0.52, 1.7, -0.18]);
    box(root, steel, [0.14, 0.7, 0.14], [-0.52, 1.3, -0.3]);
  });

  item('serving-counter', 'Serving Counter', [3.9, -0.7], [1.2, 0.43], root => {
    box(root, red, [2.4, 0.9, 0.7], [0, 0.45, 0]);
    box(root, cream, [2.4, 0.08, 0.8], [0, 0.94, 0]);
    box(root, mustard, [2.3, 0.07, 0.04], [0, 0.7, 0.355]);
    drawers(root, { y: 0.32, width: 2.26, height: 0.42, z: 0.35, count: 4 });
    // Three clear serving slots (round plates with a red ring); burgers made by the grill land here.
    for (const x of [-0.8, 0, 0.8]) {
      disc(root, cream, [0.62, 0.014, 0.62], [x, 0.99, 0.04]);
      disc(root, red, [0.5, 0.02, 0.5], [x, 0.994, 0.04]);
      disc(root, 0xf3f0ea, [0.42, 0.024, 0.42], [x, 0.997, 0.04]);
    }
  });

  item('fries-station', 'Fries Station', [1.7, -3.05], [0.6, 0.43], root => {
    box(root, steel, [1.2, 0.86, 0.7], [0, 0.43, 0]);
    drawers(root, { y: 0.4, width: 1.12, height: 0.5, z: 0.35, count: 2, face: drawerSteel, handle: charcoal });
    box(root, charcoal, [1.1, 0.1, 0.6], [0, 0.91, 0]);
    for (const x of [-0.27, 0.27]) {
      box(root, 0x1f1d20, [0.4, 0.06, 0.34], [x, 0.99, 0.02]);
      box(root, 0xf3c94a, [0.3, 0.1, 0.22], [x, 1.05, 0.02]);
      box(root, charcoal, [0.05, 0.05, 0.3], [x, 1.0, 0.3]);
    }
    box(root, red, [1.1, 0.5, 0.1], [0, 1.2, -0.3]);
    box(root, cream, [0.5, 0.12, 0.02], [0, 1.25, -0.24]);
  });

  item('drink-machine', 'Drink Machine', [-3.15, -3.0], [0.45, 0.49], root => {
    box(root, red, [0.9, 1.5, 0.8], [0, 0.75, 0]);
    box(root, cream, [0.8, 0.5, 0.03], [0, 1.2, 0.4]);
    for (const [x, color] of [[-0.25, tomato], [0, mustard], [0.25, leaf]]) {
      box(root, color, [0.18, 0.3, 0.03], [x, 1.2, 0.43]);
      box(root, charcoal, [0.06, 0.12, 0.08], [x, 0.84, 0.3]);
    }
    box(root, charcoal, [0.74, 0.04, 0.4], [0, 0.66, 0.26]);
    disc(root, 0xe9e3d3, [0.17, 0.2, 0.17], [0, 0.78, 0.26]);
    drawers(root, { y: 0.3, width: 0.82, height: 0.32, z: 0.4, count: 1, face: drawerRed, handle: cream });
    box(root, mustard, [0.9, 0.12, 0.8], [0, 1.56, 0]);
  });

  item('condiment-stand', 'Condiment Stand', [-1.75, -3.05], [0.5, 0.43], root => {
    box(root, wood, [1.0, 0.8, 0.7], [0, 0.4, 0]);
    drawers(root, { y: 0.4, width: 0.94, height: 0.5, z: 0.35, count: 2, face: 0xd49d68, handle: cream });
    box(root, cream, [1.08, 0.07, 0.78], [0, 0.835, 0]);
    for (const [x, color] of [[-0.3, tomato], [-0.12, mustard]]) {
      disc(root, color, [0.13, 0.26, 0.13], [x, 1.0, -0.02]);
      disc(root, cream, [0.06, 0.06, 0.06], [x, 1.16, -0.02]);
    }
    box(root, 0xf3f0ea, [0.24, 0.26, 0.18], [0.3, 1.0, -0.05]);
    box(root, red, [0.2, 0.03, 0.14], [0.3, 1.14, -0.05]);
    box(root, charcoal, [0.18, 0.05, 0.06], [0.3, 0.88, 0.2]);
  });

  // Joinable kitchen cabinets: the same red, drawered body and cream worktop as the serving counter
  // (they snap to each other and to it), with an empty top; the long fries cabinet is a separate piece. Next to a back corner one becomes an L
  // piece without drawers. Footprints are 1.2 wide (ports at +-0.6) and 0.8 deep.
  const armEnds = { halfWidth: 0.6, a: [0.75, -0.35], b: [-0.35, 0.75] };
  // Round coasters for the three drinks (cabinet B holds them; see the production module).
  const coasters = (root, spots) => {
    for (const [x, z] of spots) {
      disc(root, cream, [0.34, 0.014, 0.34], [x, 0.987, z]);
      disc(root, red, [0.28, 0.02, 0.28], [x, 0.991, z]);
      disc(root, 0xf3f0ea, [0.23, 0.024, 0.23], [x, 0.994, z]);
    }
  };
  const straightCabinet = (root, withCoasters) => {
    box(root, red, [1.2, 0.9, 0.7], [0, 0.45, 0]);
    box(root, cream, [1.2, 0.08, 0.8], [0, 0.94, 0]);
    if (withCoasters) coasters(root, [[-0.4, 0.04], [0, 0.04], [0.4, 0.04]]);
    box(root, mustard, [1.1, 0.07, 0.04], [0, 0.7, 0.355]);
    drawers(root, { y: 0.32, width: 1.14, height: 0.42, z: 0.35, count: 2 });
  };
  const cornerCabinet = (root, withCoasters) => {
    box(root, red, [1.5, 0.9, 0.7], [0, 0.45, -0.35]);
    box(root, red, [0.7, 0.9, 0.75], [-0.35, 0.45, 0.375]);
    box(root, cream, [1.5, 0.08, 0.8], [0, 0.94, -0.35]);
    box(root, cream, [0.8, 0.08, 0.7], [-0.35, 0.94, 0.4]);
    if (withCoasters) coasters(root, [[-0.5, -0.35], [0, -0.35], [0.5, -0.35]]);
  };
  function cabinet(id, name, home, options = {}) {
    let show = () => {};
    item(id, name, home, [0.6, 0.4], root => {
      const straight = new THREE.Group(), corner = new THREE.Group();
      root.add(straight, corner);
      straightCabinet(straight, options.drinks);
      cornerCabinet(corner, options.drinks);
      corner.visible = false;
      show = shape => {
        straight.visible = shape !== 'corner';
        corner.visible = shape === 'corner';
        snaps.setShape(root.parent, shape);
      };
    }, { shapes: { corner: [0.75, 0.75] }, onShape: shape => show(shape), ...options, drinks: undefined });
  }
  cabinet('kitchen-cabinet-a', 'Kitchen Cabinet A', [-cornerX, cornerZ], { shape: 'corner' });
  // Cabinet B is the drink counter: its top carries the three drinks, with the drink machine beside it.
  cabinet('kitchen-cabinet-b', 'Kitchen Cabinet B', [-4.3, -3.1], { drinks: true });

  // One long cabinet for the fries: the serving counter's red body and cream top with four drawers
  // (it joins the counter) and three round red plates, one per fries serving, like the burger plates.
  item('fries-cabinet', 'Fries Cabinet', [1.5, -0.7], [1.2, 0.43], root => {
    box(root, red, [2.4, 0.9, 0.7], [0, 0.45, 0]);
    box(root, cream, [2.4, 0.08, 0.8], [0, 0.94, 0]);
    box(root, mustard, [2.3, 0.07, 0.04], [0, 0.7, 0.355]);
    drawers(root, { y: 0.32, width: 2.26, height: 0.42, z: 0.35, count: 4 });
    for (const x of [-0.8, 0, 0.8]) {
      disc(root, cream, [0.62, 0.014, 0.62], [x, 0.99, 0.04]);
      disc(root, red, [0.5, 0.02, 0.5], [x, 0.994, 0.04]);
      disc(root, 0xf3f0ea, [0.42, 0.024, 0.42], [x, 0.997, 0.04]);
    }
  });

  const diningSet = root => {
    disc(root, steel, [0.1, 0.62, 0.1], [0, 0.31, 0]);
    disc(root, steel, [0.55, 0.05, 0.55], [0, 0.03, 0]);
    disc(root, cream, [0.95, 0.07, 0.95], [0, 0.66, 0]);
    disc(root, red, [0.8, 0.02, 0.8], [0, 0.7, 0]);
    for (const side of [-1, 1]) {
      const x = side * 0.78;
      box(root, mustard, [0.44, 0.07, 0.44], [x, 0.4, 0]);
      for (const dx of [-0.17, 0.17]) for (const dz of [-0.17, 0.17]) box(root, charcoal, [0.05, 0.38, 0.05], [x + dx, 0.19, dz]);
      box(root, mustard, [0.06, 0.36, 0.44], [x + side * 0.19, 0.6, 0]);
    }
  };
  item('table-set-a', 'Table and Chairs A', [-2.6, 1.4], [0.99, 0.5], diningSet);
  item('table-set-b', 'Table and Chairs B', [0.9, 1.6], [0.99, 0.5], diningSet);
  item('table-set-c', 'Table and Chairs C', [-1.5, -1.1], [0.99, 0.5], diningSet);
  item('table-set-d', 'Table and Chairs D', [3.4, 1.8], [0.99, 0.5], diningSet);

  item('stool-pair', 'Counter Stools', [6.1, 2.2], [0.25, 0.55], root => {
    for (const z of [-0.3, 0.3]) {
      disc(root, steel, [0.07, 0.6, 0.07], [0, 0.3, z]);
      disc(root, charcoal, [0.38, 0.04, 0.38], [0, 0.03, z]);
      disc(root, red, [0.42, 0.1, 0.42], [0, 0.65, z]);
    }
  });

  // A proper can: a body that widens toward the top, red bands, a rim, a foot pedal and a domed lid with a
  // handle that hinges at the back edge (the visitors module swings it open, see burger-shop-visitors.js).
  const canBody = new THREE.CylinderGeometry(0.3, 0.24, 0.8, 18);
  item('trash-bin', 'Trash Bin', [-5.9, 3.1], [0.34, 0.34], root => {
    kit.mesh(canBody, kit.matte(steel), 0, 0.4, 0, 1, 1, 1, root);
    disc(root, charcoal, [0.5, 0.04, 0.5], [0, 0.02, 0]);
    disc(root, red, [0.55, 0.05, 0.55], [0, 0.3, 0]);
    disc(root, red, [0.59, 0.05, 0.59], [0, 0.6, 0]);
    disc(root, charcoal, [0.64, 0.06, 0.64], [0, 0.81, 0]);
    box(root, charcoal, [0.22, 0.04, 0.12], [0, 0.04, 0.3]);
    box(root, charcoal, [0.12, 0.1, 0.05], [0, 0.78, -0.31]);
    const lid = new THREE.Group();
    lid.name = 'Trash lid';
    lid.position.set(0, 0.84, -0.31);
    root.add(lid);
    disc(lid, red, [0.68, 0.06, 0.68], [0, 0.0, 0.31]);
    disc(lid, red, [0.5, 0.06, 0.5], [0, 0.06, 0.31]);
    disc(lid, charcoal, [0.3, 0.05, 0.3], [0, 0.11, 0.31]);
    box(lid, charcoal, [0.24, 0.04, 0.07], [0, 0.17, 0.31]);
  });

  item('floor-mat', 'Entrance Mat', [-5.5, 2.0], [0.55, 0.8], root => {
    box(root, charcoal, [1.1, 0.025, 1.6], [0, 0.0125, 0]);
    box(root, red, [0.94, 0.03, 1.44], [0, 0.015, 0]);
    for (const z of [-0.45, 0, 0.45]) box(root, cream, [0.7, 0.032, 0.12], [0, 0.017, z]);
  }, { solid: false, shadow: false });

  const furniture = complete();
  production = createBurgerShopProduction(THREE, { scene: options.scene, kit, stations: furniture.stations, template: options.template, reducedMotion: options.reducedMotion, audio: options.audio });
  const widths = { 'serving-counter': 1.2, 'fries-cabinet': 1.2 };
  for (const station of furniture.stations) {
    const { id, object } = station;
    if (id.startsWith('kitchen-cabinet-')) {
      snaps.registerMorph(object, armEnds);
      snaps.setShape(object, station.shape);
    } else if (widths[id]) snaps.registerStraight(object, widths[id]);
  }
  return {
    ...furniture,
    production,
    tapTargets: [...furniture.tapTargets, ...production.tapTargets],
    update(dt) { furniture.update(dt); production.update(dt); },
    captureState: () => [...furniture.captureState(), ...production.captureState()],
    restoreState(active = []) { furniture.restoreState(active); production.restoreState(active); },
  };
}
