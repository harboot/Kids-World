const tripDuration = 30;
const sailingTime = 13;
const ropeCue = [[55, { duration: 0.19, level: 0.14 }]];
const bellCue = [
  [76, { duration: 0.54, level: 0.20 }],
  [83, { duration: 0.43, level: 0.12 }, 0.07],
  [52, { duration: 0.52, level: 0.15 }, 0.42],
];
const smooth = t => t * t * (3 - 2 * t);

export function createBoatMission({ harbor, isActive, notify, playCue, onComplete }) {
  const { passenger, home, tiedRope, coil, bell, bellSite } = harbor;
  let stage = 'docked';
  let remaining = 0;
  let complete = false;

  const interactions = [{
    x: 32.46, z: 15.78, anchorY: 0.61, radius: 1.36, label: 'Coil the Mooring Rope', silent: true,
    get active() { return isActive() && stage === 'docked'; },
    act() {
      if (!this.active) return;
      stage = 'untied';
      tiedRope.visible = false;
      coil.visible = true;
      playCue(ropeCue);
      notify('The rope is coiled. Ring the departure bell.');
    },
  }, {
    ...bellSite, anchorY: 1.72, radius: 1.65, label: 'Ring the Departure Bell', silent: true,
    get active() { return isActive() && stage === 'untied'; },
    act() {
      if (!this.active) return;
      stage = 'away';
      remaining = tripDuration;
      playCue(bellCue);
      if (complete) notify('The boat is on its way. It will be back in 30 seconds.');
      else {
        complete = true;
        onComplete('The boat has departed!');
      }
    },
  }];

  function dock() {
    stage = 'docked';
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
      id: 'boat', title: 'Send Off the Harbor Boat', total: 2,
      get current() { return complete ? 2 : stage === 'untied' ? 1 : 0; },
      get complete() { return complete; },
    },
    get hint() { return stage === 'untied' ? 'Ring the departure bell at the passenger pier.' : ''; },
    reset() {
      complete = false;
      dock();
    },
    update(dt, player, elapsed, still, frameElapsed) {
      if (stage !== 'away') return;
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
