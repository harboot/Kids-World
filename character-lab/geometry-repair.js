// Repair small AI formatting/topology mistakes before strict runtime validation.
// Never reorder a lathe profile: descending inner walls are intentional.
const distance = (a,b) => Math.hypot(...a.map((n,i) => n-b[i]));
const finite = value => typeof value === 'number' && Number.isFinite(value);
const numeric = value => typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value)) ? Number(value) : value;

function repairVector(value, defaults) {
  const input = Array.isArray(value) ? value : value && typeof value === 'object' ?
    ['x','y','z'].map(axis => value[axis]) : null;
  if (!input || (Array.isArray(value) && ![1,2,3,4].includes(input.length))) return value;
  return defaults.map((fallback,i) => input[i] == null ? fallback : numeric(input[i]));
}

function cleanPoints(points, closed) {
  if (!Array.isArray(points) || !points.every(p => Array.isArray(p) && p.length === 2 && p.every(finite))) return points;
  const clean = [];
  for (const p of points) {
    if (!clean.length || distance(p,clean.at(-1)) >= .001) clean.push(p);
  }
  if (closed && clean.length > 1 && distance(clean[0],clean.at(-1)) < .001) clean.pop();
  if (closed) {
    let changed = true;
    while (changed && clean.length > 3) {
      changed = false;
      for (let i=0;i<clean.length;i++) {
        const a=clean[(i+clean.length-1)%clean.length], b=clean[i], c=clean[(i+1)%clean.length];
        const cross=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
        const between=(b[0]-a[0])*(b[0]-c[0])+(b[1]-a[1])*(b[1]-c[1]) <= 0;
        if (Math.abs(cross)<1e-8 && between) { clean.splice(i,1); changed=true; break; }
      }
    }
  }
  return clean.length >= (closed ? 3 : 2) ? clean : points;
}

export function repairGeometry(definition) {
  const asset = structuredClone(definition);
  const warnings = [];
  const update = (object,key,next,label) => {
    if (JSON.stringify(object[key]) !== JSON.stringify(next)) {
      object[key] = next;
      warnings.push(label);
    }
  };
  if (!asset || !Array.isArray(asset.nodes) || asset.nodes.length > 64) return { asset, warnings };
  if (asset.gripAnchor !== undefined) update(asset,'gripAnchor',repairVector(asset.gripAnchor,[0,0,0]),'Grip anchor format corrected.');
  for (const [i,node] of asset.nodes.entries()) {
    if (!node || typeof node !== 'object' || Array.isArray(node)) continue;
    const label = 'Node ' + (i+1);
    for (const [key,defaults] of [['position',[0,0,0]],['rotation',[0,0,0]],['scale',[1,1,1]]]) {
      if (node[key] !== undefined) update(node,key,repairVector(node[key],defaults),label+' '+key+' corrected.');
    }
    const d = node.dimensions;
    if (!d || typeof d !== 'object' || Array.isArray(d)) continue;
    if (node.type === 'lathe') update(d,'profile',cleanPoints(d.profile,false),label+' duplicate/short lathe points removed.');
    if (node.type === 'extrude') update(d,'outline',cleanPoints(d.outline,true),label+' duplicate or collinear outline points removed.');
    if (node.type === 'custom' && Array.isArray(d.vertices) && d.vertices.length <= 2048 &&
        d.vertices.every(v => Array.isArray(v) && v.length === 3 && v.every(finite)) &&
        Array.isArray(d.faces) && d.faces.length <= 4096) {
      const seen=new Set();
      const faces=d.faces.filter(face => {
        if (!Array.isArray(face) || face.length!==3 || !face.every(n=>Number.isInteger(n)&&n>=0&&n<d.vertices.length)) return false;
        const key=[...face].sort((a,b)=>a-b).join(',');
        if(seen.has(key)) return false;
        const [a,b,c]=face.map(n=>d.vertices[n]);
        const [x,y,z]=b.map((n,i)=>n-a[i]),[u,v,w]=c.map((n,i)=>n-a[i]);
        if(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)<=1e-8) return false;
        seen.add(key); return true;
      });
      if(faces.length) update(d,'faces',faces,label+' unusable or duplicate faces removed.');
    }
  }
  return { asset, warnings };
}
