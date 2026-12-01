import { SURFACE_GAP } from '../../core/geometry.js';
import { addPalaceSign } from './palace.js';
import { buildStaircase, stairSite } from './staircase.js';

const activationSites = [
  { x: 17.90, y: 7.00, z: 18.01 },
  { x: -17.81, y: 7.54, z: 17.81 },
];
const stairSectionDuration = 2;
const beamHeight = 38;
const notes = [
  { pitch: 72, color: 0x70d7ff },
  { pitch: 74, color: 0xa4eeef },
  { pitch: 76, color: 0xb49bff },
  { pitch: 79, color: 0xff8dcf },
  { pitch: 81, color: 0xffd5a1 },
];
const pianoX = 9.68;
const keyLength = 5.8;
const keyWidth = 1.23;
const keySpacing = 1.36;
const keyHeight = 0.17;

const bell = (duration = 0.38, level = 0.14) => ({ duration, level });
const activateCue = [[77, bell(0.29)], [89, bell(0.41, 0.085), 0.055]];
const buildCue = [[61, { ...bell(0.21, 0.11), endPitch: 68, wave: 'triangle' }], [82, bell(), 0.07]];
const restoreCue = [[73, bell(), 0.32], [78, bell(), 0.44], [83, bell(0.55), 0.57]];
const melodyCue = [[74, bell(), 0.35], [85, bell(), 0.51], [81, bell(), 0.68], [88, bell(0.67, 0.18), 0.84]];

