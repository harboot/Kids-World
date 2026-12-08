export function addBedroomPlayFurniture(THREE, { item, box, disc, reducedMotion = () => false }) {
  const wood = 0xb88b70;
  const cream = 0xffe7c5;
  const lavender = 0xad9ac8;
  let moveTrain;
  let spinMusicBox;

  item('wardrobe', 'Wardrobe', [-3.48, 0.91], [0.66, 0.36], root => {
    box(root, wood, [1.28, 0.12, 0.67], [0, 0.11, 0]);
    box(root, wood, [1.28, 0.1, 0.67], [0, 1.78, 0]);
    box(root, wood, [1.23, 1.61, 0.07], [0, 0.93, -0.28]);
    for (const side of [-1, 1]) {
      box(root, wood, [0.09, 1.62, 0.61], [side * 0.59, 0.94, 0]);
      const door = new THREE.Group();
      door.name = side < 0 ? 'Wardrobe left door' : 'Wardrobe right door';
      door.position.set(side * 0.595, 0, 0.328);
      root.add(door);
      box(door, lavender, [0.585, 1.57, 0.063], [-side * 0.292, 0.96, 0]);
      box(door, cream, [0.062, 0.1, 0.054], [-side * 0.49, 0.9, 0.043]);
    }
    box(root, wood, [1.1, 0.055, 0.49], [0, 0.43, -0.02]);
    box(root, 0x796b79, [1.06, 0.037, 0.04], [0, 1.48, -0.01]);
    for (const [x, color] of [[-0.31, 0xe4ae57], [0, 0x81b7dd], [0.31, 0xd58cb0]]) {
      box(root, cream, [0.024, 0.13, 0.024], [x, 1.44, 0]);
      box(root, color, [0.22, 0.44, 0.1], [x, 1.16, 0]);
      box(root, color, [0.29, 0.13, 0.1], [x, 1.28, 0]);
    }
  });

  item('toy-train', 'Toy Train', [0.65, 2.13], [0.64, 0.57], root => {
    disc(root, 0x8c796b, [1.25, 0.065, 1.1], [0, 0.0325, 0]);
    disc(root, 0xa7bb95, [1.05, 0.014, 0.91], [0, 0.067, 0]);
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      box(root, 0xe2c7a3, [0.15, 0.02, 0.085],
        [0.52 * Math.cos(angle), 0.071, 0.45 * Math.sin(angle)]).rotation.y = -angle;
    }
    const train = new THREE.Group();
    train.name = 'Train engine';
    root.add(train);
    box(train, 0x69899c, [0.16, 0.1, 0.28], [0, 0.15, 0]);
    box(train, 0xca776c, [0.14, 0.12, 0.12], [0, 0.235, -0.043]);
    disc(train, cream, [0.062, 0.08, 0.062], [0, 0.25, 0.068]);
    let angle = 0, running = false;
    const pose = () => {
      train.position.set(0.49 * Math.cos(angle), 0, 0.41 * Math.sin(angle));
      train.rotation.y = Math.atan2(-0.49 * Math.sin(angle), 0.41 * Math.cos(angle));
    };
    pose();
    moveTrain = dt => {
      if (!running || !root.parent.visible || reducedMotion()) return;
      angle = (angle + dt * 2.25) % (2 * Math.PI);
      pose();
    };
    return on => {
      running = on;
      if (on && reducedMotion()) {
        angle = (angle + Math.PI / 2) % (2 * Math.PI);
        pose();
      }
    };
  });

  item('music-box', 'Music Box', [1.6, -1.55], [0.33, 0.35], root => {
    box(root, wood, [0.57, 0.2, 0.52], [0, 0.1, 0]);
    box(root, cream, [0.16, 0.072, 0.035], [0, 0.14, 0.264]);
    const lid = new THREE.Group();
    lid.name = 'Music box lid';
    lid.position.set(0, 0.22, -0.25);
    root.add(lid);
    box(lid, lavender, [0.59, 0.06, 0.52], [0, 0, 0.25]);
    const figure = new THREE.Group();
    figure.name = 'Music box dancer';
    figure.visible = false;
    root.add(figure);
    disc(figure, cream, [0.25, 0.025, 0.25], [0, 0.215, 0]);
    disc(figure, 0xda8fa4, [0.17, 0.084, 0.17], [0, 0.3, 0]);
    box(figure, 0xca88b1, [0.085, 0.13, 0.065], [0, 0.39, 0]);
    disc(figure, cream, [0.081, 0.085, 0.078], [0, 0.49, 0]);
    box(figure, cream, [0.2, 0.03, 0.036], [0, 0.416, 0]).rotation.z = 0.39;
    spinMusicBox = dt => {
      if (figure.visible && root.parent.visible && !reducedMotion()) {
        figure.rotation.y = (figure.rotation.y + dt * 2.8) % (2 * Math.PI);
      }
    };
    return on => {
      lid.rotation.x = on ? -1.7 : 0;
      figure.visible = on;
    };
  });

  return dt => {
    moveTrain(dt);
    spinMusicBox(dt);
  };
}
