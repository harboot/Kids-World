import { snowflake } from './palace.js';

export const thronePose = { x: 0, y: 3.73, z: -11.18, yaw: Math.PI };

export function buildDecorations(THREE, builder, reducedMotion, onThroneChanged, canInteract) {
  const { architecture, group, part, beam, solid, ice, materials } = builder;
  const { frost, pearl, blue, deep, glass, lilac, silver, light } = materials;

  const wallOrnaments = buildWallOrnaments(THREE, builder, reducedMotion, canInteract);

  const throne = group('Ice Throne', 0, 1.6, -11.36, architecture);
  part(throne, 'drum', deep, 0, 0.14, 0, 2.37, 0.28, 1.45);
  part(throne, 'box', glass, 0, 0.49, 0, 2.38, 0.62, 1.77);
  part(throne, 'box', frost, 0, 0.83, 0.08, 2.11, 0.18, 1.48);
  part(throne, 'gem', silver, 0, 2.71, -0.64, 0.76, 1.89, 0.31);
  snowflake(builder, throne, light, 0, 2.45, -0.31, 0.43);
  for (const side of [-1, 1]) {
    part(throne, 'gem', lilac, side * 0.79, 2.19, -0.69, 0.58, 1.64, 0.27);
    part(throne, 'gem', glass, side * 1.43, 1.77, -0.69, 0.58, 1.01, 0.29);
    part(throne, 'box', pearl, side * 1.12, 1.11, 0.16, 0.28, 0.31, 1.4);
    part(throne, 'gem', silver, side * 1.12, 1.32, 0.87, 0.24, 0.43, 0.23);
  }
  solid(0, -11.36, 4.45, 2.65, 5.93);
  let throneOccupied = false;
  const throneInteraction = {
    x: 0, z: -10.7, radius: 1.75, anchorY: 2.61, label: 'Sit on Ice Throne',
    reachable: player => player.z > -10.07 && Math.abs(player.x) < 1.65 && player.y >= 3,
    act({ sit }) {
      sit(thronePose, 'Stand up', () => setThroneOccupied(false));
      setThroneOccupied(true);
    },
  };

  const fountain = group('Frozen fountain', 11.0, 0, -5.75, architecture);
  part(fountain, 'drum', blue, 0, 0.28, 0, 1.98, 0.56, 1.98);
  part(fountain, 'drum', frost, 0, 0.55, 0, 2.06, 0.18, 2.06);
  part(fountain, 'drum', glass, 0, 0.65, 0, 1.79, 0.056, 1.79);
  part(fountain, 'gem', silver, 0, 1.42, 0, 0.6, 1.06, 0.6);
  const droplets = group('Fountain ice droplets', 11.0, 0, -5.75);
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    const x = Math.cos(angle);
    const z = Math.sin(angle);
    beam(fountain, pearl, [x * 0.44, 1.67, z * 0.44], [x * 1.43, 0.72, z * 1.43], 0.063);
    part(droplets, 'gem', light, x, 1.15, z, 0.1, 0.16, 0.1);
  }
  solid(11.0, -5.75, 3.54, 3.54, 1.9);

  for (const [x, z, rotation] of [[-7.75, 5.55, -0.7], [11.65, -8.6, -1.6]]) {
    const sculpture = group('Ice bird sculpture', x, 0, z, architecture);
    sculpture.rotation.y = rotation;
    part(sculpture, 'drum', deep, 0, 0.18, 0, 0.9, 0.36, 0.9);
    part(sculpture, 'gem', glass, 0, 0.99, 0, 0.52, 0.53, 0.77);
    beam(sculpture, pearl, [0, 1.05, 0.22], [0, 1.87, 0.64], 0.24);
    part(sculpture, 'ball', frost, 0, 1.92, 0.69, 0.23, 0.26, 0.28);
    part(sculpture, 'gem', lilac, 0, 1.9, 0.93, 0.15, 0.11, 0.24);
    for (const side of [-1, 1]) {
      part(sculpture, 'gem', silver, side * 0.37, 1.34, -0.18, 0.26, 0.81, 0.71).rotation.z = side * -0.57;
    }
    solid(x, z, 1.68, 1.78, 2.06);
  }

  const hangingHeight = 7;
  const drop = 0.85;
  const travelDuration = 2.2;
  const chandelier = group('Crystal chandelier', 0, hangingHeight, 0.05);
  const chandelierGlow = ice(0x77a5c2, 0x24455c);
  const rings = part(chandelier, 'drum', deep, 0, -0.35, 0, 1.83, 0.13, 1.83);
  rings.rotation.y = Math.PI / 8;
  part(chandelier, 'drum', chandelierGlow, 0, -0.23, 0, 1.78, 0.13, 1.78);
  part(chandelier, 'gem', chandelierGlow, 0, -1.15, 0, 0.56, 1.34, 0.56);
  const hanger = beam(chandelier, glass, [0, -0.17, 0], [0, 4.72, 0], 0.16);
  const hangerLength = hanger.scale.y;
  const hangerCenter = hanger.position.y;
  for (let i = 0; i < 8; i++) {
    const angle = (i + 0.5) * Math.PI / 4;
    const x = 1.72 * Math.cos(angle);
    const z = 1.72 * Math.sin(angle);
    beam(chandelier, pearl, [x, -0.18, z], [0, 1.48, 0], 0.10);
    part(chandelier, 'gem', chandelierGlow, x, -0.75, z, 0.2, 0.73 + (i % 2) * 0.25, 0.2);
    part(chandelier, 'gem', frost, x * 0.75, -0.73, z * 0.75, 0.1, 0.48, 0.1);
  }
  const chandelierLight = new THREE.PointLight(0xc9efff, 0, 15, 2);
  chandelierLight.name = 'Chandelier light';
  chandelierLight.position.y = -1.75;
  chandelier.add(chandelierLight);
  let travel = 0;

  function poseChandelier(dt, still) {
    const target = Number(throneOccupied);
    const step = dt / travelDuration;
    if (still) travel = target;
    else if (throneOccupied) travel = Math.min(1, travel + step);
    else travel = Math.max(0, travel - step);
    const glow = THREE.MathUtils.smoothstep(travel, 0, 1);
    const offset = drop * glow;
    chandelier.position.y = hangingHeight - offset;
    hanger.scale.y = hangerLength + offset;
    hanger.position.y = hangerCenter + offset / 2;
    chandelierGlow.color.setRGB(0.18 + glow * 0.47, 0.36 + glow * 0.48, 0.49 + glow * 0.5);
    chandelierGlow.emissiveIntensity = glow * 2.3;
    chandelierLight.intensity = glow * 64;
  }

  function setThroneOccupied(occupied) {
    throneOccupied = occupied;
    poseChandelier(0, reducedMotion());
    onThroneChanged(occupied);
  }

  function resetChandelier() {
    throneOccupied = false;
    poseChandelier(0, true);
  }

  const aurora = buildAurora(THREE, group);
  resetChandelier();
  return { throneInteraction, droplets, aurora, poseChandelier, resetChandelier, wallOrnaments };
}

