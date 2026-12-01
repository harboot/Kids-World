const liftDuration = 1.65;
const oak = 0x674a36;
const brass = 0xd1a36a;
const cue = [[67, { duration: 0.2, level: 0.14 }], [76, { duration: 0.32, level: 0.14 }, 0.18]];

export function createBridgeSignals({ kit, terrain, mark, isActive, notify, playCue, onComplete }) {
  const { group, box, part, beam, sign, solid } = kit;
  const { getGroundHeight } = terrain;
  const flags = [-20.2, -17.38, -14.52].map((x, i) => {
    const z = 21.47;
    const base = group('Bridge flagpole ' + (i + 1), x, getGroundHeight(x, z) + 0.98, z);
    part(base, 'drum', oak, 0, 1.12, 0, 0.064, 2.32, 0.064, { shadow: true });
    part(base, 'drum', brass, 0, 0.14, 0, 0.085, 0.16, 0.085);
    part(base, 'gem', brass, 0, 2.32, 0, 0.103, 0.13, 0.103);
    beam(base, 0xc8a97b, [0.085, 0.18, 0.035], [0.085, 2.19, 0.035], 0.024);

    const flag = group('Bridge signal flag ' + (i + 1), 0.086, 0.62, 0.035, 0, base);
    const batch = { batch: flag };
    const color = [0xb54e46, 0x42899b, 0xd3a447][i];
    part(flag, 'banner', color, 0.395, 0, 0, 0.79, 0.48, 1, batch);
    box(flag, brass, 0.395, 0.25, 0, 0.85, 0.035, 0.064, batch);
    part(flag, 'gem', 0xffe0a4, 0.43, 0.035, 0, 0.108, 0.104, 0.045, batch);
    return flag;
  });

  const site = { x: -11.95, z: 20.15 };
  const height = getGroundHeight(site.x, site.z);
  const console = group('Bridge signal lever housing', site.x, height, 21.12, Math.PI);
  box(console, oak, 0, 0.42, 0, 0.23, 0.84, 0.24);
  box(console, 0x9d886c, 0, 0.11, 0, 0.45, 0.22, 0.39);
  solid(console, 0.55, 0.39, 1.12);
  box(console, oak, 0, 0.94, 0.015, 0.55, 0.28, 0.30);
  sign(console, 'Flag Signals', 0, 1.045, 0.182, 0.60, 0.135);
  const handle = group('Bridge signal lever handle', 0, 1.10, 0.032, 0, console);
  box(handle, 0x55443c, 0, 0.18, 0, 0.059, 0.38, 0.059, { batch: handle });
  part(handle, 'rock', 0xbb5341, 0, 0.36, 0, 0.096, 0.08, 0.083, { batch: handle });

  const marker = mark('Bridge Flag Signals', { ...site, width: 0.93, depth: 0.65 }, height);
  let raising = false;
  let progress = 0;

  function pose(elapsed, still) {
    const height = progress * progress * (3 - 2 * progress);
    flags.forEach((flag, i) => {
      flag.position.y = 0.62 + height * 1.43;
      flag.rotation.y = still ? 0 : Math.sin(elapsed * 2.4 + i * 0.7) * 0.14 * height;
    });
    handle.rotation.x = -0.32 + 1.28 * height;
  }

  const interaction = {
    ...site, radius: 1.2, anchorY: height + 1.18, label: 'Raise the Bridge Flags', silent: true,
    reachable: player => player.x > -13 && player.z <= 21.12,
    get active() { return isActive() && !raising && progress < 1; },
    act() {
      if (!this.active) return;
      raising = true;
      marker.visible = false;
      notify('The bridge flags are going up!');
    },
  };

  return {
    interactions: [interaction],
    mission: {
      id: 'bridge-signals', title: 'Bridge Flag Signals', total: 1,
      get current() { return Number(progress === 1); },
      get complete() { return progress === 1; },
    },
    reset() {
      raising = false;
      progress = 0;
      marker.visible = true;
      pose(0, true);
    },
    update(dt, player, elapsed, still, frameElapsed) {
      if (raising) {
        progress = still ? 1 : Math.min(1, progress + frameElapsed / liftDuration);
        if (progress === 1) {
          raising = false;
          playCue(cue);
          onComplete('All three bridge flags are flying!');
        }
      }
      pose(elapsed, still);
    },
  };
}
