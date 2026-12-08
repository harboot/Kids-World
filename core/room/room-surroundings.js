// Decorative diorama: no playable surfaces, targets or colliders.
export function createRoomSurroundings(THREE, { scene, width = 9, depth = 6, doorZ = -.72, backGardenOnly = false } = {}) {
  const group = new THREE.Group();
  group.name = 'Room surroundings';
  scene.add(group);
  const hx=width/2+.22,hz=depth/2+.22, garden=2.65, terrace=1.65;
  const left=-hx-(backGardenOnly ? terrace : garden),right=hx+terrace,back=-hz-garden,front=hz+terrace;
  const ground=-.43;
  const cube=new THREE.BoxGeometry(), leaf=new THREE.IcosahedronGeometry(1,1);
  const trunk=new THREE.CylinderGeometry(.07,.12,1,7);
  const batches=new Map(), transform=new THREE.Object3D();
  function part(geometry,color,x,y,z,sx,sy,sz,yaw=0) {
    const key=geometry.uuid+':'+color;
    if(!batches.has(key)) batches.set(key,{geometry,color,matrices:[]});
    transform.position.set(x,y,z);transform.scale.set(sx,sy,sz);
    transform.rotation.set(0,yaw,0);transform.updateMatrix();
    batches.get(key).matrices.push(transform.matrix.clone());
  }
  const box=(color,x,y,z,sx,sy,sz,yaw)=>part(cube,color,x,y,z,sx,sy,sz,yaw);
  function patch(color,x0,x1,z0,z1,y=ground) {
    box(color,(x0+x1)/2,y-.045,(z0+z1)/2,x1-x0,.09,z1-z0);
  }
  // A finite, softly colored base instead of a fading infinite plane.
  box(0xc7b9a5,(left+right)/2,ground-.17,(back+front)/2,right-left,.25,front-back);
  if (!backGardenOnly) patch(0xbac9a6,left,-hx,back,front);
  patch(0xbac9a6,backGardenOnly ? left : -hx,right,back,-hz);
  function paving(x0,x1,z0,z1) {
    if (backGardenOnly) box(0xc8bbaa,(x0+x1)/2,-.278,(z0+z1)/2,x1-x0,.4,z1-z0);
    else patch(0xc8bbaa,x0,x1,z0,z1,-.08);
    const nx=Math.ceil((x1-x0)/.72),nz=Math.ceil((z1-z0)/.72);
    const dx=(x1-x0)/nx,dz=(z1-z0)/nz;
    const colors=[0xe3d8c8,0xddd1bf,0xe7ddce,0xded5c7];
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)
      box(colors[(i*7+j*3)%4],x0+(i+.5)*dx,-.045,z0+(j+.5)*dz,dx-.025,.07,dz-.025);
  }
  paving(backGardenOnly ? left : -hx,right,hz,front);
  if (backGardenOnly) paving(left,-hx,-hz,hz);
  paving(hx,right,-hz,hz);
  // A narrow edging strip separates planting beds from the adjoining floor.
  if (!backGardenOnly) box(0xd1c5b0,-hx-.045,ground+.06,(back+front)/2,.09,.12,front-back);
  box(0xd1c5b0,(right+(backGardenOnly ? left : -hx))/2,ground+.06,-hz-.045,right-(backGardenOnly ? left : -hx),.12,.09);
  function tree(x,z,s) {
    part(trunk,0xa9957e,x,ground+.65*s,z,s,1.3*s,s);
    for(const [dx,dy,dz,r,c] of [[0,1.72,0,.79,0x9eb58d],[-.42,1.45,.08,.57,0xb2c49e],[.39,1.48,-.06,.62,0xa9be96],[.05,2.05,.05,.56,0xb7c9a5]])
      part(leaf,c,x+dx*s,ground+dy*s,z+dz*s,r*s,r*.95*s,r*s);
  }
  function bush(x,z,s) {
    for(let i=-1;i<=1;i++)part(leaf,i===0?0xa9be94:0xb9caa7,x+i*.31*s,ground+.24*s,z,.39*s,.34*s,.35*s);
  }
  function flowers(x,z) {
    for(let i=0;i<5;i++){
      const a=i*2.4,px=x+Math.cos(a)*.23,pz=z+Math.sin(a)*.19;
      box(0x9db38b,px,ground+.10,pz,.035,.20,.035);
      part(leaf,[0xd7b9b6,0xe4d2a4,0xe4d9c6][i%3],px,ground+.22,pz,.085,.065,.085);
    }
  }
  // Keep trees outside the silhouette of the two open room edges.
  if (backGardenOnly) {
    tree(0.85,back+.88,1.26);
    tree(right-.72,back+1.25,1.04);
    tree(left+1.25,back+1.08,.95);
    for (const x of [-3, -0.4, 2.15, 4.6]) {
      bush(x,-hz-.8,.95);
      flowers(x+.32,-hz-1.25);
    }
  } else {
    tree(left+.8,-hz+.25,1.25);
    tree(right-.65,back+.8,1.35);
    tree(left+.85,back+.8,1.1);
    bush(left+.85,hz-.15,1.2);bush(-hx-.7,hz+.65,.85);
    bush(right-.65,-hz-.7,1.15);bush(-hx+1.2,back+.65,1);
    for(const [x,z] of [[-hx-.75,hz+.2],[-hx-1.65,hz-.6],[right-.5,-hz-1.15],[hx-.4,-hz-.85],[-hx-.8,doorZ+1.05]]) flowers(x,z);
    // Raised doorstep and stepping stones leading to the side garden.
    box(0xd7cbb9,-hx-.25,-.18,doorZ,.5,.5,1.25);
    for(let i=0;i<4;i++)box(0xd9cebd,-hx-.75-i*.43,ground+.025,doorZ,.36,.05,.83);
  }
  function fence(x0,z0,x1,z1) {
    const length=Math.hypot(x1-x0,z1-z0),n=Math.ceil(length/.48),yaw=Math.atan2(x1-x0,z1-z0);
    for(let i=0;i<=n;i++){
      const t=i/n;
      box(0xded5c4,x0+(x1-x0)*t,ground+.35,z0+(z1-z0)*t,.11,.7,.12,yaw);
    }
    for(const y of [.22,.47])box(0xded5c4,(x0+x1)/2,ground+y,(z0+z1)/2,.075,.085,length,yaw);
  }
  fence(left+.12,back+.12,right-.12,back+.12);
  if (!backGardenOnly) {
    fence(left+.12,back+.12,left+.12,doorZ-.65);
    fence(left+.12,doorZ+.65,left+.12,hz+.65);
  }
  for(const {geometry,color,matrices} of batches.values()){
    const material=new THREE.MeshStandardMaterial({color,flatShading:true,roughness:1});
    const mesh=new THREE.InstancedMesh(geometry,material,matrices.length);
    matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
    mesh.computeBoundingSphere();group.add(mesh);
  }
  return group;
}
