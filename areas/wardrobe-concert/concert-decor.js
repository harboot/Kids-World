import { showMusic } from './concert-audio.js';

const logoColors = [0x9b82c1, 0xf6c780, 0xeaa8bf, 0x9bd5cb, 0xaab9ef];
const panelColors = [0xa3b9e0, 0xc6a9da, 0x9fcac5, 0xe9bdac];
const tau = Math.PI * 2;
const starStep = Math.PI / 3;

export function createConcertDecor({ THREE, scene, reducedMotion }, sceneId, cue) {
  const invisible = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  function surface(name, width, height, y, z) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), invisible);
    mesh.name = name;
    mesh.position.set(0, y, z);
    scene.add(mesh);
    return mesh;
  }
  const backdrop = surface('Concert backdrop decor mounts', 8.7, 2.65, 1.77, -2.33);
  const rail = surface('Hanging star mounts', 6.4, .63, 3.08, -1.05);
  const metal = new THREE.MeshStandardMaterial({ color: 0x433750, roughness: .62, metalness: .28 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xf0bd79, roughness: .53, metalness: .33 });
  const cable = new THREE.MeshStandardMaterial({ color: 0xa391a6, roughness: .65 });
  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  function part(root, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    root.add(mesh);
    return mesh;
  }
  function box(root, material, size, position) {
    const mesh = part(root, unitBox, material, ...position);
    mesh.scale.set(...size);
    return mesh;
  }
  function starShape(radius, inner, thickness) {
    const outline = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const angle = Math.PI / 2 + i * Math.PI / 5;
      const r = i % 2 ? inner : radius;
      const x = Math.cos(angle) * r, y = Math.sin(angle) * r;
      if (i === 0) outline.moveTo(x, y);
      else outline.lineTo(x, y);
    }
    outline.closePath();
    const geometry = new THREE.ExtrudeGeometry(outline, {
      depth: thickness, bevelEnabled: true, bevelThickness: .009, bevelSize: .009, bevelSegments: 2,
    });
    geometry.translate(0, 0, -thickness / 2);
    return geometry;
  }

  const emblem = new THREE.Group();
  emblem.name = '3D Group Logo';
  const logoMaterial = new THREE.MeshStandardMaterial({ roughness: .50, metalness: .20 });
  const badge = new THREE.CylinderGeometry(1, 1, .095, 32);
  const rear = part(emblem, badge, metal, 0, 0, 0);
  rear.rotation.x = Math.PI / 2;
  rear.scale.set(.70, 1, .46);
  const ring = part(emblem, new THREE.TorusGeometry(.63, .025, 8, 44), gold, 0, 0, .06);
  ring.scale.y = .64;
  const starEmblem = starShape(.20, .092, .09);
  for (const [x, y, scale] of [[-.34,-.035,.87],[0,.055,1.38],[.34,-.035,.87]]) {
    part(emblem, starEmblem, logoMaterial, x, y, .105).scale.setScalar(scale);
  }

  const smallStar = starShape(.108, .049, .019);
  const panels = [0, 1].map(index => {
    const object = new THREE.Group();
    object.name = `LED Panel ${index + 1}`;
    box(object, metal, [1.34,.83,.115], [0,0,0]);
    const screen = new THREE.MeshStandardMaterial({ color: 0x292739, roughness: .82 });
    box(object, screen, [1.21,.71,.030], [0,0,.061]);
    const colors = panelColors.map(color => new THREE.MeshBasicMaterial({ color }));
    const bars = new THREE.Group(), stars = new THREE.Group(), wave = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      box(bars, colors[i % colors.length], [.108,.32,.020], [(i - 3) * .157,-.12,.09]);
    }
    for (const [x, y, scale] of [[-.34,-.06,.75],[0,.08,1.19],[.32,-.055,.82]]) {
      part(stars, smallStar, colors[index + 1], x, y, .09).scale.setScalar(scale);
    }
    for (let i = 0; i < 11; i++) {
      box(wave, colors[(i + 1) % colors.length], [.065,.065,.020], [(i - 5) * .100,0,.09]);
    }
    object.add(bars, stars, wave);
    return { object, views: [bars, stars, wave], mode: 0 };
  });

  const hangingGeometry = starShape(.233, .105, .076);
  const stars = [0, 1].map(index => {
    const object = new THREE.Group();
    object.name = `Hanging Star ${index + 1}`;
    const swivel = new THREE.Group();
    swivel.name = 'Star swivel';
    swivel.position.y = -.53;
    box(object, cable, [.022,.31,.022], [0,-.155,0]);
    box(object, metal, [.115,.062,.105], [0,.01,0]);
    part(swivel, hangingGeometry, gold, 0, 0, 0);
    const charm = part(swivel, smallStar, new THREE.MeshStandardMaterial({
      color: panelColors[index + 1], roughness: .57,
    }), 0, 0, .048);
    charm.scale.setScalar(.72);
    object.add(swivel);
    return { object, swivel, step: 0, spin: null };
  });

  const displays = { logo: [[0, 2.62, -2.57]], panel: [[-2.95,1.62,-2.46],[2.95,1.62,-2.46]],
    star: [[-2.12,3.10,-1.09],[2.12,3.10,-1.09]] };
  const byKind = { logo: [], panel: [], star: [] };
  function targetFor(object, kind, index) {
    const support = kind === 'star' ? rail : backdrop;
    const choices = displays[kind];
    function availableSlots() {
      return choices.filter(([x]) => byKind[kind].every(entry =>
        entry.object === object || !entry.object.visible || entry.object.position.x !== x));
    }
    function snap(point) {
      const best = availableSlots().reduce((nearest, slot) =>
        !nearest || Math.abs(point.x - slot[0]) < Math.abs(point.x - nearest[0]) ? slot : nearest, null);
      return best ? point.fromArray(best) : null;
    }
    object.position.fromArray(choices[index]);
    object.visible = false;
    scene.add(object);
    const entry = {
      id: `concert-decor-${kind}-${index + 1}`, sceneId, object, dragSurface: support,
      silent: true, constrainPosition: snap,
    };
    byKind[kind].push(entry);
    return entry;
  }

  const logo = targetFor(emblem, 'logo', 0);
  const ledTargets = panels.map(({ object }, index) => targetFor(object, 'panel', index));
  const starTargets = stars.map(({ object }, index) => targetFor(object, 'star', index));
  const dragTargets = [logo, ...ledTargets, ...starTargets];
  const dropZones = [
    { id: 'concert-decor-backdrop', object: backdrop, accepts: target => target === logo || ledTargets.includes(target) },
    { id: 'concert-decor-rail', object: rail, accepts: target => starTargets.includes(target) },
  ].map(zone => ({
    ...zone, sceneId,
    onDrop(target, { point }) {
      const result = target.constrainPosition(point);
      if (!result) return false;
      target.object.position.copy(result);
      cue('decorPlace');
      return true;
    },
  }));

  let logoMode = 0, clock = 0;
  function applyLogo(mode) {
    logoMode = mode;
    logoMaterial.color.setHex(logoColors[mode]);
    logoMaterial.emissive.setHex(logoColors[mode]);
    logoMaterial.emissiveIntensity = mode ? .44 : 0;
  }
  function applyPanel(panel, mode) {
    panel.mode = mode;
    panel.views.forEach((view, index) => { view.visible = index === mode; });
  }
  applyLogo(0);
  for (const panel of panels) applyPanel(panel, 0);

  function tap(target, callback) {
    return {
      id: `interact-${target.id}`, sceneId, object: target.object, silent: true,
      onTap() { callback(); return true; },
    };
  }
  const tapTargets = [
    tap(logo, () => {
      applyLogo((logoMode + 1) % logoColors.length);
      cue('logoMode');
    }),
    ...ledTargets.map((target, index) => tap(target, () => {
      const panel = panels[index];
      applyPanel(panel, (panel.mode + 1) % panel.views.length);
      cue('ledMode');
    })),
    ...starTargets.map((target, index) => tap(target, () => {
      const star = stars[index];
      star.step = (star.step + 1) % 6;
      const from = star.swivel.rotation.y;
      const end = star.step * starStep;
      const remaining = ((end - from) % tau + tau) % tau;
      star.spin = { from, distance: tau + remaining, progress: 0 };
      cue('starSpin');
    })),
  ];

  function validMode(value, count) {
    return Number.isInteger(value) && value >= 0 && value < count ? value : 0;
  }
  return {
    dragTargets, dropZones, tapTargets, order: dragTargets.map(target => target.id),
    captureState: () => ({ logo: logoMode, panels: panels.map(panel => panel.mode), stars: stars.map(star => star.step) }),
    restoreState(state) {
      applyLogo(validMode(state?.logo, logoColors.length));
      panels.forEach((panel, i) => applyPanel(panel, validMode(state?.panels?.[i], panel.views.length)));
      stars.forEach((star, i) => {
        star.step = validMode(state?.stars?.[i], 6);
        star.swivel.rotation.y = star.step * starStep;
        star.spin = null;
      });
    },
    update(dt, powered) {
      const reduced = reducedMotion?.();
      if (!reduced) clock += dt;
      for (const [index, panel] of panels.entries()) {
        if (!panel.object.visible) continue;
        const beat = powered && !reduced ? clock / showMusic.beat * Math.PI * 2 : 0;
        if (panel.mode === 0) {
          panel.views[0].children.forEach((bar, i) => {
            const height = .14 + .35 * (1 + Math.sin(beat * (.45 + i * .055) + i * 1.23 + index)) / 2;
            bar.scale.y = height;
            bar.position.y = -.27 + height / 2;
          });
        } else if (panel.mode === 2) {
          panel.views[2].children.forEach((point, i) => {
            point.position.y = .145 * Math.sin(i * .63 + (reduced ? 0 : clock * 1.55) + index);
          });
        }
      }
      for (const star of stars) {
        const spin = star.spin;
        if (!spin) continue;
        spin.progress = reduced ? 1 : Math.min(1, spin.progress + dt / 1.24);
        const eased = 1 - (1 - spin.progress) ** 3;
        star.swivel.rotation.y = spin.from + spin.distance * eased;
        if (spin.progress === 1) {
          star.swivel.rotation.y = star.step * starStep;
          star.spin = null;
        }
      }
    },
  };
}
