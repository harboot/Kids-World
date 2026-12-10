import { createWallPaint, roomWallPalette } from './wall-paint.js';

// Shared rectangular dollhouse shell. Scene-specific lighting and gameplay stay with the caller.
export function createRoomEngine(THREE, {
  scene, name = 'Room shell', width = 9, depth = 6, wallHeight = 3.25,
  wallThickness = 0.18, floorInset = 0.1,
  wallPalette = roomWallPalette,
  floorPalette = [0xd3a781, 0xc99a73, 0xd7ad89, 0xcda17a, 0xd0a482],
  initialPaint = [0, 1], trim = 0xf7e9d3,
  windowX = 1.40, windowWidth = 2.55, sill = 1.18, header = 2.66,
  doorZ = -0.72, rightWall = false,
  // Optional looks: no window, checker floor tiles `[colorA, colorB]`, glass shopfront door.
  windowless = false, floorTiles = null, doorStyle = 'wood', doorTrimColor = null,
}) {
  const halfWidth = width / 2, halfDepth = depth / 2;
  if (!(width > 0 && depth > 0 && wallHeight > 2.42 && wallThickness > 0 &&
    floorInset >= 0 && floorInset < Math.min(halfWidth, halfDepth) &&
    (windowless || (windowWidth > 0 && windowX-windowWidth/2 > -halfWidth && windowX+windowWidth/2 < halfWidth &&
    sill > 0 && header > sill && header < wallHeight)) &&
    doorZ-.69 > -halfDepth && doorZ+.69 < halfDepth &&
    wallPalette.length && floorPalette.length &&
    initialPaint.every(i => Number.isInteger(i) && i >= 0 && i < wallPalette.length)))
    throw new RangeError('Invalid room dimensions or finishes');
  const room = new THREE.Group();
  room.name = name;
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
  const wood = floorPalette;
  // `floorTiles` is one checker pair `[a, b]` or a list of pairs the player can cycle through.
  const floorSchemes = !floorTiles ? null : Array.isArray(floorTiles[0]) ? floorTiles : [floorTiles];
  let tileMesh = null, floorScheme = 0;
  const tileCount = { nx: Math.max(1, Math.round(width / 0.65)), nz: Math.max(1, Math.round(depth / 0.65)) };
  function paintFloor(next) {
    floorScheme = Number.isInteger(next) && next >= 0 && next < floorSchemes.length ? next : 0;
    const tint = new THREE.Color();
    for (let i = 0; i < tileCount.nx; i++) for (let j = 0; j < tileCount.nz; j++) {
      tileMesh.setColorAt(i * tileCount.nz + j, tint.setHex(floorSchemes[floorScheme][(i + j) % 2]));
    }
    tileMesh.instanceColor.needsUpdate = true;
  }
  if (floorSchemes) {
    const { nx, nz } = tileCount;
    const tw = width / nx, td = depth / nz;
    tileMesh = new THREE.InstancedMesh(unitBox, material(0xffffff), nx * nz);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const t = new THREE.Object3D();
      t.position.set(-halfWidth + (i + 0.5) * tw, -0.005, -halfDepth + (j + 0.5) * td);
      t.scale.set(tw - 0.012, 0.01, td - 0.012);
      t.updateMatrix();
      tileMesh.setMatrixAt(i * nz + j, t.matrix);
    }
    tileMesh.name = 'Checker floor tiles';
    paintFloor(0);
    tileMesh.computeBoundingSphere();
    room.add(tileMesh);
  }
  const transform = new THREE.Object3D();
  const rows = Math.max(1, Math.round(depth / (6 / 18)));
  const plankWidth = depth / rows;
  const plankLength = 1.8;
  const planks = new THREE.InstancedMesh(unitBox, material(0xffffff), floorSchemes ? 0 : rows * (Math.ceil(width / plankLength) + 1));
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
  if (!floorSchemes) room.add(planks);

  const sideFinish = createWallFinish('Side wall', initialPaint[0]);
  const rearFinish = createWallFinish('Rear wall', initialPaint[1]);
  function createWallFinish(name, initialColor) {
    const group = new THREE.Group();
    group.name = name;
    room.add(group);
    const finish = createWallPaint(THREE, wallPalette, initialColor);
    return Object.assign(finish, { group, add(panel) { group.add(panel); } });
  }
  const rearZ = -halfDepth - wallThickness / 2;
  const leftX = -halfWidth - wallThickness / 2;
  const windowLeft = windowX - windowWidth / 2;
  const windowRight = windowX + windowWidth / 2;
  function rearWall(name, x1, x2, y1, y2) {
    rearFinish.add(box(name, [x2 - x1, y2 - y1, wallThickness], [(x1 + x2) / 2, (y1 + y2) / 2, rearZ], rearFinish.paint));
  }
  if (windowless) rearWall('Rear wall panel', -halfWidth, halfWidth, 0, wallHeight);
  else {
    rearWall('Window wall left', -halfWidth, windowLeft, 0, wallHeight);
    rearWall('Window wall right', windowRight, halfWidth, 0, wallHeight);
    rearWall('Window wall below sill', windowLeft, windowRight, 0, sill);
    rearWall('Window wall above header', windowLeft, windowRight, header, wallHeight);
  }
  const doorStart = doorZ - 0.59, doorEnd = doorZ + 0.59;
  function sideWall(name, z1, z2, y, height) {
    sideFinish.add(box(name, [wallThickness, height, z2 - z1], [leftX, y, (z1 + z2) / 2], sideFinish.paint));
  }
  sideWall('Side wall behind doorway', -halfDepth - wallThickness, doorStart, wallHeight / 2, wallHeight);
  sideWall('Side wall in front of doorway', doorEnd, halfDepth, wallHeight / 2, wallHeight);
  sideWall('Side wall above doorway', doorStart, doorEnd, (2.42 + wallHeight) / 2, wallHeight - 2.42);

  // Centered-camera rooms keep the right wall permanently visible. It shares the
  // side wall finish, and the CCTV enclosure then omits its own right wall.
  if (rightWall) {
    sideFinish.add(box('Side wall right', [wallThickness, wallHeight, depth + wallThickness],
      [halfWidth + wallThickness / 2, wallHeight / 2, -wallThickness / 2], sideFinish.paint));
    box('Right baseboard', [0.07, 0.13, depth], [halfWidth - 0.035, 0.065, 0], trim);
  }

  // Close the dollhouse only for the internal CCTV viewpoints. The two added
  // walls share the finish of their opposing walls, without changing collision.
  const enclosure = new THREE.Group();
  enclosure.name = 'CCTV room enclosure';
  enclosure.visible = false;
  room.add(enclosure);
  const enclosurePanel = (...args) => enclosure.add(box(...args));
  enclosurePanel('CCTV front wall', [width + 2 * wallThickness, wallHeight, wallThickness],
    [0, wallHeight / 2, halfDepth + wallThickness / 2], rearFinish.paint);
  if (!rightWall) enclosurePanel('CCTV right wall', [wallThickness, wallHeight, depth + wallThickness],
    [halfWidth + wallThickness / 2, wallHeight / 2, -wallThickness / 2], sideFinish.paint);
  enclosurePanel('CCTV ceiling', [width + 2 * wallThickness, 0.14, depth + 2 * wallThickness],
    [0, wallHeight + 0.07, 0], 0xf3e8d6);
  enclosurePanel('CCTV front baseboard', [width, 0.13, 0.07], [0, 0.065, halfDepth - 0.035], trim);
  if (!rightWall) enclosurePanel('CCTV right baseboard', [0.07, 0.13, depth], [halfWidth - 0.035, 0.065, 0], trim);

  const windowAssembly = new THREE.Group();
  const addWindow = (...args) => windowAssembly.add(box(...args));
  let curtainPanels = [];
  if (!windowless) {
    const glass = new THREE.MeshStandardMaterial({
      color: 0xd8edf2, transparent: true, opacity: 0.12, depthWrite: false, roughness: 0.25,
    });
    addWindow('Window glass', [windowWidth, header - sill, 0.012], [windowX, (header + sill) / 2, rearZ - 0.065], glass);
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
    curtainPanels = [windowLeft, windowRight].map(edge => {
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

  }

  const doorway = new THREE.Group();
  doorway.name = 'Doorway';
  const doorTrim = doorTrimColor ?? trim;
  doorway.add(box('Door frame header', [0.115, 0.11, 1.39], [-halfWidth + 0.055, 2.45, doorZ], doorTrim));
  for (const z of [doorZ - 0.64, doorZ + 0.64]) {
    doorway.add(box('Door frame upright', [0.115, 2.45, 0.1], [-halfWidth + 0.055, 1.225, z], doorTrim));
  }
  const door = new THREE.Group();
  door.name = 'Living room door';
  door.position.set(-halfWidth + 0.055, 0, doorStart);
  doorway.add(door);
  if (doorStyle === 'glass') {
    // Fast-food shopfront door: bold frame, glass, kick plate and a long push bar.
    const frame = doorTrimColor ?? 0xd1503f;
    const doorGlass = new THREE.MeshStandardMaterial({
      color: 0xcfeaf0, transparent: true, opacity: 0.3, depthWrite: false, roughness: 0.2,
    });
    door.add(box('Door glass', [0.03, 2.1, 1.0], [0, 1.2, 0.59], doorGlass));
    door.add(box('Door top rail', [0.07, 0.14, 1.18], [0, 2.3, 0.59], frame));
    door.add(box('Door kick plate', [0.07, 0.32, 1.18], [0, 0.16, 0.59], frame));
    for (const z of [0.04, 1.14]) door.add(box('Door stile', [0.07, 2.37, 0.1], [0, 1.185, z], frame));
    door.add(box('Door push bar', [0.06, 0.05, 0.7], [0.07, 1.1, 0.59], 0xcfd5d9));
    for (const z of [0.3, 0.88]) door.add(box('Door bar bracket', [0.06, 0.05, 0.05], [0.04, 1.1, z], 0xcfd5d9));
    door.add(box('Door OPEN sign', [0.05, 0.16, 0.34], [0.045, 1.72, 0.59], 0xf6e8cf));
    door.add(box('Door OPEN sign stripe', [0.056, 0.06, 0.26], [0.047, 1.72, 0.59], frame));
  } else {
    door.add(box('Door panel', [0.065, 2.37, 1.18], [0, 1.185, 0.59], 0xc39271));
    door.add(box('Recessed door detail', [0.023, 1.65, 0.84], [0.042, 1.35, 0.59], 0xd1a181));
    door.add(box('Door handle', [0.058, 0.055, 0.14], [0.08, 1.05, 1.02], 0x9b774a));
  }
  box('Rear baseboard', [width, 0.13, 0.07], [0, 0.065, -halfDepth + 0.035], trim);
  for (const [start, end] of [[-halfDepth, doorZ - 0.69], [doorZ + 0.69, halfDepth]]) {
    box('Side baseboard', [0.07, 0.13, end - start],
      [-halfWidth + 0.035, 0.065, (start + end) / 2], trim);
  }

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

  return {
    floorFinish: floorSchemes && {
      mesh: tileMesh, get index() { return floorScheme; }, count: floorSchemes.length,
      setColor: paintFloor, cycle() { paintFloor((floorScheme + 1) % floorSchemes.length); },
    },
    room, floor, enclosure, windowAssembly, doorway, sideFinish, rearFinish,
    arena: { minZ: -halfDepth + floorInset, maxZ: halfDepth - floorInset,
      maxHalfWidth: halfWidth - floorInset, taper: 1 },
    setEnclosed(active) { enclosure.visible = !!active; },
    setCurtains, setDoor,
    get curtainsClosed() { return curtainsClosed; },
    get doorOpen() { return doorOpen; },
    toggleCurtains() { setCurtains(!curtainsClosed); },
    toggleDoor() { setDoor(!doorOpen); },
  };
}
