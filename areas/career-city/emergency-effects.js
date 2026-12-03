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

export function createFireCheckpoint(THREE, scene) {
  const root = new THREE.Group();
  root.name = 'Fire response checkpoint';
  const color = new THREE.Color();
  const glow = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.24, depthWrite: false, fog: false,
    side: THREE.DoubleSide, toneMapped: false });
  const solid = new THREE.MeshBasicMaterial({ toneMapped: false, fog: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.75, 42, 12, 1, true), glow);
  beam.position.y = 21;
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 42, 8, 1, true), glow);
  core.position.y = 21;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.83, 0.095, 7, 32).rotateX(-Math.PI / 2), solid);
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
  for (let i = 0; i < 12; i++) {
    const angle = i * 2.4, radius = i === 0 ? 0 : 0.35 + (i % 4) * 0.23;
    const flame = kit.part(fire, 'gem', i % 2 ? 0xf47c30 : 0xef5338,
      Math.cos(angle) * radius, 0.2, Math.sin(angle) * radius, 0.65, 1.52, 0.63, true);
    const core = kit.part(fire, 'gem', 0xffc749, flame.position.x * 0.93, 0.085,
      flame.position.z * 1.12 + 0.035, 0.4, 0.91, 0.41, true);
    flames.push({ flame, core, x: flame.position.x, z: flame.position.z });
  }
  for (let i = 0; i < 8; i++) smoke.push(kit.part(fire, 'gem', i % 2 ? 0x67757b : 0x899195, 0, 0, 0, 1, 1, 1));
  const count = 48, splashes = 12;
  const embers = kit.particles(fire, Array.from({ length: 14 }, (_, i) => i % 2 ? 0xffa333 : 0xffdf74));
  const drops = kit.particles(water, Array.from({ length: count + splashes }, (_, index) =>
    index >= count ? 0xc2edfa : index % 3 ? 0x9fe1f8 : 0xe9faff));

  function clear() { fire.visible = water.visible = false; }
  clear();
  return {
    setTarget(point) {
      fire.position.set(point.x, point.y, point.z);
      fire.visible = true;
    },
    update(time, strength, source, reduced, aim) {
      const visibleSize = 0.18 + 0.82 * strength;
      fire.scale.setScalar(visibleSize);
      for (const [i, { flame, core, x, z }] of flames.entries()) {
        const pulse = reduced ? 0 : Math.sin(time * 9 + i * 1.6);
        flame.scale.set(0.65 + pulse * 0.13, 1.53 + pulse * 0.56, 0.63 + pulse * 0.09);
        flame.position.set(x + pulse * 0.12, 0.36 + pulse * 0.13, z);
        flame.rotation.set(pulse * 0.23, reduced ? i : time * 1.6 + i, -pulse * 0.28);
        core.scale.set(0.4 + pulse * 0.07, 0.91 + pulse * 0.24, 0.41);
        core.position.y = 0.16 + pulse * 0.08;
        core.rotation.y = -flame.rotation.y;
      }
      for (let i = 0; i < 14; i++) {
        const t = ((reduced ? 0 : time * (0.5 + i % 3 * 0.12)) + i / 14) % 1;
        const size = (1 - t) * 0.14 + 0.025;
        embers.pose(i, Math.sin(i * 2.4 + t * 3) * (0.3 + t), 0.5 + t * 3.3,
          Math.cos(i * 2.4) * (0.35 + t * 0.5), size, size * 1.5, size);
      }
      embers.refresh();
      for (const [i, cloud] of smoke.entries()) {
        const progress = reduced ? i / smoke.length : (time * 0.43 + i / smoke.length) % 1;
        cloud.position.set(progress * 1.15, 1.1 + progress * 4.3, Math.sin(progress * 3.8 + i) * 0.36);
        cloud.scale.setScalar(0.55 + progress * 1.24);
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
