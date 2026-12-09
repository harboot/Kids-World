import { buildSmallChestContents } from './storage-chest-contents.js';
import { createFurniturePlacement } from '../../core/room/furniture-placement.js';
import { buildBroom } from './broom.js';

const shelfLevels = [.2, .85, 1.5];
const rackWidth = 1.48;
const rackDepth = .72;

export function createStorageFurniture(THREE, options) {
  const { item, complete } = createFurniturePlacement(THREE, { ...options, floorId: 'storage-floor' });
  const cube = new THREE.BoxGeometry();
  const cylinder = new THREE.CylinderGeometry(.5, .5, 1, 12);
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

  function buildRack(root) {
    for (const x of [-.69, .69]) {
      for (const z of [-.31, .31]) {
        part(root, 'Rack upright', 0x809386, [x, .75, z], [.085, 1.5, .075]);
      }
    }
    for (const top of shelfLevels) {
      part(root, 'Oak shelf', 0xcda77b, [0, top - .045, 0], [rackWidth, .09, rackDepth]);
      part(root, 'Shelf front trim', 0xa8805f, [0, top - .057, .36], [rackWidth, .046, .023]);
    }
    part(root, 'Rack rear brace', 0x809386, [0, 1.13, -.31], [1.34, .085, .055]);
  }
  const rackHomes = [[-4.55, -2.55], [-2.75, -2.55], [-.95, -2.55], [-4.55, -.9]];
  rackHomes.forEach((home, i) => {
    item(i ? 'storage-rack-' + (i + 1) : 'storage-rack', 'Storage Rack', home, [.77, .39], buildRack);
  });
  function buildCarton(root) {
    part(root, 'Cardboard body', 0xcd9c68, [0, .225, 0], [.62, .45, .49]);
    part(root, 'Packing tape', 0xe8c790, [0, .452, 0], [.108, .009, .49]);
    part(root, 'Paper label', 0xf4ead5, [.13, .24, .249], [.19, .12, .013]);
    part(root, 'Label stripe', 0x9a816a, [.13, .25, .257], [.12, .019, .006]);
  }
  const cartonHomes = [[-2.8, -1.65], [-1.85, -1.65], [-.9, -1.65], [-4.7, .12]];
  cartonHomes.forEach((home, i) => {
    item(i ? 'cardboard-box-' + (i + 1) : 'cardboard-box', 'Cardboard Box', home, [.33, .32], buildCarton, { shadow: false });
  });
  const smallChests = new Map();
  function buildChest(root, kind) {
    part(root, 'Chest bottom', 0xb38360, [0, .08, 0], [1.06, .16, .76]);
    for (const x of [-.49, .49]) part(root, 'Chest end', 0xc7976e, [x, .3, 0], [.08, .44, .76]);
    for (const z of [-.34, .34]) part(root, 'Chest side', 0xc7976e, [0, .3, z], [.9, .44, .08]);
    const hinge = new THREE.Group();
    hinge.name = 'Storage chest lid hinge';
    hinge.position.set(0, .52, -.37);
    root.add(hinge);
    part(hinge, 'Chest lid', 0xd9ad82, [0, .048, .37], [1.1, .096, .79]);
    part(hinge, 'Lid pull', 0x78665a, [0, .039, .776], [.19, .057, .036]);
    const interior = kind ? buildSmallChestContents(THREE, root, part, cylinder, kind) : null;
    if (interior) smallChests.set(kind, interior);
    return open => {
      hinge.rotation.x = open ? -Math.PI * .54 : 0;
      if (interior) interior.contents.visible = open;
    };
  }
  item('storage-chest', 'Storage Chest', [-1.15, -.85], [.56, .40], root => buildChest(root, 'toy'));
  item('storage-chest-2', 'Storage Chest', [-2.85, .25], [.56, .40], root => buildChest(root, 'cleaning'));
  item('storage-large-chest', 'Large Storage Chest', [-1.45, 1.3], [.82, .56], root => {
    const body = new THREE.Group();
    body.scale.set(1.45, 1.28, 1.36);
    root.add(body);
    const setOpen = buildChest(body);
    const packed = new THREE.Group();
    packed.name = 'Packed Christmas tree pieces';
    body.add(packed);
    const leaves = new THREE.ConeGeometry(.5, 1, 7);
    for (const [x, z, color] of [[-.22, .1, 0x42634e], [.08, -.12, 0x587955], [.24, .11, 0x76915e]]) {
      const branch = part(packed, 'Packed evergreen branch', color, [x, .31, z], [.24, .47, .25], leaves);
      branch.rotation.z = Math.PI / 2;
    }
    part(packed, 'Box of Christmas lights', 0xcba46f, [.22, .29, -.17], [.26, .18, .19]);
    packed.visible = false;
    return open => { setOpen(open); packed.visible = open; };
  });
  const bagBody = new THREE.IcosahedronGeometry(.5, 1);
  const knot = new THREE.IcosahedronGeometry(.5, 0);
  for (const [i, x, z] of [[1, -3.77, 2.05], [2, -5.04, 2.43]]) {
    item('wrapped-bag-' + i, 'Tied Black Plastic Bag', [x, z], [.48, .44], root => {
      part(root, 'Wrapped bundle', 0x50515a, [0, .44, 0], [.88, .90, .78], bagBody);
      for (const [dx, dz, angle] of [[-.15, .06, .18], [.11, .08, -.24], [.03, -.17, -.1]]) {
        part(root, 'Folded plastic', 0x62636c, [dx, .62, dz], [.23, .49, .2], knot).rotation.z = angle;
      }
      part(root, 'Tied neck', 0x454651, [.025, .85, 0], [.20, .24, .18], knot);
      part(root, 'Knot', 0x72727a, [.055, .938, .015], [.19, .075, .13], knot);
      part(root, 'Twisted plastic end', 0x54555f, [.002, 1.01, 0], [.20, .21, .135], knot).rotation.z = .38;
    });
  }
  item('broom', 'Broom', [-5.15, 1.04], [.33, .22], root => buildBroom(root, part, cylinder));
  item('bucket', 'Bucket', [-3.9, 1.05], [.32, .32], root => {
    const sides = 12;
    const bucketWall = new THREE.LatheGeometry([
      new THREE.Vector2(0, .012), new THREE.Vector2(.19, .012),
      new THREE.Vector2(.275, .43), new THREE.Vector2(.249, .43),
      new THREE.Vector2(.17, .046), new THREE.Vector2(0, .046),
    ], sides);
    part(root, 'Bucket shell', 0x8eb7b5, [0, 0, 0], [1, 1, 1], bucketWall);
    const rim = new THREE.TorusGeometry(.263, .018, 5, sides);
    rim.rotateX(-Math.PI / 2);
    part(root, 'Bucket rim', 0xbfdbd4, [0, .429, 0], [1, 1, 1], rim);
    const handle = new THREE.TorusGeometry(.265, .014, 5, sides, Math.PI);
    part(root, 'Bucket handle', 0x6d7774, [0, .35, 0], [1, .85, 1], handle);
    part(root, 'Bucket grip', 0xb79774, [0, .575, 0], [.115, .042, .047]);
  });
  return { ...complete(), smallChests };
}

