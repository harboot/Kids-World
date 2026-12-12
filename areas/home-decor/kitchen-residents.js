import { createKitchenFire } from './kitchen-fire.js';
import { createKitchenIdle } from './kitchen-idle.js';
import { createResidentPerson } from '../../core/room/resident-animations.js';
import { createResidentEngine } from '../../core/room/resident-engine.js';
import { createHomeDecorChild, createHomeDecorMom, residentIdle } from './living-room-residents.js';

const tableApproaches = [
  [0, 1.06], [-.57, 1.06], [.57, 1.06],
  [0, -1.06], [-.57, -1.06], [.57, -1.06],
  [-1.28, 0], [-1.28, .42], [-1.28, -.42],
  [1.28, 0], [1.28, .42], [1.28, -.42],
];

const dadProfile = {
  version: 1, id: 'kitchen-dad',
  body: { preset: 'normal', height: 1.78, headSize: 1.08 },
  skin: { color: '#A87052' },
  face: { preset: 'square', expression: 'smile', facialHair: 'mustache', facialHairColor: '#352724', mouthWidth: 1.18 },
  hair: { style: 'side_parted', color: '#352724' },
  clothing: {
    top: { style: 'long_sleeve_shirt', color: '#597D89' },
    bottom: { style: 'trousers', color: '#4C514D' },
    footwear: { style: 'shoes', color: '#B2805A' },
  },
};

export function createHomeDecorDad(THREE) {
  const dad = createResidentPerson(THREE, dadProfile, { idle: residentIdle() });
  dad.visual.traverse(part => {
    if (part.name === 'mustache') part.scale.multiply(new THREE.Vector3(1.15, 1.55, 1.15));
  });
  return dad;
}

function handProp(THREE, actor, name, size, color, geometry = new THREE.BoxGeometry(...size)) {
  const mesh = new THREE.Mesh(geometry,
    new THREE.MeshStandardMaterial({ color, flatShading: true }));
  mesh.name = name;
  mesh.position.set(0, -.02, .07);
  mesh.visible = false;
  actor.rig.sockets.get('rightHand').add(mesh);
  return mesh;
}

function extendPose(actor, animate) {
  const pose = actor.pose;
  actor.pose = (...args) => {
    pose(...args);
    animate(args[4]);
  };
}

