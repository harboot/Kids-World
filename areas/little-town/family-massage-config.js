import { commonShopConfig } from '../../core/shop/shop-config.js';

// Tunable values of the Family Massage NPC layer (seconds unless noted); the visit flow (M3) adds its own keys.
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
};
