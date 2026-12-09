const motifs = [
  (x, y) => Math.abs(x - .5) + Math.abs(y - .5) < .24,
  (x, y) => (Math.floor(x * 4) + Math.floor(y * 4)) % 2 === 0,
  (x, y) => (y + Math.abs(x - .5) * 1.45) % .5 < .15,
  (x, y) => Math.hypot(x - .5, y - .5) < .16,
  (x, y) => Math.abs(y - .5 - Math.sin(x * Math.PI * 2) * .18) < .075,
];

const palettes = {
  curtain: [[0x54264f, 0x895475], [0x302145, 0x986776], [0x572c46, 0xbf826b],
    [0x344266, 0x9ca5c8], [0x592c6a, 0xb887bc]],
  backdrop: [[0x3c2c57, 0x654e82], [0x272b4e, 0x59688b], [0x423050, 0x906485],
    [0x253f56, 0x6c99ae], [0x4e314b, 0xb2757b]],
  floor: [[0x625079, 0x7d6b92], [0x473d63, 0x625881], [0x414b69, 0x62769a],
    [0x694960, 0x906784], [0x50476c, 0x7d75a6]],
};

function patternTexture(THREE, pattern, [base, accent], repeat) {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const color = pattern((x + .5) / size, (y + .5) / size) ? accent : base;
      const index = (y * size + x) * 4;
      pixels[index] = color >> 16;
      pixels[index + 1] = (color >> 8) & 255;
      pixels[index + 2] = color & 255;
      pixels[index + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(pixels, size, size);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(...repeat);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

export function createConcertScenery({ THREE, scene }, sceneId, panel, onChange) {
  const backstage = new THREE.Mesh(new THREE.PlaneGeometry(10.7, 4.2),
    new THREE.MeshStandardMaterial({ roughness: .92 }));
  backstage.name = 'Stage backdrop';
  backstage.position.set(0, 1.95, -2.82);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.6),
    new THREE.MeshStandardMaterial({ roughness: .85 }));
  floor.name = 'Stage floor';
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, .001, -.55);

  const curtain = new THREE.Group();
  curtain.name = 'Stage curtains';
  const fabric = new THREE.MeshStandardMaterial({ roughness: .92, side: THREE.DoubleSide });
  const folds = new THREE.PlaneGeometry(1.52, 3.42, 36, 1);
  const vertices = folds.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    vertices.setZ(i, .11 * Math.cos(vertices.getX(i) * 27));
  }
  folds.computeVertexNormals();
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(folds, fabric);
    wing.position.set(side * 4.28, 1.72, -2.45);
    wing.rotation.y = side * -.11;
    curtain.add(wing);
  }
  scene.add(backstage, floor, curtain);

  // The visible overhead rail marks room for a future lighting rig.
  for (const y of [2.99, 3.19]) {
    panel(0x393247, [9.08, .065, .10], [0, y, -1.12]);
  }
  for (let i = -6; i <= 6; i++) {
    panel(0x61556e, [.034, .31, .063], [i * .72, 3.09, -1.10]).rotation.z = i % 2 ? -.68 : .68;
  }
  for (const side of [-1, 1]) {
    panel(0x514760, [.13, 3.27, .13], [side * 4.53, 1.63, -1.12]);
  }

  const surfaces = {
    curtain: { object: curtain, material: fabric, repeat: [3, 5] },
    backdrop: { object: backstage, material: backstage.material, repeat: [10, 5] },
    floor: { object: floor, material: floor.material, repeat: [11, 6] },
  };
  const choices = { curtain: 0, backdrop: 0, floor: 0 };

  function apply(id, next) {
    const { material, repeat } = surfaces[id];
    if (material.map && choices[id] === next) return;
    const previous = material.map;
    let colors = palettes[id][next];
    if (id !== 'floor') {
      const [base, accent] = colors;
      const softened = new THREE.Color(base).lerp(new THREE.Color(accent), id === 'curtain' ? .33 : .23);
      colors = [base, softened.getHex()];
    }
    material.map = patternTexture(THREE, motifs[next], colors, repeat);
    material.needsUpdate = true;
    choices[id] = next;
    previous?.dispose();
  }

  const tapTargets = Object.entries(surfaces).map(([id, { object }]) => {
    apply(id, 0);
    return {
      id: `concert-motif-${id}`, sceneId, object, silent: true,
      onTap() {
        apply(id, (choices[id] + 1) % motifs.length);
        onChange?.(id);
        return true;
      },
    };
  });

  return {
    tapTargets,
    tapGuide: true,
    captureState: () => ({ ...choices }),
    restoreState(state) {
      for (const id of Object.keys(surfaces)) {
        const next = state?.[id];
        if (Number.isInteger(next) && next >= 0 && next < motifs.length) apply(id, next);
      }
    },
  };
}
