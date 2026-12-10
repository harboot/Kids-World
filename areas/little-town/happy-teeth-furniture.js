import { happyTeethConfig } from './happy-teeth-config.js';
import { createFurniturePlacement } from '../../core/room/furniture-placement.js';
import { createKitchenCabinetSnaps } from '../../core/room/cabinet-snaps.js';
import { createSceneKit } from '../../core/scene-kit.js';
import { teeth, teethLayout } from './happy-teeth-layout.js';
import { createTeethModels } from './happy-teeth-models.js';
import { createTeethItems } from './happy-teeth-items.js';
import { createToothPlaque } from './happy-teeth-plaque.js';

const chairLift = happyTeethConfig.chairLift, liftSpeed = happyTeethConfig.chairSpeed, plantSeconds = 1.6;

// Happy Teeth furniture. Models face +Z at turn 0 (the FRONT carries drawers), `turn` starts a piece facing
// another side, and footprints are half extents of the unrotated model. The two exam chairs face the camera
// with the head end toward the back wall, so there is room behind each for a doctor and an assistant.
// Order below is the order of the box (and of test view placement): big pieces first.
export function createHappyTeethFurniture(THREE, options) {
  // Dropped near either back corner, a supply cabinet becomes a corner (L) piece without drawers.
  const cornerX = teethLayout.width / 2 - 0.1 - 0.75, cornerZ = -teethLayout.depth / 2 + 0.1 + 0.75;
  const snaps = createKitchenCabinetSnaps(THREE, { roomCorners: [
    { x: -cornerX, z: cornerZ, turn: 0 }, { x: cornerX, z: cornerZ, turn: 3 },
  ] });
  let useHandler = null;
  const { item, complete } = createFurniturePlacement(THREE, { ...options, onUse: station => useHandler?.(station) || options.onUse?.(station), dropSnaps: snaps.candidates });
  const kit = createSceneKit(THREE, options.scene, { flatShading: true });
  const models = createTeethModels(THREE, kit);
  const reduced = () => options.reducedMotion?.() ?? false;

  // Exam chairs: a tap raises the seat slowly (and lowers it again).
  const lifts = [], liftById = new Map();
  const chair = (id, name, x) => item(id, name, [x, 0.0], [0.55, 0.95], root => {
    const { lift, glow } = models.examChair(root);
    const state = { lift, target: 0 };
    lifts.push(state);
    liftById.set(id, state);
    // Raising the chair lights its lamp; lowering it puts the lamp out.
    return on => {
      state.target = on ? chairLift : 0; glow(on); if (reduced()) state.lift.position.y = state.target;
      options.audio?.play('lamp', root);
      options.audio?.play(on ? 'chair-up' : 'chair-down', root);
    };
  });
  chair('exam-chair-a', 'Exam Chair A', -2.4);
  chair('exam-chair-b', 'Exam Chair B', 2.4);

  item('reception-desk', 'Reception Desk', [-5.3, 0.2], [1.2, 0.4], models.receptionDesk, { turn: 1 });
  item('tool-table-a', 'Tool Table A', [-4.1, -1.3], [0.6, 0.4], models.toolCart);
  item('tool-table-b', 'Tool Table B', [4.1, -1.3], [0.6, 0.4], models.toolCart);
  let panel = null;
  item('sticker-dispenser', 'Sticker Dispenser', [3.7, -3.1], [1.2, 0.4], root => { const spot = models.stickerDispenser(root); panel = { center: spot.panelCenter, tilt: spot.tilt }; });
  // One big tooth serves both chairs. It has no tap toggle of its own: the visit module decides what a tap does
  // (the doctor brushes it, or in free play it lights up; see toggleToothGlow).
  let toothGlow = () => {}, toothLit = false;
  item('tooth-model', 'Tooth Model', [0, 0.5], [0.45, 0.45], root => { toothGlow = models.toothModel(root); });

  // Joinable supply cabinets, like the Burger Shop's kitchen cabinets (they snap to each other and to the
  // reception desk); next to a back corner one becomes an L piece without drawers.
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
  item('towel-shelf', 'Towel and Supplies Shelf', [0, -3.2], [0.7, 0.3], models.towelShelf);
  item('sink-mirror', 'Sink with Mirror', [-4.3, -3.1], [0.6, 0.4], models.sinkMirror);

  item('bench-a', 'Waiting Bench A', [-1.9, 2.6], [1.0, 0.35], root => models.bench(root));
  item('bench-b', 'Waiting Bench B', [1.4, 2.6], [1.0, 0.35], root => models.bench(root));
  item('child-bench', 'Child Bench', [4.3, 2.6], [0.5, 0.3], root =>
    models.bench(root, { seats: 2, long: 1.0, seatHeight: 0.3, colors: [teeth.pink, teeth.yellow] }));
  item('magazine-rack', 'Kids Magazine Rack', [-0.2, 2.85], [0.4, 0.2], models.magazineRack);
  item('trash-bin', 'Trash Bin', [-5.9, 3.1], [0.3, 0.3], root => { models.trashBin(root); });
  // The plant spins and stretches up when tapped, and spins back down when tapped again.
  const plants = [];
  item('plant', 'Small Plant', [5.85, 2.8], [0.3, 0.3], root => {
    const state = { leaves: models.plant(root), target: 0, grow: 0 };
    plants.push(state);
    return on => { state.target = on ? 1 : 0; if (reduced()) state.grow = state.target; options.audio?.play(on ? 'plant-up' : 'plant-down', root); };
  });
  item('floor-mat', 'Entrance Mat', [-5.5, 2.0], [0.55, 0.8], models.doorMat, { solid: false, shadow: false });

  const furniture = complete();
  // Every counter piece has the same height, depth and top; widths are 1.2 modules (half width = port distance).
  const modules = { 'reception-desk': 1.2, 'sticker-dispenser': 1.2, 'sink-mirror': 0.6 };
  const hosts = new Map(furniture.stations.map(station => [station.id, station]));
  const plaques = new Map([['tooth-model', createToothPlaque(THREE, kit, hosts.get('tooth-model'))]]);
  const items = createTeethItems(THREE, { kit, hosts, panel, template: options.template });
  for (const station of furniture.stations) {
    const { id, object } = station;
    if (id.startsWith('supply-cabinet-')) {
      snaps.registerMorph(object, armEnds);
      snaps.setShape(object, station.shape);
    } else if (modules[id]) snaps.registerStraight(object, modules[id]);
  }
  return {
    ...furniture,
    items: items.items,
    plaques,
    // Current height of an exam chair's seat above its rest position (the patient sits on it).
    chairLift: id => liftById.get(id)?.lift.position.y ?? 0,
    tapTargets: [...furniture.tapTargets, ...items.tapTargets],
    // The visit module takes taps on the big teeth and the sticker dispenser (see happy-teeth-visits.js).
    setUseHandler(fn) { useHandler = fn; },
    toggleToothGlow() { toothLit = !toothLit; toothGlow(toothLit); if (toothLit) options.audio?.play('glow', hosts.get('tooth-model')?.object); return toothLit; },
    update(dt) {
      furniture.update(dt);
      for (const plaque of plaques.values()) plaque.update(dt);
      for (const state of plants) {
        state.grow += Math.sign(state.target - state.grow) * Math.min(Math.abs(state.target - state.grow), dt / plantSeconds);
        const eased = state.grow * state.grow * (3 - 2 * state.grow);
        state.leaves.scale.set(1 + 0.3 * eased, 1 + 2.2 * eased, 1 + 0.3 * eased);
        state.leaves.rotation.y = eased * Math.PI * 4;
      }
      for (const state of lifts) {
        const y = state.lift.position.y, step = Math.min(Math.abs(state.target - y), liftSpeed * dt);
        state.lift.position.y = y + Math.sign(state.target - y) * step;
      }
    },
  };
}
