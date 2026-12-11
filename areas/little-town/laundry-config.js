import { commonShopConfig } from '../../core/shop/shop-config.js';

// Tunable values of the Laundry (seconds unless noted). Nobody pays here: it is self service.
export const laundryConfig = {
  ...commonShopConfig,
  maxInside: 4,               // customers inside at once; the four waiting places are the two benches
  staffRetry: .7,             // how often an idle staff member asks for its post again
  staffSpeed: .9,
  // Visit flow (L3). Nothing is timed for the child; these are only animation lengths.
  firstArrival: 3,            // seconds before the first customer after the shop is open
  arrivalGap: [7, 14],        // random gap before the next customer
  leaveCooldown: [10, 20],    // a customer who left waits this long before coming again
  loadSeconds: 1.4,           // the dirty clothes fly into the washer
  washSeconds: 4.5,           // the drum spins with foam
  drySeconds: 4.5,            // the drum tumbles warm
  ironSeconds: 3.6,           // the customer irons
  showSeconds: 2.8,           // the clean clothes are held up with hearts
  flySeconds: 1.2,            // flight time of the clothes between machines
};
