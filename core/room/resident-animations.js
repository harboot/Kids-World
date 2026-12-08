import { createHumanoidCharacter } from '../humanoid/character-builder.js';
import { createNpcWalk } from '../humanoid/walk.js';
import { createResidentProps } from './activity-library.js';

const handActions = new Set(['read', 'tea', 'water', 'play', 'toys', 'bubbles']);

export function createResidentPerson(THREE, config, { child = false } = {}) {
  const rig = createHumanoidCharacter(config);
  const root = new THREE.Group();
  const visual = new THREE.Group();
  root.add(visual);
  visual.add(rig.root);
  const walk = createNpcWalk(rig);
  const joint = name => rig.joints.get(name);
  const head = joint('head');
  const headRest = head.rotation.clone();
  const hips = joint('hips');
  const chest = joint('chest');
  const hipHeight = hips.position.y;
  const legs = ['left', 'right'].map(side => ({
    hip: joint(side + 'Hip'), knee: joint(side + 'Knee'), ankle: joint(side + 'Ankle'),
  }));
  const arm = joint('rightShoulder'), elbow = joint('rightElbow');
  const showProp = createResidentProps(THREE, rig.sockets, child);
  let facing = 0;
  return {
    root, visual,
    pose(distance, dt, time, still, use) {
      const { weight } = walk.update(distance, dt, { still: still || !!use });
      const scan = still || use ? 0 : Math.sin(time * 1.7) * 0.48 * (1 - weight);
      facing = THREE.MathUtils.lerp(facing, scan, 1 - Math.exp(-dt * 7));
      head.rotation.set(headRest.x, headRest.y + facing, headRest.z);
      showProp(use?.kind, use?.kind === 'water' ? 0.5 * use.blend : 0);
      if (!use) return;
      const { kind, seat, blend, time: t } = use;
      const low = kind === 'watch' || kind === 'play';
      if ((seat && kind !== 'recline') || low) {
        const height = seat || 0.26;
        hips.position.y = THREE.MathUtils.lerp(hipHeight, height + 0.055, blend);
        for (const { hip, knee, ankle } of legs) {
          hip.rotation.x = -1.52 * blend;
          knee.rotation.x = (low ? 2.12 : 1.49) * blend;
          ankle.rotation.x = -0.35 * blend;
        }
      }
      if (kind === 'wipe') {
        const sweep = Math.sin(t * 5);
        hips.position.y = hipHeight - 0.14 * blend;
        for (const { hip, knee, ankle } of legs) {
          hip.rotation.x = -0.25 * blend;
          knee.rotation.x = 0.5 * blend;
          ankle.rotation.x = -0.25 * blend;
        }
        chest.rotation.x += 1.12 * blend;
        chest.rotation.y += 0.12 * sweep * blend;
        // The forward torso bend already swings the hanging arm backward.
        // Counter-rotate the shoulder so the cloth reaches toward the table.
        arm.rotation.x -= (1.65 + 0.12 * Math.cos(t * 5)) * blend;
        arm.rotation.z += 0.32 * sweep * blend;
        elbow.rotation.x -= 0.35 * blend;
        head.rotation.x += 0.18 * blend;
      }
      if (handActions.has(kind)) {
        arm.rotation.x -= (kind === 'tea' ? 0.92 : 0.67) * blend;
        elbow.rotation.x -= (0.77 + 0.15 * Math.sin(t * 3)) * blend;
        head.rotation.x += (kind === 'tea' ? 0.07 : 0.24) * blend;
      }
    },
  };
}

