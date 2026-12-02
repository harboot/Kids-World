import { SURFACE_GAP } from '../../core/geometry.js';
import { colors, rug } from './interior.js';
import { SIDE, UPSTAIRS } from './layout.js';

const { cream, linen, honey, walnut, oak, gold, rose, brick, mint, sage, teal, blue, plum, ink, leaf } = colors;
// Keep indoor jumps in the aisles so the camera stays below the ceiling.
const FURNITURE_HEIGHT = 1.43;
const smooth = t => t * t * (3 - 2 * t);
const clamp = t => Math.max(0, Math.min(1, t));

function move(object, from, to, progress, arc = 0) {
  const t = smooth(progress);
  object.position.set(
    from[0] + (to[0] - from[0]) * t,
    from[1] + (to[1] - from[1]) * t + arc * 4 * t * (1 - t),
    from[2] + (to[2] - from[2]) * t,
  );
  object.rotation.y = (from[3] ?? 0) * (1 - t) + (to[3] ?? 0) * t;
}

export function buildFurniture(THREE, scene, builder) {
  const { group, part, solid } = builder;

  function legs(parent, x, z, height, tint = walnut) {
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) part(parent, tint, side * x, height / 2, end * z, 0.13, height, 0.13);
    }
  }

  function plant(parent, x, y, z, size) {
    const pot = group('Potted plant', x, y, z, parent);
    pot.scale.setScalar(size);
    part(pot, brick, 0, 0.14, 0, 0.29, 0.27, 0.29, 'taper');
    part(pot, walnut, 0, 0.272, 0, 0.253, 0.027, 0.253, 'round');
    for (const [px, py, pz, angle, color] of [
      [0, 0.48, 0, 0, leaf], [0.084, 0.43, 0.032, -0.54, sage], [-0.095, 0.4, 0.057, 0.65, 0x86a867],
      [0.033, 0.41, -0.089, -0.26, leaf],
    ]) {
      part(pot, color, px, py, pz, 0.138, 0.33, 0.111, 'facet').rotation.z = angle;
    }
  }

  function books(parent, x, y, z, tints) {
    tints.forEach((tint, i) => {
      const height = 0.28 + (i % 3) * 0.061;
      const book = group('Book', x + i * 0.112, y + height / 2, z, parent);
      if (i === tints.length - 1) book.rotation.z = -0.16;
      part(book, tint, 0, 0, 0, 0.099, height, 0.25);
      part(book, linen, 0, height * 0.21, 0.126, 0.072, 0.024, 0.009);
    });
  }

  function bedroom() {
    const x = -4.55;
    const z = -3.45;
    const bed = group('Bed frame', x, UPSTAIRS, z);
    rug(builder, -4.22, -2.91, 3.03, 3.38, teal, 0x9fbcd0, UPSTAIRS);
    legs(bed, 0.82, 1.16, 0.31);
    part(bed, honey, 0, 0.37, 0, 1.86, 0.25, 2.6);
    const mattressY = 0.565;
    const mattressThickness = 0.24;
    part(bed, cream, 0, mattressY, 0, 1.74, mattressThickness, 2.48);
    part(bed, oak, 0, 0.77, -1.26, 1.91, 1.35, 0.13);
    part(bed, honey, 0, 1.445, -1.26, 2.01, 0.105, 0.18);
    part(bed, honey, 0, 0.34, 1.26, 1.91, 0.49, 0.14);
    solid(x, z, 1.92, 2.67, UPSTAIRS + FURNITURE_HEIGHT, UPSTAIRS);

    const nightstand = group('Bedside table', -2.96, UPSTAIRS, -4.54);
    legs(nightstand, 0.28, 0.26, 0.28);
    part(nightstand, oak, 0, 0.46, 0, 0.73, 0.43, 0.68);
    part(nightstand, honey, 0, 0.47, 0.347, 0.64, 0.26, 0.026);
    part(nightstand, gold, 0, 0.48, 0.375, 0.08, 0.08, 0.06, 'ball');
    part(nightstand, walnut, -0.08, 0.706, -0.047, 0.24, 0.06, 0.24, 'round');
    part(nightstand, gold, -0.08, 0.901, -0.047, 0.053, 0.37, 0.053, 'round');
    part(nightstand, rose, -0.08, 1.092, -0.047, 0.415, 0.29, 0.415, 'taper').rotation.z = Math.PI;
    part(nightstand, linen, 0.204, 0.711, 0.1, 0.169, 0.065, 0.24);
    solid(-2.96, -4.54, 0.73, 0.68, UPSTAIRS + FURNITURE_HEIGHT, UPSTAIRS);

    const textiles = group('Bedding', x, UPSTAIRS, z, scene);
    const pillows = [0, 1].map(i => {
      const pillow = group(`Pillow ${i + 1}`, 0, 0, 0, textiles);
      part(pillow, i ? linen : 0xffdfaf, 0, 0, 0, 0.76, 0.22, 0.5, 'ball');
      part(pillow, i ? 0xe4c5a4 : 0xdcaa7b, 0.29, 0.02, 0, 0.037, 0.12, 0.37, 'ball');
      return pillow;
    });
    const blanket = group('Quilt', 0, 0, 0, textiles);
    const quiltThickness = 0.105;
    part(blanket, teal, 0, 0, 0, 1.68, quiltThickness, 1.69);
    part(blanket, mint, 0, 0.027, -0.734, 1.67, 0.098, 0.224);
    for (const side of [-1, 1]) {
      part(blanket, teal, side * 0.817, -0.116, 0.03, 0.067, 0.17, 1.61);
      part(blanket, gold, side * 0.74, 0.058, 0.06, 0.033, 0.019, 1.48);
    }
    for (const pz of [-0.4, 0.05, 0.49]) {
      for (const px of [-0.47, 0, 0.47]) {
        part(blanket, pz === 0.05 ? gold : mint, px, 0.059, pz, 0.123, 0.014, 0.123).rotation.y = Math.PI / 4;
      }
    }
    const folds = group('Bunched quilt', 0, 0.074, 0.21, blanket);
    part(folds, sage, 0.06, 0.045, 0.27, 1.49, 0.2, 0.4, 'ball').rotation.y = -0.17;
    part(folds, teal, -0.03, 0.01, -0.03, 1.57, 0.22, 0.48, 'ball').rotation.y = 0.21;
    const messyPillows = [[-0.42, 0.77, -0.56, 0.48], [0.26, 0.77, -0.2, -0.79]];
    const tidyPillows = [[-0.43, 0.77, -0.92], [0.43, 0.77, -0.92]];
    const messyQuilt = [-0.33, 0.775, 0.48, -0.265];
    const tidyQuilt = [0, mattressY + (mattressThickness + quiltThickness) / 2, 0.347];
    return {
      id: 'bed', label: 'Make bed', x, z, floor: UPSTAIRS, anchorY: UPSTAIRS + .85, radius: 3, duration: .75,
      hint: 'Make the bed in the blue bedroom after the boy gets up.',
      approach: player => player.x < 0 && player.z < -.8,
      clearance: { x: -4.35, z: -3.45, width: 2.7, depth: 2.83 },
      render(t) {
        pillows.forEach((pillow, i) => move(pillow, messyPillows[i], tidyPillows[i], t, 0.13));
        move(blanket, messyQuilt, tidyQuilt, t, 0.1);
        blanket.scale.set(0.73 + 0.27 * smooth(t), 1, 0.65 + 0.35 * smooth(t));
        folds.visible = t < 1;
        folds.scale.y = 1 - smooth(t);
      },
    };
  }

  function kitchen() {
    const x = 2.2;
    const z = -4.62;
    const kitchen = group('Kitchen', x, 0, z);
    for (const cx of [-1.02, 0, 1.06]) {
      const cabinetHeight = cx === 0 ? 0.79 : 0.94;
      part(kitchen, sage, cx, cabinetHeight / 2, 0, 1, cabinetHeight, 0.935);
      part(kitchen, mint, cx, 0.456, 0.493, 0.918, 0.68, 0.054);
      part(kitchen, walnut, cx, 0.707, 0.535, 0.23, 0.038, 0.055);
    }
    const counterLeft = -1.032;
    const counterRight = 1.052;
    const counterWidth = 1.057;
    for (const cx of [counterLeft, counterRight]) part(kitchen, linen, cx, 0.965, 0, counterWidth, 0.09, 1.02);
    for (const edge of [-1, 1]) {
      part(kitchen, linen, (counterLeft + counterRight) / 2, 0.965, edge * 0.432,
        counterRight - counterLeft - counterWidth, 0.09, 0.156);
    }
    part(kitchen, 0x8ea5a4, 0, 0.84, 0.006, 1.038, 0.149, 0.74);
    part(kitchen, 0x617c80, 0, 0.919, 0.006, 0.87, 0.014, 0.61);
    const rimX = 0.488;
    const rimZ = 0.373;
    const rimWidth = 0.065;
    const rimDepth = 0.063;
    for (const side of [-1, 1]) part(kitchen, 0xb5cece, side * rimX, 1.011, 0, rimWidth, 0.033, 2 * rimZ + rimDepth);
    for (const end of [-1, 1]) part(kitchen, 0xb5cece, 0, 1.011, end * rimZ, 2 * rimX - rimWidth, 0.033, rimDepth);
    part(kitchen, 0xb6cecb, 0, 1.188, -0.36, 0.072, 0.36, 0.072, 'round');
    part(kitchen, 0xa2babc, 0, 1.344, -0.203, 0.075, 0.079, 0.355);
    part(kitchen, 0xb6cecb, 0, 1.304, -0.047, 0.082, 0.11, 0.086, 'round');
    part(kitchen, 0xb5cece, 0.2, 1.062, -0.36, 0.19, 0.041, 0.055);
    solid(x, z, 3.09, 1.02, FURNITURE_HEIGHT);

    part(kitchen, ink, 2.18, 0.49, 0, 1.12, 0.965, 0.965);
    part(kitchen, 0x544a50, 2.18, 0.47, 0.494, 0.92, 0.57, 0.052);
    part(kitchen, 0x6f8188, 2.18, 0.46, 0.527, 0.71, 0.35, 0.03);
    part(kitchen, walnut, 2.18, 0.728, 0.552, 0.69, 0.055, 0.078);
    for (const offset of [-0.31, -0.105, 0.105, 0.31]) {
      part(kitchen, gold, 2.18 + offset, 0.865, 0.51, 0.092, 0.052, 0.092, 'round').rotation.x = Math.PI / 2;
    }
    part(kitchen, 0x6f6b71, 2.18, 0.982, 0, 1.12, 0.044, 0.985);
    for (const dx of [-0.25, 0.25]) {
      for (const dz of [-0.24, 0.24]) {
        part(kitchen, ink, 2.18 + dx, 1.014, dz, 0.38, 0.036, 0.38, 'round');
        part(kitchen, walnut, 2.18 + dx, 1.032 + SURFACE_GAP.detail / 2, dz, 0.2, SURFACE_GAP.detail, 0.2, 'round');
      }
    }
    solid(x + 2.18, z, 1.12, 0.985, FURNITURE_HEIGHT);

    const fridge = group('Fridge', -.18, 0, -4.61);
    part(fridge, plum, 0, 1.03, 0, 1.04, 2.06, 1.09);
    part(fridge, 0xd8a6a2, 0, 0.67, 0.566, 1, 1.21, 0.09);
    part(fridge, 0xe0b1ae, 0, 1.668, 0.566, 1, 0.746, 0.09);
    for (const y of [1.04, 1.54]) part(fridge, linen, -0.349, y, 0.63, 0.065, 0.256, 0.08);
    part(fridge, cream, 0.185, 1.688, 0.617, 0.23, 0.26, 0.025).rotation.z = -0.17;
    part(fridge, teal, 0.16, 1.797, 0.64, 0.083, 0.066, 0.029, 'ball');
    solid(-.18, -4.61, 1.04, 1.22, 2.06);

    for (const cx of [-1.33, 1.4, 2.43]) {
      part(kitchen, oak, cx, 2.41, -0.493, 0.99, 0.68, 0.43);
      part(kitchen, honey, cx, 2.408, -0.263, 0.89, 0.59, 0.042);
      part(kitchen, gold, cx + 0.32, 2.275, -0.226, 0.086, 0.071, 0.067, 'ball');
    }
    part(kitchen, oak, -1.24, 1.58, -0.49, 1.21, 0.08, 0.48);
    for (const [px, tint] of [[-1.58, blue], [-1.24, cream], [-0.95, gold]]) {
      part(kitchen, tint, px, 1.755, -0.405, 0.21, 0.27, 0.2, 'taper');
      part(kitchen, walnut, px, 1.899, -0.405, 0.221, 0.037, 0.215, 'round');
    }

    const kitchenware = group('Kitchenware', x, 0, z, scene);
    part(kitchen, walnut, 0.965, 1.025, -0.087, 0.8, 0.033, 0.7);
    for (const side of [-1, 1]) part(kitchen, oak, 0.965 + side * 0.399, 1.082, -0.087, 0.036, 0.112, 0.7);
    const dishes = [
      { name: 'Plate 1', from: [-0.21, 0.967, 0.071, 0.18], to: [0.723, 1.252, -0.09], tint: linen },
      { name: 'Plate 2', from: [0.135, 1.009, 0.156, -0.18], to: [0.877, 1.252, -0.09], tint: blue },
      { name: 'Plate 3', from: [-0.947, 1.04, 0.237, 0.15], to: [1.033, 1.252, -0.09], tint: cream },
      { name: 'Cup 1', from: [-0.988, 1.133, -0.219, -0.18], to: [1.502, 1.13, -0.21, 0.05], tint: gold, cup: true },
      { name: 'Cup 2', from: [0.515, 1.097, 0.216, 0.34], to: [1.502, 1.13, 0.08, 0.05], tint: rose, cup: true },
    ].map(dish => {
      const mesh = group(dish.name, 0, 0, 0, kitchenware);
      const stain = group(`Stain on ${dish.name}`, 0, 0, 0, mesh);
      if (dish.cup) {
        part(mesh, dish.tint, 0, 0, 0, 0.174, 0.222, 0.174, 'taper');
        part(mesh, walnut, 0, 0.111, 0, 0.134, 0.01, 0.134, 'round');
        part(mesh, dish.tint, 0.099, 0.034, 0, 0.082, 0.094, 0.047, 'ball');
        part(stain, 0xa36d3a, 0.025, 0.114, -0.012, 0.063, 0.015, 0.055, 'ball');
      } else {
        part(mesh, dish.tint, 0, 0, 0, 0.432, 0.057, 0.432, 'taper');
        part(mesh, linen, 0, 0.029, 0, 0.342, 0.014, 0.342, 'round');
        part(stain, 0xad7040, -0.049, 0.04, 0.012, 0.16, 0.018, 0.121, 'ball');
        part(stain, 0x958052, 0.057, 0.04, -0.082, 0.091, 0.017, 0.074, 'ball');
      }
      return { ...dish, mesh, stain };
    });
    const utensils = group('Utensils', 0, 0, 0, kitchenware);
    part(utensils, 0xafbabe, 0, 0, -0.06, 0.04, 0.025, 0.23);
    part(utensils, 0xafbabe, 0, 0.008, 0.09, 0.079, 0.031, 0.096, 'ball');
    part(utensils, oak, 0.087, 0.004, -0.034, 0.041, 0.03, 0.242);
    const water = part(kitchenware, 0x7ed6e8, 0, 1.094, -0.047, 0.028, 0.329, 0.028, 'round', false);
    water.name = 'Running water';
    const bubbles = Array.from({ length: 7 }, () =>
      part(kitchenware, 0xdaf4f1, 0, 1, 0, 0.08, 0.08, 0.08, 'ball', false));

    return {
      id: 'dishes', label: 'Wash dishes', hint: 'Stand in front of the downstairs kitchen sink and look at the dishes.', x: x + 0.15, z: z + 0.2, anchorY: 1.12, radius: 3, duration: 1.2,
      approach: player => player.z > z + 0.8,
      clearance: { x: 2.2, z: -4.24, width: 2.88, depth: 1.98 },
      render(t, moving) {
        for (const [i, dish] of dishes.entries()) {
          const stage = clamp((t - 0.19 - i * 0.071) / 0.49);
          move(dish.mesh, dish.from, dish.to, stage, 0.27);
          dish.mesh.rotation.z = dish.cup ? 0 : smooth(stage) * Math.PI / 2;
          const dirty = 1 - smooth(clamp((t - 0.09 - i * 0.055) / 0.42));
          dish.stain.visible = dirty > 0;
          dish.stain.scale.setScalar(dirty);
        }
        move(utensils, [-0.61, 1.028, 0.28, 0.47], [0.99, 1.058, 0.165, Math.PI / 2], clamp((t - 0.5) / 0.45), 0.18);
        water.visible = moving && t < 0.92;
        water.scale.x = water.scale.z = 0.025 + 0.004 * Math.sin(t * 135);
        bubbles.forEach((bubble, i) => {
          const phase = (t * 2.8 + i / bubbles.length) % 1;
          bubble.visible = water.visible && t > 0.04;
          bubble.position.set(Math.cos(i * 2.39) * phase * 0.36, 0.97 + phase * 0.47, Math.sin(i * 2.39) * phase * 0.3);
          bubble.scale.setScalar((i % 2 ? 0.112 : 0.086) * Math.sin(Math.PI * phase));
        });
      },
    };
  }

  function painting() {
    const x = -SIDE + .205;
    const z = -0.89;
    const hook = group('Painting mount', x, 1.84, z, scene);
    hook.rotation.y = Math.PI / 2;
    const frame = group('Landscape painting', 0, 0, 0, hook);
    part(frame, walnut, 0, 0, 0, 1.36, 0.986, 0.078);
    part(frame, gold, 0, 0, 0.047, 1.244, 0.873, 0.026);
    part(frame, 0x9ecfcb, 0, 0, 0.065, 1.154, 0.775, 0.025, 'box', false);
    part(frame, 0xffd890, 0.315, 0.198, 0.083, 0.23, 0.23, 0.019, 'ball', false);
    part(frame, 0xf3e8cf, -0.321, 0.22, 0.084, 0.27, 0.059, 0.025, 'ball', false);
    part(frame, 0x75978c, -0.23, -0.11, 0.092, 0.63, 0.43, 0.031, 'peak').rotation.y = Math.PI / 4;
    part(frame, 0x91aa83, 0.22, -0.168, 0.116, 0.68, 0.36, 0.031, 'peak').rotation.y = Math.PI / 4;
    part(frame, 0x618773, 0, -0.3, 0.139, 1.15, 0.168, 0.019, 'box', false);
    part(frame, 0xbad7c4, 0.135, -0.295, 0.159, 0.45, 0.027, 0.016).rotation.z = 0.06;
    return {
      id: 'painting', label: 'Straighten painting', hint: 'Look at the crooked landscape painting on the living room wall.', x: x + 0.08, z, anchorY: 1.84, radius: 3, duration: 0.52,
      approach: player => player.x > x + 0.95,
      clearance: { x: x + .585, z: -.89, width: 1.38, depth: 1.38 },
      render(t) { frame.rotation.z = 0.27 * (1 - smooth(t)); },
    };
  }

  function livingRoom() {
    const x = -SIDE + .54;
    const z = 1.49;
    rug(builder, -5.20, 1.77, 6.05, 3.42, teal, 0x93b6b3);
    const tvStand = group('TV cabinet', x, 0, z);
    tvStand.rotation.y = Math.PI / 2;
    legs(tvStand, 0.88, 0.24, 0.2);
    part(tvStand, walnut, 0, 0.417, 0, 2.14, 0.445, 0.642);
    part(tvStand, oak, 0, 0.65, 0, 2.23, 0.09, 0.7);
    for (const side of [-1, 1]) {
      part(tvStand, honey, side * 0.615, 0.417, 0.331, 0.995, 0.36, 0.033);
      part(tvStand, gold, side * 0.236, 0.407, 0.37, 0.068, 0.068, 0.061, 'ball');
    }
    solid(x, z, 0.7, 2.23, 1.62);

    part(tvStand, ink, 0, 1.176, -0.02, 1.68, 0.878, 0.205);
    part(tvStand, ink, 0, 0.718, -0.025, 0.68, 0.07, 0.345);
    part(tvStand, 0x5b5559, 0, 1.184, 0.094, 1.55, 0.761, 0.043);
    const display = group('TV display', x + 0.118, 1.185, z, scene);
    display.rotation.y = Math.PI / 2;
    const program = group('TV program', 0, 0, 0, display);
    const screenWidth = 1.474;
    part(program, 0xc38cae, 0, 0, 0, screenWidth, 0.682, 0.024, 'box', false);
    part(program, 0xeab6a1, 0, -0.12, 0.0195, screenWidth, 0.442, 0.015, 'box', false);
    part(program, 0xffdb87, -0.29, 0.012, 0.031, 0.371, 0.371, 0.012, 'ball', false);
    const cloud = part(program, 0xf8e6d8, 0.29, 0.192, 0.043, 0.34, 0.062, 0.012, 'ball', false);
    const littleCloud = part(program, 0xf3d0bc, -0.22, 0.246, 0.052, 0.2, 0.036, 0.012, 'ball', false);
    part(program, 0x8884aa, 0, -0.179, 0.057, 1.474, 0.319, 0.014, 'box', false);
    for (let i = 0; i < 5; i++) {
      const wave = part(program, i % 2 ? 0xf0bbad : 0xa49ac2, -0.45 + i * 0.221,
        -0.083 - i * 0.043, 0.071, 0.232, 0.012, 0.013, 'box', false);
      wave.rotation.z = 0.04;
    }
    const onLight = part(display, 0x9de0ab, 0.735, -0.381, 0.009, 0.039, 0.036, 0.019, 'ball', false);
    const darkPanel = new THREE.Mesh(new THREE.PlaneGeometry(1.478, 0.686), new THREE.MeshBasicMaterial({
      color: 0x202533, transparent: true, opacity: 0, toneMapped: false,
    }));
    darkPanel.name = 'Dark TV screen';
    darkPanel.position.z = 0.092;
    display.add(darkPanel);

    const sofa = group('Sofa', -2.07, 0, 1.65);
    sofa.rotation.y = -Math.PI / 2;
    legs(sofa, 0.98, 0.43, 0.22, honey);
    part(sofa, teal, 0, 0.333, 0, 2.27, 0.319, 1.105);
    part(sofa, sage, 0, 0.8, -0.42, 2.27 - 2 * SURFACE_GAP.detail, 0.8, 0.302);
    for (const side of [-1, 1]) {
      part(sofa, mint, side * 0.467, 0.548, 0.064, 0.919, 0.168, 0.787);
      part(sofa, sage, side * 1.03, 0.646, 0.072, 0.263, 0.38, 0.991);
      const cushion = part(sofa, side > 0 ? gold : rose, side * 0.73, 0.765, -0.218, 0.42, 0.46, 0.244, 'ball');
      cushion.rotation.set(-0.28, 0, side * 0.26);
    }
    solid(-2.07, 1.65, 1.13, 2.32, FURNITURE_HEIGHT);

    const tableX = -3.49;
    const tableZ = 2.32;
    const table = group('Coffee table', tableX, 0, tableZ);
    legs(table, 0.28, 0.53, 0.43, honey);
    part(table, oak, 0, 0.504, 0, 0.83, 0.13, 1.43);
    part(table, blue, -0.102, 0.585, -0.34, 0.23, 0.043, 0.34).rotation.y = 0.2;
    part(table, linen, -0.102, 0.612, -0.34, 0.207, 0.016, 0.32).rotation.y = 0.2;
    plant(table, 0.143, 0.57, 0.341, 0.66);
    solid(tableX, tableZ, 0.83, 1.43, FURNITURE_HEIGHT);

    const bench = group('Wooden bench', -6.10, 0, 4.73);
    legs(bench, 0.62, 0.206, 0.47);
    part(bench, oak, 0, 0.52, 0, 1.65, 0.113, 0.58);
    for (const side of [-1, 1]) part(bench, honey, side * 0.65, 0.68, 0.225, 0.113, 0.48, 0.11);
    part(bench, oak, 0, 0.894, 0.237, 1.65, 0.182, 0.104);
    solid(-6.10, 4.73, 1.65, 0.58, FURNITURE_HEIGHT);
    plant(tvStand, -0.96, 0.695, 0.038, 0.68);

    let time = 0;
    return {
      id: 'tv', label: 'Turn off TV', hint: 'Find the TV beside the living room rug and look at its screen.', x: x + 0.12, z, anchorY: 1.2, radius: 3, duration: 0.52,
      approach: player => player.x > x + 0.95,
      clearance: { x: x + .29, z: 1.49, width: 1.66, depth: 2.36 },
      render(t) {
        darkPanel.material.opacity = smooth(t);
        darkPanel.visible = t > 0;
        program.visible = t < 1;
        onLight.visible = t < 0.2;
        if (t === 0) time = 0;
      },
      idle(dt) {
        time += dt;
        cloud.position.x = 0.24 + Math.sin(time * 1.12) * 0.21;
        littleCloud.position.x = -0.29 + Math.sin(time * 0.81) * 0.18;
      },
    };
  }

  function playCorner() {
    const dx = -6.1;
    const dz = -4.25;
    rug(builder, 3.83 + dx, 2.18 + dz, 3.88, 2.66, blue, 0xa9c9cb, UPSTAIRS);
    const looseToys = group('Scattered toys in the blue bedroom', dx, UPSTAIRS, dz, scene);
    const shelf = group('Bookshelf', -.40, UPSTAIRS, -4.22);
    shelf.rotation.y = -Math.PI / 2;
    part(shelf, honey, 0, 0.835, -0.209, 1.48, 1.67, 0.1);
    for (const side of [-1, 1]) part(shelf, oak, side * 0.744, 0.84, 0, 0.11, 1.68, 0.48);
    for (const y of [0.105, 0.583, 1.102, 1.68]) part(shelf, oak, 0, y, 0, 1.57, 0.087, 0.496);
    books(shelf, -0.604, 0.155, 0.039, [teal, cream, gold, rose, sage, blue, plum]);
    books(shelf, -0.49, 0.63, 0.039, [rose, teal, blue, gold, cream]);
    books(shelf, -0.635, 1.148, 0.039, [plum, sage, cream, teal]);
    plant(shelf, 0.42, 1.723, 0.049, 0.9);
    solid(-.40, -4.22, .496, 1.59, UPSTAIRS + 1.7, UPSTAIRS);

    const x = 4.86;
    const z = 3.09;
    const chest = group('Toy box', x + dx, UPSTAIRS, z + dz);
    part(chest, walnut, 0, 0.076, 0, 1.32, 0.149, 0.79);
    const sideX = 0.666;
    const sideWidth = 0.106;
    for (const end of [-1, 1]) {
      part(chest, end < 0 ? teal : sage, 0, 0.353, end * 0.38, 2 * sideX - sideWidth, 0.52, 0.095);
      part(chest, mint, end * sideX, 0.353, 0, sideWidth, 0.52, 0.841);
    }
    part(chest, gold, 0, 0.354, -0.442, 0.224, 0.235, 0.061).rotation.z = Math.PI / 4;
    part(chest, cream, 0, 0.354, -0.479, 0.1, 0.1, 0.034, 'ball');
    solid(x + dx, z + dz, 1.438, .857, UPSTAIRS + FURNITURE_HEIGHT, UPSTAIRS);
    const lid = group('Toy box lid', x, 0.63, z + .4, looseToys);
    part(lid, mint, 0, 0.013, -0.407, 1.426, 0.116, 0.89);
    part(lid, oak, 0, 0.013, -0.803, 1.426 + 2 * SURFACE_GAP.detail, 0.116 + 2 * SURFACE_GAP.detail, 0.088);
    part(lid, walnut, 0, 0.005, -0.881, 0.328, 0.061, 0.075);

    const scattered = [
      [2.86, 0.129, 1.7, -0.36, blue], [3.35, 0.135, 2.81, -0.27, rose],
      [4.41, 0.128, 1.63, 0.28, gold], [2.55, 0.126, 2.37, 0.53, sage],
    ];
    const toys = scattered.map(([tx, ty, tz, angle, tint], i) => {
      const toy = group(`Toy block ${i + 1}`, 0, 0, 0, looseToys);
      part(toy, tint, 0, 0, 0, 0.262, 0.249, 0.251);
      part(toy, linen, 0, 0.127, 0, 0.111, 0.013, 0.114).rotation.y = Math.PI / 4;
      part(toy, walnut, 0, 0, 0.128, 0.103, 0.103, 0.009, 'ball');
      return { toy, from: [tx, ty, tz, angle] };
    });
    const teddy = group('Teddy bear', 0, 0, 0, looseToys);
    part(teddy, honey, 0, 0.239, 0, 0.3, 0.39, 0.263, 'ball');
    part(teddy, honey, 0, 0.5, 0.033, 0.343, 0.319, 0.326, 'ball');
    part(teddy, cream, 0, 0.46, 0.161, 0.204, 0.14, 0.115, 'ball');
    part(teddy, walnut, 0, 0.484, 0.213, 0.077, 0.05, 0.057, 'ball');
    for (const side of [-1, 1]) {
      part(teddy, honey, side * 0.128, 0.63, 0.025, 0.133, 0.137, 0.11, 'ball');
      part(teddy, rose, side * 0.128, 0.633, 0.071, 0.073, 0.075, 0.044, 'ball');
      part(teddy, ink, side * 0.065, 0.523, 0.174, 0.037, 0.042, 0.027, 'ball');
      part(teddy, honey, side * 0.151, 0.22, 0.016, 0.105, 0.232, 0.111, 'ball').rotation.z = side * 0.42;
      part(teddy, oak, side * 0.092, 0.075, 0.107, 0.154, 0.141, 0.193, 'ball');
    }
    part(teddy, teal, 0, 0.353, 0.127, 0.175, 0.082, 0.051, 'ball');
    toys.push({ toy: teddy, from: [4.13, 0, 2.51, 2.3] });

    const car = group('Toy car', 0, 0, 0, looseToys);
    part(car, rose, 0, 0.158, 0, 0.449, 0.145, 0.248);
    part(car, brick, -0.034, 0.247, 0, 0.235, 0.115, 0.219);
    part(car, blue, 0.088, 0.247, 0, 0.02, 0.078, 0.178);
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        part(car, ink, side * 0.151, 0.077, end * 0.128, 0.147, 0.065, 0.147, 'round').rotation.x = Math.PI / 2;
      }
    }
    toys.push({ toy: car, from: [3.71, 0, 1.59, -0.81] });

    const destinations = toys.map((_, i) => [x + (i % 3 - 1) * 0.28, i === 4 ? 0.15 : 0.26, z + (i < 3 ? -0.18 : 0.14), 0]);
    return {
      id: 'toys', label: 'Put away toys', x: 3.81 + dx, z: 2.42 + dz, floor: UPSTAIRS, anchorY: UPSTAIRS + .61, radius: 3.5, duration: 1.03,
      hint: 'Look at the scattered toys beside the toy box in the blue bedroom.',
      approach: player => player.x < 0 && player.z < -.8,
      clearance: { x: 3.83 + dx, z: 2.18 + dz, width: 3.85, depth: 2.66, mark: false },
      render(t) {
        toys.forEach(({ toy, from }, i) => {
          const p = clamp((t - i * 0.064) / 0.49);
          toy.visible = p < 1;
          move(toy, from, destinations[i], p, 1.04);
          toy.rotation.z = 0.28 * Math.sin(p * Math.PI) * (i % 2 ? 1 : -1);
          if (toy === teddy) toy.scale.setScalar(1 - 0.45 * smooth(p));
        });
        lid.rotation.x = 1.07 * (1 - smooth(clamp((t - 0.81) / 0.19)));
      },
    };
  }


  // Static Phase 1 details share the architecture batches; no per-frame work.
  function interiorDetails() {
    const root = group('Cozy family interior details', 0, 0, 0);
    const at = (name,x,y,z,yaw=0) => {
      const g=group(name,x,y,z,root); g.rotation.y=yaw; return g;
    };
    const block=(g,c,x,y,z,w,h,d,shape='box')=>part(g,c,x,y,z,w,h,d,shape);
    const shelf=(g,w,d,y)=>block(g,oak,0,y,0,w,.08,d);
    function photo(x,y,z,yaw,w=.58,h=.46,people=2){
      const g=at('Framed family portrait',x,y,z,yaw);
      block(g,walnut,0,0,0,w,h,.055);
      block(g,linen,0,0,.037,w-.08,h-.08,.021);
      for(let i=0;i<people;i++){
        const px=(i-(people-1)/2)*(w-.13)/people, s= i>1?.76:1;
        block(g,[teal,rose,blue,gold][i%4],px,-.075,.059,.12*s,.15*s,.023,'ball');
        block(g,0xd99a71,px,.05*s,.067,.095*s,.105*s,.027,'ball');
        block(g,walnut,px,.087*s,.081,.099*s,.048*s,.027,'ball');
      }
      return g;
    }
    function bottle(g,x,y,z,c,h=.24){
      block(g,c,x,y+h/2,z,.13,h,.13,'round');
      block(g,linen,x,y+h*.45,z,.137,.075,.137,'round');
      block(g,walnut,x,y+h+.022,z,.10,.044,.10,'round');
    }
    function fruit(g,x,y,z,c,s=.14){
      block(g,c,x,y+s*.5,z,s,s,s,'ball');
      block(g,leaf,x+.025,y+s,z,.068,.027,.035,'ball').rotation.z=.45;
    }
    function bowl(g,x,y,z){
      block(g,cream,x,y+.06,z,.38,.12,.38,'taper');
      for(const [dx,dz,c] of [[-.10,-.06,rose],[.09,-.05,gold],[0,.10,leaf]])fruit(g,x+dx,y+.11,z+dz,c,.145);
    }
    function smallLamp(g,x,y,z){
      block(g,walnut,x,y+.035,z,.25,.07,.25,'round');
      block(g,gold,x,y+.23,z,.052,.34,.052,'round');
      block(g,cream,x,y+.45,z,.34,.23,.34,'taper').rotation.z=Math.PI;
    }
    // Living room: tabletop props remain within the original collision footprint.
    const coffee=at('Coffee table reading accessories',-3.49,.575,2.32);
    block(coffee,rose,-.20,.022,-.03,.25,.044,.30).rotation.y=-.18;
    block(coffee,linen,-.20,.048,-.03,.23,.014,.27).rotation.y=-.18;
    block(coffee,ink,.20,.027,-.19,.12,.054,.27);
    for(let i=0;i<4;i++)block(coffee,i===0?rose:0xaeb9bd,.20,.057,-.27+i*.047,.052,.014,.025);
    block(coffee,plum,-.22,.051,.34,.19,.102,.18,'round');
    block(coffee,linen,-.22,.104,.34,.14,.018,.14,'round');
    const lamp=at('Living room floor lamp',-7.98,0,3.55);
    block(lamp,walnut,0,.055,0,.46,.11,.46,'round');
    block(lamp,gold,0,.87,0,.064,1.63,.064,'round');
    block(lamp,cream,0,1.78,0,.55,.35,.55,'taper').rotation.z=Math.PI;
    solid(-7.98,3.55,.55,.55,1.96);
    photo(-7.4,1.88,5.43,Math.PI,.68,.55,4);
    photo(-5.85,1.92,5.43,Math.PI,.52,.42,2);
    const throwBlanket=at('Folded sofa throw',-2.07,0,1.65,-Math.PI/2);
    block(throwBlanket,cream,-1.03,.861,.04,.27,.045,.68);
    block(throwBlanket,cream,-1.16,.64,.05,.04,.39,.66);
    for(let i=0;i<4;i++)block(throwBlanket,rose,-1.185,.58,.05+(i-1.5)*.14,.02,.27,.032);
    // Entry bench doubles as a shoe rack, without adding another floor obstacle.
    const entry=at('Entry shoes and umbrella hooks',-6.10,0,4.73);
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.29;
      block(entry,i<2?plum:teal,x,.11,0,.20,.16,.31,'ball');
      block(entry,cream,x,.046,.025,.20,.055,.33,'ball');
    }
    const hooks=at('Entry wall hooks and umbrella',-5.20,1.28,5.43,Math.PI);
    block(hooks,oak,0,.25,0,.52,.13,.075);
    for(const x of [-.17,.17])block(hooks,gold,x,.23,.075,.055,.10,.10);
    block(hooks,blue,-.17,-.14,.10,.18,.61,.18,'taper').rotation.z=.12;
    block(hooks,walnut,-.17,.22,.10,.055,.18,.055,'round');
    block(hooks,rose,.17,.13,.12,.24,.10,.22,'ball');
    // Kitchen prep station uses an unused section of rear wall, away from sink/stove animations.
    const prep=at('Kitchen breakfast and preparation counter',6.85,0,-4.67);
    block(prep,sage,0,.46,0,1.63,.92,.83);
    for(const x of [-.40,.40]){
      block(prep,mint,x,.45,.43,.73,.68,.042);
      block(prep,walnut,x,.68,.47,.20,.045,.05);
    }
    block(prep,linen,0,.965,0,1.70,.09,.91);
    solid(6.85,-4.67,1.70,.93,1.44);
    block(prep,honey,-.47,1.036,.08,.49,.052,.32);
    for(let i=0;i<3;i++)block(prep,0xe0ad68,-.48+i*.10,1.12,.08,.09,.13,.22,'ball');
    block(prep,0xb6c8c9,.14,1.16,.06,.39,.29,.29,'ball');
    for(const x of [.055,.225])block(prep,ink,x,1.304,.06,.055,.015,.19);
    block(prep,cream,.59,1.18,-.12,.18,.33,.18);
    block(prep,blue,.59,1.37,-.12,.14,.055,.14);
    bowl(prep,.52,1.01,.24);
    const spices=at('Kitchen spice shelf',6.72,1.68,-5.05);
    shelf(spices,1.48,.36,0);
    for(let i=0;i<5;i++)bottle(spices,(i-2)*.25,.04,0,[rose,gold,leaf,honey,cream][i],.19+i%2*.045);
    const rail=at('Hanging kitchen utensils',6.8,1.36,-5.13);
    block(rail,walnut,0,0,0,1.2,.045,.065);
    for(let i=0;i<3;i++){
      const x=(i-1)*.31;
      block(rail,honey,x,-.17,.045,.047,.28,.045);
      block(rail,0xa2babc,x,-.35,.048,.13,.17,.045,'ball');
    }
    // Dining table decorations sit in the central runner, clear of four moving plates.
    const dining=at('Dining table fruit and flowers',3.08,1.002,2.28);
    bowl(dining,0,0,-.32);
    block(dining,teal,0,.135,.31,.20,.27,.20,'taper');
    for(let i=0;i<3;i++){
      const x=(i-1)*.07;
      block(dining,leaf,x,.35,.31,.025,.28,.025,'round');
      block(dining,i===1?gold:rose,x,.50+i%2*.05,.31,.13,.12,.13,'ball');
    }
    // Boy's room: study desk against the west wall, not on the mission rug.
    const study=at('Blue bedroom study desk and toys',-8.02,UPSTAIRS,-3.70,Math.PI/2);
    block(study,oak,0,.76,0,1.48,.10,.66);
    for(const x of [-.64,.64])for(const z of [-.25,.25])block(study,walnut,x,.38,z,.09,.76,.09);
    block(study,blue,.40,.61,0,.46,.23,.55);
    block(study,gold,.40,.61,.29,.16,.04,.05);
    solid(-8.02,-3.70,.70,1.48,UPSTAIRS+1.46,UPSTAIRS);
    smallLamp(study,-.49,.81,-.12);
    block(study,blue,.02,1.02,-.06,.36,.36,.36,'ball');
    for(const [x,y,z,w,h] of [[-.05,1.05,.09,.15,.10],[.09,.96,.10,.12,.13],[.07,1.12,-.17,.13,.10]])
      block(study,leaf,x,y,z,w,h,.065,'ball');
    block(study,walnut,.02,.84,-.06,.26,.065,.26,'round');
    block(study,linen,.44,.832,.12,.33,.044,.25);
    block(study,rose,.45,.866,.12,.035,.028,.19);
    const toysShelf=at('Blue bedroom rocket and robot display',-8.39,UPSTAIRS+1.66,-3.70,Math.PI/2);
    shelf(toysShelf,1.42,.34,0);
    block(toysShelf,cream,-.40,.20,0,.16,.32,.16,'round');
    block(toysShelf,rose,-.40,.43,0,.16,.16,.16,'peak');
    block(toysShelf,blue,-.40,.25,.084,.08,.08,.028,'ball');
    for(const x of [-.50,-.30])block(toysShelf,rose,x,.10,0,.08,.15,.12,'peak');
    block(toysShelf,mint,.09,.15,0,.22,.22,.15);
    block(toysShelf,blue,.09,.34,0,.19,.16,.15);
    for(const x of [.045,.135])block(toysShelf,ink,x,.35,.085,.035,.035,.02,'ball');
    for(const x of [-.055,.235])block(toysShelf,gold,x,.16,0,.06,.15,.07);
    block(toysShelf,rose,.48,.13,0,.32,.075,.10);
    block(toysShelf,cream,.48,.14,0,.08,.045,.30);
    block(toysShelf,blue,.48,.20,-.12,.065,.10,.07);
    // Girl's room: compact vanity and wardrobe stay away from the dolls and doorway.
    const vanity=at('Rose bedroom vanity and music box',5.62,UPSTAIRS,-1.43,-Math.PI/2);
    block(vanity,oak,0,.76,0,1.10,.10,.46);
    for(const x of [-.46,.46])for(const z of [-.17,.17])block(vanity,walnut,x,.38,z,.075,.76,.075);
    block(vanity,rose,0,.64,0,.92,.19,.40);
    block(vanity,gold,0,.64,.22,.14,.04,.045);
    block(vanity,plum,0,1.32,-.16,.63,.76,.075,'ball');
    block(vanity,0xb9d7df,0,1.32,-.11,.52,.65,.04,'ball');
    block(vanity,plum,-.33,.90,.05,.26,.18,.21);
    block(vanity,gold,-.33,1.00,.05,.27,.035,.22);
    bottle(vanity,.34,.81,.04,rose,.18);
    solid(5.62,-1.43,.50,1.10,UPSTAIRS+1.75,UPSTAIRS);
    const wardrobe=at('Rose bedroom clothes cupboard',.43,UPSTAIRS,-1.63,Math.PI/2);
    block(wardrobe,plum,0,.97,0,1.06,1.94,.56);
    for(const x of [-.25,.25]){
      block(wardrobe,rose,x,.96,.29,.48,1.76,.045);
      block(wardrobe,gold,x*.22,1.0,.33,.06,.12,.045);
    }
    block(wardrobe,oak,0,1.97,0,1.12,.08,.60);
    solid(.43,-1.63,.60,1.12,UPSTAIRS+2.01,UPSTAIRS);
    const rabbit=at('Stuffed bunny on dollhouse',.94,UPSTAIRS,-4.74);
    block(rabbit,cream,.34,.86,.08,.17,.20,.15,'ball');
    block(rabbit,cream,.34,1.02,.08,.17,.16,.15,'ball');
    for(const x of [.29,.39]){
      block(rabbit,cream,x,1.15,.08,.065,.19,.055,'ball');
      block(rabbit,rose,x,1.15,.115,.034,.12,.017,'ball');
      block(rabbit,ink,x,1.04,.15,.025,.03,.02,'ball');
    }
    // Upper hall and stairs: shallow wall-mounted frames leave all walkways unchanged.
    for(const [x,y,w] of [[-5.15,1.86,.68],[-3.95,2.12,.55],[-2.85,1.80,.72],[-1.65,2.10,.50]])
      photo(x,UPSTAIRS+y,5.43,Math.PI,w,.45,3);
    for(const x of [5.75,4.35,2.95,1.55]){
      const stairY=(6.3-x)/6*UPSTAIRS;
      photo(x,stairY+1.75,5.43,Math.PI,.48,.40,2);
    }
    // Bathroom: accessories hug the existing sink/wall and no shower enclosure narrows the room.
    const bath=at('Toilet toiletries and towel',7.375,UPSTAIRS,-3);
    block(bath,oak,.97,1.15,.02,.38,.055,.29);
    block(bath,teal,.97,1.25,.02,.13,.15,.13,'round');
    for(const [x,c] of [[.93,rose],[1.01,blue]]){
      block(bath,c,x,1.40,.02,.032,.21,.032);
      block(bath,cream,x,1.51,.02,.042,.065,.04);
    }
    block(bath,cream,.97,1.20,.13,.13,.06,.09,'ball');
    block(bath,0x8a9c9e,-1.09,1.43,-.95,.08,.06,.48);
    block(bath,blue,-1.035,1.19,-.95,.065,.43,.38);
    block(bath,linen,-1.00,1.02,-.95,.022,.055,.38);
    const shower=at('Compact bathroom shower fittings',8.34,UPSTAIRS,-5.02);
    block(shower,0xa2babc,0,1.82,0,.055,.76,.055,'round');
    block(shower,0xa2babc,0,2.22,.12,.055,.055,.28);
    block(shower,0xa2babc,0,2.16,.25,.22,.065,.22,'round');
  }

  interiorDetails();
  return [bedroom(), kitchen(), painting(), livingRoom(), playCorner()];
}
