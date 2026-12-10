import { commonShopConfig } from '../../core/shop/shop-config.js';

// All tunable timings and limits of the Beauty Salon game in one place (seconds unless noted). Keys every shop
// shares come from core/shop/shop-config.js; the lines below override or add to them for this shop.
export const beautySalonConfig = {
  ...commonShopConfig,
  // Customers
  firstCustomer: 3,           // after the first waiting seat and the first swivel chair are placed
  arrivalGap: [8, 16],        // random gap before the next arrival (the clock runs while customers are inside)
  leaveCooldown: [6, 12],     // a customer who left waits this long before coming again
  maxInside: 3,               // people inside at once (a child with a parent counts as two)
  pairChance: .35,            // chance that a child arrives with a parent (needs 2 free places and 2 waiting seats)
  pairDelay: 1.1,             // the parent starts walking in this long after the child
  // Hair care
  swivelSpeed: 2.4,           // radians per second the swivel chair turns (slow on purpose)
  foamSeconds: 3.4,           // the hairdresser lathers the hair
  rinseSeconds: 2.8,          // the water runs and the foam shrinks away
  combSeconds: 3.6,           // the hairdresser combs until the hair is tidy
  styleSeconds: 3.4,          // the accessory flies to the hair (carrySeconds) and the new style shows for a moment
  mirrorSeconds: 4.4,         // the chair swivels to the mirror, the customer looks and smiles
  finishSeconds: 2.6,         // the chair swivels back (slowly) before the customer stands up
  paySeconds: 1.8,            // short pay animation at the reception desk
  messyHair: .16,             // how much the hair puffs up after the wash (0 = not at all); the comb smooths it
  sitSeconds: .9,             // sitting down: the body glides onto the seat and the legs bend this slowly
  standSeconds: .6,           // standing up: the body glides off the seat this slowly
  accessorySeconds: 1.5,      // flight time of an accessory from the rack to the hair
  maxBubbles: 4,              // picture bubbles at once: steps of customers already in the salon first, waiting ones last
};
