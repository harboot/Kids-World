export function createBedroomBubbles(THREE, scene, nozzle, reducedMotion) {
  const geometry = new THREE.SphereGeometry(1, 10, 8);
  const colors = [0xbdefff, 0xf9c5ed, 0xe5f8ca].map(color =>
    new THREE.MeshPhongMaterial({ color, transparent: true, opacity: 0.49, shininess: 95, depthWrite: false }));
  const bubbles = Array.from({ length: 32 }, (_, i) => {
    const mesh = new THREE.Mesh(geometry, colors[i % colors.length]);
    mesh.name = 'Soap bubble';
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, age: 0, drift: (i % 5 - 2) * 0.23 };
  });
  const launch = new THREE.Vector3();
  const direction = new THREE.Vector3();
  let cursor = 0;
  let cooldown = 0;
  return (active, dt) => {
    if (active) {
      cooldown -= dt;
      if (cooldown <= 0) {
        cooldown = reducedMotion() ? 0.24 : 0.115;
        nozzle.getWorldPosition(launch);
        nozzle.getWorldDirection(direction);
        const bubble = bubbles[cursor++ % bubbles.length];
        const { mesh } = bubble;
        bubble.age = 2.6;
        bubble.vx = direction.x * 0.6;
        bubble.vz = direction.z * 0.6;
        mesh.position.copy(launch);
        mesh.scale.setScalar(0.065 + (cursor % 7) * 0.017);
        mesh.visible = true;
      }
    } else {
      cooldown = 0;
    }
    for (const bubble of bubbles) {
      const { mesh, drift, vx, vz } = bubble;
      if (!mesh.visible) continue;
      if ((bubble.age -= dt) <= 0) {
        mesh.visible = false;
        continue;
      }
      mesh.position.x += (vx + drift) * dt;
      mesh.position.y += 0.44 * dt;
      mesh.position.z += vz * dt;
    }
  };
}
