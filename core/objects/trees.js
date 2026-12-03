// Shared procedural tree models, independent of areas.
export const treeSpecies=Object.freeze(['oak','pine','cherry','maple','cypress','palm']);
const palette={
 oak:[0x39734e,0x508c54,0x6b9d58],pine:[0x245e50,0x36795d,0x518b62],
 cherry:[0xb96f8a,0xe0a1b0,0xf3c4c6],maple:[0xad7140,0xcd934a,0xe7b761],
 cypress:[0x36765a,0x528d62,0x6fa06b],palm:[0x357b55,0x4d9a60,0x79ad61]
};
export const treeCanopyRadius=(s,k)=>s*({oak:.56,pine:.40,cherry:.59,maple:.55,cypress:.27,palm:.54}[k]??.56);
export const treeTrunkDiameter=(s,k)=>s*(k==='palm'?.09:k==='cypress'?.10:.12);
export const treeRootClearance=(s,k)=>Math.max(.55,treeTrunkDiameter(s,k)*.85);

export function renderTree({part,collide},x,z,size,variant=0,base=0,species='oak',{planter=false}={}){
 const colors=palette[species]??palette.oak,seed=variant*.713+x*.013+z*.019;
 const bark=species==='palm'?0x9f7953:species==='cherry'?0x765448:0x805a40,trunk=treeTrunkDiameter(size,species);
 const h=species==='palm'?.98:species==='pine'?.47:species==='cypress'?.50:.66;
 const crown=(color,u,y,v,w,ht,d,a=0)=>part('crown',color,x+u*size,base+y*size,z+v*size,w*size,ht*size,d*size,{yaw:a});
 const pole=(color,y,ht,w,dx=0,dz=0,opts={})=>part('tree-trunk',color,x+dx,base+y,z+dz,w,ht,w,opts);
 if(!planter)part('round',0x80775a,x,base+.012,z,trunk*2.25,.024,trunk*2.25);
 pole(bark,size*h/2,size*h,trunk);
 if(species!=='palm'){
   for(let j=0;j<3;j++){
     const a=seed+j*2.094,len=size*.24;
     part('crown',bark,x+Math.cos(a)*trunk*.52,base+trunk*.21,z+Math.sin(a)*trunk*.52,trunk*1.2,trunk*.48,trunk*.76,{yaw:-a,cutoff:52});
     pole(bark,size*(h-.14),len,trunk*.43,Math.cos(a)*len*.23,Math.sin(a)*len*.23,{roll:-.78,yaw:-a,cutoff:68});
   }
   part('tree-trunk',0x997357,x+trunk*.17,base+size*h*.31,z-trunk*.13,trunk*.24,size*h*.36,trunk*.23,{cutoff:48,roll:.045});
 }
 if(species==='pine'){
   for(let j=0;j<3;j++){const w=[.79,.62,.40][j]*size;part('tree-cone',colors[j],x,base+size*(.62+j*.235),z,w,size*(.57-j*.045),w,{yaw:seed+j*.22});}
 }else if(species==='cypress'){
   for(let j=0;j<3;j++)crown(colors[j],0,.65+j*.25,0,.49-j*.105,.72-j*.09,.47-j*.08,seed+j);
 }else if(species==='palm'){
   for(let j=0;j<7;j++)part('tree-frond',colors[j%3],x,base+size*.98,z,size*.22,size*.42,size*.53,{yaw:seed+j*Math.PI*2/7});
   for(let j=0;j<4;j++){const a=seed+j*1.57;part('crown',0x90663e,x+Math.cos(a)*trunk*.42,base+size*.97,z+Math.sin(a)*trunk*.42,trunk*.8,trunk*.9,trunk*.8,{cutoff:55});}
   for(let j=1;j<=5;j++)part('round',0xb99a72,x,base+size*h*j/6,z,trunk*(1.04-j*.035),size*.018,trunk*(1.04-j*.035),{cutoff:55});
 }else{
   crown(colors[0],0,.82,0,.78,.82,.78,seed);
   for(let j=0;j<5;j++){const a=seed+j*2.399963,r=.19+(j%2)*.025;crown(colors[(j+1)%3],Math.cos(a)*r,.84+(j%3)*.085,Math.sin(a)*r,.60+(j%2)*.06,.57+(j%3)*.07,.59+(j%2)*.04,a);}
   crown(colors[2],.025,1.14,-.035,.53,.48,.52,seed+1);
   if(species==='cherry'||species==='maple')for(let j=0;j<4;j++){const a=seed+j*1.63;part('crown',species==='cherry'?0xf8d5d5:0xf1c66e,x+Math.cos(a)*size*.36,base+size*(.85+j%2*.15),z+Math.sin(a)*size*.36,size*.18,size*.15,size*.17,{yaw:a,cutoff:58});}
 }
 collide(x,z,trunk*1.25,trunk*1.25,base+size*h);
}

export function createTreeGeometries(THREE){
 return {
  round:new THREE.CylinderGeometry(0.5,0.5,1,12),
  crown:new THREE.DodecahedronGeometry(0.5),
  'tree-trunk':new THREE.CylinderGeometry(0.31,0.5,1,7),
  'tree-cone':new THREE.CylinderGeometry(0.025,0.5,1,9),
  'tree-frond':createTreeFrond(THREE),
 };
}
function createTreeFrond(THREE){
  const stations=[[0,0,0,0],[0,.30,.30,.43],[0,.20,.68,.50],[0,-.32,1,0]],vertices=[];
  for(let i=0;i<stations.length-1;i++){
    const [x,y,z,w]=stations[i],[nx,ny,nz,nw]=stations[i+1];
    for(const side of [-1,1]){
      const a=[x,y,z],b=[x+w*side,y-.08,z],c=[nx,ny,nz],d=[nx+nw*side,ny-.08,nz];
      vertices.push(...a,...b,...c,...b,...d,...c,...c,...b,...a,...c,...d,...b);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  g.computeVertexNormals();return g;
}
