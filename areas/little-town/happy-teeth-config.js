import { commonShopConfig } from '../../core/shop/shop-config.js';

// All tunable timings and limits of the Happy Teeth game in one place (seconds unless noted). Keys every shop
// shares come from core/shop/shop-config.js; the lines below override them for this shop.
export const happyTeethConfig = {
  ...commonShopConfig,
  // Patients
  firstPatient: 3,            // after the first bench and the first exam chair are placed
  arrivalGap: [8, 16],        // random gap before the next arrival (the clock runs while patients are inside)
  leaveCooldown: [6, 12],     // a patient who left waits this long before coming again
  maxInside: 3,               // people inside at once (a child with a parent counts as two)
  pairChance: .35,            // chance that a child arrives with a parent (needs 2 free places and 2 bench seats)
  pairDelay: 1.1,             // the parent starts walking in this long after the child
  // Check-up
  chairLift: .32,             // how high the exam chair rises
  chairSpeed: .2,             // rise speed (units per second): slow on purpose
  examSeconds: 4.5,           // the doctor looks at the teeth after the chair is up
  brushSeconds: 3.5,          // the doctor brushes the big tooth after the tooth brush is tapped (the plaque fades while brushing)
  plaqueBackSeconds: 4,       // the plaque returns this long after the tooth sparkled (when nobody is being brushed)
  sparkleSeconds: 1.4,        // the sparkle stays this long before the next step
  mirrorSeconds: 3.6,         // the mirror travels to the patient (carrySeconds), then they look and smile
  finishSeconds: 2.4,         // the sticker travels to the shirt (carrySeconds), then a pause before the chair goes down
  paySeconds: 1.8,            // short pay animation at the reception desk
  maxBubbles: 4,              // picture bubbles at once: steps of patients already in the clinic first, waiting patients last
};