export function createKitchenResidents(THREE, options) {
  const dad = createHomeDecorDad(THREE);
  const child = createHomeDecorChild(THREE);
  const mom = createHomeDecorMom(THREE);
  const paper = new THREE.Group();
  paper.name = 'Held newspaper';
  paper.visible = false;
  dad.visual.add(paper);
  const pageMaterial = new THREE.MeshStandardMaterial({ color: 0xefe4d0, flatShading: true });
  const inkMaterial = new THREE.MeshStandardMaterial({ color: 0x89817a, flatShading: true });
  function newspaperPage(name, width, depth, heading) {
    const page = new THREE.Mesh(new THREE.BoxGeometry(width, .012, depth), pageMaterial);
    page.name = name;
    const line = new THREE.BoxGeometry(width * .34, .002, .007);
    for (const x of [-width * .23, width * .23]) for (let row = 0; row < 6; row++) {
      const print = new THREE.Mesh(line, inkMaterial);
      print.position.set(x, .008, (-.21 + row * .081) * depth);
      page.add(print);
    }
    if (heading) {
      const title = new THREE.Mesh(new THREE.BoxGeometry(width * .77, .002, .018), inkMaterial);
      title.position.set(0, .008, -depth * .32);
      page.add(title);
    }
    return page;
  }
  const folded = newspaperPage('Folded reading prop', .31, .22, true);
  paper.add(folded);
  const spread = new THREE.Group();
  spread.name = 'Open newspaper spread';
  spread.visible = false;
  paper.add(spread);
  for (const sign of [-1, 1]) {
    const page = newspaperPage(sign < 0 ? 'Newspaper left page' : 'Newspaper right page', .29, .36, sign < 0);
    page.position.x = sign * .145;
    page.rotation.z = sign * .14;
    spread.add(page);
  }
  const leftHand = dad.rig.sockets.get('leftHand');
  const rightHand = dad.rig.sockets.get('rightHand');
  const leftPoint = new THREE.Vector3();
  const rightPoint = new THREE.Vector3();
  const biscuit = handProp(THREE, child, 'Held snack', [.11, .039, .084], 0xd9a263);
  const spoon = handProp(THREE, mom, 'Cooking spoon', [.046, .04, .34], 0xb08055);
  const plate = handProp(THREE, mom, 'Held plate', null, 0xf5e7cf, new THREE.CylinderGeometry(.112, .09, .027, 12));
  const apple = handProp(THREE, dad, 'Held apple', null, 0xd56c54, new THREE.IcosahedronGeometry(.078, 1));
  const glassGeometry = new THREE.CylinderGeometry(.058, .046, .145, 12);
  const dadGlass = handProp(THREE, dad, 'Held juice glass', null, 0xeaa54f, glassGeometry);
  const childGlass = handProp(THREE, child, 'Held juice glass', null, 0xeaa54f, glassGeometry);
  for (const glass of [dadGlass, childGlass]) {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(.061, .061, .016, 12),
      new THREE.MeshStandardMaterial({ color: 0xcde2dd }));
    rim.position.y = .071;
    glass.add(rim);
  }
  const mouth = child.visual.getObjectByName('mouth');
  const mouthHeight = mouth.scale.y;
  const joint = (actor, name) => actor.rig.joints.get(name);
  function sip(actor, glass, use) {
    glass.visible = use?.kind === 'drink-juice' && use.time >= .55;
    if (use?.kind !== 'drink-juice') return;
    const raised = glass.visible;
    joint(actor, 'rightShoulder').rotation.x -= (raised ? .77 : 1.25) * use.blend;
    joint(actor, 'rightElbow').rotation.x -= (raised ? 1.55 + Math.sin(use.time * 6) * .11 : .35) * use.blend;
    joint(actor, 'head').rotation.x -= (raised ? .12 : 0) * use.blend;
    glass.rotation.x = raised ? -.33 : 0;
  }
  function panic(actor) {
    if (!fire.panicking) return false;
    for (const [side, sign] of [['left', 1], ['right', -1]]) {
      joint(actor, side + 'Shoulder').rotation.x -= 2.08;
      joint(actor, side + 'Shoulder').rotation.z += sign * .55;
      joint(actor, side + 'Elbow').rotation.x -= 1.17;
    }
    joint(actor, 'head').rotation.x += .17;
    return true;
  }
  function talk(actor, name, use) {
    const speaker = use?.kind === 'kitchen-chat';
    if (!speaker && !idle.companion(name)) return;
    const sway = speaker ? Math.sin(use.time * 6) : Math.sin(conversationTime * 6 + Math.PI);
    const mouth = actor.visual.getObjectByName('mouth');
    mouth.scale.y *= 1 + Math.max(0, sway) * .6;
    joint(actor, 'head').rotation.x += sway * .08;
    joint(actor, 'rightShoulder').rotation.x -= .48 + sway * .19;
    joint(actor, 'rightElbow').rotation.x -= .57;
  }
  let conversationTime = 0;
  const dadMouth = dad.visual.getObjectByName('mouth');
  const dadMouthHeight = dadMouth.scale.y;
  let reading = false;
  extendPose(dad, use => {
    paper.visible = reading;
    dadMouth.scale.y = dadMouthHeight;
    talk(dad, 'Dad', use);
    if (fire.holding || use?.kind === 'take-extinguisher') {
      joint(dad, 'rightShoulder').rotation.x -= use?.kind === 'spray-oven' ? 1.34 : .68;
      joint(dad, 'rightElbow').rotation.x -= .59;
    }
    sip(dad, dadGlass, use);
    apple.visible = use?.kind === 'eat-fruit' && use.time >= .65 && use.time < 3.75;
    if (use?.kind === 'eat-fruit') {
      joint(dad, 'rightShoulder').rotation.x -= (apple.visible ? .78 : 1.3) * use.blend;
      joint(dad, 'rightElbow').rotation.x -= (apple.visible ? 1.5 + Math.sin(use.time * 5) * .22 : .26) * use.blend;
      joint(dad, 'head').rotation.x += .12 * use.blend;
    }
    if (!reading && use?.kind !== 'fetch-paper') return;
    const blend = use?.blend ?? 1;
    const pickup = use?.kind === 'fetch-paper' && !reading;
    joint(dad, 'rightShoulder').rotation.x -= (pickup ? 1.16 : .71) * blend;
    joint(dad, 'rightElbow').rotation.x -= (pickup ? .18 : .89) * blend;
    joint(dad, 'head').rotation.x += .23 * blend;
    if (pickup) joint(dad, 'chest').rotation.x += .27 * blend;
    const opened = use?.kind === 'newspaper';
    if (opened) {
      joint(dad, 'leftShoulder').rotation.x -= .65 * blend;
      joint(dad, 'leftElbow').rotation.x -= .86 * blend;
      joint(dad, 'head').rotation.y += .1 * Math.sin(use.time * 1.3) * blend;
    }
    rightHand.getWorldPosition(rightPoint);
    if (opened) rightPoint.lerp(leftHand.getWorldPosition(leftPoint), .5);
    paper.position.copy(dad.visual.worldToLocal(rightPoint));
    paper.position.y += .042;
    paper.position.z += opened ? .105 : .07;
    paper.rotation.x = opened ? -.48 : -.18;
    folded.visible = !opened;
    spread.visible = opened;
    spread.scale.x = .58 + .42 * blend;
  });
  extendPose(child, use => {
    sip(child, childGlass, use);
    biscuit.visible = use?.kind === 'snack' && use.showProp;
    mouth.scale.y = mouthHeight;
    if (panic(child)) return;
    talk(child, 'Child', use);
    if (use?.kind === 'watch-mom' || use?.kind === 'peek-fridge') joint(child, 'head').rotation.x -= .19 * use.blend;
    if (use?.kind === 'sing') {
      mouth.scale.y *= 1 + use.blend * (1.25 + Math.sin(use.time * 23));
      joint(child, 'head').rotation.z += Math.sin(use.time * 5) * .12 * use.blend;
    }
    if (use?.kind === 'snack') {
      const eating = use.time >= 1.1 && use.time < 4.1;
      const reach = use.time < .9 || use.time > 4.55;
      joint(child, 'rightShoulder').rotation.x -= (reach ? 1.24 : .65) * use.blend;
      joint(child, 'rightElbow').rotation.x -= (eating ? 1.55 + Math.sin(use.time * 4) * .17 : .28) * use.blend;
      if (eating) mouth.scale.y *= 1 + .9 * Math.abs(Math.sin(use.time * 9));
    }
  });
  extendPose(mom, use => {
    spoon.visible = use?.kind === 'cook';
    plate.visible = use?.kind === 'wash-dishes';
    if (panic(mom)) return;
    if (use?.kind === 'check-fruit') {
      joint(mom, 'head').rotation.x += .37 * use.blend;
      joint(mom, 'rightShoulder').rotation.x -= .76 * use.blend;
      joint(mom, 'rightElbow').rotation.x -= .52 * use.blend;
    }
    if (plate.visible) {
      const scrub = Math.sin(use.time * 9);
      joint(mom, 'rightShoulder').rotation.x -= (1.21 + .13 * scrub) * use.blend;
      joint(mom, 'leftShoulder').rotation.x -= (1.18 - .16 * scrub) * use.blend;
      joint(mom, 'rightElbow').rotation.x -= .44 * use.blend;
      joint(mom, 'leftElbow').rotation.x -= .5 * use.blend;
      joint(mom, 'chest').rotation.x += .26 * use.blend;
      joint(mom, 'head').rotation.x += .24 * use.blend;
    }
    if (use?.kind === 'make-juice' || use?.kind === 'use-oven') {
      const working = use.kind === 'make-juice' || use.time < .9;
      if (working) {
        joint(mom, 'rightShoulder').rotation.x -= (1.32 + .12 * Math.sin(use.time * 4)) * use.blend;
        joint(mom, 'rightElbow').rotation.x -= .55 * use.blend;
      } else if (!options.reducedMotion?.()) {
        const swing = (.5 + .5 * Math.sin(use.time * 10)) * use.blend;
        joint(mom, 'rightHip').rotation.x -= .16 * swing;
        joint(mom, 'rightKnee').rotation.x += .34 * swing;
        joint(mom, 'rightAnkle').rotation.x -= .28 * swing;
      }
      joint(mom, 'head').rotation.x += .17 * use.blend;
    }
    if (!spoon.visible) return;
    const stir = Math.sin(use.time * 5);
    joint(mom, 'rightShoulder').rotation.x -= (1.03 + .15 * stir) * use.blend;
    joint(mom, 'rightShoulder').rotation.z -= (.13 + .13 * Math.cos(use.time * 5)) * use.blend;
    joint(mom, 'rightElbow').rotation.x -= .56 * use.blend;
    joint(mom, 'head').rotation.x += .21 * use.blend;
  });

  const stations = new Map(options.stations.map(station => [station.id, station]));
  const table = stations.get('dining-table');
  const fridge = stations.get('fridge');
  const stove = stations.get('stove-cabinet');
  const oven = stations.get('oven-cabinet');
  const chairs = [stations.get('dining-chair-1'), stations.get('dining-chair-2')];
  const tablePaper = table.object.getObjectByName('Folded newspaper');
  const hinge = fridge.object.getObjectByName('Fridge hinge');
  const storedSnack = fridge.object.getObjectByName('Fridge snack');
  const flame = stove.object.getObjectByName('Stove flame');
  const blender = stations.get('blender-cabinet');
  const part = (id, name) => stations.get(id).object.getObjectByName(name);
  const water = part('sink-cabinet', 'Sink water stream');
  const splash = part('sink-cabinet', 'Sink splash');
  const sinkDish = part('sink-cabinet', 'Dish in sink');
  const juice = part('blender-cabinet', 'Blender juice');
  const blenderJar = part('blender-cabinet', 'Blender jar');
  const blenderLid = part('blender-cabinet', 'Blender lid');
  const childServing = part('blender-cabinet', 'Child juice glass');
  const dadServing = part('blender-cabinet', 'Dad juice glass');
  const ovenLight = part('oven-cabinet', 'Oven light');
  const basketApple = part('corner-cabinet', 'Basket apple');
  function serveJuice() {
    childServing.visible = dadServing.visible = true;
    const serveDad = () => {
      childServing.visible = false;
      if (!drink('Dad', dadServing)) dadServing.visible = false;
    };
    if (!drink('Child', childServing, serveDad)) serveDad();
  }
  function drink(name, serving, next) {
    return residents.requestAction(blender, {
      kind: 'drink-juice', names: [name], access: 'around', front: .82, side: .62, lateral: [-.54, .54],
      faceStation: true, seconds: 3.2,
      onUpdate({ time }) { if (time >= .55) serving.visible = false; },
      onEnd({ time }) {
        serving.visible = false;
        if (time < 3.2) dadServing.visible = false;
      },
      onFinish: next,
    });
  }
  let doorOpen = false;
  let cookingRetry = 0;
  function returnPaper() {
    reading = false;
    paper.visible = false;
    tablePaper.visible = true;
  }
  function read() {
    const action = { ...readingAction };
    const nearest = [...chairs].sort((a, b) => a.object.position.distanceToSquared(dad.root.position) -
      b.object.position.distanceToSquared(dad.root.position));
    if (nearest.some(chair => residents.requestAction(chair, { ...action, front: .42, seat: .56, seatZ: -.02 }))) return;
    if (!residents.requestAction(table, { ...action, approaches: tableApproaches })) returnPaper();
  }
  const readingAction = {
    kind: 'newspaper', names: ['Dad'], front: .65, side: .87, lateral: [-.6, .6],
    seconds: 28, onEnd: returnPaper,
  };
  const melody = [67, 69, 72, 72, 74, 72, 69, 67, 64, 67];
  const song = {
    kind: 'sing', names: ['Child'], front: .42, side: .4, seat: .56, seatZ: .22, seconds: 5.3, manual: true,
    onUpdate(activity) {
      const index = Math.floor(activity.time / .43);
      const pitch = melody[index];
      if (pitch === undefined || index === activity.songNote) return;
      activity.songNote = index;
      const { x, z } = child.root.position;
      options.playCue?.([
        [pitch, { duration: .39, level: .075, wave: 'sine', attack: .06 }],
        [pitch + 12, { duration: .3, level: .023, wave: 'sine', attack: .06 }],
      ], { x, z, eyeY: 1, range: 28, near: 5, floorTolerance: 14 });
    },
  };
  const activities = {
    'dining-table': {
      kind: 'fetch-paper', names: ['Dad'], approaches: tableApproaches,
      faceStation: true, seconds: .95, manual: true,
      onUpdate({ time }) {
        if (time < .52) return;
        reading = true;
        tablePaper.visible = false;
      },
      onEnd({ time }) { if (time < .95) returnPaper(); },
      onFinish: read,
    },
    'dining-chair-1': song,
    'dining-chair-2': song,
    fridge: {
      kind: 'snack', access: 'front', names: ['Child'], front: .91, side: .68, lateral: [.37, -.37],
      faceStation: true, seconds: 5.65, manual: true,
      onUpdate(activity) {
        const { time, yaw } = activity;
        const taken = time >= .68;
        activity.showProp = taken && time < 3.8;
        storedSnack.visible = !taken;
        activity.turnYaw = time >= .93 && time < 4.05 ? yaw + Math.PI : yaw;
        doorOpen = time < 4.95;
      },
      onEnd() {
        doorOpen = false;
        hinge.rotation.y = 0;
        storedSnack.visible = true;
        biscuit.visible = false;
      },
    },
    'sink-cabinet': {
      kind: 'wash-dishes', access: 'front', names: ['Mom'], front: .51, side: .94, lateral: [-.38, .38],
      faceStation: true, seconds: 6, manual: true,
      onUpdate({ time }) {
        water.visible = splash.visible = true;
        sinkDish.visible = false;
        const ripple = options.reducedMotion?.() ? .15 : .15 + .04 * Math.sin(time * 13);
        splash.scale.x = splash.scale.z = ripple;
      },
      onEnd() {
        water.visible = splash.visible = plate.visible = false;
        sinkDish.visible = true;
      },
    },
    'blender-cabinet': {
      kind: 'make-juice', access: 'front', names: ['Mom'], front: .52, side: .62, lateral: [-.38, .38],
      faceStation: true, seconds: 4.4, manual: true,
      onUpdate({ time }) {
        juice.visible = time >= .52;
        const shake = juice.visible && !options.reducedMotion?.() ? Math.sin(time * 34) * .012 : 0;
        blenderJar.position.x = blenderLid.position.x = shake;
        juice.rotation.z = -shake * 8;
      },
      onEnd() {
        juice.visible = false;
        blenderJar.position.x = blenderLid.position.x = juice.rotation.z = 0;
      },
      onFinish: serveJuice,
    },
    'oven-cabinet': {
      kind: 'use-oven', access: 'front', names: ['Mom'], front: .53, side: .62, lateral: [-.4, .4],
      faceStation: true, seconds: 14, manual: true,
      onUpdate({ time }) { ovenLight.visible = time >= .65; },
      onEnd() { ovenLight.visible = false; },
      onFinish() { fire.ignite(); },
    },
    'corner-cabinet': {
      kind: 'eat-fruit', names: ['Dad'], access: 'around', faceOffset: [-.38, 0, .17],
      faceStation: true, seconds: 4.8, manual: true,
      onUpdate({ time }) { basketApple.visible = time < .65; },
      onEnd() { basketApple.visible = true; apple.visible = false; },
    },
    'stove-cabinet': {
      kind: 'cook', access: 'front', names: ['Mom'], front: .49, side: .61, lateral: [.24, -.3],
      faceStation: true, seconds: Infinity, manual: true,
      onUpdate({ time }) {
        flame.visible = true;
        flame.scale.y = options.reducedMotion?.() ? .04 : .04 + Math.sin(time * 13) * .012;
      },
      onEnd() { flame.visible = false; spoon.visible = false; },
    },
  };
  const actors = [
    { ...dad, name: 'Dad', home: [-2.55, .8], yaw: .8, radius: .28, speed: 1.05, delay: 0 },
    { ...mom, name: 'Mom', home: [.9, -1.53], yaw: Math.PI, radius: .28, speed: .82, delay: 0 },
    { ...child, name: 'Child', home: [2.25, .78], yaw: -.7, radius: .24, speed: 1.06, delay: 0 },
  ];
  const residents = createResidentEngine(THREE, { ...options, actors, waypoints: [], activities, name: 'Kitchen Residents' });
  const fire = createKitchenFire(THREE, {
    ...options, oven, dad, cancelActor: residents.cancelActor, requestAction: residents.requestAction,
  });
  const idle = createKitchenIdle(THREE, {
    residents, dad, mom, child, stations, song,
    peek: {
      kind: 'peek-fridge', access: 'front', names: ['Child'], front: .83, side: .68, lateral: [.39, -.39],
      faceStation: true, seconds: 3.2,
      onUpdate({ time }) { doorOpen = time < 2.6; },
      onEnd() { doorOpen = false; },
    },
  });
  return {
    ...residents,
    canTakeExtinguisher: fire.canTake,
    request(station) {
      if (station === options.extinguisher) return fire.take();
      if (fire.panicking || (fire.busy && station === oven) ||
          (fire.busy && (station === table || station.id === 'corner-cabinet' || station === blender)) ||
          (station === table && reading)) return false;
      const started = residents.request(station);
      if (started) idle.noteInput();
      if (started && station === fridge) {
        doorOpen = true;
        if (options.reducedMotion?.()) hinge.rotation.y = -1.55;
      }
      return started;
    },
    update(dt, viewer) {
      conversationTime += dt;
      if (!fire.panicking) {
        cookingRetry -= dt;
        if (cookingRetry <= 0 && !mom.root.userData.activity) {
          cookingRetry = .65;
          residents.request(stove);
        }
      }
      if (!fire.busy) idle.update(dt);
      fire.update(dt);
      residents.update(dt, viewer);
      if (!fire.busy) idle.faceCompanions(dt);
      if (fire.panicking && !options.reducedMotion?.()) {
        mom.root.rotation.y += dt * 3.8;
        child.root.rotation.y -= dt * 4.4;
      }
      hinge.rotation.y = THREE.MathUtils.lerp(hinge.rotation.y, doorOpen ? -1.55 : 0,
        options.reducedMotion?.() ? 1 : 1 - Math.exp(-dt * 9));
    },
  };
}
