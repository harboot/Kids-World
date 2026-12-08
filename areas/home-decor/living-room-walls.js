// Wall placement uses real hit planes and the same queue as floor furniture.
export function createLivingRoomWalls(THREE, { scene, sceneId, windowAssembly, doorAssembly, toggleCurtains, toggleDoor }) {
  const queue = [], tapTargets = [], dragTargets = [], dropZones = [];
  const boxGeometry = new THREE.BoxGeometry();
  const materials = new Map();
  const hitMaterial = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide });
  const decorated = [], markers = new Map();
  const markerStyle = new THREE.LineBasicMaterial({ color: 0xe8bc65, depthTest: false, toneMapped: false });
  function block(parent, name, color, position, size) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, flatShading: true }));
    const mesh = new THREE.Mesh(boxGeometry, materials.get(color));
    mesh.name = name;
    mesh.position.set(...position);
    mesh.scale.set(...size);
    parent.add(mesh);
    return mesh;
  }

  function mount({ id, name, side = false, horizontal, height, span, vertical, fixed = false, build }) {
    const object = new THREE.Group();
    object.name = name;
    const planeX = -4.49, planeZ = -2.99;
    const mountPoint = (along, y) => side
      ? new THREE.Vector3(planeX, y, along)
      : new THREE.Vector3(along, y, planeZ);
    object.position.copy(mountPoint(horizontal, height));
    const surface = new THREE.Mesh(new THREE.PlaneGeometry(span * 2, vertical * 2), hitMaterial);
    surface.name = name + ' mounting area';
    surface.position.copy(object.position);
    if (side) surface.rotation.y = Math.PI / 2;
    const outline = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-span, -vertical, 0), new THREE.Vector3(span, -vertical, 0),
      new THREE.Vector3(span, vertical, 0), new THREE.Vector3(-span, vertical, 0),
    ]), markerStyle);
    outline.name = name + ' placement outline';
    outline.position.copy(surface.position);
    outline.rotation.copy(surface.rotation);
    if (side) outline.position.x += 0.02;
    else outline.position.z += 0.02;
    outline.renderOrder = 5;
    outline.visible = false;
    markers.set(id, outline);
    scene.add(surface, object, outline);
    const onTap = build(object, surface.rotation.y);
    function constrain(point) {
      if (Math.abs((side ? point.x - planeX : point.z - planeZ)) > 0.05 ||
          Math.abs((side ? point.z : point.x) - horizontal) > span + 1e-6 ||
          Math.abs(point.y - height) > vertical + 1e-6) return null;
      return point.copy(fixed ? mountPoint(horizontal, height) : mountPoint(side ? point.z : point.x, point.y));
    }
    function place(point) {
      const position = constrain(point.clone());
      if (!position) return false;
      object.position.copy(position);
      return true;
    }
    queue.push({ id, object, surface, constrainPreview: constrain, place, requireSurfaceHit: true, wallMount: true });
    tapTargets.push({ id, sceneId, object, onTap() { if (object.visible) onTap(); } });
    if (!fixed) {
      const target = { id, sceneId, object, dragSurface: surface, constrainPosition: constrain, stableSurfaceDrag: 'wall' };
      dragTargets.push(target);
      dropZones.push({
        id: id + '-wall', sceneId, object: surface, accepts: candidate => candidate === target,
        onDrop: (_, hit) => place(hit.point),
      });
    }
  }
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
  function decorate(id, name, options, build) {
    mount({
      id, name, ...options,
      build(root, yaw) {
        const face = new THREE.Group();
        face.rotation.y = yaw;
        root.add(face);
        const change = build(face);
        const state = { id, on: false, set(on) { state.on = on; change(on); } };
        decorated.push(state);
        return () => state.set(!state.on);
      },
    });
  }
  decorate('wall-shelf', 'Wall Shelf', { horizontal: -3.07, height: 2.19, span: 0.46, vertical: 0.17 }, face => {
    block(face, 'Shelf board', 0xb17c52, [0, -0.12, 0.18], [1.08, 0.105, 0.37]);
    for (const x of [-0.36, 0.36]) block(face, 'Shelf bracket', 0x845b40, [x, -0.25, 0.09], [0.09, 0.26, 0.16]);
    const books = new THREE.Group();
    books.position.set(-0.28, -0.066, 0.17);
    face.add(books);
    [0x699c91, 0xe6b589, 0x7c95bd].forEach((color, i) =>
      block(books, 'Shelf book', color, [i * 0.105, 0.13 + i * 0.022, 0], [0.088, 0.26 + i * 0.044, 0.19]));
    block(face, 'Shelf planter', 0xbd7f63, [0.29, 0.04, 0.21], [0.19, 0.2, 0.19]);
    for (const side of [-1, 1]) {
      block(face, 'Planter leaf', 0x91a96d, [0.29 + side * 0.05, 0.24, 0.21], [0.095, 0.21, 0.045]).rotation.z = -side * 0.44;
    }
    return on => { books.rotation.x = on ? 0.32 : 0; };
  });
  decorate('wall-photo', 'Framed Photo', { side: true, horizontal: 1.31, height: 2.13, span: 0.87, vertical: 0.37 }, face => {
    block(face, 'Photo frame', 0x987251, [0, 0, 0.04], [0.73, 0.55, 0.085]);
    block(face, 'Photo mat', 0xf7ead5, [0, 0, 0.088], [0.64, 0.46, 0.02]);
    const family = new THREE.Group(), cat = new THREE.Group();
    face.add(family, cat);
    for (const [x, height, color] of [[-0.14, 0.23, 0xb1757f], [0.1, 0.16, 0xd6a150]]) {
      block(family, 'Portrait clothing', color, [x, -0.12, 0.11], [0.15, height / 2, 0.015]);
      block(family, 'Portrait face', 0xd19273, [x, height / 2 - 0.046, 0.114], [0.108, 0.118, 0.02]);
      block(family, 'Portrait hair', 0x594134, [x, height / 2 + 0.018, 0.12], [0.113, 0.051, 0.02]);
    }
    block(cat, 'Cat portrait', 0xd5a26c, [0, -0.019, 0.112], [0.26, 0.22, 0.025]);
    for (const x of [-0.085, 0.085]) {
      block(cat, 'Portrait ear', 0xd5a26c, [x, 0.122, 0.112], [0.076, 0.076, 0.025]).rotation.z = Math.PI / 4;
      block(cat, 'Portrait eye', 0x594134, [x * 0.65, 0.002, 0.132], [0.032, 0.039, 0.014]);
    }
    cat.visible = false;
    return on => { family.visible = !on; cat.visible = on; };
  });
  decorate('wall-painting', 'Landscape Painting', { horizontal: -1.10, height: 2.2, span: 0.35, vertical: 0.39 }, face => {
    block(face, 'Painting frame', 0x977049, [0, 0, 0.04], [1.0, 0.71, 0.084]);
    function landscape(sky, hill, sun) {
      const page = new THREE.Group();
      face.add(page);
      block(page, 'Sky', sky, [0, 0, 0.089], [0.89, 0.6, 0.022]);
      block(page, 'Sun or moon', sun, [0.22, 0.123, 0.109], [0.145, 0.145, 0.015]).rotation.z = Math.PI / 4;
      block(page, 'Far hill', hill, [-0.155, -0.123, 0.111], [0.38, 0.22, 0.019]).rotation.z = 0.28;
      block(page, 'Field', hill, [0, -0.205, 0.126], [0.89, 0.189, 0.02]);
      return page;
    }
    const day = landscape(0xaacbd2, 0x829f70, 0xf2cf86);
    const dusk = landscape(0x737fa3, 0x617e80, 0xf4e4ae);
    dusk.visible = false;
    return on => { day.visible = !on; dusk.visible = on; };
  });
  return {
    queue, tapTargets, dragTargets, dropZones,
    showMount(nextId) {
      for (const [id, marker] of markers) marker.visible = id === nextId;
    },
    captureState: () => decorated.filter(item => item.on).map(item => item.id),
    restoreState(active = []) {
      for (const item of decorated) item.set(active.includes(item.id));
    },
  };
}
