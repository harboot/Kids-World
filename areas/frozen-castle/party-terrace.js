import { metadata, SUMMIT_SIZE } from './metadata.js';

export const PARTY_TERRACE_RADIUS = (metadata.depth - SUMMIT_SIZE) / 2;
export const PARTY_TERRACE_START = SUMMIT_SIZE / 2 - 0.4;

const stageZ = 26.7;
const stageHeight = 0.18;

export function buildPartyTerrace(THREE, builder) {
  const { architecture, group, ice, materials } = builder;
  const deck = group('Semicircular party terrace', 0, 0, PARTY_TERRACE_START);
  const surface = new THREE.Mesh(new THREE.CylinderGeometry(
    PARTY_TERRACE_RADIUS + 0.23, PARTY_TERRACE_RADIUS + 0.22, 0.48, 42, 1, false, -Math.PI / 2, Math.PI,
  ), materials.pearl);
  surface.position.y = -0.23;
  deck.add(surface);

  const cliff = new THREE.Mesh(new THREE.CylinderGeometry(
    PARTY_TERRACE_RADIUS + 0.18, 6.2, 9.4, 20, 1, false, -Math.PI / 2, Math.PI,
  ), ice(0x477ca3));
  cliff.position.y = -5.16;
  deck.add(cliff);
  const trim = new THREE.Mesh(new THREE.RingGeometry(
    PARTY_TERRACE_RADIUS - 0.48, PARTY_TERRACE_RADIUS - 0.31, 42, 1, Math.PI, Math.PI,
  ), materials.glass);
  trim.rotation.x = -Math.PI / 2;
  trim.position.y = 0.019;
  deck.add(trim);
  buildCurvedRail(builder);

  const venue = group('Terrace wedding party', 0, 0.012, 0, architecture);
  const decor = {
    wood: ice(0x916c5b),
    rose: ice(0xc8769a),
    pale: ice(0xffd4dc),
    ribbon: ice(0x867bb0),
    leaves: ice(0x467e78),
    ivory: ice(0xffefdb),
    crust: ice(0xc78a50),
    berry: ice(0x973852),
    juice: ice(0xd98d53),
    candle: new THREE.MeshBasicMaterial({ color: 0xffdfad }),
  };

  for (const [x, z, tint] of [[-3.55, 21.75, 'rose'], [3.55, 21.75, 'pale'], [-6.05, 23.7, 'pale'], [6.05, 23.7, 'rose']]) {
    buildTable(builder, venue, decor, x, z, tint);
  }
  for (const [x, z, yaw] of [[-3.55, 19.92, 0.06], [3.55, 19.92, -0.06],
    [-6.2, 25.35, -0.4], [6.2, 25.35, 0.4], [-3.92, 24.8, -0.14], [3.92, 24.8, 0.14]]) {
    buildBench(builder, venue, decor, x, z, yaw);
  }
  for (const x of [-1.85, 1.85]) {
    blossomPot(builder, venue, decor, x, 0.02, 19.86);
  }
  buildStage(builder, venue, decor);
}

function buildCurvedRail({ architecture, group, part, beam, materials }) {
  const rail = group('Party terrace curved railing', 0, 0, PARTY_TERRACE_START, architecture);
  const panels = 26;
  const point = (i, y) => {
    const angle = -Math.PI / 2 + Math.PI * i / panels;
    return [PARTY_TERRACE_RADIUS * Math.sin(angle), y, PARTY_TERRACE_RADIUS * Math.cos(angle)];
  };
  for (let i = 0; i <= panels; i++) {
    const [x, , z] = point(i, 0);
    const pillar = i % 4 === 0 || i === panels;
    const width = pillar ? 0.21 : 0.12;
    part(rail, 'box', materials.blue, x, 0.62, z, width, 1.24, width);
    part(rail, 'gem', pillar ? materials.silver : materials.frost, x, 1.25, z, width, 0.21, width);
    if (i === panels) continue;
    beam(rail, materials.frost, point(i, 1.19), point(i + 1, 1.19), 0.14, 0.22);
    beam(rail, materials.blue, point(i, 0.27), point(i + 1, 0.27), 0.08, 0.14);
    beam(rail, materials.pearl, point(i, 0.34), point(i + 0.5, 0.82), 0.047);
    beam(rail, materials.pearl, point(i + 0.5, 0.82), point(i + 1, 0.34), 0.047);
  }
}

