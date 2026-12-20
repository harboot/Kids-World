import { createSceneKit } from '../../core/scene-kit.js';
import { cityStageLayout } from './city-night-stage.js';
import { showMusic } from './concert-audio.js';

const colors=[0xd399fa,0x78d7ed,0xffb3bb,0xf5d385];
const { y:deck }=cityStageLayout;

// Soft pools of colored light instead of expensive additional real-time
// street lights, reflection passes, or post-processing. One reused alpha map.
function poolTexture(THREE) {
  const size=32,data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const r=Math.hypot((x+.5-size/2)/(size/2),(y+.5-size/2)/(size/2));
    const i=(y*size+x)*4;
    data[i]=data[i+1]=data[i+2]=255;
    data[i+3]=Math.round(255*Math.max(0,1-r*r)**2);
  }
  const texture=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
  texture.magFilter=texture.minFilter=THREE.LinearFilter;texture.needsUpdate=true;
  return texture;
}

export function createCityNightLighting({THREE,scene,reducedMotion},street,stage) {
  const root=new THREE.Group();root.name='City Concert Lighting';scene.add(root);
  const kit=createSceneKit(THREE,scene,{material:'standard',flatShading:true});
  const texture=poolTexture(THREE),plane=new THREE.PlaneGeometry(1,1);
  function pool(name,color,opacity,x,y,z,sx,sz) {
    const mesh=new THREE.Mesh(plane,new THREE.MeshBasicMaterial({
      color,map:texture,transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,
    }));
    mesh.name=name;mesh.position.set(x,y,z);mesh.rotation.x=-Math.PI/2;mesh.scale.set(sx,sz,1);root.add(mesh);
    return mesh;
  }
  for(const lamp of street.root.children.filter(g=>g.name==='Street lamp')){
    const x=lamp.position.x,z=lamp.position.z;
    pool('Warm street light pool',0xffdfad,.22,x+.52*Math.sign(x),.186,z,1.48,2.75);
  }
  // Neon spilling from the illuminated storefronts onto the road, with no
  // reflective render pass or additional global lights.
  const reflections=[];
  for(const side of [-1,1])for(const z of [1,-4.4,-10.5,-17.1]){
    const color=colors[reflections.length%colors.length];
    reflections.push(pool('Neon street reflection',color,.22,side*4.7,.038,z,1.6,4.6));
  }
  const down=new THREE.Vector3(0,-1,0),direction=new THREE.Vector3(),tint=new THREE.Color(),next=new THREE.Color();
  const beams=new THREE.ConeGeometry(1,1,20,1,true);
  const bodyMat=kit.matte(0x323247),cylinder=new THREE.CylinderGeometry(.5,.5,1,18);
  function box(name,color,x,y,z,sx,sy,sz,parent=root){
    const part=kit.mesh(kit.box,kit.matte(color),x,y,z,sx,sy,sz,parent);part.name=name;return part;
  }
  const spots=[-1,1].map((side,i)=>{
    const x=side*3.12,z=-1.73;
    const support=new THREE.Group();support.name='Outdoor light tower '+(i+1);support.position.set(x,deck,z);root.add(support);
    box('Light tower foot',0x34374b,0,.04,0,.49,.08,.36,support);
    box('Light tower pole',0x8389a3,0,1.48,0,.105,2.90,.105,support);
    box('Light tower mount',0x545b77,0,2.89,0,.36,.09,.26,support);
    const head=new THREE.Group();head.name='Moving spotlight head';head.position.set(x,deck+2.93,z+.13);root.add(head);
    kit.mesh(cylinder,bodyMat,0,0,0,.28,.34,.28,head);
    const lensMat=new THREE.MeshBasicMaterial({color:colors[i],toneMapped:false});
    const lens=kit.mesh(cylinder,lensMat,0,-.18,0,.244,.026,.244,head);lens.name='Spotlight lens';
    const light=new THREE.SpotLight(colors[i],24,9,.30,.75,2);
    light.name='Outdoor moving spotlight';light.castShadow=false;
    root.add(light,light.target);
    const beam=new THREE.Mesh(beams,new THREE.MeshBasicMaterial({
      color:colors[i],transparent:true,opacity:.065,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false,
    }));
    beam.name='Outdoor spotlight beam';root.add(beam);
    const wash=pool('Moving stage light pool',colors[i],.15,0,deck+.018,0,1.8,1.8);
    return {side,support,head,light,beam,wash,lensMat};
  });
  const apron=stage.children.filter(child=>child.name==='Stage apron accent');
  for(const part of apron)part.material=part.material.clone();
  let elapsed=0, beat=showMusic.beat, beatClock=0, paletteOffset=0, paletteTarget=0;
  function colorAt(offset,still) {
    const phase=paletteOffset+offset+(still?0:elapsed*.16), i=Math.floor(phase)%colors.length;
    return tint.setHex(colors[i]).lerp(next.setHex(colors[(i+1)%colors.length]),phase%1);
  }
  function update(dt,viewer) {
    const still=!!reducedMotion?.();
    if(!still){elapsed+=dt;beatClock+=dt/beat;}
    paletteOffset+= (paletteTarget-paletteOffset)*(still?1:Math.min(1,dt*2));
    street.billboards.update(dt,viewer,still);
    for(let i=0;i<spots.length;i++){
      const {side,head,light,beam,wash,lensMat}=spots[i];
      const phase=elapsed*.75+i*1.6;
      const tx=side*.9+(still?0:Math.sin(phase)*1.36);
      const tz=.0+(still?0:Math.cos(phase*.83)*.50);
      light.target.position.set(tx,deck+.08,tz);
      direction.subVectors(light.target.position,head.position).normalize();
      head.quaternion.setFromUnitVectors(down,direction);
      light.position.copy(head.position).addScaledVector(direction,.20);
      const length=light.position.distanceTo(light.target.position);
      beam.position.copy(light.position).lerp(light.target.position,.5);
      beam.quaternion.copy(head.quaternion);beam.scale.set(length*.27,length,length*.27);
      const color=colorAt(i*1.65,still);
      light.color.copy(color);beam.material.color.copy(color);lensMat.color.copy(color);
      wash.material.color.copy(color);wash.position.x=tx;wash.position.z=tz;
      // Low-amplitude, gradual beat pulse, never a flash.
      light.intensity=24+(still?0:3*Math.sin(beatClock*Math.PI/4));
    }
    reflections.forEach((mesh,i)=>{
      mesh.material.color.copy(colorAt(i*.7,still));
    });
    apron.forEach((part,i)=>{
      part.material.emissive.copy(colorAt(i*1.2,still));
      part.material.emissiveIntensity=.32+(still?0:.12*Math.sin(beatClock*Math.PI/4+i*.65));
    });
  }
  update(0);
  return {update,spots,cyclePalette(){paletteTarget++;},setBeat(seconds){beat=seconds;beatClock=0;}};
}
