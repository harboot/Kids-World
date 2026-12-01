import { BALCONY_HEIGHT } from './staircase.js';
import { HALL_COLUMN_ROWS, HALL_COLUMN_X, snowflake } from './palace.js';

const bannerSite = { x: 2.7, z: 10.5 };
const bellSite = { x: -7.25, z: -18.15 };
const bannerRaiseTime = 1.5;
const bellSwingTime = 2.6;
const saluteDuration = 5;

const bannerCue = [
  [62, { duration: 0.3, level: 0.12, wave: 'triangle' }],
  [69, { duration: 0.36, level: 0.13, wave: 'triangle' }, 0.14],
  [74, { duration: 0.56, level: 0.12 }, 0.32],
];
const bellCue = [
  [67, { duration: 0.9, level: 0.21, wave: 'triangle' }],
  [79, { duration: 0.54, level: 0.12 }],
  [86, { duration: 0.37, level: 0.075 }],
  [67, { duration: 1.35, level: 0.1, wave: 'triangle' }, 0.61],
  [79, { duration: 0.52, level: 0.05 }, 0.61],
];

export function buildRoyalMissions(THREE, builder, { playCue, reducedMotion, isActive, onMissionComplete, stairsComplete }) {
  const poseBanner = buildBanner(THREE, builder);
  const poseBell = buildBell(THREE, builder);
  let throneOccupied = false;
  let seatedOnce = false;
  let raised = false;
  let raisedOnce = false;
  let rang = false;
  let bannerTime = 0;
  let bellRemaining = 0;
  let saluteRemaining = 0;
  let bannerWaveTime = 0;

  function setThroneOccupied(occupied) {
    throneOccupied = occupied;
    if (!occupied || seatedOnce) return;
    seatedOnce = true;
    onMissionComplete();
  }

  const interactions = [
    {
      ...bannerSite, anchorY: BALCONY_HEIGHT + 0.85, radius: 1.65, silent: true,
      get label() { return raised ? 'Lower the Royal Banner' : 'Raise the Royal Banner'; },
      reachable: player => player.y >= BALCONY_HEIGHT + 1.35 && player.z >= bannerSite.z,
      get active() { return isActive() && stairsComplete(); },
      act() {
        if (!this.active) return;
        raised = !raised;
        const still = reducedMotion();
        if (still) bannerTime = raised ? bannerRaiseTime : 0;
        poseBanner(bannerTime, bannerWaveTime, still);
        playCue(raised ? bannerCue : [[62, { duration: 0.35, level: 0.10, wave: 'triangle' }]]);
        if (raised && !raisedOnce) {
          raisedOnce = true;
          onMissionComplete();
        }
      },
    },
    {
      ...bellSite, anchorY: 1.6, radius: 2.1, label: 'Ring the Terrace Bell', silent: true,
      get active() { return isActive(); },
      act() {
        if (!this.active) return;
        bellRemaining = bellSwingTime;
        saluteRemaining = saluteDuration;
        playCue(bellCue);
        if (rang) return;
        rang = true;
        onMissionComplete();
      },
    },
  ];

  const missionStatus = {
    missions: [
      mission('throne', 'Sit on the Ice Throne', () => seatedOnce),
      mission('banner', 'Raise the Royal Banner', () => raisedOnce),
      mission('bell', 'Ring the Terrace Bell', () => rang),
    ],
    get hint() {
      if (!seatedOnce) return 'Sit on the Ice Throne at the far end of the hall.';
      if (!raisedOnce) return 'Follow the ice staircase to the balcony and raise the banner.';
      if (!rang) return 'Find the bell outside the north arch and ring it.';
      return '';
    },
  };

  return {
    interactions, missionStatus, setThroneOccupied,
    get throneOccupied() { return throneOccupied; },
    get bellRinging() { return saluteRemaining > 0; },
    reset() {
      throneOccupied = seatedOnce = raised = raisedOnce = rang = false;
      bannerTime = bannerWaveTime = bellRemaining = saluteRemaining = 0;
      poseBanner(0, 0, true);
      poseBell(0, true);
    },
    update(dt) {
      const still = reducedMotion();
      const targetTime = raised ? bannerRaiseTime : 0;
      if (bannerTime !== targetTime || raised) {
        bannerTime = still ? targetTime : raised ? Math.min(targetTime, bannerTime + dt) : Math.max(0, bannerTime - dt);
        bannerWaveTime = still ? 0 : bannerWaveTime + dt;
        poseBanner(bannerTime, bannerWaveTime, still);
      }
      saluteRemaining = Math.max(0, saluteRemaining - dt);
      if (bellRemaining > 0) {
        bellRemaining = Math.max(0, bellRemaining - dt);
        poseBell(bellRemaining, still);
      }
    },
  };
}

