const machineSite = { x: -17.5, z: -1.27 };
const west = -Math.PI / 2;
const particleCount = 176;
const sprayRate = 115;

export function buildSnowTerrace(THREE, builder, { isActive, reducedMotion }) {
  const { architecture, group, part, beam, solid, materials } = builder;
  const { blue, deep, glass, light, pearl, silver } = materials;
  addSnowDisplays(builder);

  const machine = group('Snow machine base', machineSite.x, 0, machineSite.z, architecture);
  part(machine, 'drum', deep, 0, 0.19, 0, 0.72, 0.38, 0.72);
  part(machine, 'drum', blue, 0, 0.49, 0, 0.54, 0.34, 0.54);
  part(machine, 'drum', silver, 0, 0.79, 0, 0.25, 0.35, 0.25);
  solid(machineSite.x, machineSite.z, 1.35, 1.35, 1.67);

  const blower = group('Snow machine nozzle', machineSite.x, 1.24, machineSite.z);
  part(blower, 'box', deep, 0, -0.11, -0.25, 0.72, 0.58, 0.63);
  part(blower, 'drum', glass, 0, 0, 0.4, 0.27, 1.1, 0.27).rotation.x = Math.PI / 2;
  part(blower, 'drum', pearl, 0, 0, 0.87, 0.34, 0.19, 0.34).rotation.x = Math.PI / 2;
  part(blower, 'drum', deep, 0, 0, 0.97, 0.22, 0.045, 0.22).rotation.x = Math.PI / 2;
  const lamp = part(blower, 'gem', light, 0, 0.24, -0.25, 0.09, 0.13, 0.09);
  for (const side of [-1, 1]) beam(blower, blue, [side * 0.37, -0.17, -0.46], [side * 0.23, -0.04, 0.41], 0.085);

  const camera = new THREE.PerspectiveCamera();
  camera.position.set(machineSite.x + 1.75, 2.24, machineSite.z);
  const direction = new THREE.Vector3();
  const sprayGeometry = new THREE.BufferGeometry();
  const positions = new THREE.Float32BufferAttribute(new Float32Array(particleCount * 3), 3);
  positions.setUsage(THREE.DynamicDrawUsage);
  sprayGeometry.setAttribute('position', positions);
  const snow = new THREE.Points(sprayGeometry, new THREE.PointsMaterial({ color: 0xeaf8ff, size: 0.17 }));
  snow.name = 'Snow machine spray';
  snow.frustumCulled = false;
  snow.visible = false;
  blower.parent.add(snow);

  const particles = Array.from({ length: particleCount }, () => ({
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0,
  }));
  let aiming = false;
  let nextParticle = 0;
  let emission = 0;
  let yaw = west;
  let pitch = 0.12;

  function aim() {
    blower.rotation.set(-pitch, yaw, 0, 'YXZ');
    camera.rotation.set(pitch, yaw + Math.PI, 0, 'YXZ');
    camera.updateMatrixWorld();
    camera.getWorldDirection(direction);
  }
  aim();

  const interaction = {
    ...machineSite, radius: 2.1, anchorY: 1.3, label: 'Use snow machine',
    get active() { return isActive() && !aiming; },
    act({ guideCamera }) {
      if (!this.active) return;
      const end = guideCamera((dx, dy) => {
        yaw = THREE.MathUtils.clamp(yaw - dx, west - 0.62, west + 0.62);
        pitch = THREE.MathUtils.clamp(pitch - dy, 0.05, 0.58);
        aim();
      }, {
        camera,
        prompt: {
          label: 'Stop snow machine',
          silent: true,
          act() {
            aiming = false;
            emission = 0;
            end?.();
          },
        },
      });
      aiming = Boolean(end);
    },
  };

  function emit() {
    const particle = particles[nextParticle];
    nextParticle = (nextParticle + 1) % particleCount;
    const speed = 9 + Math.random() * 6;
    particle.life = 0.72 + Math.random() * 0.7;
    particle.x = blower.position.x + direction.x * 1.02;
    particle.y = blower.position.y + direction.y * 1.02;
    particle.z = blower.position.z + direction.z * 1.02;
    particle.vx = direction.x * speed;
    particle.vy = direction.y * speed + (Math.random() - 0.5) * 2.8;
    particle.vz = direction.z * speed + (Math.random() - 0.5) * 4.2;
  }

  return {
    interaction,
    update(dt) {
      lamp.visible = aiming;
      if (!aiming && !snow.visible) return;
      if (aiming) {
        emission += dt * sprayRate * (reducedMotion() ? 0.45 : 1);
        const count = Math.min(particleCount, Math.floor(emission));
        emission %= 1;
        for (let i = 0; i < count; i++) emit();
      }

      let count = 0;
      for (const particle of particles) {
        if (particle.life <= 0) continue;
        particle.life -= dt;
        if (particle.life <= 0) continue;
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
        particle.z += particle.vz * dt;
        particle.vy -= 4.1 * dt;
        positions.setXYZ(count++, particle.x, particle.y, particle.z);
      }
      sprayGeometry.setDrawRange(0, count);
      positions.needsUpdate = count > 0;
      snow.visible = count > 0;
    },
    reset() {
      aiming = false;
      lamp.visible = false;
      snow.visible = false;
      nextParticle = emission = 0;
      for (const particle of particles) particle.life = 0;
      yaw = west;
      pitch = 0.12;
      aim();
    },
  };
}

