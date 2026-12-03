// Two existing grass meshes, now shared without changing vertex positions.
export function createHillGrassGeometry(THREE){
  const blades = new THREE.BufferGeometry();
  blades.setAttribute('position', new THREE.Float32BufferAttribute([
    -0.09, -0.05, 0, -0.02, -0.05, 0, -0.14, 0.19, 0.025,
    -0.035, -0.05, 0, 0.045, -0.05, 0, 0.03, 0.29, -0.038,
    0.02, -0.05, 0.015, 0.095, -0.05, 0.015, 0.17, 0.16, 0.10,
  ], 3));
  blades.computeVertexNormals();

 return blades;
}
export function createGrassTuft(THREE) {
  const vertices = [];
  for (const [angle, lean, height] of [[0.12, 0.44, 1], [2.31, 0.39, 0.7], [4.37, 0.41, 0.82]]) {
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const left = [-sin * 0.23, 0, cos * 0.23];
    const right = [sin * 0.23, 0, -cos * 0.23];
    const tip = [cos * lean, height, sin * lean];
    vertices.push(...left, ...right, ...tip, ...right, ...left, ...tip);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return geometry;
}


