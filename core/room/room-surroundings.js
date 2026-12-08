// Decorative surroundings only: never registered as playable surfaces or colliders.
export function createRoomSurroundings(THREE, { scene, width = 9, depth = 6, doorZ = -0.72, extent = 5, background = 0xefe2d0 } = {}) {
  const group = new THREE.Group();
  group.name = 'Room surroundings';
  scene.add(group);
  const hx = width / 2 + .22, hz = depth / 2 + .22;
  const bg = new THREE.Color(background);
  const palette = new Map();
  function mat(color) {
    if (!palette.has(color)) palette.set(color, new THREE.MeshStandardMaterial({color, flatShading:true, roughness:1}));
    return palette.get(color);
  }
  const cube = new THREE.BoxGeometry();
  const foliage = new THREE.IcosahedronGeometry(1, 0);
  const trunk = new THREE.CylinderGeometry(.065,.11,1,6);
  function mesh(geometry,color,x,y,z,sx,sy,sz) {
    const m = new THREE.Mesh(geometry,mat(color));
    m.position.set(x,y,z); m.scale.set(sx,sy,sz); group.add(m); return m;
  }
  function floorPatch(x0,x1,z0,z1,garden) {
    const positions=[], colors=[];
    const base=new THREE.Color(garden ? 0xc8d1b5 : 0xe0d0b8);
    const n=24;
    function vertex(x,z) {
      const d=Math.hypot(Math.max(0,Math.abs(x)-hx),Math.max(0,Math.abs(z)-hz));
      const fade=THREE.MathUtils.smoothstep(d,.25,extent);
      positions.push(x,-.43,z);
      const c=base.clone().lerp(bg,fade);
      colors.push(c.r,c.g,c.b);
    }
    for(let i=0;i<n;i++) for(let j=0;j<n;j++){
      const a=x0+(x1-x0)*i/n,b=x0+(x1-x0)*(i+1)/n,c=z0+(z1-z0)*j/n,d=z0+(z1-z0)*(j+1)/n;
      vertex(a,c);vertex(a,d);vertex(b,c);vertex(b,c);vertex(a,d);vertex(b,d);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true}));
    m.name=garden?'Muted garden ground':'Fading adjoining floor';group.add(m);
  }
  floorPatch(-hx,hx+extent,hz,hz+extent,false);
  floorPatch(hx,hx+extent,-hz,hz,false);
  floorPatch(-hx-extent,hx+extent,-hz-extent,-hz,true);
  floorPatch(-hx-extent,-hx,-hz,hz+extent,true);
  // Subtle plank seams on the two open sides, fading into the ground.
  const seams=new THREE.LineBasicMaterial({color:0xc8b79f,transparent:true,opacity:.22});
  const lines=[];
  for(let z=hz+.35;z<hz+extent;z+=.35) {
    const length=extent*(1-(z-hz)/extent);
    lines.push(-hx,-.428,z,hx+length,-.428,z);
  }
  for(let z=-hz+.35;z<hz;z+=.35) lines.push(hx,-.428,z,hx+extent*.78,-.428,z);
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lines,3));
  const line=new THREE.LineSegments(lg,seams);group.add(line);
  function tree(x,z,s) {
    mesh(trunk,0xb6a28a,x,-.43+.65*s,z,s,1.3*s,s);
    mesh(foliage,0xb7c5a6,x,-.43+1.65*s,z,.78*s,.9*s,.72*s);
    mesh(foliage,0xc2cdb0,x+.38*s,-.43+1.4*s,z,.58*s,.62*s,.55*s);
  }
  function bush(x,z,s) {
    for(let i=-1;i<=1;i++) mesh(foliage,i===0?0xb8c6a9:0xc5cfb6,x+i*.34*s,-.43+.25*s,z,.42*s,.36*s,.38*s);
  }
  tree(-hx-1.65,-hz+.25,1.05);tree(hx+.75,-hz-1.55,1.15);
  tree(-hx-1.15,-hz-1.6,.85);
  bush(-hx-1.3,hz-.3,1);bush(-hx-2.1,doorZ-1.3,.85);bush(hx+.65,-hz-.65,1);
  bush(-hx+1.1,-hz-1.2,.85);
  // Door-side stepping stones and a short, muted garden fence.
  for(let i=0;i<5;i++) mesh(cube,0xd8d1c0,-hx-.25-i*.43,-.405,doorZ,.34,.05,.75);
  const fenceX=-hx-2.6;
  for(let i=0;i<8;i++) mesh(cube,0xdcd5c5,fenceX,-.43+.35,-hz+i*.48,.08,.7,.12);
  for(const y of [-.23,.03]) mesh(cube,0xdcd5c5,fenceX,y,-hz+1.68,.065,.085,3.48);
  return group;
}
