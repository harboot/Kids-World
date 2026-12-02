import { PLAYER_ONLY_LAYER } from '../../core/render-layers.js';

// Purely decorative, static scenery. Every mesh is created through the
// house builder, so the existing primitive/color instancing batches apply.
export function buildNeighborhood(parent,{group,part}){
  const street=group('Residential neighborhood',0,0,0,parent);
  const road=0x939ba0,walk=0xc6c3b8,curb=0xe1dcd1,grass=0xa5c486;
  part(street,road,0,.002,18.65,85,.034,5.1);
  for(const z of [15.79,21.51]){
    part(street,walk,0,.025,z,85,.055,.86);
    part(street,curb,0,.061,z+(z<18.65?.39:-.39),85,.072,.13);
  }
  for(let x=-40;x<=40;x+=4.8)part(street,0xeee8cd,x,.027,18.65,2.0,.014,.105);
  // Side roads run toward the distant rear of the block.
  for(const sign of [-1,1]){
    const x=sign*19.1;
    part(street,road,x,.003,1.6,4.7,.035,29);
    for(const dx of [-2.8,2.8])part(street,walk,x+dx,.023,1.6,.85,.054,29);
    for(let z=-11;z<=13;z+=4.8)part(street,0xeee8cd,x,.027,z,.10,.014,2.1);
    for(let i=0;i<7;i++)part(street,0xf1ead8,x-1.8+i*.60,.033,16.95,.33,.017,1.8);
  }
  function tree(p,x,z,h=1){
    part(p,0x82654b,x,.77*h,z,.24*h,1.54*h,.24*h,'round');
    for(const [dx,y,dz] of [[0,1.95,0],[-.38,1.58,.06],[.38,1.65,-.08]]){
      part(p,0x729956,x+dx*h,y*h,z+dz*h,1.3*h,1.46*h,1.25*h,'facet');
    }
  }
  function lamp(x,z){
    const p=group('Residential street lamp',x,0,z,street);
    part(p,0x596a6a,0,1.39,0,.095,2.78,.095,'round');
    part(p,0x697a76,0,.14,0,.24,.28,.24,'round');
    part(p,0x596a6a,0,2.75,.19,.10,.10,.44);
    part(p,0x576966,0,2.70,.40,.42,.14,.28);
    part(p,0xffebad,0,2.61,.40,.33,.045,.21,'box',false);
  }
  for(const x of [-32,-20,-8,5,18,30,40])lamp(x,21.75);
  for(const side of [-1,1])for(const z of [-8,3,12])lamp(side*22.05,z);

  function house({x,z,yaw=0,tint,roof,accent,style=0,index}){
    const p=group('Neighbor house '+index,x,0,z,street);p.rotation.y=yaw;
    const w=7.1,d=5.5,h=style===1?4.65:3.35;
    part(p,grass,0,.006,-.65,10.9,.025,10.3);
    part(p,0xb6a79b,0,.13,0,w+.22,.25,d+.18);
    part(p,tint,0,h/2+.25,0,w,h,d);
    // Roof slopes rise toward the central ridge; stacked small gable
    // sections close the triangular ends without extra geometry types.
    const top=h+.25,rise=1.36,pitch=Math.atan2(rise,w/2);
    for(const side of [-1,1]){
      const r=part(p,roof,side*w/4,top+rise/2,0,Math.hypot(w/2,rise)+.36,.18,d+.58);
      r.rotation.z=-side*pitch;
      part(p,accent,side*(w/2+.10),top-.02,0,.12,.19,d+.62);
    }
    for(let i=0;i<7;i++){
      const level=(i+.5)/7;
      part(p,tint,0,top+rise*level,0,w*(1-(i+1)/7)+.025,rise/7-.003,d-.025);
    }
    part(p,roof,0,top+rise+.04,0,.16,.16,d+.61);
    part(p,0x9d7867,2.35,top+1.05,.65,.48,1.32,.48);
    part(p,0xb19483,2.35,top+1.75,.65,.60,.12,.60);
    const facade=-d/2;
    function window(x,y,width=1.05){
      part(p,accent,x,y,facade-.065,width+.18,1.22,.12);
      part(p,0xb3d6df,x,y,facade-.14,width,.99,.035);
      part(p,0xf6e6d3,x,y,facade-.17,.055,1.01,.027);
      part(p,0xf6e6d3,x,y,facade-.172,width,.055,.027);
      part(p,0xd9c9b4,x,y-.59,facade-.17,width+.26,.10,.23);
      for(const side of [-1,1])part(p,roof,x+side*(width/2+.25),y,facade-.08,.26,1.11,.065);
    }
    window(-2.15,1.97);window(2.13,1.97);
    if(style===1){window(-2.13,3.85);window(0,3.85);window(2.13,3.85);}
    else if(style===2){
      part(p,accent,0,top+.53,facade-.065,.82,.76,.12);
      part(p,0xb3d6df,0,top+.53,facade-.14,.62,.56,.035);
    }
    part(p,accent,0,1.37,facade-.075,1.19,2.26,.14);
    part(p,roof,0,1.36,facade-.16,.99,2.04,.055);
    part(p,0xd9bd75,.36,1.25,facade-.205,.085,.085,.075,'ball');
    part(p,0xc7ae94,0,.12,facade-.47,2.2,.24,.94);
    part(p,roof,0,2.63,facade-.45,2.48,.16,1.0);
    for(const side of [-1,1])part(p,accent,side*1.04,1.39,facade-.82,.10,2.40,.10);
    part(p,0xd1c0a7,0,.034,-4.25,1.23,.033,2.1);
    // Garden fences have a central entry and decorative shrub beds.
    for(const side of [-1,1]){
      part(p,0xe4d9c3,side*3.03,.49,-5.25,3.65,.09,.10);
      for(let j=0;j<8;j++)part(p,0xf0e4d0,side*(1.45+j*.43),.44,-5.25,.11,.88,.12);
      for(let j=0;j<3;j++)part(p,0x83aa62,side*(1.55+j*.64),.32,facade-.55,.72,.64,.68,'facet');
      part(p,0xa77554,side*1.8,.20,facade-.27,.75,.40,.28);
      for(let j=0;j<3;j++)part(p,j%2?0xe7be60:0xe392a1,side*1.8+(j-1)*.22,.51,facade-.28,.16,.23,.18,'ball');
    }
    part(p,0x92785d,1.35,.43,-4.78,.10,.86,.10);
    part(p,accent,1.35,.92,-4.78,.36,.32,.48,'ball');
    part(p,0xd26e54,1.55,1.05,-4.78,.055,.19,.10);
    tree(p,-4.45,-1.4,1.15);tree(p,4.4,1.8,.85);
  }
  const designs=[
    [-24,27.6,0,0xe4c2a4,0x9b6458,0xeed7bb,0],
    [-11,27.6,0,0xc2d5ce,0x727b91,0xe4e8df,1],
    [3,27.6,0,0xe4d4b0,0xb07a64,0xf0dfc6,2],
    [17,27.6,0,0xd5b8be,0x8d6a77,0xf0dcd6,0],
    [30,27.6,0,0xc8d7b5,0x687b6d,0xe4e6c9,1],
    [-27,-4,-Math.PI/2,0xdac5b0,0x986959,0xeee0cc,2],
    [27,-4,Math.PI/2,0xc9d9ce,0x758e83,0xe2ebdf,1],
    [-27,9,-Math.PI/2,0xd8c9ab,0x9c7b5e,0xf1e1cd,1],
    [27,9,Math.PI/2,0xe0bfc0,0x997274,0xf1e1d5,0]
  ];
  designs.forEach(([x,z,yaw,tint,roof,accent,style],index)=>house({x,z,yaw,tint,roof,accent,style,index:index+1}));
  function car(x,z,yaw,tint){
    const p=group('Parked neighborhood car',x,0,z,street);p.rotation.y=yaw;
    part(p,tint,0,.51,0,1.43,.58,2.75,'box');
    part(p,tint,0,.96,-.16,1.31,.51,1.46,'ball');
    part(p,0x9cb8c7,0,1.03,.45,1.13,.39,.55,'ball');
    part(p,0x9cb8c7,0,1.01,-.79,1.12,.33,.36,'ball');
    for(const side of [-1,1]){
      part(p,0x9cb8c7,side*.65,.98,-.16,.045,.31,1.05);
      for(const z of [-.83,.83]){
        part(p,0x414950,side*.73,.30,z,.49,.21,.49,'round').rotation.z=Math.PI/2;
        part(p,0xc3c7c4,side*.845,.30,z,.26,.045,.26,'round').rotation.z=Math.PI/2;
      }
      part(p,0xffedb8,side*.49,.55,1.39,.29,.14,.055);
      part(p,0xc5675a,side*.49,.55,-1.39,.29,.13,.055);
    }
    for(const z of [-1.43,1.43])part(p,0xc0c4c1,0,.32,z,1.36,.10,.08);
  }
  car(-12.4,20.0,Math.PI/2,0x709aaf);
  car(8.2,20.0,Math.PI/2,0xb98176);
  car(20.25,4,0,0xd4b66f);
  for(const [x,z] of [[-34,24],[-5,23.4],[11,23.4],[36,23.4],[-23,14],[23,14]])tree(street,x,z,1.2);
}

