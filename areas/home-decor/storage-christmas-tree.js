import { chestApproaches } from './storage-chest-approaches.js';

function createChristmasTree(THREE) {
  const root = new THREE.Group();
  root.name = 'Christmas tree';
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.062, .088, .57, 8),
    new THREE.MeshStandardMaterial({ color: 0x855e45, flatShading: true }));
  trunk.position.y = .285;
  root.add(trunk);

  const layers = [];
  for (const [i, [radius, height, base, color]] of [
    [.54, .65, .26, 0x426e54], [.43, .63, .60, 0x547f58], [.32, .59, .92, 0x628f64],
  ].entries()) {
    const layer = new THREE.Group();
    layer.name = 'Evergreen tier ' + (i + 1);
    layer.position.y = base;
    root.add(layer);
    const foliage = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 9),
      new THREE.MeshStandardMaterial({ color, flatShading: true }));
    foliage.position.y = height / 2;
    foliage.rotation.y = i * .24;
    layer.add(foliage);
    layers.push(layer);
  }

  const colors = [0xffad52, 0xe96558, 0x86d4d6, 0xffdf85];
  const lights = new THREE.Group();
  lights.name = 'Christmas tree lights';
  root.add(lights);
  const bulb = new THREE.IcosahedronGeometry(.044, 0);
  const strands = [
    { count: 10, radius: .477, y: .36 },
    { count: 8, radius: .373, y: .70 },
    { count: 7, radius: .263, y: 1.01 },
    { count: 5, radius: .15, y: 1.22 },
  ];
  const transform = new THREE.Object3D();
  for (const [colorIndex, color] of colors.entries()) {
    const locations = [];
    let index = 0;
    for (const [tier, strand] of strands.entries()) {
      for (let i = 0; i < strand.count; i++, index++) {
        if (index % colors.length !== colorIndex) continue;
        const angle = i * Math.PI * 2 / strand.count + tier * .39;
        locations.push([Math.sin(angle) * strand.radius, strand.y + Math.sin(angle) * .035, Math.cos(angle) * strand.radius]);
      }
    }
    const bulbs = new THREE.InstancedMesh(bulb, new THREE.MeshStandardMaterial({
      color, emissive: color, emissiveIntensity: 1.25, flatShading: true,
    }), locations.length);
    for (const [i, location] of locations.entries()) {
      transform.position.set(...location);
      transform.updateMatrix();
      bulbs.setMatrixAt(i, transform.matrix);
    }
    bulbs.computeBoundingSphere();
    lights.add(bulbs);
  }

  const silhouette = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const angle = Math.PI / 2 + i * Math.PI / 5;
    const r = i % 2 === 0 ? .188 : .081;
    silhouette[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(angle) * r, Math.sin(angle) * r);
  }
  silhouette.closePath();
  const star = new THREE.Group();
  star.name = 'Christmas tree star';
  star.position.y = 1.64;
  const starGeometry = new THREE.ExtrudeGeometry(silhouette, { depth: .045, bevelEnabled: false });
  const gold = new THREE.MeshStandardMaterial({ color: 0xffd472, emissive: 0xffad3b, emissiveIntensity: 1.15 });
  for (const angle of [0, Math.PI / 2]) {
    const face = new THREE.Mesh(starGeometry, gold);
    face.rotation.y = angle;
    star.add(face);
  }
  root.add(star);

  function show(progress, lit) {
    root.visible = progress > 0;
    trunk.scale.y = Math.max(.01, Math.min(1, progress * 5));
    for (const [i, layer] of layers.entries()) {
      const growth = THREE.MathUtils.clamp((progress - .13 - i * .19) / .23, 0, 1);
      layer.visible = growth > 0;
      layer.scale.setScalar(growth);
    }
    star.visible = progress >= .94;
    lights.visible = lit;
    gold.emissiveIntensity = lit ? 1.15 : 0;
  }
  show(0, false);
  return { root, show };
}

export function createStorageChristmasTree(THREE, { sceneId, chest, residents, reducedMotion = () => false }) {
  const tree = createChristmasTree(THREE);
  tree.root.position.y = .795;
  chest.object.add(tree.root);
  const crew = ['Dad', 'Child'].map(name => ({
    name, station: { object: chest.object, available: chest.available },
    goal: null, ready: false,
  }));
  const approaches = chestApproaches(.82, .56);
  let built = false, job = null;

  function stop() {
    job = null;
    for (const member of crew) {
      if (member.goal) residents.cancel(member.station);
      member.goal = null;
      member.ready = false;
    }
    tree.show(built ? 1 : 0, built);
  }
  function begin(building) {
    if (job || building === built || !chest.available()) return;
    job = { building, elapsed: 0, retry: 0, working: false };
  }
  function approach(member) {
    residents.requestStorageTask(member.name, member.station, {
      kind: 'christmas-tree-work', faceStation: true, approaches, seconds: Infinity, approachTimeout: 25,
      acceptApproach: goal => crew.every(other => other === member || !other.goal || goal.distanceTo(other.goal) >= .59),
      onApproach(goal) { member.goal = goal; },
      onUpdate() { member.ready = true; },
      onEnd() { member.goal = null; member.ready = false; },
    });
  }
  function update(dt) {
    if (!job) return;
    if (!chest.object.visible || (job.building && !job.working && !chest.on)) {
      stop();
      return;
    }
    if ((job.retry -= dt) <= 0) {
      for (const member of crew) if (!member.goal) approach(member);
      job.retry = .65;
    }
    if (!crew.every(member => member.ready)) return;
    if (!job.working) {
      if (chest.on) chest.toggle();
      job.working = true;
    }
    const duration = reducedMotion() ? 1.35 : 3.5;
    job.elapsed += dt;
    const progress = Math.min(1, job.elapsed / duration);
    if (progress === 1) {
      built = job.building;
      stop();
      return;
    }
    tree.show(job.building ? progress : 1 - progress, false);
  }

  return {
    tapTarget: {
      id: 'storage-christmas-tree', object: tree.root, sceneId, silent: true,
      onTap() { begin(false); },
    },
    open(station) { if (station === chest && station.on) begin(true); },
    canToggleLid: () => !built && !job?.working,
    cancel(station) { if (station === chest && job) stop(); },
    update,
    captureState: () => built,
    restoreState(state) {
      built = Boolean(state);
      if (built && chest.on) chest.toggle();
      stop();
    },
  };
}