export function addStorageRackPlacement(THREE, scene, floor, furniture, result) {
  const racks = furniture.stations.filter(station => station.id.startsWith('storage-rack')).map(station => station.object);
  const cartons = result.dragTargets.filter(target => target.id.startsWith('cardboard-box'));
  const links = new Map();
  const dragging = new Set();
  const floorZone = result.dropZones.find(zone => zone.id === 'storage-floor');
  const surface = new THREE.Group();
  surface.name = 'Cardboard box placement surfaces';
  const material = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide });
  for (const roomFloor of floor.children) {
    const ground = roomFloor.clone(false);
    ground.material = material;
    surface.add(ground);
  }
  const topShape = new THREE.PlaneGeometry(rackWidth, rackDepth);
  const wideFace = new THREE.PlaneGeometry(rackWidth, .50);
  const sideFace = new THREE.PlaneGeometry(rackDepth, .50);
  const guides = racks.map(rack => {
    const guide = new THREE.Group();
    surface.add(guide);
    for (const height of shelfLevels) {
      function addFace(geometry, x, y, z, pitch, yaw) {
        const face = new THREE.Mesh(geometry, material);
        face.position.set(x, y, z);
        face.rotation.set(pitch, yaw, 0);
        const raycast = face.raycast.bind(face);
        face.raycast = (ray, hits) => {
          if (!rack.visible) return;
          const start = hits.length;
          raycast(ray, hits);
          // Keep the hit distance for picking but convert the hit point to the shelf anchor.
          for (let i = start; i < hits.length; i++) hits[i].point.set(rack.position.x, height, rack.position.z);
        };
        guide.add(face);
      }
      addFace(topShape, 0, height, 0, -Math.PI / 2, 0);
      for (const sign of [-1, 1]) {
        addFace(wideFace, 0, height + .25, sign * rackDepth / 2, 0, 0);
        addFace(sideFace, sign * rackWidth / 2, height + .25, 0, 0, Math.PI / 2);
      }
    }
    return { rack, guide };
  });
  scene.add(surface);

  function slotAt(point) {
    const height = shelfLevels.find(level => Math.abs(point.y - level) < .02);
    if (height === undefined) return null;
    const rack = racks.find(candidate => candidate.visible &&
      Math.hypot(point.x - candidate.position.x, point.z - candidate.position.z) < .025);
    return rack ? { rack, height } : null;
  }
  function available(target, slot) {
    for (const [other, link] of links) {
      if (other !== target && other.object.visible && link.rack === slot.rack && link.height === slot.height) return false;
    }
    return true;
  }
  function snap(point, { rack, height }) {
    return point.set(rack.position.x, height, rack.position.z);
  }
  function sync() {
    for (const { rack, guide } of guides) {
      if (!guide.position.equals(rack.position) || !guide.quaternion.equals(rack.quaternion)) {
        guide.position.copy(rack.position);
        guide.quaternion.copy(rack.quaternion);
        guide.updateMatrixWorld(true);
      }
    }
    for (const [target, link] of links) {
      if (!target.object.visible || dragging.has(target)) continue;
      snap(target.object.position, link);
    }
  }
  function restore() {
    links.clear();
    for (const target of cartons) {
      const slot = target.object.visible && slotAt(target.object.position);
      if (slot) links.set(target, slot);
    }
    sync();
  }
  function place(target, point) {
    const slot = slotAt(point);
    if (slot) {
      if (!available(target, slot)) return false;
      links.set(target, slot);
      snap(target.object.position, slot);
      target.object.updateMatrixWorld(true);
      return true;
    }
    if (point.y > .1 || !floorZone.onDrop(target, { point })) return false;
    links.delete(target);
    return true;
  }
  for (const target of cartons) {
    const tap = result.tapTargets.find(candidate => candidate.id === target.id);
    const queueItem = result.objectQueue.find(candidate => candidate.id === target.id);
    const floorConstraint = target.constrainPosition;
    const dragState = target.onDragState;
    target.dragSurface = surface;
    target.constrainPosition = point => {
      const slot = slotAt(point);
      return slot ? available(target, slot) ? snap(point, slot) : null : floorConstraint(point);
    };
    target.floorDragSurface = floor;
    target.onDragState = active => {
      if (active) dragging.add(target);
      else dragging.delete(target);
      dragState(active);
    };
    const rotate = tap.onRotate;
    tap.onRotate = () => !links.has(target) && rotate();
    Object.assign(queueItem, {
      surface, constrainPreview: target.constrainPosition, place: point => place(target, point),
    });
  }
  const acceptsFloor = floorZone.accepts;
  floorZone.accepts = target => !cartons.includes(target) && acceptsFloor(target);
  result.dropZones.push({
    id: 'storage-rack-surfaces', sceneId: cartons[0].sceneId, object: surface,
    accepts: target => cartons.includes(target) && target.enabled(),
    onDrop: (target, { point }) => place(target, point),
  });
  sync();
  return { sync, restore };
}
