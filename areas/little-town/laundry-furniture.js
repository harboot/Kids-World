import { createFurniturePlacement } from '../../core/room/furniture-placement.js';
import { createSceneKit } from '../../core/scene-kit.js';
import { createLaundryModels } from './laundry-models.js';
import { createLaundryDecorTaps } from './laundry-decor-taps.js';

// Laundry furniture (15 floor pieces with fixed ids). Models face +Z at turn 0 and `turn` starts a piece facing another
// side; footprints are half extents of the unrotated model. Machines stand along the back wall (washers left, dryers
// right) with the iron and fold table between them, so a customer stands in front of the machine they use. The two
// waiting benches seat two each (four waiting places). Order below is the order of the box: big pieces first.
export function createLaundryFurniture(THREE, options) {
  let useHandler = null, decorTaps = null;
  // A tap on a piece without a toggle (machines, iron table ...) goes to the visit module (see setUseHandler).
  const { item, complete } = createFurniturePlacement(THREE, { ...options, onUse: station => useHandler?.(station) || decorTaps?.tap(station) || options.onUse?.(station) });
  const kit = createSceneKit(THREE, options.scene, { flatShading: true });
  const models = createLaundryModels(THREE, kit);

  item('washer-a', 'Washing Machine A', [-4.2, -3.0], [0.5, 0.5], models.washingMachine);
  item('washer-b', 'Washing Machine B', [-3.0, -3.0], [0.5, 0.5], models.washingMachine);
  item('dryer-a', 'Dryer A', [3.0, -3.0], [0.5, 0.5], models.dryingMachine);
  item('dryer-b', 'Dryer B', [4.2, -3.0], [0.5, 0.5], models.dryingMachine);
  item('iron-table', 'Iron and Fold Table', [0, -2.85], [1.1, 0.5], models.ironTable);
  item('waiting-bench-a', 'Waiting Bench A', [-1.8, 3.0], [0.7, 0.3], models.waitingBench);
  item('waiting-bench-b', 'Waiting Bench B', [1.8, 3.0], [0.7, 0.3], models.waitingBench);
  item('detergent-shelf', 'Detergent Shelf', [-5.95, -1.2], [0.7, 0.25], models.detergentShelf, { turn: 1 });
  item('laundry-cart', 'Laundry Cart', [5.7, -0.8], [0.45, 0.35], models.laundryCart);
  item('drying-rack', 'Drying Rack', [5.6, 1.4], [0.65, 0.2], models.dryingRack);
  item('soap-machine', 'Soap Machine', [5.9, -1.9], [0.4, 0.35], models.soapMachine);
  item('basket-stack', 'Basket Stack', [-5.8, 0.4], [0.35, 0.35], models.basketStack);
  item('plant', 'Plant', [6.0, 3.0], [0.3, 0.3], models.plant);
  item('trash-bin', 'Trash Bin', [-5.9, -3.1], [0.3, 0.3], models.trashBin);
  item('floor-mat', 'Entrance Mat', [-5.5, 2.0], [0.55, 0.8], models.entranceMat, { solid: false, shadow: false });

  const placed = complete();
  decorTaps = createLaundryDecorTaps(THREE, { stations: placed.stations, audio: options.audio, reducedMotion: options.reducedMotion });
  return { ...placed, update(dt) { placed.update(dt); decorTaps.update(dt); }, restoreState(state) { decorTaps.reset(); placed.restoreState(state); }, setUseHandler(fn) { useHandler = fn; } };
}
