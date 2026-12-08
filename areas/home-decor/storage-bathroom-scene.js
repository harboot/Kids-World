import { createRoomSurroundings } from '../../core/room/room-surroundings.js';
import { createSceneTemplate } from '../../core/scene-template.js';
import { roomCamera, roomLayout } from './room-layout.js';

export function createStorageBathroomScene({ THREE, scene }) {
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
    box(name + ' floor', floor, [span, .08, depth], [center, -.04, 0]);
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
  }

  buildRoom({ name: 'Storage', left: -halfWidth, right: dividerX, wall: 0xe6cfb3, floor: 0xdbb895, frame: 0x99775d });
  buildRoom({
    name: 'Bathroom', left: dividerX, right: halfWidth, wall: 0xcfe3df, floor: 0xa9c4bf,
    tile: 0xddebe7, frame: 0x668b86,
  });
  box('Storage side wall', 0xe6cfb3, [wallThickness, wallHeight, depth + wallThickness],
    [-halfWidth - wallThickness / 2, wallHeight / 2, -wallThickness / 2]);
  // A cutaway divider keeps the back and floor of both rooms visible from above.
  const dividerHeight = 1.46;
  box('Room divider', 0xe0dacf, [wallThickness, dividerHeight, depth], [dividerX, dividerHeight / 2, 0]);
  box('Divider cap', 0xfff1dd, [wallThickness + .045, .065, depth], [dividerX, dividerHeight + .0325, 0]);

  return createSceneTemplate({
    id: 'storage-bathroom', title: 'Storage & Bathroom', renderScene: scene, ground: () => 0,
    ...roomCamera, position: [2.8, 10.4, 12.9], target: [0, .35, -.15],
    arena: {
      minZ: -halfDepth + .1, maxZ: halfDepth - .1,
      maxHalfWidth: halfWidth - .1, perspectiveOriginZ: 12.9, taper: 1,
    },
  }).complete();
}
