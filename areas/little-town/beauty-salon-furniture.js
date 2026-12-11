import { createFurniturePlacement } from '../../core/room/furniture-placement.js';
import { createKitchenCabinetSnaps } from '../../core/room/cabinet-snaps.js';
import { createSceneKit } from '../../core/scene-kit.js';
import { salon, salonLayout } from './beauty-salon-layout.js';
import { createSalonModels } from './beauty-salon-models.js';
import { createSalonItems } from './beauty-salon-items.js';
import { beautySalonConfig } from './beauty-salon-config.js';

const plantSeconds = 1.6, swivelSpeed = beautySalonConfig.swivelSpeed;

// Beauty Salon furniture. Models face +Z at turn 0 (the FRONT carries drawers), `turn` starts a piece facing
// another side, and footprints are half extents of the unrotated model. The two styling sets (table with mirror + swivel chair)
// face the camera. Order below is the order of the box (and of test view placement): big pieces first.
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

  // Each styling set is ONE piece: a dressing table with its mirror standing on it (so it needs no wall) and a swivel
  // chair in front. A tap is handled by the visit module (see setUseHandler), which calls `setSwivel` to turn the seat
  // to the mirror; the chair has no toggle of its own. The set's id is also the id of the chair seat.
  const swivels = [], swivelById = new Map();
  const setZ = -salonLayout.depth / 2 + 0.1 + 1.3, tableZ = -0.95, chairZ = 0.4;
  const stylingSet = (id, name, x) => item(id, name, [x, setZ], [0.65, 1.3], root => {
    const table = new THREE.Group(), seat = new THREE.Group();
    table.position.z = tableZ;
    seat.position.z = chairZ;
    root.add(table, seat);
    models.vanityTable(table);
    const state = { swivel: models.swivelChair(seat), target: 0 };
    swivels.push(state);
    swivelById.set(id, state);
  });
  stylingSet('styling-set-a', 'Styling Set A', -2.4);
  stylingSet('styling-set-b', 'Styling Set B', 2.4);

  item('reception-desk', 'Reception Desk', [-5.3, 0.0], [1.2, 0.4], models.receptionDesk, { turn: 1 });
  // The wash basin chair: a tap turns the tap water on and off.
  item('wash-chair', 'Hair Wash Basin Chair', [0, -2.5], [0.55, 0.9], root => models.washChair(root).glow, { turn: 1 });
  item('comb-trolley', 'Comb Trolley', [0, 0.3], [0.6, 0.4], models.combTrolley);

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
  const items = createSalonItems(THREE, { models });
  // The reception desk is a joinable counter piece (half width = port distance).
  const modules = { 'reception-desk': 1.2 };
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
    makeAccessory: items.makeAccessory,
    makeComb: items.makeComb,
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
