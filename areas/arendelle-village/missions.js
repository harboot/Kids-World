import { createButterflyMeadow } from './butterfly-meadow.js';
import { createBridgeSignals } from './bridge-signals.js';
import { createBoatMission } from './boat-mission.js';
import { createBakery, createFruitMarket } from './market-missions.js';
import { createClockMission } from './clock-mission.js';
import { createFishing } from './fishing.js';
import { createClockLookoutMission } from './interactions.js';
import { createPuppetShow } from './puppet-show.js';
import { createReindeer } from './reindeer.js';

const completionCue = [[67, { duration: 0.25, level: 0.13 }, 0.36],
  [72, { duration: 0.25, level: 0.12 }, 0.49], [76, { duration: 0.37, level: 0.12 }, 0.62],
  [84, { duration: 0.62, level: 0.13 }, 0.78]];

export function createVillageMissions(context, { id, isLevelComplete, completeLevel }) {
  let finished = false;
  let recorded = isLevelComplete(id);
  const services = { ...context, onComplete };
  const clock = createClockMission(services);
  const fruit = createFruitMarket(services);
  const bakery = createBakery(services);
  const fishing = createFishing({ ...services, hasHeldItem: () => fruit.carrying || bakery.carrying });
  const bridge = createBridgeSignals(services);
  const boat = createBoatMission(services);
  const reindeer = createReindeer(services);
  const puppet = createPuppetShow(services);
  const meadow = createButterflyMeadow(services);
  const lookout = createClockLookoutMission(services);
  const activities = [fishing, reindeer, clock, bakery, fruit, boat, bridge, puppet, meadow, lookout];
  const missions = activities.map(activity => activity.mission);

  function onComplete(message) {
    if (finished || !missions.every(mission => mission.complete)) {
      context.notify(message);
      return;
    }
    finished = true;
    if (!recorded && !isLevelComplete(id)) completeLevel(id);
    recorded = true;
    context.playCue(completionCue);
    context.notify(`${message} Arendelle Village complete!`);
  }

  return {
    interactions: activities.flatMap(activity => activity.interactions),
    blocksGround: clock.blocksGround,
    missionStatus: {
      missions,
      get hint() { return fruit.hint || bakery.hint || fishing.hint || clock.hint || reindeer.hint; },
    },
    reset() {
      finished = false;
      for (const activity of activities) activity.reset();
    },
    update(dt, player, elapsed, still, frameElapsed) {
      for (const activity of activities) activity.update(dt, player, elapsed, still, frameElapsed);
    },
  };
}
