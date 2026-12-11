// Where each Family Massage staff member stands, by furniture id (ids of family-massage-furniture.js). A post is a
// virtual station that follows its furniture, so the staff member keeps working when the piece is moved or turned.
// `spots` are local standing places around the footprint ([x, z] in furniture space; they turn with it). The first
// spot is tried first. `side` lists which sides are tried: 'x' the long sides, 'front'/'back' the ends.
export const staffPosts = [
  { name: 'Therapist A', furniture: 'massage-mat-a', job: 'therapist', sides: ['x+', 'x-', 'back', 'front'] },
  { name: 'Therapist B', furniture: 'massage-mat-b', job: 'therapist', sides: ['x-', 'x+', 'back', 'front'] },
  { name: 'Tea Server', furniture: 'tea-counter', job: 'server', sides: ['back', 'front'] },
  { name: 'Greeter', furniture: 'reception-desk', job: 'greeter', sides: ['back', 'front'], faceOut: true },
];

// Local spots on one side of a footprint ({ halfX, halfZ }), 0.5 m from the edge.
export function postSpots({ halfX, halfZ }, sides) {
  const gap = .5, x = halfX + gap, z = halfZ + gap;
  const table = { 'x+': [[x, 0], [x, -halfZ * .5], [x, halfZ * .5]], 'x-': [[-x, 0], [-x, -halfZ * .5], [-x, halfZ * .5]],
    front: [[0, z], [-halfX * .5, z], [halfX * .5, z]], back: [[0, -z], [-halfX * .5, -z], [halfX * .5, -z]] };
  return sides.flatMap(side => table[side]);
}
