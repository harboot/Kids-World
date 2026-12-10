// Small low-poly food models for the Burger Shop. They are built at the size used on the serving
// table and the drink rack and return a Group whose origin is the middle of its base.
// Shelf heights of the drink rack (0.46 apart: a cup with its straw is 0.37 tall).
export const drinkShelves = [0.3, 0.76, 1.22];
const cylinders = new WeakMap();
function cylinder(THREE, kit, taper = 1) {
  if (!cylinders.has(kit)) cylinders.set(kit, new Map());
  const cache = cylinders.get(kit);
  if (!cache.has(taper)) cache.set(taper, new THREE.CylinderGeometry(0.5, 0.5 * taper, 1, 14));
  return cache.get(taper);
}

export function createBurgerModel(THREE, kit) {
  const group = new THREE.Group();
  group.name = 'Burger';
  const disc = (color, size, y) => kit.mesh(cylinder(THREE, kit), kit.matte(color), 0, y, 0, ...size, group);
  disc(0xd9a15a, [0.3, 0.07, 0.3], 0.035);
  disc(0x6b3f2a, [0.32, 0.06, 0.32], 0.1);
  disc(0xf1c84b, [0.34, 0.02, 0.34], 0.14);
  disc(0x76a85a, [0.34, 0.03, 0.34], 0.165);
  disc(0xe0a14d, [0.3, 0.1, 0.3], 0.23);
  return group;
}

export function createCupModel(THREE, kit) {
  const group = new THREE.Group();
  group.name = 'Cup';
  kit.mesh(cylinder(THREE, kit, 0.74), kit.matte(0xf3f0ea), 0, 0.11, 0, 0.19, 0.22, 0.19, group);
  kit.mesh(cylinder(THREE, kit, 0.8), kit.matte(0xd9402f), 0, 0.12, 0, 0.196, 0.07, 0.196, group);
  kit.mesh(cylinder(THREE, kit), kit.matte(0xe8b84a), 0, 0.23, 0, 0.2, 0.03, 0.2, group);
  kit.mesh(kit.box, kit.matte(0x4fa3a5), 0.03, 0.3, 0, 0.025, 0.14, 0.025, group).rotation.z = -0.18;
  return group;
}

// A paper carton of fries: red carton with a cream label and a bunch of yellow sticks.
export function createFriesModel(THREE, kit) {
  const outer = new THREE.Group();
  outer.name = 'Fries';
  // Built at 1.45 times the first size so the serving reads clearly on its plate.
  const group = new THREE.Group();
  group.scale.setScalar(1.45);
  outer.add(group);
  const box = (color, size, position) => kit.mesh(kit.box, kit.matte(color), ...position, ...size, group);
  [[-0.06, 0.2, -0.02, 0.08], [0, 0.23, 0.02, -0.05], [0.06, 0.19, -0.02, 0.1], [-0.03, 0.22, 0.03, 0], [0.04, 0.24, 0.0, -0.1]]
    .forEach(([x, top, z, tilt]) => { box(0xf3c94a, [0.04, top - 0.08, 0.04], [x, 0.08 + (top - 0.08) / 2, z]).rotation.z = tilt; });
  box(0xd1503f, [0.22, 0.12, 0.11], [0, 0.06, 0]);
  box(0xf6e6c8, [0.1, 0.05, 0.005], [0, 0.065, 0.058]);
  return outer;
}

// While a food item is dragged it is drawn on top of everything (the customer's table and chairs
// are nearer to the camera than the grabbed item and would hide it). Overlay materials are clones
// with the depth test off, made once per original material.
const overlays = new WeakMap();
export function setDragOnTop(object, on) {
  object.traverse(mesh => {
    if (!mesh.isMesh) return;
    if (on) {
      if (mesh.userData.restMaterial) return;
      let overlay = overlays.get(mesh.material);
      if (!overlay) {
        overlay = mesh.material.clone();
        overlay.depthTest = false;
        overlays.set(mesh.material, overlay);
      }
      mesh.userData.restMaterial = mesh.material;
      mesh.material = overlay;
      mesh.renderOrder = 999;
    } else if (mesh.userData.restMaterial) {
      mesh.material = mesh.userData.restMaterial;
      mesh.userData.restMaterial = null;
      mesh.renderOrder = 0;
    }
  });
}
