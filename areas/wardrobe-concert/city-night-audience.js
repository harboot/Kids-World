import { createAnimationDistanceGate } from '../../core/animation-distance.js';
import { showMusic } from './concert-audio.js';

// A decorative, instanced crowd follows the indoor concert's simplified fan
// approach. The outdoor crowd wraps around the deck, with a clear foreground
// sightline and a separate sidewalk lane for fully rigged public NPCs.
const colors=[0xeaa0ac,0x74bce8,0xf3ce73,0x90c6a1,0xbda1e6,0xe7a575,0x76c7cb];
const skins=[0xf2c9a5,0xd9a07a,0xa86f4c,0x7b4b34,0xf6d6bd];
const hairs=[0x38261f,0x68503b,0xd6ac71,0x252332,0x9b513c];
const glow=[0xf4a5d4,0x8cddff,0xffdf94,0xb3f2bd];
const modes=['clap','stick','dance','wave','phone'];
const sides=[-1,1];
const hash=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};

export function cityAudienceLayout(){
  const fans=[];
  function add(x,z,zone,s){
    const seed=fans.length+1;
    const jitter=hash(seed*3+1)-.5;
    const px=x+jitter*.12,pz=z+(hash(seed*7+4)-.5)*.12;
    fans.push({x:px,z:pz,zone,scale:s*(.92+hash(seed+13)*.16),
      yaw:Math.atan2(-px,-pz),phase:hash(seed+29)*Math.PI*2,
      mode:modes[(seed*3)%modes.length],shirt:colors[seed%colors.length],
      skin:skins[Math.floor(hash(seed+52)*skins.length)],hair:hairs[seed%hairs.length],
      pants:seed%2?0x47485d:0x5e607a,glow:glow[seed%glow.length]});
  }
  for(const side of sides){
    for(let i=0;i<7;i++)add(side*4.08,-2.8+i*.83,'side',1.25);
    for(let i=0;i<6;i++)add(side*4.77,-2.45+i*.91,'side',1.18);
    // Far foreground stays on the wings at the camera's closest visible edge.
    for(const [x,z] of [[2.85,3.75],[3.70,3.89],[4.55,4.02],[3.46,4.90],[4.42,5.00]])
      add(side*x,z,'front',1.06);
  }
  for(let i=0;i<8;i++)add(-3.1+i*.88,-3.48-(i%2)*.32,'rear',1.28);
  return fans;
}

