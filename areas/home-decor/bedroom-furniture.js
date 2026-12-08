import { addBedroomMotionToys } from './bedroom-motion-toys.js';
import { addBedroomPlayFurniture } from './bedroom-play-furniture.js';
import { addBubbleToy } from '../../core/room/activity-library.js';
import { createFurnitureModels } from '../../core/room/furniture-models.js';
import { createFurniturePlacement } from '../../core/room/furniture-placement.js';

export function createBedroomFurniture(THREE, options) {
  const { item, complete } = createFurniturePlacement(THREE, {
    ...options,
    onUse(station) {
      const started = options.onUse?.(station);
      if (station.id === 'nightstand' && started === false && station.on) station.toggle();
    },
  });
  const { bookshelf } = createFurnitureModels(THREE, { oak: 0xbe9272, blue: 0x8a87aa });
  const block = new THREE.BoxGeometry();
  const round = new THREE.CylinderGeometry(0.5, 0.5, 1, 24);
  const shade = new THREE.CylinderGeometry(0.27, 0.5, 1, 12);
  const materials = new Map();
  const wood = 0xbe9272;
  const cream = 0xffeed1;
  const lavender = 0xa69ac6;

  function part(root, geometry, color, size, position) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, flatShading: true }));
    const mesh = new THREE.Mesh(geometry, materials.get(color));
    mesh.scale.set(...size);
    mesh.position.set(...position);
    root.add(mesh);
    return mesh;
  }
  const box = (root, color, size, position) => part(root, block, color, size, position);
  const disc = (root, color, size, position) => part(root, round, color, size, position);

  item('bed', 'Bed', [-2.85, -1.65], [0.91, 1.45], root => {
    box(root, wood, [1.8, 0.3, 2.82], [0, 0.24, 0]);
    box(root, wood, [1.8, 0.98, 0.16], [0, 0.49, -1.34]);
    box(root, cream, [1.69, 0.25, 2.56], [0, 0.5, 0.02]);
    box(root, 0xfff7e9, [1.15, 0.15, 0.45], [0, 0.69, -0.94]);
    const neat = new THREE.Group();
    neat.name = 'Neat bedding';
    root.add(neat);
    box(neat, lavender, [1.72, 0.12, 1.76], [0, 0.67, 0.43]);
    box(neat, 0xcfc2e1, [1.72, 0.035, 0.23], [0, 0.737, -0.34]);
    const messy = new THREE.Group();
    messy.name = 'Messy bedding';
    messy.visible = false;
    root.add(messy);
    box(messy, lavender, [1.34, 0.15, 1.15], [0.13, 0.698, 0.59]).rotation.y = -0.23;
    box(messy, 0xb6a7cf, [1.04, 0.15, 0.33], [0.1, 0.762, 0.23]).rotation.y = 0.33;
    box(messy, 0xcfc2e1, [0.8, 0.11, 0.19], [-0.24, 0.815, 0.79]).rotation.y = -0.41;
    const tucked = box(root, lavender, [1.65, 0.23, 1.59], [0, 0.826, 0.49]);
    tucked.name = 'Tucked blanket';
    tucked.visible = false;
    const fold = box(root, 0xcfc2e1, [1.67, 0.06, 0.19], [0, 0.932, -0.25]);
    fold.name = 'Tucked blanket fold';
    fold.visible = false;
  });

  item('nightstand', 'Nightstand', [-1.44, -2.35], [0.4, 0.35], root => {
    for (const x of [-0.35, 0.35]) box(root, wood, [0.08, 0.65, 0.64], [x, 0.46, 0]);
    box(root, wood, [0.78, 0.08, 0.65], [0, 0.18, 0]);
    box(root, wood, [0.78, 0.08, 0.65], [0, 0.76, 0]);
    box(root, wood, [0.66, 0.52, 0.07], [0, 0.48, -0.28]);
    const door = new THREE.Group();
    door.name = 'Bubble cabinet door';
    door.position.set(-0.325, 0, 0.32);
    root.add(door);
    box(door, cream, [0.65, 0.52, 0.055], [0.325, 0.48, 0]);
    box(door, lavender, [0.09, 0.055, 0.05], [0.54, 0.48, 0.042]);
    const toy = new THREE.Group();
    toy.name = 'Cabinet bubble toy';
    toy.position.set(0, 0.31, 0);
    toy.rotation.z = -Math.PI / 2;
    addBubbleToy(THREE, toy);
    root.add(toy);
    return open => { door.rotation.y = open ? -1.48 : 0; };
  });
  item('bedside-lamp', 'Bedside Lamp', [-0.55, -2.35], [0.27, 0.27], root => {
    disc(root, wood, [0.46, 0.08, 0.46], [0, 0.04, 0]);
    disc(root, lavender, [0.09, 0.69, 0.09], [0, 0.39, 0]);
    const lampshade = part(root, shade, cream, [0.5, 0.31, 0.5], [0, 0.83, 0]);
    lampshade.material = lampshade.material.clone();
    lampshade.material.emissive.setHex(0xffb96b);
    lampshade.material.emissiveIntensity = 0;
    return on => { lampshade.material.emissiveIntensity = on ? 0.85 : 0; };
  });
  item('star-rug', 'Star Rug', [0, 0.8], [1.19, 0.93], root => {
    disc(root, 0x9384b2, [2.36, 0.026, 1.84], [0, 0.013, 0]);
    disc(root, 0xcfc2e1, [2.16, 0.009, 1.64], [0, 0.027, 0]);
    const star = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const angle = Math.PI / 2 + i * Math.PI / 5;
      const radius = i % 2 === 0 ? 0.51 : 0.22;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) star.moveTo(x, y);
      else star.lineTo(x, y);
    }
    star.closePath();
    part(root, new THREE.ShapeGeometry(star), cream, [1, 1, 1], [0, 0.033, 0]).rotation.x = -Math.PI / 2;
  }, { solid: false, shadow: false });

  item('bookshelf', 'Bookshelf', [3.44, -2.4], [0.56, 0.33], bookshelf);
  item('cat-basket', 'Cat Basket', [2.6, 1.8], [0.55, 0.43], root => {
    disc(root, wood, [1.06, 0.12, 0.81], [0, 0.06, 0]);
    disc(root, lavender, [0.89, 0.09, 0.64], [0, 0.13, 0]);
    const rim = new THREE.TorusGeometry(0.46, 0.055, 8, 24, 5.15).rotateZ(5.28);
    part(root, rim, wood, [1, 0.76, 1], [0, 0.17, 0]).rotation.x = -Math.PI / 2;
  });
  const updatePlay = addBedroomPlayFurniture(THREE, { item, box, disc, reducedMotion: options.reducedMotion });
  const toys = addBedroomMotionToys(THREE, { item, box, disc, part, reducedMotion: options.reducedMotion });
  const furniture = complete();
  const capture = furniture.captureState;
  furniture.captureState = () => capture().filter(id => id !== 'nightstand');
  for (const station of furniture.stations) {
    const action = toys.actions[station.id];
    if (!action) continue;
    const tap = furniture.tapTargets.find(target => target.id === station.id);
    const onTap = tap.onTap;
    tap.onTap = () => {
      if (!station.available() || !tap.enabled()) return;
      onTap();
      action();
    };
  }
  const update = furniture.update;
  furniture.update = dt => {
    update(dt);
    updatePlay(dt);
    toys.update(dt);
  };
  return furniture;
}
