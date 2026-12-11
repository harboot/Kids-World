// Low-poly fans in front of the stage. Purely decorative: six instanced meshes, no collision,
// no tap targets and no per-frame allocation. They only move while the show power is on.
export const audienceGround = -.9;
const rows = [{ z: 3.0, count: 15, spread: 9.2 }, { z: 3.55, count: 14, spread: 9.6 }, { z: 4.1, count: 15, spread: 10.2 }];
const shirts = [0xe9748f, 0x7fb8e6, 0xf3c565, 0x9ad3a0, 0xb99be6, 0xf09a6b, 0x6fd0cf];
const skins = [0xf2c9a5, 0xd9a07a, 0xa86f4c, 0x7b4b34, 0xf6d6bd];
const hairs = [0x2b1d1a, 0x5a3825, 0xd8a84b, 0x1c1c26, 0xb04a3b];

function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function createConcertAudience({ THREE, scene, reducedMotion }) {
  const fans = [];
  rows.forEach((row, r) => {
    for (let i = 0; i < row.count; i++) {
      const seed = r * 31 + i + 1;
      fans.push({
        x: (i / (row.count - 1) - .5) * row.spread + (hash(seed) - .5) * .28,
        z: row.z + (hash(seed + 7) - .5) * .22,
        scale: .84 + hash(seed + 13) * .3,
        phase: hash(seed + 19) * Math.PI * 2,
        speed: 3.4 + hash(seed + 23) * 2.2,
        shirt: shirts[Math.floor(hash(seed + 29) * shirts.length)],
        skin: skins[Math.floor(hash(seed + 37) * skins.length)],
        hair: hairs[Math.floor(hash(seed + 41) * hairs.length)],
        pants: hash(seed + 43) > .5 ? 0x38354d : 0x4a5775,
      });
    }
  });

  const group = new THREE.Group();
  group.name = 'Concert audience';
  const material = new THREE.MeshStandardMaterial({ roughness: .85, flatShading: true });
  const arm = new THREE.BoxGeometry(.07, .3, .07);
  arm.translate(0, -.15, 0);
  const parts = {
    legs: new THREE.BoxGeometry(.2, .26, .13),
    torso: new THREE.BoxGeometry(.26, .34, .15),
    head: new THREE.IcosahedronGeometry(.115, 0),
    hair: new THREE.IcosahedronGeometry(.12, 0),
    armLeft: arm,
    armRight: arm,
  };
  const meshes = {};
  for (const [name, geometry] of Object.entries(parts)) {
    const mesh = new THREE.InstancedMesh(geometry, material, fans.length);
    mesh.name = `Audience ${name}`;
    mesh.frustumCulled = false;
    meshes[name] = mesh;
    group.add(mesh);
  }
  const color = new THREE.Color();
  fans.forEach((fan, i) => {
    meshes.legs.setColorAt(i, color.setHex(fan.pants));
    meshes.torso.setColorAt(i, color.setHex(fan.shirt));
    meshes.head.setColorAt(i, color.setHex(fan.skin));
    meshes.hair.setColorAt(i, color.setHex(fan.hair));
    meshes.armLeft.setColorAt(i, color.setHex(fan.skin));
    meshes.armRight.setColorAt(i, color.setHex(fan.skin));
  });
  scene.add(group);

  const dummy = new THREE.Object3D();
  function put(mesh, index, x, y, z, rotationZ = 0, scale = 1) {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, 0, rotationZ);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
  }
  // A still crowd keeps its arms half raised; a lively one jumps, sways and waves.
  function pose(clock, lively) {
    fans.forEach((fan, i) => {
      const wave = lively ? Math.sin(clock * fan.speed + fan.phase) : 0;
      const jump = lively ? Math.max(0, wave) * .13 : 0;
      const sway = lively ? Math.sin(clock * fan.speed * .5 + fan.phase) * .05 : 0;
      const { x, z, scale } = fan;
      const base = audienceGround + jump;
      const s = scale;
      const sx = x + sway;
      put(meshes.legs, i, x, base + .13 * s, z, 0, s);
      put(meshes.torso, i, sx, base + .43 * s, z, sway * .6, s);
      put(meshes.head, i, sx, base + .72 * s, z, 0, s);
      put(meshes.hair, i, sx, base + .76 * s, z + .015 * s, 0, s);
      const raise = lively ? 2.55 + wave * .45 : 1.0;
      for (const [mesh, side] of [[meshes.armLeft, -1], [meshes.armRight, 1]]) {
        const swing = lively ? Math.sin(clock * fan.speed + fan.phase + (side > 0 ? 1.3 : 0)) * .3 : 0;
        put(mesh, i, sx + side * .16 * s, base + .56 * s, z, side * (raise + swing * side * -1), s);
      }
    });
    for (const mesh of Object.values(meshes)) mesh.instanceMatrix.needsUpdate = true;
  }

  let clock = 0, lively = false, dirty = true;
  pose(0, false);
  return {
    group, count: fans.length,
    setPower(active) {
      if (lively !== active) dirty = true;
      lively = active;
    },
    update(dt) {
      const moving = lively && !reducedMotion?.();
      if (moving) clock += dt;
      else if (!dirty) return;
      dirty = false;
      pose(clock, moving);
    },
    dispose() {
      group.removeFromParent();
      material.dispose();
      for (const geometry of new Set(Object.values(parts))) geometry.dispose();
      for (const mesh of Object.values(meshes)) mesh.dispose();
    },
  };
}
