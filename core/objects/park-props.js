import {addGroup} from '../geometry.js';

export function createParkBenchModel(THREE,{parent,mesh,matte,box,batchParts=()=>{},name='Wooden park bench'}){
  const root=addGroup(THREE,parent,name);
  const wood=[matte(0xc58d55),matte(0xdbaa70)],metal=matte(0x3f625a);
  // Rounded proportions, five seat boards and three separate backrest slats.
  for(let i=0;i<5;i++)mesh(box,wood[i%2],0,.45,-.19+i*.105,1.42,.075,.092,root);
  for(let i=0;i<3;i++){
    const slat=mesh(box,wood[i%2],0,.66+i*.115,-.235-i*.026,1.42,.095,.07,root);
    slat.rotation.x=-.16;
  }
  for(const side of [-1,1]){
    const x=side*.55;
    for(const z of [-.2,.19])mesh(box,metal,x,.21,z,.085,.42,.085,root);
    mesh(box,metal,x,.39,0,.095,.08,.53,root);
    const back=mesh(box,metal,x,.65,-.27,.086,.56,.083,root);back.rotation.x=-.16;
    mesh(box,metal,side*.70,.55,.14,.075,.22,.075,root);
    mesh(box,wood[1],side*.70,.67,-.015,.12,.065,.43,root);
  }
  mesh(box,metal,0,.21,-.19,1.12,.072,.065,root);
  batchParts(root);
  return root;
}

export function createToySailboatModel(THREE,{parent,mesh,matte,round,box,batchParts=()=>{},name='Toy sailboat'}){
  const boat=addGroup(THREE,parent,name),body=addGroup(THREE,boat,'Rocking sailboat');
  mesh(round,matte(0xbe8552),0,.12,0,.34,.17,.65,body);
  mesh(round,matte(0xf3c77e),0,.25,0,.30,.07,.56,body);
  mesh(box,matte(0x936d45),0,.69,0,.055,.98,.055,body);
  const sail=new THREE.Shape();sail.moveTo(0,0);sail.lineTo(.45,0);sail.lineTo(0,.72);sail.closePath();
  const sm=new THREE.Mesh(new THREE.ShapeGeometry(sail),new THREE.MeshLambertMaterial({color:0xf5d77e,side:THREE.DoubleSide}));
  sm.position.set(0,.42,0);sm.rotation.y=Math.PI/2;body.add(sm);
  batchParts(body);return {root:boat,body};

}

// Build from a world-space ground sampler; return deck elevation for actors.
export function createArchedBridgeModel(THREE,{parent,mesh,matte,box,batchParts=()=>{},ground,bx=0,bz=0,half=3.85,n=28,name='Arched wooden bridge'}){
  if(!Number.isFinite(half)||half<=0||!Number.isInteger(n)||n<1||n>256||typeof ground!=='function')
    throw new RangeError('Invalid bridge dimensions or ground sampler');
  const bridge=addGroup(THREE,parent,name);
  const ends=[ground(bx,bz-half),ground(bx,bz+half)];
  const deckY=z=>ends[0]+(ends[1]-ends[0])*(z-bz+half)/(2*half)+.035+.63*Math.max(0,1-((z-bz)/half)**2);
  const beam=(x,y1,z1,y2,z2,width,depth,mat)=>{
    const b=mesh(box,mat,x,(y1+y2)/2,(z1+z2)/2,width,depth,Math.hypot(y2-y1,z2-z1),bridge);
    b.rotation.x=-Math.atan2(y2-y1,z2-z1);
  };
  for(let i=0;i<n;i++){
    const a=bz-half+i*2*half/n,b=a+2*half/n;
    beam(bx,deckY(a),a,deckY(b),b,1.32,.13,matte(i%3===0?0xb98452:0xd6a36b));
  }
  for(const side of [-1,1]){
    const x=bx+side*.63;
    for(let i=0;i<4;i++){
      const z=bz-half+2*half*i/3,y=deckY(z);
      mesh(box,matte(0x9b6a42),x,y+.36,z,.13,.82,.14,bridge);
      if(i<3){const next=bz-half+2*half*(i+1)/3,mid=(z+next)/2;
        for(const h of [.30,.68]){beam(x,y+h,z,deckY(mid)+h,mid,.09,.095,matte(0xbe8b58));beam(x,deckY(mid)+h,mid,deckY(next)+h,next,.09,.095,matte(0xbe8b58));}
      }
      if(i===1||i===2)mesh(box,matte(0x936644),x,(y+ground(x,z))/2,z,.17,y-ground(x,z),.18,bridge);
    }
  }
  for(const child of bridge.children){child.position.x-=bx;child.position.z-=bz;}
  bridge.position.set(bx,0,bz);batchParts(bridge);return {root:bridge,deckY,footprint:{halfX:.76,halfZ:half}};
}


// Short joinable farm-style fence. All callers use the same 1.92-unit span.
export function buildShortWoodenFence(root,{mesh,matte,box,batchParts=()=>{}}){
  const b=(c,x,y,z,w,h,d)=>mesh(box,matte(c),x,y,z,w,h,d,root);
  for(const p of [-.84,0,.84]){
    b(0x98663d,p,.45,0,.15,.9,.16);
    b(0xc18d55,p,.92,0,.20,.09,.20);
  }
  for(const y of [.30,.64])b(0xc49a66,0,y,0,1.92,.14,.10);
  batchParts(root);return root;
}
