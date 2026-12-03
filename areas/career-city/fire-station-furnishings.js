const ivory = 0xf2e8d2, cream = 0xd7c6a7, ink = 0x4b5e65;
const teal = 0x629b97, sage = 0x89a8a3, chestnut = 0x9f6b54;
const ice = 0xd6dfcf;

export function furnishFireStationUpper(city, deck) {
  const { part, sign } = city;
  const blockers = [];
  const box = (tint, x, y, z, w, h, d) => part('box', tint, x, deck + y, z, w, h, d);
  const solid = (tint, x, z, w, h, d) => {
    box(tint, x, h / 2, z, w, h, d);
    blockers.push({ x, z, w, d });
  };
  function partition(x, z, w, d, tint = cream) {
    solid(tint, x, z, w, 2.83, d);
  }
  function entrance(left, right, x, z, label, width = 1.84) {
    const start = x - width / 2, end = x + width / 2;
    partition((left + start) / 2, z, start - left, 0.19);
    partition((end + right) / 2, z, right - end, 0.19);
    box(ice, x, 2.62, z, width, 0.42, 0.19);
    box(chestnut, x, 2.41, z - 0.113, width + 0.22, 0.10, 0.052);
    box(chestnut, x, 2.41, z + 0.113, width + 0.22, 0.10, 0.052);
    const facesSouth = z < -2;
    sign(label, 0x794b3f, x, deck + 2.62, z + (facesSouth ? 0.11 : -0.11), width - 0.16, 0.27, 384, 64,
      facesSouth ? 0 : Math.PI);
  }
  entrance(-11.12, -4.42, -7.8, -3.79, 'LOCKER ROOM');
  entrance(-4.42, 3.25, -0.2, -3.79, 'SHOWERS & WC', 2.05);
  entrance(-11.12, -4.42, -7.82, -1.36, 'DAY ROOM');
  entrance(-4.42, 3.25, -0.45, -1.36, 'BUNK ROOM');
  partition(-4.42, -7.34, 0.17, 6.91);
  partition(-4.42, 0.95, 0.17, 4.43);
  partition(3.25, -7.34, 0.17, 6.91);
  partition(3.25, 0.95, 0.17, 4.43);

  // Separate lockers, changing benches, and gear already set out for the shift.
  for (const [first, count, z] of [[-10.35, 8, -10.44], [-10.35, 3, -4.39]]) {
    for (let i = 0; i < count; i++) {
      const x = first + i * 0.71;
      solid(0x567887, x, z, 0.653, 1.98, 0.62);
      box(0x9fb7b9, x, 1.66, z + 0.324, 0.39, 0.056, 0.034);
      box(ivory, x + 0.203, 1.12, z + 0.337, 0.065, 0.14, 0.047);
    }
  }
  for (const x of [-9.29, -6.22]) {
    solid(ink, x, -6.75, 1.72, 0.36, 0.54);
    box(chestnut, x, 0.44, -6.75, 1.81, 0.11, 0.64);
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
  box(ivory, -3.9, 0.86, -6.63, 0.87, 0.12, 2.22);
  for (const z of [-7.25, -6.03]) {
    box(0xa0b9af, -3.75, 0.935, z, 0.44, 0.046, 0.61);
    box(ink, -4.05, 1.015, z, 0.13, 0.22, 0.075);
    box(0xaed0d2, -4.283, 1.49, z, 0.053, 0.77, 0.98);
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
  solid(ink, -10.49, 0.21, 0.75, 0.55, 0.92);
  box(0x78a2ab, -10.45, 0.99, 0.31, 0.15, 0.62, 0.83);
  solid(cream, -5.04, 2.38, 0.59, 0.88, 1.42);
  box(ink, -5.04, 0.93, 2.42, 0.63, 0.12, 1.49);
  box(teal, -5.1, 1.16, 2.72, 0.39, 0.33, 0.38);

  for (const [x, z] of [[-8.3, -7.23], [-0.52, -7.42], [-8.12, 1.53], [-0.44, 1.32], [6.18, -2.6]]) {
    box(ink, x, 3.02, z, 1.83, 0.09, 0.28);
    box(0xffedc7, x, 2.953, z, 1.63, 0.05, 0.21);
  }
  return blockers;
}