export function createCityNightAudience({THREE,scene,reducedMotion}){
  const fans=cityAudienceLayout();
  const group=new THREE.Group();group.name='City Concert Audience';scene.add(group);
  const solid=new THREE.MeshStandardMaterial({color:0xffffff,flatShading:true,roughness:.8});
  const neon=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false});
  const arm=new THREE.BoxGeometry(.085,.30,.085);arm.translate(0,-.15,0);
  const parts={
    torso:new THREE.BoxGeometry(.26,.32,.155),
    leftLeg:new THREE.BoxGeometry(.115,.30,.125),rightLeg:new THREE.BoxGeometry(.115,.30,.125),
    head:new THREE.IcosahedronGeometry(.115,1),
    hair:new THREE.SphereGeometry(.121,9,5,0,Math.PI*2,0,Math.PI*.54),
    leftArm:arm,rightArm:arm,
    phone:new THREE.BoxGeometry(.105,.165,.035),
    lightstick:new THREE.CylinderGeometry(.026,.032,.235,8),
  };
  const meshes={};
  const color=new THREE.Color();
  for(const [name,geometry] of Object.entries(parts)){
    const mesh=new THREE.InstancedMesh(geometry,name==='lightstick'?neon:solid,fans.length);
    mesh.name='City fans '+name;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(mesh);meshes[name]=mesh;
    fans.forEach((f,i)=>{
      const c=name==='torso'?f.shirt:name==='leftLeg'||name==='rightLeg'?f.pants:name==='hair'?f.hair:
        name==='phone'?0x41465a:name==='lightstick'?f.glow:f.skin;
      mesh.setColorAt(i,color.setHex(c));
    });
    mesh.instanceColor.needsUpdate=true;
  }
  const instances=Object.values(meshes);
  const dummy=new THREE.Object3D(), gate=createAnimationDistanceGate();
  const center=new THREE.Vector3(0,0,0);
  function put(part,i,f,x,y,z,s,rx=0,rz=0,visible=true){
    const c=Math.cos(f.yaw),a=Math.sin(f.yaw);
    dummy.position.set(f.x+(x*c+z*a)*s,y*s,f.z+(z*c-x*a)*s);
    dummy.rotation.set(rx,f.yaw,rz,'YXZ');dummy.scale.setScalar(visible?s:0);
    dummy.updateMatrix();meshes[part].setMatrixAt(i,dummy.matrix);
  }
  function pose(clock,moving,cheer=0){
    const beat=clock/showMusic.beat;
    for(let i=0;i<fans.length;i++){
      const f=fans[i],s=f.scale,phase=beat*Math.PI+f.phase;
      const wave=moving?Math.sin(phase):0;
      const sway=moving?.025*Math.sin(phase*.5):0;
      const bounce=moving?(f.mode==='dance'?.035*Math.max(0,wave):0)+cheer*.04*Math.max(0,wave):0;
      put('leftLeg',i,f,-.066,.15+bounce,0,s);
      put('rightLeg',i,f,.066,.15+bounce,0,s);
      put('torso',i,f,sway,.46+bounce,0,s,0,sway*.65);
      put('head',i,f,sway,.735+bounce,0,s);
      put('hair',i,f,sway,.753+bounce,-.013,s);
      let handX=0,handY=0,handZ=0;
      for(const side of sides){
        let rx=-.16,rz=side*.22;
        if(f.mode==='clap'){rx=-1.25;rz=-side*(.33+(moving?.23*(1+wave)*.5:0));}
        if(f.mode==='wave'&&side===1){rz=2.05+.38*wave;rx=-.15;}
        if(f.mode==='dance'){rz=side*(.72+.26*wave);rx=-.35;}
        if(f.mode==='stick'&&side===1){rz=2.12+.22*wave;rx=-.30;}
        if(f.mode==='phone'&&side===1){rx=-1.65;rz=-.24;}
        rx+=(-.22-rx)*cheer;rz+=(side*(2.14+.12*wave)-rz)*cheer;
        const x=sway+side*.168,y=.61+bounce;
        put(side===-1?'leftArm':'rightArm',i,f,x,y,0,s,rx,rz);
        if(side===1){
          handX=x+.30*Math.sin(rz);
          handY=y-.30*Math.cos(rz)*Math.cos(rx);
          handZ=-.30*Math.cos(rz)*Math.sin(rx);
        }
      }
      put('phone',i,f,handX,handY+.046,handZ+.025,s,0,0,f.mode==='phone');
      put('lightstick',i,f,handX,handY+.095,handZ,s,0,moving?.22*wave:0,f.mode==='stick');
    }
    for(const mesh of instances)mesh.instanceMatrix.needsUpdate=true;
  }
  let clock=0,lastStill=null,beatSeconds=showMusic.beat,cheerLeft=0,lastCheer=0;
  pose(0,false);
  // Conservative bounds cover every in-place arm, prop and bounce pose.
  for(const mesh of instances){
    mesh.computeBoundingBox();mesh.boundingBox.expandByScalar(.52);
    mesh.computeBoundingSphere();mesh.boundingSphere.radius+=.52;
  }
  return {group,fans,count:fans.length,
    setBeat(seconds){beatSeconds=seconds;},
    cheer(){cheerLeft=2.8;},
    update(dt,viewer){
      const still=!!reducedMotion?.();
      if(!still)clock+=dt*showMusic.beat/beatSeconds;
      cheerLeft=Math.max(0,cheerLeft-dt);
      const cheer=still?Number(cheerLeft>0):Math.min(1,cheerLeft/.45,(2.8-cheerLeft)/.3);
      const changed=still!==lastStill;
      if(changed||cheer!==lastCheer||(!still&&gate(dt,viewer,center))){
        pose(clock,!still,cheer);
        lastCheer=cheer;
        lastStill=still;
      }
    },
  };
}
