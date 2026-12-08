export function createResidentProps(THREE, sockets, child) {
  const items = {};
  const shared = new THREE.BoxGeometry();
  function block(parent, color, scale, position = [0, 0, 0]) {
    const mesh = new THREE.Mesh(shared, new THREE.MeshStandardMaterial({ color, flatShading: true }));
    mesh.scale.set(...scale);
    mesh.position.set(...position);
    parent.add(mesh);
  }
  function prop(kind, name, create) {
    const root = new THREE.Group();
    root.name = name;
    root.position.set(0, -0.02, 0.05);
    root.visible = false;
    sockets.get('rightHand').add(root);
    create(root);
    items[kind] = root;
  }
  prop('read', 'Open book', root => {
    block(root, 0x668897, [0.23, 0.023, 0.17]);
    for (const x of [-0.057, 0.057]) block(root, 0xfbf0d6, [0.105, 0.013, 0.151], [x, 0.016, 0]);
  });
  if (child) {
    prop('bubbles', 'Held bubble toy', root => addBubbleToy(THREE, root));
    prop('toys', 'Toy block', root => block(root, 0xba6e66, [0.115, 0.115, 0.115]));
    items.play = items.toys;
  } else {
    prop('wipe', 'Cleaning cloth', root => {
      block(root, 0x92c4bd, [0.19, 0.025, 0.16], [0, -0.045, 0.035]);
      block(root, 0xc5e0d8, [0.16, 0.012, 0.13], [0, -0.03, 0.035]);
    });
    prop('tea', 'Tea cup', root => {
      block(root, 0xe5a88d, [0.12, 0.105, 0.1]);
      block(root, 0x794d38, [0.084, 0.008, 0.07], [0, 0.054, 0]);
      block(root, 0xe5a88d, [0.039, 0.061, 0.036], [0.066, 0.013, 0]);
    });
    prop('water', 'Watering can', root => {
      block(root, 0x659aab, [0.17, 0.125, 0.125]);
      block(root, 0x75b1bc, [0.045, 0.05, 0.21], [0, 0.035, 0.132]);
      block(root, 0x90cbd6, [0.026, 0.026, 0.17], [0, 0.01, 0.3]);
    });
  }
  let visible = null;
  return (kind, angle) => {
    const next = items[kind];
    if (visible && visible !== next) visible.visible = false;
    if (next) {
      next.visible = true;
      next.rotation.x = angle;
    }
    visible = next;
  };
}

export function addBubbleToy(THREE, root) {
  const geometry = new THREE.BoxGeometry();
  const blue = new THREE.MeshStandardMaterial({ color: 0x59c4d5, flatShading: true });
  const pink = new THREE.MeshStandardMaterial({ color: 0xf696a5, flatShading: true });
  for (const [material, size, position] of [
    [blue, [0.08, 0.08, 0.21], [0, 0, 0.07]],
    [blue, [0.065, 0.11, 0.07], [0, -0.07, 0.02]],
    [pink, [0.11, 0.105, 0.055], [0, 0, 0.18]],
    [pink, [0.08, 0.085, 0.08], [0, -0.07, 0.115]],
  ]) {
    const piece = new THREE.Mesh(geometry, material);
    piece.scale.set(...size);
    piece.position.set(...position);
    root.add(piece);
  }
  const nozzle = new THREE.Object3D();
  nozzle.name = 'Bubble nozzle';
  nozzle.position.z = 0.22;
  root.add(nozzle);
}
