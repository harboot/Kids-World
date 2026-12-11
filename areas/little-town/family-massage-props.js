import { massage } from './family-massage-layout.js';

const { black, red, redLight, cream, white, gold, stoneDark, pink, green } = massage;

// Small movable props of the Family Massage visit (built big on purpose, geometry and materials shared by the kit):
// the towel that flies onto a back, a hot stone, the tea cup, the shoe pair that flies to the shelf and back, and the
// floating steam puff and heart. Every model is a Group with its origin at its middle.
export function createMassageProps(THREE, kit) {
  const cylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 16);
  const named = (name, build) => { const group = new THREE.Group(); group.name = name; build(group); return group; };
  const box = (group, color, size, position) => kit.mesh(kit.box, kit.matte(color), ...position, ...size, group);
  const disc = (group, color, size, position) => kit.mesh(cylinder, kit.matte(color), ...position, ...size, group);
  const ball = (group, color, size, position) => kit.mesh(kit.round, kit.matte(color), ...position, ...size, group);
  return {
    // A flat folded towel with a red band, lying in the xz plane.
    towel: () => named('Massage towel', group => {
      box(group, white, [0.5, 0.04, 0.62], [0, 0, 0]);
      box(group, red, [0.5, 0.045, 0.07], [0, 0, 0.18]);
      box(group, cream, [0.46, 0.03, 0.58], [0, 0.03, 0]);
    }),
    stone: () => named('Hot stone', group => {
      ball(group, stoneDark, [0.2, 0.12, 0.17], [0, 0, 0]);
      ball(group, 0x6a4a40, [0.12, 0.05, 0.1], [0, 0.04, 0]);
    }),
    // A round cup (cylinder) with a handle on a red saucer; `userData.tea` is the green tea on top.
    cup: () => named('Tea cup', group => {
      disc(group, white, [0.17, 0.13, 0.17], [0, 0, 0]);
      group.userData.tea = disc(group, green, [0.14, 0.02, 0.14], [0, 0.06, 0]);
      disc(group, red, [0.24, 0.025, 0.24], [0, -0.07, 0]);
      box(group, white, [0.05, 0.07, 0.03], [0.105, 0.0, 0]);
    }),
    // A pair of street shoes, toes toward +z.
    shoes: color => named('Shoe pair', group => {
      for (const x of [-0.1, 0.1]) {
        box(group, color, [0.14, 0.08, 0.3], [x, 0, 0]);
        box(group, black, [0.15, 0.025, 0.31], [x, -0.04, 0]);
      }
    }),
    puff: () => named('Steam puff', group => { ball(group, white, [0.2, 0.2, 0.2], [0, 0, 0]); }),
    heart: () => named('Heart', group => {
      ball(group, redLight, [0.11, 0.11, 0.05], [-0.05, 0.03, 0]);
      ball(group, redLight, [0.11, 0.11, 0.05], [0.05, 0.03, 0]);
      const tip = box(group, redLight, [0.1, 0.1, 0.05], [0, -0.03, 0]);
      tip.rotation.z = Math.PI / 4;
    }),
    gold, pink,
  };
}

// Steam puffs and hearts that rise from a point, grow, then fade away by shrinking. One pool per scene.
export function createFloaters(THREE, scene, props, { reducedMotion = () => false, size = 24 } = {}) {
  const pool = Array.from({ length: size }, () => ({ model: null, life: 0, span: 1, speed: .4, sway: 0, base: 1 }));
  const kinds = { steam: props.puff, heart: props.heart };
  return {
    emit(kind, point, { scale = 1, span = 1.4, speed = .35 } = {}) {
      if (reducedMotion()) return;
      const slot = pool.find(entry => entry.life <= 0);
      if (!slot) return;
      slot.model ??= {};
      slot.model[kind] ??= (() => { const model = kinds[kind](); model.visible = false; scene.add(model); return model; })();
      for (const model of Object.values(slot.model)) model.visible = false;
      Object.assign(slot, { life: span, span, speed, base: scale, kind, sway: Math.random() * 6 });
      const model = slot.model[kind];
      model.position.copy(point);
      model.visible = true;
    },
    update(dt) {
      for (const slot of pool) {
        if (slot.life <= 0) continue;
        slot.life -= dt;
        const model = slot.model[slot.kind];
        if (slot.life <= 0) { model.visible = false; continue; }
        const t = 1 - slot.life / slot.span;
        model.position.y += slot.speed * dt;
        model.position.x += Math.sin(slot.sway + t * 5) * .02 * dt * 8;
        model.scale.setScalar(slot.base * (slot.kind === 'steam' ? .5 + t : 1) * Math.min(1, slot.life * 2.5));
      }
    },
    clear() { for (const slot of pool) { slot.life = 0; if (slot.model) for (const model of Object.values(slot.model)) model.visible = false; } },
  };
}
