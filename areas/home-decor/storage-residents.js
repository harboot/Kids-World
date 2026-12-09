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
    if (!showering) return;
    for (const [side, phase] of [['left', 0], ['right', Math.PI]]) {
      const shoulder = actor.rig.joints.get(side + 'Shoulder');
      shoulder.rotation.x -= (1.23 + .22 * Math.sin(use.time * 5 + phase)) * use.blend;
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
  strokes.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.08, .46), 1.15);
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
          vertices.setXYZ(i * 2 + j, x * (1 + .7 * t), 2.01 - t * 1.88, z + (goal - z) * t);
        }
      }
      vertices.needsUpdate = true;
    },
    stop() { spray.visible = false; },
  };
}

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

  const inspect = {
    kind: 'inspect-storage', names, front: .63, side: .92, lateral: [-.54, .54],
    faceStation: true, seconds: 2.8, approachTimeout: 25,
  };
  const inspectionStations = [...storageStations, ...bathroom.stations.filter(station => station !== toilet)]
    .map(station => ({
      ...station,
      available: () => station.available() && station.object.position.x < dividerX,
    }));
  const stations = inspectionStations.flatMap((station, i) => i % 4 === 1 ? [station, toilet] : [station]);
  const activities = Object.fromEntries(inspectionStations.map(station => [station.id, inspect]));
  activities[toilet.id] = {
    kind: 'use-storage-toilet', names, faceStation: true, seconds: 3.1, approachTimeout: 27,
    approaches: [[0, 1.02], [-.29, 1.02], [.29, 1.02]],
    onComplete() { bathroom.flush(toilet.object); },
    onFinish: returnToStorage,
  };

  const { minZ, maxHalfWidth } = template.arena;
  const maxZ = halfDepth + 1.53;
  const residents = createResidentEngine(THREE, {
    scene, template, placement, actors, activities, stations, reducedMotion, name: 'Storage Residents',
    waypoints: [[-4.7, .8], [-1.4, 1.6], [-3.8, -1.1]].map(([x, z]) => new THREE.Vector3(x, 0, z)),
    navigationArena: { minZ, maxZ, maxHalfWidth },
    navigationContains(x, z, radius) {
      if (Math.abs(x) + radius > maxHalfWidth || z - radius < minZ || z + radius > maxZ) return false;
      if (Math.abs(z - halfDepth) >= radius) return true;
      return doorCenters.some(center => Math.abs(x - center) + radius < doorWidth / 2);
    },
  });

  let showerBusy = false;
  return {
    ...residents,
    cancel(station) {
      residents.cancel(station);
      const inspection = inspectionStations.find(candidate => candidate.object === station.object);
      if (inspection) residents.cancel(inspection);
    },
    shower() {
      if (showerBusy) return false;
      const nearest = [...actors].sort((a, b) =>
        a.root.position.distanceToSquared(shower.object.position) - b.root.position.distanceToSquared(shower.object.position));
      showerBusy = nearest.some(actor => residents.requestAction(shower, {
        kind: 'storage-shower', names, approaches: [[0, .78]], faceStation: true,
        seconds: 4.5, approachTimeout: 27,
        onUpdate({ time }) { spray.update(.78, time, reducedMotion()); },
        onEnd() { showerBusy = false; spray.stop(); },
        onFinish: returnToStorage,
      }, actor.name));
      return showerBusy;
    },
    atStorageDoor() {
      return actors.some(({ root }) =>
        Math.abs(root.position.z - halfDepth) < .83 &&
        Math.abs(root.position.x - doorCenters[0]) < .72);
    },
  };
}
