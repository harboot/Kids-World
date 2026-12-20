import { createPoseSmoother } from '../../core/humanoid/pose-smoother.js';
import { createProceduralPose } from '../../core/humanoid/pose.js';
import { showMusic } from './concert-audio.js';

const styles = [
  { turn: -.08, lean: .07, arm: .31, elbow: -.75, phase: .1, waveAt: 3.8, reaction: 1.62 },
  { turn: .21, lean: -.095, arm: .24, elbow: -1.05, phase: 1.6, waveAt: 7.6, reaction: 1.45 },
  { turn: -.18, lean: .115, arm: .52, elbow: -.34, phase: 3.2, waveAt: 11.4, reaction: 1.85 },
];

const mix = (from, to, weight) => from + (to - from) * weight;

export function createConcertPerformance(actors, performers, sceneId, reducedMotion, cue) {
  const cast = actors.map((actor, index) => ({
    actor, pose: createProceduralPose(actor.character), smoother: createPoseSmoother({ rate: 16 }), style: styles[index], reactionTime: null,
  }));
  let beatSeconds = showMusic.beat, finaleWeight = 0;
  let clock = 0, musicTime = 0, danceWeight = 0, previousPower = false;

  const tapTargets = cast.map((entry, index) => {
    const { id } = performers[index];
    return {
      id: `concert-performer-${id}`, sceneId, object: entry.actor.character.root.parent, silent: true,
      onTap() {
        entry.reactionTime = 0;
        cue(id);
        return true;
      },
    };
  });

  function update(dt, powered = false) {
    const reduced = reducedMotion?.();
    if (!reduced) clock += dt;
    if (powered && !previousPower) musicTime = 0;
    previousPower = powered;
    const blendStep = dt / .32;
    danceWeight = reduced ? 0 : powered
      ? Math.min(1, danceWeight + blendStep)
      : Math.max(0, danceWeight - blendStep);
    if (!reduced && (powered || danceWeight > 0)) musicTime += dt;
    else if (!powered) musicTime = 0;
    const beat = musicTime / beatSeconds;

    for (const [index, entry] of cast.entries()) {
      const { actor, pose, style } = entry;
      const { character } = actor;
      const t = clock + style.phase;
      const breath = reduced ? 0 : Math.sin(t * 1.75);
      const sway = reduced ? 0 : Math.sin(t * .89);
      const progress = (clock % 16 - style.waveAt) / 1.9;
      const wave = reduced || progress <= 0 || progress >= 1 ? 0
        : Math.sin(Math.PI * progress) ** 2 * (1 - danceWeight);
      const phase = beat * Math.PI + index * .69;
      const groove = Math.sin(phase), pulse = Math.cos(phase * 2);
      let chestPitch = mix(breath * .018, -.04 + pulse * .065, danceWeight);
      let chestTurn = style.turn * (1 - wave) + groove * .22 * danceWeight;
      let chestLean = style.lean + sway * .028 + groove * .15 * danceWeight;
      let look = -style.turn + sway * .06 - groove * .11 * danceWeight;
      let tilt = -style.lean * .55 + groove * .09 * danceWeight;
      let armPitch = mix(mix(-.09, -.43, wave), -.27 - pulse * .13, danceWeight);
      let armLift = mix(mix(style.arm, .80, wave), .52 + groove * .25, danceWeight);
      let elbow = mix(mix(style.elbow, -1.35 + .28 * Math.sin(progress * 7 * Math.PI), wave),
        -1.04 - groove * .36, danceWeight);
      let wrist = .86 * wave + groove * .20 * danceWeight;

      let reactionBlend = 0;
      if (entry.reactionTime !== null) {
        entry.reactionTime = Math.min(style.reaction, entry.reactionTime + dt);
        const fraction = entry.reactionTime / style.reaction;
        reactionBlend = reduced && fraction < 1 ? .72 : Math.sin(fraction * Math.PI) ** 2;
        const motion = reduced ? 0 : Math.sin(fraction * Math.PI * 7);
        if (index === 0) {
          // Aria bows with a hand across her chest.
          chestPitch = mix(chestPitch, .38, reactionBlend);
          chestTurn = mix(chestTurn, -.10, reactionBlend);
          armPitch = mix(armPitch, -.49, reactionBlend);
          armLift = mix(armLift, .23, reactionBlend);
          elbow = mix(elbow, -1.38, reactionBlend);
        } else if (index === 1) {
          // Nova punches the air with her free hand.
          chestLean = mix(chestLean, -.15, reactionBlend);
          armPitch = mix(armPitch, -1.08 - motion * .26, reactionBlend);
          armLift = mix(armLift, .90 + motion * .14, reactionBlend);
          elbow = mix(elbow, -.55 - motion * .29, reactionBlend);
        } else {
          // Luma leans toward the audience and waves.
          look = mix(look, -.15, reactionBlend);
          tilt = mix(tilt, .20, reactionBlend);
          armPitch = mix(armPitch, -.50, reactionBlend);
          armLift = mix(armLift, .95, reactionBlend);
          elbow = mix(elbow, -1.36 + motion * .30, reactionBlend);
          wrist = mix(wrist, .87, reactionBlend);
        }
        if (fraction === 1) entry.reactionTime = null;
      }

      // Optional outdoor encore: the three cast members strike distinct
      // celebratory poses, while the original indoor performance stays unchanged.
      const finale = finaleWeight;
      chestPitch = mix(chestPitch, index===0?.15:-.045,finale);
      chestTurn = mix(chestTurn, index===0?.10:index===2?-.10:0,finale);
      chestLean = mix(chestLean, index===1?-.08:index===2?.075:0,finale);
      look = mix(look,0,finale); tilt = mix(tilt,index===2?.13:0,finale);
      armPitch = mix(armPitch,index===0?-.45:-1.04,finale);
      armLift = mix(armLift,index===0?.34:index===1?1.35:1.04,finale);
      elbow = mix(elbow,index===0?-1.35:-.75,finale);
      wrist = mix(wrist,index===2?.7:.24,finale);

      // Smooth every channel so tapping, reduced-motion toggles or a new outfit never snap the pose.
      const v = entry.smoother.step(dt, {
        chestPitch, chestTurn, chestLean, headX: -.018 + breath * .012, look, tilt, armPitch, armLift, elbow, wrist,
        rightX: -.09 + sway * .025 - (pulse + 1) * .045 * danceWeight, rightZ: -.08 - danceWeight * .13,
        rightElbow: -.20 * danceWeight,
      }, reduced);
      character.joints.get('chest').scale.set(1 + breath * .004, 1, 1 + breath * .010);
      pose.rotate('chest', v.chestPitch, v.chestTurn, v.chestLean);
      pose.rotate('head', v.headX, v.look, v.tilt);
      pose.rotate('leftShoulder', v.armPitch, 0, v.armLift);
      pose.rotate('leftElbow', v.elbow);
      pose.rotate('leftWrist', 0, v.wrist);
      // The prop hand stays near the body. Steps alternate so one foot remains planted.
      pose.rotate('rightShoulder', v.rightX, 0, v.rightZ);
      pose.rotate('rightElbow', v.rightElbow);
      const step = danceWeight * (1 - reactionBlend) * (1-finale) * .24;
      for (const side of ['left', 'right']) {
        const lift = Math.max(0, side === 'left' ? groove : -groove) ** 2 * step;
        pose.rotate(`${side}Hip`, -lift);
        pose.rotate(`${side}Knee`, 2 * lift);
        pose.rotate(`${side}Ankle`, -lift);
      }
      actor.updateCostume();
    }
  }
  update(0);
  return { tapTargets, update, setFinale(weight) { finaleWeight = Math.max(0,Math.min(1,weight)); }, setBeat(seconds) {
    if (Number.isFinite(seconds) && seconds > 0) { beatSeconds = seconds; musicTime = 0; }
  } };
}
