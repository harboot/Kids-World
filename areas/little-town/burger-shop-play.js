// Small, scene-local, repeatable surprises. They never reserve a table or alter
// the automatic restaurant loop. All props are created once and reused.
import { createSceneKit } from '../../core/scene-kit.js';

export function attachBurgerShopPlay(THREE, room, reducedMotion = () => false) {
  const kit = createSceneKit(THREE, room.scene, { flatShading: true });
  const effects = [];
  const tap = id => room.tapTargets.find(target => target.id === id);
  const root = id => tap(id)?.object.children[0];
  const group = (parent, name, pos) => {
    const g = new THREE.Group(); g.name = name; g.position.set(...pos); parent.add(g); return g;
  };
  const mesh = (parent, geometry, color, pos, scale) => kit.mesh(geometry, kit.matte(color), ...pos, ...scale, parent);
  const cylinder = new THREE.CylinderGeometry(.5, .5, 1, 16);
  const ease = x => x * x * (3 - 2 * x);
  function play(id, source, seconds, apply, reset, sound = 'food-play') {
    const effect = { time: seconds, update(dt) {
      if (this.time >= seconds) return;
      this.time = Math.min(seconds, this.time + dt);
      if (this.time >= seconds) reset(); else apply(this.time / seconds, reducedMotion());
    }, reset() { this.time = seconds; reset(); } };
    effects.push(effect);
    const start = () => { if (effect.time >= seconds) { effect.time = 0; apply(0, reducedMotion()); room.audio?.play(sound, source); } };
    const existing = tap(id);
    if (existing) { const before = existing.onTap; existing.onTap = (...args) => { if (effect.time >= seconds) { before?.(...args); start(); } }; }
    else room.tapTargets.push({ id, sceneId: room.config.id, object: source, silent: true, onTap: start });
    return effect;
  }
  // Register: coins arc out and return to the drawer; no currency/score changes.
  const cashier = root('cashier');
  const coins = Array.from({ length: 7 }, (_, i) => {
    const coin = mesh(cashier, cylinder, 0xf5c94c, [.28, 1.04, .05], [.12, .035, .12]);
    coin.name = 'Play coin ' + i; coin.visible = false; return coin;
  });
  play('cashier', tap('cashier').object, 2.1, (t, still) => coins.forEach((coin, i) => {
    const phase = Math.max(0, Math.min(1, (t - i * .035) / .75));
    const arc = Math.sin(Math.PI * phase), angle = i * 2.4;
    coin.visible = phase > 0 && phase < 1;
    coin.position.set(.28 + Math.cos(angle) * .37 * arc, 1.04 + (still ? .25 : .75 * arc), .05 + Math.sin(angle) * .28 * arc);
    coin.rotation.x = still ? 0 : phase * Math.PI * 4;
  }), () => coins.forEach(coin => { coin.visible = false; }), 'cash');

  // A mini fridge sits on the existing corner cabinet (no new floor obstacle).
  const fridge = group(root('kitchen-cabinet-a'), 'Countertop mini fridge', [-.35, .98, .34]);
  const box = (parent, color, pos, scale) => mesh(parent, kit.box, color, pos, scale);
  box(fridge, 0xe5eef2, [0, .3, -.22], [.52, .6, .06]);
  box(fridge, 0xe5eef2, [-.23, .3, 0], [.06, .6, .44]);
  box(fridge, 0xe5eef2, [.23, .3, 0], [.06, .6, .44]);
  box(fridge, 0xe5eef2, [0, .58, 0], [.52, .05, .44]);
  box(fridge, 0xe5eef2, [0, .02, 0], [.52, .05, .44]);
  box(fridge, 0xc7e4ec, [0, .3, 0], [.46, .025, .4]);
  box(fridge, 0xf7c86e, [-.11, .12, -.02], [.12, .18, .12]);
  box(fridge, 0x80c4ce, [.1, .42, -.02], [.13, .18, .12]);
  const door = group(fridge, 'Fridge door hinge', [-.26, .3, .24]);
  box(door, 0x9ecbd7, [.26, 0, 0], [.52, .58, .055]);
  box(door, 0xf3f3f3, [.44, 0, .035], [.045, .19, .04]);
  const frost = Array.from({ length: 6 }, (_, i) => {
    const cloud = mesh(fridge, kit.round, 0xe1f6ff, [0, .15, .25], [.09, .09, .09]);
    cloud.name = 'Cold puff ' + i; cloud.visible = false; return cloud;
  });
  play('burger-mini-fridge', fridge, 3, (t, still) => {
    const open = ease(Math.min(1, t * 6, (1 - t) * 6));
    door.rotation.y = -1.5 * open;
    frost.forEach((cloud, i) => {
      const q = (t - .17 - i * .065) / .45;
      cloud.visible = q > 0 && q < 1;
      if (cloud.visible) { cloud.position.set(Math.sin(i * 2.4) * .19, .45 - q * .35, .27 + (still ? .2 : q * .43)); cloud.scale.setScalar(.06 + q * .1); }
    });
  }, () => { door.rotation.y = 0; frost.forEach(cloud => { cloud.visible = false; }); });

  // Heart made of colourful sauce droplets, hovering above the condiment stand.
  const stand = root('condiment-stand');
  const hearts = Array.from({ length: 16 }, (_, i) => {
    const angle = i / 16 * Math.PI * 2;
    const drop = mesh(stand, kit.round, 0xd9402f, [-.3, 1.2, 0], [.045, .045, .045]);
    drop.name = 'Sauce heart droplet ' + i; drop.visible = false;
    const x = 16 * Math.sin(angle) ** 3 / 52;
    const y = (13 * Math.cos(angle) - 5 * Math.cos(2 * angle) - 2 * Math.cos(3 * angle) - Math.cos(4 * angle)) / 52;
    return { drop, x, y };
  });
  play('condiment-stand', tap('condiment-stand').object, 2.5, (t, still) => {
    const amount = ease(Math.min(1, t * 4, (1 - t) * 4));
    hearts.forEach(({ drop, x, y }) => {
      drop.visible = true; drop.position.set(-.3 + x * amount, 1.2 + (.6 + y) * amount, .18);
      drop.scale.setScalar(.045 * (still ? 1 : .85 + .15 * Math.sin(t * 12)));
    });
  }, () => hearts.forEach(({ drop }) => { drop.visible = false; }));

  // Two visible free spinning stools, isolated from seated customer chairs.
  const stools = root('stool-pair');
  for (const [i, z] of [-.3, .3].entries()) {
    const seat = stools.children.find(part => Math.abs(part.position.z - z) < .001 && part.position.y === .65);
    if (!seat) continue;
    const pivot = group(stools, 'Spinning stool ' + i, [0,.65,z]);
    seat.position.set(0,0,0); pivot.add(seat);
    box(pivot, 0xffe2b2, [.08, .055, 0], [.09,.02,.04]);
    play('burger-stool-' + i, pivot, 1.6, (t, still) => {
      pivot.rotation.y = still ? 0 : Math.PI * 2 * ease(t);
    }, () => { pivot.rotation.y = 0; });
  }

  // A separate decorative plate on the condiment counter, not underneath an order.
  const plate = group(stand, 'Magic plate', [.22,.89,.22]);
  mesh(plate,cylinder,0xf3f0ea,[0,0,0],[.31,.028,.31]);
  mesh(plate,cylinder,0xf1b34e,[.1,.022,0],[.055,.014,.055]);
  play('burger-magic-plate', plate, 2, (t, still) => {
    plate.position.y = .89 + (still ? 0 : .55 * Math.sin(Math.PI * t));
    plate.rotation.y = still ? 0 : Math.PI * 2 * ease(t);
    plate.rotation.z = still ? 0 : .28 * Math.sin(Math.PI * t);
  }, () => { plate.position.y = .89; plate.rotation.set(0,0,0); });

  // Tap the bin to make it laugh; visitor cleanup owns the same lid.
  const bin = tap('trash-bin'); const before = bin.onTap;
  bin.onTap = (...args) => { before?.(...args); room.residents.visits.laughBin(); };
  // Coloured lamp glows for a moment with a smooth hue cycle.
  const lamp = tap('burger-lamp');
  const glowing = [];
  lamp.object.traverse(part => { if (part.isMesh && part.name.startsWith('Lamp ') && part.name !== 'Lamp bracket') glowing.push(part.material); });
  let originals = [];
  play('burger-lamp', lamp.object, 3, (t, still) => {
    if (t === 0) originals = glowing.map(m => ({ color: m.emissive.clone(), intensity: m.emissiveIntensity }));
    glowing.forEach((m, i) => { m.emissive.setHSL(still ? .13 : (t + i * .18) % 1, .72, .48); m.emissiveIntensity = .65; });
  }, () => glowing.forEach((m, i) => { if (originals[i]) { m.emissive.copy(originals[i].color); m.emissiveIntensity = originals[i].intensity; } }));
  const update = room.update, restore = room.restoreState;
  room.update = (dt, viewer) => { update(dt, viewer); effects.forEach(effect => effect.update(dt)); };
  room.restoreState = state => { effects.forEach(effect => effect.reset()); restore(state); };
  return room;
}
