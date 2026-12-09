export function buildSmallChestContents(THREE, root, part, cylinder, kind) {
  const contents = new THREE.Group();
  contents.name = kind === 'toy' ? 'Toy chest contents' : 'Cleaning chest contents';
  contents.visible = false;
  contents.position.y = .085;
  root.add(contents);
  const prop = new THREE.Group();
  contents.add(prop);
  if (kind === 'toy') {
    prop.name = 'Toy car in chest';
    prop.position.set(-.19, .29, .087);
    part(prop, 'Car chassis', 0xe27a57, [0, .085, 0], [.38, .13, .22]);
    part(prop, 'Car cabin', 0xf2ab63, [.026, .184, -.006], [.17, .095, .17]);
    part(prop, 'Car window', 0xbad5d7, [.026, .183, .084], [.113, .055, .015]);
    for (const x of [-.123, .123]) for (const z of [-.103, .103]) {
      part(prop, 'Car wheel', 0x53515a, [x, .043, z], [.084, .048, .084], cylinder).rotation.x = Math.PI / 2;
    }
    part(contents, 'Robot body', 0x88acac, [.23, .27, -.086], [.145, .15, .13]);
    part(contents, 'Robot head', 0xabd0c6, [.23, .394, -.086], [.175, .102, .146]);
    for (const x of [.199, .257]) part(contents, 'Robot eye', 0x49566b, [x, .409, -.009], [.025, .022, .012]);
    part(contents, 'Toy ball', 0xe9bd60, [.24, .279, .156], [.25, .25, .25], new THREE.IcosahedronGeometry(.5, 1));
  } else {
    prop.name = 'Duster in chest';
    prop.position.set(-.04, .282, .11);
    part(prop, 'Duster handle', 0xbb8b63, [-.115, 0, 0], [.043, .36, .043], cylinder).rotation.z = Math.PI / 2;
    const feather = new THREE.IcosahedronGeometry(.5, 1);
    for (const [x, color] of [[.08, 0xa9a3c3], [.15, 0xbdb4d2], [.22, 0xc8bddb]]) {
      part(prop, 'Duster feathers', color, [x, .012, 0], [.19, .12, .15], feather);
    }
    part(contents, 'Folded cleaning cloth', 0x86b6ad, [-.19, .208, -.145], [.29, .09, .2]);
    part(contents, 'Cloth trim', 0xb5d6c8, [-.19, .251, -.09], [.27, .01, .033]);
    part(contents, 'Scrub sponge', 0xe5c270, [.23, .225, -.121], [.2, .11, .16]);
    part(contents, 'Sponge scrubbing side', 0x7f9b82, [.23, .284, -.121], [.2, .022, .16]);
  }
  return { contents, prop };
}
