const sideSlots = [-3.46, 3.46];
const displayZ = .94;
const modes = ['Heart', 'Star', 'Encore'];
const glyphs = {
  E: ['111','100','110','100','111'],
  N: ['101','111','111','111','101'],
  C: ['111','100','100','100','111'],
  O: ['111','101','101','101','111'],
  R: ['110','101','110','101','101'],
  '!': ['1','1','1','0','1'],
};

export function createConcertFloorDecor({ THREE, scene, reducedMotion }, sceneId, cue) {
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(8.3, 1.65),
    new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  surface.name = 'Concert side decoration placement area';
  surface.rotation.x = -Math.PI / 2;
  surface.position.set(0, .004, .67);
  scene.add(surface);

  const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const purple = new THREE.MeshStandardMaterial({ color: 0x60557e, roughness: .71 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xdab47c, roughness: .57 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x393144, roughness: .84 });
  function box(parent, material, size, position) {
    const mesh = new THREE.Mesh(boxGeometry, material);
    mesh.scale.set(...size);
    mesh.position.set(...position);
    parent.add(mesh);
    return mesh;
  }

  const machine = new THREE.Group();
  machine.name = 'Bubble Machine';
  box(machine, purple, [.61,.37,.44], [0,.245,0]);
  box(machine, dark, [.50,.26,.044], [0,.249,.224]);
  box(machine, brass, [.56,.040,.40], [0,.438,0]);
  for (const x of [-.235, .235]) {
    box(machine, dark, [.100,.072,.36], [x,.037,0]);
    box(machine, brass, [.038,.105,.042], [x,.307,.256]);
  }
  const port = new THREE.Mesh(new THREE.TorusGeometry(.125,.021,8,24), brass);
  port.position.set(0,.269,.257);
  machine.add(port);
  const rotor = new THREE.Group();
  rotor.name = 'Bubble wheel';
  rotor.position.copy(port.position);
  const loop = new THREE.TorusGeometry(.029,.007,6,12);
  for (let i = 0; i < 5; i++) {
    const angle = i * Math.PI * 2 / 5;
    const ring = new THREE.Mesh(loop, brass);
    ring.position.set(Math.cos(angle)*.072, Math.sin(angle)*.072, .003);
    rotor.add(ring);
  }
  machine.add(rotor);

  const board = new THREE.Group();
  board.name = 'Encore Board';
  box(board, purple, [.96,.56,.093], [0,.74,0]);
  box(board, dark, [.86,.46,.024], [0,.74,.053]);
  for (const x of [-.30,.30]) {
    box(board, brass, [.052,.48,.065], [x,.25,-.054]);
    box(board, purple, [.136,.047,.32], [x,.026,-.039]);
  }
  const heart = new THREE.Shape();
  heart.moveTo(0,-.147);
  heart.bezierCurveTo(-.055,-.104,-.225,.008,-.199,.102);
  heart.bezierCurveTo(-.182,.184,-.067,.18,0,.094);
  heart.bezierCurveTo(.067,.18,.182,.184,.199,.102);
  heart.bezierCurveTo(.225,.008,.055,-.104,0,-.147);
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const angle = Math.PI / 2 + i * Math.PI / 5;
    const radius = i % 2 ? .084 : .178;
    const point = [Math.cos(angle)*radius, Math.sin(angle)*radius];
    if (i === 0) star.moveTo(...point);
    else star.lineTo(...point);
  }
  star.closePath();
  const signs = [[heart, 0xe9aeba], [star, 0xf1d18c]].map(([shape, color], index) => {
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color }));
    mesh.position.set(0,.74,.070);
    mesh.name = `Encore ${modes[index]}`;
    board.add(mesh);
    return mesh;
  });

  const dots = [];
  let columnStart = 0;
  for (const letter of 'ENCORE!') {
    const rows = glyphs[letter];
    rows.forEach((row, y) => [...row].forEach((dot, x) => {
      if (dot === '1') dots.push([columnStart + x, y]);
    }));
    columnStart += rows[0].length + 1;
  }
  const pixels = new THREE.InstancedMesh(new THREE.BoxGeometry(.025,.030,.003),
    new THREE.MeshBasicMaterial({ color: 0xb6ded4 }), dots.length);
  pixels.name = 'Encore lettering';
  const matrix = new THREE.Matrix4();
  dots.forEach(([x, y], index) =>
    pixels.setMatrixAt(index, matrix.makeTranslation((x - (columnStart - 2)/2)*.030, (2 - y)*.037, 0)));
  pixels.position.set(0,.74,.071);
  board.add(pixels);
  signs.push(pixels);

  const dragTargets = [[machine, 'bubble-machine'], [board, 'encore-board']].map(([object, id], index) => {
    object.visible = false;
    object.position.set(sideSlots[index], .004, displayZ);
    scene.add(object);
    function constrainPosition(point) {
      const slots = sideSlots.filter(x => dragTargets.every(target =>
        target.object === object || !target.object.visible || target.object.position.x !== x));
      const best = slots.reduce((nearest, x) =>
        nearest === undefined || Math.abs(point.x - x) < Math.abs(point.x - nearest) ? x : nearest, undefined);
      return best === undefined ? null : point.set(best, .004, displayZ);
    }
    return { id: `concert-${id}`, sceneId, object, dragSurface: surface, constrainPosition, silent: true };
  });
  const dropZone = {
    id: 'concert-side-decor-lane', sceneId, object: surface,
    accepts: target => dragTargets.includes(target),
    onDrop(target, { point }) {
      const position = target.constrainPosition(point);
      if (!position) return false;
      target.object.position.copy(position);
      cue('decorPlace');
      return true;
    },
  };

  const bubbleGeometry = new THREE.SphereGeometry(1, 14, 10);
  const sparkleGeometry = new THREE.SphereGeometry(.19, 8, 6);
  const colors = [0xa4e7ea, 0xf6bcd4, 0xcfc4f7, 0xc3dca7];
  const bubbles = Array.from({ length: 12 }, (_, index) => {
    const object = new THREE.Group();
    object.name = `Concert bubble ${index + 1}`;
    const shell = new THREE.Mesh(bubbleGeometry, new THREE.MeshStandardMaterial({
      color: colors[index % colors.length], transparent: true, opacity: .54,
      roughness: .24, depthWrite: false,
    }));
    const sparkle = new THREE.Mesh(sparkleGeometry, new THREE.MeshBasicMaterial({ color: 0xfff7ee }));
    sparkle.position.set(-.32,.39,.76);
    object.add(shell, sparkle);
    object.visible = false;
    scene.add(object);
    return { object, age: 0, originX: 0, originY: 0, originZ: 0, direction: 1 };
  });
  let emitTime = 0, nextBubble = 0, sequence = 0, message = 0;

  function showMessage(index) {
    message = index;
    signs.forEach((sign, i) => { sign.visible = i === message; });
  }
  showMessage(0);
  function releaseBubble() {
    const bubble = bubbles.find(entry => !entry.object.visible);
    if (!bubble) return;
    const inner = machine.position.x < 0 ? 1 : -1;
    const step = sequence++;
    const offset = (step % 5) - 2;
    bubble.originX = machine.position.x + inner * (.08 + (step % 3) * .12);
    bubble.originY = .40 + (reducedMotion?.() ? (step % 6) * .14 : 0);
    bubble.originZ = displayZ + .32 + offset * .035;
    bubble.direction = inner;
    bubble.age = 0;
    bubble.object.position.set(bubble.originX, bubble.originY, bubble.originZ);
    bubble.object.scale.setScalar(.073 + (step % 4) * .023);
    bubble.object.visible = true;
  }

  const tapTargets = [
    {
      id: 'interact-concert-bubble-machine', sceneId, object: machine, silent: true,
      onTap() {
        emitTime = 2.7;
        nextBubble = .17;
        releaseBubble();
        cue('bubblesStart');
        return true;
      },
    },
    {
      id: 'interact-concert-encore-board', sceneId, object: board, silent: true,
      onTap() {
        showMessage((message + 1) % signs.length);
        cue('encoreBoard');
        return true;
      },
    },
    ...bubbles.map(({ object }, index) => ({
      id: `pop-concert-bubble-${index + 1}`, sceneId, object, silent: true, guide: false,
      onTap() {
        if (!object.visible) return false;
        object.visible = false;
        cue('bubblePop');
        return true;
      },
    })),
  ];

  return {
    dragTargets, dropZones: [dropZone], tapTargets, order: dragTargets.map(entry => entry.id),
    captureState: () => ({ message }),
    restoreState(state) {
      const value = state?.message;
      showMessage(Number.isInteger(value) && value >= 0 && value < signs.length ? value : 0);
    },
    update(dt) {
      const reduced = reducedMotion?.();
      if (emitTime > 0) {
        const duration = Math.min(emitTime, dt);
        emitTime -= duration;
        nextBubble -= duration;
        while (nextBubble <= 0) {
          releaseBubble();
          nextBubble += .24;
        }
        if (!reduced) rotor.rotation.z -= dt * 5;
      }
      for (const bubble of bubbles) {
        if (!bubble.object.visible) continue;
        bubble.age += dt;
        if (bubble.age >= 3.2) {
          bubble.object.visible = false;
          continue;
        }
        if (reduced) continue;
        const { age, originX, originY, originZ, direction } = bubble;
        bubble.object.position.set(originX + direction * age * .30 + Math.sin(age * 3) * .080,
          originY + age * .47, originZ + age * .075);
      }
    },
  };
}
