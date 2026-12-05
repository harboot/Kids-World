// Scene-owned pond profile. The same outline drives the bank and water mesh.
const CENTER_Z = -.65;
export const POND_WATER_Y = .04;
const rings = [
  [0, -.65], [.55, -.52], [.85, -.28], [1, POND_WATER_Y],
  [1.10, .17], [1.30, .23], [1.49, .25], [1.72, .29],
  [2.05, .32], [2.60, .35], [3.3, .4], [4.4, .3], [6, .2], [9, .15], [15, .15],
];
const segments = 80;
function outline(a) {
  return 1 + .08*Math.sin(3*a+.6) + .045*Math.cos(5*a-1) + .035*Math.sin(a);
}
export function pondRadius(x,z) {
  const u=x/4.15, v=(z-CENTER_Z)/2.40;
  return Math.hypot(u,v)/outline(Math.atan2(v,u));
}
export function pondPoint(angle,r=1) {
  const s=r*outline(angle);
  return [4.15*s*Math.cos(angle), CENTER_Z+2.40*s*Math.sin(angle)];
}
export function pondGround(x,z) {
  const r=pondRadius(x,z);
  let i=1;
  while(i<rings.length-1 && r>rings[i][0])i++;
  const [a,ha]=rings[i-1], [b,hb]=rings[i];
  const t=Math.min(1,Math.max(0,(r-a)/(b-a)));
  const hills = Math.min(1,Math.max(0,(r-1.75)/1.1)) *
    (1.25*Math.exp(-(((x+6)/5)**2+((z+8)/3.6)**2)) +
     1.45*Math.exp(-(((x-6)/4.6)**2+((z+9)/4)**2)) +
     .6*Math.exp(-(((x-11)/4)**2+((z-1)/6)**2)));
  return ha+(hb-ha)*t+hills;
}
function geometry(THREE, positions, indices) {
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setIndex(indices);g.computeVertexNormals();return g;
}

export function buildDuckPondTerrain(THREE,{scene,matte}) {
  const pos=[0,pondGround(0,CENTER_Z),CENTER_Z], idx=[];
  const bands=[];
  for(let k=1;k<rings.length;k++){
    const start=idx.length, r=rings[k][0];
    for(let j=0;j<segments;j++){
      const [x,z]=pondPoint(j*Math.PI*2/segments,r);
      pos.push(x,pondGround(x,z),z);
    }
    for(let j=0;j<segments;j++){
      const a=1+(k-1)*segments+j,b=1+(k-1)*segments+(j+1)%segments;
      if(k===1)idx.push(0,b,a);
      else {const c=a-segments,d=b-segments;idx.push(c,d,a,d,b,a);}
    }
    // The path and shore are bands of the terrain itself, not coplanar overlays.
    bands.push({start,count:idx.length-start,material:k<=3?0:k===4?1:k===6?2:k>=10?4:3});
  }
  const geo=geometry(THREE,pos,idx);
  for(const b of bands)geo.addGroup(b.start,b.count,b.material);
  const terrainMesh=new THREE.Mesh(geo,[0x739a75,0xd5c399,0xe5ce9d,0x82be63,0x88c468].map(matte));
  terrainMesh.name='Duck Pond terrain and looping path';scene.add(terrainMesh);

  // Opaque water with a soft depth gradient, exactly meeting the shoreline.
  // Ripple and surface placement policies are introduced in phase 2B.
  const wp=[0,POND_WATER_Y,CENTER_Z], wi=[],colors=[];
  const deep=new THREE.Color(0x459bbd), mid=new THREE.Color(0x65b9cb),edge=new THREE.Color(0x97d8d4);
  colors.push(deep.r,deep.g,deep.b);
  for(let k=0;k<2;k++){
    const c=k===0?mid:edge,r=k===0?.65:1;
    for(let j=0;j<segments;j++){
      const [x,z]=pondPoint(j*Math.PI*2/segments,r);
      wp.push(x,POND_WATER_Y,z);colors.push(c.r,c.g,c.b);
    }
    for(let j=0;j<segments;j++){
      const a=1+k*segments+j,b=1+k*segments+(j+1)%segments;
      if(k===0)wi.push(0,b,a);
      else wi.push(a-segments,b-segments,a,b-segments,b,a);
    }
  }
  const waterGeo=geometry(THREE,wp,wi);
  waterGeo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const waterMesh=new THREE.Mesh(waterGeo,new THREE.MeshLambertMaterial({vertexColors:true}));
  waterMesh.name='Duck Pond water surface';scene.add(waterMesh);
  return {ground:pondGround,terrainMesh,waterMesh};
}
