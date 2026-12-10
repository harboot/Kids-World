import { createFurniturePlacement } from '../../core/room/furniture-placement.js';
import { createKitchenCabinetSnaps } from '../../core/room/cabinet-snaps.js';
import { createSceneKit } from '../../core/scene-kit.js';
import { salon, salonLayout } from './beauty-salon-layout.js';
import { createSalonModels } from './beauty-salon-models.js';
import { createSalonItems } from './beauty-salon-items.js';
import { beautySalonConfig } from './beauty-salon-config.js';

const plantSeconds = 1.6, swivelSpeed = beautySalonConfig.swivelSpeed;

// Beauty Salon furniture. Models face +Z at turn 0 (the FRONT carries drawers), `turn` starts a piece facing
// another side, and footprints are half extents of the unrotated model. The two swivel chairs face the camera
// with a styling mirror counter behind each, so there is room between chair and mirror for a hairdresser and an
// assistant. Order below is the order of the box (and of test view placement): big pieces first.
export function createBeautySalonFurniture(THREE, options) {
  // Dropped near either back corner, a supply cabinet becomes a corner (L) piece without drawers.
  const cornerX = salonLayout.width / 2 - 0.1 - 0.75, cornerZ = -salonLayout.depth / 2 + 0.1 + 0.75;
  const snaps = createKitchenCabinetSnaps(THREE, { roomCorners: [
    { x: -cornerX, z: cornerZ, turn: 0 }, { x: cornerX, z: cornerZ, turn: 3 },
  ] });
  let useHandler = null;
  const { item, complete } = createFurniturePlacement(THREE, { ...options, onUse: station => useHandler?.(station) || options.onUse?.(station), dropSnaps: snaps.candidates });
  const kit = createSceneKit(THREE, options.scene, { flatShading: true });
  const models = createSalonModels(THREE, kit);
  const reduced = () => options.reducedMotion?.() ?? false;

  // Swivel chairs turn the seat around to face the mirror (and back to the camera). A tap is handled by the visit
  // module (see setUseHandler), which calls `setSwivel`; the chair has no toggle of its own.
  const swivels = [], swivelById = new Map();
  const chair = (id, name, x) => item(id, name, [x, -0.9], [0.5, 0.5], root => {
    const state = { swivel: models.swivelChair(root), target: 0 };
    swivels.push(state);
    swivelById.set(id, state);
  });
  chair('swivel-chair-a', 'Swivel Chair A', -2.4);
  chair('swivel-chair-b', 'Swivel Chair B', 2.4);

  item('reception-desk', 'Reception Desk', [-5.3, 0.0], [1.2, 0.4], models.receptionDesk, { turn: 1 });
  item('styling-mirror-a', 'Styling Mirror A', [-2.4, -3.1], [0.6, 0.4], models.stylingMirror);
  item('styling-mirror-b', 'Styling Mirror B', [2.4, -3.1], [0.6, 0.4], models.stylingMirror);
  // The wash basin chair: a tap turns the tap water on and off.
  item('wash-chair', 'Hair Wash Basin Chair', [0, -2.5], [0.55, 0.9], root => models.washChair(root).glow, { turn: 1 });
  item('comb-trolley', 'Comb Trolley', [0, 0.3], [0.6, 0.4], models.combTrolley);
  item('accessory-rack', 'Accessory Rack', [4.75, -0.9], [0.75, 0.3], models.accessoryRack);

  // Joinable supply cabinets, like the other shops' cabinets (they snap to each other and to the counters);
  // next to a back corner one becomes an L piece without drawers.
  const armEnds = { halfWidth: 0.6, a: [0.75, -0.35], b: [-0.35, 0.75] };
  function cabinet(id, name, home, options) {
    let show = () => {};
    item(id, name, home, [0.6, 0.4], root => {
      const straight = new THREE.Group(), corner = new THREE.Group();
      root.add(straight, corner);
      models.supplyFront(straight);
      models.supplyCorner(corner);
      corner.visible = false;
      show = shape => {
        straight.visible = shape !== 'corner';
        corner.visible = shape === 'corner';
        snaps.setShape(root.parent, shape);
      };
    }, { shapes: { corner: [0.75, 0.75] }, onShape: shape => show(shape), ...options });
  }
  cabinet('supply-cabinet-a', 'Supply Cabinet A', [-cornerX, cornerZ], { shape: 'corner' });
  cabinet('supply-cabinet-b', 'Supply Cabinet B', [cornerX, cornerZ], { shape: 'corner', turn: 3 });
  item('towel-shelf', 'Towel Shelf', [-3.9, -3.2], [0.7, 0.3], models.towelShelf);
  item('dryer-stand', 'Hair Dryer Stand', [-4.3, -1.2], [0.4, 0.5], models.dryerStand);

  item('bench-a', 'Waiting Bench A', [-1.9, 2.6], [1.0, 0.35], root => models.bench(root));
  item('bench-b', 'Waiting Bench B', [1.4, 2.6], [1.0, 0.35], root => models.bench(root));
  item('child-seat', 'Child Seat', [4.3, 2.6], [0.5, 0.3], root =>
    models.bench(root, { seats: 2, long: 1.0, seatHeight: 0.3, colors: [salon.yellow, salon.mint] }));
  item('magazine-rack', 'Magazine Rack', [-0.2, 2.85], [0.4, 0.2], models.magazineRack);
  // The lid hinges at the back edge so a later service can swing it open.
  let lid = null;
  item('trash-bin', 'Trash Bin', [-5.9, 3.1], [0.34, 0.34], root => { lid = models.trashBin(root); });
  // The plant spins and stretches up when tapped, and spins back down when tapped again.
  const plants = [];
  item('plant', 'Small Plant', [5.85, 2.8], [0.3, 0.3], root => {
    const state = { leaves: models.plant(root), target: 0, grow: 0 };
    plants.push(state);
    return on => { state.target = on ? 1 : 0; if (reduced()) state.grow = state.target; };
  });
  item('floor-mat', 'Entrance Mat', [-5.5, 2.0], [0.55, 0.8], models.doorMat, { solid: false, shadow: false });

  const furniture = complete();
  const hosts = new Map(furniture.stations.map(station => [station.id, station]));
  const items = createSalonItems(THREE, { kit, models, hosts, template: options.template });
  // Every counter piece has the same height, depth and top; widths are 1.2 modules (half width = port distance).
  const modules = { 'reception-desk': 1.2, 'styling-mirror-a': 0.6, 'styling-mirror-b': 0.6 };
  for (const station of furniture.stations) {
    const { id, object } = station;
    if (id.startsWith('supply-cabinet-')) {
      snaps.registerMorph(object, armEnds);
      snaps.setShape(object, station.shape);
    } else if (modules[id]) snaps.registerStraight(object, modules[id]);
  }
  return {
    ...furniture,
    trashLid: () => lid,
    items: items.items,
    tapTargets: [...furniture.tapTargets, ...items.tapTargets],
    makeAccessory: items.makeAccessory,
    makeComb: items.makeComb,
    rackSpot: items.rackSpot,
    // Swivel chairs: `on` turns the seat to the mirror; `swivelAngle` is how far it has turned (radians).
    setSwivel(id, on) {
      const state = swivelById.get(id);
      if (!state) return;
      state.target = on ? Math.PI : 0;
      if (reduced()) state.swivel.rotation.y = state.target;
    },
    swivelOn: id => (swivelById.get(id)?.target ?? 0) > 0,
    swivelAngle: id => swivelById.get(id)?.swivel.rotation.y ?? 0,
    setUseHandler(fn) { useHandler = fn; },
    update(dt) {
      furniture.update(dt);
      for (const state of plants) {
        state.grow += Math.sign(state.target - state.grow) * Math.min(Math.abs(state.target - state.grow), dt / plantSeconds);
        const eased = state.grow * state.grow * (3 - 2 * state.grow);
        state.leaves.scale.set(1 + 0.3 * eased, 1 + 2.2 * eased, 1 + 0.3 * eased);
        state.leaves.rotation.y = eased * Math.PI * 4;
      }
      for (const state of swivels) {
        const y = state.swivel.rotation.y, step = Math.min(Math.abs(state.target - y), swivelSpeed * dt);
        state.swivel.rotation.y = y + Math.sign(state.target - y) * step;
      }
    },
  };
}
