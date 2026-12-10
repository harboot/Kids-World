// Slow, smooth relocation of a prop (an item carried to a table, trash into the bin, a mirror to a patient):
// the prop flies along an arc with an eased in-out and never jumps. Shared by the Little Town shops.
//   const carry = createCarry(THREE, scene, { reducedMotion, seconds: config.carrySeconds });
//   carry.fly(model, fromPoint, out => out.copy(target), onArrive, { arc, seconds, quaternion, scale, onProgress, keep });
// `to(out)` is read every frame, so the flight follows a target that moves. `quaternion(out)` and `scale()` are
// optional end pose and size (the start is the model's own). The model is added to the scene for the flight and
// removed at the end unless `keep` is set. An optional `audio` (core/shop/shop-audio.js) plays the 'carry' whoosh at the start. `onProgress(e)` gets the eased progress 0..1.
export function createCarry(THREE, scene, { reducedMotion = () => false, seconds = 1.1, audio = null } = {}) {
  const flights = [];
  const end = new THREE.Vector3(), endQuat = new THREE.Quaternion();
  const api = {
    flights,
    get busy() { return flights.length > 0; },
    fly(model, from, to, onArrive = () => {}, { arc = .55, seconds: duration = seconds, quaternion = null, scale = null, onProgress = null, keep = false } = {}) {
      scene.add(model);
      model.position.copy(from);
      audio?.play('carry', from);
      const flight = {
        model, from: from.clone(), to, onArrive, arc, keep, quaternion, scale, onProgress, t: 0, progress: 0,
        seconds: reducedMotion() ? .0001 : duration,
        startQuat: model.quaternion.clone(), startScale: model.scale.x,
      };
      flights.push(flight);
      return flight;
    },
    update(dt) {
      for (let i = flights.length - 1; i >= 0; i--) {
        const flight = flights[i];
        flight.t = Math.min(1, flight.t + dt / flight.seconds);
        const e = flight.t * flight.t * (3 - 2 * flight.t);
        flight.to(end);
        flight.model.position.lerpVectors(flight.from, end, e);
        flight.model.position.y += flight.arc * Math.sin(Math.PI * e);
        if (flight.quaternion) { flight.quaternion(endQuat); flight.model.quaternion.slerpQuaternions(flight.startQuat, endQuat, e); }
        if (flight.scale) flight.model.scale.setScalar(flight.startScale + (flight.scale() - flight.startScale) * e);
        flight.progress = e;
        flight.onProgress?.(e);
        if (flight.t >= 1) {
          flights.splice(i, 1);
          if (!flight.keep) scene.remove(flight.model);
          flight.onArrive();
        }
      }
    },
    // Stops the flights of one model (it is taken over by something else).
    cancel(model) { for (let i = flights.length - 1; i >= 0; i--) if (flights[i].model === model) flights.splice(i, 1); },
    // Drops every flight in the air (the scene was reset).
    clear() { for (const flight of flights.splice(0)) scene.remove(flight.model); },
  };
  return api;
}
