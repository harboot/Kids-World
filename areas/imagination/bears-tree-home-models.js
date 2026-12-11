import { addGroup } from '../../core/geometry.js';

// Cartoon-style yard models, original shapes and colors. Every builder fills a group whose origin
// is on the ground and whose front faces +Z. Parts that taps animate are kept in `root.userData`.
export function createBearsTreeHomeModels(THREE, { mesh, matte, round, box, facet }) {
  const cyl = new THREE.CylinderGeometry(1, 1, 1, 14), taper = new THREE.CylinderGeometry(.72, 1, 1, 14);
  const wood = 0xc58a52, darkWood = 0x8d5a34, plank = 0xd9a066;
  const m = (...a) => mesh(...a);

  function house(root) {
    // Giant trunk with a wooden front built into it, a round window and a plank door.
    mesh(taper, matte(0x8a6240), 0, 3.5, -1.2, 2.3, 7, 2.3, root);
    mesh(round, matte(0x8a6240), 0, 6.8, -1.2, 2.6, 1.3, 2.6, root);
    for (const [x, z, s, r] of [[-2.2, -.3, 1.0, .5], [2.3, -.6, 1.1, -.4], [-1.4, .9, .8, .2], [1.5, .8, .75, -.2], [0, -3.1, 1.2, 0]])
      mesh(round, matte(0x7e583a), x, .22, z, s * 1.2, .38, s * .8, root).rotation.y = r;
    const canopy = addGroup(THREE, root, 'Tree canopy', 0, 7.4, -1.4);
    for (const [x, y, z, s, c] of [[0, .8, 0, 3.4, 0x4f9a47], [-3.2, .1, .4, 2.5, 0x5aa84f], [3.4, .2, .2, 2.7, 0x56a24c], [-1.2, 1.9, -.6, 2.4, 0x62b056], [1.9, 1.7, -.3, 2.3, 0x4a9442], [-4.6, -.6, -.4, 1.8, 0x5aa84f]])
      mesh(round, matte(c), x, y, z, s, s * .72, s, canopy);
    const branch = mesh(cyl, matte(0x7e583a), 3.7, 5.6, -1.2, .28, 3.2, .28, root);
    branch.rotation.z = -1.15;
    // Wooden front wall with planks, roof beam, round window and the door.
    const front = addGroup(THREE, root, 'House front', 0, 0, .7);
    mesh(box, matte(plank), 0, 1.35, 0, 3.5, 2.7, .3, front);
    for (let i = -8; i <= 8; i++) mesh(box, matte(i % 2 ? 0xcf9459 : 0xe0ab6f), i * .2, 1.35, .17, .02, 2.7, .02, front);
    mesh(box, matte(darkWood), 0, 2.78, .12, 3.9, .24, .46, front);
    mesh(round, matte(0x7e583a), -1.85, 1.3, -.1, .5, 1.5, .55, front);
    mesh(round, matte(0x7e583a), 1.85, 1.3, -.1, .5, 1.5, .55, front);
    // Door: hinged on its left edge, so `door` can swing open.
    mesh(box, matte(0x6b4528), 0, 1.0, .2, 1.34, 2.0, .1, front);
    const door = addGroup(THREE, front, 'Door', -.58, 0, .27);
    mesh(box, matte(0xb88049), .58, 1.0, 0, 1.12, 1.88, .1, door);
    for (const y of [.55, 1.45]) mesh(box, matte(darkWood), .58, y, .06, 1.0, .08, .03, door);
    mesh(round, matte(0xf2c14e), .98, .95, .08, .07, .07, .07, door);
    // Round attic window with a flower box, welcome mat and a step.
    mesh(cyl, matte(darkWood), -1.2, 2.1, .2, .34, .06, .34, front).rotation.x = Math.PI / 2;
    mesh(cyl, matte(0xa8dcef), -1.2, 2.1, .24, .26, .05, .26, front).rotation.x = Math.PI / 2;
    mesh(box, matte(0xd8703f), 1.15, .95, .3, .9, .2, .22, front);
    for (let i = 0; i < 5; i++) mesh(round, matte([0xf06292, 0xffd54f, 0xffffff][i % 3]), .85 + i * .15, 1.14, .34, .1, .1, .08, front);
    mesh(box, matte(0xb3a58a), 0, .09, 1.0, 1.6, .18, .7, front);
    mesh(box, matte(0xc2b79a), 0, .02, 1.7, 1.2, .05, .4, front);
    // Blue mailbox on the left wall with a flag and a letter.
    const mailbox = addGroup(THREE, front, 'Mailbox', -1.65, 1.45, .24);
    mesh(box, matte(0x2e6f9e), 0, 0, 0, .34, .46, .16, mailbox);
    mesh(box, matte(0xf4f0e4), 0, .26, .03, .28, .06, .14, mailbox);
    const flag = addGroup(THREE, mailbox, 'Mailbox flag', .19, -.06, 0);
    mesh(box, matte(0xe84e45), 0, .1, 0, .04, .22, .03, flag);
    mesh(box, matte(0xe84e45), .08, .2, 0, .15, .08, .03, flag);
    flag.rotation.z = -1.3;
    const letter = mesh(box, matte(0xffffff), 0, .1, .1, .22, .14, .01, mailbox);
    letter.visible = false;
    root.userData = { door, mailbox, flag, letter, canopy };
  }

  function daisyBed(root) {
    mesh(cyl, matte(0x7a5233), 0, .03, 0, .95, .06, .95, root);
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI * 2 / 16;
      mesh(box, matte(i % 2 ? 0xb5604a : 0xc4705a), Math.sin(a) * .95, .1, Math.cos(a) * .95, .27, .2, .15, root).rotation.y = a;
    }
    mesh(cyl, matte(0x62a84f), 0, .07, 0, .88, .04, .88, root);
    const daisies = [];
    for (let i = 0; i < 12; i++) {
      const a = i * 2.399963, r = .18 + .52 * Math.sqrt((i + .5) / 12), d = addGroup(THREE, root, 'Daisy ' + i, Math.sin(a) * r, .09, Math.cos(a) * r);
      const h = .28 + (i % 3) * .06;
      mesh(box, matte(0x4f9a47), 0, h / 2, 0, .025, h, .025, d);
      const bloom = addGroup(THREE, d, 'Daisy bloom', 0, h, 0);
      for (let j = 0; j < 8; j++) { const p = j * Math.PI / 4; mesh(round, matte(0xffffff), Math.sin(p) * .075, 0, Math.cos(p) * .075, .055, .02, .05, bloom); }
      mesh(round, matte(0xffd24a), 0, .015, 0, .045, .03, .045, bloom);
      bloom.rotation.x = -.35; bloom.rotation.y = a;
      daisies.push({ group: d, bloom });
    }
    root.userData = { daisies };
  }

  function beehive(root) {
    mesh(box, matte(0x8d5a34), 0, .12, 0, .5, .24, .5, root);
    const supers = addGroup(THREE, root, 'Hive boxes');
    for (let i = 0; i < 2; i++) {
      mesh(box, matte(i ? 0xf0c36d : 0xe3b062), 0, .36 + i * .27, 0, .46, .26, .46, supers);
      mesh(box, matte(0xc79245), 0, .36 + i * .27, .235, .44, .015, .01, supers);
    }
    mesh(box, matte(0x3b2a1c), 0, .2, .26, .2, .04, .02, root);
    const lid = mesh(box, matte(0xb3753f), 0, .84, 0, .56, .07, .56, root);
    root.userData = { lid };
  }

  function fence(root) {
    for (const x of [-.68, .68]) {
      mesh(box, matte(wood), x, .38, 0, .13, .76, .13, root);
      mesh(box, matte(0xe6b57e), x, .78, 0, .16, .05, .16, root);
    }
    for (const y of [.28, .55]) mesh(box, matte(plank), 0, y, 0, 1.46, .11, .06, root);
    mesh(box, matte(0xe6b57e), 0, .42, 0, .1, .6, .05, root);
  }

  function gate(root) {
    for (const x of [-.68, .68]) {
      mesh(box, matte(darkWood), x, .45, 0, .15, .9, .15, root);
      mesh(box, matte(0xe6b57e), x, .92, 0, .19, .06, .19, root);
    }
    const panel = addGroup(THREE, root, 'Gate panel', -.6, 0, 0);
    for (const y of [.25, .6]) mesh(box, matte(0xe0ab6f), .6, y, 0, 1.12, .1, .05, panel);
    for (const x of [.12, .6, 1.08]) mesh(box, matte(0xe0ab6f), x, .43, 0, .09, .66, .05, panel);
    mesh(box, matte(darkWood), .6, .43, .03, 1.25, .06, .03, panel).rotation.z = .5;
    mesh(round, matte(0xf2c14e), 1.1, .5, .06, .05, .05, .05, panel);
    root.userData = { panel };
  }

  function pumpkin(root) {
    const body = addGroup(THREE, root, 'Pumpkin body', 0, .2, 0);
    for (let i = 0; i < 3; i++) {
      const s = i === 1 ? 1 : .86;
      mesh(round, matte(i === 1 ? 0xf08a24 : 0xe87b1c), 0, 0, 0, .33 * s, .26, .33 * s, body).rotation.y = i * Math.PI / 3;
    }
    mesh(box, matte(0x5c8a3a), 0, .26, 0, .06, .12, .06, body).rotation.z = .2;
    mesh(round, matte(0x6aa64a), .1, .3, 0, .07, .03, .12, body);
    root.userData = { body };
  }

  function smallTree(root) {
    mesh(cyl, matte(0x8a6240), 0, .6, 0, .12, 1.2, .12, root);
    const crown = addGroup(THREE, root, 'Tree crown', 0, 1.5, 0);
    for (const [x, y, z, s] of [[0, .15, 0, .75], [-.4, -.1, .15, .55], [.42, -.05, -.1, .55], [.05, .5, .05, .5]])
      mesh(round, matte(0x5ba64f), x, y, z, s, s * .85, s, crown);
    for (const [x, y, z] of [[.3, .1, .6], [-.5, -.2, .4], [.1, -.25, .55]]) mesh(round, matte(0xe84e45), x, y, z, .08, .08, .08, crown);
    root.userData = { crown };
  }

  function bush(root) {
    for (const [x, y, z, s] of [[0, .3, 0, .42], [-.38, .22, .1, .32], [.38, .24, -.05, .34]]) mesh(round, matte(0x4c9a46), x, y, z, s, s * .8, s, root);
    for (const [x, y, z] of [[.15, .4, .35], [-.35, .3, .35], [.4, .34, .25]]) mesh(round, matte(0xd0405f), x, y, z, .06, .06, .06, root);
  }

  function bucket(root) {
    const pail = addGroup(THREE, root, 'Bucket', 0, 0, 0);
    mesh(taper, matte(0x7aa6c2), 0, .2, 0, .21, .4, .21, pail);
    mesh(cyl, matte(0x4a6f89), 0, .4, 0, .2, .03, .2, pail);
    mesh(box, matte(0x4a6f89), 0, .5, 0, .34, .03, .03, pail);
    const shovel = addGroup(THREE, root, 'Shovel', .38, 0, -.05);
    mesh(box, matte(0xa67245), 0, .4, 0, .04, .8, .04, shovel);
    mesh(box, matte(0xaab4bb), 0, .06, .05, .15, .16, .02, shovel);
    shovel.rotation.z = -.18;
    root.userData = { pail };
  }

  function chair(root) {
    const seat = addGroup(THREE, root, 'Chair seat', 0, 0, 0);
    mesh(box, matte(plank), 0, .42, 0, .6, .07, .55, seat);
    mesh(box, matte(plank), 0, .78, -.25, .6, .6, .06, seat);
    for (const x of [-.25, .25]) mesh(box, matte(darkWood), x, .78, -.25, .05, .6, .07, seat);
    for (const [x, z] of [[-.25, .22], [.25, .22], [-.25, -.22], [.25, -.22]]) mesh(box, matte(wood), x, .2, z, .07, .4, .07, seat);
    mesh(box, matte(0xd8703f), 0, .47, .02, .5, .05, .45, seat);
    root.userData = { seat };
  }

  function sundial(root) {
    mesh(cyl, matte(0xb9b3a4), 0, .25, 0, .22, .5, .22, root);
    mesh(cyl, matte(0xcfc9b8), 0, .5, 0, .42, .06, .42, root);
    const dial = addGroup(THREE, root, 'Sundial top', 0, .56, 0);
    mesh(box, matte(0xd0a23e), 0, .12, 0, .04, .25, .3, dial).rotation.x = -.5;
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; mesh(box, matte(0x6f6a5d), Math.sin(a) * .3, 0, Math.cos(a) * .3, .03, .01, .06, dial).rotation.y = a; }
    root.userData = { dial };
  }

  function lantern(root) {
    mesh(box, matte(0x4b3a2c), 0, .55, 0, .07, 1.1, .07, root);
    mesh(box, matte(0x4b3a2c), 0, 1.14, 0, .3, .05, .3, root);
    const glass = new THREE.MeshLambertMaterial({ color: 0xfff1b8, emissive: 0x000000 });
    mesh(box, glass, 0, 1.0, 0, .22, .22, .22, root);
    mesh(box, matte(0x4b3a2c), 0, .85, 0, .28, .04, .28, root);
    mesh(facet, matte(0x4b3a2c), 0, 1.25, 0, .18, .1, .18, root);
    root.userData = { glass };
  }

  function stones(root) {
    for (const [x, z, s] of [[-.45, .3, .3], [.05, -.1, .34], [.5, -.4, .28]]) mesh(cyl, matte(0xcfc3a5), x, .03, z, s, .06, s * .85, root);
  }

  return { house, daisyBed, beehive, fence, gate, pumpkin, smallTree, bush, bucket, chair, sundial, lantern, stones };
}
