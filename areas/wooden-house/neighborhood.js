import { PLAYER_ONLY_LAYER } from '../../core/render-layers.js';
import { FRONT, BACK, SIDE } from './layout.js';
import { createFamilyPerson, createFamilyArmIK, groundSeatedFamilyPerson } from './family-humanoid.js';
import { createNpcWalk } from '../../core/humanoid/walk.js';
import { createAnimationDistanceGate } from '../../core/animation-distance.js';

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
  const car=(x,z,yaw,tint)=>makeNeighborhoodCar({group,part},street,x,z,yaw,tint);
  car(-12.4,20.0,Math.PI/2,0x709aaf);
  car(8.2,20.0,Math.PI/2,0xb98176);
  car(20.25,4,0,0xd4b66f);
  for(const [x,z] of [[-34,24],[-5,23.4],[11,23.4],[36,23.4],[-23,14],[23,14]])tree(street,x,z,1.2);
}

function makeNeighborhoodCar({group,part},parent,x,z,yaw,tint,moving=false){
    const p=group(moving?'Moving neighborhood car':'Parked neighborhood car',x,0,z,parent);p.rotation.y=yaw;
    const wheels=[];
    // Sedan: solid beltline, sculpted hood/trunk, dark glazing and a flat roof.
    const glass=0x557581,frame=0x354c53;
    part(p,tint,0,.48,0,1.43,.48,2.75);
    part(p,tint,0,.735,.91,1.36,.12,.82);
    part(p,tint,0,.735,-1.03,1.36,.12,.60);
    part(p,frame,0,.77,-.08,1.29,.08,1.50);
    part(p,glass,0,1.027,-.12,1.15,.47,.91);
    const roof=part(p,tint,0,1.302,-.12,1.27,.115,1.04);roof.name='Sedan cabin roof';
    // Windshields slope inward from the beltline toward the roof.
    for(const [end,bottom,top] of [[1,.66,.39],[-1,-.83,-.63]]){
      const y0=.815,y1=1.245,len=Math.hypot(y1-y0,top-bottom);
      const angle=Math.atan2(top-bottom,y1-y0);
      const border=part(p,frame,0,(y0+y1)/2,(bottom+top)/2,1.26,len+.035,.065);
      border.rotation.x=angle;
      const pane=part(p,glass,0,(y0+y1)/2,(bottom+top)/2+end*.041,1.10,len-.07,.018);
      pane.rotation.x=angle;
      pane.name=end===1?'Sedan windshield':'Sedan rear window';
    }
    for(const side of [-1,1]){
      for(const z of [-.41,.12])part(p,glass,side*.607,1.023,z,.025,.385,.48);
      for(const z of [-.65,-.145,.39])part(p,frame,side*.627,1.028,z,.04,.43,.052);
      part(p,tint,side*.648,1.25,-.12,.07,.065,1.04);
      part(p,tint,side*.70,.783,-.08,.064,.062,1.46);
      part(p,frame,side*.720,.59,-.06,.018,.29,.018);
      for(const z of [-.41,.12])part(p,0xc5c8bd,side*.731,.702,z-.18,.025,.041,.13);
      part(p,tint,side*.772,.93,.47,.20,.13,.18);
      part(p,frame,side*.856,.93,.45,.024,.09,.13);
      part(p,0x50616a,side*.68,.24,0,.075,.085,1.14);
      for(const z of [-.83,.83]){
        if(moving){
          const wheel=group('Traffic wheel',side*.73,.30,z,p);wheels.push(wheel);
          part(wheel,0x414950,0,0,0,.49,.21,.49,'round').rotation.z=Math.PI/2;
          part(wheel,0xc3c7c4,side*.115,0,0,.26,.045,.26,'round').rotation.z=Math.PI/2;
          part(wheel,0x727f84,side*.144,0,0,.014,.23,.037);
          part(wheel,0x727f84,side*.144,0,0,.014,.037,.23);
        }else{
          part(p,0x414950,side*.73,.30,z,.49,.21,.49,'round').rotation.z=Math.PI/2;
          part(p,0xc3c7c4,side*.845,.30,z,.26,.045,.26,'round').rotation.z=Math.PI/2;
        }
      }
      part(p,0xffedb8,side*.49,.55,1.39,.29,.14,.055);
      part(p,0xc5675a,side*.49,.55,-1.39,.29,.13,.055);
    }
    for(const z of [-1.40,1.40])part(p,0xc0c4c1,0,.29,z,1.35,.10,.09);
    part(p,frame,0,.48,1.382,.61,.18,.04);
    for(let i=0;i<3;i++)part(p,0xb2bbb9,0,.425+i*.052,1.409,.54,.018,.017);
    part(p,0xf3ecda,0,.47,-1.393,.31,.135,.022);
    part(p,0x686f71,0,.47,-1.409,.20,.034,.008);
    return {root:p,wheels};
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

// One precomputed ground-shadow texture for the outdoor scenery, independent of
// the renderer's shadow-map refresh. The approximate silhouettes are projected
// in the opposite direction to the sun (-24,30,46).
export function buildOutdoorShadows(THREE,scene){
  const minX=-45,maxX=45,minZ=-32,maxZ=40,res=384;
  const shapes=[];
  function box(x,z,w,d,h,alpha=.29,soft=.38){
    const dx=.8*h,dz=-1.5333*h;
    shapes.push({kind:'box',x:x+dx*.5,z:z+dz*.5,hx:w/2,hz:d/2,dx,dz,alpha,soft});
  }
  function crown(x,z,w,d,h,alpha=.31){
    shapes.push({kind:'ellipse',x:x+.8*h,z:z-1.5333*h,hx:w/2,hz:d/2,alpha,soft:.32});
  }
  // House, two identical planters, garden bed, kennel, tree house and playground.
  box(0,(FRONT+BACK)/2,SIDE*2,FRONT-BACK,6.6,.34,.46);
  for(const x of [-11.27,11.27])box(x,FRONT-.72,5.4,.88,1.5,.29,.24);
  box(6.5,10.5,5.34,2.88,.42,.22,.20);
  box(1.25,13.55,1.84,1.8,1.8,.32,.26);
  box(11.5,12.5,3.7,3.9,2.25,.33,.27);
  box(11.44,11.67,3.3,1.8,5.25,.34,.38);
  box(13.12,11.12,.86,.86,6.4,.28,.22);
  // Rounded, overlapping shade patches approximate the spreading cherry canopy.
  for(const [x,z,w,d,h] of [[10.1,10.6,3.4,3.0,6.7],[12.2,10.3,3.6,3.2,7.1],
    [14.8,10.7,3.9,3.1,6.9],[12.5,13.0,4.1,3.2,6.9]])crown(x,z,w,d,h,.30);
  box(11.25,9,1.95,3.05,1.15,.24,.22);
  box(-10.8,9.65,.9,2.3,1.7,.26,.22);
  box(-7.4,8.77,2.86,.6,2.2,.21,.25);
  box(-7.7,12.1,2.65,.58,.7,.23,.18);
  for(const [x,z,h] of [[-11.8,10,2.1],[-11,-3,1.8],[11,-4,2.2],[-17,9,2.4],[17,11,2.6],[-17,-12,2.8],[14,-14,2.8],
    [-34,24,2.4],[-5,23.4,2.4],[11,23.4,2.4],[36,23.4,2.4],[-23,14,2.4],[23,14,2.4]])crown(x,z,h*.95,h*.90,h,.28);
  for(const [x,z,w,d,h] of [[-24,27.6,7.1,5.5,4.7],[-11,27.6,7.1,5.5,6.0],[3,27.6,7.1,5.5,4.7],[17,27.6,7.1,5.5,4.7],[30,27.6,7.1,5.5,6.0],
    [-27,-4,5.5,7.1,4.7],[27,-4,5.5,7.1,6.0],[-27,9,5.5,7.1,6.0],[27,9,5.5,7.1,4.7]])box(x,z,w,d,h,.28,.38);
  for(const [x,z,w,d] of [[0,15,28,.14],[0,-10,28,.14],[-14,2.5,.14,25],[14,2.5,.14,25]])box(x,z,w,d,.95,.18,.16);
  for(const [x,z,w,d] of [[-12.4,20,2.85,1.45],[8.2,20,2.85,1.45],[20.25,4,1.45,2.85]])box(x,z,w,d,.72,.24,.18);
  const data=new Uint8Array(res*res*4);
  for(let row=0;row<res;row++)for(let col=0;col<res;col++){
    const x=minX+(col+.5)/res*(maxX-minX);
    // Plane rotated -PI/2 maps positive texture V toward negative world Z.
    const z=maxZ-(row+.5)/res*(maxZ-minZ);
    let opacity=0;
    if(!(Math.abs(x)<SIDE+.18&&z>BACK-.18&&z<FRONT+.18)){
      for(const sh of shapes){
        let dist;
        if(sh.kind==='ellipse')dist=(Math.hypot((x-sh.x)/sh.hx,(z-sh.z)/sh.hz)-1)*Math.min(sh.hx,sh.hz);
        else{
          // Sample the footprint swept along the horizontal sun projection.
          const qx=x-sh.x,qz=z-sh.z;
          const t=Math.max(-.5,Math.min(.5,(qx*sh.dx+qz*sh.dz)/(sh.dx*sh.dx+sh.dz*sh.dz)));
          const rx=Math.abs(qx-sh.dx*t)-sh.hx,rz=Math.abs(qz-sh.dz*t)-sh.hz;
          dist=Math.hypot(Math.max(0,rx),Math.max(0,rz))+Math.min(0,Math.max(rx,rz));
        }
        const coverage=1-THREE.MathUtils.smoothstep(dist,-sh.soft,sh.soft);
        opacity=Math.max(opacity,coverage*sh.alpha);
      }
    }
    const i=(row*res+col)*4;
    data[i]=54;data[i+1]=65;data[i+2]=52;data[i+3]=Math.round(opacity*255);
  }
  const map=new THREE.DataTexture(data,res,res,THREE.RGBAFormat);
  map.colorSpace=THREE.SRGBColorSpace;map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearFilter;map.needsUpdate=true;
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(maxX-minX,maxZ-minZ),new THREE.MeshBasicMaterial({
    map,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
  }));
  shadow.name='Neighborhood projected ground shadows';
  shadow.rotation.x=-Math.PI/2;shadow.position.set((minX+maxX)/2,.066,(minZ+maxZ)/2);
  scene.add(shadow);
  return shadow;
}

