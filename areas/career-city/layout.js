export const avenues = [-100, -60, -20, 20, 60, 100];
export const roadHalfWidth = 6;
export const blockSize = 40 - 2 * roadHalfWidth;

// Rows run north to south. Sites sit back from the south curb, leaving a vehicle apron.
export const blocks = [
  ['houses', 'school', 'apartments', 'hospital', 'houses'],
  ['animal-clinic', 'offices', 'fire-station', 'police-station', 'bank'],
  ['houses', 'restaurant', 'park', 'post-office', 'offices'],
  ['apartments', 'shops', 'shops', 'offices', 'construction-site'],
  ['houses', 'houses', 'auto-workshop', 'city-services', 'apartments'],
];

// Width, depth and entry clearance are shared by the shell and its collision walls.
export const sites = {
  'fire-station': { name: 'Fire Station', color: 0xdf5047, trim: 0xffbd74, width: 23, depth: 15, height: 7, bays: 3, feature: 'tower' },
  hospital: { name: 'Hospital', color: 0xeef2e9, trim: 0x31b6a7, width: 24, depth: 15, height: 7.8, bays: 2, feature: 'cross' },
  'police-station': { name: 'Police Station', color: 0x638fd8, trim: 0x243e73, width: 23, depth: 14, height: 7.4, bays: 2, feature: 'shield' },
  'construction-site': { name: 'Construction Site', color: 0xeeb85a, trim: 0x984b3e, width: 23, depth: 14, height: 6.4, bays: 2, feature: 'crane' },
  'auto-workshop': { name: 'Auto Workshop', color: 0x4ba8b7, trim: 0x27535c, width: 23, depth: 15, height: 6.7, bays: 3, feature: 'sawtooth' },
  restaurant: { name: 'Restaurant', color: 0xf39765, trim: 0xb52d57, width: 22, depth: 14, height: 6.8, bays: 1, feature: 'awning' },
  'post-office': { name: 'Post Office', color: 0xffd15d, trim: 0x525695, width: 22, depth: 14, height: 7, bays: 2, feature: 'envelope' },
  school: { name: 'School', color: 0xffb45f, trim: 0xbd6051, width: 24, depth: 15, height: 7, bays: 1, feature: 'clock' },
  'animal-clinic': { name: 'Animal Clinic', color: 0xc7a5e1, trim: 0x685091, width: 22, depth: 14, height: 7, bays: 1, feature: 'paw' },
  'city-services': { name: 'City Services', color: 0x7caf89, trim: 0x375e52, width: 23, depth: 15, height: 7, bays: 3, feature: 'tanks' },
  bank: { name: 'Bank', color: 0xe9d3af, trim: 0x4d8879, width: 23, depth: 14, height: 7.8, bays: 1, feature: 'portico' },
};
