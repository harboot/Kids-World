const navy = 0x2c414c;
const terracotta = 0xc57854;

export function addBench({ part, collide }, x, z) {
  part('box', 0xb78156, x, 0.57, z, 2.55, 0.15, 0.73);
  part('box', 0xab714d, x, 0.88, z - 0.31, 2.55, 0.51, 0.13);
  for (const side of [-1, 1]) {
    part('box', navy, x + side * 0.97, 0.28, z, 0.16, 0.55, 0.59);
  }
  collide(x, z, 2.55, 0.75, 1.14);
}

export function addPlanter({ part, collide }, x, z, { base = 0, color = terracotta } = {}) {
  part('box', color, x, base + 0.25, z, 1.3, 0.5, 1.3);
  part('box', 0x865d48, x, base + 0.5, z, 1.1, 0.08, 1.1);
  part('crown', 0x629752, x, base + 0.83, z, 1.01, 0.85, 1.03, { yaw: x });
  part('crown', 0xf1a56c, x + 0.26, base + 1.12, z - 0.17, 0.29, 0.26, 0.31, { cutoff: 55 });
  collide(x, z, 1.3, 1.3, base + 0.54);
}

export function addCrate(part, x, y, z, width, depth, color = 0xb67d53) {
  part('box', color, x, y + 0.13, z, width, 0.26, depth);
  part('box', 0x8d6149, x, y + 0.262, z, width * 0.8, 0.03, depth * 0.8);
  for (const side of [-1, 1]) {
    part('box', 0xd29b6a, x + side * width * 0.44, y + 0.28, z, width * 0.12, 0.075, depth);
  }
}

export function addSignboard({ part, collide, sign }, label, x, z, { base = 0, width = 1.4, color = navy } = {}) {
  for (const side of [-1, 1]) {
    const post = x + side * width * 0.39;
    part('box', color, post, base + 0.62, z, 0.11, 1.24, 0.15);
  }
  part('box', color, x, base + 1.04, z, width, 0.61, 0.12);
  sign(label, color, x, base + 1.04, z + 0.089, width - 0.13, 0.42, 384, 96);
  collide(x, z, width, 0.15, base + 1.35);
}

export function addCart({ part, collide }, x, z, { base = 0, parcels = false } = {}) {
  const color = parcels ? 0x53799d : 0x69935a;
  part('box', color, x, base + 0.38, z, 0.8, 0.16, 1.16);
  for (const side of [-1, 1]) {
    part('pole', navy, x + side * 0.4, base + 0.22, z + 0.22, 0.44, 0.13, 0.44,
      { yaw: Math.PI / 2, pitch: Math.PI / 2 });
    part('box', color, x + side * 0.33, base + 0.77, z - 0.52, 0.073, 0.72, 0.08);
  }
  part('box', color, x, base + 1.13, z - 0.52, 0.72, 0.08, 0.08);
  if (parcels) {
    for (const [y, dz, width] of [[0.44, 0.12, 0.68], [0.75, 0.06, 0.48]]) {
      part('box', 0xc8976c, x, base + y + 0.15, z + dz, width, 0.3, 0.66);
      part('box', 0xf0d4a3, x, base + y + 0.302, z + dz, 0.11, 0.018, 0.65);
    }
  } else {
    addCrate(part, x, base + 0.46, z, 0.64, 0.78);
    part('crown', 0x7f9d58, x, base + 0.89, z, 0.55, 0.37, 0.61);
  }
  collide(x, z, 0.94, 1.16, base + 1.17);
}
