import { createResidentEngine } from '../../core/room/resident-engine.js';
import { createHomeDecorDad } from './kitchen-residents.js';
import { createHomeDecorChild } from './living-room-residents.js';

function addPrivacyMosaic(THREE, actor, size) {
  const pixels = new THREE.InstancedMesh(
    new THREE.BoxGeometry(.098, .098, .098),
    new THREE.MeshBasicMaterial({ color: 0xffffff }), 36,
  );
  pixels.name = 'Shower privacy mosaic';
  pixels.visible = false;
  pixels.position.y = size * .53;
  pixels.scale.setScalar(size);
  actor.root.add(pixels);
  const transform = new THREE.Object3D(), color = new THREE.Color();
  const shades = [0x8aabb3, 0xc0d7d1, 0xa2c6cc, 0xe0e6d8, 0xb6b7ac];
  let i = 0;
  for (let face = 0; face < 4; face++) {
    const yaw = face * Math.PI / 2;
    for (let row = 0; row < 3; row++) for (let col = -1; col <= 1; col++) {
      transform.position.set(col * .084, (row - 1) * .085, .12);
      transform.position.applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw);
      transform.updateMatrix();
      pixels.setMatrixAt(i, transform.matrix);
      pixels.setColorAt(i++, color.setHex(shades[(row * 3 + col + 1 + face) % shades.length]));
    }
  }
  pixels.computeBoundingSphere();

  const pose = actor.pose;
  actor.pose = (...args) => {
    pose(...args);
    const use = args[4];
    const showering = use?.kind === 'storage-shower';
    pixels.visible = showering;
    if (use?.kind === 'inspect-storage') {
      const head = actor.rig.joints.get('head');
      head.rotation.x += .22 * use.blend;
      head.rotation.y += Math.sin(use.time * 2.4) * .32 * use.blend;
    }
    const washing = use?.kind === 'wash-storage-hands';
    if (use?.kind === 'christmas-tree-work') {
      const wave = Math.sin(use.time * 5);
      for (const [side, sign] of [['right', 1], ['left', -1]]) {
        actor.rig.joints.get(side + 'Shoulder').rotation.x -= (1.18 + sign * .32 * wave) * use.blend;
        actor.rig.joints.get(side + 'Elbow').rotation.x -= (.85 + .17 * wave) * use.blend;
      }
      actor.rig.joints.get('head').rotation.x += .12 * use.blend;
    }
    if (use?.kind === 'play-storage-car' || use?.kind === 'collect-storage-duster' || use?.kind === 'dust-storage-rack') {
      const brushing = use.kind === 'dust-storage-rack';
      const reaching = use.kind === 'play-storage-car' && use.time > .65 && use.time < 3.5;
      actor.rig.joints.get('head').rotation.x += (reaching ? .38 : .16) * use.blend;
      actor.rig.joints.get('chest').rotation.x += (reaching ? .47 : .09) * use.blend;
      actor.rig.joints.get('rightShoulder').rotation.x -=
        (brushing ? 1.13 + .24 * Math.sin(use.time * 8) : reaching ? 1.32 : .69) * use.blend;
      actor.rig.joints.get('rightShoulder').rotation.z +=
        (brushing ? .3 + .25 * Math.sin(use.time * 6) : .12) * use.blend;
      actor.rig.joints.get('rightElbow').rotation.x -= (brushing ? .44 : .67) * use.blend;
    }
    if (!showering && !washing) return;
    for (const [side, phase] of [['left', 0], ['right', Math.PI]]) {
      const shoulder = actor.rig.joints.get(side + 'Shoulder');
      shoulder.rotation.x -= ((washing ? .87 : 1.23) + .22 * Math.sin(use.time * 5 + phase)) * use.blend;
      actor.rig.joints.get(side + 'Elbow').rotation.x -= .78 * use.blend;
    }
  };
}

function createShowerSpray(THREE, scene, shower, playCue) {
  const spray = new THREE.Group();
  spray.name = 'Running shower';
  const strokes = new THREE.BufferGeometry();
  const positions = new Float32Array(12 * 6);
  const vertices = new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage);
  strokes.setAttribute('position', vertices);
  const water = new THREE.LineSegments(strokes, new THREE.LineBasicMaterial({
    color: 0x82cddd, transparent: true, opacity: .8, depthWrite: false,
  }));
  strokes.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.08, .18), 1.45);
  spray.add(water);
  spray.visible = false;
  scene.add(spray);
  return {
    update(goal, time, still) {
      if (!spray.visible) {
        const { x, z } = shower.object.position;
        playCue?.([[66, { wave: 'noise', endPitch: 51, duration: 2.8, level: .075, attack: .12 }]],
          { x, z, eyeY: 1.6, range: 28, near: 5, floorTolerance: 14 });
      }
      spray.visible = true;
      spray.position.copy(shower.object.position);
      spray.quaternion.copy(shower.object.quaternion);
      for (let i = 0; i < 12; i++) {
        const x = (i % 4 - 1.5) * .056;
        const z = .16 + Math.floor(i / 4) * .064;
        const progress = ((still ? 0 : time * 1.8) + i * .37) % 1;
        for (let j = 0; j < 2; j++) {
          const t = Math.min(1, progress + j * .31);
          vertices.setXYZ(i * 2 + j, x * (1 + .7 * t) + goal.x * t, 2.01 - t * 1.88, z + (goal.z - z) * t);
        }
      }
      vertices.needsUpdate = true;
    },
    stop() { spray.visible = false; },
  };
}

