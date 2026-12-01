import * as THREE from '../../vendor/three.module.min.js';
import { validateGeometry } from './asset-validation.js';

const builders = {
  box: d => new THREE.BoxGeometry(d.width, d.height, d.depth),
  sphere: d => new THREE.SphereGeometry(d.radius, 16, 8),
  cylinder: d => new THREE.CylinderGeometry(d.radiusTop, d.radiusBottom, d.height, 16),
  cone: d => new THREE.ConeGeometry(d.radius, d.height, 16),
  capsule: d => new THREE.CapsuleGeometry(d.radius, d.length, 4, 12),
  torus: d => new THREE.TorusGeometry(d.radius, d.tube, 8, 16),
  lathe: d => new THREE.LatheGeometry(d.profile.map(point => new THREE.Vector2(...point)), 16),
  extrude: d => new THREE.ExtrudeGeometry(new THREE.Shape(d.outline.map(point => new THREE.Vector2(...point))),
    { depth: d.depth, bevelEnabled: false }),
  custom(d) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(d.vertices.flat(), 3));
    geometry.setIndex(d.faces.flat());
    geometry.computeVertexNormals();
    return geometry;
  },
};

export function createAccessory(asset, rig, { attach = true, onWarning } = {}) {
  validateGeometry(asset, rig.spec);
  if (asset.garment || asset.headwear) throw new Error('Fitted assets require the shared createEquipment API (equipment.js).');
  const socket = rig.sockets.get(asset.socket);
  if (!socket) throw new Error('Attachment socket is unavailable.');
  const root = new THREE.Group();
  root.name = asset.id;
  const objects = new Map();
  const geometries = new Map();
  const materials = new Map();
  const handle = {
    root,
    attach() {
      socket.add(root);
    },
    dispose() {
      root.removeFromParent();
      for (const geometry of geometries.values()) geometry.dispose();
      for (const material of materials.values()) material.dispose();
      geometries.clear();
      materials.clear();
    },
  };
  try {
    for (const node of asset.nodes) {
      let object;
      if (node.type === 'group') {
        object = new THREE.Group();
      } else {
        const shapeKey = JSON.stringify([node.type, node.dimensions]);
        if (!geometries.has(shapeKey)) geometries.set(shapeKey, builders[node.type](node.dimensions));
        const paint = node.color ?? '#aea49a';
        const { roughness = .77, metalness = 0 } = node.material ?? {};
        const materialKey = JSON.stringify([paint.toLowerCase(), roughness, metalness]);
        if (!materials.has(materialKey)) {
          materials.set(materialKey, new THREE.MeshStandardMaterial({ color: paint, roughness, metalness, flatShading: true }));
        }
        object = new THREE.Mesh(geometries.get(shapeKey), materials.get(materialKey));
        object.castShadow = true;
      }
      object.name = node.id;
      if (node.position) object.position.fromArray(node.position);
      if (node.rotation) object.rotation.set(...node.rotation);
      if (node.scale) object.scale.fromArray(node.scale);
      objects.set(node.id, object);
    }
    for (const { id, parent } of asset.nodes) {
      (objects.get(parent) ?? root).add(objects.get(id));
    }
    if (asset.gripAnchor) {
      // The anchor is expressed in the complete asset's original local coordinates.
      const anchor = new THREE.Vector3(...asset.gripAnchor);
      const bounds = new THREE.Box3().setFromObject(root);
      if (!bounds.clone().expandByScalar(.015).containsPoint(anchor)) {
        if (!onWarning) throw new Error('Grip anchor must touch the handheld geometry.');
        onWarning('Grip anchor is outside the object; using the original socket alignment.');
      }
      else {
        const group = new THREE.Group();
        const children = [...root.children];
        for (const child of children) group.add(child);
        group.position.copy(anchor).negate();
        root.add(group);
      }
    }
    if (attach) handle.attach();
    return handle;
  } catch (error) {
    handle.dispose();
    throw error;
  }
}
