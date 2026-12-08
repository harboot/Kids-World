// Wall placement uses real hit planes and the same queue as floor furniture.
export function createWallMount(THREE, { scene, sceneId, planeX = -4.49, planeZ = -2.99 }) {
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
      showMount(nextId) {
        for (const [id, marker] of markers) marker.visible = id === nextId;
      },
      captureState: () => decorated.filter(item => item.on).map(item => item.id),
      restoreState(active = []) {
        for (const item of decorated) item.set(active.includes(item.id));
      },
    };
  }
  return { mount, decorate, block, complete };
}
