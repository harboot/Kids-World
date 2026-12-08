// Local furniture coordinates, with +Z toward the front of each model.
// Separate floor approach and visual use positions keep collision active at the entrance.
export const furnitureActivities = {
  sofa: { kind: 'sit', names: ['Mom', 'Child'], front: 0.53, lateral: [-0.9, 0.9], seat: 0.53, seconds: 4.4 },
  armchair: { kind: 'nap', names: ['Cat'], front: 0.53, lateral: [0.53, -0.53], seat: 0.54, seconds: 5 },
  'coffee-table': { kind: 'tea', names: ['Mom'], front: 0.47, seconds: 3.5 },
  rug: { kind: 'play', names: ['Child'], front: 0.65, lateral: [-1.2, 1.2], seconds: 4.2 },
  'tv-console': { kind: 'watch', names: ['Child'], front: 0.55, lateral: [-0.64, 0.64], seconds: 5 },
  bookshelf: { kind: 'read', names: ['Mom'], front: 0.33, lateral: [-0.52, 0.52], seconds: 4.5 },
  houseplant: { kind: 'water', names: ['Mom'], front: 0.43, seconds: 3.8 },
  'toy-basket': { kind: 'toys', names: ['Child'], front: 0.35, seconds: 4 },
  'cat-house': { kind: 'hide', names: ['Cat'], front: 0.37, seat: 0.15, seconds: 5 },
  'rocking-chair': { kind: 'rock', names: ['Child'], front: 0.62, seat: 0.55, seconds: 5 },
};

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
  if (child) {
    prop('toys', 'Toy block', root => block(root, 0xba6e66, [0.115, 0.115, 0.115]));
    items.play = items.toys;
  } else {
    prop('read', 'Open book', root => {
      block(root, 0x668897, [0.23, 0.023, 0.17]);
      for (const x of [-0.057, 0.057]) block(root, 0xfbf0d6, [0.105, 0.013, 0.151], [x, 0.016, 0]);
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
