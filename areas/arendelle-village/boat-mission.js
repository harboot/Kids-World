const tripDuration = 30;
const sailingTime = 13;
const bellCue = [
  [92, { duration: 0.09, level: 0.045, attack: 0.001, wave: 'noise', q: 3 }],
  [60, { duration: 1.10, level: 0.17, attack: 0.002, wave: 'triangle' }],
  [72, { duration: 1.42, level: 0.15, attack: 0.002 }],
  [80.8, { duration: 0.88, level: 0.084, attack: 0.002 }],
  [88.4, { duration: 0.46, level: 0.055, attack: 0.001 }],
];
const smooth = t => t * t * (3 - 2 * t);

export function createBoatMission({ harbor, isActive, notify, playCue, onComplete }) {
  const { passenger, home, tiedRope, coil, bell, bellSite } = harbor;
  let remaining = 0;
  let complete = false;

  const soundSource = { ...bellSite, eyeY: 1.68, range: 18 };
  const interactions = [{
    ...bellSite, anchorY: 1.72, radius: 1.65, label: 'Ring the Departure Bell', silent: true,
    get active() { return isActive() && remaining === 0; },
    act() {
      if (!this.active) return;
      remaining = tripDuration;
      tiedRope.visible = false;
      coil.visible = true;
      playCue(bellCue, soundSource);
      if (complete) notify('The boat is on its way. It will be back in 30 seconds.');
      else {
        complete = true;
        onComplete('The boat has departed!');
      }
    },
  }];

  function dock() {
    remaining = 0;
    passenger.position.x = home.x;
    passenger.position.z = home.z;
    passenger.rotation.y = 0;
    passenger.visible = true;
    bell.rotation.x = 0;
    tiedRope.visible = true;
    coil.visible = false;
  }

  return {
    interactions,
    mission: {
      id: 'boat', title: 'Send Off the Harbor Boat', total: 1,
      get current() { return Number(complete); },
      get complete() { return complete; },
    },
    reset() {
      complete = false;
      dock();
    },
    update(dt, player, elapsed, still, frameElapsed) {
      if (!remaining) return;
      remaining = Math.max(0, remaining - frameElapsed);
      if (!remaining) {
        dock();
        return;
      }
      const underway = tripDuration - remaining;
      const returning = remaining <= sailingTime;
      passenger.visible = !still && (underway < sailingTime || returning);
      if (!passenger.visible) {
        bell.rotation.x = 0;
        return;
      }
      const distance = smooth(Math.min(1, (returning ? remaining : underway) / sailingTime));
      bell.rotation.x = Math.sin(underway * 17) * Math.max(0, 0.54 - underway * 0.64);
      passenger.position.x = home.x + distance * 46;
      passenger.position.z = home.z + distance * 14;
      passenger.rotation.y = Math.sin(distance * Math.PI / 2) * (returning ? -1.86 : 1.28);
    },
  };
}