// Decorative atmosphere, excluded from the overhead/drone view and collisions.
export function buildNeighborhoodAtmosphere(THREE,scene,{reducedMotion=()=>false}={}){
  const root=new THREE.Group();
  root.name='Wooden House outdoor atmosphere';
  scene.add(root);
  const playerOnly=mesh=>{mesh.layers.set(PLAYER_ONLY_LAYER);return mesh;};
  scene.background=new THREE.Color(0xb9dcec);
  // Warm horizon fading into clear blue overhead, with vertex colors.
  const skyGeometry=new THREE.SphereGeometry(82,40,24);
  const position=skyGeometry.attributes.position;
  const colors=new Float32Array(position.count*3);
  const horizon=new THREE.Color(0xffe8c7),lowBlue=new THREE.Color(0xc7e6ef),zenith=new THREE.Color(0x83bce6);
  const tint=new THREE.Color();
  for(let i=0;i<position.count;i++){
    const y=position.getY(i)/82;
    tint.copy(horizon).lerp(lowBlue,THREE.MathUtils.smoothstep(y,-.06,.22));
    tint.lerp(zenith,THREE.MathUtils.smoothstep(y,.20,.92));
    tint.toArray(colors,i*3);
  }
  skyGeometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
  const sky=playerOnly(new THREE.Mesh(skyGeometry,new THREE.MeshBasicMaterial({
    vertexColors:true,side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:false
  })));
  sky.name='Neighborhood gradient sky';sky.renderOrder=-100;sky.frustumCulled=false;root.add(sky);
  const sunPosition=new THREE.Vector3(-24,30,46);
  const sun=playerOnly(new THREE.Mesh(new THREE.SphereGeometry(2.45,24,16),
    new THREE.MeshBasicMaterial({color:0xfff1af,toneMapped:false,fog:false})));
  sun.name='Neighborhood sun';sun.position.copy(sunPosition);root.add(sun);
  // Procedural soft glow, no canvas or downloaded textures.
  const size=64,data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const r=Math.hypot((x+.5)/size*2-1,(y+.5)/size*2-1),i=(y*size+x)*4;
    data[i]=255;data[i+1]=229;data[i+2]=164;
    data[i+3]=Math.round(115*Math.pow(Math.max(0,1-r),2.2));
  }
  const glowMap=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
  glowMap.colorSpace=THREE.SRGBColorSpace;glowMap.magFilter=THREE.LinearFilter;glowMap.minFilter=THREE.LinearFilter;
  glowMap.needsUpdate=true;
  const glow=playerOnly(new THREE.Sprite(new THREE.SpriteMaterial({
    map:glowMap,transparent:true,depthWrite:false,fog:false,toneMapped:false
  })));
  glow.name='Neighborhood sun halo';glow.position.copy(sunPosition).multiplyScalar(1.035);
  glow.scale.set(15,15,1);root.add(glow);
  // Each cloud is a single instanced draw call with shared geometry/material.
  const cloudGeo=new THREE.SphereGeometry(.5,12,8);
  const cloudMat=new THREE.MeshBasicMaterial({color:0xffffff,fog:false,toneMapped:false});
  const puff=[
    [-1.65,-.10,.02,2.60,1.20,1.90,0xe3edf3],
    [-.70,.28,.05,2.80,1.85,2.05,0xf8fbfc],
    [.36,.60,-.15,3.00,2.25,2.20,0xfffdf8],
    [1.55,.10,.03,2.70,1.60,2.05,0xf4f8fb],
    [.65,-.33,.40,3.75,1.25,2.12,0xe6eff4],
    [-.95,-.40,.34,2.50,1.00,1.85,0xdce9f0]
  ];
  const cloudSpecs=[
    [-34,17,31,1.60,.20],[-7,22,37,1.55,1.85],[23,19,38,1.80,3.1],
    [37,22,5,1.75,4.6],[-37,21,-8,1.60,2.4],[-12,25,-35,1.50,5.2],
    [24,17,-29,1.40,.9]
  ];
  const dummy=new THREE.Object3D(),color=new THREE.Color();
  const clouds=cloudSpecs.map(([x,y,z,scale,phase],i)=>{
    const mesh=playerOnly(new THREE.InstancedMesh(cloudGeo,cloudMat,puff.length));
    mesh.name='Neighborhood floating cloud '+(i+1);
    puff.forEach(([px,py,pz,w,h,d,c],j)=>{
      dummy.position.set(px,py,pz);dummy.scale.set(w,h,d);dummy.updateMatrix();
      mesh.setMatrixAt(j,dummy.matrix);mesh.setColorAt(j,color.setHex(c));
    });
    mesh.computeBoundingSphere();mesh.scale.setScalar(scale);root.add(mesh);
    return {mesh,x,y,z,phase};
  });
  const birds=[];
  const birdMat=new THREE.MeshBasicMaterial({color:0x626f78,side:THREE.DoubleSide,toneMapped:false,fog:false});
  const wingGeo=new THREE.BufferGeometry();
  wingGeo.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,.48,0,-.12,.17,0,.12],3));
  wingGeo.computeVertexNormals();
  for(let i=0;i<5;i++){
    const bird=new THREE.Group();bird.name='Neighborhood flying bird '+(i+1);
    const left=playerOnly(new THREE.Mesh(wingGeo,birdMat)),right=playerOnly(new THREE.Mesh(wingGeo,birdMat));
    left.scale.x=-1;bird.add(left,right);root.add(bird);
    birds.push({bird,left,right});
  }
  let elapsed=0;
  function pose(t){
    for(const {mesh,x,y,z,phase} of clouds){
      mesh.position.set(x+Math.sin(t*.055+phase)*6,y+Math.sin(t*.037+phase)*.30,z+Math.cos(t*.040+phase)*2);
    }
    birds.forEach(({bird,left,right},i)=>{
      const angle=t*.11-i*.055,spread=i*.72;
      bird.position.set(-5+Math.sin(angle)*24+(i%2?spread:-spread),
        12.8+i*.24+Math.sin(angle*2+i)*.25,24+Math.cos(angle)*8-i*.65);
      bird.rotation.y=Math.atan2(Math.cos(angle)*24,-Math.sin(angle)*8);
      const flap=Math.sin(t*5-i*.6)*.55;
      left.rotation.z=-flap;right.rotation.z=flap;
    });
  }
  pose(0);
  return {
    reset(){elapsed=0;pose(0);},
    update(dt,player){
      if(reducedMotion()||!Number.isFinite(dt)||dt<=0)return;
      if(player&&Math.abs(player.x)<8.65&&player.z>-5.4&&player.z<5.7)return;
      elapsed+=Math.min(dt,.15);pose(elapsed);
    }
  };
}
