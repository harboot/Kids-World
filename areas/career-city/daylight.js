import { EYE_HEIGHT } from '../../core/player.js';
import { PLAYER_ONLY_LAYER } from '../../core/render-layers.js';

const horizon = 0xa5daea;
const cloudClusters = [
  [-37, 28, -62, 1.24, 0.18],
  [28, 34, -67, 1.2, -0.24],
  [66, 28, -28, 1.45, 0.19],
  [67, 40, 21, 0.94, 0.55],
  [24, 35, 63, 1.27, -0.21],
  [-38, 31, 56, 1.48, -0.48],
  [-71, 28, 13, 1.02, 0.24],
  [-64, 42, -20, 0.85, 0.36],
];

const puffs = [
  [-4.75, -0.57, -0.19, 7.6, 3.26, 4.2],
  [-2.8, 0.49, 0.09, 7.95, 5.3, 5.2],
  [0.18, 1.33, -0.11, 7.7, 6.45, 5.55],
  [3.64, 0.17, 0.22, 8.51, 4.36, 4.83],
  [1.46, -1.08, 0.88, 10.66, 3.14, 4.96],
  [-3.28, -1.33, 0.71, 6.8, 2.61, 4.11],
];

export function addDaylight(THREE, scene, sunDirection, spawn, reducedMotion) {
  scene.background = new THREE.Color(horizon);
  scene.fog = new THREE.Fog(horizon, 70, 115);

  // Keep the sky inside the shared camera's far plane across the whole city.
  const sky = new THREE.Group();
  sky.name = 'Career City daylight';
  scene.add(sky);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(94, 24, 14), new THREE.ShaderMaterial({
    uniforms: {
      horizon: { value: scene.background },
      zenith: { value: new THREE.Color(0x64a8de) },
      haloTint: { value: new THREE.Color(0xffe3a0) },
      sunTint: { value: new THREE.Color(0xfff4bc) },
      sunDirection: { value: sunDirection.clone().normalize() },
    },
    vertexShader: `
      varying vec3 vSkyDirection;
      void main() {
        vSkyDirection = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 horizon, zenith, haloTint, sunTint, sunDirection;
      varying vec3 vSkyDirection;
      void main() {
        vec3 direction = normalize(vSkyDirection);
        vec3 color = mix(horizon, zenith, smoothstep(0.0, 0.83, direction.y));
        float facingSun = dot(direction, sunDirection);
        float halo = smoothstep(0.986, 1.0, facingSun) * 0.30;
        float disk = smoothstep(0.99905, 0.9992, facingSun);
        color = mix(mix(color, haloTint, halo), sunTint, disk);
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    toneMapped: false,
  }));
  dome.name = 'Career City gradient and sun';
  dome.layers.set(PLAYER_ONLY_LAYER);
  // Draw both sky layers before scenery without writing depth.
  dome.renderOrder = -100;
  sky.add(dome);

  const clouds = new THREE.Group();
  clouds.name = 'Career City drifting clouds';
  sky.add(clouds);
  addCloudClusters(THREE, clouds);

  function reset() {
    sky.position.set(spawn.x, EYE_HEIGHT, spawn.z);
    clouds.rotation.y = 0;
  }
  reset();

  return {
    reset,
    update(dt, position) {
      if (position) sky.position.copy(position);
      if (Number.isFinite(dt) && dt > 0 && !reducedMotion?.()) {
        clouds.rotation.y = (clouds.rotation.y + 0.0043 * dt) % (2 * Math.PI);
      }
    },
  };
}

function addCloudClusters(THREE, parent) {
  const geometry = new THREE.IcosahedronGeometry(0.5, 1);
  const positions = geometry.attributes.position;
  const colors = new Float32Array(positions.count * 3);
  const shadow = new THREE.Color(0xd1e1ed);
  const light = new THREE.Color(0xfffdf4);
  const tint = new THREE.Color();

  for (let i = 0; i < positions.count; i++) {
    const height = THREE.MathUtils.smoothstep(positions.getY(i), -0.46, 0.26);
    tint.copy(shadow).lerp(light, height).toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const material = new THREE.MeshBasicMaterial({
    vertexColors: true, fog: false, toneMapped: false, depthWrite: false,
  });
  const transform = new THREE.Object3D();
  for (const [x, y, z, scale, yaw] of cloudClusters) {
    const cluster = new THREE.InstancedMesh(geometry, material, puffs.length);
    cluster.layers.set(PLAYER_ONLY_LAYER);
    cluster.renderOrder = -90;
    cluster.position.set(x, y, z);
    cluster.scale.setScalar(scale);
    cluster.rotation.y = yaw;
    for (const [i, [px, py, pz, w, h, d]] of puffs.entries()) {
      transform.position.set(px, py, pz);
      transform.scale.set(w, h, d);
      transform.rotation.y = i * 0.34;
      transform.updateMatrix();
      cluster.setMatrixAt(i, transform.matrix);
    }
    cluster.computeBoundingSphere();
    parent.add(cluster);
  }
}
