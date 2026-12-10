// Wall placement uses real hit planes and the same queue as floor furniture.
// `thickGuide` draws the placement outline as a double line (dark under bright yellow) of real
// width, readable on any wall color; the default is the original one-pixel line.
export function createWallMount(THREE, { scene, sceneId, planeX = -4.49, planeZ = -2.99, thickGuide = false }) {
  const queue = [], tapTargets = [], dragTargets = [], dropZones = [];
  const boxGeometry = new THREE.BoxGeometry();
  const materials = new Map();
  const hitMaterial = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide });
  const decorated = [];
  const markerStyle = new THREE.LineBasicMaterial({ color: 0xe8bc65, depthTest: false, toneMapped: false });
  const stripGeometry = new THREE.BoxGeometry();
  const stripMaterials = thickGuide && {
    dark: new THREE.MeshBasicMaterial({ color: 0x2b1d14, depthTest: false, toneMapped: false }),
    light: new THREE.MeshBasicMaterial({ color: 0xffd23f, depthTest: false, toneMapped: false }),
  };
  function doubleOutline(span, vertical) {
    const group = new THREE.Group();
    for (const [material, width, order] of [[stripMaterials.dark, 0.1, 5], [stripMaterials.light, 0.05, 6]]) {
      for (const [x, y, w, h] of [
        [0, vertical, span * 2 + width, width], [0, -vertical, span * 2 + width, width],
        [-span, 0, width, vertical * 2 + width], [span, 0, width, vertical * 2 + width],
      ]) {
        const strip = new THREE.Mesh(stripGeometry, material);
        strip.position.set(x, y, 0);
        strip.scale.set(w, h, 0.002);
        strip.renderOrder = order;
        group.add(strip);
      }
    }
    return group;
  }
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
    const mountPoint = (along, y) => side
      ? new THREE.Vector3(planeX, y, along)
      : new THREE.Vector3(along, y, planeZ);
    object.position.copy(mountPoint(horizontal, height));
    const surface = new THREE.Mesh(new THREE.PlaneGeometry(span * 2, vertical * 2), hitMaterial);
    surface.name = name + ' mounting area';
    surface.position.copy(object.position);
    if (side) surface.rotation.y = Math.PI / 2;
    const outline = thickGuide ? doubleOutline(span, vertical) : new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-span, -vertical, 0), new THREE.Vector3(span, -vertical, 0),
      new THREE.Vector3(span, vertical, 0), new THREE.Vector3(-span, vertical, 0),
    ]), markerStyle);
    outline.name = name + ' placement outline';
    outline.position.copy(surface.position);
    outline.rotation.copy(surface.rotation);
    if (side) outline.position.x += 0.02;
    else outline.position.z += 0.02;
    if (!thickGuide) outline.renderOrder = 5;
    outline.visible = false;
    const onDragState = dragging => { outline.visible = dragging; };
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
    queue.push({ id, object, surface, constrainPreview: constrain, place, onDragState, requireSurfaceHit: true, wallMount: true });
    tapTargets.push({ id, sceneId, object, onTap() { if (object.visible) onTap(); } });
    if (!fixed) {
      const target = { id, sceneId, object, dragSurface: surface, constrainPosition: constrain, stableSurfaceDrag: 'wall', onDragState };
      dragTargets.push(target);
      dropZones.push({
        id: id + '-wall', sceneId, object: surface, accepts: candidate => candidate === target,
        onDrop: (_, hit) => place(hit.point),
      });
    }
  }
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
  function complete() {
    return {
      queue, tapTargets, dragTargets, dropZones,
      captureState: () => decorated.filter(item => item.on).map(item => item.id),
      restoreState(active = []) {
        for (const item of decorated) item.set(active.includes(item.id));
      },
    };
  }
  return { mount, decorate, block, complete };
}
