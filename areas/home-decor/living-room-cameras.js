export function createLivingRoomCameras(THREE, { scene, sceneId, startSceneRide }) {
  const housing = new THREE.BoxGeometry();
  const lens = new THREE.CylinderGeometry(0.085, 0.085, 0.045, 14);
  lens.rotateX(Math.PI / 2);
  const shell = new THREE.MeshStandardMaterial({ color: 0xd9d2c4 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x414a4d });
  const glass = new THREE.MeshStandardMaterial({ color: 0x456b78, metalness: 0.25, roughness: 0.28 });
  const dot = new THREE.MeshBasicMaterial({ color: 0xd96c57 });
  return [
    { mount: [-4.47, 2.93, 2.48], eye: [-4.07, 2.83, 2.40], target: [0.58, 0.47, -0.74], side: true },
    { mount: [4.10, 2.93, -2.97], eye: [3.96, 2.84, -2.56], target: [-0.78, 0.48, 0.70], side: false },
  ].map(({ mount, eye, target, side }, index) => {
    const name = 'CCTV ' + String(index + 1).padStart(2, '0');
    const object = new THREE.Group();
    object.name = name;
    scene.add(object);
    function part(parent, geometry, material, xyz, size) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(...xyz);
      mesh.scale.set(...size);
      parent.add(mesh);
    }
    const support = new THREE.Group();
    support.position.set(...mount);
    if (side) support.rotation.y = Math.PI / 2;
    object.add(support);
    part(support, housing, shell, [0, 0, 0.018], [0.32, 0.3, 0.065]);
    part(support, housing, dark, [0, -0.035, 0.155], [0.095, 0.085, 0.265]);
    const head = new THREE.Group();
    // Put the lens just in front of the virtual camera housing so the feed is unobstructed.
    head.position.set(...eye);
    head.lookAt(...target);
    head.translateZ(-0.19);
    object.add(head);
    part(head, housing, shell, [0, 0, 0], [0.34, 0.215, 0.35]);
    part(head, housing, dark, [0, -0.009, 0.171], [0.29, 0.17, 0.035]);
    part(head, lens, glass, [0, -0.005, 0.19], [1, 1, 0.75]);
    part(head, housing, dot, [-0.104, -0.05, 0.193], [0.028, 0.028, 0.02]);
    part(head, housing, shell, [0, 0.103, 0.062], [0.36, 0.058, 0.36]);
    return {
      id: 'cctv-' + (index + 1), sceneId, object,
      onTap() {
        return startSceneRide?.({
          hold: true, label: name, transition: 0.25,
          sample(position, look) {
            position.set(...eye);
            look.set(...target);
          },
        });
      },
    };
  });
}
