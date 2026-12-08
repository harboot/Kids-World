// Articulated faceted model in room units (+Z forward).
export function createRoomCat(THREE, colors = {}) {
  const root = new THREE.Group();
  const rounded = new THREE.IcosahedronGeometry(1, 1);
  const wedge = new THREE.ConeGeometry(1, 2, 3);
  const palette = {
    orange: 0xd39258, stripe: 0xae6336, cream: 0xf8dfbc,
    ear: 0xe7a59a, eye: 0x344233, nose: 0x925e56,
  };
  const materials = Object.fromEntries(Object.entries({ ...palette, ...colors }).map(([name, color]) =>
    [name, new THREE.MeshStandardMaterial({ color, flatShading: true })]));
  function part(parent, color, position, scale, geometry = rounded) {
    const mesh = new THREE.Mesh(geometry, materials[color]);
    mesh.position.set(...position);
    mesh.scale.set(...scale);
    parent.add(mesh);
    return mesh;
  }
  function pivot(parent, x, y, z) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    parent.add(group);
    return group;
  }

  part(root, 'orange', [0, 0.28, -0.045], [0.15, 0.15, 0.31]);
  part(root, 'cream', [0, 0.27, 0.16], [0.123, 0.142, 0.115]);
  const head = pivot(root, 0, 0.39, 0.185);
  part(head, 'orange', [0, 0.042, 0.017], [0.172, 0.135, 0.142]);
  const eyes = [];
  for (const side of [-1, 1]) {
    part(head, 'orange', [side * 0.109, 0.154, 0.018], [0.069, 0.09, 0.054], wedge).rotation.z = -side * 0.22;
    part(head, 'ear', [side * 0.111, 0.163, 0.039], [0.042, 0.052, 0.035], wedge).rotation.z = -side * 0.22;
    const eye = part(head, 'eye', [side * 0.081, 0.065, 0.136], [0.029, 0.036, 0.017]);
    eye.name = 'Cat eye';
    eyes.push(eye);
    part(head, 'cream', [side * 0.039, 0.005, 0.138], [0.057, 0.043, 0.052]);
    part(head, 'stripe', [side * 0.133, 0.076, 0.081], [0.034, 0.013, 0.046]).rotation.y = side * 0.4;
  }
  part(head, 'nose', [0, 0.028, 0.18], [0.027, 0.019, 0.019]);

  const legs = [];
  for (const z of [-0.22, 0.135]) {
    for (const x of [-0.104, 0.104]) {
      const hip = pivot(root, x, 0.223, z);
      part(hip, 'orange', [0, -0.089, 0], [0.058, 0.112, 0.065]);
      part(hip, 'cream', [0, -0.173, 0.014], [0.061, 0.049, 0.077]);
      legs.push(hip);
    }
  }

  const tail = pivot(root, 0, 0.29, -0.303);
  const tailMid = pivot(tail, 0, 0.125, -0.086);
  part(tail, 'orange', [0, 0.066, -0.047], [0.048, 0.107, 0.044]).rotation.x = -0.65;
  part(tailMid, 'orange', [0, 0.077, -0.064], [0.038, 0.108, 0.037]).rotation.x = -0.67;
  part(tailMid, 'stripe', [0, 0.149, -0.115], [0.036, 0.058, 0.037]).rotation.x = -0.73;

  let stride = 0, weight = 0;
  return {
    root,
    pose(distance, dt, time, still, curl = 0) {
      stride = (stride + distance * 12) % (Math.PI * 2);
      weight = still ? 0 : THREE.MathUtils.lerp(weight, Number(distance > 0.0001), 1 - Math.exp(-dt * 12));
      for (let i = 0; i < legs.length; i++) {
        legs[i].rotation.x = Math.sin(stride + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.47 * weight + (i < 2 ? -1.19 : 1.12) * curl;
      }
      const motion = still ? 0 : Math.sin(time * 2.1);
      head.rotation.y = motion * 0.36 * (1 - weight) - 0.65 * curl;
      head.position.y = 0.39 - 0.085 * curl;
      head.rotation.x = 0.33 * curl;
      for (const eye of eyes) eye.scale.y = 0.036 - 0.030 * curl;
      tail.rotation.y = motion * 0.35 + 1.36 * curl;
      tail.rotation.z = -0.49 * curl;
      tailMid.rotation.y = 1.14 * curl;
      tailMid.rotation.z = motion * 0.25 - 0.28 * curl;
    },
  };
}
