// All tunable timings and limits of the Happy Teeth game in one place (seconds unless noted).
export const happyTeethConfig = {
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
  scrubDistance: 3.2,         // brush travel over the big tooth (world units) that makes it sparkle
  scrubIdleRate: .06,         // progress per second while the brush rests on the tooth (no child gets stuck)
  sparkleSeconds: 1.4,        // the sparkle stays this long before the next step
  mirrorSeconds: 2.6,         // the patient looks in the mirror and smiles
  finishSeconds: 1.6,         // pause after the sticker before the chair goes down
  paySeconds: 1.8,            // short pay animation at the reception desk
  stainDelay: [20, 30],       // a floor stain appears at random after this many seconds; tap it to mop it away
  // Hand guide: idle seconds before the hand shows the next step
  handGuideDelay: 4,
};
