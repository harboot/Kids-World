// Where each Laundry staff member stands, by furniture id (ids of laundry-furniture.js). A post is a virtual station
// that follows its furniture, so the staff member keeps working when the piece is moved or turned. `sides` lists the
// sides of the footprint that are tried, best first ('x+', 'x-' the long sides, 'front'/'back' the ends). The staff
// never stand in front of a machine, so customers always have room there.
export const staffPosts = [
  { name: 'Attendant', furniture: 'laundry-cart', job: 'attendant', sides: ['x-', 'front'] },
  { name: 'Helper', furniture: 'detergent-shelf', job: 'restocker', sides: ['front'] },
];

// Local spots on one side of a footprint ({ halfX, halfZ }), 0.5 m from the edge.
export function postSpots({ halfX, halfZ }, sides) {
  const gap = .5, x = halfX + gap, z = halfZ + gap;
  const table = { 'x+': [[x, 0], [x, -halfZ * .5], [x, halfZ * .5]], 'x-': [[-x, 0], [-x, -halfZ * .5], [-x, halfZ * .5]],
    front: [[0, z], [-halfX * .5, z], [halfX * .5, z]], back: [[0, -z], [-halfX * .5, -z], [halfX * .5, -z]] };
  return sides.flatMap(side => table[side]);
}
