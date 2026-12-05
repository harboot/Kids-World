import { addGroup } from '../../core/geometry.js';

// Local produce model: geometry and materials are shared by this scene's carrots.
export function createCarrotBuilder(THREE, { mesh, facet, matte, batchParts }) {
  const stalk = matte(0x619b42);
  const jade = matte(0x507839);
  const carrotOrange = matte(0xe78331);
  const rootShape = new THREE.ConeGeometry(1, 1, 7);
  const part = (parent, shape, color, x, y, z, w, h, d) => mesh(shape, color, x, y, z, w, h, d, parent);
  function carrot(parent, x, y, z, lying = false) {
    const bunch = addGroup(THREE, parent, 'Carrot', x, y, z);
    part(bunch, rootShape, carrotOrange, 0, 0, 0, .092, .34, .092).rotation.z = Math.PI;
    for (const side of [-1, 0, 1]) {
      const leaf = part(bunch, facet, side === 0 ? jade : stalk, side * .067, .232, 0, .045, .15, .044);
      leaf.rotation.z = -side * .49;
    }
    if (lying) bunch.rotation.set(Math.PI / 2, 0, x * 1.3);
    batchParts(bunch);
    return bunch;
  }

  return carrot;
}
