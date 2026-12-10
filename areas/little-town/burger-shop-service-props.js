import { createSceneKit } from '../../core/scene-kit.js';
import { createPictureBubbles } from '../../core/shop/speech-bubbles.js';
import { createCupModel } from './burger-shop-food.js';
import { burgerShopMenu as menu } from './burger-shop-menu.js';

// Small models for the service loop: picture speech bubbles (burger / drink), the burger and cup
// that sit on a customer's table while they eat, and the wrapper and empty cup left behind as
// trash. Built once per scene; groups are cloned per use, geometry and materials are shared.
const red = 0xd1503f;

// `pictures` ({kind: {model(THREE, kit)}}) are the bubble pictures; other shops pass their own.
export function createServiceProps(THREE, scene, { pictures: choices = menu } = {}) {
  const kit = createSceneKit(THREE, scene, { flatShading: true });
  const round = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
  const disc = (parent, color, x, y, z, sx, sy, sz) => kit.mesh(round, kit.matte(color), x, y, z, sx, sy, sz, parent);
  const box = (parent, color, x, y, z, sx, sy, sz) => kit.mesh(kit.box, kit.matte(color), x, y, z, sx, sy, sz, parent);
  const named = (name, build) => { const group = new THREE.Group(); group.name = name; build(group); return group; };

  const trashModels = {
    wrapper: () => named('Burger wrapper', group => {
      box(group, 0xe8d9a8, 0, 0.012, 0, 0.26, 0.024, 0.22).rotation.y = 0.4;
      box(group, red, 0, 0.026, 0, 0.14, 0.012, 0.1).rotation.y = 0.4;
      disc(group, 0xd9c98f, 0.04, 0.07, 0.02, 0.1, 0.1, 0.1);
    }),
    carton: () => named('Empty fries carton', group => {
      box(group, red, 0, 0.05, 0, 0.2, 0.1, 0.14).rotation.y = 0.3;
      box(group, 0xf3c94a, 0.02, 0.1, 0.01, 0.04, 0.03, 0.03).rotation.z = 0.5;
    }),
    cup: () => named('Empty cup', group => {
      const lying = createCupModel(THREE, kit);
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

  // Picture speech bubbles (core/shop/speech-bubbles.js): the shop's own pictures plus a wrapper for "tap the trash".
  const bubbles = createPictureBubbles(THREE, kit, { pictures: { ...choices, trash: { model: () => trashModels.wrapper() } } });

  // The food that sits on the table while a customer eats it.
  const served = kind => { const model = menu[kind].model(THREE, kit); model.name = `Served ${kind}`; return model; };

  return { bubble: bubbles.bubble, bubbles, served, trash, panel: bubbles.panel };
}
