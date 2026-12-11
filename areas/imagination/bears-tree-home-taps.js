import { addGroup } from '../../core/geometry.js';

const sceneId = 'bears-tree-home';
const ease = t => t * t * (3 - 2 * t), pulse = t => Math.sin(Math.PI * Math.min(1, Math.max(0, t)));

// Tap play for the yard: every placed item and the house answers a tap with a short, repeatable
// animation (nothing is timed for the child). Each reaction ignores further taps while it runs.
export function createYardTaps(THREE, { scene, kit, ground, house, yard, actors, playCue, reducedMotion = () => false }) {
  const { roots } = yard, { mesh, matte, round } = kit;
  const calm = () => (reducedMotion() ? .4 : 1), running = new Map(), targets = [];
  const cue = (root, notes) => playCue?.(notes, { x: root.position.x, eyeY: root.position.y + .8, z: root.position.z, range: 24, floorTolerance: 8 });
  const pop = [[79, { wave: 'triangle', duration: .2, level: .05 }], [86, { duration: .18, level: .04 }, .12]];
  const chime = [[84, { wave: 'sine', duration: .5, level: .05 }], [91, { duration: .5, level: .04 }, .15], [96, { duration: .6, level: .03 }, .3]];
  const thud = [[55, { wave: 'triangle', duration: .22, level: .07 }]];

  // Timed effect keyed by name; `fn(p, t)` runs each frame with progress 0..1, `end()` once at the finish.
  function play(key, duration, fn, end) {
    if (running.has(key)) return false;
    running.set(key, { t: 0, duration, fn, end });
    fn(0, 0);
    return true;
  }
  function target(id, object, onTap, extra = {}) {
    const t = { id: 'tap-' + id, sceneId, object, silent: true, onTap: () => (object.visible ? onTap() : false), ...extra };
    targets.push(t);
    return t;
  }
  const item = (id, fn, extra) => { const root = roots.get(id); target(id, root, () => fn(root), extra); return root; };

  // House: door, mailbox and the big tree.
  const { door, flag, letter, canopy } = house.userData;
  let doorHold = 0, doorAngle = 0;
  target('door', door, () => {
    if (actors.brunoInside) { actors.leaveHouse(); return true; }
    if (actors.enterHouse()) return true;
    doorHold = 2.4;
    return true;
  });
  target('mailbox', house.userData.mailbox, () => play('mailbox', 3.2, p => {
    const up = ease(Math.min(1, p / .15)) * (1 - ease(Math.max(0, (p - .8) / .2)));
    flag.rotation.z = -1.3 + 1.3 * up;
    letter.visible = p > .1 && p < .85;
    letter.position.y = .1 + Math.min(.32, (p - .1) * 1.2) * (letter.visible ? 1 : 0);
    letter.position.z = .1 + Math.min(.12, (p - .1) * .6);
    if (p === 0) cue(house, chime);
  }, () => { flag.rotation.z = -1.3; letter.visible = false; }));
  target('tree-canopy', canopy, () => play('canopy', 1.6, p => { canopy.rotation.z = Math.sin(p * Math.PI * 6) * .05 * (1 - p) * calm(); canopy.rotation.x = Math.sin(p * Math.PI * 5) * .03 * (1 - p) * calm(); if (p === 0) { cue(house, thud); drop(canopy.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, -1, 2.4)), 'leaf'); } }, () => { canopy.rotation.set(0, 0, 0); }));

  // Falling apples and leaves share a small pool.
  const bits = Array.from({ length: 7 }, (_, i) => {
    const m = mesh(round, matte(i < 3 ? 0xe84e45 : 0x62b056), 0, 0, 0, i < 3 ? .09 : .07, i < 3 ? .09 : .03, i < 3 ? .09 : .07, scene);
    m.visible = false; m.userData = { vy: 0, life: 0, bounced: false };
    return { m, apple: i < 3 };
  });
  function drop(from, kind, spread = .5) {
    const free = bits.filter(b => !b.m.visible && (kind === 'apple') === b.apple).slice(0, kind === 'apple' ? 3 : 4);
    free.forEach((b, i) => { b.m.visible = true; b.m.position.set(from.x + (i - 1.5) * spread * .6, from.y + i * .15, from.z + Math.sin(i * 2) * .3); Object.assign(b.m.userData, { vy: 0, life: 0, bounced: false }); });
  }
  function updateBits(dt) {
    for (const { m, apple } of bits) {
      if (!m.visible) continue;
      const d = m.userData, floor = ground(m.position.x, m.position.z) + (apple ? .09 : .03);
      d.life += dt; d.vy -= (apple ? 9 : 2.4) * dt; m.position.y += d.vy * dt;
      if (!apple) { m.position.x += Math.sin(d.life * 3 + m.id) * .25 * dt; m.rotation.z += dt * 3; }
      if (m.position.y <= floor) { m.position.y = floor; if (apple && !d.bounced) { d.vy = 2.2; d.bounced = true; } else d.vy = 0; }
      if (d.life > 2.6) m.visible = false;
    }
  }

  // Yard items.
  roots.get('daisy-bed') && item('daisy-bed', root => play('daisy', 2.2, (p, t) => {
    root.userData.daisies.forEach(({ bloom }, i) => { const k = pulse((p * 2.2 - i * .12) / .8); bloom.scale.setScalar(1 + .7 * k * calm()); bloom.rotation.y += k * .12; });
    if (p === 0) cue(root, chime);
  }, () => root.userData.daisies.forEach(({ bloom }) => bloom.scale.setScalar(1))));
  const honey = mesh(round, matte(0xe8a317), 0, 0, 0, .05, .08, .05, scene); honey.visible = false;
  for (const n of [1, 2, 3, 4]) item('beehive-' + n, root => play('hive' + n, 2.4, (p, t) => {
    const lid = root.userData.lid;
    lid.position.y = .84 + .12 * pulse(p * 4) * calm(); lid.rotation.z = Math.sin(p * 40) * .06 * (1 - p) * calm();
    root.rotation.z = Math.sin(p * 30) * .03 * (1 - p) * calm();
    if (p === 0) { actors.excite(3); cue(root, pop); }
    honey.visible = p > .2 && p < .9; honey.position.set(root.position.x, root.position.y + .18 - ((p - .2) % .35) * 1.2, root.position.z + .3);
  }, () => { roots.get('beehive-' + n).userData.lid.position.y = .84; roots.get('beehive-' + n).userData.lid.rotation.z = 0; roots.get('beehive-' + n).rotation.z = 0; honey.visible = false; }));
  for (const n of [1, 2]) item('pumpkin-' + n, root => play('pumpkin' + n, 1.6, p => {
    const k = pulse(p * 1.3), body = root.userData.body;
    body.scale.setScalar(1 + .65 * k * calm()); body.position.y = .2 * (1 + .65 * k * calm()); body.rotation.y = Math.sin(p * 14) * .25 * (1 - p) * calm();
    if (p === 0) cue(root, pop);
  }, () => { const b = roots.get('pumpkin-' + n).userData.body; b.scale.setScalar(1); b.position.y = .2; b.rotation.y = 0; }));
  item('apple-tree', root => play('apple-tree', 1.8, p => {
    root.userData.crown.rotation.z = Math.sin(p * Math.PI * 7) * .06 * (1 - p) * calm();
    if (p === 0) { cue(root, thud); drop(root.position.clone().add(new THREE.Vector3(0, 1.4, .3)), 'apple', .7); }
  }, () => { root.userData.crown.rotation.z = 0; }));
  item('berry-bush', root => play('bush', 1.2, p => { root.rotation.z = Math.sin(p * Math.PI * 8) * .08 * (1 - p) * calm(); root.rotation.x = Math.sin(p * Math.PI * 6) * .04 * (1 - p) * calm(); if (p === 0) cue(root, pop); }, () => root.rotation.set(0, root.rotation.y, 0)));
  const drops = Array.from({ length: 6 }, () => { const d = mesh(round, matte(0x79d4ee), 0, 0, 0, .04, .07, .04, scene); d.visible = false; return d; });
  item('bucket', root => play('bucket', 2.2, p => {
    const tip = ease(Math.min(1, p * 4)) * (1 - ease(Math.max(0, (p - .75) * 4)));
    root.userData.pail.rotation.z = -1.35 * tip * calm(); root.userData.pail.position.x = -.05 * tip;
    drops.forEach((d, i) => { const q = (p * 2.2 - i * .08); d.visible = q > .1 && q < .95 && tip > .5; d.position.set(root.position.x - .3 - q * .12, root.position.y + .3 - q * q * .3, root.position.z + (i % 3 - 1) * .05); });
    if (p === 0) cue(root, [[72, { wave: 'noise', filter: 'bandpass', duration: .9, level: .07 }]]);
  }, () => { root.userData.pail.rotation.z = 0; root.userData.pail.position.x = 0; drops.forEach(d => { d.visible = false; }); }));
  item('wooden-chair', root => play('chair', 1.3, p => { root.userData.seat.rotation.y = ease(p) * Math.PI * 2 * calm(); root.userData.seat.position.y = .08 * pulse(p); if (p === 0) cue(root, pop); }, () => { root.userData.seat.rotation.y = 0; root.userData.seat.position.y = 0; }));
  item('sundial', root => play('sundial', 2.4, p => { root.userData.dial.rotation.y = ease(p) * Math.PI * 4 * calm(); if (p === 0) cue(root, chime); }, () => { root.userData.dial.rotation.y = 0; }));
  let lit = false;
  const lantern = item('lantern', root => { lit = !lit; applyLantern(root); cue(root, lit ? chime : pop); return true; });
  function applyLantern(root) { root.userData.glass.emissive.setHex(lit ? 0xffc83d : 0x000000); root.userData.glass.color.setHex(lit ? 0xfff6c9 : 0xfff1b8); }
  item('gate', root => play('gate', 3.2, p => { root.userData.panel.rotation.y = -1.5 * ease(Math.min(1, p * 5)) * (1 - ease(Math.max(0, (p - .75) * 4))); if (p === 0) cue(root, pop); }, () => { root.userData.panel.rotation.y = 0; }));
  for (const n of [1, 2, 3, 4]) item('fence-' + n, root => play('fence' + n, 1.1, p => { root.rotation.z = Math.sin(p * Math.PI * 8) * .07 * (1 - p) * calm(); if (p === 0) cue(root, thud); }, () => { roots.get('fence-' + n).rotation.z = 0; }));
  item('path-stones', root => play('stones', 1.2, p => { root.children.forEach((s, i) => { s.position.y = .03 + .25 * pulse(p * 2 - i * .3) * calm(); }); if (p === 0) cue(root, pop); }, () => root.children.forEach(s => { s.position.y = .03; })));

  function update(dt) {
    doorHold = Math.max(0, doorHold - dt);
    const open = doorHold > 0 || actors.doorOpen();
    doorAngle += ((open ? 1 : 0) - doorAngle) * Math.min(1, dt * 5);
    door.rotation.y = -1.7 * doorAngle * (reducedMotion() ? 1 : 1);
    for (const [key, e] of running) {
      e.t += dt;
      const p = Math.min(1, e.t / e.duration);
      e.fn(p, e.t);
      if (p >= 1) { running.delete(key); e.end?.(); }
    }
    updateBits(dt);
  }
  function reset() {
    for (const [key, e] of running) { running.delete(key); e.end?.(); }
    for (const { m } of bits) m.visible = false;
    lit = false; if (lantern) applyLantern(lantern);
    doorHold = 0; doorAngle = 0; door.rotation.y = 0;
  }
  return { tapTargets: targets, update, reset, captureState: () => ({ lit }), restoreState: s => { lit = !!s?.lit; if (lantern) applyLantern(lantern); } };
}
