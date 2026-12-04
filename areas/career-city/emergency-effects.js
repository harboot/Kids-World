export function createDispatchMarker(THREE, kit, scene) {
  const root = new THREE.Group();
  root.name = 'Emergency objective marker';
  scene.add(root);
  const arrow = kit.part(root, 'gem', 0xffd258, 0, 0.23, 0, 0.87, 1.32, 0.87, true);
  const ring = kit.part(root, 'ring', 0xffdc71, 0, 0.47, 0, 1.35, 1, 1.35, true);
  root.visible = false;
  return {
    point(position, time, reduced, height = 4.3) {
      root.visible = true;
      root.position.set(position.x, (position.y ?? 0) + height, position.z);
      arrow.rotation.y = reduced ? Math.PI / 4 : time * 0.9;
      arrow.position.y = reduced ? 0.23 : 0.23 + Math.sin(time * 3) * 0.18;
      ring.rotation.y = arrow.rotation.y;
    },
    clear() { root.visible = false; },
  };
}

export function createFireCheckpoint(THREE, scene, name = 'Fire response checkpoint', beamHeight = 42, ringRadius = 1.83) {
  const root = new THREE.Group();
  root.name = name;
  const color = new THREE.Color();
  const glow = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.24, depthWrite: false, fog: false,
    side: THREE.DoubleSide, toneMapped: false });
  const solid = new THREE.MeshBasicMaterial({ toneMapped: false, fog: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.75, beamHeight, 12, 1, true), glow);
  beam.position.y = beamHeight/2;
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, beamHeight, 8, 1, true), glow);
  core.position.y = beamHeight/2;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(ringRadius, 0.095, 7, 32).rotateX(-Math.PI / 2), solid);
  ring.position.y = 0.12;
  root.add(beam, core, ring);
  root.visible = false;
  scene.add(root);
  return {
    show(point, returning = false) {
      root.position.set(point.x, point.y ?? 0.03, point.z);
      color.setHex(returning ? 0xffcb5b : 0xff3a35);
      glow.color.copy(color);
      solid.color.copy(color);
      root.visible = true;
    },
    clear() { root.visible = false; },
  };
}

