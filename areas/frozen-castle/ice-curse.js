import { createHumanoidCharacter } from '../../core/humanoid/character-builder.js';

const villainSite = { x: 16.93, y: 0, z: -2.12 };
const releaseTime = 1.9;
const curseCue = [
  [57, { duration: 0.64, level: 0.16, wave: 'triangle', endPitch: 47 }],
  [65, { duration: 0.82, level: 0.10 }, 0.16],
  [53, { duration: 0.72, level: 0.12, wave: 'triangle' }, 0.34],
];
const releaseCue = [
  [69, { duration: 0.65, level: 0.14 }],
  [76, { duration: 0.64, level: 0.10 }, 0.23],
  [81, { duration: 0.95, level: 0.13 }, 0.38],
  [88, { duration: 1.0, level: 0.11 }, 0.64],
];

export function buildIceCurse(THREE, scene, builder, npcs, { isActive, reducedMotion, playCue, notify }) {
  buildDarkElsa(THREE, builder);
  const origin = npcs.goodElsa.position.clone();
  const wave = builder.group('Elsa thawing light', origin.x, origin.y, origin.z);
  const waveMaterial = new THREE.MeshBasicMaterial({
    color: 0xa1f2ff, side: THREE.DoubleSide, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.77, 1, 56), waveMaterial);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.17;
  wave.add(ring);
  const glow = new THREE.PointLight(0xaff4ff, 0, 14, 2);
  glow.position.y = 1.33;
  wave.add(glow);
  wave.visible = false;

  const sky = scene.background;
  const fog = scene.fog.color;
  const daySky = sky.clone();
  const dayFog = fog.clone();
  const nightSky = new THREE.Color(0x15172f);
  const nightFog = new THREE.Color(0x303654);
  const hemisphere = scene.children.find(node => node.isHemisphereLight);
  const sunlight = scene.children.find(node => node.isDirectionalLight);
  const hemisphereDay = hemisphere.intensity;
  const sunlightDay = sunlight.intensity;

  let frozen = false;
  let darkness = 0;
  let thawElapsed = null;

  function poseSky() {
    sky.copy(daySky).lerp(nightSky, darkness);
    fog.copy(dayFog).lerp(nightFog, darkness);
    hemisphere.intensity = hemisphereDay * (1 - darkness * 0.53);
    sunlight.intensity = sunlightDay * (1 - darkness * 0.65);
  }

  const interaction = {
    x: villainSite.x, z: villainSite.z, anchorY: 1.55,
    radius: 2.5, label: 'Talk to Dark Elsa', silent: true,
    reachable: player => Math.abs(player.y - 1.68) < 0.95,
    get active() { return isActive() && !frozen; },
    act() {
      if (!this.active) return;
      frozen = true;
      npcs.setFrozen(true);
      if (reducedMotion()) {
        darkness = 1;
        poseSky();
      }
      playCue(curseCue);
      notify?.('Dark Elsa froze the castle! Find Elsa in the throne hall.');
    },
  };

  function clearWave() {
    thawElapsed = null;
    wave.visible = false;
    glow.intensity = 0;
    waveMaterial.opacity = 0;
  }

  return {
    interaction,
    get frozen() { return frozen; },
    get hint() { return 'Approach Elsa in the throne hall to break the ice curse.'; },
    update(dt, player) {
      const still = reducedMotion();
      const target = frozen && thawElapsed === null ? 1 : 0;
      if (darkness !== target) {
        darkness = still ? target : darkness < target ? Math.min(target, darkness + dt) : Math.max(target, darkness - dt);
        poseSky();
      }

      if (frozen && thawElapsed === null && player &&
          Math.hypot(player.x - origin.x, player.z - origin.z) < 2.5 &&
          Math.abs(player.y - origin.y - 1.68) < 0.95) {
        thawElapsed = 0;
        wave.visible = true;
        playCue(releaseCue);
      }

      if (thawElapsed === null) return;
      thawElapsed += dt;
      const progress = Math.min(1, thawElapsed / releaseTime);
      ring.scale.setScalar(still ? 2.55 : 0.6 + 41 * progress);
      const shine = Math.sin(Math.PI * progress);
      waveMaterial.opacity = shine * (still ? 0.33 : 0.64);
      glow.intensity = shine * 38;
      if (progress < 1) return;

      clearWave();
      frozen = false;
      npcs.setFrozen(false);
      darkness = 0;
      poseSky();
      notify?.('Elsa broke the curse. The castle is warm again!');
    },
    reset() {
      frozen = false;
      npcs.setFrozen(false);
      darkness = 0;
      clearWave();
      poseSky();
    },
  };
}

function buildDarkElsa(THREE, { group, part, ice, solid, materials }) {
  const actor = group('Dark Elsa', villainSite.x, villainSite.y, villainSite.z);
  actor.rotation.y = -Math.PI / 2;
  const character = createHumanoidCharacter({
    id: 'castle-dark-elsa',
    body: { preset: 'slim', height: 1.79, headSize: 1.09 },
    skin: { color: '#e9bdb7' },
    face: { preset: 'oval', expression: 'serious', eyeColor: '#9f334d' },
    hair: { style: 'bun', color: '#e1e4f4' },
    clothing: {
      top: { style: 'jacket', color: '#1b1626', trimColor: '#5b233e' },
      bottom: { style: 'trousers', color: '#25202d' },
      footwear: { style: 'boots', color: '#14121b' },
    },
  });
  actor.add(character.root);
  const hips = character.joints.get('hips');
  const chest = character.joints.get('chest');
  const head = character.joints.get('head');
  const black = ice(0x171320);
  const red = ice(0xc52f43, 0x4f0817);
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.34, 0.88, 10), black);
  skirt.position.y = -0.44;
  hips.add(skirt);

  const cloak = new THREE.BufferGeometry();
  cloak.setAttribute('position', new THREE.Float32BufferAttribute([
    -0.21, 0.14, -0.08, 0, 0.19, -0.08, 0.21, 0.14, -0.08,
    -0.46, -1.34, -0.43, 0, -1.41, -0.51, 0.46, -1.34, -0.43,
  ], 3));
  cloak.setIndex([0, 3, 4, 0, 4, 1, 1, 4, 5, 1, 5, 2]);
  cloak.computeVertexNormals();
  const lining = new THREE.MeshLambertMaterial({ color: 0x211727, flatShading: true, side: THREE.DoubleSide });
  const cape = new THREE.Mesh(cloak, lining);
  cape.name = 'Dark Elsa black cloak';
  chest.add(cape);
  part(chest, 'gem', red, 0, 0.14, 0.14, 0.068, 0.099, 0.036);
  part(chest, 'gem', materials.deep, 0, -0.08, 0.15, 0.043, 0.065, 0.026);

  const hornGeometry = new THREE.ConeGeometry(0.055, 0.19, 6);
  for (const side of [-1, 1]) {
    const horn = new THREE.Mesh(hornGeometry, red);
    horn.name = 'Dark Elsa red horn';
    horn.position.set(side * 0.093, 0.293, 0.012);
    horn.rotation.set(-0.20, 0, side * -0.34);
    head.add(horn);
  }

  solid(villainSite.x, villainSite.z, 0.76, 0.69, 1.95);
}
