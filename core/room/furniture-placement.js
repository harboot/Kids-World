import { createSoftShadows } from '../soft-shadows.js';

const quarterTurn = Math.PI / 2;
const turnDuration = 0.25;

export function createFurniturePlacement(THREE, { scene, floor, template, placement, reducedMotion = () => false, onUse = () => {}, onChange = () => {}, dropSnaps, floorId = 'room-floor' }) {
  const entries = [];
  let rotating = false;
  // `shapes` ({corner: [halfX, halfZ]}) lets a piece change form: a drop candidate from `dropSnaps` may
  // name a `shape`, and the piece then adopts that footprint and calls `onShape(name)` so its model
  // can switch (the base footprint is the default `straight` shape). `shape` sets the starting one.
  function item(id, name, home, footprint, build, { solid = true, shadow = true, turn: initialTurn = 0, shapes = null, shape: initialShape = 'straight', onShape = () => {} } = {}) {
    const object = new THREE.Group();
    object.name = name;
    object.position.set(home[0], 0, home[1]);
    const model = new THREE.Group();
    object.add(model);
    const effect = build(model);
    scene.add(object);
    const footprints = { straight: footprint, ...shapes };
    let shape = footprints[initialShape] ? initialShape : 'straight';
    let [halfX, halfZ] = footprints[shape];
    // `footprint` describes the unrotated model; `turn` starts it at that many quarter turns.
    const startTurn = THREE.MathUtils.euclideanModulo(Math.round(initialTurn), 4);
    const currentFootprint = startTurn % 2 ? { halfX: halfZ, halfZ: halfX } : { halfX, halfZ };
    object.rotation.y = startTurn * quarterTurn;
    let elapsed = turnDuration;
    let moving = false, response = 0;
    const station = { id, object, model, get shape() { return shape; }, footprint: { halfX, halfZ }, available: () => object.visible && !moving && elapsed >= turnDuration };
    const settled = object.position.clone();
    const collisionPositions = [object.position];
    if (solid) placement.register(object, currentFootprint, () => collisionPositions[0].y > 0 ? [] : collisionPositions);

    function dimensions(turn, name = shape) {
      const [hx, hz] = footprints[name] ?? footprints.straight;
      return turn % 2 ? { halfX: hz, halfZ: hx } : { halfX: hx, halfZ: hz };
    }
    function setShape(name) {
      const next = footprints[name] ? name : 'straight';
      if (next === shape) return;
      shape = next;
      [halfX, halfZ] = footprints[shape];
      onShape(shape);
    }
    if (shape !== 'straight') onShape(shape);
    function constrain(point, size) {
      template.constrainPosition(point);
      const { minZ, maxZ, maxHalfWidth } = template.arena;
      point.x = THREE.MathUtils.clamp(point.x, size.halfX - maxHalfWidth, maxHalfWidth - size.halfX);
      point.z = THREE.MathUtils.clamp(point.z, minZ + size.halfZ, maxZ - size.halfZ);
      return point;
    }
    const facing = new THREE.Vector3();
    function turnIndex() {
      facing.set(0, 0, 1).applyQuaternion(object.quaternion);
      return THREE.MathUtils.euclideanModulo(Math.round(Math.atan2(facing.x, facing.z) / quarterTurn), 4);
    }
    const constrainPosition = point => constrain(point, currentFootprint);
    function resolve(point, size = currentFootprint, maxSearch = 1.5) {
      const constrainPosition = candidate => constrain(candidate, size);
      return solid
        ? placement.resolve(object, point, { radius: size, margin: 0, maxSearch, constrainPosition, ignore: placement.residents ?? [] })
        : constrainPosition(point.clone());
    }
    function settle(point) {
      for (const { position, turn, shape: candidateShape = 'straight' } of dropSnaps?.(object, point, turnIndex(), footprints) ?? []) {
        const size = dimensions(turn, candidateShape);
        const bounded = constrain(position.clone(), size);
        if (bounded.distanceToSquared(position) > 1e-10 ||
            !placement.free(object, bounded, size, placement.residents ?? [])) continue;
        return { position: bounded, turn, size, shape: candidateShape };
      }
      // Without a snap a morphing piece returns to its plain shape before the free-spot search.
      const plain = shapes && shape !== 'straight' ? 'straight' : shape;
      const position = resolve(point, dimensions(turnIndex(), plain));
      return position ? { position, shape: plain } : null;
    }
    function rotate() {
      if (!object.visible || rotating) return false;
      const next = (turnIndex() + 1) % 4;
      const size = dimensions(next);
      const position = resolve(object.position, size);
      if (!position) return false;

      // If the turn needs a snap or the swept corners lack room, commit instantly.
      // This keeps the animation from passing through neighboring props or walls.
      const sweep = Math.hypot(halfX, halfZ);
      const sweepSize = { halfX: sweep, halfZ: sweep };
      const animate = !reducedMotion() && position.equals(object.position) &&
        constrain(position.clone(), sweepSize).equals(position) &&
        (!solid || placement.free(object, position, sweepSize, placement.residents ?? []));
      onChange(station);
      object.position.copy(position);
      object.rotation.y = next * quarterTurn;
      Object.assign(currentFootprint, size);
      elapsed = animate ? 0 : turnDuration;
      rotating = animate;
      model.rotation.y = animate ? -quarterTurn : 0;
      object.updateMatrixWorld(true);
      return true;
    }
    if (effect) {
      station.on = false;
      station.toggle = () => {
        station.on = !station.on;
        effect(station.on);
        return station.on;
      };
    }
    const target = {
      id, sceneId: template.config.id, object, dragSurface: floor, constrainPosition,
      stableSurfaceDrag: 'floor',
      enabled: () => !rotating,
      onDragState(dragging) {
        moving = dragging;
        if (dragging) {
          settled.copy(object.position);
          onChange(station);
        }
        collisionPositions[0] = dragging ? settled : object.position;
      },
    };
    const tapTarget = {
      id, sceneId: template.config.id, object, silent: true, onRotate: rotate, enabled: target.enabled,
      onTap() {
        if (!station.available()) return;
        if (!reducedMotion()) {
          response = 0.25;
          model.scale.y = 0.955;
        }
        if (station.toggle?.() === false) onChange(station);
        else onUse(station);
      },
    };
    entries.push({
      target, tapTarget, station,
      settle, setShape,
      applyPlacement({ position, turn, size, shape: nextShape }) {
        if (nextShape) setShape(nextShape);
        if (turn === undefined && shapes) Object.assign(currentFootprint, dimensions(turnIndex()));
        object.position.copy(position);
        if (turn !== undefined) {
          object.rotation.y = turn * quarterTurn;
          Object.assign(currentFootprint, size);
        }
        object.updateMatrixWorld(true);
      },
      shadow: shadow ? { object, get rx() { return halfX; }, get rz() { return halfZ; }, getYaw: () => object.rotation.y + model.rotation.y } : null,
      syncRotation() {
        const turn = turnIndex();
        object.rotation.set(0, turn * quarterTurn, 0);
        Object.assign(currentFootprint, dimensions(turn));
      },
      update(dt) {
        if (response > 0) {
          response = Math.max(0, response - dt);
          model.scale.y = 1 - 0.045 * (response / 0.25) ** 2;
        }
        if (elapsed >= turnDuration) return;
        elapsed = reducedMotion() ? turnDuration : Math.min(turnDuration, elapsed + dt);
        if (elapsed >= turnDuration) rotating = false;
        const t = elapsed / turnDuration;
        model.rotation.y = t === 1 ? 0 : -quarterTurn * (1 - t) ** 3;
      },
    });
  }

  function complete() {
    const dragTargets = entries.map(({ target }) => target);
    const byTarget = new Map(entries.map(entry => [entry.target, entry]));
    const dropZones = [{
      id: floorId,
      sceneId: template.config.id,
      object: floor,
      accepts: target => !rotating && byTarget.has(target),
      onDrop(target, { point }) {
        const entry = byTarget.get(target);
        const result = entry?.settle(point);
        if (!result) return false;
        onChange(entry.station);
        entry.applyPlacement(result);
        return true;
      },
    }];
  
    const shadows = createSoftShadows(THREE, {
      scene,
      ground: () => 0,
      heightAt: () => 0.031,
      objects: entries.flatMap(entry => entry.shadow ? [entry.shadow] : []),
      color: 0x6d4835,
      opacity: 0.29,
      name: 'Furniture contact shadows',
    });
  
    return {
      dragTargets,
      tapTargets: entries.map(({ tapTarget }) => tapTarget),
      dropZones,
      inventory: { order: dragTargets.map(({ id }) => id), surface: floor },
      update(dt) {
        for (const entry of entries) entry.update(dt);
        shadows.update();
      },
      stations: entries.map(({ station }) => station),
      // Active toggles by id; a piece that changed form adds `id#shape`.
      captureState: () => [
        ...entries.filter(({ station }) => station.on).map(({ station }) => station.id),
        ...entries.filter(({ station }) => station.shape !== 'straight').map(({ station }) => `${station.id}#${station.shape}`),
      ],
      restoreState(active = []) {
        for (const { station, setShape } of entries) {
          const saved = active.find(token => token.startsWith(station.id + '#'));
          if (station.shape !== 'straight' || saved) setShape(saved ? saved.slice(station.id.length + 1) : 'straight');
          if (station.toggle && station.on !== active.includes(station.id)) station.toggle();
        }
        // CORE has already restored the queued roots' quaternions.
        for (const entry of entries) entry.syncRotation();
        shadows.update();
      },
    };
  }
  return { item, complete };
}
