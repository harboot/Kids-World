import { createFurniturePlacement } from '../../core/room/furniture-placement.js';

export function createBathroomFurniture(THREE, { playCue, onFixture, ...options }) {
  const porcelain = 0xf2ede4;
  const trim = 0x90aaa7;
  const metal = 0xb7cecb;
  const box = new THREE.BoxGeometry();
  const cylinder = new THREE.CylinderGeometry(.5, .5, 1, 12);
  const finishes = new Map();

  function part(root, name, color, xyz, size, geometry = box) {
    if (!finishes.has(color)) finishes.set(color, new THREE.MeshStandardMaterial({ color, flatShading: true }));
    const mesh = new THREE.Mesh(geometry, finishes.get(color));
    mesh.name = name;
    mesh.position.set(...xyz);
    mesh.scale.set(...size);
    root.add(mesh);
    return mesh;
  }

  function bowl(profile) {
    return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 18);
  }

  function waterSound(object, duration, level) {
    const { x, y, z } = object.position;
    playCue?.([[67, { wave: 'noise', endPitch: 49, duration, level, attack: .035 }]],
      { x, z, eyeY: y + .6, range: 30, near: 5, floorTolerance: 14 });
  }

  let flushTime = 0;
  let flushWater, flushRing;
  function flush(object) {
    flushTime = 1.1;
    flushRing.scale.set(.27, .013, .35);
    flushRing.visible = true;
    flushWater.material.color.setHex(0x79c8d3);
    waterSound(object, .65, .12);
  }
  const interactive = new Set(['bathroom-toilet', 'bathroom-sink', 'bathroom-shower']);
  const { item, complete } = createFurniturePlacement(THREE, {
    ...options, floorId: 'bathroom-floor',
    onUse(station) {
      if (interactive.has(station.id)) onFixture?.(station);
    },
  });
  let setFaucet;
  const stillWater = 0xb7dfe1;

  item('bathroom-toilet', 'Toilet', [4.95, -2.2], [.49, .68], root => {
    part(root, 'Toilet pedestal', porcelain, [0, .145, .17], [.58, .29, .67], cylinder);
    part(root, 'Toilet bowl', porcelain, [0, .25, .17], [1, 1, 1.22],
      bowl([[.23, 0], [.36, .13], [.41, .25], [.345, .25], [.30, .18], [.17, .035], [0, .035]]));
    part(root, 'Cistern', porcelain, [0, .606, -.36], [.72, .68, .39]);
    part(root, 'Cistern lid', 0xe3e1db, [0, .966, -.36], [.76, .068, .42]);
    part(root, 'Flush button', metal, [0, 1.009, -.36], [.16, .035, .11], cylinder);
    flushWater = part(root, 'Bowl water', stillWater, [0, .37, .17], [.51, .021, .61], cylinder);
    flushRing = part(root, 'Flush ripple', 0xe1f6f2, [0, .385, .17], [.27, .013, .35], cylinder);
    flushRing.visible = false;
  });
  item('bathroom-sink', 'Sink', [2.35, -2.55], [.62, .49], root => {
    part(root, 'Sink pedestal', 0xd2e1db, [0, .38, 0], [.3, .76, .32], cylinder);
    part(root, 'Sink basin', porcelain, [0, .69, .045], [1.2, 1, .9],
      bowl([[.29, 0], [.46, .16], [.49, .25], [.415, .25], [.35, .17], [.22, .095], [0, .095]]));
    part(root, 'Sink drain', trim, [0, .791, .045], [.111, .018, .11], cylinder);
    part(root, 'Faucet deck', porcelain, [0, .833, -.3], [.65, .22, .27]);
    part(root, 'Faucet stem', metal, [0, 1.075, -.299], [.085, .28, .085], cylinder);
    part(root, 'Faucet spout', metal, [0, 1.194, -.187], [.085, .068, .28]);
    part(root, 'Faucet lever', 0x7f9d99, [.11, 1.08, -.30], [.21, .045, .055]);
    const stream = part(root, 'Faucet water stream', 0x8ccfdf, [0, .973, -.075], [.047, .375, .047], cylinder);
    const splash = part(root, 'Basin water splash', 0xb9e9ea, [0, .802, -.075], [.2, .03, .16], cylinder);
    stream.visible = splash.visible = false;
    setFaucet = running => {
      if (running && !stream.visible) waterSound(root.parent, .85, .085);
      stream.visible = splash.visible = running;
    };
  });
  item('bathroom-rack', 'Small Bathroom Rack', [4.92, .13], [.49, .32], root => {
    for (const x of [-.406, .406]) {
      part(root, 'Rack side', trim, [x, .445, 0], [.065, .89, .56]);
    }
    for (const y of [.14, .45, .82]) {
      part(root, 'Rack shelf', 0xe1cfb8, [0, y, 0], [.79, .064, .54]);
    }
    part(root, 'Folded towel', 0xb6d1c5, [-.18, .889, -.028], [.28, .077, .34]);
    part(root, 'Folded towel', 0xe3b8a8, [-.18, .955, -.037], [.25, .064, .29]);
  });
  item('bathroom-mat', 'Bath Mat', [3.55, 1.82], [.66, .45], root => {
    part(root, 'Mat backing', 0x799d96, [0, .026, 0], [1.29, .047, .86]);
    part(root, 'Mat fabric', 0xb4d4c6, [0, .047, 0], [1.22, .031, .79]);
    for (const z of [-.29, -.23, .23, .29]) {
      part(root, 'Woven stripe', 0x8db6a8, [0, .064, z], [1.19, .008, .022]);
    }
  }, { solid: false, shadow: false });

  item('bathroom-shower', 'Shower and Faucet', [2.0, -1.4], [.38, .43], root => {
    part(root, 'Shower base', 0xb9ccc8, [0, .05, -.16], [.40, .10, .33]);
    part(root, 'Shower riser', metal, [0, 1.09, -.16], [.075, 2.10, .075], cylinder);
    part(root, 'Shower arm', metal, [0, 2.12, .02], [.077, .077, .39]);
    part(root, 'Shower head', trim, [0, 2.075, .22], [.31, .10, .31], cylinder);
    part(root, 'Shower spray face', porcelain, [0, 2.015, .22], [.262, .026, .262], cylinder);
    part(root, 'Mixer bar', metal, [0, .93, .02], [.40, .10, .13]);
    for (const x of [-.145, .145]) {
      part(root, 'Faucet knob', trim, [x, .984, .035], [.095, .057, .095], cylinder);
    }
    part(root, 'Faucet spout', metal, [0, .91, .115], [.087, .069, .16]);
  });

  const furniture = complete();
  function clearFlush() {
    flushTime = 0;
    flushRing.visible = false;
    flushWater.material.color.setHex(stillWater);
  }
  return {
    ...furniture, flush, setFaucet,
    update(dt) {
      furniture.update(dt);
      if (flushTime <= 0) return;
      flushTime -= dt;
      if (flushTime <= 0) clearFlush();
      else if (!options.reducedMotion?.()) {
        const progress = 1 - flushTime / 1.1;
        flushRing.scale.set(.27 + .19 * progress, .013, .35 + .18 * progress);
      }
    },
    restoreState(state) {
      furniture.restoreState(state);
      clearFlush();
      setFaucet(false);
    },
  };
}