function mission(id, title, complete) {
  return {
    id, title, total: 1,
    get current() { return Number(complete()); },
    get complete() { return complete(); },
  };
}

function buildBanner(THREE, builder) {
  const { architecture, group, part, beam, materials } = builder;
  const revealHallBanners = buildHallBanners(THREE, builder);
  const mast = group('Royal banner mast', bannerSite.x, BALCONY_HEIGHT, bannerSite.z - 0.37, architecture);
  for (const x of [-0.87, 0.87]) {
    beam(mast, materials.blue, [x, 0.08, 0], [x, 2.3, 0], 0.11);
    part(mast, 'gem', materials.silver, x, 2.33, 0, 0.16, 0.2, 0.16);
  }
  const rig = group('Royal banner', bannerSite.x, BALCONY_HEIGHT, bannerSite.z - 0.37);
  const crossbar = beam(rig, materials.silver, [-0.93, 0, 0], [0.93, 0, 0], 0.065);
  const handle = group('Banner lever', bannerSite.x, BALCONY_HEIGHT + 0.69, bannerSite.z);
  part(handle, 'box', materials.blue, 0, -0.41, -0.14, 0.16, 0.56, 0.17);
  part(handle, 'box', materials.deep, 0, -0.11, -0.16, 0.28, 0.33, 0.25);
  const lever = group('Banner lever handle', 0, 0, 0, handle);
  beam(lever, materials.silver, [0, 0, 0], [0, 0.28, 0], 0.065);
  part(lever, 'ball', materials.lilac, 0, 0.31, 0, 0.084, 0.084, 0.084);

  const geometry = new THREE.PlaneGeometry(1.64, 1.37, 12, 12);
  const positions = geometry.attributes.position;
  const colors = [];
  const border = new THREE.Color(0xc4f2f9);
  const cloth = new THREE.Color(0x355f9a);
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const trim = Math.abs(x) > 0.67 || Math.abs(y) > 0.56;
    const crest = Math.abs(x) + Math.abs(y) < 0.27 && (Math.abs(x) < 0.072 || Math.abs(y) < 0.072 ||
      Math.abs(Math.abs(x) - Math.abs(y)) < 0.065);
    const color = trim || crest ? border : cloth;
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const drape = group('Royal banner drape', 0, 0, 0, rig);
  const flag = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  flag.name = 'Royal banner cloth';
  flag.position.y = -1.37 / 2;
  drape.add(flag);

  return (time, waveTime, still) => {
    const raised = THREE.MathUtils.smoothstep(time, 0, bannerRaiseTime);
    const crossbarY = 1.02 + 1.25 * raised;
    const unfurl = 0.14 + 0.86 * raised;
    crossbar.position.y = crossbarY;
    drape.scale.y = unfurl;
    drape.position.y = crossbarY;
    drape.rotation.x = still ? 0 : raised * Math.sin(waveTime * 1.45) * 0.045;
    lever.rotation.x = 0.42 - 0.94 * raised;
    revealHallBanners(raised);
  };
}

