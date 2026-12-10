// All tunable timings and limits of the Burger Shop game in one place (seconds unless noted).
export const burgerShopConfig = {
  // Visitors
  firstVisitor: 3,            // after the first table and chairs are placed
  arrivalGap: [7, 15],        // random gap before the next arrival (the clock runs while visitors are inside)
  leaveCooldown: [5, 12],     // a visitor who left waits this long before coming again
  maxInside: 4,               // visitors inside at once
  pairChance: .3,             // chance that a new arrival is two visitors together (needs 2 free chairs and 2 free places)
  pairDelay: 1.1,             // the second of a pair starts walking in this long after the first
  consume: [15, 20],          // seconds a customer spends eating and drinking in total (shared between their items)
  stainDelay: [20, 30],       // a floor stain appears at random after this many seconds; tap it to mop it away
  // Kitchen: food appears by itself, one item at a time per kind, while its table or rack has room.
  // `first` is the wait before the first item, `every` the random gap after each one, `seconds`
  // how long the staff member's reaching animation lasts before the item pops up. Tapping the
  // grill, drink machine or fries station still makes an item right away.
  autoMake: {
    enabled: true,
    first: [2, 4],
    every: [7, 15],
    seconds: 1.1,
  },
  // Tap-only play: carrying an item to a table or trash to the bin takes this long (smooth, never a jump).
  carrySeconds: 1.1,
  // Picture bubbles: at most this many at once (customer requests first, up to `maxRequestBubbles`, then the
  // ready item that answers a request, then trash). Everything else stays tappable without a bubble.
  maxBubbles: 4,
  maxRequestBubbles: 2,
  // Hand guide: idle seconds before the hand shows the next step
  handGuideDelay: 4,
};
