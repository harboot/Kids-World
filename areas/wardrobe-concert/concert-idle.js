import { createProceduralPose } from '../../core/humanoid/pose.js';

const styles = [
  { turn: -.08, lean: .07, arm: .31, elbow: -.75, phase: .1, waveAt: 3.8 },
  { turn: .21, lean: -.095, arm: .24, elbow: -1.05, phase: 1.6, waveAt: 7.6 },
  { turn: -.18, lean: .115, arm: .52, elbow: -.34, phase: 3.2, waveAt: 11.4 },
];

export function createConcertIdle(actors, reducedMotion) {
  const cast = actors.map(({ character }, index) => ({
    character, pose: createProceduralPose(character), style: styles[index],
  }));
  let clock = 0;
  function update(dt) {
    const reduced = reducedMotion?.();
    if (!reduced) clock += dt;
    for (const { character, pose, style } of cast) {
      const t = clock + style.phase;
      const breath = reduced ? 0 : Math.sin(t * 1.75);
      const sway = reduced ? 0 : Math.sin(t * .89);
      const progress = (clock % 16 - style.waveAt) / 1.9;
      const wave = reduced || progress <= 0 || progress >= 1 ? 0 : Math.sin(Math.PI * progress) ** 2;
      const blend = (base, raised) => base + (raised - base) * wave;
      character.joints.get('chest').scale.set(1 + breath * .004, 1, 1 + breath * .010);
      pose.rotate('chest', breath * .018, style.turn * (1 - wave), style.lean + sway * .028);
      pose.rotate('head', -.018 + breath * .012, -style.turn + sway * .06, -style.lean * .55);
      // Use the free hand for waves so equipped props remain in the right hand.
      pose.rotate('leftShoulder', blend(-.09, -.43), 0, blend(style.arm, .80));
      pose.rotate('leftElbow', blend(style.elbow, -1.35 + .28 * Math.sin(progress * 7 * Math.PI)));
      pose.rotate('leftWrist', 0, .86 * wave);
      pose.rotate('rightShoulder', -.09 + sway * .025, 0, -.08);
    }
  }
  update(0);
  return update;
}
