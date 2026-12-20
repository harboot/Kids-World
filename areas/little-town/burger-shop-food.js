// Small low-poly food models for the Burger Shop. They are built at the size used on the serving
// table and the drink counter and return a Group whose origin is the middle of its base.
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
  const disc = (name, color, size, y, taper = 1) => {
    const layer = kit.mesh(cylinder(THREE, kit, taper), kit.matte(color), 0, y, 0, ...size, group);
    layer.name = name;
    return layer;
  };
  disc('Bottom bun', 0xd9a15a, [0.30, 0.07, 0.30], 0.035);
  disc('Patty', 0x6b3f2a, [0.32, 0.06, 0.32], 0.100);
  disc('Cheese', 0xf1c84b, [0.34, 0.022, 0.34], 0.140);
  disc('Tomato', 0xd9402f, [0.32, 0.034, 0.32], 0.168);
  disc('Lettuce', 0x76a85a, [0.36, 0.036, 0.36], 0.203);
  disc('Top bun', 0xe0a14d, [0.30, 0.10, 0.30], 0.271, 1.12);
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
    .forEach(([x, top, z, tilt]) => { const fry = box(0xf3c94a, [0.04, top - 0.08, 0.04], [x, 0.08 + (top - 0.08) / 2, z]); fry.name = 'Jumping fry'; fry.rotation.z = tilt; });
  box(0xd1503f, [0.22, 0.12, 0.11], [0, 0.06, 0]);
  box(0xf6e6c8, [0.1, 0.05, 0.005], [0, 0.065, 0.058]);
  return outer;
}

// A repeatable, local exploded-view animation: the whole burger lifts and the six
// layers separate in order, hover in slow motion and smoothly return to their exact positions.
export function createBurgerReveal(model, reducedMotion = () => false) {
  const layers = model.children.map(layer => ({ layer, y: layer.position.y }));
  const startY = model.position.y, startScale = model.scale.x;
  const duration = 3.8;
  let elapsed = duration;
  const ease = t => t * t * (3 - 2 * t);
  function apply(amount, hover = 0) {
    model.position.y = startY + .28 * amount + hover;
    model.scale.setScalar(startScale * (1 + .45 * amount));
    layers.forEach(({ layer, y }, i) => { layer.position.y = y + i * .15 * amount; });
  }
  return {
    get active() { return elapsed < duration; },
    start() {
      if (elapsed < duration) return false;
      elapsed = 0;
      if (reducedMotion()) apply(1);
      return true;
    },
    update(dt) {
      if (elapsed >= duration) return;
      elapsed = Math.min(duration, elapsed + dt);
      const amount = reducedMotion() ? (elapsed < duration ? 1 : 0) :
        elapsed < .85 ? ease(elapsed / .85) : elapsed < 2.95 ? 1 : ease((duration - elapsed) / .85);
      apply(amount, reducedMotion() ? 0 : Math.sin(elapsed * 2) * .025 * amount);
    },
    reset() { elapsed = duration; apply(0); },
  };
}

// All interactive food stays local to its model. Only reusable meshes are animated;
// a waiter/consumer cannot take a portion halfway through its little show.
export function createFoodPlay(THREE, kit, kind, model, reducedMotion = () => false) {
  if (kind === 'burger') return createBurgerReveal(model, reducedMotion);
  const fries = [];
  model.traverse(part => { if (part.name === 'Jumping fry') fries.push({ part, y: part.position.y, z: part.rotation.z }); });
  const bubbles = [];
  if (kind === 'drink') {
    for (let i = 0; i < 7; i++) {
      const bubble = kit.mesh(kit.round, kit.matte([0xade9ed, 0xffd995, 0xffffff][i % 3]), 0, .26, 0, .04, .04, .04, model);
      bubble.name = 'Soda bubble ' + i; bubble.visible = false; bubbles.push(bubble);
    }
  }
  const duration = 2.5;
  let elapsed = duration;
  function reset() {
    elapsed = duration;
    fries.forEach(({ part, y, z }) => { part.position.y = y; part.rotation.z = z; });
    bubbles.forEach(bubble => { bubble.visible = false; });
  }
  return {
    get active() { return elapsed < duration; },
    start() { if (elapsed < duration) return false; elapsed = 0; return true; },
    update(dt) {
      if (elapsed >= duration) return;
      elapsed = Math.min(duration, elapsed + dt);
      fries.forEach(({ part, y, z }, i) => {
        const phase = Math.max(0, Math.min(1, (elapsed - i * .19) / 1.25));
        const arc = Math.sin(phase * Math.PI);
        part.position.y = y + (reducedMotion() ? 0 : .48 * arc);
        part.rotation.z = z + (reducedMotion() ? 0 : arc * Math.sin(phase * Math.PI * 2) * .65);
      });
      bubbles.forEach((bubble, i) => {
        const phase = (elapsed - i * .18) / 1.15;
        bubble.visible = phase > 0 && phase < 1;
        if (!bubble.visible) return;
        bubble.position.set(Math.sin(i * 2.4) * (.03 + .17 * phase), .3 + (reducedMotion() ? .2 : .65 * phase), Math.cos(i * 2.4) * (.03 + .1 * phase));
        bubble.scale.setScalar(.035 + .04 * Math.sin(Math.PI * phase));
      });
      if (elapsed >= duration) reset();
    },
    reset,
  };
}
