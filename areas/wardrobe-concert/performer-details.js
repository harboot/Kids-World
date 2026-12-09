import { facets, sweep } from '../../core/humanoid/geometry.js';

function sculptHair({ shaped, rounded, mesh, config, palette }, material, headwear) {
  const { style } = config.hair;
  const capped = headwear === 'cap';
  const crownRows = [
    [.111,.113,.078,-.039], [.151,.128,.108,-.012], [.188,.130,.113,-.009],
    [.226,.112,.101,-.006], [.253,.079,.081,-.007], [.269,.042,.054,-.009],
  ];
  if (capped) {
    for (const row of crownRows) if (row[0] > .218) row[0] = .218 + (row[0] - .218) * .24;
  }
  shaped('head', 'sculpted hair crown', crownRows, 'hair', undefined, 36);
  const strands = facets();
  const headScale = config.body.headSize;
  const lock = (path, color = palette.hair) =>
    sweep(strands, path.map(([x, y, z, w, d]) =>
      [[x * headScale, y * headScale, z * headScale], w * headScale, d * headScale]), color, 18);
  const light = palette.hairLight;

  // Layer brushed locks over the crown, with tapered tips clear of the eyes.
  if (!capped) {
    lock([[.048,.254,.047,.030,.023],[.015,.243,.086,.041,.024],[-.045,.216,.103,.033,.022],
      [-.095,.182,.091,.022,.017],[-.120,.155,.063,.005,.006]], light);
    lock([[.057,.246,.053,.026,.021],[.084,.218,.087,.036,.025],[.107,.178,.077,.029,.024],
      [.119,.126,.050,.020,.018],[.115,.101,.037,.004,.005]]);
    lock([[.026,.259,.029,.021,.020],[-.044,.247,.055,.037,.025],[-.085,.228,.073,.033,.028],
      [-.117,.199,.049,.019,.015],[-.129,.163,.023,.005,.004]]);
  }

  if (style === 'long') {
    for (const side of [-1, 1]) {
      lock([[side*.089,.196,-.044,.043,.051],[side*.115,.106,-.053,.039,.051],
        [side*.115,.004,-.071,.046,.055],[side*.097,-.100,-.075,.038,.058],
        [side*.113,-.185,-.082,.007,.013]]);
      lock([[side*.111,.146,-.011,.025,.029],[side*.130,.068,-.026,.024,.034],
        [side*.124,-.027,-.035,.030,.029],[side*.143,-.112,-.048,.022,.030],
        [side*.153,-.151,-.061,.006,.009]], light);
      lock([[side*.061,.157,-.088,.036,.041],[side*.069,.040,-.112,.052,.039],
        [side*.065,-.101,-.123,.047,.037],[side*.041,-.178,-.115,.014,.015]]);
    }
  } else if (style === 'ponytail') {
    rounded('head', 'gold', [0,.166,-.127], [.044,.035,.043], [0,0,.14], 'ponytail clasp');
    lock([[0,.165,-.144,.030,.031],[.000,.137,-.195,.052,.047],[.025,.065,-.225,.054,.044],
      [.051,-.019,-.225,.040,.037],[.040,-.111,-.213,.010,.009]]);
    lock([[.017,.156,-.158,.023,.021],[.040,.115,-.199,.030,.043],[.060,.054,-.226,.030,.038],
      [.076,-.009,-.220,.023,.024],[.060,-.061,-.208,.003,.006]], light);
  } else if (capped) {
    for (const side of [-1, 1]) {
      lock([[side*.105,.194,-.023,.021,.031],[side*.120,.144,-.016,.023,.025],
        [side*.119,.103,-.003,.007,.009]], light);
    }
  } else {
    for (const side of [-1, 1]) {
      rounded('head', 'hair', [side*.046,.239,-.100], [.064,.068,.072], [.28,0,side*.27], 'rolled bun');
      lock([[side*.008,.260,-.103,.021,.026],[side*.057,.290,-.109,.029,.027],
        [side*.091,.257,-.124,.025,.025],[side*.068,.213,-.139,.005,.008]], light);
    }
  }
  mesh('head', strands.finish(), material, { name: 'layered brushed hair' });
}

