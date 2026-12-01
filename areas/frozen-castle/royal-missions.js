import { BALCONY_HEIGHT } from './staircase.js';

const bannerSite = { x: 2.7, z: 10.5 };
const bellSite = { x: -7.25, z: -18.15 };
const bannerRaiseTime = 1.5;
const bellSwingTime = 2.6;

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
  let rang = false;
  let bannerTime = 0;
  let bellRemaining = 0;

  function setThroneOccupied(occupied) {
    throneOccupied = occupied;
    if (!occupied || seatedOnce) return;
    seatedOnce = true;
    onMissionComplete();
  }

  const interactions = [
    {
      ...bannerSite, anchorY: BALCONY_HEIGHT + 0.85, radius: 1.65, label: 'Raise the Royal Banner', silent: true,
      reachable: player => player.y >= BALCONY_HEIGHT + 1.35 && player.z >= bannerSite.z,
      get active() { return isActive() && stairsComplete() && !raised; },
      act() {
        if (!this.active) return;
        raised = true;
        if (reducedMotion()) bannerTime = bannerRaiseTime;
        poseBanner(bannerTime, reducedMotion());
        playCue(bannerCue);
        onMissionComplete();
      },
    },
    {
      ...bellSite, anchorY: 1.6, radius: 2.1, label: 'Ring the Terrace Bell', silent: true,
      get active() { return isActive(); },
      act() {
        if (!this.active) return;
        bellRemaining = bellSwingTime;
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
      mission('banner', 'Raise the Royal Banner', () => raised),
      mission('bell', 'Ring the Terrace Bell', () => rang),
    ],
    get hint() {
      if (!seatedOnce) return 'Sit on the Ice Throne at the far end of the hall.';
      if (!raised) return 'Follow the ice staircase to the balcony and raise the banner.';
      if (!rang) return 'Find the bell outside the north arch and ring it.';
      return '';
    },
  };

  return {
    interactions, missionStatus, setThroneOccupied,
    get throneOccupied() { return throneOccupied; },
    get bellRinging() { return bellRemaining > 1.3; },
    reset() {
      throneOccupied = seatedOnce = raised = rang = false;
      bannerTime = bellRemaining = 0;
      poseBanner(0, true);
      poseBell(0, true);
    },
    update(dt) {
      const still = reducedMotion();
      if (raised) {
        bannerTime += dt;
        poseBanner(still ? bannerRaiseTime : bannerTime, still);
      }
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

function buildBanner(THREE, { architecture, group, part, beam, materials }) {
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
  const flag = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  flag.name = 'Royal banner cloth';
  flag.frustumCulled = false;
  rig.add(flag);

  return (time, still) => {
    const raised = THREE.MathUtils.smoothstep(time, 0, bannerRaiseTime);
    const crossbarY = 1.02 + 1.25 * raised;
    const unfurl = 0.14 + 0.86 * raised;
    crossbar.position.y = crossbarY;
    flag.scale.y = unfurl;
    flag.position.y = crossbarY - 1.37 * unfurl / 2;
    lever.rotation.x = 0.42 - 0.94 * raised;
    for (let i = 0; i < positions.count; i++) {
      const hang = (0.685 - positions.getY(i)) / 1.37;
      const wave = still ? 0 : Math.sin(time * 4.6 + positions.getX(i) * 5.1 + hang * 3.4);
      positions.setZ(i, raised * hang * wave * 0.17);
    }
    positions.needsUpdate = true;
    geometry.computeVertexNormals();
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
