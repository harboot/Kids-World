import { createResidentPerson } from '../../core/room/resident-animations.js';
import { createResidentEngine } from '../../core/room/resident-engine.js';
import { createHomeDecorChild, createHomeDecorMom } from './living-room-residents.js';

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

function handProp(THREE, actor, name, size, color) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size),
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
  const dad = createResidentPerson(THREE, dadProfile);
  const child = createHomeDecorChild(THREE);
  const mom = createHomeDecorMom(THREE);
  dad.visual.traverse(part => {
    if (part.name === 'mustache') part.scale.multiply(new THREE.Vector3(1.15, 1.55, 1.15));
  });
  const paper = handProp(THREE, dad, 'Held newspaper', [.33, .025, .24], 0xefe4d0);
  const ink = new THREE.Mesh(new THREE.BoxGeometry(.23, .003, .012),
    new THREE.MeshStandardMaterial({ color: 0x89817a }));
  for (const z of [-.06, -.025, .01, .045]) {
    const line = ink.clone();
    line.position.set(0, .014, z);
    paper.add(line);
  }
  const biscuit = handProp(THREE, child, 'Held snack', [.11, .039, .084], 0xd9a263);
  const spoon = handProp(THREE, mom, 'Cooking spoon', [.046, .04, .34], 0xb08055);
  const mouth = child.visual.getObjectByName('mouth');
  const mouthHeight = mouth.scale.y;
  const joint = (actor, name) => actor.rig.joints.get(name);
  let reading = false;
  extendPose(dad, use => {
    paper.visible = reading;
    if (!use && !reading) return;
    const blend = use?.blend ?? 1;
    const pickup = use?.kind === 'fetch-paper' && !reading;
    joint(dad, 'rightShoulder').rotation.x -= (pickup ? 1.16 : .71) * blend;
    joint(dad, 'rightElbow').rotation.x -= (pickup ? .18 : .89) * blend;
    joint(dad, 'head').rotation.x += .23 * blend;
    if (use?.kind === 'newspaper') {
      joint(dad, 'leftShoulder').rotation.x -= .65 * blend;
      joint(dad, 'leftElbow').rotation.x -= .86 * blend;
      joint(dad, 'head').rotation.y += .1 * Math.sin(use.time * 1.3) * blend;
    }
  });
  extendPose(child, use => {
    biscuit.visible = use?.kind === 'snack' && use.showProp;
    mouth.scale.y = mouthHeight;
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
  const chairs = [stations.get('dining-chair-1'), stations.get('dining-chair-2')];
  const tablePaper = table.object.getObjectByName('Folded newspaper');
  const hinge = fridge.object.getObjectByName('Fridge hinge');
  const storedSnack = fridge.object.getObjectByName('Fridge snack');
  const flame = stove.object.getObjectByName('Stove flame');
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
    if (!residents.requestAction(table, action)) returnPaper();
  }
  const readingAction = {
    kind: 'newspaper', names: ['Dad'], front: .65, side: .87, lateral: [-.6, .6],
    seconds: 28, onEnd: returnPaper,
  };
  const melody = [67, 69, 72, 72, 74, 72, 69, 67, 64, 67];
  const song = {
    kind: 'sing', names: ['Child'], front: .42, side: .4, seat: .56, seatZ: -.02, seconds: 5.3, manual: true,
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
      kind: 'fetch-paper', names: ['Dad'], front: .65, side: .87, lateral: [-.6, .6],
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
      kind: 'snack', names: ['Child'], front: .91, side: .68, lateral: [.37, -.37],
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
    'stove-cabinet': {
      kind: 'cook', names: ['Mom'], front: .49, side: .61, lateral: [.24, -.3],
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
  return {
    ...residents,
    request(station) {
      if (station === table && reading) return false;
      const started = residents.request(station);
      if (started && station === fridge) {
        doorOpen = true;
        if (options.reducedMotion?.()) hinge.rotation.y = -1.55;
      }
      return started;
    },
    update(dt, viewer) {
      cookingRetry -= dt;
      if (cookingRetry <= 0 && !mom.root.userData.activity) {
        cookingRetry = .65;
        residents.request(stove);
      }
      residents.update(dt, viewer);
      hinge.rotation.y = THREE.MathUtils.lerp(hinge.rotation.y, doorOpen ? -1.55 : 0,
        options.reducedMotion?.() ? 1 : 1 - Math.exp(-dt * 9));
    },
  };
}