const storageTaskKinds = new Set(['play-storage-car', 'collect-storage-duster', 'dust-storage-rack', 'christmas-tree-work']);

export function createStorageResidents(THREE, {
  scene, template, placement, storageStations, bathroom, halfDepth, doorWidth, doorCenters,
  dividerX, playCue, reducedMotion = () => false,
}) {
  const names = ['Dad', 'Child'];
  const actors = [
    { ...createHomeDecorDad(THREE), name: 'Dad', radius: .28, speed: 1.22, home: [-1.75, .15], delay: 1.4 },
    { ...createHomeDecorChild(THREE), name: 'Child', radius: .24, speed: 1.14, home: [-3.35, 1.25], delay: 2.3 },
  ];
  actors.forEach((actor, i) => addPrivacyMosaic(THREE, actor, i === 0 ? 1.65 : 1.18));
  const toilet = bathroom.stations.find(station => station.id === 'bathroom-toilet');
  const shower = bathroom.stations.find(station => station.id === 'bathroom-shower');
  const spray = createShowerSpray(THREE, scene, shower, playCue);
  const returnStations = new Map(actors.map(actor => [actor.name, {
    object: new THREE.Object3D(), available: () => true,
  }]));
  for (const [i, actor] of actors.entries()) {
    returnStations.get(actor.name).object.position.set(doorCenters[0] + (i ? .72 : -.72), 0, halfDepth - 1.16);
  }
  function returnToStorage(actor) {
    residents.requestAction(returnStations.get(actor.name), {
      kind: 'return-storage', names: [actor.name], faceStation: true,
      approaches: [[0, 0], [-.45, -.35], [.45, -.35]], seconds: .45, approachTimeout: 25,
    }, actor.name);
  }

  const exitStation = { object: new THREE.Object3D(), available: () => true };
  exitStation.object.position.set(doorCenters[1] - 1.12, 0, halfDepth + .79);
  function leaveBathroom(actor) {
    return residents.requestAction(exitStation, {
      kind: 'leave-bathroom', names: [actor.name], faceStation: true,
      approaches: [[0, 0], [-.32, .12], [.26, .12]], preferApproach: true,
      seconds: .25, approachTimeout: 12, onFinish: returnToStorage,
    }, actor.name);
  }

  const inspect = {
    kind: 'inspect-storage', names, access: 'around',
    faceStation: true, seconds: 2.8, approachTimeout: 25,
  };
  const inspectionStations = [...storageStations, ...bathroom.stations.filter(station => station !== toilet)]
    .map(station => ({
      ...station,
      available: () => station.available() && station.object.position.x < dividerX,
    }));
  const stations = inspectionStations.flatMap((station, i) => i % 4 === 1 ? [station, toilet] : [station]);
  const activities = Object.fromEntries(inspectionStations.map(station => [station.id, inspect]));
  const localGoal = new THREE.Vector3(), inverse = new THREE.Quaternion();
  const fixtureActions = {
    'bathroom-toilet': {
      kind: 'use-storage-toilet', access: 'front', seconds: 3.1,
      approaches: [[0, 1.02], [-.36, .98], [.36, .98], [-.82, .25], [.82, .25]],
      onComplete() { bathroom.flush(toilet.object); },
    },
    'bathroom-sink': {
      kind: 'wash-storage-hands', access: 'front', seconds: 2.8,
      approaches: [[0, .83], [-.43, .77], [.43, .77], [-.96, .2], [.96, .2]],
      onUpdate() { bathroom.setFaucet(true); },
      onEnd() { bathroom.setFaucet(false); },
    },
    'bathroom-shower': {
      kind: 'storage-shower', access: 'around', seconds: 4.5,
      approaches: [[0, .78], [-.45, .76], [.45, .76], [-.74, .16], [.74, .16], [0, -.78]],
      preferApproach: true,
      onUpdate({ goal, time }) {
        inverse.copy(shower.object.quaternion).invert();
        localGoal.copy(goal).sub(shower.object.position).applyQuaternion(inverse);
        spray.update(localGoal, time, reducedMotion());
      },
      onEnd() { spray.stop(); },
    },
  };
  const waitStation = { object: new THREE.Object3D(), available: () => true };
  waitStation.object.position.set(doorCenters[1] + doorWidth / 2 + .62, 0, halfDepth + .85);
  let occupant = null, pending = null, retryExit = 0;
  const uses = new Map();

  function startFixture(station, actor) {
    if (!station.available() || uses.has(actor.name) || pending?.actor.name === actor.name ||
        [...uses.values()].includes(station)) return false;
    const action = fixtureActions[station.id];
    const inside = station.object.position.x > dividerX;
    const started = residents.requestAction(station, {
      ...action, names, faceStation: true, approachTimeout: 27,
      onEnd(activity) {
        action.onEnd?.(activity);
        uses.delete(actor.name);
        if (occupant?.actor === actor.name) occupant.finished = true;
      },
      onFinish: inside ? undefined : returnToStorage,
    }, actor.name);
    if (!started) return false;
    uses.set(actor.name, station);
    if (inside) occupant = { actor: actor.name, finished: false };
    return true;
  }

  function useFixture(station, onlyActor) {
    if (!station.available() || pending?.station === station) return false;
    const nearest = onlyActor ? [onlyActor] : [...actors].sort((a, b) =>
      a.root.position.distanceToSquared(station.object.position) - b.root.position.distanceToSquared(station.object.position));
    if (station.object.position.x <= dividerX || !occupant) {
      return nearest.some(actor => startFixture(station, actor));
    }
    if (pending) return false;
    const waiting = nearest.find(actor => actor.name !== occupant.actor && !uses.has(actor.name));
    if (!waiting) return false;
    const started = residents.requestAction(waitStation, {
      kind: 'wait-for-bathroom', names, faceStation: true, approaches: [[0, 0], [.34, 0]],
      seconds: Infinity, approachTimeout: 27,
    }, waiting.name);
    if (started) pending = { actor: waiting, station, remaining: 40, retry: 0 };
    return started;
  }

  const { minZ, maxHalfWidth } = template.arena;
  const maxZ = halfDepth + 1.53;
  const residents = createResidentEngine(THREE, {
    scene, template, placement, actors, activities, stations, reducedMotion, name: 'Storage Residents',
    waypoints: [[-4.7, .8], [-1.4, 1.6], [-3.8, -1.1]].map(([x, z]) => new THREE.Vector3(x, 0, z)),
    requestAuto: (station, actor, request) => station === toilet ? useFixture(station, actor) : request(station, actor),
    navigationArena: { minZ, maxZ, maxHalfWidth },
    navigationContains(x, z, radius) {
      if (Math.abs(x) + radius > maxHalfWidth || z - radius < minZ || z + radius > maxZ) return false;
      if (Math.abs(z - halfDepth) >= radius) return true;
      return doorCenters.some(center => Math.abs(x - center) + radius < doorWidth / 2);
    },
  });

  return {
    ...residents,
    update(dt, viewer) {
      residents.update(dt, viewer);
      if (occupant?.finished) {
        const actor = actors.find(candidate => candidate.name === occupant.actor);
        const { x, z } = actor.root.position;
        if (x <= dividerX || z >= halfDepth + actor.radius + .12) occupant = null;
        else if (!actor.root.userData.activity && (retryExit -= dt) <= 0) {
          leaveBathroom(actor);
          retryExit = .65;
        }
      }
      if (!pending) return;
      pending.remaining -= dt;
      if (pending.remaining <= 0 || !pending.station.available()) {
        const { actor } = pending;
        pending = null;
        residents.cancelActor(actor.name);
        returnToStorage(actor);
      } else if (!occupant && (pending.retry -= dt) <= 0) {
        const waiting = pending;
        pending = null;
        if (!startFixture(waiting.station, waiting.actor)) {
          waiting.retry = .65;
          pending = waiting;
        }
      }
    },
    restoreState(state) {
      residents.restoreState(state);
      pending = null;
      uses.clear();
      const inside = actors.find(({ root }) => root.position.x > dividerX && root.position.z < halfDepth);
      occupant = inside ? { actor: inside.name, finished: true } : null;
    },
    cancel(station) {
      residents.cancel(station);
      if (pending?.station === station) {
        residents.cancelActor(pending.actor.name);
        pending = null;
      }
      const inspection = inspectionStations.find(candidate => candidate.object === station.object);
      if (inspection) residents.cancel(inspection);
    },
    useFixture,
    actor(name) { return actors.find(actor => actor.name === name); },
    requestStorageTask(name, station, action) {
      const current = actors.find(actor => actor.name === name)?.root.userData.activity;
      if (uses.has(name) || pending?.actor.name === name || occupant?.actor === name ||
          storageTaskKinds.has(current?.replace(/^approach:/, ''))) return false;
      return residents.requestAction(station, { ...action, names: [name] }, name);
    },
    atStorageDoor() {
      return actors.some(({ root }) =>
        Math.abs(root.position.z - halfDepth) < .83 &&
        Math.abs(root.position.x - doorCenters[0]) < .72);
    },
  };
}
