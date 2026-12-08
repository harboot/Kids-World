import { createWallModels } from '../../core/room/wall-models.js';
import { createWallMount } from '../../core/room/wall-mount.js';

export function createLivingRoomWalls(THREE, { scene, sceneId, windowAssembly, doorAssembly, toggleCurtains, toggleDoor }) {
  const { mount, decorate, block, complete } = createWallMount(THREE, { scene, sceneId });
  function fitAssembly(root, assembly) {
    assembly.position.sub(root.position);
    root.add(assembly);
  }
  mount({
    // Preserve the curtain target ID, with the entire window as its hit area.
    id: 'curtains', name: 'Window and curtains', horizontal: 1.4, height: 1.92, span: 1.48, vertical: 0.89, fixed: true,
    build(root) { fitAssembly(root, windowAssembly); return toggleCurtains; },
  });
  mount({
    id: 'door', name: 'Door', side: true, horizontal: -0.72, height: 1.22, span: 0.73, vertical: 1.24, fixed: true,
    build(root) { fitAssembly(root, doorAssembly); return toggleDoor; },
  });
  const models = createWallModels(THREE, block);
  decorate('wall-shelf', 'Wall Shelf', { horizontal: -3.07, height: 2.19, span: 0.46, vertical: 0.17 }, models['wall-shelf']);
  decorate('wall-photo', 'Framed Photo', { side: true, horizontal: 1.31, height: 2.13, span: 0.87, vertical: 0.37 }, models['wall-photo']);
  decorate('wall-painting', 'Landscape Painting', { horizontal: -1.10, height: 2.2, span: 0.35, vertical: 0.39 }, models['wall-painting']);
  return complete();
}
