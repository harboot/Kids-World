import { createSceneKit } from '../../core/scene-kit.js';

// Small models for the service loop: picture speech bubbles (burger / drink), the burger and cup
// that sit on a customer's table while they eat, and the wrapper and empty cup left behind as
// trash. Built once per scene; groups are cloned per use, geometry and materials are shared.
const cream = 0xf6e6c8, red = 0xd1503f, bun = 0xe0a14d, patty = 0x6b3f2a, leaf = 0x76a85a, cup = 0xf3f0ea, charcoal = 0x3d3a3f;

export function createServiceProps(THREE, scene) {
  const kit = createSceneKit(THREE, scene, { flatShading: true });
  const round = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
  const taper = new THREE.CylinderGeometry(0.5, 0.36, 1, 12);
  const disc = (parent, color, x, y, z, sx, sy, sz) => kit.mesh(round, kit.matte(color), x, y, z, sx, sy, sz, parent);
  const box = (parent, color, x, y, z, sx, sy, sz) => kit.mesh(kit.box, kit.matte(color), x, y, z, sx, sy, sz, parent);
  const cone = (parent, color, x, y, z, sx, sy, sz) => kit.mesh(taper, kit.matte(color), x, y, z, sx, sy, sz, parent);
  const named = (name, build) => { const group = new THREE.Group(); group.name = name; build(group); return group; };

  const burgerModel = (name, scale = 1) => named(name, group => {
    disc(group, 0xd9a15a, 0, 0.03, 0, 0.26, 0.06, 0.26);
    disc(group, patty, 0, 0.085, 0, 0.28, 0.05, 0.28);
    disc(group, leaf, 0, 0.125, 0, 0.3, 0.025, 0.3);
    disc(group, bun, 0, 0.18, 0, 0.26, 0.08, 0.26);
    group.scale.setScalar(scale);
  });
  const cupModel = (name, scale = 1) => named(name, group => {
    cone(group, cup, 0, 0.1, 0, 0.17, 0.2, 0.17);
    disc(group, red, 0, 0.11, 0, 0.176, 0.07, 0.176);
    disc(group, charcoal, 0, 0.215, 0, 0.18, 0.02, 0.18);
    box(group, 0xe8b84a, 0.03, 0.3, 0, 0.025, 0.2, 0.025).rotation.z = -0.2;
    group.scale.setScalar(scale);
  });

  // A white bubble with a tail and one picture per kind; userData.setKind(kind) picks the visible one.
  function bubble(name) {
    const root = new THREE.Group();
    root.name = name;
    const body = new THREE.Group();
    root.add(body);
    box(body, 0x3d3a3f, 0, 0, -0.035, 0.78, 0.66, 0.04);
    box(body, 0xffffff, 0, 0, 0, 0.7, 0.58, 0.06);
    box(body, 0x3d3a3f, 0, -0.38, -0.035, 0.16, 0.16, 0.04).rotation.z = Math.PI / 4;
    box(body, 0xffffff, 0, -0.36, 0, 0.12, 0.12, 0.06).rotation.z = Math.PI / 4;
    const pictures = {
      burger: burgerModel('Bubble burger', 1.25),
      drink: cupModel('Bubble drink', 1.15),
    };
    pictures.burger.position.set(0, -0.12, 0.05);
    pictures.drink.position.set(0, -0.19, 0.05);
    for (const picture of Object.values(pictures)) { picture.visible = false; body.add(picture); }
    root.visible = false;
    root.userData.setKind = kind => { for (const [key, picture] of Object.entries(pictures)) picture.visible = key === kind; };
    return root;
  }

  const trashModels = {
    wrapper: () => named('Burger wrapper', group => {
      box(group, 0xe8d9a8, 0, 0.012, 0, 0.26, 0.024, 0.22).rotation.y = 0.4;
      box(group, red, 0, 0.026, 0, 0.14, 0.012, 0.1).rotation.y = 0.4;
      disc(group, 0xd9c98f, 0.04, 0.07, 0.02, 0.1, 0.1, 0.1);
    }),
    cup: () => named('Empty cup', group => {
      const lying = cupModel('cup', 1);
      lying.rotation.z = Math.PI / 2;
      lying.position.set(0.1, 0.1, 0);
      group.add(lying);
    }),
  };
  // Invisible, larger pick area so small trash is easy to grab with a finger.
  const hitMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  function trash(kind) {
    const group = trashModels[kind]();
    const hit = new THREE.Mesh(kit.box, hitMaterial);
    hit.name = 'Trash pick area';
    hit.scale.set(0.42, 0.34, 0.42);
    hit.position.y = 0.12;
    group.add(hit);
    return group;
  }

  return { bubble, burger: () => burgerModel('Served burger'), cup: () => cupModel('Served cup'), trash };
}