function buildOpenJacket(THREE, { shaped, mesh, config }, top) {
  const white = new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: .83 });
  const binding = new THREE.MeshStandardMaterial({ color: top.trimColor, roughness: .7 });
  const seam = new THREE.MeshStandardMaterial({ color: 0xeac995, roughness: .49, metalness: .25 });
  // The tee replaces the upper torso surface. The only exposed skin mesh is
  // below it, with a narrow overlap tucked inside the hem at the spine pivot.
  shaped('spine', 'Fitted midriff', [
    [-.066,.190,.098],[-.045,.187,.102],[.005,.174,.109],
    [.052,.171,.111],[.091,.182,.115],[.142,.179,.110],
  ], 'skin', undefined, 32);
  if (config.clothing.bottom.style !== 'underwear') {
    shaped('hips', 'Tailored waistband', [
      [.084,.169,.107],[.104,.169,.110],[.132,.162,.109],[.145,.154,.104],
    ], 'seam', undefined, 28);
  }
  const teeRows = [
    [-.065,.179,.116,.017],[-.051,.183,.120,.018],[.012,.192,.130,.028],
    [.074,.210,.139,.033],[.121,.212,.136,.029],[.160,.198,.114,.017],
    [.202,.148,.089,.004],[.228,.087,.072,0],
  ];
  const tee = shaped('chest', 'White crop tee', teeRows, white, undefined, 40);
  shaped('chest', 'Tee ribbed neckline', [
    [.218,.098,.079],[.228,.091,.076],[.237,.080,.070],
  ], white, undefined, 32);
  const scale = tee.scale.toArray();
  const rows = [
    [-.083,.193,.137,.017],[-.067,.195,.140,.018],[.009,.212,.153,.030],
    [.073,.232,.161,.035],[.124,.244,.158,.031],[.161,.235,.138,.020],
    [.207,.163,.112,.006],[.234,.099,.093,0],
  ];
  function surfacePoint([y, width, depth, z], angle) {
    return new THREE.Vector3(Math.sin(angle)*width, y, z + Math.cos(angle)*depth);
  }
  const positions = [], indices = [], steps = 40;
  for (const row of rows) {
    for (let segment = 0; segment <= steps; segment++) {
      positions.push(...surfacePoint(row, .61 + segment / steps * (Math.PI * 2 - 1.22)).toArray());
    }
  }
  const stride = steps + 1;
  for (let row = 0; row < rows.length - 1; row++) {
    for (let column = 0; column < steps; column++) {
      const a = row * stride + column;
      indices.push(a,a+1,a+stride,a+1,a+stride+1,a+stride);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const shell = new THREE.MeshStandardMaterial({ color: top.color, roughness: .68, side: THREE.DoubleSide });
  mesh('chest', geometry, shell, { name: 'Open jacket shell', scale });
  function piping(points, radius, material, name) {
    const path = new THREE.CatmullRomCurve3(points);
    mesh('chest', new THREE.TubeGeometry(path, 28, radius, 7), material, { name, scale });
  }
  for (const side of [-1,1]) {
    piping(rows.map(row => surfacePoint(row, side * .616)), .008, binding, 'Jacket opening binding');
    piping(rows.slice(1,6).map(row => surfacePoint(row, side * .66).add(new THREE.Vector3(0,0,.004))),
      .0033, seam, 'Zipper teeth');
  }
  const hem = Array.from({ length: 21 }, (_, index) =>
    surfacePoint(rows[0], .61 + index / 20 * (Math.PI * 2 - 1.22)));
  piping(hem, .010, binding, 'Ribbed jacket hem');

  const chain = [[-.064,.198,.088],[-.043,.181,.116],[0,.163,.134],[.043,.181,.116],[.064,.198,.088]]
    .map(point => new THREE.Vector3(...point));
  piping(chain, .0034, seam, 'Fine stage necklace');
  mesh('chest', new THREE.OctahedronGeometry(.014), seam, {
    name: 'Necklace pendant', position: scale.map((value,index) => value * [0,.152,.140][index]), scale,
  });
}

export function performerHooks(THREE, top, headwear, openJacket) {
  return {
    material(role, color) {
      if (role === 'darkRust') {
        return new THREE.MeshStandardMaterial({
          color: new THREE.Color(top.color).multiplyScalar(.71),
          flatShading: true, roughness: .78,
        });
      }
      if (['skin', 'warm', 'innerEar'].includes(role)) {
        return new THREE.MeshStandardMaterial({ color, roughness: .83 });
      }
    },
    parts: {
      hair(context) {
        // Builder owns custom geometry and material, alongside the other rig meshes.
        const material = new THREE.MeshStandardMaterial({
          vertexColors: true, flatShading: true, roughness: .69,
        });
        sculptHair(context, material, headwear);
      },
      head(context, buildDefault) {
        const { rounded, shaped, config } = context;
        // Preserve the shared facial proportions while softening the profile.
        context.shaped = (joint, name, rows, material, position, segments) =>
          shaped(joint, name, rows, material, position, name === 'face' ? 28 : segments);
        try { buildDefault(); } finally { context.shaped = shaped; }
        const { earSize, eyeSpacing, eyeSize } = config.face;
        for (const side of [-1, 1]) {
          rounded('head', 'gold', [side * .139,.058,.014], [.012*earSize,.013*earSize,.009],
            undefined, 'earring stud');
          rounded('head', 'cream', [side * .142,.045,.013], [.008,.011,.008],
            [0,0,side*.14], 'earring drop');
          rounded('head', 'gold', [side * .142,.036,.012], [.005,.006,.006],
            undefined, 'earring bead');
          rounded('head', 'brow', [side * .050 * eyeSpacing,.126,.104], [.024*eyeSize,.0045,.007],
            [0,side*.22,side*.08], 'upper lash line');
        }
      },
      arm({ shaped, detail }, buildDefault, side) {
        buildDefault();
        if (!openJacket) return;
        const elbow = side + 'Elbow';
        shaped(elbow, 'Finished jacket cuff', [
          [-.213,.051,.050],[-.208,.055,.053],[-.183,.059,.055],[-.173,.056,.053],
        ], 'darkRust', undefined, 24);
        detail(elbow, 'gold', [0,-.193,.055], [.018,.020,.010]);
      },
      rightHand({ shaped, rounded, config }, buildDefault) {
        if (config.body.handPose !== 'grip') {
          buildDefault();
          return;
        }
        shaped('rightWrist', 'curved grip palm', [
          [-.102,.026,.026,-.004],[-.088,.043,.031,-.009],[-.045,.044,.030,-.008],[-.010,.032,.023,0],
        ], 'skin', undefined, 16);
        for (let finger = 0; finger < 4; finger++) {
          const y = -.092 + finger * .016;
          rounded('rightWrist', 'skin', [-.023,y,.023], [.024,.009,.019], [.09,.1,.08], 'curled finger');
          rounded('rightWrist', 'warm', [-.004,y,.043], [.017,.008,.012], [0,0,.08], 'finger pad');
        }
        rounded('rightWrist', 'warm', [.029,-.047,.032], [.014,.030,.018], [.46,0,.34], 'grip thumb');
      },
      torso(context, buildDefault) {
        if (openJacket) return buildOpenJacket(THREE, context, top);
        const { detail, config, rounded } = context;
        buildDefault();
        if (config.clothing.top.style === 'jacket') {
          // Follow the front contour with three zipper segments.
          detail('chest', 'gold', [0,.014,.166], [.009,.072,.009], [.43,0,0]);
          detail('chest', 'gold', [0,.074,.191], [.009,.053,.008], [.20,0,0]);
          detail('chest', 'gold', [0,.122,.179], [.009,.047,.008], [-.60,0,0]);
          rounded('chest', 'cream', [0,.124,.184], [.009,.013,.007], undefined, 'zipper pull');
        } else {
          rounded('chest', 'darkRust', [.075,.100,.180], [.032,.034,.007], [0,.32,-.12], 'embroidered patch');
          rounded('chest', 'cream', [.075,.100,.185], [.019,.022,.006], [0,.32,-.12], 'embroidered badge');
        }
      },
      hips({ detail, config }, buildDefault) {
        buildDefault();
        if (config.clothing.bottom.style === 'underwear') return;
        for (const side of [-1,1]) {
          detail('hips','seam',[side*.119,.054,.083],[.061,.009,.008],[0,side*.39,-side*.42]);
        }
        if (openJacket) detail('hips','gold',[0,.114,.111],[.020,.014,.007]);
      },
      leg({ shaped, config }, buildDefault, side) {
        buildDefault();
        if (config.clothing.bottom.style !== 'shorts') return;
        shaped(side + 'Hip', 'Shorts hem stitching', [
          [-.253,.089,.090],[-.249,.090,.091],[-.244,.090,.091],
        ], 'seam', undefined, 24);
      },
      foot({ detail, config }, buildDefault, side) {
        buildDefault();
        if (config.clothing.footwear.style === 'sandals') return;
        const ankle = side + 'Ankle';
        for (let lace = 0; lace < 3; lace++) {
          detail(ankle, 'sole', [0,.016-lace*.01,.079+lace*.023],
            [.076+lace*.006,.010,.012], [.50,0,lace%2 ? .10 : -.10]);
        }
        detail(ankle, 'sole', [0,-.052,-.052], [.066,.015,.025]);
      },
    },
  };
}