export function createFireEffects(THREE, kit, scene) {
  const fire = new THREE.Group(), water = new THREE.Group();
  fire.name = 'House fire';
  water.name = 'Fire engine water';
  scene.add(fire, water);
  const flames = [], smoke = [];
  // Rounded, tapered flame tongues instead of spinning octahedrons.
  const tongue = new THREE.LatheGeometry([
    [0,0], [0.22,0.02], [0.34,0.19], [0.30,0.43],
    [0.19,0.67], [0.09,0.86], [0,1],
  ].map(([r,y]) => new THREE.Vector2(r,y)), 10);
  const flameMaterials = [0xee4d19, 0xff781e, 0xffb02e, 0xffe26a].map(color =>
    new THREE.MeshBasicMaterial({ color, toneMapped: false }));
  function flamePart(material) {
    const mesh = new THREE.Mesh(tongue, material);
    fire.add(mesh);
    return mesh;
  }
  const clusterCount = 5, tonguesPerCluster = 7, emberCount = 25;
  let clusters = [], normalX = 0, normalZ = 1;
  for (let i = 0; i < clusterCount * tonguesPerCluster; i++) {
    const j = i % tonguesPerCluster, angle = j * 2.39996;
    const radius = j === 0 ? 0 : 0.10 + (j % 3) * 0.11;
    const flame = flamePart(flameMaterials[i % 2]);
    const core = flamePart(flameMaterials[2 + i % 2]);
    flames.push({ flame, core, cluster: Math.floor(i / tonguesPerCluster),
      x: Math.cos(angle) * radius, z: Math.sin(angle) * radius,
      height: 0.78 + (j % 4) * 0.28 });
  }
  // Soft-edged transparent smoke puffs. Each puff fades at the end of its life
  // rather than abruptly jumping back to the source.
  const smokeGeometry = new THREE.IcosahedronGeometry(1, 1);
  for (let i = 0; i < 30; i++) {
    const material = new THREE.MeshBasicMaterial({ color: 0x41464a, transparent: true,
      opacity: 0, depthWrite: false });
    const cloud = new THREE.Mesh(smokeGeometry, material);
    fire.add(cloud);
    smoke.push(cloud);
  }
  const count = 48, splashes = 12;
  const embers = kit.particles(fire, Array.from({ length: emberCount }, (_, i) => i % 2 ? 0xffa333 : 0xffdf74));
  const drops = kit.particles(water, Array.from({ length: count + splashes }, (_, index) =>
    index >= count ? 0xc2edfa : index % 3 ? 0x9fe1f8 : 0xe9faff));

  function clear() { fire.visible = water.visible = false; }
  clear();
  return {
    setTarget(point) {
      fire.position.set(point.x, point.y, point.z);
      normalX = point.sideX ?? 0; normalZ = point.sideZ ?? 1;
      fire.rotation.y = Math.atan2(normalX, normalZ);
      fire.scale.setScalar(1);
      const span = point.facadeSpan ?? 8;
      // Four low sources along the facade, plus an attached window/upper-wall source.
      clusters = [-0.33, -0.12, 0.12, 0.33].map((fraction, i) => ({
        x: fraction * span, y: 0.16 - point.y, z: 0.04 + (i % 2) * 0.09,
        size: i % 2 ? 1.15 : 0.98,
      }));
      clusters.push({ x: span * 0.21, y: (point.floors > 1 ? 3.95 : 1.18) - point.y,
        z: 0.01, size: 0.82 });
      fire.visible = true;
    },
    update(time, strength, source, reduced, aim) {
      const visibleSize = 0.18 + 0.82 * strength;
      fire.scale.setScalar(visibleSize);
      // Cancel root scaling for cluster anchors so sources remain attached
      // to their respective walls as individual flames shrink.
      for (const [i, { flame, core, x, z, height, cluster }] of flames.entries()) {
        const anchor = clusters[cluster];
        const phase = time * 7.2 + i * 1.91;
        const pulse = reduced ? 0 : Math.sin(phase) * 0.65 + Math.sin(phase * 1.73) * 0.35;
        const sway = reduced ? 0 : Math.sin(time * 4.2 + i * 0.79);
        const ax = anchor.x / visibleSize, ay = anchor.y / visibleSize, az = anchor.z / visibleSize;
        flame.position.set(ax + x + sway * 0.065, ay, az + z);
        flame.scale.set(anchor.size * (1 + pulse * 0.14), anchor.size * height * (1 + pulse * 0.23), 0.84 + pulse * 0.10);
        flame.rotation.set(sway * 0.09, i * 2.4, -sway * 0.16);
        core.position.set(ax + x + sway * 0.035, ay + 0.012, az + z + 0.08);
        core.scale.set(0.66 * anchor.size, anchor.size * height * (0.61 + pulse * 0.10), 0.65);
        core.rotation.copy(flame.rotation);
      }
      for (let i = 0; i < emberCount; i++) {
        const anchor = clusters[i % clusterCount];
        const t = ((reduced ? 0 : time * (0.5 + i % 3 * 0.12)) + i / emberCount) % 1;
        const size = (1 - t) * 0.11 + 0.02;
        embers.pose(i, anchor.x / visibleSize + Math.sin(i * 2.4 + t * 3) * (0.20 + t * 0.35),
          anchor.y / visibleSize + 0.55 + t * 2.7,
          anchor.z / visibleSize + 0.20 + t * 0.30, size, size * 1.5, size);
      }
      embers.refresh();
      for (const [i, cloud] of smoke.entries()) {
        const progress = ((reduced ? 0 : time * 0.29) + i / smoke.length) % 1;
        const spread = 0.18 + progress * 1.3;
        const drift = reduced ? 0 : Math.sin(time * 0.7 + i * 2.4);
        const anchor = clusters[i % clusterCount];
        cloud.position.set(anchor.x / visibleSize + progress * 0.70 + Math.sin(i * 2.4 + progress * 2) * spread * 0.52,
          anchor.y / visibleSize + 1.0 + progress * 5.8,
          anchor.z / visibleSize + 0.30 + progress * 0.75 + Math.cos(i * 2.4 + progress) * spread * 0.18);
        const size = 0.36 + progress * 1.17;
        cloud.scale.set(size * (1.05 + drift * 0.09), size * 0.82, size);
        cloud.rotation.set(progress * 0.8, i * 2.4 + progress, drift * 0.2);
        cloud.material.color.setRGB(0.13 + progress * 0.25, 0.145 + progress * 0.25, 0.15 + progress * 0.25);
        cloud.material.opacity = Math.min(1, progress * 12) * Math.pow(1 - progress, 0.85) * (0.18 + strength * 0.31);
      }
      water.visible = Boolean(source);
      if (!source) return;
      const destination = aim ?? fire.position;
      const distance = Math.hypot(source.x - destination.x, source.z - destination.z);
      for (let i = 0; i < count; i++) {
        const t = ((reduced ? 0 : time * 2.65) + i / count) % 1;
        const splash = Math.sin(i * 13.9) * t * 0.38;
        drops.pose(i, THREE.MathUtils.lerp(source.x, destination.x, t) + splash,
          THREE.MathUtils.lerp(source.y, destination.y + 0.19, t) + Math.sin(Math.PI * t) * distance * 0.095,
          THREE.MathUtils.lerp(source.z, destination.z, t) - splash, 0.14, 0.17 + t * 0.065, 0.14);
      }
      for (let i = 0; i < splashes; i++) {
        const t = reduced ? i / splashes : (time * 3 + i / splashes) % 1;
        drops.pose(count + i, destination.x + Math.cos(i * 2.4) * t * 0.67,
          destination.y + 0.17 + t * 0.69, destination.z + Math.sin(i * 2.4) * t * 0.67, 0.28, 0.25, 0.28);
      }
      drops.refresh();
    },
    clear,
  };
}

export function createStretcher(THREE, kit, scene) {
  const root = new THREE.Group();
  root.name = 'Wheeled stretcher';
  scene.add(root);
  kit.part(root, 'box', 0x497782, 0, 0.76, 0, 0.69, 0.14, 2.03);
  kit.part(root, 'box', 0xf6e9c8, 0, 0.85, 0, 0.64, 0.12, 1.99);
  for (const side of [-1, 1]) {
    kit.part(root, 'box', 0xa6b5b2, side * 0.35, 0.95, 0.03, 0.048, 0.09, 1.42);
    for (const end of [-1, 1]) {
      kit.part(root, 'box', 0xa6b5b2, side * 0.26, 0.36, end * 0.59, 0.053, 0.62, 0.071);
      kit.part(root, 'wheel', 0x343e48, side * 0.28, 0.135, end * 0.61, 0.09, 0.27, 0.27);
    }
  }
  kit.batchParts(root);
  root.visible = false;
  return root;
}
