import { createSceneKit } from '../../core/scene-kit.js';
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

  // Picture speech bubble: a rounded white panel with a thin dark outline, padded picture and a
  // pointer tail under the middle (towards the customer's head). userData.setKind(kind) picks the picture.
  const panel = { width: 0.68, height: 0.56, radius: 0.1, edge: 0.035, icon: 0.3 };
  const rounded = (w, h, r) => {
    const shape = new THREE.Shape();
    const x = -w / 2, y = -h / 2;
    shape.moveTo(x + r, y);
    shape.lineTo(x + w - r, y); shape.quadraticCurveTo(x + w, y, x + w, y + r);
    shape.lineTo(x + w, y + h - r); shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    shape.lineTo(x + r, y + h); shape.quadraticCurveTo(x, y + h, x, y + h - r);
    shape.lineTo(x, y + r); shape.quadraticCurveTo(x, y, x + r, y);
    return shape;
  };
  const triangle = (w, h) => {
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2, 0); shape.lineTo(w / 2, 0); shape.lineTo(0, -h); shape.closePath();
    return shape;
  };
  const extrude = (shape, depth) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 4 });
  const geometry = {
    edge: extrude(rounded(panel.width + panel.edge * 2, panel.height + panel.edge * 2, panel.radius + panel.edge), 0.03),
    face: extrude(rounded(panel.width, panel.height, panel.radius), 0.03),
    tailEdge: extrude(triangle(0.2 + panel.edge * 2, 0.19 + panel.edge * 1.5), 0.03),
    tail: extrude(triangle(0.2, 0.19), 0.03),
  };
  // Pictures every shop has besides its menu: a crumpled wrapper for "tap the trash".
  const builtin = { trash: () => trashModels.wrapper() };
  // Models are fitted into the padded frame whatever their size, so a new menu item needs no tuning.
  const box3 = new THREE.Box3(), size = new THREE.Vector3(), center = new THREE.Vector3();
  function picture(kind) {
    const holder = new THREE.Group();
    holder.name = `Bubble ${kind}`;
    const model = (choices[kind]?.model ?? builtin[kind])(THREE, kit);
    box3.setFromObject(model);
    box3.getSize(size);
    box3.getCenter(center);
    const fit = panel.icon / Math.max(size.x, size.y, 1e-3);
    model.scale.multiplyScalar(fit);
    model.position.set(-center.x * fit, -center.y * fit, 0);
    holder.add(model);
    holder.position.z = 0.06;
    holder.visible = false;
    return holder;
  }
  function bubble(name, only = [...Object.keys(choices), 'trash']) {
    const root = new THREE.Group();
    root.name = name;
    const body = new THREE.Group();
    root.add(body);
    const part = (geo, color, x, y, z) => kit.mesh(geo, kit.matte(color), x, y, z, 1, 1, 1, body);
    part(geometry.edge, 0x3d3a3f, 0, 0, -0.03);
    part(geometry.face, 0xffffff, 0, 0, 0);
    const tailTop = -panel.height / 2 + 0.02;
    part(geometry.tailEdge, 0x3d3a3f, 0, tailTop - 0.005, -0.03);
    part(geometry.tail, 0xffffff, 0, tailTop + 0.0, 0.0);
    const pictures = Object.fromEntries(only.map(kind => [kind, picture(kind)]));
    for (const holder of Object.values(pictures)) body.add(holder);
    root.visible = false;
    root.userData.setKind = kind => { for (const [key, holder] of Object.entries(pictures)) holder.visible = key === kind; };
    return root;
  }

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

  // The food that sits on the table while a customer eats it.
  const served = kind => { const model = menu[kind].model(THREE, kit); model.name = `Served ${kind}`; return model; };

  return { bubble, served, trash, panel };
}
