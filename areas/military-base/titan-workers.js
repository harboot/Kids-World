import { createMilitaryHuman, mountHelmet } from './humanoid.js';
import { createAnimationDistanceGate } from '../../core/animation-distance.js';

const steel=0x829397,dark=0x2c3c42,yellow=0xe7b44c;
const particlesPerWelder=18;
export function buildTitanWorkers(kit,moving,actors){
  const {THREE,group}=kit,{add}=moving;
  const root=kit.scene.getObjectByName('Robot Hangar');
  const deck=root.getObjectByName('Robot inspection catwalk');
  const poses=[],emitters=[];
  // Keep the lift entrance and outer side of the catwalk clear.
  const sites=[
    {name:'Titan left leg welder',x:-2.65,y:.09,z:3.57,yaw:Math.PI,task:'weld'},
    {name:'Titan right leg welder',x:2.65,y:.09,z:3.57,yaw:Math.PI,task:'weld'},
    {name:'Titan ground inspector',x:-6.4,y:.09,z:4.35,yaw:2.55,task:'tablet'},
    {name:'Titan upper bridge inspector',x:-4.7,y:0,z:3.65,yaw:Math.PI,task:'tablet',upper:true},
    {name:'Titan upper bridge technician',x:4.7,y:0,z:3.65,yaw:Math.PI,task:'inspect',upper:true},
  ];
  for(const [i,site] of sites.entries()){
    const {name,x,y,z,yaw,task,upper}=site;
    const npc=group(name,x,y,z,yaw,upper?deck:root);
    const rig=createMilitaryHuman(kit,moving,npc,{
      id:'titan-worker-'+i,body:{preset:'normal',height:1.68},
      skin:{color:['#d3a173','#ae7956','#e0b38b','#885b44','#c89270'][i]},
      face:{preset:'oval',expression:'neutral'},hair:{style:'buzz_cut',color:'#302b29'},
      clothing:{top:{style:'long_sleeve_shirt',color:i%2?'#648a86':'#679ba1'},bottom:{style:'trousers',color:'#43657a'},footwear:{style:'boots',color:'#26333d'}}
    },{
      dimensions:{upperArmLength:.25,forearmLength:.30,thighLength:.335,shinLength:.334},
      joints:{hips:{position:[0,.79,0]},spine:{position:[0,.14,0]},chest:{position:[0,.17,0]},neck:{position:[0,.238,0]},head:{position:[0,.092,.014]},leftHip:{position:[.109,-.023,0]},rightHip:{position:[-.109,-.023,0]},leftShoulder:{position:[.245,.13,0]},rightShoulder:{position:[-.245,.13,0]}}
    });
    const joint=id=>rig.joints.get(id);
    const head=joint('head'),hips=joint('hips'),chest=joint('chest');
    mountHelmet(kit,moving,head,yellow,'crew',.92);
    if(task==='weld'){
      // Protective full-face welding visor over the helmet and face.
      add(head,'box',dark,0,.045,.125,.25,.26,.10);
      add(head,'box',0x497b82,0,.089,.183,.17,.074,.025);
      add(head,'box',steel,0,.137,.177,.205,.025,.03);
    }
    if(!upper)kit.groundShadow(npc,.06,-.08,.84,.68,-.039);
    actors?.add(npc,.36,1.75);
    const shoulder=joint('rightShoulder'),elbow=joint('rightElbow');
    const hand=joint('rightWrist')??joint('rightHand')??elbow;
    let torch,tip,emitter;
    if(task==='weld'){
      torch=group('Titan welding torch',0,hand===elbow?-.30:-.055,0,0,hand);
      add(torch,'box',dark,0,0,.015,.10,.12,.14);
      add(torch,'drum',steel,0,0,.115,.038,.20,.038,[Math.PI/2,0,0]);
      add(torch,'drum',0xb58b5c,0,0,.245,.024,.08,.024,[Math.PI/2,0,0]);
      tip=group('Welding torch tip',0,0,.285,0,torch);
      emitter={tip,phase:i*1.19,origin:new THREE.Vector3(),active:false};
      emitters.push(emitter);
    }else{
      const panel=group('Titan diagnostic tablet',0,.035,.36,0,chest);
      panel.rotation.x=-.40;
      add(panel,'box',dark,0,0,0,.36,.045,.24);
      add(panel,'box',0x56a8bc,0,.029,0,.29,.012,.18,[],true);
      for(let k=0;k<3;k++)add(panel,'box',0xbde4d1,-.065,.038,-.05+k*.05,.13,.006,.013,[],true);
    }
    const shouldPose=createAnimationDistanceGate(),world=new THREE.Vector3();
    npc.getWorldPosition(world);
    const q=new THREE.Quaternion(),target=new THREE.Vector3(),p=new THREE.Vector3(),dir=new THREE.Vector3();
    const pose=(time,dt,viewer)=>{
      if(!shouldPose(dt,viewer,world))return;
      const t=time*2.1+i*1.1;
      if(task==='weld'){
        // Stable crouch; aim the held torch towards the foot armor seam.
        hips.position.y=.72;chest.rotation.x=.10;
        for(const side of ['left','right']){
          joint(side+'Hip').rotation.x=-.15;
          joint(side+'Knee').rotation.x=.29;
          joint(side+'Ankle').rotation.x=-.14;
        }
        head.rotation.x=.30+Math.sin(t*.45)*.04;
        shoulder.rotation.set(-.85+Math.sin(t)*.035,0,-.10);
        elbow.rotation.x=-.35+Math.cos(t)*.055;
        joint('leftShoulder').rotation.set(-.88,0,.10);
        joint('leftElbow').rotation.x=-.58;
        // Torch orientation is solved in hand-local space, so its tip and
        // particle emitter stay attached to the moving tool.
        target.set(x+.18*Math.sin(t),.95,2.86);
        root.localToWorld(target);
        torch.getWorldPosition(p);
        dir.subVectors(target,p).normalize();
        hand.getWorldQuaternion(q).invert();
        dir.applyQuaternion(q);
        torch.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),dir);
      }else{
        head.rotation.x=(task==='inspect'?.15:.34)+Math.sin(t*.47)*.10;
        head.rotation.y=Math.sin(t*.40)*(task==='inspect'?.32:.09);
        joint('leftShoulder').rotation.set(-.66,0,.045);
        joint('leftElbow').rotation.x=-1.10;
        shoulder.rotation.set(-.68+Math.sin(t)*.10,0,-.06);
        elbow.rotation.x=-1.04+Math.sin(t)*.16;
      }
    };
    poses.push(pose);
  }
  // Single line-segment batch for both welders. Short deterministic bursts,
  // no additional lights, no physics objects or per-frame allocations.
  const count=emitters.length*particlesPerWelder;
  const positions=new Float32Array(count*6),colors=new Float32Array(count*6);
  const geometry=new THREE.BufferGeometry();
  const posAttr=new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage);
  const colAttr=new THREE.BufferAttribute(colors,3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position',posAttr);geometry.setAttribute('color',colAttr);
  const material=new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.92,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
  const sparks=new THREE.LineSegments(geometry,material);
  sparks.name='Titan welding sparks';sparks.frustumCulled=false;sparks.visible=false;
  sparks.raycast=()=>{};root.add(sparks);
  const worldOrigin=new THREE.Vector3();
  let lastTick=-1;
  function update(time,dt=0,viewer,reduced=false){
    for(const pose of poses)pose(time,dt,viewer);
    if(reduced||time===0){sparks.visible=false;lastTick=-1;return;}
    const tick=Math.floor(time*30);
    if(tick===lastTick)return;
    lastTick=tick;
    let any=false;
    for(const [e,emitter] of emitters.entries()){
      emitter.tip.getWorldPosition(worldOrigin);
      const nearby=!viewer||!Number.isFinite(viewer.x)||Math.hypot(viewer.x-worldOrigin.x,(viewer.y??1.68)-worldOrigin.y,viewer.z-worldOrigin.z)<45;
      emitter.origin.copy(worldOrigin);root.worldToLocal(emitter.origin);
      const active=nearby&&(time+emitter.phase)%3.6<1.65;
      for(let i=0;i<particlesPerWelder;i++){
        const k=(e*particlesPerWelder+i)*6;
        const age=(time*2.7+i*.173+e*.31)%1;
        const a=i*2.399963+e*.9, speed=.35+(i%7)*.10;
        const vx=Math.cos(a)*speed, vz=Math.sin(a)*speed,vy=.40+(i%5)*.18;
        const life=age*.55;
        const o=emitter.origin;
        for(let endpoint=0;endpoint<2;endpoint++){
          const l=active?Math.max(0,life-endpoint*.065):0;
          const q=k+endpoint*3;
          positions[q]=o.x+vx*l;
          positions[q+1]=o.y+vy*l-2.8*l*l;
          positions[q+2]=o.z+vz*l+.18*l;
          const b=active?(1-age)*(endpoint?.45:1):0;
          colors[q]=b;colors[q+1]=b*(.55+.35*(1-age));colors[q+2]=b*.22;
        }
      }
      any||=active;
    }
    sparks.visible=any;posAttr.needsUpdate=true;colAttr.needsUpdate=true;
  }
  update(0);
  return {update};
}