function addSnowDisplays({ architecture, group, part, beam, solid, materials }) {
  const { blue, deep, frost, glass, lilac, pearl, silver, snow } = materials;
  for (const [x, z, size, yaw] of [
    [-18.36, -13.8, 0.89, 0.24], [-18.25, -7.4, 1.16, -0.4],
    [-18.18, 4.2, 0.86, 0.47], [-18.31, 12.15, 1.06, -0.38],
  ]) {
    const statue = group('Terrace snow statue', x, 0, z, architecture);
    statue.rotation.y = Math.PI / 2 + yaw;
    statue.scale.setScalar(size);
    part(statue, 'drum', pearl, 0, 0.12, 0, 0.75, 0.24, 0.75);
    part(statue, 'ball', snow, 0, 0.61, 0, 0.55, 0.43, 0.45);
    part(statue, 'ball', frost, 0, 1.15, 0.025, 0.41, 0.37, 0.36);
    part(statue, 'ball', snow, 0, 1.65, 0.05, 0.31, 0.29, 0.3);
    part(statue, 'drum', lilac, 0, 1.42, 0.025, 0.32, 0.13, 0.3);
    part(statue, 'gem', glass, 0, 1.65, 0.355, 0.095, 0.073, 0.15);
    for (const side of [-1, 1]) {
      part(statue, 'ball', deep, side * 0.112, 1.718, 0.315, 0.034, 0.034, 0.03);
      beam(statue, pearl, [side * 0.32, 1.13, 0], [side * 0.67, 1.45, 0.03], 0.073);
    }
    solid(x, z, 1.4 * size, 1.4 * size, 2 * size);
  }

  for (const [x, z, width] of [
    [-18.45, -11.7, 0.78], [-18.62, -9.35, 0.55], [-18.72, -5.25, 0.77],
    [-18.42, -3.58, 0.65], [-18.55, 1.82, 0.85], [-18.69, 6.1, 0.55],
    [-18.46, 7.9, 0.84], [-18.52, 10.2, 0.68], [-18.7, 14.85, 0.59],
  ]) {
    const drift = group('Terrace snow drift', x, 0, z, architecture);
    part(drift, 'ball', snow, 0, 0.16, 0, width, 0.39, 0.65);
    part(drift, 'ball', frost, 0.18, 0.17, 0.39, width * 0.7, 0.29, 0.52);
    part(drift, 'gem', blue, -0.18, 0.39, 0.16, 0.11, 0.22, 0.12);
    part(drift, 'gem', silver, 0.12, 0.43, -0.08, 0.08, 0.14, 0.08);
  }
}
