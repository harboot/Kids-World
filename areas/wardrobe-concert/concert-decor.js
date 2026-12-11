import { showMusic } from './concert-audio.js';
import { createRailSlider } from './concert-rail.js';

const logoColors = [0x9b82c1, 0xf6c780, 0xeaa8bf, 0x9bd5cb, 0xaab9ef];
const panelColors = [0xa3b9e0, 0xc6a9da, 0x9fcac5, 0xe9bdac];
const tau = Math.PI * 2;
const starStep = Math.PI / 3;

export function createConcertDecor({ THREE, scene, reducedMotion }, sceneId, cue, stage) {
  const invisible = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  function surface(name, width, height, y, z) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), invisible);
    mesh.name = name;
    mesh.position.set(0, y, z);
    scene.add(mesh);
    return mesh;
  }
  // The hanging stars have their own rail, a little in front of the spotlight rail.
  const starRailZ = -.78, starRailY = 3.10;
  const rail = surface('Hanging star mounts', 9, .63, 3.08, starRailZ);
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
  const starRail = new THREE.Group();
  starRail.name = 'Hanging star rail';
  box(starRail, metal, [7.6, .05, .07], [0, starRailY + .06, starRailZ]);
  for (const x of [-3.4, 3.4]) box(starRail, metal, [.06, .06, .36], [x, starRailY + .06, starRailZ - .18]);
  scene.add(starRail);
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

  // The logo and LED panels stand on the stage floor on small frames.
  function standingFrame(root, legX, legHeight, baseWidth) {
    box(root, metal, [baseWidth, .04, .30], [0, .024, 0]);
    for (const x of legX) box(root, metal, [.07, legHeight, .07], [x, .044 + legHeight / 2, 0]);
  }
  const emblemRoot = new THREE.Group();
  emblemRoot.name = '3D Group Logo';
  const emblem = new THREE.Group();
  emblem.name = 'Logo emblem';
  emblem.position.y = 1.12;
  emblemRoot.add(emblem);
  standingFrame(emblemRoot, [0], .6, .9);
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
    const body = new THREE.Group();
    body.name = 'LED screen';
    body.position.y = .98;
    object.add(body);
    standingFrame(object, [-.46, .46], .52, 1.5);
    box(body, metal, [1.34,.83,.115], [0,0,0]);
    const screen = new THREE.MeshStandardMaterial({ color: 0x292739, roughness: .82 });
    box(body, screen, [1.21,.71,.030], [0,0,.061]);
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
    body.add(bars, stars, wave);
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

  const starSlide = createRailSlider({ min: -3.1, max: 3.1, gap: .62, y: starRailY, z: starRailZ, peers: () => stars });
  function railTarget(object, index) {
    object.position.set((index - .5) * 4.24, starRailY, starRailZ);
    object.visible = false;
    scene.add(object);
    const entry = { id: `concert-decor-star-${index + 1}`, sceneId, object, dragSurface: rail, silent: true };
    entry.constrainPosition = starSlide(entry);
    return entry;
  }
  function floorTarget(object, id, halfX, halfZ, x, z) {
    object.position.set(x, .004, z);
    object.visible = false;
    scene.add(object);
    return stage.item({ id, object, halfX, halfZ });
  }

  const logo = floorTarget(emblemRoot, 'concert-decor-logo-1', .48, .17, 0, -2.2);
  const ledTargets = panels.map(({ object }, index) =>
    floorTarget(object, `concert-decor-panel-${index + 1}`, .78, .17, (index ? 1 : -1) * 3.1, -2.2));
  const starTargets = stars.map(({ object }, index) => railTarget(object, index));
  const dragTargets = [logo, ...ledTargets, ...starTargets];
  const floorItems = [logo, ...ledTargets];
  const dropZones = [
    ...stage.zones('concert-decor-floor', target => floorItems.includes(target), () => cue('decorPlace')),
    {
      id: 'concert-decor-rail', sceneId, object: rail,
      accepts: target => starTargets.includes(target),
      onDrop(target, { point }) {
        const result = target.constrainPosition(point.clone());
        if (!result) return false;
        target.object.position.copy(result);
        cue('decorPlace');
        return true;
      },
    },
  ];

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
