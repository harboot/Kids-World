import { createProceduralPose } from '../../core/humanoid/pose.js';

const actions = [
  { id: 'greeting', name: 'Greeting pose', pose: [0, -.12, .17, -.25, .66, -1.24, -.13, -.13] },
  { id: 'runway', name: 'Runway pose', pose: [-.26, -.10, .23, -.15, .42, -.88, -.23, -.28] },
  { id: 'star', name: 'Star pose', pose: [.13, .10, -.12, -.25, .94, -.14, -.25, -.94] },
  { id: 'wave', name: 'Wave', duration: 2.3 },
  { id: 'dance', name: 'Dance', duration: 3.4 },
  { id: 'bow', name: 'Bow', duration: 2.0 },
];

const symbols = [
  [[[-.070,-.041],[0,-.005],[.050,.045]],[[0,-.005],[.060,-.047]],[[0,-.005],[0,.056]]],
  [[[-.069,.042],[-.044,.012],[0,.002],[.038,.032]],[[0,.002],[-.040,-.057]],[[0,.002],[.039,-.059]]],
  [[[-.070,.040],[0,.005],[.070,.040]],[[0,.005],[-.049,-.059]],[[0,.005],[.049,-.059]]],
  [[[-.082,-.030],[-.052,-.005],[-.021,-.032],[.013,-.017],[.045,.042],[.076,.050]],
    [[.032,.039],[.044,.077],[.076,.081]]],
  [[[-.044,-.056],[-.044,.053],[.055,.067],[.055,-.038]],
    [[-.072,-.057],[-.044,-.045]],[[.029,-.048],[.055,-.036]]],
  [[[-.075,.027],[-.031,.028],[.011,-.022],[.067,-.025]],
    [[-.032,.028],[-.043,-.057]],[[.025,.006],[.054,.034]]],
];

const ease = value => value * value * (3 - 2 * value);

