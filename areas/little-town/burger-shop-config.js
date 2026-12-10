// All tunable timings and limits of the Burger Shop game in one place (seconds unless noted).
export const burgerShopConfig = {
  // Visitors
  firstVisitor: 3,            // after the first table and chairs are placed
  arrivalGap: [7, 15],        // random gap before the next arrival (the clock runs while visitors are inside)
  leaveCooldown: [5, 12],     // a visitor who left waits this long before coming again
  maxInside: 4,               // visitors inside at once
  pairChance: .3,             // chance that a new arrival is two visitors together (needs 2 free chairs and 2 free places)
  pairDelay: 1.1,             // the second of a pair starts walking in this long after the first
  eat: { burger: 9, drink: 6 },
  // Kitchen
  make: { burger: 3, drink: 2 },
  // Hand guide: idle seconds before the hand shows the next step
  handGuideDelay: 4,
};
