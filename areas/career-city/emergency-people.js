import { createAnimationDistanceGate } from '../../core/animation-distance.js';
import { createHumanoidCharacter } from '../../core/humanoid/character-builder.js';
import { createNpcWalk } from '../../core/humanoid/walk.js';
import { fireStationDeck } from './fire-station.js';
import { worldPoint } from './layout.js';
import { curb } from './streets.js';

const profiles = {
  firefighter: ['#bd744e', '#e88738', '#3d4e55', '#372829', 1.82],
  paramedic: ['#8c543d', '#52a895', '#394f5d', '#282126', 1.69],
  police: ['#d59b72', '#466a9d', '#2b3d58', '#513229', 1.78],
  patient: ['#a97255', '#e5b652', '#577585', '#362d30', 1.67],
  suspect: ['#c58a67', '#94649f', '#565374', '#2f242b', 1.73],
};
const fireCrew = [
  { name: 'Firefighter at dispatch', x: 7.15, z: -2.75, yaw: -0.7, base: curb,
    profile: ['#bd744e', '#e88738', '#3d4e55', '#372829', 1.82] },
  { name: 'Firefighter checking gear', x: -4.0, z: -8.88, yaw: -2.15, base: curb,
    profile: ['#925b43', '#d87938', '#35434b', '#352424', 1.72] },
  { name: 'Firefighter near the pole', x: 5.12, z: -6.06, yaw: 1.05, base: fireStationDeck,
    profile: ['#daaa87', '#e39a4a', '#4c5658', '#76503c', 1.78] },
  { name: 'Firefighter in the locker room', x: -7.55, z: -8.59, yaw: -0.9, base: fireStationDeck,
    profile: ['#aa7358', '#d67a31', '#334650', '#3b292c', 1.68] },
  { name: 'Firefighter in the day room', x: -6.83, z: 1.65, yaw: -1.44, base: fireStationDeck,
    profile: ['#e6b895', '#e49d49', '#47545a', '#6f4537', 1.87] },
];

function batchUniform(THREE, rig, head, mode, material) {
  // Bake rigid parts into the joint that moves them. Staff have a stationary
  // uniform and a turning head, while the suspect retains every gait joint.
  const batches = new Map(), originals = new Set(), inks = new Set();
  const local = new THREE.Matrix4(), normals = new THREE.Matrix3();
  const position = new THREE.Vector3(), normal = new THREE.Vector3();
  rig.root.updateWorldMatrix(true, true);
  for (const mesh of rig.meshes) {
    let headPart = false;
    for (let node = mesh.parent; node !== rig.root; node = node.parent) {
      if (node === head) { headPart = true; break; }
    }
    const parent = mode === 'suspect' ? mesh.parent : mode !== 'patient' && headPart ? head : rig.root;
    if (!batches.has(parent)) batches.set(parent, { positions: [], directions: [], colors: [], indices: [] });
    const { positions, directions, colors, indices } = batches.get(parent);
    local.copy(parent.matrixWorld).invert().multiply(mesh.matrixWorld);
    normals.getNormalMatrix(local);
    const { attributes, index } = mesh.geometry;
    const { r, g, b } = mesh.material.color;
    const start = positions.length / 3;
    for (let i = 0; i < attributes.position.count; i++) {
      position.fromBufferAttribute(attributes.position, i).applyMatrix4(local);
      normal.fromBufferAttribute(attributes.normal, i).applyNormalMatrix(normals);
      positions.push(position.x, position.y, position.z);
      directions.push(normal.x, normal.y, normal.z);
      colors.push(r, g, b);
    }
    for (let i = 0; i < (index?.count ?? attributes.position.count); i++) indices.push(start + (index ? index.getX(i) : i));
    originals.add(mesh.geometry);
    inks.add(mesh.material);
    mesh.removeFromParent();
  }
  for (const [parent, { positions, directions, colors, indices }] of batches) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(directions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    parent.add(new THREE.Mesh(geometry, material));
  }
  for (const geometry of originals) geometry.dispose();
  for (const material of inks) material.dispose();
  rig.meshes.length = 0;
  rig.contacts.length = 0;
}

