// Idle variations for standing NPCs: six short gestures picked at random with a random pause
// between them, so a group of NPCs never moves in sync. THREE-free: the scheduler and the gesture
// samples only produce joint rotation offsets (radians, same convention as animation-library.js:
// negative shoulder/elbow x raises the arm, positive head x looks down, left side is +x).
//
// Usage (per NPC, every pose update):
//   idle.update(dt, { busy });                 // busy = the NPC is working or reacting right now
//   job(blend * idle.jobBlend());              // fade the job arms while a gesture needs the arms
//   idle.pose(createRigRotator(rig));          // adds the gesture on top of the current pose

const TAU = Math.PI * 2;
const wave = t => Math.sin(TAU * t);
const arm = (p, side, x, elbow, z = 0, wrist = 0) => {
  const sign = side === 'left' ? 1 : -1;
  p(side + 'Shoulder', x, 0, sign * z);
  p(side + 'Elbow', elbow);
  p(side + 'Wrist', 0, 0, sign * wrist);
};
const plateau = u => Math.min(1, Math.sin(Math.PI * u) * 1.8);

// `sample(p, u, t)`: u = progress 0..1 of the gesture, t = seconds since it started.
// `holdsArms`: the gesture needs both arms free, so job arm poses fade out while it plays.
export const idleStyles = {
  // 1. Talking on the phone: one hand at the ear, head tilted a little, a small nod now and then.
  phone: { duration: 3.6, holdsArms: true, sample(p, u, t) {
    arm(p, 'right', -.7, -2.2, .5);
    p('head', .04 * wave(t * .7), -.1, -.16);
    p('neck', 0, 0, -.05);
  } },
  // 2. Looking around: the head turns slowly left, then right; the body stays still.
  look: { duration: 4.2, holdsArms: false, sample(p, u) {
    p('head', 0, .75 * wave(u), 0);
    p('neck', 0, .22 * wave(u), 0);
  } },
  // 3. Thinking: one hand at the chin, the other arm supports it, the head tips up for a moment.
  think: { duration: 3.6, holdsArms: true, sample(p, u) {
    const e = plateau(u);
    arm(p, 'right', -.95, -2.15, .12);
    arm(p, 'left', -.4, -1.3, .1);
    p('head', -.3 * e, .1 * e, .05);
  } },
  // 4. A small wave, then the hand goes back down.
  wave: { duration: 2.6, holdsArms: true, sample(p, u) {
    const e = plateau(u);
    arm(p, 'right', -1.5 * e, -1.0 * e - .25 * e * wave(u * 3), .55 * e, .45 * e * wave(u * 3));
    p('head', -.05 * e, 0, 0);
  } },
  // 5. Stretch: both arms up, the body leans back a little, then relaxes.
  stretch: { duration: 3.2, holdsArms: true, sample(p, u) {
    const e = plateau(u);
    for (const side of ['left', 'right']) arm(p, side, -2.55 * e, -.15 * e, .25 * e);
    p('chest', -.28 * e);
    p('spine', -.12 * e);
    p('head', -.25 * e);
  } },
  // 6. Tapping a foot to the music, the head nodding on the beat. Arms keep working.
  tap: { duration: 4, holdsArms: false, sample(p, u, t) {
    const beat = wave(t * 1.8), lift = Math.max(0, beat);
    p('rightHip', -.12 * lift);
    p('rightKnee', .25 * lift);
    p('rightAnkle', -.2 * lift);
    p('head', .07 * beat);
    p('chest', 0, .03 * wave(t * .9));
  } },
};

export const idleStyleIds = Object.keys(idleStyles);

export function createIdleVariations({ random = Math.random, styles = idleStyleIds, minGap = 4, maxGap = 8, fade = .35 } = {}) {
  if (!styles.length || styles.some(id => !idleStyles[id])) throw new Error('Unknown idle style.');
  if (!(minGap >= 0) || maxGap < minGap) throw new Error('Invalid idle gap.');
  const gap = () => minGap + (maxGap - minGap) * random();
  let wait = gap() * random(); // a random first pause, so NPCs do not start together
  let current = null, last = null;
  const smooth = x => x * x * (3 - 2 * x);

  function start(id) {
    current = { id, style: idleStyles[id], time: 0, ending: false, fade: 0 };
    last = id;
  }
  return {
    get style() { return current?.id ?? null; },
    get weight() { return current ? smooth(Math.min(1, Math.max(0, current.fade))) : 0; },
    // Fraction of the job pose that should stay while a gesture plays.
    jobBlend() { return current?.style.holdsArms ? 1 - this.weight : 1; },
    start,
    update(dt, { busy = false } = {}) {
      if (!current) {
        if (busy) { wait = Math.max(wait, .5); return; }
        wait -= dt;
        if (wait > 0) return;
        const pool = styles.length > 1 ? styles.filter(id => id !== last) : styles;
        start(pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))]);
      }
      current.time += dt;
      const { duration } = current.style;
      if (busy || current.time >= duration - fade) current.ending = true;
      current.fade += (current.ending ? -dt * (busy ? 3 : 1) : dt) / fade;
      if (current.fade <= 0 && current.ending) { current = null; wait = gap(); }
    },
    // `rotate(joint, x, y, z)` adds an offset to a joint; offsets are scaled by the fade weight.
    pose(rotate) {
      if (!current) return;
      const w = this.weight;
      current.style.sample((joint, x = 0, y = 0, z = 0) => rotate(joint, x * w, y * w, z * w),
        Math.min(1, current.time / current.style.duration), current.time);
    },
    reset() { current = null; wait = gap(); },
  };
}

// Adds offsets to a rig's joints (anything with `joints` and `spec.joints`), clamped to the joint limits.
export function createRigRotator(rig) {
  const specs = new Map(rig.spec.joints.map(joint => [joint.id, joint]));
  return (id, x = 0, y = 0, z = 0) => {
    const joint = rig.joints.get(id), spec = specs.get(id);
    if (!joint || !spec) return;
    const delta = [x, y, z], axes = ['x', 'y', 'z'];
    axes.forEach((axis, i) => {
      const [lo, hi] = spec.rotationLimits[i];
      joint.rotation[axis] = Math.min(spec.rotation[i] + hi, Math.max(spec.rotation[i] + lo, joint.rotation[axis] + delta[i]));
    });
  };
}
