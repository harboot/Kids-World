import { spatialBuckets } from './object-distance.js';

// Split a static triangle mesh by centroid, preserving indexed vertices, normals,
// UVs, colours, material groups and winding. Input groups must cover all triangles.
export function chunkStaticGeometry(THREE, geometry, cellSize = 32) {
  const position = geometry.getAttribute('position');
  const index = geometry.index;
  const count = index ? index.count : position.count;
  const vertex = i => index ? index.getX(i) : i;
  const triangles = Array.from({length:count/3}, (_,i)=>i*3);
  const groups = geometry.groups.length ? geometry.groups : [{start:0,count,materialIndex:0}];
  const cells = spatialBuckets(triangles, offset => {
    const a=vertex(offset), b=vertex(offset+1), c=vertex(offset+2);
    return [(position.getX(a)+position.getX(b)+position.getX(c))/3,
      (position.getZ(a)+position.getZ(b)+position.getZ(c))/3];
  }, cellSize);
  return cells.map(indices => {
    const chunk = new THREE.BufferGeometry();
    const remap = new Map(), sourceVertices = [], output = [];
    function local(source) {
      if (!remap.has(source)) { remap.set(source,sourceVertices.length); sourceVertices.push(source); }
      return remap.get(source);
    }
    for (const group of groups) {
      const start=output.length;
      for (const i of indices) {
        const offset=triangles[i];
        if (offset<group.start || offset>=group.start+group.count) continue;
        output.push(local(vertex(offset)),local(vertex(offset+1)),local(vertex(offset+2)));
      }
      if (output.length>start && geometry.groups.length) chunk.addGroup(start,output.length-start,group.materialIndex);
    }
    for (const [name, attr] of Object.entries(geometry.attributes)) {
      const array = new attr.array.constructor(sourceVertices.length*attr.itemSize);
      sourceVertices.forEach((source,i)=>array.set(attr.array.subarray(source*attr.itemSize,(source+1)*attr.itemSize),i*attr.itemSize));
      chunk.setAttribute(name,new THREE.BufferAttribute(array,attr.itemSize,attr.normalized));
    }
    chunk.setIndex(output);
    chunk.computeBoundingSphere();
    return chunk;
  });
}