export function createAriaPerformance({ THREE, scene, camera, reducedMotion, isScenePhoto }, actor, sceneId) {
  const radius = .146;
  const disc = new THREE.CircleGeometry(radius, 36);
  const rim = new THREE.CircleGeometry(radius + .011, 36);
  const outline = new THREE.MeshBasicMaterial({ color: 0x684486, depthWrite: false });
  const ink = new THREE.MeshBasicMaterial({ color: 0x57366f, depthWrite: false });
  const stroke = new THREE.PlaneGeometry(1, 1);
  const dot = new THREE.CircleGeometry(.012, 12);
  const facing = new THREE.Quaternion();
  const buttons = new THREE.Group();
  buttons.name = 'Aria pose and animation controls';
  scene.add(buttons);
  let selected = null, action = null, elapsed = 0, idle = 0;
  let rig, pose, blend = 0;

  const tapTargets = actions.map((entry, index) => {
    const object = new THREE.Group();
    object.name = entry.name;
    const x = index < 3 ? -1.91 + index * .43 : 1.05 + (index - 3) * .43;
    object.position.set(x, .158, .67);
    const frame = new THREE.Mesh(rim, outline);
    const face = new THREE.Mesh(disc, new THREE.MeshBasicMaterial({ color: 0xfff2d9, depthWrite: false }));
    face.position.z = .002;
    frame.renderOrder = 4;
    face.renderOrder = 5;
    object.add(frame, face);
    const addInk = (geometry, x, y) => {
      const mark = new THREE.Mesh(geometry, ink);
      mark.position.set(x, y, .004);
      mark.renderOrder = 6;
      object.add(mark);
      return mark;
    };
    for (const path of symbols[index]) {
      for (let i = 1; i < path.length; i++) {
        const [x, y] = path[i - 1];
        const [u, v] = path[i];
        const line = addInk(stroke, (x + u) / 2, (y + v) / 2);
        line.scale.set(Math.hypot(u - x, v - y) + .006, .016, 1);
        line.rotation.z = Math.atan2(v - y, u - x);
      }
    }
    if (index < 3) addInk(dot, index === 1 ? -.019 : 0, .079);
    buttons.add(object);
    return {
      id: `aria-action-${entry.id}`, sceneId, object, guide: false, entry, face,
      onTap() {
        if (entry.pose) {
          selected = selected === entry ? null : entry;
          action = null;
          blend = 0;
        } else {
          action = entry;
          elapsed = 0;
        }
        syncButtons();
        return true;
      },
    };
  });

  function syncButtons() {
    for (const { entry, face } of tapTargets) face.material.color.setHex(entry === action || entry === selected ? 0xf4cd83 : 0xfff2d9);
  }

  function update(dt, makeover) {
    buttons.visible = !isScenePhoto?.();
    if (camera && buttons.visible) {
      camera.getWorldQuaternion(facing);
      for (const { object } of tapTargets) object.quaternion.copy(facing);
    }
    if (makeover) return;
    if (rig !== actor.character) {
      rig = actor.character;
      pose = createProceduralPose(rig);
    }
    const still = reducedMotion?.();
    if (!still) idle += dt;
    blend = still ? 1 : Math.min(1, blend + dt / .30);
    let chestX = 0, chestY = 0, chestZ = 0, headY = 0, headZ = 0;
    let leftX = 0, leftZ = 0, leftElbow = 0, rightX = 0, rightZ = 0, rightElbow = 0;
    if (selected) {
      const [turn, lean, look, armX, armZ, elbow, otherX, otherZ] = selected.pose;
      const weight = ease(blend);
      chestY = turn * weight; chestZ = lean * weight; headY = look * weight;
      leftX = armX * weight; leftZ = armZ * weight; leftElbow = elbow * weight;
      rightX = otherX * weight; rightZ = otherZ * weight;
    }
    if (action) {
      elapsed = Math.min(action.duration, elapsed + dt);
      const progress = elapsed / action.duration;
      const weight = still && progress < 1 ? .65 : ease(Math.min(1, progress * 6, (1 - progress) * 6));
      const t = still ? .36 : progress;
      const mix = (from, to) => from + (to - from) * weight;
      if (action.id === 'wave') {
        leftX = mix(leftX, -.40);
        leftZ = mix(leftZ, .81);
        leftElbow = mix(leftElbow, -1.27 + .26 * Math.sin(t * 8 * Math.PI));
        headZ = mix(headZ, -.12);
      } else if (action.id === 'dance') {
        const swing = Math.sin(t * 6 * Math.PI);
        chestY = mix(chestY, .28 * swing);
        chestZ = mix(chestZ, -.19 * swing);
        leftZ = mix(leftZ, .49 + .25 * swing);
        rightZ = mix(rightZ, -.49 + .25 * swing);
        leftElbow = mix(leftElbow, -.91 - .31 * swing);
        rightElbow = mix(rightElbow, -.91 + .31 * swing);
      } else {
        chestX = .39 * Math.sin(Math.PI * t) * weight;
        headY = mix(headY, 0);
        leftX = mix(leftX, -.21);
        rightX = mix(rightX, -.21);
        leftZ = mix(leftZ, .18);
        rightZ = mix(rightZ, -.18);
      }
      if (elapsed === action.duration) {
        action = null;
        syncButtons();
      }
    }
    if (!still) {
      chestX += Math.sin(idle * 1.78) * .020;
      chestZ += Math.sin(idle * .86) * .026;
      if (!action && !selected) {
        const glance = idle % 11;
        if (glance > 7) headY += Math.sin((glance - 7) / 4 * Math.PI) * (Math.floor(idle / 11) % 2 ? -.32 : .32);
      }
    }
    const breath = still ? 0 : Math.sin(idle * 1.78);
    rig.joints.get('chest').scale.set(1 + breath * .005, 1, 1 + breath * .012);
    pose.rotate('chest', chestX, chestY, chestZ);
    pose.rotate('head', chestX * .33, headY, headZ);
    pose.rotate('leftShoulder', leftX, 0, leftZ);
    pose.rotate('rightShoulder', rightX, 0, rightZ);
    pose.rotate('leftElbow', leftElbow);
    pose.rotate('rightElbow', rightElbow);
  }

  return { tapTargets, update };
}
