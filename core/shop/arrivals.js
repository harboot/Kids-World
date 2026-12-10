// Who comes in next and where they sit, shared by the Little Town shops (THREE-free). A scene lists its idle
// visitors and the free seats and gets back one arrival: a single visitor, or a pair that sits together.
//   chooseArrival({ idle, free, freeSlots, pairChance, random, pickSeat, pairSeats, pairMembers, canSeat })
//   idle         visitors that may come now
//   free         seats a visitor can reach right now
//   freeSlots    people the shop can still take (a pair needs 2)
//   pickSeat     (seats) => the seat to use (usually the nearest to the door by pickInteractionSide)
//   pairSeats    optional (free) => [firstSeat, secondSeat] or null; without it nobody arrives in pairs
//   pairMembers  optional (idle) => [first, second] or null; default the first two idle visitors
//   canSeat      optional (visitor, seat) => boolean for single arrivals (adults avoid the child bench)
// Returns {members: [visitor, ...], seats: [seat, ...]} (members[1] arrives `pairDelay` later) or null.
export function chooseArrival({ idle, free, freeSlots, pairChance = 0, random, pickSeat, pairSeats = null, pairMembers = list => (list.length >= 2 ? [list[0], list[1]] : null), canSeat = () => true }) {
  if (!idle.length) return null;
  if (pairSeats && freeSlots >= 2 && free.length >= 2) {
    const members = pairMembers(idle);
    if (members && random() < pairChance) {
      const seats = pairSeats(free);
      if (seats?.[0] && seats?.[1]) return { members, seats };
    }
  }
  const visitor = idle[Math.floor(random() * idle.length)];
  const seat = pickSeat(free.filter(candidate => canSeat(visitor, candidate)));
  return seat ? { members: [visitor], seats: [seat] } : null;
}
