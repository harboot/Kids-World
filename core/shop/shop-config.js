// Timing and limit keys that every Little Town shop shares, so each shop's config file only lists what differs
// (seconds unless noted). Spread it first: `{ ...commonShopConfig, arrivalGap: [8, 16], ... }`.
export const commonShopConfig = {
  arrivalGap: [7, 15],        // random gap before the next arrival (the clock runs while visitors are inside)
  leaveCooldown: [5, 12],     // a visitor who left waits this long before coming again
  maxInside: 4,               // people inside at once (a pair counts as two)
  pairChance: .3,             // chance that a new arrival is two people together
  pairDelay: 1.1,             // the second of a pair starts walking in this long after the first
  stainInset: { x: .9, front: 1.3 }, // stains stay this far from the side walls and the cropped front, so the hand can point at them
  stainDelay: [20, 30],       // a floor stain appears at random after this many seconds; tap it to mop it away
  carrySeconds: 1.1,          // tap-only play: an item that relocates travels this long (smooth, never a jump)
  maxBubbles: 4,              // picture bubbles shown at once (see speech-bubbles.js)
  handGuideDelay: 2,          // idle seconds before the hand shows the next tap (the hand then repeats after a short rest)
};
