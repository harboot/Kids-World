import { snowflake } from './palace.js';

const duration = 2.8;
const costumeChange = 0.5;
const crystalCount = 18;
const transformCue = [
  [65, { duration: 0.76, level: 0.10, wave: 'triangle' }],
  [72, { duration: 0.73, level: 0.13 }, 0.52],
  [84, { duration: 1.0, level: 0.16 }, 1.21],
  [89, { duration: 0.86, level: 0.12 }, 1.40],
  [77, { duration: 0.72, level: 0.10 }, 1.88],
];

export function buildElsaMagic(THREE, builder, { person, head, chest, skirt, arms, yaw },
  { canTransform, playCue, reducedMotion }) {
  const { group, ice, materials } = builder;
  const baseY = person.position.y;
  const baseSkirtColor = skirt.material.color.clone();
  const baseSkirtScale = skirt.scale.clone();
  const royalColor = new THREE.Color(0x92e8ff);
  const regalia = buildRegalia(THREE, builder, head, chest);

  const effect = group('Elsa ice transformation', person.position.x, baseY, person.position.z);
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: 0xaee8ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.023, 6, 36), ringMaterial);
  ring.rotation.x = -Math.PI / 2;
  effect.add(ring);
  const shards = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), ice(0xb5f5ff, 0x69b7dc), crystalCount);
  shards.frustumCulled = false;
  effect.add(shards);
  const glow = new THREE.PointLight(0x9be6ff, 0, 5.5, 2);
  effect.add(glow);
  const shard = new THREE.Object3D();
  effect.visible = false;
  for (const part of regalia) part.visible = false;

  let majestic = false;
  let changed = false;
  let running = false;
  let elapsed = 0;
  let spinStart = yaw;
  let approachYaw = yaw;

  function setCostume(value) {
    majestic = value;
    for (const part of regalia) part.visible = majestic;
    skirt.material.color.copy(majestic ? royalColor : baseSkirtColor);
    skirt.scale.copy(baseSkirtScale);
    if (majestic) {
      skirt.scale.x *= 1.56;
      skirt.scale.z *= 1.24;
    }
  }

  function finish() {
    if (!changed) setCostume(!majestic);
    running = false;
    effect.visible = false;
    glow.intensity = 0;
    person.position.y = baseY;
  }

  const interaction = {
    x: person.position.x, z: person.position.z, radius: 2.65,
    anchorY: baseY + 1.44, requiresView: true, silent: true,
    get label() { return majestic ? "Restore Elsa's outfit" : 'Transform Elsa'; },
    reachable: player => Math.abs(player.y - baseY - 1.68) < 0.9,
    get active() { return canTransform() && !running; },
    act() {
      if (!this.active) return;
      spinStart = approachYaw;
      elapsed = 0;
      changed = reducedMotion();
      if (changed) setCostume(!majestic);
      running = true;
      effect.visible = true;
      ring.material.opacity = 0;
      shards.visible = false;
      playCue(transformCue);
    },
  };

  return {
    interaction,
    update(dt, still, dancing, player) {
      if (player) {
        const dx = player.x - person.position.x;
        const dz = player.z - person.position.z;
        if (dx * dx + dz * dz > 0.2) approachYaw = Math.atan2(dx, dz);
      }
      if (!running) return;
      elapsed += dt;
      const progress = elapsed / (still ? 0.72 : duration);
      if (progress >= 1 || dancing) {
        finish();
        return;
      }

      if (!changed && progress >= costumeChange) {
        changed = true;
        setCostume(!majestic);
      }
      const arc = Math.sin(Math.PI * progress);
      const flash = Math.sin(Math.PI * progress) ** 3;
      const lift = still ? 0 : arc * 0.88;
      person.position.y = baseY + lift;
      if (!still) {
        person.rotation.y = spinStart + THREE.MathUtils.smoothstep(progress, 0, 1) * Math.PI * 2;
        head.rotation.set(-0.15 * arc, 0, 0);
        for (const [side, shoulder, elbow] of arms) {
          shoulder.rotation.set(-0.28 - arc * 0.45, 0, side * (0.12 + arc * 0.96));
          elbow.rotation.x = -0.34 * arc;
        }
      }

      ring.material.opacity = flash * 0.83;
      ring.scale.setScalar(0.42 + (still ? 0.35 : arc * 0.57));
      ring.position.y = still ? 0.13 : 0.1 + lift * 0.32;
      glow.position.y = 1.05 + lift;
      glow.intensity = flash * 21;
      shards.visible = !still;
      if (still) return;

      for (let i = 0; i < crystalCount; i++) {
        const angle = i * Math.PI * 2 / crystalCount + progress * 7;
        const radius = 0.48 + arc * (0.35 + (i % 3) * 0.22);
        shard.position.set(Math.cos(angle) * radius, 0.24 + lift + (i % 6) * 0.22, Math.sin(angle) * radius);
        shard.rotation.set(angle * 0.38, angle, i * 0.48);
        const size = arc * (0.046 + (i % 4) * 0.015);
        shard.scale.set(size, size * 1.8, size);
        shard.updateMatrix();
        shards.setMatrixAt(i, shard.matrix);
      }
      shards.instanceMatrix.needsUpdate = true;
    },
    reset() {
      running = changed = false;
      elapsed = 0;
      approachYaw = yaw;
      effect.visible = false;
      glow.intensity = 0;
      person.position.y = baseY;
      setCostume(false);
    },
  };
}

function buildRegalia(THREE, builder, head, chest) {
  const { group, part, ice, materials } = builder;
  const tiara = group('Elsa crystal tiara', 0, 0.215, 0.09, head);
  const crystal = ice(0x9ce8ff, 0x2a667f);
  part(tiara, 'box', materials.silver, 0, 0, 0, 0.19, 0.026, 0.08);
  for (let i = -2; i <= 2; i++) {
    const height = 0.096 - Math.abs(i) * 0.023;
    part(tiara, 'gem', crystal, i * 0.045, height * 0.61, 0.012, 0.034, height, 0.023);
  }

  const cape = group('Elsa royal ice cape', 0, 0, 0, chest);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([
    -0.17, 0.14, -0.083, 0, 0.15, -0.11, 0.17, 0.14, -0.083,
    -0.32, -0.62, -0.18, 0, -0.58, -0.26, 0.32, -0.62, -0.18,
    -0.53, -1.39, -0.50, 0, -1.48, -0.56, 0.53, -1.39, -0.50,
  ], 3));
  geometry.setIndex([0, 3, 4, 0, 4, 1, 1, 4, 5, 1, 5, 2, 3, 6, 7, 3, 7, 4, 4, 7, 8, 4, 8, 5]);
  geometry.computeVertexNormals();
  const fabric = new THREE.MeshLambertMaterial({
    color: 0x4babdf, emissive: 0x163748, flatShading: true, side: THREE.DoubleSide,
  });
  cape.add(new THREE.Mesh(geometry, fabric));
  for (const side of [-1, 1]) {
    part(cape, 'gem', crystal, side * 0.16, 0.12, 0.07, 0.074, 0.095, 0.055);
    part(cape, 'gem', materials.pearl, side * 0.25, -1.30, -0.49, 0.10, 0.17, 0.038);
  }
  snowflake(builder, cape, materials.silver, 0, -0.21, 0.135, 0.10);
  return [tiara, cape];
}
