const ivory = 0xf2e8d2, cream = 0xd7c6a7, ink = 0x4b5e65;
const teal = 0x629b97, sage = 0x89a8a3, chestnut = 0x9f6b54;
const ice = 0xd6dfcf;

export function furnishFireStationUpper(city, deck) {
  const { part } = city;
  const blockers = [];
  const box = (tint, x, y, z, w, h, d) => part('box', tint, x, deck + y, z, w, h, d);
  const solid = (tint, x, z, w, h, d) => {
    box(tint, x, h / 2, z, w, h, d);
    blockers.push({ x, z, w, d });
  };
  // Place the whole cabinet in one local frame, including doors, handles
  // and footprint. The caller chooses the wall and inward-facing yaw.
  function cabinet(x, z, w, h, d, tint = chestnut, yaw = 0) {
    const c = Math.cos(yaw), sn = Math.sin(yaw);
    const detail = (color, u, y, v, width, height, depth) =>
      part('box', color, x + c * u + sn * v, deck + y, z - sn * u + c * v,
        width, height, depth, { yaw });
    const front = d / 2;
    detail(tint, 0, h / 2, 0, w, h, d);
    for (const side of [-1, 1]) {
      detail(cream, side * w / 4, h / 2, front + 0.018, w / 2 - 0.055, h - 0.14, 0.036);
      detail(ink, side * 0.075, h * 0.53, front + 0.055, 0.045, 0.19, 0.047);
    }
    detail(ink, 0, 0.065, front + 0.013, w - 0.09, 0.13, 0.026);
    detail(chestnut, 0, h + 0.035, 0, w + 0.045, 0.07, d + 0.04);
    const extent = d + 0.10, width = w + 0.045;
    blockers.push({ x: x + sn * 0.025, z: z + c * 0.025,
      w: Math.abs(c) * width + Math.abs(sn) * extent,
      d: Math.abs(sn) * width + Math.abs(c) * extent });
  }
  function partition(x, z, w, d, tint = cream) {
    solid(tint, x, z, w, 2.83, d);
  }
  function entrance(left, right, x, z, width = 1.84) {
    const start = x - width / 2, end = x + width / 2;
    partition((left + start) / 2, z, start - left, 0.19);
    partition((end + right) / 2, z, right - end, 0.19);
    box(ice, x, 2.62, z, width, 0.42, 0.19);
    box(chestnut, x, 2.41, z - 0.113, width + 0.22, 0.10, 0.052);
    box(chestnut, x, 2.41, z + 0.113, width + 0.22, 0.10, 0.052);
    for (const side of [-1, 1]) box(chestnut, x + side * (width / 2 + 0.025), 1.20, z, 0.09, 2.40, 0.25);
  }
  entrance(-11.12, -4.42, -7.8, -3.79);
  entrance(-4.42, 3.25, -0.2, -3.79, 2.05);
  entrance(-11.12, -4.42, -7.82, -1.36);
  entrance(-4.42, 3.25, -0.45, -1.36);
  partition(-4.42, -7.34, 0.17, 6.91);
  partition(-4.42, 0.95, 0.17, 4.43);
  partition(3.25, -7.34, 0.17, 6.91);
  partition(3.25, 0.95, 0.17, 4.43);

  // Separate lockers, changing benches, and gear already set out for the shift.
  for (const [first, count, z] of [[-10.35, 8, -10.44], [-10.35, 3, -4.39]]) {
    for (let i = 0; i < count; i++) {
      const x = first + i * 0.71;
      solid(0x567887, x, z, 0.653, 1.98, 0.62);
      box(0x658798, x, 1.05, z + 0.321, 0.59, 1.78, 0.038);
      for (let vent = 0; vent < 4; vent++) box(0x354f5e, x, 1.60 + vent * 0.065, z + 0.348, 0.38, 0.027, 0.018);
      box(ivory, x + 0.203, 1.12, z + 0.337, 0.065, 0.14, 0.047);
    }
  }
  for (const x of [-9.29, -6.22]) {
    solid(ink, x, -6.75, 1.72, 0.36, 0.54);
    box(chestnut, x, 0.44, -6.75, 1.81, 0.11, 0.64);
  }

  // Helmets and neatly folded turnout gear above the lockers.
  for (const x of [-10.35, -8.93, -7.51, -6.09]) {
    part('round', 0xe9aa3a, x, deck + 2.12, -10.44, 0.36, 0.20, 0.36);
    part('round', 0xf6c653, x, deck + 2.025, -10.44, 0.44, 0.045, 0.44);
    box(ink, x + 0.34, 2.07, -10.43, 0.25, 0.14, 0.37);
    box(0xe0ba60, x + 0.34, 2.153, -10.43, 0.24, 0.045, 0.36);
  }
  for (const z of [-9.1, -8.3]) {
    box(ink, -10.99, 1.82, z, 0.09, 0.12, 0.65);
    box(0xc78040, -10.83, 1.40, z, 0.20, 0.65, 0.45);
    box(0xf1cf73, -10.71, 1.25, z, 0.04, 0.09, 0.44);
  }
  // A washroom with individual showers and toilets around a wide circulation aisle.
  part('plane', 0xb7d4cc, -0.61, deck + 0.027, -7.41, 7.4, 6.91, 1);
  for (const x of [-3.26, -1.42, 0.42, 2.26]) {
    box(teal, x, 0.047, -9.73, 1.48, 0.094, 1.69);
    box(ivory, x, 0.105, -9.73, 1.36, 0.041, 1.54);
    box(sage, x, 1.78, -10.39, 0.31, 0.12, 0.22);
    box(ink, x, 1.48, -10.47, 0.052, 0.63, 0.054);
    box(teal, x + 0.51, 1.11, -10.48, 0.14, 0.18, 0.18);
  }
  for (const x of [-2.4, -0.56, 1.28]) {
    solid(sage, x, -9.79, 0.12, 2.02, 1.86);
    box(teal, x, 2.05, -9.79, 0.15, 0.09, 1.92);
  }
  for (const z of [-7.57, -5.93]) {
    solid(ivory, 2.84, z, 0.45, 0.77, 0.53);
    part('round', ivory, 2.49, deck + 0.18, z, 0.23, 0.36, 0.37);
    part('round', ivory, 2.42, deck + 0.39, z, 0.64, 0.23, 0.51);
    part('round', ice, 2.42, deck + 0.514, z, 0.44, 0.021, 0.35);
    blockers.push({ x: 2.42, z, w: 0.65, d: 0.51 });
    solid(sage, 2.37, z + 0.77, 1.64, 1.87, 0.12);
  }
  solid(teal, -3.88, -6.63, 0.84, 0.81, 2.16);
  // Two visibly recessed sinks, framed mirrors and chrome taps.
  box(ivory, -4.22, 0.86, -6.63, 0.20, 0.12, 2.22);
  box(ivory, -3.55, 0.86, -6.63, 0.17, 0.12, 2.22);
  for (const z of [-7.63, -6.64, -5.63]) box(ivory, -3.88, 0.86, z, 0.52, 0.12, 0.24);
  for (const z of [-7.14, -6.13]) {
    box(0xa8b9b6, -3.88, 0.825, z, 0.48, 0.035, 0.72);
    for (const side of [-1, 1]) box(ivory, -3.88, 0.87, z + side * 0.35, 0.49, 0.10, 0.075);
    part('round', ink, -3.88, deck + 0.85, z, 0.07, 0.012, 0.07);
    part('round', 0xb8c9cc, -4.12, deck + 1.02, z, 0.075, 0.28, 0.075);
    box(0xb8c9cc, -4.01, 1.15, z, 0.27, 0.065, 0.065);
    box(0xb8c9cc, -3.90, 1.09, z, 0.065, 0.13, 0.065);
    box(ink, -4.28, 1.52, z, 0.06, 0.85, 0.90);
    box(0xaed0d2, -4.237, 1.52, z, 0.026, 0.76, 0.81);
    box(0xe4f4e9, -4.217, 1.72, z, 0.012, 0.055, 0.70);
  }
  box(0xeadfc9, -4.25, 1.17, -5.42, 0.12, 0.26, 0.19);
  box(0x6ca8a5, -4.20, 0.98, -5.42, 0.08, 0.13, 0.13);
  for (const z of [-8.48, -5.1]) {
    box(ink, -4.25, 1.24, z, 0.10, 0.08, 0.62);
    box(ivory, -4.14, 1.09, z, 0.12, 0.35, 0.49);
  }

  // Quiet room and shared day room face the front windows.
  for (const x of [-3.38, -1.19, 1.0, 2.3]) {
    solid(chestnut, x, 1.92, 0.89, 0.46, 2.01);
    box(ivory, x, 0.56, 1.92, 0.84, 0.19, 1.95);
    box(teal, x, 0.68, 1.65, 0.8, 0.096, 1.27);
    box(0xf6efe0, x, 0.693, 2.64, 0.62, 0.11, 0.38);
  }
  part('plane', 0xc48467, -8.93, deck + 0.024, 1.35, 3.36, 2.3, 1);
  solid(teal, -9.57, 2.54, 2.67, 0.44, 0.83);
  box(sage, -9.57, 0.68, 2.87, 2.67, 0.52, 0.22);
  for (const x of [-10.39, -9.57, -8.75]) box(0xa9c7b7, x, 0.49, 2.48, 0.75, 0.12, 0.61);
  solid(chestnut, -9.46, 1.36, 1.36, 0.45, 0.62);
  box(ivory, -9.25, 0.47, 1.41, 0.37, 0.062, 0.26);
  // TV faces the sofa, with a low media cabinet and a framed screen.
  const mediaX = -9.97, mediaZ = -0.960;
  const mediaBox = (tint, x, y, z, w, h, d) =>
    mediaBox(tint, mediaX + x + 9.55, y, mediaZ + z + 0.80, w, h, d);
  solid(chestnut, mediaX, mediaZ, 2.30, 0.51, 0.55);
  mediaBox(cream, -9.55, 0.545, -0.80, 2.38, 0.07, 0.60);
  for (const x of [-10.27, -8.83]) {
    mediaBox(cream, x, 0.29, -0.505, 0.65, 0.38, 0.035);
    mediaBox(ink, x, 0.31, -0.478, 0.21, 0.035, 0.035);
  }
  mediaBox(ink, -9.55, 0.32, -0.503, 0.60, 0.32, 0.035);
  mediaBox(0x30383b, -9.55, 0.33, -0.477, 0.44, 0.09, 0.025);
  mediaBox(0x252e35, -9.55, 0.62, -0.78, 0.71, 0.08, 0.29);
  mediaBox(0x29343b, -9.55, 0.75, -0.78, 0.12, 0.21, 0.12);
  mediaBox(0x252c32, -9.55, 1.25, -0.79, 1.88, 0.99, 0.105);
  mediaBox(0x496773, -9.55, 1.26, -0.728, 1.73, 0.84, 0.026);
  mediaBox(0x617f88, -9.55, 1.58, -0.710, 1.65, 0.035, 0.012);
  mediaBox(0x8bbba7, -8.73, 0.81, -0.718, 0.035, 0.025, 0.015);
  solid(cream, -5.04, 2.38, 0.59, 0.88, 1.42);
  box(ink, -5.04, 0.93, 2.42, 0.63, 0.12, 1.49);
  box(teal, -5.1, 1.16, 2.72, 0.39, 0.33, 0.38);

  // Storage along the room edges; preserve the central walking route.
  // Partition faces are at x=-4.505/-4.335 and x=3.165.
  cabinet(-4.80, -9.02, 0.82, 1.70, 0.52, teal, -Math.PI / 2);
  cabinet(-4.825, 0.10, 0.83, 1.83, 0.57, chestnut, -Math.PI / 2);
  cabinet(2.83, -0.52, 0.66, 1.67, 0.60, teal, -Math.PI / 2);
  cabinet(-4.00, -0.53, 0.68, 1.67, 0.60, teal, Math.PI / 2);
  // Open wall-mounted shelves, books, towels, and storage bins.
  for (const y of [1.58, 2.02, 2.46]) {
    box(chestnut, -10.88, y, 1.23, 0.38, 0.065, 1.17);
    for (const z of [0.81, 1.65]) box(ink, -10.98, y - 0.11, z, 0.13, 0.18, 0.08);
  }
  for (let i = 0; i < 6; i++) box([teal, ivory, chestnut, ink][i % 4], -10.85, 1.75,
    0.73 + i * 0.16, 0.25, 0.27 + (i % 3) * 0.035, 0.12);
  for (let i = 0; i < 3; i++) box(i % 2 ? sage : ivory, -10.84, 2.10 + i * 0.085, 1.25, 0.29, 0.08, 0.43);
  // Bathroom wall storage and a shallow splashback.
  // Wall-mounted bathroom cabinet, back flush to the partition face.
  box(teal, -4.19, 2.40, -8.57, 0.27, 0.59, 0.82);
  for (const z of [-8.77, -8.37]) {
    box(ivory, -4.034, 2.40, z, 0.04, 0.52, 0.36);
    box(ink, -3.997, 2.40, z + 0.10, 0.035, 0.12, 0.035);
  }
  for (const z of [-8.83, -8.31]) box(ink, -4.23, 2.07, z, 0.20, 0.08, 0.08);
  for (const z of [-7.14, -6.13]) box(0xd6e4d9, -4.29, 1.09, z, 0.035, 0.32, 0.88);
  // Personal items on bunks and day-room coffee table.
  for (const x of [-3.38, -1.19, 1.0, 2.3]) {
    box(0x93a8a4, x, 0.78, 1.04, 0.73, 0.12, 0.34);
    box(ink, x, 0.30, 0.79, 0.66, 0.31, 0.30);
  }
  for (const [x, z] of [[-9.72, 1.37], [-9.03, 1.52]]) {
    part('round', ivory, x, deck + 0.57, z, 0.13, 0.15, 0.13);
    part('tire', chestnut, x + 0.08, deck + 0.58, z, 0.09, 0.09, 0.09, { yaw: Math.PI / 2 });
  }
  box(0x6c7f8e, -5.04, 1.02, 1.99, 0.41, 0.055, 0.31);
  for (const [x, z] of [[-8.3, -7.23], [-0.52, -7.42], [-8.12, 1.53], [-0.44, 1.32], [6.18, -2.6]]) {
    box(ink, x, 3.02, z, 1.83, 0.09, 0.28);
    box(0xffedc7, x, 2.953, z, 1.63, 0.05, 0.21);
  }
  return blockers;
}
