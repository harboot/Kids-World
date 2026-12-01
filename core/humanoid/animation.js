import { Vector3 } from '../../vendor/three.module.min.js';
import { validateAnimation } from './asset-validation.js';

const transitionSeconds = .18;
const smooth = t => t * t * (3 - 2 * t);

function compile(asset, spec) {
  validateAnimation(asset, spec);
  return {
    ...asset,
    speed: asset.speed ?? 1,
    tracks: new Map(asset.tracks.map(({ joint, property, keys }) => [joint + '.' + property, keys.map(key => [...key])])),
  };
}

function sample(clip, key, time, result) {
  const keys = clip.tracks.get(key);
  if (!keys) {
    result.fill(0);
    return;
  }
  let low = 0;
  let high = keys.length - 1;
  while (high - low > 1) {
    const mid = (low + high) >> 1;
    if (keys[mid][0] <= time) low = mid;
    else high = mid;
  }
  const a = keys[low], b = keys[high];
  let t = (time - a[0]) / (b[0] - a[0]);
  if (clip.interpolation === 'smooth') t = smooth(t);
  if (clip.interpolation === 'step') t = t === 1 ? 1 : 0;
  for (let axis = 0; axis < 3; axis++) result[axis] = a[axis+1] + (b[axis+1] - a[axis+1]) * t;
}

export function actionDuration(clip) {
  const cycles = clip.loop ? clip.repeatCount ?? 1 : 1;
  return clip.duration * cycles / (clip.speed ?? 1);
}

export function createAnimationPlayer(rig, defaultAnimation, { grounding = true } = {}) {
  const walk = compile(defaultAnimation, rig.spec);
  if (!walk.loop) throw new Error('The default animation must loop.');
  const channels = rig.spec.joints.flatMap(joint => ['position', 'rotation'].map(property => ({
    key: joint.id + '.' + property,
    target: rig.joints.get(joint.id)[property],
    rest: joint[property],
  })));
  const walkValue = [0,0,0];
  const actionValue = [0,0,0];
  const contact = new Vector3();
  let walkingTime = 0;
  let selected = null;
  let active = null;

  function applyPose() {
    let actionTime = 0;
    let weight = 0;
    if (active) {
      const { clip, elapsed, length, exitElapsed } = active;
      const fade = Math.min(transitionSeconds, length / 3);
      weight = smooth(Math.min(1, elapsed / fade, (length - elapsed) / fade));
      if (exitElapsed !== null) weight *= smooth(1 - exitElapsed / transitionSeconds);
      const time = elapsed * clip.speed;
      actionTime = clip.loop ? time % clip.duration : Math.min(time, clip.duration);
    }
    for (const { key, target, rest } of channels) {
      sample(walk, key, walkingTime, walkValue);
      if (active) sample(active.clip, key, actionTime, actionValue);
      target.set(
        rest[0] + walkValue[0] * (1 - weight) + actionValue[0] * weight,
        rest[1] + walkValue[1] * (1 - weight) + actionValue[1] * weight,
        rest[2] + walkValue[2] * (1 - weight) + actionValue[2] * weight,
      );
    }
    // The Lab uses a flat world floor at Y=0. NPCs with area-owned grounding
    // may opt out; this player does not own navigation or world placement.
    if (!grounding) return;
    // Lift the completed pose only as far as its lowest body point needs.
    rig.root.updateMatrixWorld(true);
    let lowest = 0;
    for (const [part, point] of rig.contacts ?? []) {
      if (!part.visible) continue;
      lowest = Math.min(lowest, contact.copy(point).applyMatrix4(part.matrixWorld).y);
    }
    rig.root.position.y -= lowest;
    if (lowest < 0) rig.root.updateMatrixWorld(true);
  }

  function update(delta) {
    if (!Number.isFinite(delta) || delta < 0) throw new Error('Animation delta must be finite and nonnegative.');
    walkingTime = (walkingTime + (delta % (walk.duration / walk.speed)) * walk.speed) % walk.duration;
    if (active?.exitElapsed != null) {
      active.exitElapsed += delta;
      if (active.exitElapsed >= transitionSeconds) active = null;
    } else if (active) {
      active.elapsed += delta;
      if (active.elapsed >= active.length) active = null;
    }
    applyPose();
  }

  applyPose();
  return {
    update,
    get status() { return active?.clip.name ?? walk.name; },
    get playingAction() { return active !== null; },
    select(asset) {
      selected = asset === null ? null : compile(asset, rig.spec);
    },
    stop(id) {
      // Hold the outgoing pose while blending back to the walking loop.
      if (active?.clip.id === id && active.exitElapsed === null) active.exitElapsed = 0;
    },
    trigger() {
      if (!selected || active) return false;
      active = { clip: selected, elapsed: 0, length: actionDuration(selected), exitElapsed: null };
      return true;
    },
    reset() {
      selected = null;
      active = null;
      walkingTime = 0;
      applyPose();
    },
  };
}
