import * as THREE from './vendor/three.module.min.js';

// Standalone high-poly procedural "runner boy" for test.html. Not part of the game.
// Smooth shading, rigged joints, running-in-place cycle. Facing +z, y up, ~1.6 units tall.
// quality (0.3 - 1.5) scales every tessellation count.

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };

export function createRunnerBoy({ quality = 1 } = {}) {
  const seg = n => Math.max(6, Math.round(n * quality));
  let seed = 20261210;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  // ---------- materials ----------
  const std = (color, roughness = .6, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });
  const M = {
    skin: std(0xf2b293, .52, { emissive: 0x3a1308, emissiveIntensity: .35 }),
    skinDeep: std(0xe58f78, .55),
    lip: std(0xd8645e, .4),
    hairA: std(0x5b3a22, .5), hairB: std(0x7a4c2b, .45), hairC: std(0x3f2615, .55), hairD: std(0x946037, .42),
    hoodie: std(0x9b9b9f, .96), hoodieDark: std(0x808085, .95), hoodieInner: std(0x4a4a50, .95),
    cord: std(0xeeeae0, .8), aglet: std(0xb9b3a4, .35, { metalness: .5 }),
    jeans: std(0x4a73a1, .88), jeansLight: std(0x7aa2cb, .9), stitch: std(0xdea45c, .7),
    orange: std(0xe58a3d, .62), white: std(0xf3f0ea, .5), tread: std(0xc9c4b8, .7), lace: std(0x3f78cc, .6),
    eyeWhite: std(0xfdfaf6, .25), iris: std(0x6a3d1a, .3), irisRing: std(0x3d2010, .35),
    pupil: std(0x080506, .2), glint: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    mouth: std(0x5a1620, .5), teeth: std(0xfffaf0, .35), tongue: std(0xe8707a, .45),
    cheek: new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: .0 }),
  };
  M.cheek.polygonOffset = true; M.cheek.polygonOffsetFactor = -2; M.cheek.polygonOffsetUnits = -2;
  for (const m of [M.mouth, M.teeth, M.tongue]) { m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -1; }
  {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,110,110,.62)'); grad.addColorStop(.55, 'rgba(255,120,120,.28)'); grad.addColorStop(1, 'rgba(255,120,120,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
    M.cheek.map = new THREE.CanvasTexture(c); M.cheek.map.colorSpace = THREE.SRGBColorSpace; M.cheek.opacity = 1; M.cheek.needsUpdate = true;
  }

  // ---------- generic builders ----------
  const add = (geo, mat, parent, x = 0, y = 0, z = 0, shadow = true) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
  };
  const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const ellipsoid = (rx, ry, rz, mat, parent, x, y, z, w = 48, h = 32) => {
    const g = new THREE.SphereGeometry(1, seg(w), seg(h)); g.scale(rx, ry, rz); return add(g, mat, parent, x, y, z);
  };
  function displace(geo, fn) {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z) || 1, a = fn(x, y, z, Math.atan2(z, x));
      p.setX(i, x + x / r * a); p.setZ(i, z + z / r * a);
    }
    geo.computeVertexNormals(); return geo;
  }
  // Tapered capsule hanging down from its joint (y = 0) for `len`.
  function limbGeometry(r0, r1, len, wobble) {
    const pts = [], n = seg(16);
    for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI / 2; pts.push(new THREE.Vector2(r1 * Math.cos(a), -len + r1 * Math.sin(a))); }
    const m = seg(40);
    for (let i = 1; i < m; i++) { const t = i / m; pts.push(new THREE.Vector2(r0 + (r1 - r0) * (1 - t), -len * (1 - t))); }
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; pts.push(new THREE.Vector2(r0 * Math.cos(a), r0 * Math.sin(a))); }
    const g = new THREE.LatheGeometry(pts, seg(72));
    return wobble ? displace(g, wobble) : g;
  }
  // Tapered tube along a Catmull-Rom path; radiusFn(t in 0..1).
  function tube(points, radiusFn, mat, parent, { radial = 14, segs = 36, shadow = true } = {}) {
    const curve = new THREE.CatmullRomCurve3(points), fr = curve.computeFrenetFrames(segs, false);
    const radialN = seg(radial), pos = [], idx = [];
    for (let i = 0; i <= segs; i++) {
      const p = curve.getPoint(i / segs), r = radiusFn(i / segs), N = fr.normals[i], B = fr.binormals[i];
      for (let j = 0; j < radialN; j++) {
        const a = j / radialN * TAU, c = Math.cos(a) * r, s = Math.sin(a) * r;
        pos.push(p.x + N.x * c + B.x * s, p.y + N.y * c + B.y * s, p.z + N.z * c + B.z * s);
      }
    }
    for (let i = 0; i < segs; i++) for (let j = 0; j < radialN; j++) {
      const a = i * radialN + j, b = i * radialN + (j + 1) % radialN, c = a + radialN, d = b + radialN;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return add(g, mat, parent, 0, 0, 0, shadow);
  }
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------- rig ----------
  const root = new THREE.Group(); root.name = 'Runner boy';
  const pelvis = group(root, 0, .62, 0);
  const spine = group(pelvis, 0, .02, 0);
  const neck = group(spine, 0, .33, 0);
  const head = group(neck, 0, .275, 0);
  const arms = [], legs = [], hairTufts = [], cords = [], blinkLids = [];

  // ---------- head ----------
  const U = .24, HX = 1.02 * U, HY = U, HZ = .96 * U;
  // The jaw narrows slightly; face features project onto exactly this surface.
  const jaw = y => 1 - .1 * smooth(-y / HY * 1.15);
  const headPoint = (nx, ny, nz) => { const y = ny * HY, s = jaw(y); return [nx * HX * s, y, nz * HZ * (s * .98 + .02)]; };
  const faceZ = (x, y) => {
    const s = jaw(y), x0 = x / s, r2 = (x0 / HX) ** 2 + (y / HY) ** 2;
    if (r2 >= .98) return null; return HZ * Math.sqrt(1 - r2) * (s * .98 + .02);
  };
  const faceNormal = (x, y) => { const z = faceZ(x, y) ?? 0; return v3(x / HX ** 2, y / HY ** 2, z / HZ ** 2).normalize(); };
  {
    const g = new THREE.SphereGeometry(1, seg(128), seg(96)), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const [x, y, z] = headPoint(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, x, y, z); }
    g.computeVertexNormals(); add(g, M.skin, head);
  }
  add(new THREE.CylinderGeometry(.052, .06, .2, seg(48), 6), M.skin, neck, 0, .0, 0);

  // Eyes with sclera, iris, pupil, glints, and animated upper / static lower lids.
  for (const s of [-1, 1]) {
    const ex = s * .41 * U, ey = .02 * U, n = faceNormal(ex, ey), z = faceZ(ex, ey) - .17 * U;
    const eye = group(head, ex, ey, z), look = new THREE.Quaternion().setFromUnitVectors(v3(0, 0, 1), n); eye.quaternion.identity().slerp(look, .4);
    const er = .245 * U;
    ellipsoid(er, er * 1.12, er * .92, M.eyeWhite, eye, 0, 0, 0, 40, 28);
    const iris = group(eye, 0, -.01 * U, er * .64);
    const ig = new THREE.SphereGeometry(1, seg(40), seg(24)); ig.scale(.185 * U, .2 * U, .12 * U); add(ig, M.irisRing, iris, 0, 0, 0, false);
    const ig2 = new THREE.SphereGeometry(1, seg(40), seg(24)); ig2.scale(.15 * U, .168 * U, .12 * U); add(ig2, M.iris, iris, 0, -.012 * U, .012 * U, false);
    ellipsoid(.085 * U, .097 * U, .1 * U, M.pupil, iris, 0, 0, .026 * U, 24, 16);
    ellipsoid(.04 * U, .045 * U, .03 * U, M.glint, iris, .06 * U, .07 * U, .1 * U, 16, 12);
    ellipsoid(.02 * U, .022 * U, .02 * U, M.glint, iris, -.06 * U, -.06 * U, .105 * U, 12, 10);
    const lidR = er * 1.07;
    const upper = group(eye, 0, 0, 0);
    const ug = new THREE.SphereGeometry(lidR, seg(48), seg(24), 0, TAU, 0, .9); add(ug, M.skin, upper);
    blinkLids.push(upper);
    const lg = new THREE.SphereGeometry(lidR, seg(48), seg(16), 0, TAU, Math.PI - .5, .5); add(lg, M.skin, eye);
    // Eyebrow: tapered thick arc, arched higher on the outer half.
    const pts = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6, bx = s * (.14 + t * .62) * U, by = (.5 + .16 * Math.sin(t * Math.PI) - .06 * t) * U, bz = faceZ(bx, by);
      pts.push(v3(bx, by, (bz ?? .5 * U) + .03 * U));
    }
    tube(pts, t => (.02 + .06 * Math.pow(Math.sin(Math.PI * clamp(t * .94 + .03)), .7)) * U, M.hairC, head, { radial: 12, segs: 24, shadow: false });
  }
  // Nose, ears, cheek blush.
  {
    const ny = -.3 * U, nz = faceZ(0, ny);
    ellipsoid(.17 * U, .15 * U, .15 * U, M.skin, head, 0, ny, nz + .02 * U, 40, 28);
    ellipsoid(.11 * U, .09 * U, .08 * U, M.skinDeep, head, 0, ny - .02 * U, nz + .1 * U, 24, 16).material = M.skin;
    for (const s of [-1, 1]) {
      ellipsoid(.034 * U, .026 * U, .03 * U, M.skinDeep, head, s * .075 * U, ny - .09 * U, nz + .035 * U, 12, 10);
      const ear = group(head, s * 1.0 * U, -.06 * U, -.02 * U); ear.rotation.y = s * .3;
      ellipsoid(.1 * U, .27 * U, .17 * U, M.skin, ear, s * .02 * U, 0, 0, 40, 28);
      ellipsoid(.05 * U, .17 * U, .1 * U, M.skinDeep, ear, s * .07 * U, -.01 * U, .02 * U, 28, 20);
      const cx = s * .64 * U, cy = -.3 * U, cheek = projectedPatch(cx, cy, .3 * U, .26 * U, M.cheek, .0025);
      cheek.castShadow = false; cheek.renderOrder = 2;
    }
  }
  // A grid patch that hugs the face surface; fill(u,v) maps to x,y offsets.
  function projectedPatch(cx, cy, hw, hh, mat, lift, grid = 24) {
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= grid; j++) for (let i = 0; i <= grid; i++) {
      const x = cx + (i / grid - .5) * 2 * hw, y = cy + (j / grid - .5) * 2 * hh, z = faceZ(x, y) ?? 0;
      const n = faceNormal(x, y); pos.push(x + n.x * lift, y + n.y * lift, z + n.z * lift); uv.push(i / grid, j / grid);
    }
    for (let j = 0; j < grid; j++) for (let i = 0; i < grid; i++) { const a = j * (grid + 1) + i; idx.push(a, a + 1, a + grid + 1, a + 1, a + grid + 2, a + grid + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return add(g, mat, head, 0, 0, 0, false);
  }
  // Open smiling mouth: dark cavity, upper teeth, tongue and lip outline, all hugging the head.
  {
    const w = .31 * U, cy = -.53 * U;
    const top = x => cy - .035 * U * (1 - (x / w) ** 2) + .05 * U * (x / w) ** 2;
    const bot = x => cy + .05 * U * (x / w) ** 2 * 1.2 - .33 * U * Math.pow(1 - (x / w) ** 2, .75) - .03 * U;
    const region = (mat, f, lift) => {
      const nx = seg(56), ny = seg(14), pos = [], idx = [];
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
        const x = (i / nx - .5) * 2 * w, [t, b] = f(x), y = t + (b - t) * j / ny, z = faceZ(x, y) ?? 0, n = faceNormal(x, y);
        pos.push(x + n.x * lift, y + n.y * lift, z + n.z * lift);
      }
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; idx.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      add(g, mat, head, 0, 0, 0, false).renderOrder = 1;
    };
    region(M.mouth, x => [top(x), bot(x)], .004);
    region(M.tongue, x => [bot(x) + (top(x) - bot(x)) * 0 + .17 * U * Math.max(0, 1 - (x / (w * .7)) ** 2), bot(x) + .012 * U], .0065);
    region(M.teeth, x => [top(x), top(x) - .12 * U * Math.pow(1 - (x / w) ** 2, .6)], .0065);
    const lipPts = (fn, flip) => { const pts = []; for (let i = 0; i <= 18; i++) { const x = (i / 18 - .5) * 2 * w, y = fn(x); pts.push(v3(x, y, (faceZ(x, y) ?? 0) + .006 * U)); } return pts; };
    const lipR = t => (.016 + .028 * Math.sin(Math.PI * t)) * U;
    tube(lipPts(top), lipR, M.lip, head, { radial: 10, segs: 40, shadow: false });
    tube(lipPts(bot), t => (.015 + .034 * Math.sin(Math.PI * t)) * U, M.lip, head, { radial: 10, segs: 40, shadow: false });
    for (const s of [-1, 1]) ellipsoid(.03 * U, .03 * U, .02 * U, M.lip, head, s * (w + .002 * U), top(s * w) + .002 * U, (faceZ(s * w, top(s * w)) ?? 0) + .0015 * U, 12, 10);
  }

  // ---------- hair ----------
  {
    const hr = 1.075, cols = [M.hairA, M.hairB, M.hairC, M.hairD];
    const thetaMax = phi => 1.4 - .42 * Math.cos(phi);
    const nu = seg(120), nv = seg(56), pos = [], idx = [];
    const dir = (theta, phi) => [Math.sin(theta) * Math.sin(phi), Math.cos(theta), Math.sin(theta) * Math.cos(phi)];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const phi = i / nu * TAU - Math.PI, theta = j / nv * thetaMax(phi), d = dir(theta, phi);
      const [x, y, z] = headPoint(d[0], d[1], d[2]);
      const puff = 1 + .02 * Math.sin(phi * 5 + theta * 4) * Math.sin(theta);
      pos.push(x * hr * puff, y * hr * 1.01 * puff + .004, z * hr * puff);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; idx.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    // The seam at phi = +-pi is at the back; weld normals by averaging the duplicated column.
    const nrm = g.attributes.normal;
    for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu; const x = nrm.getX(a) + nrm.getX(b), y = nrm.getY(a) + nrm.getY(b), z = nrm.getZ(a) + nrm.getZ(b), l = Math.hypot(x, y, z) || 1; nrm.setXYZ(a, x / l, y / l, z / l); nrm.setXYZ(b, x / l, y / l, z / l); }
    add(g, M.hairA, head);
    // Swept locks: tapered curved tubes rooted on the cap, brushed up and toward the left.
    const sweep = v3(.55, .55, .22).normalize();
    function lock(theta, phi, length, thick, bend, matIndex) {
      const d = dir(theta, phi), [x, y, z] = headPoint(d[0], d[1], d[2]);
      const base = v3(x * hr * .98, y * hr * 1.0, z * hr * .98), n = v3(d[0] / HX * HX, d[1], d[2]).normalize();
      const out = n.clone().multiplyScalar(.55).add(sweep.clone().multiplyScalar(.9)).normalize();
      const side = v3().crossVectors(out, v3(0, 1, 0)).normalize().multiplyScalar(length * .22 * bend * (rand() - .3));
      const p = [base.clone().addScaledVector(n, -.01), base.clone().addScaledVector(out, length * .35).addScaledVector(n, length * .12),
        base.clone().addScaledVector(out, length * .72).addScaledVector(n, length * .14).add(side),
        base.clone().addScaledVector(out, length).addScaledVector(n, length * .05).add(side.clone().multiplyScalar(1.5)).add(v3(0, length * .1, 0))];
      const pivot = group(head, base.x, base.y, base.z); pivot.position.copy(base);
      p.forEach(q => q.sub(base));
      const t = tube(p, f => thick * Math.pow(1 - f * .9, .6), cols[matIndex], pivot, { radial: 10, segs: 24 });
      hairTufts.push({ pivot, phase: rand() * TAU, amp: .05 + length * .5 });
    }
    for (let i = 0; i < 110; i++) {
      const phi = (rand() * 2 - 1) * Math.PI, theta = .08 + Math.pow(rand(), .8) * (thetaMax(phi) - .22);
      lock(theta, phi, (.1 + rand() * .14) * U * (1.15 - theta * .3), (.1 + rand() * .06) * U, .5, i % 4);
    }
    // Front fringe locks along the hairline.
    for (let i = 0; i < 16; i++) {
      const phi = (i / 15 - .5) * 1.8 + (rand() - .5) * .1, theta = thetaMax(phi) - .06 - rand() * .08;
      lock(theta, phi, (.26 + rand() * .22) * U, (.15 + rand() * .05) * U, 1.1, i % 3 === 0 ? 3 : i % 3);
    }
    // Crown quiff.
    for (let i = 0; i < 9; i++) lock(.1 + rand() * .35, .3 + rand() * 1.0, (.34 + rand() * .3) * U, (.17 + rand() * .05) * U, 1.2, i % 4);
  }

  // ---------- hoodie torso ----------
  const torsoCtl = [[0, .176], [.04, .188], [.12, .196], [.21, .188], [.28, .17], [.32, .13], [.345, .075], [.355, .03], [.358, 0]];
  const torsoCurve = new THREE.CatmullRomCurve3(torsoCtl.map(([y, r]) => v3(r, y, 0)));
  const torsoTable = Array.from({ length: 241 }, (_, i) => torsoCurve.getPoint(i / 240));
  const torsoR = y => { const f = clamp(y / .358) * 240, i = Math.min(239, Math.floor(f)), a = torsoTable[i], b = torsoTable[i + 1], t = f - i; return Math.max(0, a.x + (b.x - a.x) * t); };
  const TZ = .76;
  {
    const pts = torsoTable.map(p => new THREE.Vector2(p.x, p.y)), g = new THREE.LatheGeometry(pts, seg(120));
    g.scale(1, 1, TZ);
    displace(g, (x, y, z, a) => (.0018 * Math.sin(y * 80 + a * 3) + .001 * Math.sin(y * 150 - a * 5)) * (y < .12 ? 1 : .4) * Math.max(0, Math.cos(a)));
    add(g, M.hoodie, spine);
    // Ribbed waistband.
    const hem = new THREE.LatheGeometry(Array.from({ length: 33 }, (_, i) => { const t = i / 32; return new THREE.Vector2(.178 + .012 * Math.sin(t * Math.PI) + .0018 * Math.sin(t * Math.PI * 14), -.015 + t * .06); }), seg(120));
    hem.scale(1, 1, TZ); add(hem, M.hoodieDark, spine);
    // Kangaroo pocket projected onto the front.
    const shape = new THREE.Shape(), pw = .115, ph = .055;
    shape.moveTo(-pw * .86, -ph); shape.lineTo(pw * .86, -ph); shape.quadraticCurveTo(pw * 1.02, 0, pw, ph * 1.05); shape.lineTo(-pw, ph * 1.05); shape.quadraticCurveTo(-pw * 1.02, 0, -pw * .86, -ph);
    const pg = new THREE.ExtrudeGeometry(shape, { depth: .012, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 4, curveSegments: seg(24), steps: 1 });
    const pp = pg.attributes.position, py = .085;
    for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i) + py, r = torsoR(y); pp.setXYZ(i, x, y, TZ * Math.sqrt(Math.max(0, r * r - x * x)) + pp.getZ(i) - .004); }
    pg.computeVertexNormals(); add(pg, M.hoodie, spine);
    // Angled pocket openings.
    for (const s of [-1, 1]) {
      const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12, x = s * (.1 - t * .035), y = py - .03 + t * .075; pts.push(v3(x, y, TZ * Math.sqrt(Math.max(0, torsoR(y) ** 2 - x * x)) + .012)); }
      tube(pts, () => .003, M.hoodieDark, spine, { radial: 8, segs: 16 });
    }
    // Hood: rear bulk, collar ring, dark inner.
    ellipsoid(.165, .11, .105, M.hoodie, spine, 0, .305, -.095, 56, 36);
    const ring = new THREE.TorusGeometry(.112, .037, seg(24), seg(96)); ring.rotateX(Math.PI / 2); ring.scale(1, 1, .92);
    add(ring, M.hoodie, spine, 0, .335, .006);
    const inner = new THREE.TorusGeometry(.098, .018, seg(16), seg(72)); inner.rotateX(Math.PI / 2); add(inner, M.hoodieInner, spine, 0, .346, .006);
    // Drawstrings with aglets, swinging from the collar.
    for (const s of [-1, 1]) {
      const piv = group(spine, s * .05, .33, TZ * .1 + .06);
      const pts = [v3(0, 0, 0), v3(s * .004, -.05, .012), v3(s * .008, -.1, .014), v3(s * .006, -.15, .012), v3(s * .005, -.19, .008)];
      tube(pts, () => .0075, M.cord, piv, { radial: 8, segs: 24 });
      const tip = new THREE.CylinderGeometry(.0085, .0085, .028, seg(12)); add(tip, M.aglet, piv, s * .0045, -.205, .007);
      ellipsoid(.01, .011, .01, M.cord, piv, 0, .002, 0, 12, 10);
      cords.push({ piv, s });
    }
  }

  // ---------- arms ----------
  const sleeveWobble = (x, y, z, a) => .0016 * Math.sin(y * 70 + a * 2.0) + .0009 * Math.sin(y * 130 - a * 3);
  function buildHand(parent, s) {
    const hand = group(parent, 0, -.012, 0), fingers = [];
    const pg = new THREE.SphereGeometry(1, seg(40), seg(28)); pg.scale(.02, .037, .034); add(pg, M.skin, hand, s * -.004, -.03, 0);
    const defs = [[.026, .044, .0102, .95], [.009, .05, .0108, 1.15], [-.009, .046, .0104, 1.05], [-.026, .036, .0095, .85]];
    for (const [z, len, r, curl] of defs) {
      const f1 = group(hand, s * -.006, -.062, z);
      add(limbGeometry(r, r * .93, len * .5, null), M.skin, f1);
      const f2 = group(f1, 0, -len * .5, 0);
      add(limbGeometry(r * .93, r * .86, len * .3, null), M.skin, f2);
      const f3 = group(f2, 0, -len * .3, 0);
      add(limbGeometry(r * .86, r * .8, len * .22, null), M.skin, f3);
      fingers.push({ f1, f2, f3, curl });
    }
    const t1 = group(hand, s * -.014, -.036, .034); t1.rotation.set(0, 0, -s * -.5);
    add(limbGeometry(.0125, .0115, .026, null), M.skin, t1);
    const t2 = group(t1, 0, -.026, 0); add(limbGeometry(.0115, .0105, .026, null), M.skin, t2);
    fingers.push({ f1: t1, f2: t2, f3: null, curl: .5, thumb: true });
    return { hand, fingers };
  }
  for (const s of [-1, 1]) {
    const shoulder = group(spine, s * .205, .285, 0);
    ellipsoid(.062, .06, .06, M.hoodie, shoulder, -s * .012, .01, 0, 40, 28);
    add(limbGeometry(.064, .054, .17, sleeveWobble), M.hoodie, shoulder);
    const elbow = group(shoulder, 0, -.17, 0);
    add(limbGeometry(.054, .05, .155, (x, y, z, a) => sleeveWobble(x, y, z, a) * 1.2 + .004 * Math.exp(-((y + .01) ** 2) / .0006) * Math.cos(a)), M.hoodie, elbow);
    const wrist = group(elbow, 0, -.155, 0);
    // Ribbed cuff.
    const cuff = new THREE.LatheGeometry(Array.from({ length: 41 }, (_, i) => { const t = i / 40; return new THREE.Vector2(.049 + .005 * Math.sin(t * Math.PI) ** .5 + .0016 * Math.sin(t * Math.PI * 12), .025 - t * .06); }), seg(64));
    add(cuff, M.hoodieDark, wrist, 0, .0, 0);
    add(new THREE.CylinderGeometry(.027, .03, .05, seg(32)), M.skin, wrist, 0, -.025, 0);
    const { hand, fingers } = buildHand(wrist, s);
    arms.push({ s, shoulder, elbow, wrist, hand, fingers });
  }

  // ---------- legs ----------
  const jeansWobble = (x, y, z, a) => (.0017 * Math.sin(y * 48 + a * 3) + .001 * Math.sin(y * 96 - a * 5 + 1)) * smooth(-y / .04);
  function buildShoe(ankle, s) {
    // Sole: extruded foot outline with rounded toe, white rubber with tread bands.
    const half = z => .052 * Math.pow(clamp((z + .09) / .09), .55) * Math.pow(clamp((.215 - z) / .12), .45) + .008;
    const sh = new THREE.Shape(), N = 40;
    for (let i = 0; i <= N; i++) { const z = -.09 + i / N * .305; sh[i ? 'lineTo' : 'moveTo'](-half(z) * 1.0, -z); }
    for (let i = N; i >= 0; i--) { const z = -.09 + i / N * .305; sh.lineTo(half(z), -z); }
    const sg = new THREE.ExtrudeGeometry(sh, { depth: .024, bevelEnabled: true, bevelSize: .007, bevelThickness: .006, bevelSegments: 5, curveSegments: seg(32) });
    sg.rotateX(-Math.PI / 2); sg.translate(0, -.06, 0); add(sg, M.white, ankle);
    const sole = new THREE.ExtrudeGeometry(sh, { depth: .008, bevelEnabled: false, curveSegments: seg(32) });
    sole.rotateX(-Math.PI / 2); sole.scale(.985, 1, .985); sole.translate(0, -.0655, 0); add(sole, M.tread, ankle);
    for (let i = 0; i < 9; i++) { const z = -.06 + i * .03; add(new THREE.BoxGeometry(half(z) * 1.5, .004, .008), M.tread, ankle, 0, -.0635, z); }
    // Upper.
    ellipsoid(.052, .044, .125, M.orange, ankle, 0, -.002, .06, 48, 32);
    ellipsoid(.05, .052, .05, M.orange, ankle, 0, .012, -.035, 36, 24);
    ellipsoid(.052, .034, .068, M.white, ankle, 0, -.026, .15, 40, 28);
    ellipsoid(.049, .022, .045, M.orange, ankle, 0, .028, .09, 32, 20);
    const collar = new THREE.TorusGeometry(.043, .012, seg(16), seg(48)); collar.rotateX(Math.PI / 2); collar.scale(1, 1, 1.05);
    add(collar, M.orange, ankle, 0, .034, -.026);
    const tongue = ellipsoid(.03, .05, .012, M.orange, ankle, 0, .05, .035, 24, 16); tongue.rotation.x = -.7;
    // Crossed blue laces with eyelets and a bow.
    for (let i = 0; i < 4; i++) {
      const z = .008 + i * .027, y = .046 - i * .004 + .004 * i * i * .35 - .006 * i;
      tube([v3(-.036, y - .012, z), v3(0, y + .01, z + .012), v3(.036, y - .012, z + .02)], () => .0042, M.lace, ankle, { radial: 8, segs: 16 });
      tube([v3(.036, y - .012, z), v3(0, y + .01, z + .012), v3(-.036, y - .012, z + .02)], () => .0042, M.lace, ankle, { radial: 8, segs: 16 });
      for (const e of [-1, 1]) ellipsoid(.0045, .0045, .0045, M.white, ankle, e * .037, y - .012, z + .01, 8, 8);
    }
    for (const e of [-1, 1]) {
      tube([v3(0, .058, .1), v3(e * .02, .075, .106), v3(e * .033, .062, .112), v3(e * .016, .05, .108), v3(0, .058, .1)], () => .004, M.lace, ankle, { radial: 8, segs: 20 });
      tube([v3(0, .058, .1), v3(e * .018, .042, .105), v3(e * .03, .028, .12)], () => .0038, M.lace, ankle, { radial: 8, segs: 12 });
    }
    // Heel tab.
    ellipsoid(.012, .02, .006, M.white, ankle, 0, .035, -.082, 12, 12);
  }
  for (const s of [-1, 1]) {
    const hip = group(pelvis, s * .092, -.03, 0);
    ellipsoid(.092, .09, .092, M.jeans, hip, 0, 0, 0, 40, 28);
    add(limbGeometry(.086, .068, .27, jeansWobble), M.jeans, hip);
    // Outer-seam stitching.
    tube([v3(s * .084, -.01, 0), v3(s * .076, -.1, 0), v3(s * .07, -.2, 0), v3(s * .067, -.26, 0)], () => .0022, M.stitch, hip, { radial: 6, segs: 12 });
    const knee = group(hip, 0, -.27, 0);
    add(limbGeometry(.068, .056, .245, jeansWobble), M.jeans, knee);
    // Rolled cuff: lighter folded band with rounded edges and a stitched seam.
    const cuffGeo = new THREE.LatheGeometry(Array.from({ length: 41 }, (_, i) => { const t = i / 40; return new THREE.Vector2(.058 + .014 * Math.pow(Math.sin(t * Math.PI), .45) + .0015 * Math.sin(t * Math.PI * 9), -.185 - t * .075); }), seg(72));
    add(cuffGeo, M.jeansLight, knee);
    const seam = new THREE.TorusGeometry(.066, .0022, 8, seg(72)); seam.rotateX(Math.PI / 2); add(seam, M.stitch, knee, 0, -.222, 0);
    const ankle = group(knee, 0, -.26, 0);
    add(new THREE.CylinderGeometry(.032, .036, .06, seg(32)), M.skin, ankle, 0, .028, 0);
    buildShoe(ankle, s);
    legs.push({ s, hip, knee, ankle });
  }
  // Jeans pelvis blends under the hoodie.
  ellipsoid(.19, .12, .145, M.jeans, pelvis, 0, .01, 0, 56, 36);

  // ---------- shadows & stats ----------
  let triangles = 0;
  root.traverse(o => { if (o.isMesh) { triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });

  // ---------- animation ----------
  const PERIOD = .66, footPoints = [v3(0, -.065, -.085), v3(0, -.065, .2)], tmp = v3(0, 0, 0);
  function pose(time) {
    const p = TAU * time / PERIOD;
    pelvis.rotation.y = -.13 * Math.sin(p);
    pelvis.rotation.z = .04 * Math.sin(p);
    spine.rotation.set(.15 + .02 * Math.sin(2 * p + 1), .2 * Math.sin(p), -.05 * Math.sin(p));
    head.rotation.set(-.12 - .03 * Math.sin(2 * p + 1.6), -.07 * Math.sin(p), .03 * Math.sin(p));
    neck.rotation.set(-.04, 0, 0);
    for (const l of legs) {
      const q = p + (l.s > 0 ? 0 : Math.PI);
      const hipA = -(.8 * Math.sin(q) + .1), flex = .26 + 1.12 * Math.pow(Math.max(0, Math.cos(q)), 1.3);
      l.hip.rotation.set(hipA, 0, -l.s * .035);
      l.knee.rotation.set(flex, 0, 0);
      l.ankle.rotation.set(-(hipA + flex) * .9 + .45 * Math.max(0, -Math.sin(q + .2)) - .1, 0, 0);
    }
    for (const a of arms) {
      const q = p + (a.s > 0 ? Math.PI : 0), swing = Math.sin(q);
      a.shoulder.rotation.set(-.85 * swing + .08, 0, a.s * .2);
      a.elbow.rotation.set(-(1.45 + .3 * swing), 0, 0);
      a.wrist.rotation.set(-.15 + .1 * swing, 0, 0);
      a.hand.rotation.set(0, 0, 0);
      for (const f of a.fingers) {
        const c = f.curl;
        if (f.thumb) { f.f1.rotation.x = 0; f.f2.rotation.z = -a.s * c * .5; continue; }
        f.f1.rotation.z = -a.s * c * .85; f.f2.rotation.z = -a.s * c * .9; f.f3.rotation.z = -a.s * c * .6;
      }
    }
    for (const c of cords) { c.piv.rotation.x = -.18 + .3 * Math.sin(2 * p + .6); c.piv.rotation.z = c.s * (.08 + .08 * Math.sin(p + c.s)); }
    for (const t of hairTufts) { t.pivot.rotation.x = t.amp * Math.sin(2 * p + t.phase) * .8; t.pivot.rotation.z = t.amp * Math.cos(2 * p + t.phase * 1.3) * .6; }
    // Blink every ~3.4 s.
    const bt = time % 3.4, lid = bt < .18 ? Math.sin(bt / .18 * Math.PI) : 0;
    for (const l of blinkLids) l.rotation.x = lid * 1.0;
    // Ground contact: lowest sole point rests on y = 0, plus a flight arc between footfalls.
    root.position.y = 0; root.updateMatrixWorld(true);
    let low = Infinity;
    for (const l of legs) for (const fp of footPoints) { tmp.copy(fp).applyMatrix4(l.ankle.matrixWorld); low = Math.min(low, tmp.y); }
    root.position.y = -low + .05 * Math.pow(Math.sin(p), 2);
    root.updateMatrixWorld(true);
  }
  pose(0);
  return { root, pose, triangles: Math.round(triangles), period: PERIOD };
}
