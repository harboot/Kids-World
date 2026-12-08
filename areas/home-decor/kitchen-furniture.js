import { createKitchenCabinetSnaps } from './kitchen-cabinet-snaps.js';
import { createFurniturePlacement } from '../../core/room/furniture-placement.js';

export function createKitchenFurniture(THREE, options) {
  const snaps = createKitchenCabinetSnaps(THREE);
  const { item, complete } = createFurniturePlacement(THREE, { ...options, dropSnaps: snaps.candidates });
  const cube = new THREE.BoxGeometry();
  const cylinder = new THREE.CylinderGeometry(.5, .5, 1, 12);
  const fruit = new THREE.IcosahedronGeometry(.5, 1);
  const materials = new Map();
  function part(root, name, color, position, size, geometry = cube) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, flatShading: true }));
    const mesh = new THREE.Mesh(geometry, materials.get(color));
    mesh.name = name;
    mesh.position.set(...position);
    mesh.scale.set(...size);
    root.add(mesh);
    return mesh;
  }
  const wood = 0xbf9670;
  const cream = 0xf3dfc3;
  const sage = 0x9fb9a3;
  const metal = 0xbfcbd0;
  const dark = 0x504a46;

  function base(root, width, x = 0, z = 0, depth = .94) {
    part(root, 'Cabinet base', sage, [x, .45, z], [width, .9, depth]);
  }
  function doors(root, width, count, x = 0, z = 0) {
    const panel = width / count;
    for (let i = 0; i < count; i++) {
      const center = x - width / 2 + panel * (i + .5);
      part(root, 'Cabinet door', 0xb3c9b3, [center, .46, z + .487], [panel - .065, .75, .035]);
      part(root, 'Cabinet pull', wood, [center, .7, z + .52], [.17, .035, .032]);
    }
  }
  function cabinet(id, name, home, furnish) {
    item(id, name, home, [.60, .55], root => {
      base(root, 1.12);
      doors(root, 1.12, 1);
      part(root, 'Countertop', cream, [0, .95, 0], [1.2, .1, 1.1]);
      furnish(root);
    });
  }

  item('dining-table', 'Small Dining Table', [0, 1.2], [.87, .65], root => {
    for (const x of [-.69, .69]) for (const z of [-.47, .47]) {
      part(root, 'Table leg', wood, [x, .4, z], [.105, .8, .105]);
    }
    part(root, 'Tabletop', wood, [0, .85, 0], [1.7, .1, 1.24]);
    const paper = part(root, 'Folded newspaper', 0xf0e8d7, [-.24, .914, .13], [.51, .025, .39]);
    paper.rotation.y = -.16;
    for (const z of [-.115, -.06, 0, .06]) {
      part(paper, 'Print column', 0x918981, [0, .56, z / .39], [.59, .12, .036]);
    }
    for (const [x, color] of [[-.03, 0x86a5ab], [.49, 0xd6a596]]) {
      part(root, 'Coffee cup', color, [x, .983, -.32], [.19, .166, .19], cylinder);
      part(root, 'Coffee', 0x664332, [x, 1.068, -.32], [.155, .008, .155], cylinder);
      part(root, 'Cup handle', color, [x + .102, .987, -.32], [.075, .06, .05]);
    }
    part(root, 'Snack plate', 0xfff2dc, [.37, .923, .17], [.36, .046, .36], cylinder);
    for (const [x, z] of [[.3, .13], [.4, .22], [.45, .12]]) {
      part(root, 'Biscuit', 0xdca96d, [x, .961, z], [.083, .036, .074], cylinder);
    }
  });
  for (const [id, x, color] of [['dining-chair-1', -1.35, sage], ['dining-chair-2', 1.35, 0xd3a78c]]) {
    item(id, 'Dining Chair', [x, 1.35], [.4, .42], root => {
      for (const legX of [-.27, .27]) for (const z of [-.29, .27]) {
        part(root, 'Chair leg', wood, [legX, .25, z], [.075, .5, .075]);
      }
      part(root, 'Chair seat', color, [0, .51, 0], [.7, .1, .73]);
      for (const backX of [-.27, .27]) part(root, 'Back support', wood, [backX, .8, -.31], [.075, .58, .075]);
      part(root, 'Chair backrest', color, [0, 1.02, -.31], [.65, .24, .085]);
    });
  }

  item('fridge', 'Fridge', [-3.55, -2.65], [.69, .67], root => {
    part(root, 'Fridge back', 0xe5d3ba, [0, 1.05, -.46], [1.34, 2.1, .24]);
    for (const x of [-.61, .61]) part(root, 'Fridge side', 0xe5d3ba, [x, 1.05, .04], [.12, 2.1, 1.01]);
    for (const y of [.07, .63, 1.42, 2.03]) {
      part(root, 'Fridge shelf', 0xece7db, [0, y, .04], [1.11, .14, 1.01]);
    }
    // Stock both visible shelves and keep the interactive snack near the door.
    for (const [x, color, name] of [[-.36, 0xeee7cf, 'Milk bottle'], [-.13, 0xb8d4b8, 'Yogurt drink']]) {
      part(root, name, color, [x, .87, -.11], [.16, .34, .16], cylinder);
      part(root, name + ' cap', 0x79a4a9, [x, 1.055, -.11], [.123, .032, .123], cylinder);
    }
    part(root, 'Juice carton', 0xe9a65e, [-.33, .855, .24], [.17, .3, .15]);
    part(root, 'Juice carton label', 0xffe6b2, [-.33, .857, .318], [.12, .139, .009]);
    part(root, 'Egg carton', 0xd9c6a3, [.27, .761, -.16], [.34, .12, .23]);
    for (const [x, color] of [[.03, 0xd8846b], [.23, 0xb8a279], [.42, 0xc1d6a3]]) {
      part(root, 'Food jar', color, [x, .832, .1], [.15, .26, .15], cylinder);
      part(root, 'Jar cap', 0xf0e1bb, [x, .977, .1], [.165, .036, .165], cylinder);
    }
    part(root, 'Produce tray', 0x9db8ad, [-.25, .2, .15], [.47, .11, .41]);
    for (const [x, z, color] of [[-.39, .21, 0xd97d4b], [-.23, .26, 0x79a471], [-.15, .08, 0x9eb578]]) {
      part(root, 'Vegetable', color, [x, .291, z], [.16, .16, .17], fruit);
    }
    part(root, 'Leftovers box', 0xc4b2d1, [.28, .254, .17], [.34, .23, .28]);
    part(root, 'Leftovers lid', 0xe3d2df, [.28, .38, .17], [.36, .035, .3]);
    part(root, 'Fridge snack', 0xd9a263, [.25, .744, .39], [.17, .096, .13]);
    const door = new THREE.Group();
    door.name = 'Fridge hinge';
    door.position.set(-.64, 0, .565);
    root.add(door);
    part(door, 'Fridge door', 0xf5e7cf, [.64, .72, .035], [1.28, 1.38, .08]);
    part(door, 'Fridge handle', wood, [1.06, .84, .088], [.06, .25, .03]);
    part(root, 'Freezer door', 0xf5e7cf, [0, 1.75, .6], [1.28, .62, .08]);
    part(root, 'Freezer handle', wood, [.42, 1.85, .653], [.06, .25, .03]);
  });
  item('sink-cabinet', 'Double Cabinet with Sink', [2.4, -2.65], [.92, .55], root => {
    base(root, 1.8);
    doors(root, 1.8, 2);
    for (const x of [-.731, .731]) part(root, 'Countertop side', cream, [x, .95, 0], [.378, .1, 1.1]);
    for (const z of [-.46, .46]) part(root, 'Countertop rim', cream, [0, .95, z], [1.084, .1, .18]);
    part(root, 'Sink basin', metal, [0, .915, 0], [1.08, .03, .74]);
    part(root, 'Drain', dark, [0, .932, 0], [.09, .006, .09], cylinder);
    part(root, 'Faucet stem', metal, [0, 1.15, -.44], [.07, .3, .07]);
    part(root, 'Faucet spout', metal, [0, 1.3, -.31], [.07, .07, .31]);
    const water = part(root, 'Sink water stream', 0x8fc9de, [0, 1.1, -.18], [.037, .34, .037], cylinder);
    water.visible = false;
    const splash = part(root, 'Sink splash', 0xb4e1e9, [0, .938, -.18], [.15, .018, .14], cylinder);
    splash.visible = false;
    part(root, 'Dish in sink', 0xf5e7cf, [.22, .938, .08], [.24, .025, .24], cylinder);
  });
  cabinet('blender-cabinet', 'Cabinet with Blender', [-1.8, -2.65], root => {
    part(root, 'Blender base', 0xd2a49c, [0, 1.09, -.03], [.4, .18, .38]);
    const jar = part(root, 'Blender jar', 0xc5dadd, [0, 1.39, -.03], [.34, .42, .34], cylinder);
    jar.material = new THREE.MeshStandardMaterial({ color: 0xc5dadd, transparent: true, opacity: .38, depthWrite: false, flatShading: true });
    part(root, 'Blender juice', 0xe7a058, [0, 1.295, -.03], [.265, .19, .265], cylinder).visible = false;
    part(root, 'Blender lid', 0x8b9f9f, [0, 1.62, -.03], [.37, .055, .37], cylinder);
    part(root, 'Blender handle', 0x8b9f9f, [.19, 1.42, -.03], [.08, .19, .07]);
    for (const [name, x] of [['Child juice glass', -.4], ['Dad juice glass', .4]]) {
      const glass = new THREE.Group();
      glass.name = name;
      glass.position.set(x, 1, .27);
      glass.visible = false;
      root.add(glass);
      part(glass, 'Glass rim', 0xcde2dd, [0, .15, 0], [.143, .025, .143], cylinder);
      part(glass, 'Juice', 0xeaa54f, [0, .079, 0], [.128, .145, .128], cylinder);
    }
  });
  cabinet('oven-cabinet', 'Cabinet with Oven', [-.5, -2.65], root => {
    part(root, 'Oven body', metal, [0, 1.29, -.03], [.87, .58, .65]);
    part(root, 'Oven glass', dark, [0, 1.27, .3], [.68, .36, .027]);
    const ovenLight = part(root, 'Oven light', 0xffa453, [0, 1.276, .315], [.56, .23, .008]);
    ovenLight.material = ovenLight.material.clone();
    ovenLight.material.emissive.setHex(0xc35719);
    ovenLight.material.emissiveIntensity = .55;
    ovenLight.visible = false;
    part(root, 'Oven handle', 0xe8d5bd, [0, 1.42, .329], [.53, .035, .035]);
    part(root, 'Oven dial', cream, [.32, 1.52, .318], [.09, .06, .035]);
  });
  cabinet('stove-cabinet', 'Cabinet with Stove', [.8, -2.65], root => {
    part(root, 'Stovetop', dark, [0, 1.038, 0], [.96, .076, .79]);
    for (const x of [-.23, .23]) for (const z of [-.18, .18]) {
      part(root, 'Stove burner', 0x817d77, [x, 1.085, z], [.26, .024, .26], cylinder);
    }
    const flame = part(root, 'Stove flame', 0x59a8ff, [.23, 1.108, .18], [.237, .04, .237], cylinder);
    flame.material = flame.material.clone();
    flame.material.emissive.setHex(0x286bff);
    flame.material.emissiveIntensity = .65;
    flame.visible = false;
    part(root, 'Cooking pot', 0x749c9e, [.23, 1.23, .18], [.29, .22, .29], cylinder);
    part(root, 'Soup', 0xdca96d, [.23, 1.341, .18], [.245, .008, .245], cylinder);
    part(root, 'Pot handle', dark, [.406, 1.265, .18], [.105, .04, .053]);
  });
  function cornerCabinet(root) {
    base(root, 1.7, 0, -.30, 1.1);
    base(root, 1.1, -.30, .55, .6);
    part(root, 'Corner rear countertop', cream, [0, .95, -.30], [1.7, .1, 1.1]);
    part(root, 'Corner return countertop', cream, [-.30, .95, .55], [1.1, .1, .6]);
  }
  item('corner-cabinet', 'Corner Cabinet with Fruit Basket', [-3.45, .32], [.85, .85], root => {
    cornerCabinet(root);
    part(root, 'Woven fruit basket', 0xb28457, [-.38, 1.075, .17], [.49, .15, .45], cylinder);
    for (const [x, z, color] of [[-.51, .11, 0xd56c54], [-.33, .1, 0xe5a749], [-.38, .28, 0xa9b965]]) {
      part(root, x === -.51 ? 'Basket apple' : 'Fruit', color, [x, 1.19, z], [.17, .18, .17], fruit);
    }
  });
  item('empty-corner-cabinet', 'Empty Corner Cabinet', [3.5, 1.32], [.85, .85], cornerCabinet);
  item('trash-bin', 'Trash Bin', [3.35, -.72], [.31, .31], root => {
    part(root, 'Bin body', 0x87999b, [0, .29, 0], [.54, .58, .54], cylinder);
    part(root, 'Bin opening', 0x4d5958, [0, .583, 0], [.49, .016, .49], cylinder);
    const hinge = new THREE.Group();
    hinge.name = 'Trash lid hinge';
    hinge.position.set(0, .597, -.235);
    root.add(hinge);
    part(hinge, 'Trash lid', 0xa9b6b5, [0, .026, .235], [.56, .052, .56], cylinder);
    part(hinge, 'Lid handle', 0x586968, [0, .06, .285], [.14, .037, .08]);
    return open => { hinge.rotation.x = open ? -1.17 : 0; };
  });
  item('doormat', 'Doormat', [-3.85, 1.65], [.5, .4], root => {
    part(root, 'Mat backing', 0x9b7356, [0, .014, 0], [.97, .028, .75]);
    part(root, 'Mat weave', 0xc29b6c, [0, .03, 0], [.88, .02, .66]);
    for (const z of [-.25, -.16, -.07, .02, .11, .20, .29]) {
      part(root, 'Woven stripe', 0xad835e, [0, .041, z], [.86, .008, .021]);
    }
  }, { solid: false, shadow: false });
  item('broom', 'Broom', [-4.03, -1.13], [.33, .22], root => {
    part(root, 'Broom handle', 0xb18a61, [.08, .83, 0], [.061, 1.42, .061], cylinder).rotation.z = -.10;
    part(root, 'Broom collar', 0x819a94, [0, .226, 0], [.33, .09, .17]);
    part(root, 'Broom bristles', 0xd2a662, [0, .105, 0], [.42, .21, .16]);
    for (const x of [-.15, -.075, 0, .075, .15]) {
      part(root, 'Bristle seam', 0xb98d54, [x, .078, .082], [.013, .14, .008]);
    }
  });
  item('tray', 'Serving Tray', [3.2, .18], [.38, .29], root => {
    part(root, 'Tray bottom', 0xbb8b69, [0, .043, 0], [.73, .065, .54]);
    for (const z of [-.245, .245]) part(root, 'Tray rim', 0xd6ae86, [0, .089, z], [.7, .06, .038]);
    for (const x of [-.344, .344]) {
      part(root, 'Tray short rim', 0xd6ae86, [x, .087, 0], [.042, .06, .49]);
      part(root, 'Tray handle', 0xa87d61, [x, .13, 0], [.058, .04, .16]);
    }
  }, { shadow: false });
  const furniture = complete();
  const widths = new Map([
    ['sink-cabinet', .92], ['blender-cabinet', .60], ['oven-cabinet', .60], ['stove-cabinet', .60],
  ]);
  for (const { id, object } of furniture.stations) {
    if (widths.has(id)) snaps.registerStraight(object, widths.get(id));
    else if (id === 'corner-cabinet' || id === 'empty-corner-cabinet') snaps.registerCorner(object);
  }
  const bin = furniture.stations.find(station => station.id === 'trash-bin');
  const binTap = furniture.tapTargets.find(target => target.id === bin.id);
  binTap.onTap = () => {
    if (bin.available()) bin.toggle();
  };
  return furniture;
}

export function buildSpiceShelf(root, block, yaw) {
  root.rotation.y = yaw;
  block(root, 'Spice shelf board', 0xbf9670, [0, 0, .15], [1.25, .07, .3]);
  for (const x of [-.46, .46]) block(root, 'Shelf bracket', 0x9d7754, [x, -.13, .07], [.075, .23, .14]);
  for (const [x, color] of [[-.44, 0xb96d56], [-.15, 0xdfad62], [.14, 0xa9b878], [.43, 0xc3a084]]) {
    block(root, 'Spice jar', color, [x, .149, .16], [.16, .22, .145]);
    block(root, 'Jar lid', 0x715b48, [x, .274, .16], [.174, .04, .16]);
  }
  return () => {};
}
