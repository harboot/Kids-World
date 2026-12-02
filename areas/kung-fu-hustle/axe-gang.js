import { batchRigidJointParts } from './rigid-batching.js';
import { createHumanoidCharacter } from '../../core/humanoid/character-builder.js';
import { createCourtyardArm, createCourtyardLeg } from './courtyard-arm.js';
import { danceMusic } from './performance-audio.js';
import { EYE_HEIGHT } from '../../core/player.js';

export const brotherSumPosition = Object.freeze({ x: -8.04, y: -.04, z: -.56 });
export const danceDuration = 16 * .56;
const beat = .56;
const smooth = t => { t = Math.max(0, Math.min(1, t)); return t*t*(3-2*t); };

export function buildAxeGang(THREE, scene, layout, sound=()=>{}, playCue=()=>{}) {
  const group = new THREE.Group();
  group.name = 'Axe Gang formation';
  group.position.set(brotherSumPosition.x, brotherSumPosition.y, brotherSumPosition.z);
  scene.add(group);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .84 });
  const suit = 0x292b30, lapel = 0x3b3c42, shirt = 0xe3ded1, skin = 0xbb8967, hair = 0x262321;
  function part(parent, name, build) {
    const positions = [], colors = [], color = new THREE.Color();
    function add(g, paint, x, y, z, sx=1, sy=1, sz=1, rx=0, ry=0, rz=0) {
      g.scale(sx,sy,sz); g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x,y,z);
      const p=g.getAttribute('position'), index=g.getIndex(); color.setHex(paint);
      for(let i=0;i<(index?index.count:p.count);i++) {
        const n=index?index.getX(i):i; positions.push(p.getX(n),p.getY(n),p.getZ(n)); colors.push(color.r,color.g,color.b);
      }
      g.dispose();
    }
    const box=(p,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>add(new THREE.BoxGeometry(w,h,d),p,x,y,z,1,1,1,rx,ry,rz);
    const oval=(p,x,y,z,w,h,d,n=10,m=6)=>add(new THREE.SphereGeometry(1,n,m),p,x,y,z,w,h,d);
    const tube=(p,x,y,z,a,b,h,n=10)=>add(new THREE.CylinderGeometry(a,b,h,n),p,x,y,z);
    build(box,oval,tube,add);
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3)); g.computeVertexNormals();
    const mesh=new THREE.Mesh(g,material); mesh.name=name; mesh.castShadow=true; parent.add(mesh); return mesh;
  }
  function node(parent,name,x=0,y=0,z=0) {
    const g=new THREE.Group(); g.name=name; g.position.set(x,y,z); parent.add(g); return g;
  }
  function addDancer(leader,name,x,z,scale=1) {
    const root=new THREE.Group();
    root.name=name;root.position.set(x,0,z);root.scale.setScalar(scale);group.add(root);
    const rig=createHumanoidCharacter({
      id:leader?'brother-sum':'axe-gang-member',body:{preset:'normal',shoulderWidth:.42,hipWidth:.24,handPose:'grip'},
      skin:{color:'#bb8967'},face:{preset:leader?'square':'oval',expression:'serious',facialHair:leader?'goatee':'none'},
      hair:{style:leader?'side_parted':'short',color:'#262321'},
      clothing:{top:{style:'jacket',color:'#292b30',trimColor:'#e3ded1'},bottom:{style:'trousers',color:'#292b30'},footwear:{style:'shoes',color:'#19191b'}}
    },{profile:{dimensions:{upperArmLength:.29,forearmLength:.30,thighLength:.41,shinLength:.40},joints:{
      hips:{position:[0,.93,0]},spine:{position:[0,.15,0]},chest:{position:[0,.18,0]},neck:{position:[0,.18,0]},head:{position:[0,.09,0]}
    }}});root.add(rig.root);
    batchRigidJointParts(THREE,rig);
    const torso=rig.joints.get('hips'),head=rig.joints.get('head'),chest=rig.joints.get('chest');
    part(chest,'Suit lapels and tie',(b,o)=>{
      b(shirt,0,.075,.146,.12,.16,.022);
      for(const s of [-1,1])b(lapel,s*.067,.075,.158,.052,.19,.022,0,0,-s*.28);
      if(leader){for(const s of [-1,1])b(0xbeb6a7,s*.038,.145,.174,.065,.046,.02,0,0,s*.18);}
      else b(0x212125,0,.062,.17,.036,.13,.018);
    });
    if(!leader){
      // The head socket is already near the crown. Seat the brim at the
      // hairline below it so the fedora does not float over the short hair.
      const fedora=node(rig.sockets.get('head'),'Gang fedora',0,-.050,0);
      part(fedora,'Felt fedora',(b,o,t,add)=>{
        add(new THREE.CylinderGeometry(.184,.19,.032,16),0x232329,0,.025,0,1,1,.86);
        add(new THREE.CylinderGeometry(.112,.137,.108,12),0x303036,0,.087,-.006,1,1,.94);
      });
      const axe=node(rig.sockets.get('leftHand'),'Axe prop',0,.04,0);
      part(axe,'Wooden handle and silver axe head',(b,o,t)=>{
        t(0x805a3e,0,.045,0,.022,.022,.52,8);
        b(0x777b80,0,.244,0,.09,.088,.066);
        b(0xa9aaad,.077,.244,0,.16,.124,.043,0,0,-.15);
        b(0xd0d0cb,.15,.25,0,.023,.13,.045,0,0,-.15);
      });
    }
    const limbs=[-1,1].map(s=>{const side=s>0?'left':'right';return {s,arm:createCourtyardArm(THREE,root,rig,side),leg:createCourtyardLeg(THREE,root,rig,side)};});
    dancers.push({root,rig,torso,head,limbs,x,z});
    layout.solid(brotherSumPosition.x+x,brotherSumPosition.z+z,1.20,.68,1.95);
  }
  const dancers=[];
  addDancer(true,'Brother Sum',0,0,1.04);
  for(let row=0;row<3;row++)for(const s of [-1,1])addDancer(false,'Axe Gang Member '+dancers.length,s*1.16,-1.65*(row+1),.96+(row%2)*.035);
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
  let elapsed=0, dancing=false, nextBeat=0;
  const trigger={x:brotherSumPosition.x,z:brotherSumPosition.z,anchorY:1.5,radius:2.2,label:'Lets Dancing',silent:true,
    get active(){return !dancing;},reachable(p){return Math.abs(p.y-EYE_HEIGHT)<.85;},
    act(){if(dancing)return;dancing=true;elapsed=0;nextBeat=1;emitBeat(0);pose();}};
  function pose() {
    const count=elapsed/beat, angle=count*Math.PI, section=Math.min(3,Math.floor(count/4));
    const blend=dancing?smooth(count/.65)*(1-smooth((count-15.2)/.8)):0;
    const step=Math.sin(angle/2)*blend, bounce=(.5-.5*Math.cos(angle*2))*blend;
    const arms=Math.sin(angle)*blend, cross=Math.cos(angle)*blend;
    for(const d of dancers) {
      d.root.position.set(d.x+.20*step,0,d.z);
      const hip=.93-.065*bounce;
      d.torso.position.set(0,hip,0);
      d.torso.rotation.set(.04*bounce,.10*arms,-.09*step);
      d.head.rotation.y=.12*arms;
      for(const l of d.limbs) {
        const s=l.s, lift=Math.max(0,s*Math.sin(angle))*blend*.085;
        const fx=s*(.116+.13*Math.abs(step)), fz=.09*s*arms;
        const kx=(s*.12+fx)/2, ky=(hip+lift+.10)/2, kz=fz*.5+.10*bounce;
        l.leg.set(a.set(s*.12,hip,0),b.set(kx,ky,kz),c.set(fx,lift+d.rig.footClearance,fz),s*.12*blend);
        const raise=section===0?.30+.18*s*arms:section===1?.24+.20*s*cross:section===2?.46+.12*arms:.28+.20*s*arms;
        const hx=s*(.26+blend*(section===1?.26:.15)),hy=hip-.10+blend*(.34+raise),hz=.04+blend*(.13+.09*s*arms);
        const ex=s*(.25+.13*blend),ey=hip+.19+.16*blend,ez=.02+.12*blend;
        l.arm.set(a.set(s*.21,hip+.43,0),b.set(ex,ey,ez),c.set(hx,hy,hz),[-.15-.35*blend,0,-s*(.12+.65*blend)+.20*arms]);
      }
    }
  }
  function emitBeat(index){sound('danceStep',brotherSumPosition,7);playCue(danceMusic[index]);}
  function reset(){dancing=false;elapsed=0;nextBeat=0;pose();}
  function update(dt){if(!dancing||!Number.isFinite(dt)||dt<=0)return;elapsed+=dt;while(nextBeat<danceMusic.length&&nextBeat*beat<=elapsed)emitBeat(nextBeat++);if(elapsed>=danceDuration){reset();return;}pose();}
  reset();
  return {group,rigs:dancers.map(d=>d.rig),trigger,update,reset,get dancing(){return dancing;}};
}
