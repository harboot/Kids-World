import { teeth } from './happy-teeth-layout.js';

// Brown plaque spots on the front of a big tooth model. `set(progress)` hides them one by one while
// the player scrubs; `sparkle()` plays a short twinkle when the tooth is clean. Built once per tooth.
const spots = [[-0.3, 1.2], [0.3, 1.2], [0, 1.24], [-0.33, 0.8], [0.33, 0.8], [0, 0.74], [-0.31, 1.0], [0.31, 1.0]];

export function createToothPlaque(THREE, kit, host) {
  const group = new THREE.Group();
  group.name = 'Tooth plaque';
  host.model.add(group);
  const plaque = kit.matte(0xa88a3a), twinkle = kit.matte(0xfff6b0);
  const items = spots.map(([x, y], i) => {
    const mesh = kit.mesh(kit.box, plaque, x, y, 0.37, 0.15 + (i % 3) * 0.02, 0.13, 0.04, group);
    mesh.rotation.z = i * 0.7;
    return mesh;
  });
  const stars = [[-0.45, 1.45], [0.45, 1.4], [0, 1.6], [-0.5, 0.75], [0.5, 0.8]].map(([x, y]) => {
    const star = new THREE.Group();
    star.position.set(x, y, 0.5);
    kit.mesh(kit.box, twinkle, 0, 0, 0, 0.2, 0.05, 0.05, star);
    kit.mesh(kit.box, twinkle, 0, 0, 0, 0.05, 0.2, 0.05, star);
    star.visible = false;
    group.add(star);
    return star;
  });
  let time = 0, glow = 0, progress = 0;
  const api = {
    // Plaque for a new patient.
    dirty() { progress = 0; glow = 0; api.set(0); },
    set(value) {
      progress = value;
      items.forEach((mesh, i) => { mesh.visible = value < (i + 1) / items.length; });
    },
    sparkle(seconds) { glow = seconds; time = 0; },
    update(dt) {
      if (glow <= 0) { for (const star of stars) star.visible = false; host.model.scale.setScalar(1); return; }
      glow -= dt; time += dt;
      stars.forEach((star, i) => {
        star.visible = true;
        star.scale.setScalar(Math.max(0.01, 0.6 + 0.6 * Math.sin(time * 9 + i * 1.3)));
        star.rotation.z = time * 2 + i;
      });
      host.model.scale.setScalar(1 + 0.05 * Math.sin(time * 10));
    },
    get progress() { return progress; },
    host,
  };
  api.set(0);
  return api;
}