function buildTable(builder, venue, decor, x, z, tint) {
  const { group, part, solid, materials } = builder;
  const table = group('Banquet table', x, 0, z, venue);
  part(table, 'drum', decor.wood, 0, 0.42, 0, 0.21, 0.84, 0.21);
  part(table, 'drum', materials.deep, 0, 0.09, 0, 0.53, 0.18, 0.53);
  part(table, 'drum', decor.ivory, 0, 0.79, 0, 0.96, 0.24, 0.96);
  part(table, 'drum', decor[tint], 0, 0.895, 0, 0.985, 0.063, 0.985);
  part(table, 'drum', materials.pearl, 0, 0.936, 0, 0.983, 0.045, 0.983);
  solid(x, z, 1.83, 1.83, 0.96);

  const cake = group('Cake and berries', -0.22, 0.959, -0.09, table);
  part(cake, 'drum', decor.ivory, 0, 0.019, 0, 0.39, 0.035, 0.39);
  part(cake, 'drum', decor.crust, 0, 0.085, 0, 0.29, 0.10, 0.29);
  part(cake, 'drum', decor.pale, 0, 0.153, 0, 0.30, 0.038, 0.30);
  part(cake, 'drum', decor.ivory, 0, 0.22, 0, 0.226, 0.10, 0.226);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    part(cake, 'ball', decor.berry, Math.cos(a) * 0.145, 0.277, Math.sin(a) * 0.145, 0.046, 0.038, 0.046);
  }

  for (const [cx, cz] of [[-0.68, 0.22], [0.53, 0.22], [0.10, -0.66]]) {
    part(table, 'drum', materials.glass, cx, 1.067, cz, 0.091, 0.213, 0.091);
    part(table, 'drum', decor.juice, cx, 1.176, cz, 0.07, 0.012, 0.07);
    part(table, 'gem', decor.pale, cx + 0.064, 1.189, cz, 0.029, 0.037, 0.028);
  }
  part(table, 'drum', decor.ivory, 0.28, 0.98, 0.49, 0.258, 0.039, 0.16);
  for (const offset of [-0.12, 0, 0.12]) {
    part(table, 'ball', decor.crust, 0.28 + offset, 1.028, 0.48, 0.078, 0.051, 0.083);
  }

  const centerpiece = group('Banquet flowers', 0.49, 0.959, -0.30, table);
  part(centerpiece, 'drum', materials.glass, 0, 0.092, 0, 0.105, 0.184, 0.105);
  for (const [dx, dy, dz] of [[0, 0.35, 0], [-0.13, 0.28, 0.045], [0.12, 0.25, -0.06]]) {
    builder.beam(centerpiece, decor.leaves, [0, 0.12, 0], [dx, dy, dz], 0.02);
    flower(builder, centerpiece, decor, dx, dy, dz, 0.095, decor[tint]);
  }
}

function buildBench({ group, part, solid, materials }, venue, decor, x, z, yaw) {
  const bench = group('Wedding bench', x, 0, z, venue);
  bench.rotation.y = yaw;
  for (const edge of [-1, 1]) {
    part(bench, 'box', decor.wood, edge * 0.72, 0.23, 0, 0.16, 0.46, 0.47);
    part(bench, 'box', decor.wood, edge * 0.75, 0.58, -0.25, 0.10, 0.76, 0.12);
  }
  part(bench, 'box', materials.pearl, 0, 0.48, 0, 1.8, 0.15, 0.57);
  part(bench, 'box', decor.pale, 0, 0.579, 0, 1.68, 0.061, 0.51);
  part(bench, 'box', decor.wood, 0, 0.79, -0.25, 1.77, 0.19, 0.11);
  solid(x, z, 1.82, 0.93, 0.95);
}

function buildStage(builder, venue, decor) {
  const { group, part, beam, solid, materials } = builder;
  const stage = group('Mountain-facing ceremony stage', 0, 0, stageZ, venue);
  part(stage, 'box', materials.deep, 0, 0.062, 0, 5.28, 0.124, 2.36);
  part(stage, 'box', materials.frost, 0, 0.151, 0, 5.34, 0.053, 2.42);
  part(stage, 'box', decor.ribbon, 0, 0.177, -0.06, 1.52, 0.011, 2.21);
  solid(0, stageZ, 5.34, 2.42, stageHeight);

  const z = 0.91;
  for (const side of [-1, 1]) {
    const x = side * 2.22;
    beam(stage, decor.wood, [x, 0.18, z], [x, 2.06, z], 0.105);
    beam(stage, decor.wood, [x, 2.06, z], [side * 1.57, 2.65, z], 0.105);
    beam(stage, decor.wood, [side * 1.57, 2.65, z], [0, 2.94, z], 0.095);
    solid(x, stageZ + z, 0.32, 0.33, 2.11);
    for (let i = 0; i < 4; i++) {
      const offset = i * 0.18;
      flower(builder, stage, decor, x - side * offset * 0.43, 1.83 + offset, z - 0.12, 0.145,
        i % 2 ? decor.pale : decor.rose);
      part(stage, 'gem', decor.leaves, x - side * (offset * 0.43 + 0.11), 1.75 + offset, z - 0.11, 0.12, 0.20, 0.07);
    }
    blossomPot(builder, venue, decor, side * 2.72, 0.02, stageZ + 0.60);
  }
  for (let i = -5; i <= 5; i++) {
    const x = i * 0.34;
    const y = 2.80 - Math.abs(i) * 0.075;
    part(stage, 'ball', decor.candle, x, y, z - 0.08, 0.061, 0.066, 0.061);
  }
}

function blossomPot(builder, venue, decor, x, y, z) {
  const { group, part, beam, solid, materials } = builder;
  const pot = group('Terrace flower arrangement', x, y, z, venue);
  part(pot, 'drum', materials.glass, 0, 0.19, 0, 0.27, 0.38, 0.27);
  solid(x, z, 0.50, 0.50, 0.41);
  for (const [dx, dy, dz, tint] of [[0, 0.80, 0, 'ivory'], [-0.19, 0.68, -0.07, 'rose'],
    [0.18, 0.65, 0.07, 'pale'], [0.05, 0.58, -0.19, 'rose']]) {
    beam(pot, decor.leaves, [0, 0.31, 0], [dx, dy, dz], 0.026);
    flower(builder, pot, decor, dx, dy, dz, 0.136, decor[tint]);
  }
}

function flower({ part }, parent, decor, x, y, z, size, petals) {
  for (let i = 0; i < 5; i++) {
    const a = i * 2 * Math.PI / 5;
    part(parent, 'ball', petals, x + Math.cos(a) * size * 0.6, y, z + Math.sin(a) * size * 0.6,
      size * 0.57, size * 0.36, size * 0.57);
  }
  part(parent, 'ball', decor.candle, x, y + size * 0.20, z, size * 0.31, size * 0.26, size * 0.31);
}
