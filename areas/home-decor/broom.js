export function buildBroom(root, part, cylinder) {
  part(root, 'Broom handle', 0xb18a61, [.08, .83, 0], [.061, 1.42, .061], cylinder).rotation.z = -.10;
  part(root, 'Broom collar', 0x819a94, [0, .226, 0], [.33, .09, .17]);
  part(root, 'Broom bristles', 0xd2a662, [0, .105, 0], [.42, .21, .16]);
  for (const x of [-.15, -.075, 0, .075, .15]) {
    part(root, 'Bristle seam', 0xb98d54, [x, .078, .082], [.013, .14, .008]);
  }
}