export function createServicePerson(THREE, kit, parent, id, name, profile = profiles[id]) {
  const [skin, top, pants, hair, height] = profile;
  const rig = createHumanoidCharacter({
    id: 'career-' + id,
    body: { height, headSize: 1.12 },
    skin: { color: skin },
    hair: { color: hair, style: id === 'paramedic' ? 'short' : 'side_parted' },
    face: { expression: id === 'suspect' ? 'neutral' : 'smile' },
    clothing: { top: { style: 'long_sleeve_shirt', color: top, trimColor: top },
      bottom: { style: 'trousers', color: pants }, footwear: { style: 'boots', color: '#343f4a' } },
  });
  const root = new THREE.Group();
  root.name = name;
  root.add(rig.root);
  parent.add(root);
  const head = rig.joints.get('head');
  const chest = rig.joints.get('chest');
  batchUniform(THREE, rig, head, id, kit.characterMaterial);
  const { part } = kit;
  if (id === 'firefighter') {
    part(head, 'disc', 0xe79f36, 0, 0.207, 0.012, 0.27, 0.13, 0.27);
    part(head, 'disc', 0xf2bd4b, 0, 0.17, 0.03, 0.32, 0.033, 0.33);
    part(chest, 'box', 0xf2d07a, 0, -0.118, 0.091, 0.28, 0.035, 0.055);
  } else if (id === 'police') {
    part(head, 'disc', 0x32476c, 0, 0.226, 0.012, 0.256, 0.078, 0.254);
    part(head, 'box', 0x293b56, 0, 0.19, 0.154, 0.227, 0.028, 0.073);
    part(chest, 'gem', 0xecc779, 0.107, 0.034, 0.14, 0.086, 0.1, 0.038);
  } else if (id === 'paramedic') {
    part(chest, 'box', 0xf1e9d0, 0.108, 0.031, 0.142, 0.095, 0.07, 0.021);
  }
  return { root, rig, head };
}

export function stationStaff(THREE, scene, kit, services, reducedMotion, notify) {
  const tips = {
    paramedic: 'Park with the rear doors close to the patient. Load the stretcher, then return to the ambulance bay.',
    police: 'Follow the dispatch marker to the Bank. Step out near the suspect and ask them to stop.',
  };
  const staff = services.flatMap(service => {
    const { id, title, lot } = service;
    if (id === 'firefighter') return fireCrew.map(crew => {
      const { root, head } = createServicePerson(THREE, kit, scene, id, crew.name, crew.profile);
      const [x, z] = worldPoint(lot, crew.x, crew.z);
      root.position.set(x, crew.base, z);
      root.rotation.y = lot.yaw + crew.yaw;
      return { root, head, pose: createAnimationDistanceGate() };
    });
    const { root, head } = createServicePerson(THREE, kit, scene, id, title + ' on duty');
    const [x, z] = worldPoint(lot, 7.7, id === 'police' ? -4.1 : -5.02);
    root.position.set(x, curb, z);
    root.rotation.y = lot.yaw - 0.35;
    return { root, head, pose: createAnimationDistanceGate(),
      interaction: { label: 'Ask the ' + title.toLowerCase(), x, z, radius: 1.65, anchorY: 1.54, act: () => notify(tips[id]) } };
  });
  let time = 0;
  return {
    interactions: staff.flatMap(entry => entry.interaction ? [entry.interaction] : []),
    update(dt, viewer) {
      time += dt;
      for (const [index, { root, head, pose }] of staff.entries()) {
        if (pose(dt, viewer, root.position)) head.rotation.y = reducedMotion() ? 0 : 0.16 * Math.sin(time * 0.8 + index);
      }
    },
  };
}

export function createSuspect(THREE, kit, scene) {
  const { root, rig } = createServicePerson(THREE, kit, scene, 'suspect', 'Bank suspect');
  const walk = createNpcWalk(rig, { strideScale: 1.28, armSwing: 1.3 });
  const shouldPose = createAnimationDistanceGate();
  let index, route, distance;
  root.visible = false;
  return {
    root,
    begin(point) {
      route = point.route;
      index = 1;
      distance = 0;
      root.position.set(point.x, curb, point.z);
      root.visible = true;
      walk.reset();
    },
    update(dt, viewer, reducedMotion, blocked) {
      const p = root.position;
      const [x, z] = route[index];
      const dx = x - p.x, dz = z - p.z;
      const remaining = Math.hypot(dx, dz);
      const pace = viewer && Math.hypot(viewer.x - p.x, viewer.z - p.z) < 3.2 ? 1.45 : 3.6;
      let step = Math.min(remaining, dt * pace);
      if (remaining > 0) {
        const nextX = p.x + dx / remaining * step, nextZ = p.z + dz / remaining * step;
        if (blocked(nextX, nextZ)) step = 0;
        else { p.x = nextX; p.z = nextZ; }
        root.rotation.y = Math.atan2(dx, dz);
      }
      if (remaining <= step + 0.001) index = (index + 1) % route.length;
      distance += step;
      if (shouldPose(dt, viewer, p)) {
        walk.update(distance, dt, { still: reducedMotion });
        distance = 0;
      }
    },
    stop(viewer) {
      walk.reset();
      root.rotation.y = Math.atan2(viewer.x - root.position.x, viewer.z - root.position.z);
      for (const [index, side] of ['left', 'right'].entries()) {
        rig.joints.get(side + 'Shoulder').rotation.z = index ? 1.2 : -1.2;
        rig.joints.get(side + 'Elbow').rotation.x = -1.26;
      }
    },
    clear() { root.visible = false; },
  };
}
