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

export function createFireEffects(THREE, kit, scene) {
  const fire = new THREE.Group(), water = new THREE.Group();
  fire.name = 'House fire';
  water.name = 'Fire engine water';
  scene.add(fire, water);
  const flames = [], smoke = [];
  for (let i = 0; i < 7; i++) {
    const angle = i * 2.4, radius = i === 0 ? 0 : 0.32 + (i % 3) * 0.19;
    const flame = kit.part(fire, 'gem', i % 2 ? 0xf47c30 : 0xef5338,
      Math.cos(angle) * radius, 0.2, Math.sin(angle) * radius, 0.65, 1.52, 0.63, true);
    const core = kit.part(fire, 'gem', 0xffc749, flame.position.x * 0.93, 0.085,
      flame.position.z * 1.12 + 0.035, 0.4, 0.91, 0.41, true);
    flames.push({ flame, core });
  }
  for (let i = 0; i < 5; i++) smoke.push(kit.part(fire, 'gem', i % 2 ? 0x67757b : 0x899195, 0, 0, 0, 1, 1, 1));
  const count = 28, splashes = 6;
  const drops = kit.particles(water, Array.from({ length: count + splashes }, (_, index) =>
    index >= count ? 0xc2edfa : index % 3 ? 0x9fe1f8 : 0xe9faff));

  function clear() { fire.visible = water.visible = false; }
  clear();
  return {
    setTarget(point) {
      fire.position.set(point.x, point.y, point.z);
      fire.visible = true;
    },
    update(time, strength, source, reduced) {
      const visibleSize = 0.18 + 0.82 * strength;
      fire.scale.setScalar(visibleSize);
      for (const [i, { flame, core }] of flames.entries()) {
        flame.scale.y = 1.53 + (reduced ? 0 : Math.sin(time * 9 + i * 1.6) * 0.36);
        flame.rotation.y = reduced ? i : time * 1.6 + i;
        core.rotation.y = -flame.rotation.y;
      }
      for (const [i, cloud] of smoke.entries()) {
        const progress = reduced ? i / smoke.length : (time * 0.43 + i / smoke.length) % 1;
        cloud.position.set(progress * 1.15, 1.1 + progress * 4.3, Math.sin(progress * 3.8 + i) * 0.36);
        cloud.scale.setScalar(0.55 + progress * 1.24);
      }
      water.visible = Boolean(source);
      if (!source) return;
      const destination = fire.position;
      const distance = Math.hypot(source.x - destination.x, source.z - destination.z);
      for (let i = 0; i < count; i++) {
        const t = ((reduced ? 0 : time * 2.65) + i / count) % 1;
        const splash = Math.sin(i * 13.9) * t * 0.2;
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
