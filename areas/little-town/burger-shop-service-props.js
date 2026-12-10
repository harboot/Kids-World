import { createSceneKit } from '../../core/scene-kit.js';
import { createBurgerModel, createCupModel } from './burger-shop-food.js';

// Small models for the service loop: picture speech bubbles (burger / drink), the burger and cup
// that sit on a customer's table while they eat, and the wrapper and empty cup left behind as
// trash. Built once per scene; groups are cloned per use, geometry and materials are shared.
const red = 0xd1503f;

export function createServiceProps(THREE, scene) {
  const kit = createSceneKit(THREE, scene, { flatShading: true });
  const round = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
  const disc = (parent, color, x, y, z, sx, sy, sz) => kit.mesh(round, kit.matte(color), x, y, z, sx, sy, sz, parent);
  const box = (parent, color, x, y, z, sx, sy, sz) => kit.mesh(kit.box, kit.matte(color), x, y, z, sx, sy, sz, parent);
  const named = (name, build) => { const group = new THREE.Group(); group.name = name; build(group); return group; };

  // The same burger and cup as on the serving counter and the drink rack.
  const scaled = (group, name, scale) => { group.name = name; group.scale.setScalar(scale); return group; };
  const burgerModel = (name, scale = 1) => scaled(createBurgerModel(THREE, kit), name, scale);
  const cupModel = (name, scale = 1) => scaled(createCupModel(THREE, kit), name, scale);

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
