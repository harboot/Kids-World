import { buildVillager } from './villager.js';

const stageSite = { x: -21.00, z: -5.40 };
const duration = 6.2;
const bowAt = 4.1;
const timber = 0x815638;
const oak = 0x543b32;
const red = 0xa04446;
const gold = 0xe8b56d;
const tune = [[72, { duration: 0.13, level: 0.15 }],
  [76, { duration: 0.19, level: 0.14 }, 0.22], [79, { duration: 0.29, level: 0.13 }, 0.48]];
const finale = [[72, { duration: 0.18, level: 0.12 }],
  [81, { duration: 0.26, level: 0.14 }, 0.20], [84, { duration: 0.23, level: 0.11 }, 0.40]];

export function createPuppetShow({ kit, terrain, mark, isActive, notify, playCue, onComplete }) {
  const { group, box, part, beam, sign, solid } = kit;
  const ground = terrain.getGroundHeight;
  const stage = group('Town Square Puppet Show stage', stageSite.x, ground(stageSite.x, stageSite.z), stageSite.z, Math.PI);
  box(stage, oak, 0, 0.39, 0, 2.95, 0.78, 1.28, { shadow: true });
  for (const x of [-1.18, -0.59, 0, 0.59, 1.18]) {
    box(stage, timber, x, 0.41, 0.665, 0.57, 0.65, 0.06);
  }
  box(stage, 0xc28c58, 0, 0.81, 0.015, 3.05, 0.12, 1.39);
  box(stage, 0x447579, 0, 1.55, -0.51, 2.82, 1.45, 0.12);
  part(stage, 'rock', 0xcdab69, -0.75, 1.99, -0.438, 0.19, 0.17, 0.033);
  for (const side of [-1, 1]) {
    box(stage, oak, side * 1.37, 1.53, 0.46, 0.16, 1.46, 0.16);
    box(stage, red, side * 1.19, 1.56, 0.40, 0.36, 1.44, 0.08);
    box(stage, gold, side * 1.19, 1.23, 0.454, 0.37, 0.069, 0.048);
  }
  box(stage, oak, 0, 2.31, 0, 3.11, 0.17, 1.33, { shadow: true });
  box(stage, red, 0, 2.20, 0.64, 2.60, 0.25, 0.10);
  sign(stage, 'Puppet Show', 0, 2.27, 0.746, 1.46, 0.25, { background: '#55393d' });
  solid(stage, 3.05, 1.39, 2.41);

  const puppet = group('Town Square puppet', 0, 0.88, 0.085, 0, stage);
  const batch = { batch: puppet };
  part(puppet, 'barrel', 0xb94d43, 0, 0.37, 0, 0.17, 0.35, 0.12, batch);
  part(puppet, 'rock', 0xdeab75, 0, 0.64, 0.014, 0.148, 0.162, 0.13, batch);
  part(puppet, 'cone', 0x438484, 0, 0.85, 0, 0.156, 0.24, 0.15, batch);
  part(puppet, 'rock', gold, 0, 0.983, 0, 0.054, 0.055, 0.054, batch);
  for (const side of [-1, 1]) {
    box(puppet, 0x38252a, side * 0.063, 0.667, 0.131, 0.024, 0.036, 0.018, batch);
    box(puppet, 0x4b4549, side * 0.085, 0.124, 0, 0.108, 0.24, 0.10, batch);
    box(puppet, oak, side * 0.085, 0.047, 0.038, 0.13, 0.077, 0.18, batch);
  }
  const arms = [-1, 1].map(side => {
    const arm = group('Puppet arm', side * 0.14, 0.47, 0, 0, puppet);
    beam(arm, 0x9c423d, [0, 0, 0], [side * 0.12, -0.22, 0.01], 0.079, 0.078, { batch: arm });
    part(arm, 'rock', 0xdeab75, side * 0.12, -0.235, 0.019, 0.054, 0.058, 0.048, { batch: arm });
    return arm;
  });

  let showTime = 0;
  let running = false;
  let complete = false;
  const reaction = () => running && showTime >= bowAt ? Math.min(1, (showTime - bowAt) * 4, (duration - showTime) * 4) : 0;
  const audience = [
    [-22.66, -6.48, 0x7f658c, 0x4e3a34, 0xb57b62, 'bun'],
    [-21.70, -6.49, 0x467e7c, 0x5e422d, 0xe1b283, 'short'],
    [-20.14, -6.51, 0xab694b, 0x3f3030, 0xc38b69, 'side_parted'],
    [-19.16, -6.55, 0x626994, 0x885b40, 0xe4b58b, 'ponytail'],
    [-22.58, -8.44, 0x9c7552, 0x483334, 0xc58d6b, 'short'],
    [-23.89, -11.81, 0x708a63, 0x503434, 0xddae82, 'side_parted', 2.4],
    [-21.93, -11.81, 0xa0616d, 0x624434, 0xbd805c, 'bun', 2.4],
  ].map(([x, z, coat, hair, skin, hairstyle, balcony], i) =>
    buildVillager(kit, { x, z }, balcony ? () => balcony : ground, {
      name: 'Puppet show spectator ' + (i + 1), yaw: Math.atan2(stageSite.x - x, stageSite.z - z),
      coat, hair, skin, hairstyle, role: 'spectator', audienceReaction: reaction,
    }));

  const site = { x: stageSite.x, z: stageSite.z - 2.05 };
  const marker = mark('Puppet Show', { ...site, width: 0.94, depth: 0.56 }, ground(site.x, site.z));
  function pose(elapsed, still, dt = 0, reset = false) {
    const dance = running && !still && showTime < bowAt;
    const bow = running && showTime >= bowAt ? Math.sin(Math.min(1, (showTime - bowAt) / 1.55) * Math.PI) : 0;
    puppet.position.x = dance ? Math.sin(showTime * 4.1) * 0.62 : 0;
    puppet.position.y = 0.88 + (dance ? Math.max(0, Math.sin(showTime * 8)) * 0.15 : 0);
    puppet.rotation.set(bow * 0.48, dance ? Math.sin(showTime * 5.5) * 0.46 : 0, dance ? Math.sin(showTime * 8) * 0.16 : 0);
    arms.forEach((arm, i) => { arm.rotation.z = dance ? Math.sin(showTime * 7 + i * Math.PI) * 0.77 : 0; });
    audience.forEach((watch, i) => watch(elapsed + i * 0.63, still, dt, undefined, reset));
  }

  return {
    interactions: [{
      ...site, anchorY: 1.48, radius: 1.35, label: 'Watch the Puppet Show', silent: true,
      reachable: player => player.y < 2.65 && player.z < stageSite.z - 0.57,
      get active() { return isActive() && !running; },
      act() {
        if (!this.active) return;
        running = true;
        showTime = 0;
        marker.visible = false;
        playCue(tune);
        notify('The puppet show is starting!');
      },
    }],
    mission: {
      id: 'puppet-show', title: 'Town Square Puppet Show', total: 1,
      get current() { return Number(complete); },
      get complete() { return complete; },
    },
    reset() {
      running = complete = false;
      showTime = 0;
      marker.visible = true;
      pose(0, true, 0, true);
    },
    update(dt, player, elapsed, still, frameElapsed) {
      if (running) {
        const previous = showTime;
        showTime = Math.min(duration, showTime + frameElapsed);
        if (previous < bowAt && showTime >= bowAt) playCue(finale);
        if (showTime === duration) {
          running = false;
          marker.visible = true;
          if (complete) notify('The audience applauded again!');
          else {
            complete = true;
            onComplete('The audience loved the puppet show!');
          }
        }
      }
      pose(elapsed, still, dt);
    },
  };
}
