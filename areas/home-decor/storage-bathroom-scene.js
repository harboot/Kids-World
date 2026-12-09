import { createBathroomFurniture } from './bathroom-furniture.js';
import { createWallMount } from '../../core/room/wall-mount.js';
import { getQueueIndex } from '../../core/scene-state.js';
import { createObjectPlacement } from '../../core/object-placement.js';
import { createRoomCameras } from '../../core/room/cctv.js';
import { addStorageRackPlacement, createStorageFurniture } from './storage-furniture.js';
import { createRoomSurroundings } from '../../core/room/room-surroundings.js';
import { createSceneTemplate } from '../../core/scene-template.js';
import { roomCamera, roomLayout } from './room-layout.js';

export function createStorageBathroomScene({ THREE, scene, reducedMotion, playCue, startSceneRide, isSceneRide = () => false }) {
  const width = 12;
  const { depth } = roomLayout;
  const halfWidth = width / 2;
  const halfDepth = depth / 2;
  const dividerX = -halfWidth + width * .6;
  const wallHeight = 3.25;
  const wallThickness = .18;

  scene.background = new THREE.Color(0xefe8e0);
  const daylight = new THREE.DirectionalLight(0xffeedb, 2.1);
  daylight.position.set(3, 8, 5);
  scene.add(new THREE.HemisphereLight(0xfff8ed, 0xb0a1ba, 2.05), daylight);
  createRoomSurroundings(THREE, { scene, width, depth, backGardenOnly: true });

  const shell = new THREE.Group();
  shell.name = 'Storage & Bathroom shell';
  scene.add(shell);
  const geometry = new THREE.BoxGeometry();
  const finishes = new Map();
  function box(name, color, size, position) {
    if (!finishes.has(color)) {
      finishes.set(color, new THREE.MeshStandardMaterial({ color, flatShading: true }));
    }
    const mesh = new THREE.Mesh(geometry, finishes.get(color));
    mesh.name = name;
    mesh.scale.set(...size);
    mesh.position.set(...position);
    shell.add(mesh);
    return mesh;
  }
  box('Raised foundation', 0xa46f56, [width + .44, .36, depth + .44], [0, -.25, 0]);

  function buildRoom({ name, left, right, wall, floor, tile, frame }) {
    const span = right - left;
    const center = (left + right) / 2;
    const surface = box(name + ' floor', floor, [span, .08, depth], [center, -.04, 0]);
    if (tile) {
      const columns = 6;
      const rows = 9;
      const tiles = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ color: tile }), columns * rows);
      tiles.name = name + ' floor tiles';
      const transform = new THREE.Object3D();
      transform.scale.set(span / columns - .023, .012, depth / rows - .023);
      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          transform.position.set(left + (column + .5) * span / columns, 0, -halfDepth + (row + .5) * depth / rows);
          transform.updateMatrix();
          tiles.setMatrixAt(row * columns + column, transform.matrix);
        }
      }
      shell.add(tiles);
    }
    box(name + ' rear wall', wall, [span, wallHeight, wallThickness],
      [center, wallHeight / 2, -halfDepth - wallThickness / 2]);
    box(name + ' rear baseboard', 0xfff1dd, [span, .13, .07], [center, .065, -halfDepth + .035]);

    const door = new THREE.Group();
    door.name = name + ' front wireframe doorway';
    door.position.set(center, 0, halfDepth);
    const doorWidth = 1.32;
    const doorHeight = 2.32;
    const outline = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-doorWidth / 2, 0, 0),
      new THREE.Vector3(-doorWidth / 2, doorHeight, 0),
      new THREE.Vector3(doorWidth / 2, doorHeight, 0),
      new THREE.Vector3(doorWidth / 2, 0, 0),
    ]);
    door.add(new THREE.Line(outline, new THREE.LineBasicMaterial({ color: frame })));
    shell.add(door);
    return surface;
  }

  const storageFloor = buildRoom({
    name: 'Storage', left: -halfWidth, right: dividerX, wall: 0xe6cfb3, floor: 0xdbb895, frame: 0x99775d,
  });
  const bathroomFloor = buildRoom({
    name: 'Bathroom', left: dividerX, right: halfWidth, wall: 0xcfe3df, floor: 0xa9c4bf,
    tile: 0xddebe7, frame: 0x668b86,
  });
  box('Storage side wall', 0xe6cfb3, [wallThickness, wallHeight, depth + wallThickness],
    [-halfWidth - wallThickness / 2, wallHeight / 2, -wallThickness / 2]);
  // A cutaway divider keeps the back and floor of both rooms visible from above.
  const dividerHeight = 1.46;
  box('Room divider', 0xe0dacf, [wallThickness, dividerHeight, depth], [dividerX, dividerHeight / 2, 0]);
  box('Divider cap', 0xfff1dd, [wallThickness + .045, .065, depth], [dividerX, dividerHeight + .0325, 0]);

  const enclosure = new THREE.Group();
  enclosure.name = 'Storage CCTV enclosure';
  enclosure.visible = false;
  shell.add(enclosure);
  const storageWidth = dividerX + halfWidth;
  const storageCenter = -halfWidth + storageWidth / 2;
  enclosure.add(
    box('Storage CCTV front wall', 0xe6cfb3, [storageWidth, wallHeight, wallThickness],
      [storageCenter, wallHeight / 2, halfDepth + wallThickness / 2]),
    box('Storage CCTV upper divider', 0xe0dacf, [wallThickness, wallHeight - dividerHeight, depth],
      [dividerX, (dividerHeight + wallHeight) / 2, 0]),
    box('Storage CCTV ceiling', 0xf6e9d7, [storageWidth, .12, depth],
      [storageCenter, wallHeight + .06, 0]),
  );
  const template = createSceneTemplate({
    id: 'storage-bathroom', title: 'Storage & Bathroom', renderScene: scene, ground: () => 0,
    ...roomCamera, position: [2.8, 10.4, 12.9], target: [0, .35, -.15],
    arena: {
      minZ: -halfDepth + .1, maxZ: halfDepth - .1,
      maxHalfWidth: halfWidth - .1, perspectiveOriginZ: 12.9, taper: 1,
    },
  });
  const furniture = createStorageFurniture(THREE, {
    scene, floor: storageFloor, template, reducedMotion,
    placement: createObjectPlacement(THREE, template.constrainPosition),
    horizontalBounds: { left: -halfWidth + .1, right: dividerX - wallThickness / 2 - .05 },
  });
  const bathroom = createBathroomFurniture(THREE, {
    scene, floor: bathroomFloor, template, reducedMotion, playCue,
    placement: createObjectPlacement(THREE, template.constrainPosition),
    horizontalBounds: { left: dividerX + wallThickness / 2 + .05, right: halfWidth - .1 },
  });
  const mirrorMount = createWallMount(THREE, { scene, sceneId: template.config.id, planeZ: -halfDepth + .01 });
  mirrorMount.mount({
    id: 'bathroom-mirror', name: 'Bathroom Mirror', horizontal: 3.55, height: 1.94, span: 1.65, vertical: .38,
    build(root) {
      mirrorMount.block(root, 'Mirror frame', 0x8ca7a5, [0, 0, .037], [.80, .92, .075]);
      mirrorMount.block(root, 'Mirror glass', 0xc1dce0, [0, 0, .08], [.68, .80, .018]);
      const glint = mirrorMount.block(root, 'Glass highlight', 0xe4f0ee, [-.13, .16, .091], [.055, .38, .005]);
      glint.rotation.z = -.53;
      return () => {};
    },
  });
  const mirror = mirrorMount.complete();
  const cctv = createRoomCameras(THREE, {
    scene, sceneId: template.config.id, startSceneRide, cameras: [{
      id: 'storage-cctv', label: 'CCTV 01 — Storage',
      mount: [-5.38, 2.92, -halfDepth], eye: [-5.35, 2.84, -2.98], target: [-2.4, .68, .65],
    }],
  });
  const result = template.complete({
    inventory: { order: [...furniture.inventory.order, ...bathroom.inventory.order] },
    tapTargets: [...furniture.tapTargets, ...bathroom.tapTargets, ...cctv],
    dragTargets: [...furniture.dragTargets, ...bathroom.dragTargets, ...mirror.dragTargets],
    dropZones: [...furniture.dropZones, ...bathroom.dropZones, ...mirror.dropZones],
    tapGuide: true,
    captureState: () => ({ storage: furniture.captureState(), bathroom: bathroom.captureState() }),
    restoreState(state) {
      furniture.restoreState(state?.storage);
      bathroom.restoreState(state?.bathroom);
      syncRack();
    },
    update(dt) {
      syncRack();
      furniture.update(dt);
      bathroom.update(dt);
      enclosure.visible = isSceneRide();
      mirror.showMount(enclosure.visible ? null : result.objectQueue[getQueueIndex(result.objectQueue)]?.id);
    },
  });
  const syncRack = addStorageRackPlacement(THREE, scene, storageFloor, furniture, result);
  for (const item of result.objectQueue) {
    item.requireSurfaceHit = true;
    if (item.surface === bathroomFloor) item.guideSurface = true;
  }
  result.objectQueue.splice(furniture.inventory.order.length + 2, 0, ...mirror.queue);
  return result;
}
