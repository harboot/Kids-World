import { createFurniturePlacement } from '../../core/room/furniture-placement.js';
import { buildBroom } from './broom.js';

const rackTop = 1.5;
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

  item('storage-rack', 'Storage Rack', [-4.55, -2.55], [.77, .39], root => {
    for (const x of [-.69, .69]) {
      for (const z of [-.31, .31]) {
        part(root, 'Rack upright', 0x809386, [x, .75, z], [.085, 1.5, .075]);
      }
    }
    for (const top of [.2, .85, rackTop]) {
      part(root, 'Oak shelf', 0xcda77b, [0, top - .045, 0], [rackWidth, .09, rackDepth]);
      part(root, 'Shelf front trim', 0xa8805f, [0, top - .057, .36], [rackWidth, .046, .023]);
    }
    part(root, 'Rack rear brace', 0x809386, [0, 1.13, -.31], [1.34, .085, .055]);
  });
  item('cardboard-box', 'Cardboard Box', [-2.8, -1.65], [.33, .27], root => {
    part(root, 'Cardboard body', 0xcd9c68, [0, .225, 0], [.62, .45, .49]);
    part(root, 'Packing tape', 0xe8c790, [0, .452, 0], [.108, .009, .49]);
    part(root, 'Paper label', 0xf4ead5, [.13, .24, .249], [.19, .12, .013]);
    part(root, 'Label stripe', 0x9a816a, [.13, .25, .257], [.12, .019, .006]);
  }, { shadow: false });
  item('storage-chest', 'Storage Chest', [-1.15, -1.95], [.56, .40], root => {
    part(root, 'Chest bottom', 0xb38360, [0, .08, 0], [1.06, .16, .76]);
    for (const x of [-.49, .49]) part(root, 'Chest end', 0xc7976e, [x, .3, 0], [.08, .44, .76]);
    for (const z of [-.34, .34]) part(root, 'Chest side', 0xc7976e, [0, .3, z], [.9, .44, .08]);
    const hinge = new THREE.Group();
    hinge.name = 'Storage chest lid hinge';
    hinge.position.set(0, .52, -.37);
    root.add(hinge);
    part(hinge, 'Chest lid', 0xd9ad82, [0, .048, .37], [1.1, .096, .79]);
    part(hinge, 'Lid pull', 0x78665a, [0, .039, .776], [.19, .057, .036]);
    return open => { hinge.rotation.x = open ? -Math.PI * .54 : 0; };
  });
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
  return complete();
}

export function addStorageRackPlacement(THREE, scene, floor, furniture, result) {
  const rack = furniture.stations.find(station => station.id === 'storage-rack').object;
  const carton = result.dragTargets.find(target => target.id === 'cardboard-box');
  const cartonTap = result.tapTargets.find(target => target.id === carton.id);
  const queueItem = result.objectQueue.find(item => item.id === carton.id);
  const floorZone = result.dropZones.find(zone => zone.object === floor);
  const surface = new THREE.Group();
  surface.name = 'Cardboard box placement surfaces';
  const material = new THREE.MeshBasicMaterial({ visible: false });
  const ground = floor.clone(false);
  ground.material = material;
  const shelf = new THREE.Mesh(new THREE.PlaneGeometry(rackWidth, rackDepth), material);
  shelf.rotation.x = -Math.PI / 2;
  const raycast = shelf.raycast.bind(shelf);
  shelf.raycast = (ray, hits) => {
    if (rack.visible) raycast(ray, hits);
  };
  surface.add(ground, shelf);
  scene.add(surface);

  const onRack = () => carton.object.position.y === rackTop;
  const snap = point => point.set(rack.position.x, rackTop, rack.position.z);
  function sync() {
    if (shelf.position.x !== rack.position.x || shelf.position.y !== rackTop ||
        shelf.position.z !== rack.position.z || shelf.rotation.z !== rack.rotation.y) {
      snap(shelf.position);
      shelf.rotation.z = rack.rotation.y;
      shelf.updateMatrixWorld(true);
    }
    if (!dragging && carton.object.visible && rack.visible && onRack() &&
        (carton.object.position.x !== rack.position.x || carton.object.position.z !== rack.position.z)) {
      snap(carton.object.position);
      carton.object.updateMatrixWorld(true);
    }
  }
  function place(point) {
    if (point.y < rackTop - .1) return floorZone.onDrop(carton, { point });
    if (!rack.visible) return false;
    snap(carton.object.position);
    carton.object.updateMatrixWorld(true);
    return true;
  }

  let dragging = false;
  const floorConstraint = carton.constrainPosition;
  const dragState = carton.onDragState;
  carton.dragSurface = surface;
  carton.constrainPosition = point => point.y >= rackTop - .1
    ? rack.visible ? snap(point) : null
    : floorConstraint(point);
  delete carton.stableSurfaceDrag;
  carton.onDragState = active => {
    dragging = active;
    dragState(active);
  };
  const rotate = cartonTap.onRotate;
  // The shared floor rotation resolves a ground position, so reserve it for floor placement.
  cartonTap.onRotate = () => !onRack() && rotate();
  const acceptsFloor = floorZone.accepts;
  floorZone.accepts = target => target !== carton && acceptsFloor(target);
  result.dropZones.push({
    id: 'storage-rack-surfaces', sceneId: carton.sceneId, object: surface,
    accepts: target => target === carton && carton.enabled(),
    onDrop: (target, { point }) => place(point),
  });
  Object.assign(queueItem, { surface, constrainPreview: carton.constrainPosition, place });
  sync();
  return sync;
}
