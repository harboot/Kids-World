// Tap surprises are independent of the customer flow and use scene-local reusable meshes.
import { createSceneKit } from '../../core/scene-kit.js';

export function attachLaundryPlay(THREE, room, reducedMotion = () => false) {
  const kit = createSceneKit(THREE, room.scene, { flatShading: true });
  const model = id => room.stations.find(s => s.id === id).model;
  const effects = [];
  const smooth = t => t * t * (3 - 2 * t);
  const clamp = t => Math.max(0, Math.min(1, t));
  function effect(id, duration, apply, reset, sound = 'ding') {
    const target = room.tapTargets.find(t => t.id === id);
    let elapsed = duration;
    target.silent = true;
    target.onTap = () => {
      if (elapsed < duration || !target.object.visible) return;
      elapsed = 0;
      apply(0, reducedMotion());
      room.audio?.play(sound, target.object);
    };
    effects.push({
      update(dt) {
        if (elapsed >= duration) return;
        elapsed = Math.min(duration, elapsed + dt);
        if (elapsed === duration) reset();
        else apply(elapsed / duration, reducedMotion());
      },
      reset() { elapsed = duration; reset(); },
    });
  }
  const palette = [0xc8edff, 0xf6bde4, 0xffe3a1, 0xc9f4d5, 0xffffff];
  const sphere = new THREE.SphereGeometry(.5, 10, 8);
  for (const id of ['washer-a', 'washer-b']) {
    const bubbles = Array.from({ length: 10 }, (_, i) => {
      const bubble = kit.mesh(sphere, kit.matte(palette[i % palette.length]), 0, 1.2, .1, .14, .14, .14, model(id));
      bubble.name = 'Magic soap bubble ' + i;
      bubble.visible = false;
      return bubble;
    });
    effect(id, 2.8, (t, still) => bubbles.forEach((bubble, i) => {
      const q = (t - i * .032) / .69;
      bubble.visible = q > 0 && q < 1;
      if (!bubble.visible) return;
      const angle = i * 2.4 + (still ? 0 : q * 2);
      bubble.position.set(Math.cos(angle) * .45 * q, 1.24 + (still ? .3 : .85) * q, .12 + Math.sin(angle) * .34 * q);
      bubble.scale.setScalar(.08 + .2 * Math.sin(Math.PI * q));
    }), () => bubbles.forEach(b => { b.visible = false; }), 'wash');
  }
  for (const id of ['dryer-a', 'dryer-b']) {
    const socks = Array.from({ length: 3 }, (_, i) => {
      const sock = new THREE.Group();
      sock.name = 'Dancing sock ' + i;
      const mat = kit.matte([0xe999bd, 0x75bfe5, 0xe6bf5b][i]);
      kit.mesh(kit.box, mat, 0, .055, 0, .135, .23, .075, sock);
      kit.mesh(kit.box, mat, .045, -.065, 0, .225, .11, .075, sock);
      kit.mesh(kit.box, kit.matte(0xffffff), 0, .16, 0, .145, .045, .08, sock);
      model(id).add(sock); sock.visible = false;
      return sock;
    });
    effect(id, 2.8, (t, still) => socks.forEach((sock, i) => {
      const q = (t - i * .095) / .75;
      sock.visible = q > 0 && q < 1;
      if (!sock.visible) return;
      const arc = Math.sin(Math.PI * q);
      sock.position.set((i - 1) * .27, 1.24 + (still ? .3 : .8) * arc, .24);
      sock.rotation.set(0, still ? 0 : 2 * Math.PI * smooth(clamp(q)), still ? 0 : .3 * Math.sin(q * Math.PI * 4));
    }), () => socks.forEach(s => { s.visible = false; s.rotation.set(0, 0, 0); }), 'cheer');
  }
  const layers = model('iron-table').userData.stack.children.map(part => ({ part, y: part.position.y }));
  effect('iron-table', 3.8, (t, still) => {
    const lift = smooth(clamp(t / .27)) * smooth(clamp((1 - t) / .27));
    layers.forEach(({ part, y }, i) => {
      const level = i < 4 ? i : i - 4;
      part.position.y = y + (.1 + level * .23) * lift * (still ? .55 : 1);
    });
  }, () => layers.forEach(({ part, y }) => { part.position.y = y; }), 'cheer');
  const lid = model('trash-bin').userData.lid;
  effect('trash-bin', 1.6, (t, still) => {
    lid.rotation.x = -(still ? .35 : 1.1) * Math.sin(Math.PI * t) * (still ? 1 : .6 + .4 * Math.cos(t * Math.PI * 4));
  }, () => { lid.rotation.x = 0; });
  const update = room.update, restore = room.restoreState;
  room.update = (dt, viewer) => { update(dt, viewer); effects.forEach(e => e.update(dt)); };
  room.restoreState = state => { restore(state); effects.forEach(e => e.reset()); };
  return room;
}