function buildHallBanners(THREE, builder) {
  const { architecture, group, part, beam, batchParts, materials } = builder;
  const { blue, deep, pearl, silver } = materials;
  const wallTop = 5.55;
  const columnTop = 6.28;
  const wallFabric = new THREE.Group();
  const columnFabric = new THREE.Group();

  for (const side of [-1, 1]) {
    for (const z of [-7, 0, 7]) {
      const x = side * 13.28;
      const bar = group('Wall royal banner crossbar', x, wallTop, z, architecture);
      const cloth = group('Wall royal banner', x, 0, z, wallFabric);
      bar.rotation.y = cloth.rotation.y = -side * Math.PI / 2;
      beam(bar, silver, [-0.89, 0, 0], [0.89, 0, 0], 0.085);
      part(cloth, 'box', deep, 0, -0.90, 0, 1.49, 1.8, 0.064);
      for (const edge of [-1, 1]) {
        beam(bar, blue, [edge * 0.64, 0, -0.53], [edge * 0.64, 0, 0], 0.085);
        part(cloth, 'box', pearl, edge * 0.69, -0.915, 0.045, 0.052, 1.72, 0.023);
      }
      part(cloth, 'gem', blue, 0, -1.80, 0, 0.745, 0.53, 0.052);
      part(cloth, 'gem', silver, 0, -0.86, 0.067, 0.28, 0.4, 0.027);
    }

    for (const z of HALL_COLUMN_ROWS.slice(0, -1)) {
      const columnOffset = side * 0.74;
      const x = side * HALL_COLUMN_X - columnOffset;
      const bar = group('Column royal banner crossbar', x, columnTop, z + 0.53, architecture);
      const cloth = group('Hanging royal banner', x, 0, z + 0.53, columnFabric);
      beam(bar, blue, [columnOffset, 0, -0.53], [columnOffset, 0, 0], 0.14);
      beam(bar, silver, [-0.88, 0, 0], [0.88, 0, 0], 0.085);
      for (const edge of [-1, 1]) {
        part(bar, 'gem', silver, edge * 0.89, 0, 0, 0.14, 0.12, 0.12);
        part(cloth, 'box', pearl, edge * 0.69, -1.005, 0.049, 0.06, 1.75, 0.026);
      }
      part(cloth, 'box', deep, 0, -1.06, 0, 1.48, 2.06, 0.07);
      part(cloth, 'gem', blue, 0, -2.08, 0, 0.74, 0.49, 0.03);
      for (const face of [-1, 1]) {
        snowflake(builder, cloth, silver, 0, -0.80, face * 0.063, 0.46);
      }
    }
  }

  const walls = group('Wall royal banner drapes', 0, wallTop, 0);
  const columns = group('Column royal banner drapes', 0, columnTop, 0);
  batchParts(wallFabric, walls);
  batchParts(columnFabric, columns);
  walls.visible = columns.visible = false;

  // Each set is instanced in its own coordinate space, so all twelve
  // banners unfurl using two group transforms and leave their mounts fixed.
  return progress => {
    walls.visible = columns.visible = progress > 0;
    walls.scale.y = columns.scale.y = Math.max(0.03, progress);
  };
}

function buildBell(THREE, { architecture, group, part, beam, ice, solid, materials }) {
  const base = group('Terrace bell frame', bellSite.x, 0, bellSite.z, architecture);
  for (const x of [-0.74, 0.74]) {
    part(base, 'box', materials.deep, x, 0.11, 0, 0.35, 0.22, 0.35);
    beam(base, materials.blue, [x, 0.2, 0], [x, 2.19, 0], 0.17);
    solid(bellSite.x + x, bellSite.z, 0.35, 0.35, 2.2);
  }
  beam(base, materials.pearl, [-0.86, 2.23, 0], [0.86, 2.23, 0], 0.14);
  part(base, 'gem', materials.silver, 0, 2.4, 0, 0.18, 0.21, 0.18);
  const bell = group('Terrace bell', bellSite.x, 2.16, bellSite.z);
  const brass = ice(0xd7ae61);
  const profile = [[0.12, -0.02], [0.27, -0.12], [0.39, -0.28], [0.45, -0.57], [0.54, -0.64],
    [0.51, -0.69], [0.47, -0.66], [0.39, -0.57], [0.33, -0.29], [0.21, -0.16]];
  const shell = new THREE.LatheGeometry(profile.toReversed().map(([x, y]) => new THREE.Vector2(x, y)), 14);
  bell.add(new THREE.Mesh(shell, brass));
  part(bell, 'ball', materials.deep, 0, -0.67, 0, 0.091, 0.102, 0.091);
  part(bell, 'box', brass, 0, -0.89, 0, 0.025, 0.36, 0.025);
  part(bell, 'ball', materials.lilac, 0, -1.08, 0, 0.059, 0.075, 0.059);
  solid(bellSite.x, bellSite.z, 1.08, 1.08, 2.17);
  return (remaining, still) => {
    const phase = (bellSwingTime - remaining) * 8.2;
    bell.rotation.x = still ? 0 : Math.sin(phase) * (remaining / bellSwingTime) * 0.42;
  };
}