// Slow one-way residential traffic in the near lane. Parked cars occupy the
// opposite lane; moving cars never approach the playable garden or each other.
export function buildNeighborhoodTraffic(THREE,scene,builder,{reducedMotion=()=>false}={}){
  const root=builder.group('Neighborhood traffic',0,0,0,scene);
  const lane=17.42,start=-41,end=41,span=end-start,speed=3.1;
  const textureSize=32,rgba=new Uint8Array(textureSize*textureSize*4);
  for(let y=0;y<textureSize;y++)for(let x=0;x<textureSize;x++){
    const i=(y*textureSize+x)*4,r=Math.hypot((x+.5)/textureSize*2-1,(y+.5)/textureSize*2-1);
    rgba[i]=42;rgba[i+1]=49;rgba[i+2]=47;rgba[i+3]=Math.round(91*Math.pow(Math.max(0,1-r),.65));
  }
  const map=new THREE.DataTexture(rgba,textureSize,textureSize,THREE.RGBAFormat);
  map.colorSpace=THREE.SRGBColorSpace;map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearFilter;map.needsUpdate=true;
  const geo=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),mat=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false});
  const cars=[[-28,0x729db9],[13,0xd9a064]].map(([x,tint],i)=>{
    const car=makeNeighborhoodCar(builder,root,x,lane,Math.PI/2,tint,true);
    car.root.name='Neighborhood passing car '+(i+1);
    const shadow=new THREE.Mesh(geo,mat);
    shadow.name='Passing car contact shadow '+(i+1);shadow.scale.set(3.6,1,2.05);root.add(shadow);
    return {...car,shadow,x};
  });
  let elapsed=0;
  function pose(t){
    cars.forEach(({root:car,wheels,shadow,x})=>{
      const next=start+((x-start+t*speed)%span);
      car.position.x=next;
      wheels.forEach(w=>{w.rotation.x=t*speed/.245;});
      // Hide only in the end margins, beyond the modeled street's useful view.
      car.visible=next>start+1.5&&next<end-1.5;
      shadow.visible=car.visible;
      shadow.position.set(next,.072,lane);
    });
  }
  pose(0);
  return {reset(){elapsed=0;pose(0);},update(dt,player){
    if(reducedMotion()||!Number.isFinite(dt)||dt<=0)return;
    if(player&&Math.abs(player.x)<SIDE&&player.z>BACK&&player.z<FRONT)return;
    elapsed+=Math.min(dt,.15);pose(elapsed);
  }};
}

