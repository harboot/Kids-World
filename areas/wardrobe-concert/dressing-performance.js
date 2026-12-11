import { createProceduralPose } from '../../core/humanoid/pose.js';
import { createPoseSmoother } from '../../core/humanoid/pose-smoother.js';

const actions = [
  { id: 'greeting', name: 'Greeting pose', pose: [0, -.12, .17, -.25, .66, -1.24, -.13, -.13] },
  { id: 'runway', name: 'Runway pose', pose: [-.26, -.10, .23, -.15, .42, -.88, -.23, -.28] },
  { id: 'star', name: 'Star pose', pose: [.13, .10, -.12, -.25, .94, -.14, -.25, -.94] },
  { id: 'wave', name: 'Wave', duration: 2.3 },
  { id: 'dance', name: 'Dance', duration: 3.4 },
  { id: 'bow', name: 'Bow', duration: 2.0 },
];

const symbols = [
  // Greeting, runway and star silhouettes.
  { head: [0,.074], paths: [
    [[0,.048],[0,-.028],[-.033,-.082]],[[0,-.028],[.036,-.082]],
    [[-.049,-.017],[-.027,.024],[0,.033],[.031,.024],[.059,.065],[.059,.085]],
  ] },
  { head: [.013,.074], paths: [
    [[.013,.048],[.003,.015],[-.007,-.027],[-.034,-.082]],
    [[-.007,-.027],[.026,-.055],[.017,-.082]],
    [[-.036,-.036],[-.043,-.005],[-.016,.029],[.021,.033],[.049,.009],[.021,-.021]],
  ] },
  { head: [0,.074], paths: [
    [[0,.048],[0,-.016],[-.052,-.079]],[[0,-.016],[.052,-.079]],
    [[-.080,.055],[0,.025],[.080,.055]],
  ] },
  // An open waving hand, musical notes and a bowed figure.
  { paths: [
    [[-.035,-.077],[-.051,-.044],[-.072,-.016],[-.061,-.004],[-.038,-.024],
      [-.046,.054],[-.033,.060],[-.020,.011],[-.019,.078],[-.005,.080],[.000,.019],
      [.012,.067],[.026,.063],[.020,.015],[.042,.049],[.053,.042],[.043,-.022],
      [.030,-.053],[.017,-.077],[-.035,-.077]],
    [[.063,.058],[.074,.046],[.079,.031]],
  ] },
  { dots: [[-.052,-.055],[.046,-.030]], paths: [
    [[-.036,-.052],[-.036,.051],[.062,.075],[.062,-.025]],
    [[-.036,.025],[.062,.049]],
  ] },
  { head: [.070,.006], paths: [
    [[-.040,-.079],[-.032,-.007],[-.010,.022],[.045,.013]],
    [[-.032,-.007],[.001,-.079]],[[.005,.019],[.020,-.031],[.052,-.048]],
    [[.045,.057],[.064,.041]],[[.072,.071],[.086,.052]],
  ] },
];

const ease = value => value * value * (3 - 2 * value);

