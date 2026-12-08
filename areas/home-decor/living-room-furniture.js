import { createFurniturePlacement } from '../../core/room/furniture-placement.js';
import { createFurnitureModels } from '../../core/room/furniture-models.js';

export function createLivingRoomFurniture(THREE, { scene, floor, template, placement, reducedMotion = () => false, onUse, onChange }) {
  const { item, complete } = createFurniturePlacement(THREE, { scene, floor, template, placement, reducedMotion, onUse, onChange, floorId: 'living-room-floor' });

  const models = createFurnitureModels(THREE);
  item('sofa', 'Sofa', [-1.05, -2.12], [1.23, 0.53], models['sofa']);
  item('armchair', 'Armchair', [-3.2, -0.94], [0.55, 0.53], models['armchair']);
  item('coffee-table', 'Coffee Table', [-0.9, -0.56], [0.8, 0.47], models['coffee-table']);
  item('rug', 'Rug', [-0.9, -0.64], [1.49, 0.96], models['rug'], { solid: false, shadow: false });
  item('tv-console', 'TV and Console', [1.28, 1.7], [0.86, 0.34], models['tv-console']);
  item('bookshelf', 'Bookshelf', [3.43, -2.34], [0.56, 0.33], models['bookshelf']);
  item('floor-lamp', 'Floor Lamp', [2.15, -2.18], [0.3, 0.3], models['floor-lamp']);
  item('houseplant', 'Houseplant', [3.53, -0.96], [0.43, 0.43], models['houseplant']);
  item('sideboard', 'Small Cabinet', [-2.9, -2.36], [0.49, 0.42], models['sideboard']);
  item('toy-basket', 'Toy Basket', [-2.89, 1.6], [0.41, 0.35], models['toy-basket']);
  item('cat-house', 'Cat House', [2.37, -0.68], [0.49, 0.37], models['cat-house']);
  item('rocking-chair', 'Rocking Chair', [-1.8, 1.52], [0.43, 0.62], models['rocking-chair']);
  return complete();
}
