// Terrain and path belong to Rabbit Hill, not the shared model catalog.
export function buildRabbitHillTerrain(THREE, { scene, mesh, round, matte }) {
  // Low, gentle hill behind a clear foreground play space.
  const ground = (x,z) => .95 * Math.exp(-((x/4.7)**2 + ((z+2.8)/3.9)**2)) +
    .18 * Math.exp(-(((x+5)/3)**2 + ((z-1)/4)**2)) +
    .22 * Math.exp(-(((x-8)/3)**2+((z+1)/3)**2));
  const terrain = new THREE.PlaneGeometry(56,46,56,46).rotateX(-Math.PI/2);
  const v=terrain.attributes.position, colors=[], color=new THREE.Color();
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),z=v.getZ(i);
    v.setY(i,ground(x,z));
    color.set(0x8bc765).lerp(new THREE.Color(0xb5db78),.25+.18*Math.sin(x*.65+z*.58));
    colors.push(color.r,color.g,color.b);
  }
  terrain.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));terrain.computeVertexNormals();
  const terrainMesh = new THREE.Mesh(terrain,new THREE.MeshLambertMaterial({vertexColors:true}));
  scene.add(terrainMesh);
  // Background layers are deliberately unobtrusive, no adjacent scene objects.
  for(const [x,z,s,h,c] of [[-17,-24,11,8,0x9ab5a0],[-5,-26,11,9,0xa2bdab],[9,-25,12,10,0x91b39c],[20,-24,10,8,0xa1bda2],[-21,-20,10,4.1,0x85b773],[-4,-22,10,4.5,0x91be77],[8,-22,12,5.0,0x8fb875],[24,-18,9,3.7,0x88b56d]])
    mesh(round,matte(c),x,-.8,z,s,h,6);
  return { ground, terrainMesh };
}

export function addRabbitHillTrail(THREE, { scene, ground }) {
  // Broad curved meadow trail creates depth, rather than a stage in empty grass.
  const trailPos=[],trailIdx=[];
  const segments=44;
  for(let i=0;i<=segments;i++){
    const t=i/segments,z=6-t*19.5,x=-.8+2.1*Math.sin(t*3.6)-2.7*Math.exp(-(((z-2.95)/2.1)**2)),w=.72+.20*Math.sin(t*3);
    for(const dx of [-w,w])trailPos.push(x+dx,ground(x+dx,z)+.045,z);
    if(i<segments){const j=2*i;trailIdx.push(j,j+2,j+1,j+1,j+2,j+3);}
  }
  const trailGeo=new THREE.BufferGeometry();trailGeo.setAttribute('position',new THREE.Float32BufferAttribute(trailPos,3));trailGeo.setIndex(trailIdx);trailGeo.computeVertexNormals();
  const trail=new THREE.Mesh(trailGeo,new THREE.MeshLambertMaterial({color:0xe7d4a0,side:THREE.DoubleSide}));trail.name='Meadow winding path';scene.add(trail);
}
