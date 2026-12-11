import { commonShopConfig } from '../../core/shop/shop-config.js';

// Tunable values of the Family Massage NPC layer (seconds unless noted).
export const familyMassageConfig = {
  ...commonShopConfig,
  maxInside: 4,               // people inside at once: one family (2-3 people) is ONE active visit
  familySize: [2, 3],         // a family arrives together
  familyDelay: .9,            // each next family member starts walking in this long after the one before
  staffRetry: .7,             // how often an idle staff member asks for its post again
  staffSpeed: .78,            // kimono staff walk in small steps
  sitSeconds: 1,              // lowering onto a seat or kneeling to the mat
  lieSeconds: 1.6,            // lying down face-down on the mat (slow and gentle)
  getUpSeconds: 1.4,          // getting up from the mat
  footwearSeconds: .6,        // the shoe swap in the genkan
  // Visit flow (M3). Nobody pays here and nothing is timed for the child; these are only animation lengths.
  firstFamily: 3,             // after the shoe shelf, the bench and a massage place are placed
  arrivalGap: [8, 16],        // random gap before the next family (one family is inside at a time)
  leaveCooldown: [10, 20],    // a family that left waits this long before coming again
  shoeSeconds: 1.2,           // shoes fly to the shelf and slippers go on
  towelSeconds: 2.6,          // the warm towel flies onto each lying guest
  steamSeconds: 4,            // a child soaks the feet in the steaming foot bath
  massageSeconds: 3.4,        // each of shoulder, back and feet
  stoneSeconds: 4,            // hot stones on the backs of the adults
  teaSeconds: 6,              // the cups arrive and everybody drinks
  cupSeconds: 1.3,            // flight time of a tea cup from the counter to a guest
  benchSeconds: .9,           // the guests sit down on the bench
  maxBubbles: 4,              // picture bubbles at once
};
