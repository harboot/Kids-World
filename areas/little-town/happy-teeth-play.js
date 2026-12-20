// Optional, local surprises; no tap changes a patient's treatment or chair state.
import { createSceneKit } from '../../core/scene-kit.js';
import { createStickerModel } from './happy-teeth-items.js';

export function attachHappyTeethPlay(THREE, room, reducedMotion = () => false) {
  const kit = createSceneKit(THREE, room.scene, { flatShading: true });
  const effects = [];
  const target = id => room.tapTargets.find(t => t.id === id);
  const model = id => room.stations.find(s => s.id === id).model;
  const ease = x => x * x * (3 - 2 * x);
  function effect(tap, duration, apply, reset, sound = 'play') {
    let elapsed = duration;
    tap.silent = true;
    tap.onTap = () => {
      if (elapsed < duration || !tap.object.visible) return;
      elapsed = 0; apply(0, reducedMotion()); room.audio?.play(sound, tap.object);
    };
    effects.push({
      update(dt) {
        if (elapsed >= duration) return;
        elapsed = Math.min(duration, elapsed + dt);
        if (elapsed === duration || !tap.object.visible) { elapsed = duration; reset(); }
        else apply(elapsed / duration, reducedMotion());
      },
      reset() { elapsed = duration; reset(); },
    });
  }

  // A cluster of reusable particles per object, with a distinct colour and trajectory.
  const round = new THREE.SphereGeometry(.5, 8, 6);
  const disk = new THREE.CylinderGeometry(.5, .5, 1, 12);
  function particles(id, name, origin, colors, motion, { count = 8, geometry = round, size = [.12,.12,.12], sound = 'play' } = {}) {
    const root = model(id);
    const parts = Array.from({length: count}, (_, i) => {
      const mesh = kit.mesh(geometry, kit.matte(colors[i % colors.length]), ...origin, ...size, root);
      mesh.name = name + ' ' + i; mesh.visible = false; return mesh;
    });
    effect(target(id), 2.4, (t, still) => parts.forEach((part, i) => {
      const phase = (t - i * .035) / .72;
      part.visible = phase > 0 && phase < 1;
      if (!part.visible) return;
      motion(part, phase, i, still);
    }), () => parts.forEach(part => { part.visible = false; }), sound);
  }
  const orbit = (origin, radius, height) => (part, t, i, still) => {
    const angle = i * 2.4 + (still ? 0 : t * Math.PI * 2);
    const arc = Math.sin(Math.PI * t);
    part.position.set(origin[0] + Math.cos(angle) * radius * arc, origin[1] + height * arc, origin[2] + Math.sin(angle) * radius * arc);
    part.rotation.y = still ? 0 : t * Math.PI * 2;
  };
  particles('tooth-model', 'Tooth magic sparkle', [0,1.2,0], [0xffe087,0xffffff,0xa6f5ee], orbit([0,1.2,0], .65, .8), {sound:'sparkle'});
  for (const id of ['exam-chair-a','exam-chair-b']) {
    particles(id, id + ' magic star', [0,1.3,0], [0xffdd78,0xc7f8fa], orbit([0,1.3,0], .65, .65), {count:6});
  }
  particles('reception-desk', 'Reception coin', [-.95,1.2,0], [0xffce50], (part,t,i,still) => {
    orbit([-.95,1.2,0], .38,.8)(part,t,i,still); part.rotation.x = still ? 0 : t * Math.PI * 4;
  }, {geometry:disk, size:[.15,.035,.15], sound:'play'});
  particles('sink-mirror', 'Sink bubble', [-.1,1.25,-.1], [0xa5eaff,0xd9f7ff,0xffffff], (part,t,i,still) => {
    part.position.set(-.1 + Math.cos(i*2.4)*.18*t, 1.25 + (still ? .2 : .85*t), -.1 + Math.sin(i*2.4)*.2*t);
  });
  particles('towel-shelf', 'Towel rainbow puff', [0,1.3,.25], [0xf7a6c3,0x94dfd0,0xfedc83], orbit([0,1.3,.25], .48,.65));
  particles('sticker-dispenser', 'Sticker confetti', [0,1.5,.1], [0xffd461,0xf8a5c5,0x89e2d7], orbit([0,1.5,.1], .65,.5), {count:10});
  const lid = model('trash-bin').getObjectByName('Trash lid');
  effect(target('trash-bin'), 1.8, (t, still) => {
    lid.rotation.x = still ? -.7 : -1.1 * Math.abs(Math.sin(t * Math.PI * 3)) * Math.sin(Math.PI*t);
  }, () => { lid.rotation.x = 0; });

  // Tools and stickers dance in place independently of the actual service props, which
  // use their parent group as the takeoff/return anchor. Hidden tools cannot be tapped.
  for (const tap of room.tapTargets.filter(t => t.kind)) {
    const part = tap.object.children[0], pos = part.position.clone(), rot = part.rotation.clone();
    tap.enabled = () => tap.object.visible;
    tap.pickObject.visible = true;
    effect(tap, 1.8, (t, still) => {
      part.position.y = pos.y + (still ? .22 : .52 * Math.sin(Math.PI*t));
      part.rotation.y = rot.y + (still ? 0 : 2*Math.PI*ease(t));
      part.rotation.z = rot.z + (still ? 0 : .3*Math.sin(Math.PI*4*t));
    }, () => { part.position.copy(pos); part.rotation.copy(rot); });
  }
  // Three colourful picture tokens float out of the magazine rack, then disappear.
  const books = ['star','heart','tooth'].map((picture, i) => {
    const book = createStickerModel(THREE, kit, picture);
    book.name = 'Magazine picture ' + i;
    book.position.set((i-1)*.24,.65,0);
    book.rotation.x = Math.PI/2; book.visible = false;
    model('magazine-rack').add(book);
    return book;
  });
  effect(target('magazine-rack'), 2.3, (t, still) => books.forEach((book,i) => {
    const arc = Math.sin(Math.PI*t);
    book.visible = true; book.position.y = .65 + (still ? .45 : .8*arc);
    book.position.x = (i-1)*(.24+.3*arc);
    book.rotation.y = still ? 0 : .45*Math.sin(Math.PI*2*t+i);
  }), () => books.forEach(book => { book.visible = false; }));
  // The plant's original fun growth interaction is preserved; other décor taps still work.
  const update = room.update, restore = room.restoreState;
  room.update = (dt, viewer) => { update(dt, viewer); effects.forEach(e => e.update(dt)); };
  room.restoreState = state => { effects.forEach(e => e.reset()); restore(state); };
  return room;
}