function buildWallOrnaments(THREE, builder, reducedMotion, canInteract) {
  const { architecture, group, part, beam, ice, materials } = builder;
  const { deep, glass, pearl } = materials;
  const crestSite = { x: 0, y: 3.42, z: 13.62 };
  const backing = group('Winter crest relief', crestSite.x, crestSite.y, crestSite.z, architecture);
  const dial = group('Winter crest dial', crestSite.x, crestSite.y, crestSite.z);
  backing.rotation.y = dial.rotation.y = Math.PI;
  const ornamentLight = ice(0x629cc1, 0x74d9ff);
  const dim = new THREE.Color(0x629cc1);
  const bright = new THREE.Color(0xb0ecff);

  part(backing, 'drum', deep, 0, 0, 0, 1.80, 0.18, 1.80).rotation.x = Math.PI / 2;
  part(dial, 'drum', glass, 0, 0, 0.125, 1.59, 0.13, 1.59).rotation.x = Math.PI / 2;
  snowflake(builder, dial, ornamentLight, 0, 0, 0.222, 1.16);
  part(dial, 'gem', pearl, 0, 1.42, 0.234, 0.095, 0.14, 0.038);

  for (const side of [-1, 1]) {
    part(backing, 'gem', ornamentLight, side * 1.95, 0, 0.082, 0.23, 0.38, 0.13);
    for (const [distance, height, size] of [[3.65, 3.42, 0.83], [6.14, 3.75, 0.73], [8.7, 3.42, 0.85]]) {
      const medallion = group('Winter wall ornament', side * distance, height, crestSite.z, architecture);
      medallion.rotation.y = Math.PI;
      part(medallion, 'drum', deep, 0, 0, 0.035, size, 0.13, size).rotation.x = Math.PI / 2;
      part(medallion, 'drum', glass, 0, 0, 0.118, size * 0.89, 0.085, size * 0.89).rotation.x = Math.PI / 2;
      snowflake(builder, medallion, ornamentLight, 0, 0, 0.185, size * 0.68);
      for (const edge of [-1, 1]) {
        part(medallion, 'gem', ornamentLight, 0, edge * (size + 0.26), 0.103, 0.115, 0.18, 0.065);
      }
    }

    for (const [inner, outer, height] of [[2.48, 9.86, 2.02], [2.48, 9.86, 4.95]]) {
      beam(backing, pearl, [inner * side, height - crestSite.y, 0.025],
        [outer * side, height - crestSite.y, 0.025], 0.045);
      for (const distance of [2.55, 4.78, 7.42, 9.81]) {
        part(backing, 'gem', ornamentLight, distance * side, height - crestSite.y, 0.078, 0.11, 0.13, 0.049);
      }
    }
  }

  let lit = false;
  let travel = 0;

  function pose() {
    const eased = THREE.MathUtils.smoothstep(travel, 0, 1);
    dial.rotation.z = eased * Math.PI / 2;
    ornamentLight.color.copy(dim).lerp(bright, eased);
    ornamentLight.emissiveIntensity = eased * 1.85;
  }

  pose();
  return {
    interaction: {
      x: crestSite.x, z: crestSite.z, anchorY: crestSite.y, radius: 3.15, requiresView: true,
      get label() { return lit ? 'Turn crest to switch lights off' : 'Turn crest to light the wall'; },
      reachable: player => player.y < 2.65 && player.z < crestSite.z,
      get active() { return canInteract(); },
      act() {
        if (!this.active) return;
        lit = !lit;
        if (reducedMotion()) {
          travel = Number(lit);
          pose();
        }
      },
    },
    update(dt) {
      const target = Number(lit);
      if (travel === target) return;
      const step = dt / 0.62;
      travel = reducedMotion() ? target : lit ? Math.min(target, travel + step) : Math.max(target, travel - step);
      pose();
    },
    reset() {
      lit = false;
      travel = 0;
      pose();
    },
  };
}

function buildAurora(THREE, group) {
  const aurora = group('Ceiling aurora', 0, 7.8, -5.8);
  const positions = [];
  const colors = [];
  const indices = [];
  const color = new THREE.Color();
  for (let i = 0; i <= 28; i++) {
    const x = (i - 14) * 0.65;
    const z = Math.sin(i * 0.25) * 1.45;
    const y = Math.sin(i * 0.41) * 0.47;
    positions.push(x, y, z, x, y + 0.22 + 0.68 * Math.sin(i * Math.PI / 28), z + 0.43);
    color.setHSL(0.43 + i / 28 * 0.33, 0.74, 0.69);
    colors.push(color.r, color.g, color.b, color.r * 0.38, color.g * 0.49, color.b * 0.53);
    const j = i * 2;
    if (i > 0) indices.push(j - 2, j - 1, j, j, j - 1, j + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  const material = new THREE.MeshBasicMaterial({
    vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const ribbon = new THREE.Mesh(geometry, material);
  aurora.add(ribbon);
  aurora.visible = false;
  return aurora;
}
