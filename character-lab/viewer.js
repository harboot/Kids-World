import * as THREE from '../vendor/three.module.min.js';

const defaults = { yaw: .31, pitch: .14, distance: 4.15 };

export function createViewer(container, character, update, onTrigger) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'Articulated humanoid character');
  container.append(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xeae5dc);
  scene.fog = new THREE.FogExp2(0xeae5dc, .115);
  const camera = new THREE.PerspectiveCamera(36, 1, .06, 42);
  const target = new THREE.Vector3(0, 1.06, 0);
  let { yaw, pitch, distance } = defaults;

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(70, 70),
    new THREE.MeshStandardMaterial({ color: 0xded7cb, roughness: 1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -.012;
  floor.receiveShadow = true;
  scene.add(floor, new THREE.GridHelper(16, 40, 0xb6ac9d, 0xc7beb1), character.root);
  scene.add(new THREE.HemisphereLight(0xfff7e8, 0xb6acc0, 2));
  const key = new THREE.DirectionalLight(0xffedda, 2.55);
  key.position.set(-3, 5, 3.6);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -2.2, right: 2.2, top: 2.6, bottom: -2.1, near: .5, far: 12 });
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.normalBias = .015;
  key.shadow.bias = -.00015;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xe4ecff, 1.45);
  rim.position.set(2, 3.4, -3);
  scene.add(rim);

  function positionCamera() {
    const radius = distance * Math.max(1, .78 / camera.aspect);
    camera.position.set(
      target.x + radius * Math.sin(yaw) * Math.cos(pitch),
      target.y + radius * Math.sin(pitch),
      target.z + radius * Math.cos(yaw) * Math.cos(pitch),
    );
    camera.lookAt(target);
    camera.updateMatrixWorld();
  }
  function resize() {
    const { clientWidth: width, clientHeight: height } = container;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    positionCamera();
  }
  new ResizeObserver(resize).observe(container);
  resize();

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const pointers = new Map();
  let tap = null;
  function separation() {
    const [a, b] = pointers.values();
    return Math.max(12, Math.hypot(a.x-b.x, a.y-b.y));
  }
  function zoom(ratio) {
    distance = THREE.MathUtils.clamp(distance * ratio, 2.65, 8);
    positionCamera();
  }

  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    const point = { x: event.clientX, y: event.clientY };
    if (pointers.size === 0) tap = { ...point, id: event.pointerId };
    else tap = null;
    pointers.set(event.pointerId, point);
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    const old = pointers.get(event.pointerId);
    if (!old) return;
    const point = { x: event.clientX, y: event.clientY };
    if (pointers.size === 2) {
      const previous = separation();
      pointers.set(event.pointerId, point);
      zoom(previous / separation());
      return;
    }
    pointers.set(event.pointerId, point);
    if (pointers.size !== 1) return;
    const threshold = event.pointerType === 'touch' ? 9 : 5;
    if (tap && Math.hypot(tap.x-point.x, tap.y-point.y) < threshold) return;
    const from = tap ?? old;
    tap = null;
    yaw -= (point.x-from.x) * .009;
    pitch = THREE.MathUtils.clamp(pitch + (point.y-from.y) * .009, -.19, 1.35);
    positionCamera();
  });
  function clearPointer(event) {
    pointers.delete(event.pointerId);
    if (tap?.id === event.pointerId) tap = null;
  }
  canvas.addEventListener('pointerup', event => {
    const isTap = tap?.id === event.pointerId &&
      Math.hypot(tap.x-event.clientX, tap.y-event.clientY) < (event.pointerType === 'touch' ? 9 : 5);
    clearPointer(event);
    if (!isTap) return;
    const bounds = canvas.getBoundingClientRect();
    pointer.set((event.clientX-bounds.left) / bounds.width * 2-1, 1-(event.clientY-bounds.top) / bounds.height * 2);
    raycaster.setFromCamera(pointer, camera);
    if (raycaster.intersectObject(character.root, true).length) onTrigger();
  });
  canvas.addEventListener('pointercancel', clearPointer);
  canvas.addEventListener('lostpointercapture', clearPointer);
  canvas.addEventListener('wheel', event => {
    event.preventDefault();
    const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1;
    zoom(Math.exp(THREE.MathUtils.clamp(event.deltaY * units * .0015, -.6, .6)));
  }, { passive: false });

  let previousTime;
  renderer.setAnimationLoop(time => {
    const delta = previousTime === undefined ? 0 : Math.min((time - previousTime) / 1000, .1);
    previousTime = time;
    update(delta);
    renderer.render(scene, camera);
  });

  return {
    setCharacter(next) {
      character.root.removeFromParent();
      character=next;
      scene.add(character.root);
      const height=character.spec.dimensions.height;
      target.y=1.06*height/1.82;
      distance=Math.max(distance,defaults.distance*height/1.82);
      positionCamera();
    },
    focus() { canvas.focus({ preventScroll: true }); },
    reset() {
      ({ yaw, pitch, distance } = defaults);
      target.y=1.06*character.spec.dimensions.height/1.82;
      distance*=character.spec.dimensions.height/1.82;
      pointers.clear();
      tap = null;
      positionCamera();
    },
  };
}
