// Scene-local idle routines reuse the same routed and interruptible actions as taps.
export function createKitchenIdle(THREE, { residents, dad, mom, child, stations, song, peek }) {
  const table = stations.get('dining-table');
  const fruit = stations.get('corner-cabinet');
  const stove = stations.get('stove-cabinet');
  const fridge = stations.get('fridge');
  const chairs = [stations.get('dining-chair-1'), stations.get('dining-chair-2')];
  const actors = { Dad: dad, Mom: mom, Child: child };
  const available = actor => !actor.root.userData.activity;
  const companions = new Map();
  const person = actor => ({ object: actor.root, available: () => available(actor) });
  const dadStation = person(dad), childStation = person(child), momStation = person(mom);
  const walkingStations = [[-1.45, .08], [2.3, 1.9], [1.6, -.76], [-.2, 2.25]].map(([x, z]) => {
    const object = new THREE.Object3D();
    object.position.set(x, 0, z);
    return { object, available: () => true };
  });
  let quiet = 0;
  let readingCount = 0, chatAttempts = 0;
  let momStop = 0;
  let childStop = 0;
  let walkIndex = 0;
  let nextDad = 0, nextChild = 0, cookingTime = 0;
  const manualGrace = 12;
  function doAt(station, name, kind, front, seconds, extra = {}) {
    return residents.requestAction(station, {
      names: [name], kind, front, seconds, faceStation: true, lateral: [.42, -.42], ...extra,
    });
  }
  function chat(name, partnerName, station) {
    const action = { side: .36, lateral: [-.45, .45, -.75, .75],
      onEnd() { companions.delete(partnerName); } };
    const started = doAt(station, name, 'kitchen-chat', .38, 5.2, action) ||
      doAt(station, name, 'kitchen-chat', -.99, 5.2, action);
    if (started) companions.set(partnerName, actors[name]);
    return started;
  }
  const motherStops = [
    () => doAt(fruit, 'Mom', 'check-fruit', .78, 3.2, { side: .87 }),
    () => doAt(table, 'Mom', 'wipe', -1.41, 4.3, { side: .87 }) ||
      doAt(table, 'Mom', 'wipe', .67, 4.3, { side: .87 }),
  ];
  const childStops = [
    () => doAt(walkingStations[walkIndex++ % walkingStations.length], 'Child', 'look-around', 0, 1.3),
    () => residents.requestAction(fridge, peek),
    () => chat('Child', 'Dad', dadStation),
    () => doAt(momStation, 'Child', 'watch-mom', -1.02, 4, { side: .54, lateral: [-.45, .45, -.85, .85] }),
    () => chairs.some(chair => residents.requestAction(chair, song)),
  ];
  // Mom can be cooking when the child comes over to watch.
  momStation.available = () => mom.root.userData.activity === 'cook' || available(mom);
  return {
    companion(name) { return companions.get(name)?.root.userData.activity === 'kitchen-chat'; },
    faceCompanions(dt) {
      for (const [name, speaker] of companions) {
        const actor = actors[name];
        if (!available(actor) || speaker.root.userData.activity !== 'kitchen-chat') continue;
        const yaw = Math.atan2(speaker.root.position.x - actor.root.position.x,
          speaker.root.position.z - actor.root.position.z);
        const error = yaw - actor.root.rotation.y;
        actor.root.rotation.y += Math.atan2(Math.sin(error), Math.cos(error)) * (1 - Math.exp(-dt * 7));
      }
    },
    noteInput() { quiet = 0; },
    update(dt) {
      quiet += dt;
      nextDad = available(dad) ? nextDad - dt : 6;
      nextChild = available(child) ? nextChild - dt : 4.5;
      if (mom.root.userData.activity === 'cook') cookingTime += dt;
      else if (mom.root.userData.activity) cookingTime = 0;
      if (quiet < manualGrace) return;

      if (cookingTime > 23 && motherStops[momStop++ % motherStops.length]()) cookingTime = 0;
      else if (cookingTime > 23) cookingTime = 19;
      if (nextDad <= 0 && available(dad) && !companions.has('Dad')) {
        if (readingCount >= 2) {
          const chatted = chat('Dad', 'Child', childStation);
          if (chatted || ++chatAttempts >= 22) {
            readingCount = 0;
            chatAttempts = 0;
          }
          nextDad = chatted ? 8 : 1;
        } else {
          if (residents.request(table)) readingCount++;
          nextDad = 6;
        }
      }
      if (nextChild <= 0 && available(child) && !companions.has('Child')) {
        for (let attempt = 0; attempt < childStops.length; attempt++) {
          if (childStops[childStop++ % childStops.length]()) break;
        }
        nextChild = 4.5;
      }
    },
  };
}
