// Picture speech bubbles for the Little Town shops: a rounded white panel with a dark outline, a padded
// picture and a pointer tail, plus a small pool that shows only the most useful few at once so a busy shop
// never gets crowded.
//
//   const bubbles = createPictureBubbles(THREE, kit, { pictures: {burger: {model: (THREE, kit) => Group}, ...} });
//   bubbles.bubble(name, onlyKinds?)   a hidden bubble group; userData.setKind(kind) picks the picture
//   bubbles.panel                      panel size (height is used to place the bubble over a head)
//
//   const pool = createBubblePool(THREE, scene, { bubbles, size: 6, reducedMotion });
//   pool.update(dt, wishes)            wishes: [{key, kind, top(out)}], already limited and ordered
//   chooseWishes([{wishes, cap}], max) takes up to `cap` wishes from each group in priority order, `max` in all
// `top(out)` fills the world point just above the thing to tap; the bubble floats over it with a small bob and
// pops in and out. A bubble keeps its slot (by key) while it fades.

export function createPictureBubbles(THREE, kit, { pictures }) {
  const panel = { width: 0.68, height: 0.56, radius: 0.1, edge: 0.035, icon: 0.3 };
  const rounded = (w, h, r) => {
    const shape = new THREE.Shape();
    const x = -w / 2, y = -h / 2;
    shape.moveTo(x + r, y);
    shape.lineTo(x + w - r, y); shape.quadraticCurveTo(x + w, y, x + w, y + r);
    shape.lineTo(x + w, y + h - r); shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    shape.lineTo(x + r, y + h); shape.quadraticCurveTo(x, y + h, x, y + h - r);
    shape.lineTo(x, y + r); shape.quadraticCurveTo(x, y, x + r, y);
    return shape;
  };
  const triangle = (w, h) => {
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2, 0); shape.lineTo(w / 2, 0); shape.lineTo(0, -h); shape.closePath();
    return shape;
  };
  const extrude = (shape, depth) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 4 });
  const geometry = {
    edge: extrude(rounded(panel.width + panel.edge * 2, panel.height + panel.edge * 2, panel.radius + panel.edge), 0.03),
    face: extrude(rounded(panel.width, panel.height, panel.radius), 0.03),
    tailEdge: extrude(triangle(0.2 + panel.edge * 2, 0.19 + panel.edge * 1.5), 0.03),
    tail: extrude(triangle(0.2, 0.19), 0.03),
  };
  // Models are fitted into the padded frame whatever their size, so a new picture needs no tuning.
  const box3 = new THREE.Box3(), size = new THREE.Vector3(), center = new THREE.Vector3();
  function picture(kind) {
    const holder = new THREE.Group();
    holder.name = `Bubble ${kind}`;
    const model = pictures[kind].model(THREE, kit);
    box3.setFromObject(model);
    box3.getSize(size);
    box3.getCenter(center);
    const fit = panel.icon / Math.max(size.x, size.y, 1e-3);
    model.scale.multiplyScalar(fit);
    model.position.set(-center.x * fit, -center.y * fit, 0);
    holder.add(model);
    holder.position.z = 0.06;
    holder.visible = false;
    return holder;
  }
  function bubble(name, only = Object.keys(pictures)) {
    const root = new THREE.Group();
    root.name = name;
    const body = new THREE.Group();
    root.add(body);
    const part = (geo, color, x, y, z) => kit.mesh(geo, kit.matte(color), x, y, z, 1, 1, 1, body);
    part(geometry.edge, 0x3d3a3f, 0, 0, -0.03);
    part(geometry.face, 0xffffff, 0, 0, 0);
    const tailTop = -panel.height / 2 + 0.02;
    part(geometry.tailEdge, 0x3d3a3f, 0, tailTop - 0.005, -0.03);
    part(geometry.tail, 0xffffff, 0, tailTop + 0.0, 0.0);
    const holders = Object.fromEntries(only.map(kind => [kind, picture(kind)]));
    for (const holder of Object.values(holders)) body.add(holder);
    root.visible = false;
    root.userData.shopBubble = true;
    root.userData.setKind = kind => { for (const [key, holder] of Object.entries(holders)) holder.visible = key === kind; };
    return root;
  }
  return { bubble, panel };
}

export function chooseWishes(groups, max) {
  const chosen = [];
  for (const { wishes, cap = Infinity } of groups) {
    let taken = 0;
    for (const wish of wishes) if (taken < cap && chosen.length < max) { chosen.push(wish); taken++; }
  }
  return chosen;
}

export function createBubblePool(THREE, scene, { bubbles, size = 6, name = 'Shop', only, reducedMotion = () => false, audio = null }) {
  const pool = Array.from({ length: size }, (_, i) => {
    const bubble = bubbles.bubble(`${name} bubble ${i + 1}`, only);
    scene.add(bubble);
    return { bubble, key: null, kind: null, shown: 0, top: new THREE.Vector3() };
  });
  return {
    pool,
    update(dt, chosen) {
      for (const entry of pool) if (entry.key && !chosen.some(wish => wish.key === entry.key) && entry.shown <= .01) entry.key = null;
      for (const wish of chosen) {
        if (pool.some(entry => entry.key === wish.key)) continue;
        const free = pool.find(entry => !entry.key);
        if (free) { free.key = wish.key; free.kind = null; audio?.play('bubble', wish.top(free.top) ?? free.top); }
      }
      const time = performance.now() / 400;
      pool.forEach((entry, index) => {
        const wish = chosen.find(candidate => candidate.key === entry.key);
        if (wish) {
          if (entry.kind !== wish.kind) { entry.kind = wish.kind; entry.bubble.userData.setKind(wish.kind); }
          wish.top(entry.top);
        }
        const target = wish ? 1 : 0;
        entry.shown += Math.max(-dt * 6, Math.min(dt * 6, target - entry.shown));
        if (reducedMotion()) entry.shown = target;
        entry.bubble.visible = entry.shown > .01;
        if (!entry.bubble.visible) return;
        const bob = reducedMotion() ? 0 : Math.sin(time + index) * .03;
        entry.bubble.position.set(entry.top.x, entry.top.y + bubbles.panel.height / 2 + .17 + bob, entry.top.z);
        entry.bubble.rotation.x = -.5;
        entry.bubble.scale.setScalar(.001 + entry.shown);
      });
    },
    reset() { for (const entry of pool) { entry.key = null; entry.shown = 0; entry.bubble.visible = false; } },
  };
}

// Bubbles are play hints, so they stay out of CCTV views and photos. Call after the pool updates each frame.
export function hideShopBubbles(scene) {
  for (const child of scene.children) if (child.userData?.shopBubble) child.visible = false;
}
