import { EYE_HEIGHT } from '../../core/player.js';

export function createClockLookoutMission({ clock, lookout, isActive, mark, playCue, onComplete }) {
  let complete = false;
  const { lowerDoor } = clock;
  const { upperDoor, elevation } = lookout;
  const doors = [
    { site: lowerDoor, height: 0, label: 'Go Up Clock Tower',
      reachable: player => player.y < 3.3 && player.z >= lowerDoor.z,
      destination: { x: 0, z: -8.95, yaw: Math.PI, elevation } },
    { site: upperDoor, height: elevation, label: 'Go Down Clock Tower',
      reachable: player => player.y >= elevation && player.z >= upperDoor.z,
      destination: { x: lowerDoor.x, z: lowerDoor.z + 2.9, yaw: Math.PI } },
  ];
  const interactions = doors.map(({ site, height, label, reachable, destination }) => {
    mark(label, { ...site, z: site.z + 0.36, width: 1.58, depth: 0.79 }, height);
    return {
      ...site, label, reachable, radius: 1.75, anchorY: height + 1.28,
      get active() { return isActive(); },
      act({ relocate }) { if (isActive()) relocate(destination); },
    };
  });

  return {
    interactions,
    mission: {
      id: 'clock-lookout', title: 'Climb the Clock Tower', total: 1,
      get current() { return Number(complete); },
      get complete() { return complete; },
    },
    reset() { complete = false; },
    update(dt, player) {
      if (complete || !player || !isActive()) return;
      const feet = player.y - EYE_HEIGHT;
      if (Math.abs(feet - elevation) > 0.3 || lookout.surface(player.x, player.z, feet) !== elevation) return;
      complete = true;
      playCue([[74, { duration: 0.18, level: 0.11 }], [86, { duration: 0.31, level: 0.11 }, 0.14]]);
      onComplete('You reached the Clock Tower lookout!');
    },
  };
}
