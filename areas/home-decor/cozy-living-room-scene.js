import { createObjectPlacement } from '../../core/object-placement.js';
import { createLivingRoomResidents } from './living-room-residents.js';
import { createSceneTemplate } from '../../core/scene-template.js';
import { getQueueIndex } from '../../core/scene-state.js';
import { createLivingRoomFurniture } from './living-room-furniture.js';
import { createLivingRoomWalls } from './living-room-walls.js';
import { createLivingRoomCameras } from './living-room-cameras.js';

const width = 9;
const depth = 6;
const halfWidth = width / 2;
const halfDepth = depth / 2;
const wallHeight = 3.25;
const wallThickness = 0.18;
const wallPalette = [0xf1e1c9, 0xaabfa7, 0xe5bdc6, 0xb9cedd, 0xcdc4e0];

export function createCozyLivingRoomScene({ THREE, scene, reducedMotion, startSceneRide, isSceneRide = () => false }) {
  scene.background = new THREE.Color(0xefe2d0);
  const daylight = new THREE.HemisphereLight(0xfff7ec, 0xb8a6a2, 2.05);
  const key = new THREE.DirectionalLight(0xffecd2, 2.1);
  key.position.set(4, 8, 5);
  scene.add(daylight, key);

  const room = new THREE.Group();
  room.name = 'Cozy Living Room shell';
  scene.add(room);

  const unitBox = new THREE.BoxGeometry();
  const materials = new Map();
  function material(color) {
    if (!materials.has(color)) {
      materials.set(color, new THREE.MeshStandardMaterial({ color, flatShading: true }));
    }
    return materials.get(color);
  }
  function box(name, size, position, color) {
    const mesh = new THREE.Mesh(unitBox, typeof color === 'number' ? material(color) : color);
    mesh.name = name;
    mesh.scale.set(...size);
    mesh.position.set(...position);
    room.add(mesh);
    return mesh;
  }

  box('Raised foundation', [width + 0.44, 0.36, depth + 0.44], [0, -0.25, 0], 0xa46f56);
  const floor = box('Living room subfloor', [width, 0.08, depth], [0, -0.046, 0], 0xb58b69);
  const wood = [0xd3a781, 0xc99a73, 0xd7ad89, 0xcda17a, 0xd0a482];
  const transform = new THREE.Object3D();
  const rows = 18;
  const plankWidth = depth / rows;
  const plankLength = 1.8;
  const planks = new THREE.InstancedMesh(unitBox, material(0xffffff), rows * 6);
  const tint = new THREE.Color();
  let plankCount = 0;
  for (let row = 0; row < rows; row++) {
    const offset = row % 3 * plankLength / 3;
    for (let x = -halfWidth - offset, col = 0; x < halfWidth; x += plankLength, col++) {
      const start = Math.max(-halfWidth, x);
      const end = Math.min(halfWidth, x + plankLength);
      transform.position.set((start + end) / 2, -0.005, -halfDepth + (row + 0.5) * plankWidth);
      transform.scale.set(end - start - 0.012, 0.01, plankWidth - 0.012);
      transform.updateMatrix();
      planks.setMatrixAt(plankCount, transform.matrix);
      planks.setColorAt(plankCount++, tint.setHex(wood[(row * 7 + col * 3) % wood.length]));
    }
  }
  planks.count = plankCount;
  planks.name = 'Staggered oak planks';
  planks.computeBoundingSphere();
  room.add(planks);

  const sideFinish = createWallFinish('Side wall', 0);
  const rearFinish = createWallFinish('Rear wall', 1);
  function createWallFinish(name, initialColor) {
    const group = new THREE.Group();
    group.name = name;
    room.add(group);
    const paint = new THREE.MeshStandardMaterial({ flatShading: true, color: wallPalette[initialColor] });
    let index = initialColor;
    function setColor(next) {
      index = Number.isInteger(next) && next >= 0 && next < wallPalette.length ? next : initialColor;
      paint.color.setHex(wallPalette[index]);
    }
    return {
      group, paint,
      get index() { return index; },
      setColor,
      cycle() { setColor((index + 1) % wallPalette.length); },
      add(panel) { group.add(panel); },
    };
  }
  const trim = 0xf7e9d3;
  const rearZ = -halfDepth - wallThickness / 2;
  const leftX = -halfWidth - wallThickness / 2;
  const windowX = 1.40;
  const windowWidth = 2.55;
  const sill = 1.18;
  const header = 2.66;
  const windowLeft = windowX - windowWidth / 2;
  const windowRight = windowX + windowWidth / 2;
  function rearWall(name, x1, x2, y1, y2) {
    rearFinish.add(box(name, [x2 - x1, y2 - y1, wallThickness], [(x1 + x2) / 2, (y1 + y2) / 2, rearZ], rearFinish.paint));
  }
  rearWall('Window wall left', -halfWidth, windowLeft, 0, wallHeight);
  rearWall('Window wall right', windowRight, halfWidth, 0, wallHeight);
  rearWall('Window wall below sill', windowLeft, windowRight, 0, sill);
  rearWall('Window wall above header', windowLeft, windowRight, header, wallHeight);
  const doorZ = -0.72;
  const doorStart = doorZ - 0.59, doorEnd = doorZ + 0.59;
  function sideWall(name, z1, z2, y, height) {
    sideFinish.add(box(name, [wallThickness, height, z2 - z1], [leftX, y, (z1 + z2) / 2], sideFinish.paint));
  }
  sideWall('Side wall behind doorway', -halfDepth - wallThickness, doorStart, wallHeight / 2, wallHeight);
  sideWall('Side wall in front of doorway', doorEnd, halfDepth, wallHeight / 2, wallHeight);
  sideWall('Side wall above doorway', doorStart, doorEnd, (2.42 + wallHeight) / 2, wallHeight - 2.42);

  // Close the dollhouse only for the internal CCTV viewpoints. The two added
  // walls share the finish of their opposing walls, without changing collision.
  const enclosure = new THREE.Group();
  enclosure.name = 'CCTV room enclosure';
  enclosure.visible = false;
  room.add(enclosure);
  const enclosurePanel = (...args) => enclosure.add(box(...args));
  enclosurePanel('CCTV front wall', [width + 2 * wallThickness, wallHeight, wallThickness],
    [0, wallHeight / 2, halfDepth + wallThickness / 2], rearFinish.paint);
  enclosurePanel('CCTV right wall', [wallThickness, wallHeight, depth + wallThickness],
    [halfWidth + wallThickness / 2, wallHeight / 2, -wallThickness / 2], sideFinish.paint);
  enclosurePanel('CCTV ceiling', [width + 2 * wallThickness, 0.14, depth + 2 * wallThickness],
    [0, wallHeight + 0.07, 0], 0xf3e8d6);
  enclosurePanel('CCTV front baseboard', [width, 0.13, 0.07], [0, 0.065, halfDepth - 0.035], trim);
  enclosurePanel('CCTV right baseboard', [0.07, 0.13, depth], [halfWidth - 0.035, 0.065, 0], trim);

  const windowAssembly = new THREE.Group();
  const addWindow = (...args) => windowAssembly.add(box(...args));
  addWindow('Window backdrop', [windowWidth, header - sill, 0.035], [windowX, (header + sill) / 2, rearZ - 0.065], 0xb7dbe2);
  for (const x of [windowLeft, windowX, windowRight]) {
    addWindow('Window upright', [0.075, header - sill, 0.09], [x, (header + sill) / 2, -halfDepth], trim);
  }
  for (const y of [sill, (header + sill) / 2, header]) {
    addWindow('Window crossbar', [windowWidth + 0.075, 0.075, 0.09], [windowX, y, -halfDepth], trim);
  }
  addWindow('Window ledge', [windowWidth + 0.2, 0.09, 0.25], [windowX, sill - 0.04, -halfDepth + 0.07], trim);
  addWindow('Curtain rail', [windowWidth + 0.62, 0.07, 0.07], [windowX, 2.84, -halfDepth + 0.22], 0xa67557);
  const curtains = new THREE.Group();
  curtains.name = 'Window curtains';
  windowAssembly.add(curtains);
  const curtainPanels = [windowLeft, windowRight].map(edge => {
    const panel = new THREE.Group();
    panel.position.x = edge;
    curtains.add(panel);
    for (let fold = -2; fold <= 2; fold++) {
      const pleat = box('Curtain pleat', [0.079, 1.56, 0.065],
        [fold * 0.076, 2.02, -halfDepth + 0.25 + 0.018 * (fold % 2)],
        fold % 2 === 0 ? 0xe8ba9e : 0xdca88d);
      panel.add(pleat);
    }
    return panel;
  });

  const doorway = new THREE.Group();
  doorway.name = 'Doorway';
  doorway.add(box('Door frame header', [0.115, 0.11, 1.39], [-halfWidth + 0.055, 2.45, doorZ], trim));
  for (const z of [doorZ - 0.64, doorZ + 0.64]) {
    doorway.add(box('Door frame upright', [0.115, 2.45, 0.1], [-halfWidth + 0.055, 1.225, z], trim));
  }
  const door = new THREE.Group();
  door.name = 'Living room door';
  door.position.set(-halfWidth + 0.055, 0, doorStart);
  doorway.add(door);
  door.add(box('Door panel', [0.065, 2.37, 1.18], [0, 1.185, 0.59], 0xc39271));
  door.add(box('Recessed door detail', [0.023, 1.65, 0.84], [0.042, 1.35, 0.59], 0xd1a181));
  door.add(box('Door handle', [0.058, 0.055, 0.14], [0.08, 1.05, 1.02], 0x9b774a));
  box('Rear baseboard', [width, 0.13, 0.07], [0, 0.065, -halfDepth + 0.035], trim);
  for (const [start, end] of [[-halfDepth, doorZ - 0.69], [doorZ + 0.69, halfDepth]]) {
    box('Side baseboard', [0.07, 0.13, end - start],
      [-halfWidth + 0.035, 0.065, (start + end) / 2], trim);
  }

  // Raised 3/4 view keeps the open front and the full rectangular floor available.
  const floorInset = 0.1;
  const template = createSceneTemplate({
    id: 'cozy-living-room',
    title: 'Cozy Living Room',
    renderScene: scene,
    ground: () => 0,
    position: [7.7, 8.4, 10.7],
    target: [0, 0.52, 0],
    framing: { verticalFov: 37, minVerticalFov: 37, fitNarrow: true },
    arena: {
      minZ: -halfDepth + floorInset,
      maxZ: halfDepth - floorInset,
      maxHalfWidth: halfWidth - floorInset,
      taper: 1,
    },
  });

  let curtainsClosed = false, doorOpen = false;
  function setCurtains(closed) {
    curtainsClosed = closed;
    curtainPanels.forEach((panel, i) => {
      panel.scale.x = closed ? windowWidth / (2 * 0.38) + 0.02 : 1;
      panel.position.x = closed ? windowX + (i ? 1 : -1) * windowWidth / 4 : (i ? windowRight : windowLeft);
    });
  }
  function setDoor(open) {
    doorOpen = open;
    // The doorway opens away from the playable floor.
    door.rotation.y = open ? -Math.PI * 0.43 : 0;
  }
  const walls = createLivingRoomWalls(THREE, {
    scene, sceneId: template.config.id, windowAssembly, doorAssembly: doorway,
    toggleCurtains: () => setCurtains(!curtainsClosed), toggleDoor: () => setDoor(!doorOpen),
  });
  const cameras = createLivingRoomCameras(THREE, { scene, sceneId: template.config.id, startSceneRide });
  const placement = createObjectPlacement(THREE, template.constrainPosition);
  const furniture = createLivingRoomFurniture(THREE, {
    scene, floor, template, placement, reducedMotion,
    onUse: station => residents.request(station),
    onChange: station => residents.cancel(station),
  });
  const residents = createLivingRoomResidents(THREE, {
    scene, template, placement, reducedMotion, stations: furniture.stations,
  });
  const surfaceTaps = [sideFinish, rearFinish].map((wall, i) => ({
    id: i === 0 ? 'side-wall-color' : 'rear-wall-color',
    sceneId: template.config.id,
    object: wall.group,
    onTap: wall.cycle,
  }));
  const result = template.complete({
    ...furniture,
    tapTargets: [...furniture.tapTargets, ...walls.tapTargets, ...cameras, ...surfaceTaps],
    dragTargets: [...furniture.dragTargets, ...walls.dragTargets],
    dropZones: [...furniture.dropZones, ...walls.dropZones],
    tapGuide: true,
    update(dt, viewer) {
      enclosure.visible = isSceneRide();
      walls.showMount(enclosure.visible ? null : objectQueue[getQueueIndex(objectQueue)]?.id);
      furniture.update(dt);
      residents.update(dt, viewer);
    },
    captureState: () => ({ furniture: furniture.captureState(), residents: residents.captureState(), walls: walls.captureState(), paint: [sideFinish.index, rearFinish.index], curtainsClosed, doorOpen }),
    restoreState(state) {
      sideFinish.setColor(state?.paint?.[0]);
      rearFinish.setColor(state?.paint?.[1]);
      setCurtains(!!state?.curtainsClosed);
      setDoor(!!state?.doorOpen);
      walls.restoreState(state?.walls);
      furniture.restoreState(state?.furniture);
      residents.restoreState(state?.residents);
    },
  });
  const first = ['door', 'curtains', 'wall-painting'];
  const objectQueue = [
    ...first.map(id => walls.queue.find(item => item.id === id)),
    ...result.objectQueue.map(item => ({ ...item, requireSurfaceHit: true })),
    ...walls.queue.filter(item => !first.includes(item.id)),
  ];
  return {
    ...result,
    objectQueue,
    floor,
    constrainPosition: template.constrainPosition,
  };
}