export function createCastleActivities(THREE, builder, document, { playCue, reducedMotion, isPlayerGrounded, isActive, onMissionComplete }) {
  const { architecture, group, part, solid, ice, materials: { blue, deep, glass, light, pearl, silver } } = builder;
  const staircase = buildStaircase(THREE, builder, document);
  const { segments } = staircase;
  const crystalGeometry = createCrystalGeometry(THREE);
  const beamGeometry = new THREE.CylinderGeometry(0.16, 0.54, beamHeight, 8, 1, true);

  const activation = activationSites.map((site, i) => {
    const yaw = Math.atan2(-site.x, -site.z);
    const pedestal = group('Ice crystal pedestal', site.x, 0, site.z, architecture);
    pedestal.rotation.y = yaw;
    part(pedestal, 'drum', deep, 0, 0.17, 0, 1.35, 0.34, 1.35);
    part(pedestal, 'drum', glass, 0, 0.37, 0, 1.31, 0.14, 1.31);
    part(pedestal, 'drum', pearl, 0, 0.51, 0, 1.22, 0.17, 1.22);
    part(pedestal, 'gem', silver, 0, 0.35, 1.25, 0.25, 0.19, 0.12);

    const model = group('Activation crystal ' + (i + 1), site.x, 0, site.z);
    model.rotation.y = yaw;
    const material = ice(0x5c859e, 0x1b5c69);
    for (const [x, y, z, width, height, tilt] of [
      [0, 0.59, 0, 1.19, site.y - 0.59, 0],
      [0.69, 0.55, 0.11, 0.49, 4.2, -0.18],
      [-0.66, 0.53, 0.16, 0.44, 3.4, 0.19],
    ]) {
      const shard = new THREE.Mesh(crystalGeometry, material);
      shard.position.set(x, y, z);
      shard.scale.set(width, height, width);
      shard.rotation.z = tilt;
      model.add(shard);
    }
    const sparkles = group('Crystal sparkles', 0, 0, 0, model);
    for (let j = 0; j < 6; j++) part(sparkles, 'gem', light, 0, 0, 0, 0.12, 0.22, 0.12);
    const beamMaterial = new THREE.MeshBasicMaterial({
      color: 0x75e6ff, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    });
    const beam = new THREE.Mesh(beamGeometry, beamMaterial);
    beam.name = 'Crystal sky beam';
    beam.position.y = site.y + beamHeight / 2;
    beam.visible = false;
    model.add(beam);
    solid(site.x, site.z, 2.7, 2.7, site.y);
    return { site, material, sparkles, beam, active: false, charge: 0, burst: 0 };
  });

  let heldKey;
  const music = notes.map((note, i) => {
    const z = (i - (notes.length - 1) / 2) * keySpacing;
    const model = group('Piano key ' + (i + 1), pianoX, 0, z);
    part(architecture, 'box', deep, pianoX, 0.055, z, keyLength + 0.06, 0.11, keyWidth);
    const top = part(model, 'box', i % 2 ? pearl : glass, 0, keyHeight, 0, keyLength, 0.105, keyWidth - 0.045);
    const material = ice(note.color, note.color);
    part(model, 'box', material, -keyLength / 2 + 0.11, 0.228, 0, 0.14, 0.024, 0.87);
    const crystal = group('Musical crystal ' + (i + 1), keyLength / 2 - 0.45, 0, 0, model);
    part(crystal, 'drum', blue, 0, 0.28, 0, 0.32, 0.17, 0.32);
    part(crystal, 'gem', material, 0, 0.58, 0, 0.23, 0.35, 0.23);
    return { ...note, z, top, material, played: false, pulse: 0 };
  });
  const musicSign = group('Crystal melody sign', 12.92, 0, 3.6, architecture);
  musicSign.rotation.y = -Math.PI / 2;
  part(musicSign, 'box', blue, 0, 0.54, 0, 0.15, 1.08, 0.14);
  const boardDepth = 0.12;
  part(musicSign, 'box', deep, 0, 1.09, 0, 1.91, 0.31, boardDepth);
  addPalaceSign(THREE, document, musicSign, 'Step on the piano keys', 0, 1.09, boardDepth / 2 + SURFACE_GAP.detail, 1.86, 0.302);
  solid(12.92, 3.6, 0.29, 1.91, 1.25);

  const missions = {
    get crystals() { return activation.every(crystal => crystal.active); },
    get stairs() { return segments.every(section => section.growth === 1); },
    get melody() { return music.every(crystal => crystal.played); },
  };

  const interactions = [
    ...activation.map(crystal => ({
      x: crystal.site.x, z: crystal.site.z, radius: 2.85, anchorY: 1.6, label: 'Activate crystal', silent: true,
      get active() { return isActive() && !crystal.active; },
      act() {
        if (!this.active) return;
        crystal.active = true;
        crystal.burst = 0.7;
        playCue(activateCue);
        if (missions.crystals) {
          playCue(restoreCue);
          onMissionComplete();
        }
        poseCrystal(crystal, 0);
      },
    })),
    {
      ...stairSite, radius: 2.15, anchorY: 1.12, label: 'Build ice staircase', silent: true,
      reachable: player => player.x >= stairSite.x - 0.9 && player.y < 3.2,
      get active() { return isActive() && segments[0].growth === null; },
      act() {
        if (!this.active) return;
        if (reducedMotion()) {
          for (const section of segments) section.growth = 1;
        } else {
          segments[0].growth = 0;
        }
        staircase.pose();
        playCue(buildCue);
        if (missions.stairs) finishStairs();
      },
    },

  ];

  function finishStairs() {
    playCue(restoreCue);
    onMissionComplete();
  }

  function poseCrystal(crystal, dt) {
    const still = reducedMotion();
    crystal.burst = Math.max(0, crystal.burst - dt);
    if (crystal.active) crystal.charge = still ? 1 : Math.min(1, crystal.charge + dt * 2.9);
    crystal.material.color.setRGB(0.12 + crystal.charge * 0.28, 0.23 + crystal.charge * 0.57, 0.34 + crystal.charge * 0.59);
    crystal.material.emissiveIntensity = 0.22 + crystal.charge * 1.45;
    crystal.beam.visible = crystal.active;
    crystal.beam.material.opacity = crystal.active ? 0.42 + 0.28 * crystal.charge : 0;
    crystal.sparkles.visible = !still && crystal.burst > 0;
    if (!crystal.sparkles.visible) return;
    const phase = 1 - crystal.burst / 0.7;
    crystal.sparkles.children.forEach((sparkle, i) => {
      const angle = i * Math.PI / 3 + phase * 0.55;
      const radius = 1.16 + phase * 0.48;
      sparkle.position.set(Math.cos(angle) * radius, 1.5 + phase * 3.1 + i % 3 * 0.84, Math.sin(angle) * radius);
    });
  }

  function stepOnKey(player) {
    const key = player && player.y < 2.35 && isPlayerGrounded() && Math.abs(player.x - pianoX) <= keyLength / 2
      ? music.find(note => Math.abs(player.z - note.z) <= keyWidth / 2)
      : undefined;
    if (key === heldKey) return;
    heldKey = key;
    if (!key) return;
    const finished = missions.melody;
    key.played = true;
    key.pulse = 0.52;
    playCue([[key.pitch, bell(0.63, 0.18)]]);
    if (!finished && missions.melody) {
      playCue(melodyCue);
      onMissionComplete();
    }
  }

  function poseMusic(key, dt) {
    key.pulse = Math.max(0, key.pulse - dt);
    key.top.position.y = keyHeight - (key === heldKey && !reducedMotion() ? 0.06 : 0);
    key.material.emissiveIntensity = (key === heldKey ? 1.5 : key.played ? 0.42 : 0.14) + key.pulse * 1.25;
  }

  const missionStatus = {
    missions: [
      {
        id: 'crystals', title: 'Activate ice crystals', total: activation.length,
        get current() { return activation.reduce((count, crystal) => count + Number(crystal.active), 0); },
        get complete() { return missions.crystals; },
      },
      {
        id: 'stairs', title: 'Build the ice staircase', total: 1,
        get current() { return Number(missions.stairs); },
        get complete() { return missions.stairs; },
      },
      {
        id: 'melody', title: 'Play the crystal melody', total: music.length,
        get current() { return music.reduce((count, crystal) => count + Number(crystal.played), 0); },
        get complete() { return missions.melody; },
      },
    ],
    get hint() {
      if (!missions.crystals) return 'Find the two crystals outside, beside the front terrace railing.';
      if (!missions.stairs) return segments[0].growth === null
        ? 'Build the staircase from the hall.' : 'Wait for the ice staircase to finish forming.';
      if (!missions.melody) return 'Walk across all five crystal piano keys on the right side of the hall.';
      return '';
    },
  };

  return {
    missions, interactions, staircase,
    missionStatus,
    reset() {
      for (const crystal of activation) {
        Object.assign(crystal, { active: false, charge: 0, burst: 0 });
        poseCrystal(crystal, 0);
      }
      for (const section of segments) section.growth = null;
      staircase.pose();
      heldKey = undefined;
      for (const crystal of music) {
        Object.assign(crystal, { played: false, pulse: 0 });
        poseMusic(crystal, 0);
      }
    },
    update(dt, player) {
      if (segments[0].growth !== null && !missions.stairs) {
        let remaining = dt / stairSectionDuration;
        const instant = reducedMotion();
        for (const section of segments) {
          if (section.growth === 1) continue;
          const growth = section.growth ?? 0;
          section.growth = instant ? 1 : Math.min(1, growth + remaining);
          if (section.growth < 1) break;
          remaining = Math.max(0, remaining - (1 - growth));
        }
        staircase.pose();
        if (missions.stairs) finishStairs();
      }
      for (const crystal of activation) poseCrystal(crystal, dt);
      stepOnKey(player);
      for (const crystal of music) poseMusic(crystal, dt);
    },
  };
}

function createCrystalGeometry(THREE) {
  const sides = 6;
  const rings = [[0, 0.54], [0.17, 1], [0.69, 0.87]];
  const positions = [];
  const indices = [];
  for (const [y, radius] of rings) {
    for (let i = 0; i < sides; i++) {
      const angle = i * 2 * Math.PI / sides;
      positions.push(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    }
  }
  const tip = positions.length / 3;
  const base = tip + 1;
  positions.push(0, 1, 0, 0, 0, 0);
  for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides;
    indices.push(i, next, base, i + 2 * sides, tip, next + 2 * sides);
    for (let band = 0; band < rings.length - 1; band++) {
      const lower = band * sides;
      const upper = lower + sides;
      indices.push(lower + i, upper + i, lower + next, lower + next, upper + i, upper + next);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
