export const SUMMIT_SIZE = 40;
export const PARTY_TERRACE_RADIUS = 10.4;
export const PARTY_TERRACE_START = SUMMIT_SIZE / 2 - 0.4;

export const metadata = {
  id: 'frozen-castle',
  title: 'Frozen Castle',
  heading: ['Frozen', 'Castle'],
  description: 'Explore the palace and its mountain terrace. Complete six missions from the Ice Throne to the royal balcony and terrace bell.',
  missionCount: 6,
  canvasLabel: '3D crystal palace and mountaintop terrace',
  themeColor: '#dce9fb',
  width: SUMMIT_SIZE,
  depth: SUMMIT_SIZE + 2 * PARTY_TERRACE_RADIUS,
  spawn: { x: 0, z: 11.17 },
};
