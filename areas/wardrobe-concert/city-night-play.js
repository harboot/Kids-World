import { createSceneKit } from '../../core/scene-kit.js';
import { createHumanoidCharacter } from '../../core/humanoid/character-builder.js';
import { cityStageLayout } from './city-night-stage.js';

const palette=[0xff9ac8,0x8cddff,0xffdc83,0xb6e9ae,0xb9a1fa];
const clamp=x=>Math.max(0,Math.min(1,x));

// All geometry and effect meshes are created once. A tap restarts the same
// bounded burst; nothing accumulates if a child repeatedly taps the props.
export function createCityNightPlay({THREE,scene,reducedMotion},stage,cue){
  const kit=createSceneKit(THREE,scene,{material:'standard',flatShading:true});
  const root=new THREE.Group();root.name='City Concert Play Props';scene.add(root);
  const {y:deck}=cityStageLayout;
  const targets=[],effects=[];
  const group=(name,x,y,z,parent=root)=>{
    const g=new THREE.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g;
  };
  const box=(parent,color,x,y,z,w,h,d)=>kit.mesh(kit.box,kit.matte(color),x,y,z,w,h,d,parent);
  const round=(parent,color,x,y,z,w,h,d)=>kit.mesh(kit.round,kit.matte(color),x,y,z,w,h,d,parent);
  const tap=(id,object,fn,sound)=>targets.push({id,object,guide:false,onTap(){fn();cue(sound);return true;}});
  function burst(id,source,count,duration,geometry,materials,pose,sound){
    const cloud=group(id+' effects',source.position.x,source.position.y,source.position.z,root);
    const particles=Array.from({length:count},(_,i)=>{
      const mesh=new THREE.Mesh(geometry,materials[i%materials.length]);mesh.visible=false;cloud.add(mesh);return mesh;
    });
    let elapsed=duration;
    function update(dt){
      elapsed=Math.min(duration,elapsed+dt);
      const still=!!reducedMotion?.();
      particles.forEach((p,i)=>{
        const q=still?.42:(elapsed-i/count*.65)/(duration-.65);
        p.visible=elapsed<duration&&(still||q>=0&&q<1);
        if(p.visible)pose(p,i,q);
      });
    }
    effects.push(update);
    tap(id,source,()=>{elapsed=0;update(0);},sound);
  }
  const bubble=group('Outdoor bubble machine',-3.05,deck,1.18,stage);
  box(bubble,0x704a95,0,.19,0,.54,.38,.42);
  box(bubble,0xd7b0ee,0,.40,0,.46,.08,.37);
  round(bubble,0x9ee5f2,0,.27,.23,.29,.29,.075);
  burst('city-bubbles',bubble,18,3.5,new THREE.SphereGeometry(1,10,7),
    palette.map(color=>new THREE.MeshBasicMaterial({color,transparent:true,opacity:.4,depthWrite:false})),
    (p,i,q)=>{
      p.position.set(-.12-.72*q+Math.sin(i*2.4+q*5)*.27,.45+q*2.5,.08+Math.cos(i*1.8+q*3)*.34);
      p.scale.setScalar((.055+(i%4)*.022)*Math.min(1,(1-q)*6+.1));
    },'bubblesStart');
  const confetti=group('Outdoor confetti launcher',3.05,deck,1.18,stage);
  box(confetti,0x394d7a,0,.12,0,.49,.24,.44);
  box(confetti,0xe7bc76,0,.32,0,.31,.36,.31);
  box(confetti,0x795c91,0,.50,0,.38,.085,.38);
  burst('city-confetti',confetti,24,2.8,new THREE.BoxGeometry(.078,.027,.065),
    palette.map(color=>new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide})),
    (p,i,q)=>{
      p.position.set((.15+(i%7)*.13)*q,.55+Math.sin(Math.PI*q)*(1.1+(i%5)*.22),Math.sin(i*2.4)*q*.85);
      p.rotation.set(q*6+i,q*4+i*.4,q*5+i);p.scale.setScalar(Math.min(1,(1-q)*5+.1));
    },'encoreBoard');
  const cart=group('Balloon vendor cart',4.7,0,-4.55);
  box(cart,0xdb947b,0,.41,0,1.08,.72,.65);
  box(cart,0xffe5b9,0,.80,0,1.16,.08,.72);
  for(const x of [-.46,.46])round(cart,0x343951,x,.16,.35,.31,.31,.13);
  for(let i=0;i<5;i++){
    const x=(i-2)*.21,y=1.55+(i%2)*.23;
    box(cart,0xe9d9be,x,(y+.84)/2,0,.012,y-.84,.012);
    round(cart,palette[i],x,y,0,.30,.37,.30);
  }
  const vendor=createHumanoidCharacter({
    version:1,id:'city-balloon-vendor',body:{preset:'normal',height:1.42,headSize:1.08},
    skin:{color:'#d9a07a'},hair:{style:'short',color:'#543c32'},face:{expression:'smile'},
    clothing:{top:{style:'long_sleeve_shirt',color:'#82bd93'},bottom:{style:'trousers',color:'#465b60'},footwear:{style:'shoes',color:'#4e4054'}},
  });
  vendor.root.position.set(0,0,-.57);cart.add(vendor.root);
  burst('city-balloons',cart,5,4.4,new THREE.SphereGeometry(1,12,8),
    palette.map(color=>kit.matte(color)),(p,i,q)=>{
      p.position.set((i-2)*.23+q*.28,1.6+(i%2)*.24+q*3.3,Math.sin(i)*q*.25);
      p.scale.set(.14,.18,.14);
    },'starSpin');
  const robot=group('Dancing toy robot',-2.65,0,2.65);
  const torso=group('Robot body',0,.31,0,robot);
  box(torso,0x8bc3db,0,0,0,.32,.36,.21);
  box(torso,0xf2c77d,0,.24,0,.33,.25,.26);
  for(const x of [-.09,.09])round(torso,0x303953,x,.26,.145,.057,.057,.035);
  box(torso,0xf2a7c5,0,.395,0,.035,.09,.035);
  round(torso,0xf2a7c5,0,.45,0,.085,.085,.085);
  for(const x of [-.09,.09])box(robot,0x6175a1,x,.09,0,.14,.18,.21);
  const arms=[-1,1].map(side=>{
    const arm=group('Robot arm',side*.20,.10,0,torso);
    box(arm,0x91cce2,0,-.10,0,.09,.23,.10);return arm;
  });
  let robotTime=3,beat=.44;
  tap('city-robot',robot,()=>{robotTime=0;},'logoMode');
  effects.push(dt=>{
    robotTime=Math.min(3,robotTime+dt);
    const still=!!reducedMotion?.(),weight=still?Number(robotTime<3):clamp(Math.min(robotTime/.2,(3-robotTime)/.4));
    const wave=still?0:Math.sin(robotTime*Math.PI/beat);
    torso.rotation.y=.35*wave*weight;torso.rotation.z=.16*wave*weight;
    torso.position.y=.31+.045*Math.abs(wave)*weight;
    arms.forEach((arm,i)=>{arm.rotation.z=(i?1:-1)*(1.5+.35*wave)*weight;});
  });
  return {targets,update(dt){for(const effect of effects)effect(dt);},setBeat(seconds){beat=seconds;},
    dispose(){vendor.dispose();vendor.root.removeFromParent();}};
}
