import { createStorageChristmasTree } from './storage-christmas-tree.js';
import { createWallPaint, roomWallPalette } from '../../core/room/wall-paint.js';
import { createStorageChestActivities } from './storage-chest-activities.js';
import { createStorageResidents } from './storage-residents.js';
import { createBathroomFurniture } from './bathroom-furniture.js';
import { createWallMount } from '../../core/room/wall-mount.js';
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
  const exhaust = { x: 5.14, y: 2.57, size: .62 };
  const doorWidth = 1.32;
  const doorHeight = 2.32;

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
    if (typeof color === 'number' && !finishes.has(color)) {
      finishes.set(color, new THREE.MeshStandardMaterial({ color, flatShading: true }));
    }
    const mesh = new THREE.Mesh(geometry, typeof color === 'number' ? finishes.get(color) : color);
    mesh.name = name;
    mesh.scale.set(...size);
    mesh.position.set(...position);
    shell.add(mesh);
    return mesh;
  }
  box('Raised foundation', 0xa46f56, [width + .44, .36, depth + .44], [0, -.25, 0]);

  const paintedWalls = new Map();
  function addWall(id, initialColor) {
    const group = new THREE.Group();
    group.name = id;
    shell.add(group);
    const finish = createWallPaint(THREE, [initialColor, ...roomWallPalette.slice(1)]);
    paintedWalls.set(id, { group, finish });
    return { group, paint: finish.paint };
  }
  const storageRear = addWall('storage-rear-wall-color', 0xe6cfb3);
  const storageSide = addWall('storage-side-wall-color', 0xe6cfb3);
  const bathroomRear = addWall('bathroom-rear-wall-color', 0xcfe3df);
  const dividerWall = addWall('divider-wall-color', 0xe0dacf);

  function buildRoom({ name, left, right, wall, floor, tile, frame, vent }) {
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
    const rearPanel = (label, x0, x1, y0, y1) => wall.group.add(box(label, wall.paint,
      [x1 - x0, y1 - y0, wallThickness], [(x0 + x1) / 2, (y0 + y1) / 2, -halfDepth - wallThickness / 2]));
    if (vent) {
      const x0 = vent.x - vent.size / 2, x1 = vent.x + vent.size / 2;
      const y0 = vent.y - vent.size / 2, y1 = vent.y + vent.size / 2;
      rearPanel(name + ' rear wall left of exhaust', left, x0, 0, wallHeight);
      rearPanel(name + ' rear wall right of exhaust', x1, right, 0, wallHeight);
      rearPanel(name + ' rear wall below exhaust', x0, x1, 0, y0);
      rearPanel(name + ' rear wall above exhaust', x0, x1, y1, wallHeight);
    } else {
      rearPanel(name + ' rear wall', left, right, 0, wallHeight);
    }
    box(name + ' rear baseboard', 0xfff1dd, [span, .13, .07], [center, .065, -halfDepth + .035]);

    const door = new THREE.Group();
    door.name = name + ' front wireframe doorway';
    door.position.set(center, 0, halfDepth);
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
    name: 'Storage', left: -halfWidth, right: dividerX, wall: storageRear, floor: 0xdbb895, frame: 0x99775d,
  });
  const bathroomFloor = buildRoom({
    name: 'Bathroom', left: dividerX, right: halfWidth, wall: bathroomRear, floor: 0xa9c4bf,
    tile: 0xddebe7, frame: 0x668b86, vent: exhaust,
  });
  storageSide.group.add(box('Storage side wall', storageSide.paint, [wallThickness, wallHeight, depth + wallThickness],
    [-halfWidth - wallThickness / 2, wallHeight / 2, -wallThickness / 2]));
  // A cutaway divider keeps the back and floor of both rooms visible from above.
  const dividerHeight = 1.46;
  const divider = box('Room divider', dividerWall.paint, [wallThickness, dividerHeight, depth], [dividerX, dividerHeight / 2, 0]);
  dividerWall.group.add(divider);
  box('Divider cap', 0xfff1dd, [wallThickness + .045, .065, depth], [dividerX, dividerHeight + .0325, 0]);

  const enclosure = new THREE.Group();
  enclosure.name = 'Storage CCTV enclosure';
  enclosure.visible = false;
  shell.add(enclosure);
  const storageWidth = dividerX + halfWidth;
  const storageCenter = -halfWidth + storageWidth / 2;
  const frontZ = halfDepth + wallThickness / 2;
  const wingWidth = (storageWidth - doorWidth) / 2;
  enclosure.add(
    box('Storage CCTV wall above door', storageRear.paint, [doorWidth, wallHeight - doorHeight, wallThickness],
      [storageCenter, (wallHeight + doorHeight) / 2, frontZ]),
    box('Storage CCTV solid door', 0xb88662, [doorWidth - .10, doorHeight, .10],
      [storageCenter, doorHeight / 2, halfDepth + .035]),
    box('Storage CCTV door inset', 0xc59673, [.93, 1.59, .024],
      [storageCenter, 1.24, halfDepth - .027]),
    box('Storage CCTV door handle', 0xa88150, [.14, .062, .10],
      [storageCenter + .43, 1.02, halfDepth - .051]),
    box('Storage CCTV door header', 0xf4e1c7, [doorWidth + .10, .075, .10],
      [storageCenter, doorHeight, halfDepth - .02]),
    box('Storage CCTV upper divider', dividerWall.paint, [wallThickness, wallHeight - dividerHeight, depth],
      [dividerX, (dividerHeight + wallHeight) / 2, 0]),
    box('Storage CCTV ceiling', 0xf6e9d7, [storageWidth, .12, depth],
      [storageCenter, wallHeight + .06, 0]),
  );
  for (const direction of [-1, 1]) {
    enclosure.add(
      box('Storage CCTV front wall', storageRear.paint, [wingWidth, wallHeight, wallThickness],
        [storageCenter + direction * (doorWidth + wingWidth) / 2, wallHeight / 2, frontZ]),
      box('Storage CCTV door jamb', 0xf4e1c7, [.068, doorHeight, .10],
        [storageCenter + direction * (doorWidth - .06) / 2, doorHeight / 2, halfDepth - .02]),
    );
  }
  const doorHinge = new THREE.Group();
  doorHinge.name = 'Storage CCTV door hinge';
  doorHinge.position.set(storageCenter - (doorWidth - .10) / 2, 0, halfDepth + .035);
  enclosure.add(doorHinge);
  for (const name of ['Storage CCTV solid door', 'Storage CCTV door inset', 'Storage CCTV door handle']) {
    doorHinge.attach(enclosure.getObjectByName(name));
  }
  const wireframe = shell.getObjectByName('Storage front wireframe doorway');
  const floor = new THREE.Group();
  floor.name = 'Scene 4 shared floor';
  floor.add(storageFloor, bathroomFloor);
  shell.add(floor);
  const template = createSceneTemplate({
    id: 'storage-bathroom', title: 'Storage & Bathroom', renderScene: scene, ground: () => 0,
    ...roomCamera, position: [2.8, 10.4, 12.9], target: [0, .35, -.15],
    arena: {
      minZ: -halfDepth + .1, maxZ: halfDepth - .1,
      maxHalfWidth: halfWidth - .1, perspectiveOriginZ: 12.9, taper: 1,
    },
  });
  const placement = createObjectPlacement(THREE, template.constrainPosition);
  placement.register(divider, { halfX: (wallThickness + .045) / 2, halfZ: halfDepth });
  const doorCenters = [storageCenter, (dividerX + halfWidth) / 2];
  for (const center of doorCenters) {
    const clearance = new THREE.Object3D();
    clearance.position.set(center, 0, halfDepth - .63);
    // Reserve an approach for solid furniture placement, while leaving the
    // same opening walkable for residents and usable for the bath mat.
    placement.register(clearance, { halfX: doorWidth / 2, halfZ: .63 },
      object => placement.residents?.includes(object) ? [] : [clearance.position]);
  }
  const onChange = station => {
    chestActivities.cancel(station);
    christmasTree.cancel(station);
    residents.cancel(station);
  };
  const furniture = createStorageFurniture(THREE, {
    scene, floor, template, reducedMotion, placement, onChange,
    onUse(station) {
      chestActivities.open(station);
      christmasTree.open(station);
    },
  });
  const bathroom = createBathroomFurniture(THREE, {
    scene, floor, template, reducedMotion, placement, playCue, onChange,
    onFixture: station => residents.useFixture(station),
  });
  const residents = createStorageResidents(THREE, {
    scene, template, placement, storageStations: furniture.stations, bathroom,
    halfDepth, doorWidth, doorCenters,
    dividerX, playCue, reducedMotion,
  });
  const chestActivities = createStorageChestActivities(THREE, {
    scene, sceneId: template.config.id, furniture, residents, placement, reducedMotion,
    constrainPosition: template.constrainPosition,
  });
  const largeChest = furniture.stations.find(station => station.id === 'storage-large-chest');
  const christmasTree = createStorageChristmasTree(THREE, {
    sceneId: template.config.id, chest: largeChest, residents, reducedMotion,
  });
  const largeChestTap = furniture.tapTargets.find(target => target.id === largeChest.id);
  const toggleLargeChest = largeChestTap.onTap;
  largeChestTap.onTap = () => { if (christmasTree.canToggleLid()) toggleLargeChest(); };

  const wallMount = createWallMount(THREE, { scene, sceneId: template.config.id, planeZ: -halfDepth + .01 });
  wallMount.mount({
    id: 'bathroom-mirror', name: 'Bathroom Mirror', horizontal: 0, height: 1.80, span: 5.42, vertical: .32,
    build(root) {
      wallMount.block(root, 'Mirror frame', 0x8ca7a5, [0, 0, .037], [.80, .92, .075]);
      wallMount.block(root, 'Mirror glass', 0xc1dce0, [0, 0, .08], [.68, .80, .018]);
      const glint = wallMount.block(root, 'Glass highlight', 0xe4f0ee, [-.13, .16, .091], [.055, .38, .005]);
      glint.rotation.z = -.53;
      return () => {};
    },
  });
  wallMount.mount({
    id: 'bathroom-exhaust', name: 'Exhaust Fan', horizontal: exhaust.x, height: exhaust.y,
    span: exhaust.size / 2, vertical: exhaust.size / 2, fixed: true,
    build(root) {
      wallMount.block(root, 'Exhaust fan housing', 0xd3dedb, [0, 0, -.045], [.71, .71, .18]);
      wallMount.block(root, 'Grille recess', 0x424b4d, [0, 0, .049], [.55, .55, .018]);
      for (let i = -3; i <= 3; i++) {
        const slat = wallMount.block(root, 'Exhaust grille slat', 0x91a4a0, [0, i * .075, .076], [.53, .036, .05]);
        slat.rotation.x = -.30;
      }
      return () => {};
    },
  });
  wallMount.mount({
    id: 'bathroom-towel-tissue', name: 'Wall Towel and Toilet Paper', horizontal: 0, height: 1.15,
    span: 5.36, vertical: .28,
    build(root) {
      for (const x of [-.54, .10, .33]) {
        wallMount.block(root, 'Wall mount bracket', 0x819795, [x, 0, .065], [.082, .112, .13]);
      }
      wallMount.block(root, 'Towel rail', 0xa7bfbb, [-.22, 0, .16], [.68, .056, .054]);
      wallMount.block(root, 'Hanging towel', 0xb3cfc2, [-.22, -.18, .17], [.46, .42, .055]);
      wallMount.block(root, 'Towel hem', 0x769f93, [-.22, -.354, .2], [.46, .046, .021]);
      wallMount.block(root, 'Toilet paper holder', 0x819795, [.43, .0, .14], [.22, .054, .064]);
      const roll = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .24, 14),
        new THREE.MeshStandardMaterial({ color: 0xf7f0de, flatShading: true }));
      roll.name = 'Toilet paper roll';
      roll.position.set(.48, 0, .155);
      roll.rotation.z = Math.PI / 2;
      root.add(roll);
      wallMount.block(root, 'Hanging toilet paper', 0xf3e9d6, [.48, -.15, .249], [.22, .19, .015]);
      return () => {};
    },
  });
  const wall = wallMount.complete();
  const cctv = createRoomCameras(THREE, {
    scene, sceneId: template.config.id, startSceneRide, cameras: [{
      id: 'storage-cctv', label: 'CCTV 01 — Storage',
      mount: [-5.38, 2.92, -halfDepth], eye: [-5.35, 2.84, -2.98], target: [-2.4, .68, .65],
    }],
  });
  const wallTaps = [...paintedWalls].map(([id, { group, finish }]) => ({
    id, object: group, sceneId: template.config.id, onTap: finish.cycle,
  }));
  const result = template.complete({
    intro: { duration: 5, cameraOffset: [-2.25, .65, 1.25] },
    inventory: { order: [...furniture.inventory.order, ...bathroom.inventory.order] },
    tapTargets: [...furniture.tapTargets, ...chestActivities.tapTargets, christmasTree.tapTarget, ...bathroom.tapTargets, ...wallTaps, ...cctv],
    dragTargets: [...furniture.dragTargets, ...bathroom.dragTargets, ...wall.dragTargets],
    dropZones: [...furniture.dropZones, ...bathroom.dropZones, ...wall.dropZones],
    tapGuide: true,
    captureState: () => ({
      storage: furniture.captureState(), bathroom: bathroom.captureState(), residents: residents.captureState(),
      chestDust: chestActivities.captureState(),
      christmasTree: christmasTree.captureState(),
      wallPaint: Object.fromEntries([...paintedWalls].map(([id, { finish }]) => [id, finish.index])),
    }),
    restoreState(state) {
      furniture.restoreState(state?.storage);
      bathroom.restoreState(state?.bathroom);
      racks.restore();
      residents.restoreState(state?.residents);
      chestActivities.restoreState(state?.chestDust);
      christmasTree.restoreState(state?.christmasTree);
      for (const [id, { finish }] of paintedWalls) finish.setColor(state?.wallPaint?.[id]);
    },
    update(dt, viewer) {
      racks.sync();
      furniture.update(dt);
      bathroom.update(dt);
      residents.update(dt, viewer);
      chestActivities.update(dt);
      christmasTree.update(dt);
      const doorAngle = residents.atStorageDoor() ? -1.6 : 0;
      doorHinge.rotation.y = reducedMotion?.() ? doorAngle
        : THREE.MathUtils.lerp(doorHinge.rotation.y, doorAngle, 1 - Math.exp(-dt * 10));
      enclosure.visible = isSceneRide();
      wireframe.visible = !enclosure.visible;
    },
  });
  const racks = addStorageRackPlacement(THREE, scene, floor, furniture, result);
  for (const item of result.objectQueue) item.requireSurfaceHit = true;
  const [mirror, exhaustFan, towelAndTissue] = wall.queue;
  result.objectQueue.splice(furniture.inventory.order.length + 2, 0, mirror);
  result.objectQueue.push(exhaustFan, towelAndTissue);
  return result;
}
