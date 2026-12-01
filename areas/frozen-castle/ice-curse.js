import { createHumanoidCharacter } from '../../core/humanoid/character-builder.js';

const villainSite = { x: 18.95, y: 0, z: -2.10 };
const releaseTime = 1.9;
const curseCastTime = 1.45;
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
  const darkElsa = buildDarkElsa(THREE, builder);
  const goodElsa = npcs.goodElsa;
  const origin = goodElsa.actor.position.clone();
  const darkPose = spellJoints(darkElsa.joints);
  const goodPose = spellJoints(goodElsa.joints);
  const darkYaw = darkElsa.actor.rotation.y;
  const { smoothstep } = THREE.MathUtils;
  const shadow = buildShadowWave(THREE, builder);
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
  let curseElapsed = null;
  let approachYaw = darkYaw;
  let curseYaw = darkYaw;
  let thawYaw = 0;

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
      curseElapsed = 0;
      curseYaw = approachYaw;
      shadow.pose(0, curseYaw, reducedMotion());
      npcs.setFrozen(true);
      if (reducedMotion()) {
        darkness = 1;
        poseSky();
      }
      playCue(curseCue);
      notify?.('Dark Elsa froze the castle! Find Elsa in the throne hall.');
    },
  };

  function resetDarkPose() {
    shadow.hide();
    darkElsa.actor.rotation.y = darkYaw;
    darkElsa.cape.rotation.x = 0;
    for (const joint of Object.values(darkPose)) joint.rotation.set(0, 0, 0);
  }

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
      if (player && !frozen) {
        approachYaw = Math.atan2(player.x - villainSite.x, player.z - villainSite.z);
      }
      if (curseElapsed !== null) {
        curseElapsed += dt;
        if (curseElapsed >= curseCastTime) {
          curseElapsed = null;
          resetDarkPose();
        }
      }

      const target = frozen && thawElapsed === null ? 1 : 0;
      if (darkness !== target) {
        darkness = still ? target : darkness < target ? Math.min(target, darkness + dt) : Math.max(target, darkness - dt);
        poseSky();
      }

      if (frozen && thawElapsed === null && player &&
          Math.hypot(player.x - origin.x, player.z - origin.z) < 2.5 &&
          Math.abs(player.y - origin.y - 1.68) < 0.95) {
        thawElapsed = 0;
        thawYaw = Math.atan2(player.x - origin.x, player.z - origin.z);
        wave.visible = true;
        playCue(releaseCue);
      }

      if (thawElapsed === null) return;
      thawElapsed += dt;
      const progress = Math.min(1, thawElapsed / releaseTime);
      const spread = Math.max(0, (progress - 0.16) / 0.84);
      ring.scale.setScalar(still ? 2.55 : 0.6 + 41 * spread);
      const shine = Math.sin(Math.PI * spread);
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
    poseCast(still) {
      if (curseElapsed !== null) {
        const t = curseElapsed / curseCastTime;
        const raise = still ? 0.72 : smoothstep(t, 0, 0.29) * (1 - smoothstep(t, 0.69, 1));
        const sweep = still ? 0.34 : smoothstep(t, 0.26, 0.57) * (1 - smoothstep(t, 0.66, 1));
        darkElsa.actor.rotation.y = curseYaw;
        darkPose.chest.rotation.set(0.14 * sweep, -0.21 * raise + 0.4 * sweep, -0.09 * raise);
        darkPose.head.rotation.x = -0.16 * raise + 0.13 * sweep;
        darkPose.leftShoulder.rotation.set(-1.56 * raise + 0.29 * sweep, 0, 0.25 * raise + 0.48 * sweep);
        darkPose.leftElbow.rotation.x = -1.12 * raise + 0.98 * sweep;
        darkPose.rightShoulder.rotation.set(-0.57 * sweep, 0, -0.43 * raise);
        darkPose.rightElbow.rotation.x = -0.63 * raise;
        darkElsa.cape.rotation.x = -0.14 * sweep;
        shadow.pose(t, curseYaw, still);
      }

      if (thawElapsed !== null) {
        const t = thawElapsed / releaseTime;
        const gather = still ? 0.45 : smoothstep(t, 0, 0.17) * (1 - smoothstep(t, 0.18, 0.45));
        const open = still ? 0.70 : smoothstep(t, 0.18, 0.48) * (1 - smoothstep(t, 0.72, 1));
        goodElsa.actor.rotation.y = thawYaw;
        goodPose.chest.rotation.z = 0.09 * gather - 0.055 * open;
        goodPose.head.rotation.set(0.16 * gather - 0.18 * open, 0, 0);
        goodPose.leftShoulder.rotation.set(-0.72 * gather - 0.86 * open, 0, 0.18 * gather + 1.12 * open);
        goodPose.rightShoulder.rotation.set(-0.72 * gather - 0.86 * open, 0, -0.18 * gather - 1.12 * open);
        goodPose.leftElbow.rotation.x = -1.21 * gather - 0.15 * open;
        goodPose.rightElbow.rotation.x = -1.21 * gather - 0.15 * open;
      }
    },
    reset() {
      frozen = false;
      curseElapsed = null;
      approachYaw = curseYaw = darkYaw;
      resetDarkPose();
      npcs.setFrozen(false);
      darkness = 0;
      clearWave();
      poseSky();
    },
  };
}

function buildShadowWave(THREE, { group, part }) {
  const { x, y, z } = villainSite;
  const effect = group('Dark Elsa shadow burst', x, y, z);
  effect.visible = false;

  const orbMaterial = new THREE.MeshBasicMaterial({
    color: 0x964cd6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const orb = part(effect, 'gem', orbMaterial, 0.04, 1.44, 0.53, 1, 1, 1);
  const waveMaterial = new THREE.MeshBasicMaterial({
    color: 0x33234d, side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false,
  });
  const rimMaterial = new THREE.MeshBasicMaterial({
    color: 0xbe73e9, side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false,
    blending: THREE.AdditiveBlending,
  });
  const wave = new THREE.Mesh(new THREE.RingGeometry(0.72, 1, 56), waveMaterial);
  wave.name = 'Dark Elsa shadow wave';
  const rim = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 56), rimMaterial);
  for (const [mesh, height] of [[wave, 0.057], [rim, 0.071]]) {
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = height;
    effect.add(mesh);
  }
  const { clamp, smoothstep } = THREE.MathUtils;

  return {
    pose(progress, yaw, still) {
      effect.visible = true;
      effect.rotation.y = yaw;

      const charge = smoothstep(progress, 0, 0.24) * (1 - smoothstep(progress, 0.30, 0.46));
      orb.visible = charge > 0;
      orb.scale.setScalar(0.07 + 0.16 * charge);
      orbMaterial.opacity = charge * 0.72;

      const spread = clamp((progress - 0.27) / 0.73, 0, 1);
      const edge = Math.sin(Math.PI * spread) ** 0.8;
      const radius = still ? 2.7 : 0.75 + spread ** 1.14 * 46;
      wave.scale.setScalar(radius);
      rim.scale.setScalar(radius);
      waveMaterial.opacity = edge * (still ? 0.26 : 0.47);
      rimMaterial.opacity = edge * (still ? 0.26 : 0.7);
    },
    hide() { effect.visible = false; },
  };
}

function spellJoints(joints) {
  return Object.fromEntries(['head', 'chest', 'leftShoulder', 'rightShoulder', 'leftElbow', 'rightElbow']
    .map(name => [name, joints.get(name)]));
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
  return { actor, joints: character.joints, cape };
}
