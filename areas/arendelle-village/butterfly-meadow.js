import { EYE_HEIGHT } from '../../core/player.js';
import { seededRandom } from '../../core/random.js';

const site = { x: -22.94, z: -24.52 };
const flightSeconds = 30;
const triggerRadius = 3.15;
const spreadScale = 1.4;
const butterflyCount = 18;
const flowerColors = [0xffce6e, 0xdc7195, 0xb297df, 0xec9063, 0xf5e6bc, 0x89b9d5];
const wingColors = [0xf5a657, 0xc296e7, 0x66c4dc, 0xec84ad, 0xf4d569, 0x8ad2a4];
const cue = [[77, { duration: 0.24, level: 0.11 }],
  [81, { duration: 0.29, level: 0.10 }, 0.11], [89, { duration: 0.34, level: 0.09 }, 0.24]];
const ease = t => t * t * (3 - 2 * t);

export function createButterflyMeadow({ THREE, scene, kit, terrain, isActive, notify, playCue, onComplete }) {
  const ground = terrain.getGroundHeight;
  const { group, beam, part } = kit;
  const random = seededRandom(9206);
  const meadow = group('Butterfly Meadow flowers', site.x, 0, site.z);
  for (let i = 0; i < 84; i++) {
    const a = random() * Math.PI * 2;
    const r = Math.sqrt(random()) * 3.0 * spreadScale;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r * 0.78;
    const y = ground(site.x + x, site.z + z);
    const stem = 0.22 + random() * 0.27;
    const color = flowerColors[i % flowerColors.length];
    beam(meadow, 0x517445, [x, y, z], [x, y + stem, z], 0.024);
    for (const side of [-1, 1]) {
      part(meadow, 'rock', 0x6b914b, x + side * 0.075, y + stem * 0.48, z,
        0.108, 0.031, 0.056, { rotation: [0, a, side * 0.35] });
    }
    part(meadow, 'rock', color, x, y + stem, z, 0.121, 0.064, 0.121);
    part(meadow, 'rock', i % 2 ? 0xffe1a0 : 0xbf783f, x, y + stem + 0.045, z, 0.045, 0.032, 0.044);
  }

  const geometry = new THREE.SphereGeometry(1, 8, 5);
  const material = new THREE.MeshLambertMaterial({ flatShading: true });
  const swarm = new THREE.InstancedMesh(geometry, material, butterflyCount * 5);
  swarm.name = 'Butterfly Meadow swarm';
  swarm.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const base = ground(site.x, site.z);
  swarm.boundingSphere = new THREE.Sphere(new THREE.Vector3(site.x, base + 1.7, site.z), 6);
  scene.add(swarm);

  const color = new THREE.Color();
  const butterfly = new THREE.Object3D();
  const pivot = new THREE.Object3D();
  const shape = new THREE.Object3D();
  const matrix = new THREE.Matrix4();
  const insects = Array.from({ length: butterflyCount }, (_, i) => {
    const phase = i * Math.PI * 2 / butterflyCount;
    const radius = (0.55 + random() * 2.26) * spreadScale;
    const x = site.x + Math.cos(phase) * radius;
    const z = site.z + Math.sin(phase) * radius * 0.72;
    swarm.setColorAt(5 * i, color.setHex(0x554239));
    for (let wing = 1; wing < 5; wing++) {
      color.setHex(wingColors[i % wingColors.length]).multiplyScalar(wing % 2 ? 1 : 0.78);
      swarm.setColorAt(5 * i + wing, color);
    }
    return { x, z, y: ground(x, z) + 0.55, phase, radius, size: 0.77 + random() * 0.46 };
  });

  let complete = false;
  let armed = true;
  let time = flightSeconds;
  function pose(elapsed, still) {
    const flight = ease(Math.max(0, Math.min(1, time / 2.1, (flightSeconds - time) / 3.8)));
    insects.forEach(({ x, y, z, phase, radius, size }, i) => {
      const angle = phase + (still ? 0 : time * (0.51 + (i % 4) * 0.072));
      const sweep = radius + 0.48 * spreadScale;
      const flightX = site.x + Math.cos(angle) * sweep;
      const flightZ = site.z + Math.sin(angle) * sweep * 0.79;
      const rise = 0.68 + i % 5 * 0.29 + (still ? 0 : Math.sin(time * 2.2 + phase) * 0.26);
      butterfly.position.set(x + (flightX - x) * flight, y + rise * flight, z + (flightZ - z) * flight);
      butterfly.rotation.y = angle + Math.PI;
      butterfly.scale.setScalar(size);
      butterfly.updateMatrix();
      shape.position.set(0, 0, 0);
      shape.rotation.set(0, 0, 0);
      shape.scale.set(0.027, 0.028, 0.14);
      shape.updateMatrix();
      swarm.setMatrixAt(i * 5, matrix.multiplyMatrices(butterfly.matrix, shape.matrix));

      const flap = still ? 0.32 : 0.20 + Math.sin(elapsed * (flight > 0 ? 24 : 5) + phase) * (flight > 0 ? 0.76 : 0.13);
      for (const side of [-1, 1]) {
        pivot.rotation.z = side * flap;
        pivot.updateMatrix();
        for (let wing = 0; wing < 2; wing++) {
          shape.position.set(side * (wing === 0 ? 0.114 : 0.088), 0, wing === 0 ? 0.047 : -0.083);
          shape.rotation.set(0, side * (wing === 0 ? -0.27 : 0.27), 0);
          shape.scale.set(wing === 0 ? 0.126 : 0.092, 0.014, wing === 0 ? 0.103 : 0.081);
          shape.updateMatrix();
          swarm.setMatrixAt(i * 5 + (side === -1 ? 1 : 3) + wing,
            matrix.multiplyMatrices(butterfly.matrix, pivot.matrix).multiply(shape.matrix));
        }
      }
    });
    swarm.instanceMatrix.needsUpdate = true;
    swarm.computeBoundingSphere();
  }

  return {
    interactions: [],
    mission: {
      id: 'butterfly-meadow', title: 'Visit the Butterfly Meadow', total: 1,
      get current() { return Number(complete); },
      get complete() { return complete; },
    },
    reset() {
      complete = false;
      armed = true;
      time = flightSeconds;
      pose(0, true);
    },
    update(dt, player, elapsed, still, frameElapsed) {
      const wasFlying = time < flightSeconds;
      time = Math.min(flightSeconds, time + frameElapsed);
      if (player) {
        const distance = Math.hypot(player.x - site.x, player.z - site.z);
        if (distance >= triggerRadius + 0.4) armed = true;
        if (armed && time === flightSeconds && distance <= triggerRadius &&
            Math.abs(player.y - EYE_HEIGHT - base) < 1 && isActive()) {
          armed = false;
          time = 0;
          playCue(cue);
          if (complete) notify('The butterflies are flying again!');
          else {
            complete = true;
            onComplete('The meadow is full of butterflies!');
          }
        }
      }
      if (time < flightSeconds || wasFlying) pose(elapsed, still);
    },
  };
}
