// Cute tap reactions of the six decorations (no hand guide, no game effect): the soap machine wobbles and blinks, the
// detergent shelf bottles hop in a wave, the plant sways, the drying rack clothes swing, the laundry cart rolls and the
// basket stack bounces. Each animation runs about a second; a new tap restarts it. All motion is visual only (the
// pieces keep their footprints) and is skipped when reduced motion is on.
export const decorTapIds = ['soap-machine', 'detergent-shelf', 'plant', 'drying-rack', 'laundry-cart', 'basket-stack'];
const duration = 1.1;

export function createLaundryDecorTaps(THREE, { stations, audio = null, reducedMotion = () => false }) {
  const byId = new Map(stations.map(station => [station.id, station]));
  const active = new Map();
  const bases = new Map();
  const sin = Math.sin, abs = Math.abs;
  const base = mesh => { if (!bases.has(mesh)) bases.set(mesh, { y: mesh.position.y, sx: mesh.scale.x, sy: mesh.scale.y, sz: mesh.scale.z }); return bases.get(mesh); };
  const poses = {
    'soap-machine'(model, parts, t, fade) {
      model.rotation.z = sin(t * 26) * 0.07 * fade;
      model.position.y = abs(sin(t * 13)) * 0.06 * fade;
      parts.window.material.color.setHSL(.54 - .37 * Math.sin(Math.PI * t / duration), .7, .82);
    },
    'detergent-shelf'(model, parts, t) {
      parts.bottles.forEach((mesh, i) => {
        const b = base(mesh), phase = t * 12 - (i >> 2) * 0.9;
        mesh.position.y = b.y + (phase > 0 && phase < Math.PI ? sin(phase) * 0.1 : 0);
      });
    },
    plant(model, parts, t, fade) {
      model.rotation.z = sin(t * 14) * 0.14 * fade;
      parts.leaves.forEach((mesh, i) => {
        const b = base(mesh), pulse = 1 + sin(t * 16 + i) * 0.1 * fade;
        mesh.scale.set(b.sx * pulse, b.sy / pulse, b.sz * pulse);
      });
    },
    'drying-rack'(model, parts, t, fade) {
      parts.hung.forEach((g, i) => { g.rotation.z = sin(t * 11 + i * 1.4) * 0.38 * fade; });
    },
    'laundry-cart'(model, parts, t, fade) {
      model.position.z = sin(t * 8) * 0.2 * fade;
      model.rotation.y = sin(t * 8) * 0.06 * fade;
      parts.pile.forEach((mesh, i) => { const b = base(mesh); mesh.position.y = b.y + abs(sin(t * 12 + i * 0.7)) * 0.08 * fade; });
    },
    'basket-stack'(model, parts, t, fade) {
      model.position.y = abs(sin(t * 10)) * 0.16 * fade;
      model.rotation.y = sin(t * 10) * 0.25 * fade;
      const squash = 1 + sin(t * 20) * 0.05 * fade;
      model.scale.x = model.scale.z = squash;
    },
  };
  // The parts of a model live on the group that builds it (`userData`), which is the station model.
  function finish(id) {
    const station = byId.get(id), model = station.model, parts = model.userData;
    model.position.y = 0; model.position.z = 0; model.rotation.z = 0;
    if (id === 'laundry-cart' || id === 'basket-stack') model.rotation.y = 0;
    model.scale.x = model.scale.z = 1;
    parts.bottles?.forEach(mesh => { mesh.position.y = base(mesh).y; });
    parts.leaves?.forEach(mesh => { const b = base(mesh); mesh.scale.set(b.sx, b.sy, b.sz); });
    parts.pile?.forEach(mesh => { mesh.position.y = base(mesh).y; });
    parts.hung?.forEach(g => { g.rotation.z = 0; });
    parts.window?.material.color.setHex(0xbfe0f2);
  }
  return {
    // A tap on a decoration. Returns true when the piece is one of the six.
    tap(station) {
      if (!poses[station.id]) return false;
      audio?.play(`decor-${station.id}`, station.object);
      if (!reducedMotion()) active.set(station.id, 0);
      return true;
    },
    reset() { for (const id of active.keys()) finish(id); active.clear(); },
    update(dt) {
      for (const [id, elapsed] of active) {
        const t = elapsed + dt, station = byId.get(id);
        if (t >= duration) { active.delete(id); finish(id); continue; }
        active.set(id, t);
        const fade = (1 - t / duration) ** 1.5;
        poses[id](station.model, station.model.userData, t, fade);
      }
    },
  };
}
