export const cannonMount = { x: 0, y: 2.94, z: -0.68 };
export const cannonCamera = { seatX: 0, seatZ: cannonMount.z, eyeHeight: 3.93, cameraBack: 1.22,
  groundRelative: true, parked: true };

export function addFireEngineControls(THREE, kit, ground, { width, belt, cabZ, cabDepth }) {
  const aluminium = 0xa1b7bd, graphite = 0x293d48, rubber = 0x1d2e38;
  const cabin = new THREE.Group();
  cabin.name = 'Fire engine dashboard';
  cabin.position.set(0, belt + 0.17, cabZ + cabDepth * 0.3);
  ground.add(cabin);
  const { part } = kit;
  const box = (group, tint, x, y, z, w, h, d) => part(group, 'box', tint, x, y, z, w, h, d);
  box(cabin, graphite, 0, 0, 0, width * 0.92, 0.28, 0.55);
  box(cabin, aluminium, 0, 0.118, -0.18, width * 0.89, 0.074, 0.23);
  box(cabin, rubber, -0.48, 0.365, 0.136, 0.69, 0.26, 0.29);
  box(cabin, graphite, 0.16, 0.268, 0.04, 0.45, 0.21, 0.30);
  box(cabin, 0x79aba4, 0.16, 0.291, -0.122, 0.31, 0.104, 0.025);
  for (const [index, x] of [-0.69, -0.5, -0.31].entries()) {
    part(cabin, 'wheel', index === 1 ? 0x8fd1c9 : 0xb4d2ce, x, 0.371, -0.021, 0.038, 0.12, 0.12, true)
      .rotation.y = Math.PI / 2;
    box(cabin, graphite, x + 0.015, 0.377, -0.045, 0.019, 0.065, 0.018).rotation.z = (index - 1) * 0.38;
  }
  for (const [index, color] of [0x7fbbad, 0xe6b85d, 0xd35d4b].entries()) {
    box(cabin, color, 0.11 + index * 0.115, 0.125, -0.312, 0.067, 0.077, 0.046);
  }
  box(cabin, rubber, 0.66, 0.065, -0.29, 0.49, 0.105, 0.07);
  for (const y of [0.035, 0.065, 0.096]) box(cabin, aluminium, 0.66, y, -0.332, 0.43, 0.011, 0.02);
  const wheel = new THREE.Group();
  wheel.name = 'Fire engine steering wheel';
  wheel.position.set(-0.48, 0.43, -0.34);
  wheel.rotation.x = 0.99;
  cabin.add(wheel);
  const steering = new THREE.Group();
  wheel.add(steering);
  part(steering, 'ring', rubber, 0, 0, 0, 0.49, 0.51, 0.49);
  box(steering, graphite, 0, 0, 0, 0.46, 0.032, 0.049);
  box(steering, graphite, 0, 0, 0.113, 0.041, 0.042, 0.223);
  part(steering, 'disc', aluminium, 0, 0.014, 0, 0.12, 0.066, 0.12);

  const mount = new THREE.Group();
  mount.name = 'Fire engine roof water cannon';
  mount.position.set(cannonMount.x, cannonMount.y, cannonMount.z);
  ground.add(mount);
  part(mount, 'disc', rubber, 0, -0.175, 0, 0.75, 0.17, 0.75);
  part(mount, 'disc', aluminium, 0, -0.081, 0, 0.58, 0.11, 0.58);
  const turret = new THREE.Group();
  mount.add(turret);
  box(turret, 0xe9ad63, 0, 0.016, -0.105, 0.48, 0.24, 0.48);
  const nozzle = new THREE.Group();
  nozzle.position.y = 0.085;
  turret.add(nozzle);
  for (const [z, diameter, length, color] of [[0.15, 0.26, 0.49, aluminium], [0.49, 0.22, 0.37, 0xdb9754],
    [0.71, 0.31, 0.17, graphite], [0.81, 0.158, 0.041, rubber]]) {
    part(nozzle, 'disc', color, 0, 0, z, diameter, length, diameter).rotation.x = Math.PI / 2;
  }
  for (const side of [-1, 1]) {
    box(turret, graphite, side * 0.27, 0.18, -0.18, 0.095, 0.083, 0.34);
    box(turret, aluminium, side * 0.27, 0.128, -0.085, 0.066, 0.15, 0.069);
  }
  const muzzle = new THREE.Vector3();
  kit.batchParts(cabin);
  kit.batchParts(turret);
  kit.batchParts(nozzle);
  return {
    steer(value) { steering.rotation.y = value * 1.1; },
    aim(target) {
      const dx = target.x - ground.position.x - Math.sin(ground.rotation.y) * cannonMount.z;
      const dz = target.z - ground.position.z - Math.cos(ground.rotation.y) * cannonMount.z;
      const distance = Math.hypot(dx, dz);
      const height = target.y - (ground.position.y + cannonMount.y + nozzle.position.y);
      turret.rotation.y = Math.atan2(dx, dz) - ground.rotation.y;
      nozzle.rotation.x = -Math.atan2(height + distance * 0.28, distance);
      return nozzle.localToWorld(muzzle.set(0, 0, 0.84));
    },
    reset() { turret.rotation.y = nozzle.rotation.x = steering.rotation.y = 0; },
  };
}
