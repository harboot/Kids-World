import { createFurniturePlacement } from '../../core/room/furniture-placement.js';
import { createSceneKit } from '../../core/scene-kit.js';
import { createMassageModels } from './family-massage-models.js';

// Family Massage furniture (19 floor pieces). Models face +Z at turn 0 and `turn` starts a piece facing another side
// (1 faces +X, toward the room from the left wall). Footprints are half extents of the unrotated model. The two
// massage mats lie along z in front of the back wall (heads toward the wall), the genkan with its shoe shelf is at
// the door, and the tea corner and waiting bench are in front. Order below is the order of the box.
export function createFamilyMassageFurniture(THREE, options) {
  let useHandler = null;
  // A tap on a piece without a toggle (shoe shelf, foot bath ...) goes to the visit module (see setUseHandler).
  const { item, complete } = createFurniturePlacement(THREE, { ...options, onUse: station => useHandler?.(station) || options.onUse?.(station) });
  const kit = createSceneKit(THREE, options.scene, { flatShading: true });
  const models = createMassageModels(THREE, kit);

  item('massage-mat-a', 'Massage Mat A', [-1.6, -1.1], [0.5, 1.05], models.massageMat);
  item('massage-mat-b', 'Massage Mat B', [1.2, -1.1], [0.5, 1.05], models.massageMat);
  item('massage-chair', 'Massage Chair', [4.0, -2.7], [0.45, 0.7], models.massageChair);
  item('reception-desk', 'Reception Desk', [-3.8, 3.0], [0.8, 0.35], models.receptionDesk);
  item('waiting-bench', 'Waiting Bench', [-1.0, 2.9], [1.0, 0.35], models.waitingBench);
  item('tea-counter', 'Tea Counter', [1.0, 3.0], [0.7, 0.35], models.teaCounter);
  item('tea-table', 'Tea Table', [3.4, 2.2], [0.95, 0.95], models.teaTable);
  item('shoe-shelf', 'Shoe Shelf', [-5.95, 0.4], [0.6, 0.3], models.shoeShelf, { turn: 1 });
  item('towel-shelf', 'Towel Shelf', [-5.95, -2.5], [0.7, 0.3], models.towelShelf, { turn: 1 });
  item('towel-warmer', 'Towel Warmer', [-5.95, -1.0], [0.45, 0.3], models.towelWarmer, { turn: 1 });
  item('hot-stone-tray', 'Hot Stone Tray', [0.1, -3.05], [0.5, 0.35], models.hotStoneTray);
  item('foot-bath', 'Foot Bath', [-4.5, -2.2], [0.55, 0.5], models.footBath);
  item('byobu', 'Folding Screen', [-3.0, -3.3], [0.85, 0.15], models.byobu);
  item('ikebana', 'Flower Stand', [2.3, -3.2], [0.3, 0.3], models.ikebana);
  item('andon-lamp', 'Paper Lantern', [5.9, -3.0], [0.25, 0.25], models.andonLamp);
  item('bamboo', 'Bamboo Planter', [6.0, -0.9], [0.35, 0.35], models.bamboo);
  item('bonsai', 'Bonsai Stand', [5.8, 1.0], [0.45, 0.35], models.bonsai);
  item('zen-garden', 'Zen Garden', [4.7, 0.0], [0.7, 0.5], models.zenGarden);
  item('genkan-mat', 'Genkan Mat', [-5.4, 2.0], [0.55, 0.8], models.genkanMat, { solid: false, shadow: false });

  return { ...complete(), setUseHandler(fn) { useHandler = fn; } };
}