// Residents are scenery only, on the opposite side of the fence and road.
export function buildNeighborhoodResidents(THREE,scene,builder,{reducedMotion=()=>false}={}){
  const {group,part}=builder;
  const root=group('Neighborhood residents',0,0,0,scene);
  const skin=[0xd59d77,0xc48863,0xe3b58c,0xa96e52];
  const create=(name,x,z,yaw,shirt,pants,idx,opts={})=>{
    const actor=createFamilyPerson(builder,root,name,{x,y:.045,z,skin:skin[idx%4],hair:[0x61504a,0x684a35,0x3d302b,0x594338][idx%4],
      shirt,pants,height:1.73,hairstyle:idx%2?'bun':'side_parted',...opts});
    actor.root.rotation.y=yaw;
    actor.gate=createAnimationDistanceGate();
    return actor;
  };
  const reader=create('Neighbor reading newspaper',-8.75,23.55,Math.PI,0x73949b,0x777264,0,{facialHair:'mustache',height:1.76});
  reader.legs.forEach((leg,i)=>{
    leg.rotation.set(-Math.PI*.48,0,i?.06:-.06);
    reader.knees[i].rotation.x=Math.PI*.48;
    reader.ankles[i].rotation.x=0;
  });
  groundSeatedFamilyPerson(reader,.045);
  const hip=reader.rig.joints.get('hips');
  const hipPoint=reader.root.worldToLocal(hip.getWorldPosition(new THREE.Vector3()));
  const chairY=Math.max(.28,reader.root.position.y+hipPoint.y-.09);
  const chair=group('Neighbor porch reading chair',-8.75,0,23.66);
  part(chair,0xad825b,0,chairY,0,.66,.105,.59);
  part(chair,0x8c684e,0,chairY+.40,.29,.66,.75,.10);
  for(const sx of [-1,1])for(const sz of [-1,1])part(chair,0x8c684e,sx*.25,chairY/2,sz*.23,.095,chairY,.095);
  const paper=group('Open newspaper',0,hipPoint.y+.35,.38,reader.root);
  paper.rotation.x=-.30;
  for(const side of [-1,1]){
    const page=group('Newspaper page',side*.145,0,0,paper);page.rotation.y=side*.07;
    part(page,0xf2eee0,0,0,0,.285,.35,.018);
    part(page,0x65727a,0,.131,.012,.235,.034,.007);
    part(page,0xa4b0ad,-.066,.047,.012,.082,.092,.007);
    for(let i=0;i<6;i++)part(page,0x87908f,i<3?.042:0,.078-i*.040,.012,i<3?.102:.22,.009,.007);
  }
  const readIK=[createFamilyArmIK(reader,0),createFamilyArmIK(reader,1)];
  const local=new THREE.Vector3(),handQ=new THREE.Quaternion();
  function readPose(t){
    paper.rotation.x=-.30+.035*Math.sin(t*.85);
    reader.head.rotation.x=.24+.05*Math.sin(t*1.2);
    reader.head.rotation.y=.09*Math.sin(t*.7);
    paper.updateWorldMatrix(true,false);
    for(let i=0;i<2;i++){
      local.set(i===0?-.265:.265,-.12,0);
      paper.localToWorld(local);reader.root.worldToLocal(local);readIK[i](local,handQ);
    }
  }
  const gardener=create('Neighbor watering flowers',5.10,23.60,Math.PI/2,0xbb8396,0x7a8b62,1);
  const planter=group('Neighbor flower watering bed',6.12,0,23.64);
  part(planter,0xb07e55,0,.18,0,1.06,.33,.82);
  part(planter,0x70563e,0,.354,0,.93,.026,.70);
  for(let i=0;i<5;i++){
    const x=(i-2)*.17,z=(i%2-.5)*.25;
    part(planter,0x548a52,x,.50,z,.035,.26,.035,'round');
    part(planter,[0xe7bc66,0xe399a7,0xa9a0cf][i%3],x,.66,z,.15,.12,.15,'ball');
  }
  const can=group('Neighbor watering can',.22,.78,.38,gardener.root);
  part(can,0x6f9fa9,0,0,0,.27,.29,.24,'round');
  part(can,0x6f9fa9,0,.09,.20,.065,.07,.37).rotation.x=-.24;
  part(can,0xc3d9d6,0,.13,.39,.11,.09,.09,'ball');
  part(can,0x567b84,0,.16,-.04,.22,.055,.16,'round');
  const waterIK=createFamilyArmIK(gardener,1);
  const drops=group('Neighbor watering droplets',5.97,0,23.60,root);
  const dropMeshes=Array.from({length:9},()=>part(drops,0x9bcfe7,0,0,0,.045,.105,.045,'ball',false));
  function waterPose(t){
    const tilt=.15+.32*(.5+.5*Math.sin(t*.9));
    can.rotation.x=tilt;
    gardener.head.rotation.x=.24;
    waterIK(local.set(.22,.89,.36),handQ);
    dropMeshes.forEach((m,i)=>{const q=(t*1.5+i/9)%1;
      m.position.set(.12+q*.17,.91-q*.58,(i%3-1)*.075);});
  }
  const sweeper=create('Neighbor sweeping porch',15.15,23.55,Math.PI,0xd4a267,0x71818b,2);
  const broom=group('Neighbor broom',.20,.70,.33,sweeper.root);
  part(broom,0x99704c,0,.12,0,.043,1.22,.043,'round');
  part(broom,0xc5a36e,0,-.52,0,.27,.22,.16);
  for(let i=0;i<5;i++)part(broom,0xb58b58,(i-2)*.05,-.62,0,.025,.10,.14);
  const sweepIK=createFamilyArmIK(sweeper,1);
  function sweepPose(t){
    const swing=Math.sin(t*2.0);
    broom.position.x=.20+swing*.27;broom.rotation.z=-swing*.24;
    sweeper.head.rotation.x=.18;sweepIK(local.set(broom.position.x,.88,.33),handQ);
    sweeper.rig.joints.get('chest').rotation.y=.12*swing;
  }
  const talkA=create('Neighbor chatting A',-24.95,23.50,Math.PI/2,0x829d74,0x8d7769,3);
  const talkB=create('Neighbor chatting B',-23.75,23.50,-Math.PI/2,0xbd8c74,0x688390,2,{hairstyle:'short'});
  function talkPose(actor,t){
    const q=Math.sin(t*1.9);
    actor.head.rotation.x=.06*Math.sin(t*2.7);
    actor.arms[0].rotation.set(-.48-.23*q,0,-.25);
    actor.elbows[0].rotation.x=-.72-.15*Math.sin(t*2.2);
  }
  const walker=create('Neighbor walking on sidewalk',-3.8,21.51,Math.PI/2,0x8b8fc0,0x657e73,0,{hairstyle:'short'});
  const walk=createNpcWalk(walker.rig,{strideScale:.92});
  const actors=[reader,gardener,sweeper,talkA,talkB,walker];
  const shadowGeo=new THREE.CircleGeometry(1,18).rotateX(-Math.PI/2);
  const shadowMat=new THREE.MeshBasicMaterial({color:0x48584a,transparent:true,opacity:.20,depthWrite:false});
  actors.forEach(a=>{
    a.shadow=new THREE.Mesh(shadowGeo,shadowMat);
    a.shadow.name=a.root.name+' contact shadow';a.shadow.scale.set(.31,1,.25);root.add(a.shadow);
  });
  let elapsed=0;
  function shadows(){for(const a of actors)a.shadow.position.set(a.root.position.x,.081,a.root.position.z);}
  function reset(){
    elapsed=0;walker.root.position.x=-3.8;walker.root.rotation.y=Math.PI/2;walk.reset();
    readPose(0);waterPose(0);sweepPose(0);talkPose(talkA,0);talkPose(talkB,1.8);shadows();
  }
  reset();
  return {reset,update(dt,player){
    if(reducedMotion()||!Number.isFinite(dt)||dt<=0)return;
    if(player&&Math.abs(player.x)<SIDE&&player.z>BACK&&player.z<FRONT)return;
    elapsed+=Math.min(dt,.15);
    const oldX=walker.root.position.x,period=14,progress=(elapsed%period)/period;
    walker.root.position.x=-3.8+6.6*(progress<.5?progress*2:2-progress*2);
    walker.root.rotation.y=progress<.5?Math.PI/2:-Math.PI/2;
    const distance=Math.abs(walker.root.position.x-oldX);
    if(reader.gate(dt,player,reader.root.position))readPose(elapsed);
    if(gardener.gate(dt,player,gardener.root.position))waterPose(elapsed);
    if(sweeper.gate(dt,player,sweeper.root.position))sweepPose(elapsed);
    if(talkA.gate(dt,player,talkA.root.position))talkPose(talkA,elapsed);
    if(talkB.gate(dt,player,talkB.root.position))talkPose(talkB,elapsed+1.8);
    walk.update(distance,dt);shadows();
  }};
}