export function createDressingPerformance({ THREE, scene, camera, reducedMotion, isScenePhoto, cue }, actor, sceneId, performer) {
  const radius = .146;
  const disc = new THREE.CircleGeometry(radius, 36);
  const rim = new THREE.CircleGeometry(radius + .011, 36);
  const outline = new THREE.MeshBasicMaterial({ color: 0x684486, depthWrite: false });
  const ink = new THREE.MeshBasicMaterial({ color: 0x57366f, depthWrite: false });
  const stroke = new THREE.PlaneGeometry(1, 1);
  const dot = new THREE.CircleGeometry(.014, 20);
  const join = new THREE.CircleGeometry(.006, 8);
  const facing = new THREE.Quaternion();
  const buttons = new THREE.Group();
  buttons.name = `${performer.name} pose and animation controls`;
  scene.add(buttons);
  let selected = null, action = null, elapsed = 0, idle = 0;
  let rig, pose;
  const smoother = createPoseSmoother({ rate: 14 });

  const tapTargets = actions.map((entry, index) => {
    const object = new THREE.Group();
    object.name = entry.name;
    const x = index < 3 ? -1.91 + index * .43 : 1.05 + (index - 3) * .43;
    object.position.set(x, .158, .67);
    const frame = new THREE.Mesh(rim, outline);
    const face = new THREE.Mesh(disc, new THREE.MeshBasicMaterial({ color: index < 3 ? 0xf3e9fa : 0xfff2d9, depthWrite: false }));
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
    const symbol = symbols[index];
    for (const path of symbol.paths) {
      for (const [x, y] of path) addInk(join, x, y);
      for (let i = 1; i < path.length; i++) {
        const [x, y] = path[i - 1];
        const [u, v] = path[i];
        const line = addInk(stroke, (x + u) / 2, (y + v) / 2);
        line.scale.set(Math.hypot(u - x, v - y), .012, 1);
        line.rotation.z = Math.atan2(v - y, u - x);
      }
    }
    if (symbol.head) addInk(dot, ...symbol.head);
    for (const point of symbol.dots ?? []) addInk(dot, ...point).scale.x = 1.35;
    buttons.add(object);
    return {
      id: `${performer.id}-action-${entry.id}`, sceneId, object, guide: false, silent: true, entry, face,
      onTap() {
        if (entry.pose) {
          selected = selected === entry ? null : entry;
          action = null;
        } else {
          action = entry;
          elapsed = 0;
        }
        syncButtons();
        cue(entry.pose ? 'pose' : entry.id);
        return true;
      },
    };
  });

  function syncButtons() {
    for (const { entry, face } of tapTargets) {
      face.material.color.setHex(entry === action || entry === selected ? 0xf4cd83
        : entry.pose ? 0xf3e9fa : 0xfff2d9);
    }
  }

  function update(dt, reaction) {
    buttons.visible = !isScenePhoto?.();
    if (camera && buttons.visible) {
      camera.getWorldQuaternion(facing);
      for (const { object } of tapTargets) object.quaternion.copy(facing);
    }
    if (rig !== actor.character) {
      rig = actor.character;
      pose = createProceduralPose(rig);
    }
    const still = reducedMotion?.();
    if (!still) idle += dt;
        let chestX = 0, chestY = 0, chestZ = 0, headY = 0, headZ = 0;
    let wristTurn = 0;
    let leftX = 0, leftZ = 0, leftElbow = 0, rightX = 0, rightZ = 0, rightElbow = 0;
    if (selected) {
      const [turn, lean, look, armX, armZ, elbow, otherX, otherZ] = selected.pose;
      const weight = 1;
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
        wristTurn = .86 * weight;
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
    const target = {
      chestX, chestY, chestZ, headX: chestX * .33, headY, headZ, wristTurn,
      leftX, leftZ, leftElbow, rightX, rightZ, rightElbow,
    };
    if (reaction) {
      // The outfit-change reaction is layered over the current pose, never replacing it.
      const { weight, values } = reaction;
      for (const [key, value] of Object.entries(values)) target[key] += (value - target[key]) * weight;
    }
    const v = smoother.step(dt, target, still);
    rig.joints.get('chest').scale.set(1 + breath * .005, 1, 1 + breath * .012);
    pose.rotate('chest', v.chestX, v.chestY, v.chestZ);
    pose.rotate('head', v.headX, v.headY, v.headZ);
    pose.rotate('leftShoulder', v.leftX, 0, v.leftZ);
    pose.rotate('rightShoulder', v.rightX, 0, v.rightZ);
    pose.rotate('leftElbow', v.leftElbow);
    pose.rotate('leftWrist', 0, v.wristTurn);
    pose.rotate('rightElbow', v.rightElbow);
  }

  return { tapTargets, update };
}
