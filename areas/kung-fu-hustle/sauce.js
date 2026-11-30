import { createHumanoidCharacter } from '../../core/humanoid/character-builder.js';
import { createCourtyardArm } from './courtyard-arm.js';
import { EYE_HEIGHT } from '../../core/player.js';

export const wellPosition = Object.freeze({ x: -11.12, z: 5.14 });
export const saucePosition = Object.freeze({ x: -9.62, z: 5.80 });
const drawTime = 2.2, washTime = 5.4;
const clamp = v => Math.max(0, Math.min(1, v));
const ease = v => { v = clamp(v); return v*v*(3-2*v); };
const mix = (a,b,t) => a+(b-a)*t;

export function buildSauce(THREE, scene, layout, sound=()=>{}) {
  const root = new THREE.Group();
  root.name = 'Sauce — barber';
  root.position.set(saucePosition.x,0,saucePosition.z);
  root.rotation.y = -Math.PI/2;
  scene.add(root);
  const mat = new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.9});
  const skin=0xbb8967, hair=0x252423, cloth=0x867b6a;
  function group(parent,name,x=0,y=0,z=0) {
    const g=new THREE.Group(); g.name=name; g.position.set(x,y,z); parent.add(g); return g;
  }
  function batch(parent,name,fn) {
    const positions=[], colors=[], color=new THREE.Color();
    function add(geometry,paint,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0) {
      geometry.scale(sx,sy,sz); geometry.rotateX(rx); geometry.rotateY(ry); geometry.rotateZ(rz); geometry.translate(x,y,z);
      const p=geometry.getAttribute('position'), i=geometry.getIndex(); color.setHex(paint);
      for(let k=0;k<(i?i.count:p.count);k++){const n=i?i.getX(k):k;positions.push(p.getX(n),p.getY(n),p.getZ(n));colors.push(color.r,color.g,color.b);}
      geometry.dispose();
    }
    const o=(p,x,y,z,a,b,c,w=10,h=6)=>add(new THREE.SphereGeometry(1,w,h),p,x,y,z,a,b,c);
    const b=(p,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>add(new THREE.BoxGeometry(w,h,d),p,x,y,z,1,1,1,rx,ry,rz);
    const t=(p,x,y,z,a,b,h,n=10)=>add(new THREE.CylinderGeometry(a,b,h,n),p,x,y,z);
    fn(o,b,t,add);
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();
    const m=new THREE.Mesh(g,mat);m.name=name;m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
  }
  const rig=createHumanoidCharacter({
    id:'sauce-barber',body:{preset:'slim',shoulderWidth:.41,hipWidth:.212,handPose:'grip'},
    skin:{color:'#bb8967'},face:{preset:'oval',eyebrowShape:'angled'},
    hair:{style:'short',color:'#252423'},
    clothing:{top:{style:'sleeveless_vest',color:'#867b6a'},bottom:{style:'shorts',color:'#867b6a'},footwear:{style:'sandals'}}
  },{profile:{dimensions:{upperArmLength:.28,forearmLength:.28},joints:{
    hips:{position:[0,.84,0]},spine:{position:[0,.15,0]},chest:{position:[0,.18,0]},
    neck:{position:[0,.24,0]},head:{position:[0,.09,0]},
    leftShoulder:{position:[.205,.14,0]},rightShoulder:{position:[-.205,.14,0]}
  }},hooks:{parts:{
    // Bare torso and plaid shorts/feet are specialized legacy costume geometry.
    torso(){},neck(){},hips(){},leg(){},foot(){}
  }}});
  root.add(rig.root);
  const torso=rig.joints.get('hips');
  batch(torso,'Slim bare chest and protruding belly',(o,b,t,add)=>{
    // One continuous torso: broad, flat chest tapering into a modest forward belly.
    // Rings carry the silhouette instead of separate chest and stomach spheres.
    const rings=[[-.17,.142,.106,.01],[-.09,.183,.143,.035],
      [.03,.204,.177,.060],[.14,.204,.166,.045],[.26,.19,.134,.006],
      [.39,.218,.128,0],[.49,.218,.112,-.008],[.55,.104,.078,0]];
    const pos=[], n=14;
    function v(k,j){
      const [y,w,d,z]=rings[k], a=j*2*Math.PI/n;
      return [Math.sin(a)*w,y,z+Math.cos(a)*d];
    }
    for(let k=0;k<rings.length-1;k++)for(let j=0;j<n;j++){
      const a=v(k,j),b=v(k,j+1),c=v(k+1,j+1),d=v(k+1,j);
      pos.push(...a,...b,...c,...a,...c,...d);
    }
    for(let j=0;j<n;j++){
      pos.push(0,rings[0][0],rings[0][3],...v(0,j+1),...v(0,j));
      const k=rings.length-1;
      pos.push(0,rings[k][0],rings[k][3],...v(k,j),...v(k,j+1));
    }
    const body=new THREE.BufferGeometry();
    body.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    add(body,skin,0,0,0);
    t(skin,0,.59,0,.065,.087,.15);
    o(0x936448,0,.028,.239,.009,.008,.004,6,4);
  });
  const head=rig.joints.get('head');
  // Anchor the shrinking foam at the scalp, not at the neck pivot.
  const foam=group(head,'Sauce shampoo foam',0,.225,0);
  batch(foam,'Soap bubbles on wet hair',(o)=>{
    o(0xf2eee2,0,.047,0,.043,.029,.040,7,5);
    for(let i=0;i<8;i++){
      const angle=i*Math.PI/4;
      const y=.014+(i%2)*.008;
      o(0xf2eee2,Math.sin(angle)*.065,y,Math.cos(angle)*.055,.039,.031,.036,7,5);
    }
  });
  // Keep plaid as local geometry, but each region is bound to its rig joint.
  function bakedAt(jointId,name,draw){
    const joint=rig.joints.get(jointId), holder=new THREE.Group();
    const mesh=batch(holder,name,draw);
    root.updateMatrixWorld(true);
    mesh.geometry.applyMatrix4(new THREE.Matrix4().copy(joint.matrixWorld).invert().multiply(root.matrixWorld));
    joint.add(mesh);
  }
  bakedAt('hips','Sauce waistband',(o,b)=>{
    o(cloth,0,.73,0,.205,.15,.147,12,6);
    b(0x544a41,0,.77,.135,.37,.045,.025);
  });
  for(const side of ['left','right']){
    const sign=side==='left'?1:-1;
    bakedAt(side+'Hip','Sauce plaid shorts',(o,b,t)=>{
      t(cloth,sign*.106,.51,0,.126,.115,.47,12);
      for(let j=0;j<12;j++){const a=j*Math.PI/6;b(j%3?0xaea18b:0x504b44,sign*.106+Math.sin(a)*.123,.51,Math.cos(a)*.123,.024,.44,.007,0,a);}
      for(let j=0;j<4;j++)t(j%2?0x655b50:0xb5a68e,sign*.106,.34+j*.11,0,.129-j*.002,.129-j*.002,.023,12);
    });
    bakedAt(side+'Knee','Sauce bare shin',(o,b,t)=>t(skin,sign*.106,.17,0,.066,.047,.25,9));
    bakedAt(side+'Ankle','Sauce bare foot',(o)=>o(skin,sign*.106,.055,.05,.073,.046,.134,10,5));
  }
  const right=createCourtyardArm(THREE,root,rig,'left'),left=createCourtyardArm(THREE,root,rig,'right');
  const shoulder=new THREE.Vector3();
  function vec(x,y,z){return new THREE.Vector3(x,y,z);}
  function poseArm(a,s,elbow,hand){a.set(shoulder.set(s*.205,1.31,0),elbow,hand);}
  const brush=group(root,'Sauce toothbrush');
  batch(brush,'Toothbrush',(o,b)=>{b(0xc4bda3,0,0,0,.024,.025,.19);b(0xeae6da,0,.018,-.076,.033,.025,.047);});
  const scoop=group(root,'Sauce dipper');
  batch(scoop,'Hollow wooden dipper',(o,b,t,add)=>{
    t(0x79563a,0,-.045,0,.087,.071,.025);
    for(let i=0;i<12;i++){const a=i*Math.PI/6;b(0x96704b,Math.sin(a)*.079,.005,Math.cos(a)*.079,.044,.09,.014,0,a);}
    b(0x88613e,0,.015,-.15,.035,.035,.19);
  });
  const bucket=group(scene,'Sauce well bucket');
  batch(bucket,'Wooden bucket with open top',(o,b,t,add)=>{
    t(0x725137,0,.025,0,.15,.15,.05,14);
    for(let i=0;i<14;i++){const a=i*Math.PI*2/14;b(i%2?0x92704c:0x80603f,Math.sin(a)*.17,.145,Math.cos(a)*.17,.077,.28,.025,0,a);}
    for(const y of [.065,.245])add(new THREE.TorusGeometry(.18,.012,5,14),0x514b42,0,y,0,1,1,1,Math.PI/2);
    add(new THREE.TorusGeometry(.166,.012,5,14,Math.PI),0x514b42,0,.27,0);
  });
  const water=group(bucket,'Bucket water');
  batch(water,'Water surface',(o,b,t)=>t(0x729ca0,0,0,0,.155,.155,.012,14));
  const rope=group(scene,'Well draw rope');
  batch(rope,'Rope extension',(o,b,t)=>t(0x9c8055,0,-.5,0,.012,.012,1,6));
  const splash=group(root,'Shampoo water droplets');
  batch(splash,'Falling water',(o)=>{for(let i=0;i<12;i++)o(0x9dc9cf,Math.sin(i*2.4)*.11,-(i%5)*.09,Math.cos(i*2.4)*.09,.017,.045,.017,6,4);});
  const rim={x:wellPosition.x+.62,z:wellPosition.z+.65,y:.85};
  let state='idle', time=0, idle=0;
  const trigger={x:wellPosition.x,z:wellPosition.z,anchorY:1.25,radius:2.45,label:'Draw Water',silent:true,
    get active(){return state==='idle';},
    reachable(p){return Math.abs(p.y-EYE_HEIGHT)<.85;},
    act(){if(state!=='idle')return;state='draw';time=0;sound('bucketDraw',wellPosition,5);render();}};
  function render(){
    const washing=state==='wash', drawing=state==='draw';
    bucket.visible=drawing||washing;rope.visible=drawing&&time<1.65;
    brush.visible=!washing;scoop.visible=washing;splash.visible=false;
    foam.visible=!washing||time<3.9;
    foam.scale.setScalar(washing?1-.85*ease((time-2.0)/1.9):1);
    head.rotation.x=washing?.12*Math.sin(time*4):.035*Math.sin(idle*2);
    if(drawing){
      const raise=ease(time/1.5), transfer=ease((time-1.5)/.7);
      bucket.position.set(mix(wellPosition.x,rim.x,transfer),mix(.12,1.04,raise)-.19*transfer,mix(wellPosition.z,rim.z,transfer));
      rope.position.set(wellPosition.x,1.69,wellPosition.z);
      rope.scale.y=Math.max(.01,1.69-(bucket.position.y+.43));
      water.position.y=.245;
    }
    if(washing){
      bucket.position.set(rim.x,rim.y,rim.z);
      const cycle=Math.min(1,Math.floor(time/2.35));
      const phase=time-cycle*2.35;
      const lift=ease((phase-.35)/.65), lower=ease((phase-1.6)/.65);
      const height=lift*(1-lower);
      const hand=vec(mix(.025,.17,height),mix(1.13,1.91,height),mix(.78,.13,height));
      poseArm(right,1,vec(.30,mix(1.04,1.55,height),mix(.37,.13,height)),hand);
      scoop.position.copy(hand);scoop.position.z+=.08;
      scoop.rotation.x=-1.15*ease((phase-1.0)/.25)*(1-ease((phase-1.6)/.25));
      const pour=phase>1.18&&phase<1.63;
      splash.visible=pour;splash.position.set(.04,1.83,.035);
      water.position.y=.245-.085*(cycle+ease((phase-.35)/.65));
      poseArm(left,-1,vec(-.35,1.43,.12),vec(-.13,1.73,.09+Math.sin(time*10)*.045));
    }else{
      const motion=Math.sin(idle*11)*.047;
      const hand=vec(.19+motion,1.51,.22);
      poseArm(right,1,vec(.31,1.15,.16),hand);
      brush.position.copy(hand);brush.rotation.set(0,1.35,0);
      poseArm(left,-1,vec(-.24,1.02,.02),vec(-.24,.76,.06));
      water.position.y=.245;
    }
  }
  function reset(){state='idle';time=0;idle=0;render();}
  function update(dt){
    if(!Number.isFinite(dt)||dt<=0)return;
    idle+=dt;
    if(state!=='idle'){
      const before=time;
      time+=dt;
      let washBefore=before;
      if(state==='draw'&&time>=drawTime){time-=drawTime;state='wash';washBefore=-1;sound('bucketSet',wellPosition,5);}
      if(state==='wash'){
        for(const mark of [1.18,3.53])if(washBefore<mark&&time>=mark)sound('waterPour',saucePosition,5);
        for(const mark of [.35,2.10,2.70,4.45])if(washBefore<mark&&time>=mark)sound('scrub',saucePosition,4);
        if(time>=washTime){reset();return;}
      }
    }
    render();
  }
  // No new collision in the narrow existing west courtyard pedestrian route.
  reset();
  return {root,rig,trigger,update,reset,get state(){return state;}};
}
