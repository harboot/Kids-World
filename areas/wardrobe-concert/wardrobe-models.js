// Accessory shapes are shared by the cabinet preview and the actual rig mount.
export function itemModel(THREE, { style, name, color, trimColor }) {
  const model = new THREE.Group();
  model.name = name;
  const cloth = new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: .82 });
  const trim = new THREE.MeshStandardMaterial({ color: trimColor, flatShading: true, roughness: .78 });
  function mesh(geometry, x, y, z, material) {
    const piece = new THREE.Mesh(geometry, material);
    piece.position.set(x, y, z);
    model.add(piece);
    return piece;
  }
  function box(w, h, d, x, y, z, material = cloth) {
    return mesh(new THREE.BoxGeometry(w, h, d), x, y, z, material);
  }
  function ring(radius, tube, y) {
    return mesh(new THREE.TorusGeometry(radius, tube, 5, 14), 0, y, 0, trim);
  }
  switch (style) {
    case 'bow':
      for (const side of [-1, 1]) {
        const loop = mesh(new THREE.OctahedronGeometry(.073), side * .059, 0, 0, cloth);
        loop.scale.set(1.22, .74, .42);
        loop.rotation.z = side * .3;
      }
      box(.05, .05, .04, 0, 0, .012, trim);
      break;
    case 'cap':
      mesh(new THREE.SphereGeometry(.111, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0, 0, cloth);
      mesh(new THREE.CylinderGeometry(.1, .1, .014, 10), 0, 0, .07, trim).scale.z = .65;
      break;
    case 'bag':
      box(.17, .14, .075, 0, -.14, 0);
      ring(.055, .011, -.053);
      box(.052, .03, .012, 0, -.125, .039, trim);
      break;
    case 'wand': {
      mesh(new THREE.CylinderGeometry(.012, .012, .23, 7), 0, .06, 0, cloth);
      const star = new THREE.Shape();
      for (let point = 0; point < 10; point++) {
        const angle = Math.PI / 2 + point * Math.PI / 5;
        const radius = point % 2 === 0 ? .071 : .032;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        if (point === 0) star.moveTo(x, y);
        else star.lineTo(x, y);
      }
      star.closePath();
      mesh(new THREE.ExtrudeGeometry(star, { depth: .025, bevelEnabled: false }), 0, .198, -.0125, trim);
      mesh(new THREE.OctahedronGeometry(.023), 0, .198, .02, cloth);
      break;
    }
    case 'umbrella':
      mesh(new THREE.CylinderGeometry(.01, .01, .30, 7), 0, .13, 0, trim);
      // The folded canopy leaves space beside the performer.
      mesh(new THREE.CylinderGeometry(.014, .051, .25, 8), 0, .195, 0, cloth);
      break;
    case 'shoes':
    case 'boots':
      for (const x of [-.064, .064]) {
        box(.1, .03, .178, x, -.051, .027, trim);
        box(.091, .079, .15, x, -.007, .027);
        if (style === 'boots') box(.089, .107, .09, x, .076, -.004);
      }
      break;
    case 'shorts':
    case 'trousers':
      box(.24, .071, .046, 0, .146, 0, trim);
      for (const x of [-.065, .065]) box(.113, .265, .051, x, -.011, 0);
      break;
    case 'skirt':
      mesh(new THREE.CylinderGeometry(.103, .157, .23, 10), 0, .029, 0, cloth).scale.z = .43;
      box(.21, .027, .097, 0, .146, 0, trim);
      break;
    default:
      box(.235, .221, .058, 0, style === 'dress' ? .113 : .015, 0);
      for (const side of [-1, 1]) {
        const sleeve = box(.089, style === 'jacket' ? .194 : .102, .066, side * .146, .047, 0, trim);
        sleeve.rotation.z = side * .23;
      }
      if (style === 'dress') {
        mesh(new THREE.CylinderGeometry(.105, .169, .227, 10), 0, -.099, 0, cloth).scale.z = .43;
        box(.228, .028, .077, 0, .023, .012, trim);
      } else if (style === 'jacket') {
        box(.033, .219, .008, 0, .016, .031, trim);
      }
  }
  // Branches without trim meshes need no orphaned material.
  if (!model.children.some(mesh => mesh.material === trim)) trim.dispose();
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
