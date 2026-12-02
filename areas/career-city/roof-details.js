const frame = 0x5b727b;
const steel = 0xaab9b8;
const panel = 0x416f8e;

export function addSolarPanels(part, x, y, z, count = 2) {
  const tilt = -0.22;
  for (let i = 0; i < count; i++) {
    const px = x + (i - (count - 1) / 2) * 1.34;
    for (const [offset, height] of [[-0.34, 0.18], [0.34, 0.33]]) {
      part('box', steel, px, y + height / 2, z + offset, 0.9, height, 0.07);
    }
    part('box', frame, px, y + 0.3, z, 1.25, 0.1, 1.04, { pitch: tilt });
    part('box', panel, px, y + 0.366, z - 0.015, 1.14, 0.03, 0.94, { pitch: tilt });
    part('box', 0x78a4b6, px, y + 0.393, z - 0.02, 0.026, 0.015, 0.91,
      { pitch: tilt, cutoff: 65 });
  }
}

export function addShopVent(part, x, y, z) {
  part('box', steel, x, y, z, 1.14, 0.64, 0.19);
  for (const dy of [-0.18, -0.06, 0.06, 0.18]) {
    part('box', frame, x, y + dy, z - 0.105, 0.95, 0.059, 0.041, { cutoff: 60 });
  }
}
