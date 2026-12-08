import { createSoftShadows } from '../../core/soft-shadows.js';

const quarterTurn = Math.PI / 2;
const turnDuration = 0.25;

export function createLivingRoomFurniture(THREE, { scene, floor, template, placement, reducedMotion = () => false, onUse, onChange }) {
  const geometry = {
    box: new THREE.BoxGeometry(),
    cylinder: new THREE.CylinderGeometry(0.5, 0.5, 1, 16),
    pot: new THREE.CylinderGeometry(0.5, 0.37, 1, 12),
    shade: new THREE.CylinderGeometry(0.31, 0.5, 1, 12),
    leaf: new THREE.IcosahedronGeometry(0.5, 1),
  };
  const materials = new Map();
  const oak = 0xbc885d;
  const darkWood = 0x82573d;
  const cream = 0xf5dfbc;
  const coral = 0xda8974;
  const green = 0x70998b;
  const blue = 0x6a8caa;

  function part(root, shape, color, size, position) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, flatShading: true }));
    const mesh = new THREE.Mesh(geometry[shape], materials.get(color));
    mesh.scale.set(...size);
    mesh.position.set(...position);
    root.add(mesh);
    return mesh;
  }

  const box = (root, color, size, position) => part(root, 'box', color, size, position);
  const circle = (root, color, size, position) => part(root, 'cylinder', color, size, position);
  const entries = [];
  let rotating = false;
  function item(id, name, home, footprint, build, { solid = true, shadow = true } = {}) {
    const object = new THREE.Group();
    object.name = name;
    object.position.set(home[0], 0, home[1]);
    const model = new THREE.Group();
    object.add(model);
    const effect = build(model);
    scene.add(object);
    const [halfX, halfZ] = footprint;
    const currentFootprint = { halfX, halfZ };
    const sweep = Math.hypot(halfX, halfZ);
    let elapsed = turnDuration;
    let moving = false, response = 0;
    const station = { id, object, model, available: () => object.visible && !moving && elapsed >= turnDuration };
    const settled = object.position.clone();
    const collisionPositions = [object.position];
    if (solid) placement.register(object, currentFootprint, () => collisionPositions);

    function dimensions(turn) {
      return turn % 2 ? { halfX: halfZ, halfZ: halfX } : { halfX, halfZ };
    }
    function constrain(point, size) {
      template.constrainPosition(point);
      const { minZ, maxZ, maxHalfWidth } = template.arena;
      point.x = THREE.MathUtils.clamp(point.x, size.halfX - maxHalfWidth, maxHalfWidth - size.halfX);
      point.z = THREE.MathUtils.clamp(point.z, minZ + size.halfZ, maxZ - size.halfZ);
      return point;
    }
    const facing = new THREE.Vector3();
    function turnIndex() {
      facing.set(0, 0, 1).applyQuaternion(object.quaternion);
      return THREE.MathUtils.euclideanModulo(Math.round(Math.atan2(facing.x, facing.z) / quarterTurn), 4);
    }
    const constrainPosition = point => constrain(point, currentFootprint);
    function resolve(point, size = currentFootprint, maxSearch = 0.45) {
      const constrainPosition = candidate => constrain(candidate, size);
      return solid
        ? placement.resolve(object, point, { radius: size, margin: 0, maxSearch, constrainPosition })
        : constrainPosition(point.clone());
    }
    function rotate() {
      if (!object.visible || rotating) return false;
      const next = (turnIndex() + 1) % 4;
      const size = dimensions(next);
      const position = resolve(object.position, size);
      if (!position) return false;

      // If the turn needs a snap or the swept corners lack room, commit instantly.
      // This keeps the animation from passing through neighboring props or walls.
      const sweepSize = { halfX: sweep, halfZ: sweep };
      const animate = !reducedMotion() && position.equals(object.position) &&
        constrain(position.clone(), sweepSize).equals(position) &&
        (!solid || placement.free(object, position, sweepSize));
      onChange(station);
      object.position.copy(position);
      object.rotation.y = next * quarterTurn;
      Object.assign(currentFootprint, size);
      elapsed = animate ? 0 : turnDuration;
      rotating = animate;
      model.rotation.y = animate ? -quarterTurn : 0;
      object.updateMatrixWorld(true);
      return true;
    }
    if (effect) {
      station.on = false;
      station.toggle = () => {
        station.on = !station.on;
        effect(station.on);
        return station.on;
      };
    }
    const target = {
      id, sceneId: template.config.id, object, dragSurface: floor, constrainPosition,
      stableSurfaceDrag: 'floor',
      acceptDragPosition: point => !solid || placement.free(object, point, currentFootprint),
      enabled: () => !rotating,
      onDragState(dragging) {
        moving = dragging;
        if (dragging) {
          settled.copy(object.position);
          onChange(station);
        }
        collisionPositions[0] = dragging ? settled : object.position;
      },
    };
    const tapTarget = {
      id, sceneId: template.config.id, object, silent: true, onRotate: rotate, enabled: target.enabled,
      onTap() {
        if (!station.available()) return;
        if (!reducedMotion()) {
          response = 0.25;
          model.scale.y = 0.955;
        }
        if (station.toggle?.() === false) onChange(station);
        else onUse(station);
      },
    };
    entries.push({
      target, tapTarget, resolve, station,
      shadow: shadow ? { object, rx: halfX, rz: halfZ, getYaw: () => object.rotation.y + model.rotation.y } : null,
      syncRotation() {
        const turn = turnIndex();
        object.rotation.set(0, turn * quarterTurn, 0);
        Object.assign(currentFootprint, dimensions(turn));
      },
      update(dt) {
        if (response > 0) {
          response = Math.max(0, response - dt);
          model.scale.y = 1 - 0.045 * (response / 0.25) ** 2;
        }
        if (elapsed >= turnDuration) return;
        elapsed = reducedMotion() ? turnDuration : Math.min(turnDuration, elapsed + dt);
        if (elapsed >= turnDuration) rotating = false;
        const t = elapsed / turnDuration;
        model.rotation.y = t === 1 ? 0 : -quarterTurn * (1 - t) ** 3;
      },
    });
  }

  function feet(root, width, depth) {
    for (const x of [-width / 2, width / 2]) {
      for (const z of [-depth / 2, depth / 2]) box(root, darkWood, [0.1, 0.14, 0.1], [x, 0.07, z]);
    }
  }

  function upholsteredSeat(root, width, cushions, fabric, accent) {
    feet(root, width - 0.28, 0.66);
    box(root, fabric, [width, 0.31, 0.94], [0, 0.275, 0]);
    box(root, fabric, [width, 0.77, 0.21], [0, 0.61, -0.36]).rotation.x = -0.1;
    for (const side of [-1, 1]) {
      box(root, fabric, [0.19, 0.43, 0.88], [side * (width - 0.19) / 2, 0.49, 0.025]);
    }
    const span = width - 0.43;
    for (let i = 0; i < cushions; i++) {
      const x = span * ((i + 0.5) / cushions - 0.5);
      box(root, accent, [span / cushions - 0.025, 0.13, 0.64], [x, 0.47, 0.064]);
      box(root, accent, [span / cushions - 0.035, 0.35, 0.14], [x, 0.7, -0.21]).rotation.x = -0.17;
    }
  }

  item('sofa', 'Sofa', [-1.05, -2.12], [1.23, 0.53], root => {
    upholsteredSeat(root, 2.43, 3, green, 0x94b6a3);
    box(root, cream, [0.27, 0.25, 0.14], [-0.77, 0.63, -0.13]).rotation.z = -0.24;
  });
  item('armchair', 'Armchair', [-3.2, -0.94], [0.55, 0.53],
    root => upholsteredSeat(root, 1.06, 1, blue, 0x9bb6ca));
  item('coffee-table', 'Coffee Table', [-0.9, -0.56], [0.8, 0.47], root => {
    for (const x of [-0.46, 0.46]) for (const z of [-0.25, 0.25]) {
      box(root, darkWood, [0.095, 0.41, 0.095], [x, 0.205, z]);
    }
    circle(root, oak, [1.57, 0.12, 0.91], [0, 0.46, 0]);
  });
  item('rug', 'Rug', [-0.9, -0.64], [1.49, 0.96], root => {
    circle(root, 0xb46459, [2.94, 0.018, 1.88], [0, 0.009, 0]);
    circle(root, cream, [2.76, 0.012, 1.7], [0, 0.015, 0]);
    circle(root, coral, [2.62, 0.014, 1.56], [0, 0.019, 0]);
  }, { solid: false, shadow: false });
  item('tv-console', 'TV and Console', [1.28, 1.7], [0.86, 0.34], root => {
    feet(root, 1.39, 0.43);
    box(root, oak, [1.69, 0.44, 0.64], [0, 0.34, 0]);
    for (const x of [-0.43, 0.43]) {
      box(root, cream, [0.78, 0.33, 0.03], [x, 0.34, 0.327]);
      box(root, darkWood, [0.15, 0.035, 0.04], [x, 0.37, 0.355]);
    }
    box(root, 0x3c3b44, [0.53, 0.06, 0.31], [0, 0.59, 0]);
    box(root, 0x343842, [1.25, 0.69, 0.1], [0, 0.96, -0.02]);
    const screen = box(root, 0x6e8e9a, [1.14, 0.56, 0.015], [0, 0.975, 0.034]);
    const picture = new THREE.Group();
    picture.name = 'TV picture';
    root.add(picture);
    box(picture, 0x87b6cb, [1.11, 0.53, 0.012], [0, 0.975, 0.05]);
    circle(picture, 0xe5cc71, [0.19, 0.011, 0.19], [0.33, 1.1, 0.063]).rotation.x = Math.PI / 2;
    box(picture, 0x799d78, [1.11, 0.16, 0.012], [0, 0.796, 0.064]);
    const show = on => { screen.visible = !on; picture.visible = on; };
    show(false);
    return show;
  });
  item('bookshelf', 'Bookshelf', [3.43, -2.34], [0.56, 0.33], root => {
    box(root, darkWood, [1.09, 1.63, 0.07], [0, 0.815, -0.285]);
    for (const x of [-0.5, 0.5]) box(root, oak, [0.09, 1.63, 0.62], [x, 0.815, 0]);
    const colors = [coral, cream, green, blue];
    for (let shelf = 0; shelf <= 3; shelf++) {
      const y = 0.05 + shelf * 0.51;
      box(root, oak, [1.09, 0.1, 0.63], [0, y, 0]);
      if (shelf === 3) break;
      for (let i = 0; i < 4; i++) {
        const height = 0.24 + (i % 3) * 0.05;
        const x = -0.34 + i * 0.16 + shelf * 0.047;
        box(root, colors[(shelf + i) % colors.length], [0.135, height, 0.25], [x, y + 0.05 + height / 2, 0.08]);
      }
    }
  });
  item('floor-lamp', 'Floor Lamp', [2.15, -2.18], [0.3, 0.3], root => {
    circle(root, darkWood, [0.47, 0.09, 0.47], [0, 0.045, 0]);
    circle(root, 0xb08a59, [0.07, 1.34, 0.07], [0, 0.71, 0]);
    const shade = part(root, 'shade', cream, [0.56, 0.38, 0.56], [0, 1.35, 0]);
    shade.material = shade.material.clone();
    const glow = new THREE.PointLight(0xffce82, 2.1, 3.5);
    glow.position.set(0, 1.1, 0);
    root.add(glow);
    circle(root, 0xd1ab78, [0.09, 0.065, 0.09], [0, 1.555, 0]);
    const show = on => {
      glow.visible = on;
      shade.material.emissive.setHex(on ? 0xd89137 : 0);
      shade.material.emissiveIntensity = on ? 0.45 : 0;
    };
    show(false);
    return show;
  });
  item('houseplant', 'Houseplant', [3.53, -0.96], [0.43, 0.43], root => {
    part(root, 'pot', 0xbb7455, [0.53, 0.42, 0.53], [0, 0.21, 0]);
    circle(root, darkWood, [0.45, 0.025, 0.45], [0, 0.423, 0]);
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3;
      const x = Math.sin(angle) * 0.21;
      const z = Math.cos(angle) * 0.21;
      const y = 0.8 + i % 3 * 0.093;
      const stem = box(root, 0x607b4c, [0.035, y - 0.36, 0.035], [x / 2, (0.42 + y) / 2, z / 2]);
      stem.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, y - 0.42, z).normalize());
      const leaf = part(root, 'leaf', i % 2 ? 0x74a369 : 0x548d60, [0.27, 0.39, 0.11], [x, y, z]);
      leaf.rotation.set(0.37, angle, -0.31);
    }
  });
  item('sideboard', 'Small Cabinet', [-2.9, -2.36], [0.49, 0.42], root => {
    feet(root, 0.75, 0.45);
    box(root, darkWood, [0.9, 0.7, 0.06], [0, 0.46, -0.255]);
    for (const x of [-0.44, 0.44]) box(root, oak, [0.06, 0.7, 0.57], [x, 0.46, 0]);
    for (const y of [0.151, 0.44]) box(root, oak, [0.88, 0.07, 0.57], [0, y, 0]);
    box(root, cream, [0.27, 0.15, 0.22], [-0.18, 0.57, 0]);
    box(root, coral, [0.24, 0.2, 0.22], [0.19, 0.285, 0]);
    box(root, darkWood, [0.97, 0.075, 0.61], [0, 0.842, 0]);
    const doors = [-1, 1].map(side => {
      const hinge = new THREE.Group();
      hinge.position.set(side * 0.425, 0, 0.3);
      root.add(hinge);
      box(hinge, green, [0.41, 0.57, 0.035], [-side * 0.205, 0.47, 0]);
      box(hinge, cream, [0.04, 0.13, 0.033], [-side * 0.344, 0.5, 0.026]);
      return hinge;
    });
    // Slide one panel across the other, so toggling cannot swing into the walkway.
    return on => {
      doors[0].position.x = on ? -0.014 : -0.425;
      doors[0].position.z = on ? 0.369 : 0.3;
    };
  });
  item('toy-basket', 'Toy Basket', [-2.89, 1.6], [0.41, 0.35], root => {
    box(root, darkWood, [0.75, 0.11, 0.62], [0, 0.055, 0]);
    for (let band = 0; band < 4; band++) {
      const y = 0.12 + band * 0.069;
      const wicker = band % 2 ? 0xd5a26d : 0xc8945d;
      for (const z of [-0.28, 0.28]) box(root, wicker, [0.76, 0.066, 0.064], [0, y, z]);
      for (const x of [-0.35, 0.35]) box(root, wicker, [0.064, 0.066, 0.5], [x, y, 0]);
    }
    box(root, coral, [0.23, 0.27, 0.23], [-0.17, 0.26, 0.06]).rotation.z = 0.27;
    part(root, 'leaf', blue, [0.29, 0.29, 0.29], [0.15, 0.3, 0]);
    box(root, cream, [0.22, 0.16, 0.16], [0.055, 0.4, -0.12]).rotation.z = -0.26;
  });
  item('cat-house', 'Cat House', [2.37, -0.68], [0.49, 0.37], root => {
    box(root, oak, [0.92, 0.09, 0.7], [0, 0.045, 0]);
    box(root, oak, [0.92, 0.59, 0.09], [0, 0.38, -0.3]);
    for (const x of [-0.412, 0.412]) box(root, oak, [0.095, 0.59, 0.58], [x, 0.38, 0.015]);
    for (const x of [-0.316, 0.316]) box(root, oak, [0.19, 0.53, 0.075], [x, 0.35, 0.315]);
    box(root, oak, [0.44, 0.16, 0.075], [0, 0.54, 0.315]);
    box(root, blue, [0.75, 0.06, 0.51], [0, 0.12, 0]);
    for (const side of [-1, 1]) {
      box(root, green, [0.54, 0.085, 0.73], [side * 0.241, 0.75, 0]).rotation.z = side * -0.49;
    }
  });
  item('rocking-chair', 'Rocking Chair', [-1.8, 1.52], [0.43, 0.62], root => {
    for (const side of [-1, 1]) {
      const x = side * 0.32;
      for (let i = -4; i <= 4; i++) {
        const z = i * 0.122;
        box(root, darkWood, [0.11, 0.073, 0.13], [x, 0.055 + z * z * 0.36, z]).rotation.x = -z * 0.7;
      }
      for (const z of [-0.3, 0.3]) box(root, oak, [0.09, 0.53, 0.1], [x, 0.34, z]);
      box(root, oak, [0.125, 0.075, 0.65], [x, 0.66, 0.045]);
      box(root, oak, [0.105, 0.75, 0.1], [x, 0.83, -0.31]).rotation.x = -0.13;
    }
    box(root, oak, [0.78, 0.11, 0.72], [0, 0.43, 0]);
    box(root, coral, [0.56, 0.085, 0.55], [0, 0.51, 0.04]);
    box(root, oak, [0.75, 0.11, 0.1], [0, 1.18, -0.36]);
    for (const x of [-0.18, 0, 0.18]) box(root, oak, [0.06, 0.56, 0.065], [x, 0.88, -0.315]).rotation.x = -0.13;
  });

  const dragTargets = entries.map(({ target }) => target);
  const byTarget = new Map(entries.map(entry => [entry.target, entry]));
  const dropZones = [{
    id: 'living-room-floor',
    sceneId: template.config.id,
    object: floor,
    accepts: target => !rotating && byTarget.has(target),
    onDrop(target, { point, stable = false }) {
      const entry = byTarget.get(target);
      const result = entry?.resolve(point, undefined, stable ? 0 : undefined);
      if (!result) return false;
      onChange(entry.station);
      target.object.position.copy(result);
      return true;
    },
  }];

  const shadows = createSoftShadows(THREE, {
    scene,
    ground: () => 0,
    heightAt: () => 0.031,
    objects: entries.flatMap(entry => entry.shadow ? [entry.shadow] : []),
    color: 0x6d4835,
    opacity: 0.29,
    name: 'Furniture contact shadows',
  });

  return {
    dragTargets,
    tapTargets: entries.map(({ tapTarget }) => tapTarget),
    dropZones,
    inventory: { order: dragTargets.map(({ id }) => id), surface: floor },
    update(dt) {
      for (const entry of entries) entry.update(dt);
      shadows.update();
    },
    stations: entries.map(({ station }) => station),
    captureState: () => entries.filter(({ station }) => station.on).map(({ station }) => station.id),
    restoreState(active = []) {
      for (const { station } of entries) {
        if (station.toggle && station.on !== active.includes(station.id)) station.toggle();
      }
      // CORE has already restored the queued roots' quaternions.
      for (const entry of entries) entry.syncRotation();
      shadows.update();
    },
  };
}
