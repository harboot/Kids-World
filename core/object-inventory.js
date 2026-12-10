import { createObjectPlacement, createPlacedDragTarget } from './object-placement.js';

// Movable-prop inventory for an independent scene. It registers each prop's
// footprint, builds its drag target, and serves one ground drop zone that resolves
// collisions, so scenes only list props and their footprints.
//
// Options for add(id, object, options):
//   x, z       optional start position; constrained to the playable ground. Omit to
//              keep the position the object already has.
//   footprint  collision radius or {halfX, halfZ}; defaults to margin.
//   margin     distance kept from the arena edge; defaults to footprint (or .3).
//   dropMargin margin used when resolving a drop; defaults to margin, null uses the
//              placement default (65% of the footprint extent).
//   overlap    true for small decor that may overlap others: only constrained, never
//              pushed away and never a blocker.
//   snap       (point, record) => Vector3|null, tried before collision resolution
//              (for example snapping a fence to its neighbour).
//   shadow     soft-shadow entry merged with {object}.
//   target     extra fields for the drag target (guideGesture, enabled, ...).
export function createObjectInventory(THREE, { sceneId, surface, constrainPosition, placement = createObjectPlacement(THREE, constrainPosition), zoneId = sceneId + '-inventory-ground' }) {
  const records = [], byTarget = new Map(), shadows = [];

  function add(id, object, { x, z, footprint, margin = footprint ?? .3, dropMargin = margin, overlap = false, snap, shadow, target: extra } = {}) {
    const constrain = (p, m = margin) => constrainPosition(p, m);
    if (x !== undefined && z !== undefined) object.position.copy(constrain(new THREE.Vector3(x, 0, z)));
    const target = overlap
      ? { id, sceneId, object, dragSurface: surface, constrainPosition: p => constrain(p) }
      : createPlacedDragTarget({ id, sceneId, object, surface, placement, constrain: constrainPosition, footprint: footprint ?? margin, margin });
    Object.assign(target, extra);
    const record = { target, object, home: object.position.clone(), margin, dropMargin, overlap, snap, constrain };
    records.push(record);
    byTarget.set(target, record);
    if (shadow) shadows.push({ object, ...shadow });
    return record;
  }

  function resolve(record, point) {
    if (record.overlap) return record.constrain(point.clone());
    return record.snap?.(point, record)
      ?? placement.resolve(record.object, point, { margin: record.dropMargin ?? undefined, constrainPosition: record.constrain });
  }

  const dragTargets = [];
  const dropZone = {
    id: zoneId, sceneId, object: surface,
    accepts: target => byTarget.has(target),
    onDrop(target, hit) {
      const record = byTarget.get(target);
      if (!record || !hit?.point) return false;
      const p = resolve(record, hit.point);
      if (!p) return false;
      record.object.position.copy(p);
      record.object.updateMatrixWorld(true);
      return true;
    },
  };

  return {
    placement, records, shadows, dropZone,
    add,
    // Live views: targets added later still appear in the queue order.
    get dragTargets() { return records.map(r => r.target); },
    get dropZones() { return [dropZone]; },
    get order() { return records.map(r => r.target.id); },
    recordFor: target => byTarget.get(target),
    reset() { for (const r of records) r.object.position.copy(r.home); },
  };
}
