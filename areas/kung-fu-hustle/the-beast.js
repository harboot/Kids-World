import { createHumanoidCharacter } from '../../core/humanoid/character-builder.js';
import { createCourtyardArm, createCourtyardLeg } from './courtyard-arm.js';
// Area-local frog stance NPC. Forward is local +Z.
export const beastPosition = Object.freeze({ x: .53, y: .01, z: 9.72 });
export const beastYawLimit = Math.PI / 3;
export function beastHeadTarget(x, z, distance, sameFloor) {
  if (!sameFloor || distance >= 4 || z <= 0) return 0;
  return Math.max(-beastYawLimit, Math.min(beastYawLimit, Math.atan2(x, z)));
}
export function buildBeast(THREE, scene, layout, onEncounter=()=>{}, sound=()=>{}) {
  const root = new THREE.Group();
  root.name = 'The Beast — Fire Cloud Evil God';
  root.position.set(beastPosition.x, beastPosition.y, beastPosition.z);
  scene.add(root);
  const cloth = 0x242b2b, fold = 0x394141, skin = 0xb6815c, hair = 0x42403c;
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .92 });
  function group(name, parent, x=0,y=0,z=0) {
    const g = new THREE.Group(); g.name=name; g.position.set(x,y,z); parent.add(g); return g;
  }
  // Bake closed primitives into one vertex-colored mesh per moving part.
  function batch(name, parent, build) {
    const positions=[], colors=[], color=new THREE.Color();
    function shape(g, paint, x,y,z, sx=1,sy=1,sz=1, rotation=null) {
      g.scale(sx,sy,sz);
      if(rotation) g.applyQuaternion(rotation);
      g.translate(x,y,z);
      const p=g.getAttribute('position'), index=g.getIndex();
      color.setHex(paint);
      for(let i=0;i<(index?index.count:p.count);i++){
        const n=index?index.getX(i):i;
        positions.push(p.getX(n),p.getY(n),p.getZ(n)); colors.push(color.r,color.g,color.b);
      }
      g.dispose();
    }
    function oval(p,x,y,z,a,b,c,w=10,h=6) {
      shape(new THREE.SphereGeometry(1,w,h),p,x,y,z,a,b,c);
    }
    function link(p,a,b,r1,r2,n=8) {
      const start=new THREE.Vector3(...a), end=new THREE.Vector3(...b);
      const delta=end.clone().sub(start), mid=start.clone().add(end).multiplyScalar(.5);
      const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.clone().normalize());
      shape(new THREE.CylinderGeometry(r2,r1,delta.length(),n),p,mid.x,mid.y,mid.z,1,1,1,q);
    }
    build(oval,link);
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    g.computeVertexNormals();
    const m=new THREE.Mesh(g,material);m.name=name;m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
  }
  const rig=createHumanoidCharacter({id:'beast-frog-stance',body:{preset:'heavy',height:2.15,shoulderWidth:.70,hipWidth:.44,armThickness:1.6,legThickness:1.6,handSize:1.6,footSize:1.6},
    skin:{color:'#b6815c'},face:{preset:'square'},hair:{style:'bald',color:'#42403c'},
    clothing:{top:{style:'long_sleeve_shirt',color:'#242b2b'},bottom:{style:'trousers',color:'#242b2b'},footwear:{style:'shoes',color:'#292929'}}
  },{profile:{dimensions:{upperArmLength:.40,forearmLength:.42,thighLength:.48,shinLength:.43},joints:{
    hips:{position:[0,0,0]},spine:{position:[0,0,0]},chest:{position:[0,0,0]},neck:{position:[0,.67,.48]},head:{position:[0,0,0]}
  }},hooks:{parts:{hips(){},torso(){},neck(){},head(){},hair(){}}}});
  root.add(rig.root);
  const body=rig.joints.get('spine');
  const bodyMesh=group('Beast breathing body',body);
  const limbs=[-1,1].map(sign=>{const side=sign>0?'left':'right';return {sign,arm:createCourtyardArm(THREE,root,rig,side),leg:createCourtyardLeg(THREE,root,rig,side)};});
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
  function poseLimbs(pulse=0){
    for(const {sign,arm,leg} of limbs){
      leg.set(a.set(sign*.22,.45,-.39),b.set(sign*.56,.30,-.76),c.set(sign*.40,rig.footClearance,-1.08));
      arm.set(a.set(sign*.35,.51+.035*pulse,.20),b.set(sign*.66,.29,.19),c.set(sign*.79,.12,.57),[-Math.PI/2,0,0]);
    }
  }
  poseLimbs();
  batch('Beast dark jacket',bodyMesh,(o,l)=>{
    o(cloth,0,.46,-.27,.45,.30,.70,12,7);
    o(fold,0,.51,.17,.38,.25,.37);
    for(const s of [-1,1]){
      l(fold,[s*.18,.66,.33],[s*.07,.51,.51],.065,.04,5);
    }
    o(skin,0,.63,.46,.22,.20,.22);
  });
  const head=rig.joints.get('head');
  const tilt=group('Beast raised head',head);tilt.rotation.x=-.16;
  batch('Beast faceted bald face',tilt,(o,l)=>{
    o(skin,0,.27,.06,.245,.30,.235,14,9);
    o(0xc28d66,0,.12,.17,.21,.17,.16,12,6);
    for(const s of [-1,1]){
      o(hair,s*.208,.29,-.025,.065,.20,.19,8,6);
      o(skin,s*.244,.20,.035,.055,.086,.052,8,5);
      o(0x8b5b43,s*.096,.266,.246,.086,.042,.041,8,5);
      o(0xe1d1b8,s*.096,.268,.271,.061,.026,.023,8,5);
      o(0x292421,s*.088,.27,.29,.024,.025,.012,8,5);
      l(hair,[s*.035,.32,.265],[s*.16,.335,.231],.021,.027,6);
      o(0xb17a55,s*.13,.12,.245,.09,.087,.059,8,5);
    }
    o(hair,0,.27,-.139,.20,.17,.087,10,6);
    o(0xc38d67,0,.206,.282,.065,.077,.073,8,5);
    o(0x704737,0,.085,.294,.095,.018,.017,10,4);
    for(let i=0;i<3;i++)l(0xa16d50,[-.10,.39+i*.035,.211-i*.02],[.10,.39+i*.035,.211-i*.02],.007,.007,5);
  });
  const throat=group('Beast inflatable throat',head,0,-.045,.19);
  batch('Beast throat sac',throat,(o)=>{
    o(0xb47b55,0,0,0,.25,.27,.235,14,9);
    o(0xc28b61,0,-.025,.08,.20,.22,.17,12,7);
  });
  layout.solid(beastPosition.x,beastPosition.z-.17,1.9,2.0,.95);
  const fallen=group('Beast fallen pose',root);
  batch('Beast prone limbs and jacket',fallen,(o,l)=>{
    o(cloth,0,.17,-.22,.39,.17,.55,12,7);
    for(const s of [-1,1]){
      l(cloth,[s*.28,.17,.15],[s*.72,.11,.36],.16,.12);
      l(cloth,[s*.72,.11,.36],[s*.94,.08,.62],.12,.08);
      o(skin,s*.97,.07,.65,.12,.055,.15,8,5);
      l(cloth,[s*.16,.15,-.55],[s*.24,.10,-1.12],.17,.13);
      l(cloth,[s*.24,.10,-1.12],[s*.31,.09,-1.50],.13,.10);
      o(0x292929,s*.31,.08,-1.61,.13,.075,.21);
    }
  });
  const fallenHead=tilt.clone(true);
  fallenHead.position.set(0,.16,.48);fallenHead.rotation.set(Math.PI/2,0,0);fallen.add(fallenHead);
  fallen.visible=false;
  const target=new THREE.Vector3();
  let time=0, defeated=false;
  const smooth=t=>t*t*(3-2*t);
  return {root,rig, setDefeated(value){
    defeated=Boolean(value);time=0;body.position.y=0;head.rotation.y=0;throat.scale.set(1,1,1);
    rig.root.visible=!defeated;fallen.visible=defeated;tilt.rotation.x=-.16;poseLimbs();
  }, update(dt,player){
    if(defeated)return;
    if(!Number.isFinite(dt)||dt<=0)return;
    dt=Math.min(dt,.1);const before=time;time=(time+dt)%3.2;
    if(before<1.15&&time>=1.15)sound('croak',beastPosition,5);
    const pulse=time<1.15?smooth(time/1.15):time<1.45?1:time<2.75?1-smooth((time-1.45)/1.3):0;
    throat.scale.set(1+.30*pulse,1+.35*pulse,1+.38*pulse);
    body.position.y=.035*pulse;poseLimbs(pulse);
    let turn=0;
    if(player){
      target.copy(player);root.worldToLocal(target);
      const sameFloor=Math.abs(target.y-1.68)<1.05;
      const distance=Math.hypot(target.x,target.z);
      turn=beastHeadTarget(target.x,target.z-.48,distance,sameFloor);
      if(sameFloor&&distance<4&&target.z-.48>0)onEncounter('beast');
    }
    head.rotation.y+=(turn-head.rotation.y)*(1-Math.exp(-6*dt));
  }};
}
