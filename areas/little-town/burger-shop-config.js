import { commonShopConfig } from '../../core/shop/shop-config.js';

// All tunable timings and limits of the Burger Shop game in one place (seconds unless noted). The keys every
// shop shares (arrival gap, leave cooldown, max inside, pair chance and delay, stain delay, carry seconds, max
// bubbles, hand guide delay) come from core/shop/shop-config.js with the Burger Shop's values unchanged.
export const burgerShopConfig = {
  ...commonShopConfig,
  firstVisitor: 3,            // after the first table and chairs are placed
  consume: [15, 20],          // seconds a customer spends eating and drinking in total (shared between their items)
  // Kitchen: food appears by itself, one item at a time per kind, while its table or rack has room.
  // `first` is the wait before the first item, `every` the random gap after each one, `seconds`
  // how long staff cook before transferring food to the cabinet. Tapping the
  // grill, drink machine or fries station still makes an item right away.
  autoMake: {
    enabled: true,
    first: [2, 4],
    every: [7, 15],
    seconds: 1.1,
  },
  // Picture bubbles show what visitors want; service does not depend on taps.
  maxRequestBubbles: 2,
};
