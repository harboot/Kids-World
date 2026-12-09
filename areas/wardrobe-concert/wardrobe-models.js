import { loftGeometry } from '../../core/humanoid/geometry.js';

function roundedShape(THREE, w, h, radius) {
  const shape = new THREE.Shape();
  const x = w / 2, y = h / 2, r = radius;
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y);
  shape.quadraticCurveTo(x, -y, x, -y + r);
  shape.lineTo(x, y - r);
  shape.quadraticCurveTo(x, y, x - r, y);
  shape.lineTo(-x + r, y);
  shape.quadraticCurveTo(-x, y, -x, y - r);
  shape.lineTo(-x, -y + r);
  shape.quadraticCurveTo(-x, -y, -x + r, -y);
  return shape;
}

function pleatedFabric(THREE, top, hem, length, segments = 32) {
  const positions = [], indices = [];
  for (const [height, radius, fold] of [[-length, hem, .12], [-length*.61, hem*.88, .10], [0, top, .02]]) {
    for (let point = 0; point < segments; point++) {
      const angle = point * 2 * Math.PI / segments;
      const r = radius * (1 + (point % 2 ? -fold : fold));
      positions.push(Math.cos(angle)*r, height, Math.sin(angle)*r*.53);
    }
  }
  for (let ring = 0; ring < 2; ring++) {
    for (let point = 0; point < segments; point++) {
      const a = ring*segments + point;
      const b = ring*segments + (point + 1)%segments;
      indices.push(a, a+segments, b, b, a+segments, b+segments);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// The same detailed accessories are displayed in the cabinet and mounted on the rig.
export function itemModel(THREE, { style, name, color, trimColor }) {
  const model = new THREE.Group();
  model.name = name;
  const cloth = new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: .75, side: THREE.DoubleSide });
  const trim = new THREE.MeshStandardMaterial({ color: trimColor, flatShading: true, roughness: .65 });
  function mesh(geometry, x, y, z, material = cloth) {
    const piece = new THREE.Mesh(geometry, material);
    piece.position.set(x, y, z);
    model.add(piece);
    return piece;
  }
  function bead(x, y, z, width, height, depth, material = trim) {
    const piece = mesh(new THREE.SphereGeometry(1, 10, 7), x, y, z, material);
    piece.scale.set(width, height, depth);
    return piece;
  }
  function plate(shape, depth, bevel, x, y, z, material = cloth) {
    return mesh(new THREE.ExtrudeGeometry(shape, {
      depth, curveSegments: 10, bevelEnabled: true, bevelSegments: 3, bevelSize: bevel, bevelThickness: bevel,
    }), x, y, z - depth / 2, material);
  }
  function roundedPlate(w, h, radius, depth, bevel, x, y, z, material) {
    return plate(roundedShape(THREE, w, h, radius), depth, bevel, x, y, z, material);
  }
  function pipe(points, radius, material = trim) {
    const path = new THREE.CatmullRomCurve3(points.map(values => new THREE.Vector3(...values)));
    return mesh(new THREE.TubeGeometry(path, 24, radius, 9), 0, 0, 0, material);
  }
  function band(rows, x = 0, y = 0, z = 0, material = cloth) {
    return mesh(loftGeometry(rows, 28), x, y, z, material);
  }

  switch (style) {
    case 'bow': {
      const loop = new THREE.Shape();
      loop.moveTo(0, 0);
      loop.bezierCurveTo(.044,.038,.095,.071,.122,.042);
      loop.bezierCurveTo(.133,.008,.121,-.045,.097,-.040);
      loop.bezierCurveTo(.061,-.035,.039,-.017,0,0);
      for (const side of [-1, 1]) {
        plate(loop, .022, .008, 0, 0, 0).scale.x = side;
        pipe([[side*.016,0,.017],[side*.049,.012,.025],[side*.096,.031,.022]], .0036);
      }
      bead(0, 0, .016, .022, .022, .020);
      bead(0, 0, .034, .010, .010, .007, cloth);
      break;
    }
    case 'hair-tie':
      mesh(new THREE.TorusGeometry(.032, .008, 8, 24), 0, 0, 0);
      for (let petal = 0; petal < 5; petal++) {
        const angle = petal * Math.PI * 2 / 5;
        bead(Math.cos(angle)*.027, Math.sin(angle)*.027, .016, .024, .020, .012, cloth);
      }
      bead(0,0,.031,.016,.016,.009);
      break;
    case 'tiara': {
      const crown = new THREE.Shape();
      crown.moveTo(-.123,-.024);
      crown.quadraticCurveTo(0,-.058,.123,-.024);
      crown.lineTo(.108,.034);
      crown.lineTo(.044,.013);
      crown.lineTo(0,.074);
      crown.lineTo(-.044,.013);
      crown.lineTo(-.108,.034);
      crown.closePath();
      const bandMesh = plate(crown,.015,.005,0,0,0);
      const vertices = bandMesh.geometry.attributes.position;
      for (let i = 0; i < vertices.count; i++) {
        vertices.setZ(i, vertices.getZ(i) - 2.5 * vertices.getX(i) ** 2);
      }
      bandMesh.geometry.computeVertexNormals();
      for (const x of [-.074,0,.074]) {
        const gem = mesh(new THREE.OctahedronGeometry(x ? .015 : .023), x, x ? -.006 : .028, .016 - 2.5 * x * x, trim);
        gem.scale.z = .56;
      }
      break;
    }
    case 'cap': {
      mesh(new THREE.SphereGeometry(.113, 20, 8, 0, Math.PI*2, 0, Math.PI/2), 0, 0, -.01);
      band([[-.009,.112,.105],[.006,.114,.108]], 0, 0, -.01, trim);
      const brim = new THREE.Shape();
      brim.moveTo(-.103,.005);
      brim.quadraticCurveTo(0,-.041,.103,.005);
      brim.quadraticCurveTo(.094,.105,0,.108);
      brim.quadraticCurveTo(-.094,.105,-.103,.005);
      plate(brim, .014, .006, 0, -.005, .035).rotation.x = Math.PI / 2;
      for (const x of [-.073,.073]) {
        pipe([[x,.034,.072],[x*.66,.081,.057],[x*.18,.11,.010]], .0026);
      }
      bead(0,.113,-.01,.012,.006,.012);
      break;
    }
    case 'bag':
      roundedPlate(.162,.115,.026,.057,.009,0,-.135,0);
      roundedPlate(.145,.055,.020,.015,.005,0,-.108,.032,trim);
      pipe([[-.058,-.084,0],[-.043,-.019,0],[0,.006,0],[.043,-.019,0],[.058,-.084,0]], .009);
      pipe([[-.068,-.155,.031],[-.052,-.186,.031],[.052,-.186,.031],[.068,-.155,.031]], .003);
      bead(0,-.126,.047,.015,.014,.006,cloth);
      for (const x of [-.055,.055]) {
        bead(x,-.095,.033,.010,.012,.007);
        pipe([[x,-.098,.039],[x*.98,-.123,.039],[x*.95,-.152,.036]],.0022);
      }
      break;
    case 'wand': {
      band([[-.063,.009,.009],[-.055,.014,.014],[.107,.012,.012],[.152,.008,.008]]);
      for (const y of [-.054,-.030,.096,.128]) {
        band([[-.005,.014,.014],[.005,.014,.014]],0,y,0,trim);
      }
      const star = new THREE.Shape();
      for (let point = 0; point < 10; point++) {
        const angle = Math.PI/2 + point*Math.PI/5;
        const radius = point%2 === 0 ? .069 : .032;
        const x = Math.cos(angle)*radius, y = Math.sin(angle)*radius;
        if (point === 0) star.moveTo(x,y);
        else star.lineTo(x,y);
      }
      star.closePath();
      plate(star,.019,.004,0,.198,0,trim);
      mesh(new THREE.IcosahedronGeometry(.023, 2),0,.198,.019);
      for (const y of [-.044,-.038,-.018]) {
        band([[-.0015,.0145,.0145],[.0015,.0145,.0145]],0,y,0,trim);
      }
      break;
    }
    case 'racket': {
      band([[-.055,.013,.013],[.036,.011,.011],[.082,.009,.008]]);
      band([[-.059,.014,.014],[-.049,.014,.014]],0,0,0,trim);
      mesh(new THREE.TorusGeometry(.073,.008,8,28),0,.157,0).scale.y = 1.24;
      for (const x of [-.04,-.02,0,.02,.04]) {
        const half = .087 * Math.sqrt(1 - (x/.073)**2);
        mesh(new THREE.BoxGeometry(.0025,2*half,.0025),x,.157,0,trim);
      }
      for (const y of [-.060,-.036,-.012,.012,.036,.060]) {
        const half = .071 * Math.sqrt(1 - (y/.090)**2);
        mesh(new THREE.BoxGeometry(2*half,.0025,.0025),0,.157+y,.0015,trim);
      }
      break;
    }
    case 'umbrella':
      band([[-.032,.008,.008],[.329,.008,.008]],0,0,0,trim);
      mesh(pleatedFabric(THREE,.010,.052,.245),0,.323,0).scale.z = 1.7;
      band([[-.009,.030,.023],[.009,.030,.023]],0,.151,0,trim);
      pipe([[0,.033,0],[0,-.033,0],[.027,-.047,0],[.047,-.027,0]],.010,cloth);
      bead(0,.332,0,.010,.012,.010);
      break;
    case 'sandals':
      for (const x of [-.067,.067]) {
        band([[-.064,.043,.080,.023],[-.059,.052,.090,.025],[-.039,.051,.089,.025]],x,0,0,trim);
        for (const z of [.016,.075]) {
          pipe([[x-.042,-.041,z],[x-.027,-.014,z],[x+.025,-.014,z],[x+.043,-.041,z]],.010,cloth);
        }
        bead(x+.035,-.020,.020,.012,.008,.010);
      }
      break;
    case 'shoes':
    case 'boots':
      for (const x of [-.068,.068]) {
        band([[-.064,.043,.078,.024],[-.058,.054,.092,.026],[-.039,.054,.092,.026]],x,0,0,trim);
        band([[-.040,.050,.089,.026],[-.015,.052,.081,.023],[.013,.045,.066,.010],
          [.043,.036,.039,-.012]],x);
        pipe([[x-.046,-.043,.066],[x,-.043,.114],[x+.046,-.043,.066]],.0032);
        if (style === 'boots') {
          band([[.019,.038,.043,-.012],[.074,.039,.045,-.014],[.116,.043,.046,-.014]],x);
          band([[.108,.044,.047,-.014],[.122,.044,.047,-.014]],x,0,0,trim);
          bead(x+.023,.090,.026,.008,.008,.005);
        }
        for (let lace = 0; lace < 3; lace++) {
          pipe([[x-.027,.027-lace*.012,.023+lace*.022],[x,.031-lace*.012,.031+lace*.022],
            [x+.027,.028-lace*.012,.026+lace*.022]],.004);
        }
      }
      break;
    case 'stage-jacket': {
      const white = new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: .83, flatShading: true });
      band([[-.095,.097,.042],[.067,.116,.050],[.126,.052,.039]],0,0,0,white);
      for (const side of [-1,1]) {
        const front = roundedPlate(.098,.208,.017,.045,.005,side*.083,.013,.019);
        front.rotation.z = side*.075;
        const sleeve = band([[-.162,.028,.026],[-.030,.038,.034],[.074,.045,.038]],side*.128,.016);
        sleeve.rotation.z = side*.31;
        pipe([[side*.046,-.081,.048],[side*.044,.026,.050],[side*.040,.113,.048]],.006);
        bead(side*.105,.043,.051,.019,.013,.006);
        pipe([[side*.056,-.070,.046],[side*.100,-.070,.048],[side*.136,-.062,.039]],.004);
        bead(side*.174,-.123,.006,.010,.009,.006);
      }
      break;
    }
    case 'shorts':
    case 'trousers': {
      band([[.072,.111,.041],[.125,.116,.046],[.168,.110,.041]]);
      band([[.140,.115,.045],[.173,.111,.043]],0,0,0,trim);
      const hem = style === 'shorts' ? -.049 : -.183;
      for (const x of [-.060,.060]) {
        band([[hem,.041,.030],[hem+.035,.044,.034],[.034,.050,.039],[.109,.055,.041]],x);
        band([[hem,.043,.032],[hem+.018,.044,.033]],x,0,0,trim);
        pipe([[x,.117,.045],[x,.044,.044],[x,hem+.024,.035]],.0028);
      }
      break;
    }
    case 'skirt':
      mesh(pleatedFabric(THREE,.101,.147,.247,48),0,.153,0);
      band([[.141,.106,.058],[.148,.110,.061],[.165,.109,.060],[.170,.105,.057]],0,0,0,trim);
      break;
    default: {
      const dress = style === 'dress', jacket = style === 'jacket';
      const longSleeves = jacket || style === 'long_sleeve_shirt';
      const shift = dress ? .086 : 0;
      band([[-.11,.102,.041],[-.047,.097,.042],[.017,.108,.047],[.088,.125,.041],
        [.113,.093,.034],[.128,.047,.029]],0,shift);
      band([[.117,.051,.034],[.131,.048,.033]],0,shift,0,trim);
      for (const side of [-1, 1]) {
        if (style === 'sleeveless_vest') continue;
        const sleeve = band([[longSleeves ? -.120 : -.037,.029,.030],
          [.027,.046,.035],[.066,.049,.038],[.087,.031,.033]],side*.107,.021+shift);
        sleeve.rotation.z = side*.37;
        if (jacket) bead(side*.158,-.086+shift,.026,.011,.010,.006);
      }
      if (dress) {
        mesh(pleatedFabric(THREE,.102,.158,.217),0,-.012,0);
        band([[-.029,.106,.059],[-.003,.104,.057]],0,0,0,trim);
        bead(0,-.017,.059,.016,.013,.007);
      } else if (jacket) {
        pipe([[0,-.099,.042],[0,.004,.048],[0,.109,.034]],.005);
        bead(.006,.064,.050,.008,.014,.006);
        for (const side of [-1,1]) {
          pipe([[side*.042,-.033,.045],[side*.066,-.043,.043],[side*.088,-.056,.032]],.004);
        }
      } else {
        bead(0,.040,.047,.026,.025,.006);
        bead(0,.040,.051,.012,.011,.003,cloth);
      }
    }
  }
  if (!model.children.some(piece => piece.material === trim)) trim.dispose();
  return model;
}

export function disposeItem(model) {
  const materials = new Set();
  model.traverse(mesh => {
    if (!mesh.isMesh) return;
    mesh.geometry.dispose();
    materials.add(mesh.material);
  });
  materials.forEach(material => material.dispose());
  model.removeFromParent();
}
