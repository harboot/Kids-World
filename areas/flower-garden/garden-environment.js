import { createAnimationDistanceGate } from '../../core/animation-distance.js';
import { POND, pondDistance } from './garden-terrain.js';
import { seededRandom } from '../../core/random.js';
import { cyclePhase } from '../../core/environment-animation.js';

const TAU=Math.PI*2;
export const BUBBLE_SITE={x:-18.65,z:20.25};
export const BUBBLE_COUNT=18;

// Deform instanced plant vertices in the shader, keeping every root fixed.
// The per-instance anchor is shared by the stem, leaves and flower head.
export function createGardenWind(THREE,ground,reducedMotion){
  const time={value:0},strength={value:0};
  const configured=new WeakSet();
  function geometry(source,material,rows){
    const copy=source.clone();
    const anchors=new Float32Array(rows.length*3);
    rows.forEach((r,i)=>anchors.set([r[8]??r[0],r[9]??ground(r[0],r[2]),r[10]??r[2]],i*3));
    copy.setAttribute('gardenWindAnchor',new THREE.InstancedBufferAttribute(anchors,3));
    if(!configured.has(material)){
      configured.add(material);
      const previous=material.onBeforeCompile;
      material.onBeforeCompile=function(shader,renderer){
        previous.call(this,shader,renderer);
        shader.uniforms.gardenWindTime=time;
        shader.uniforms.gardenWindStrength=strength;
        shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
#ifdef USE_INSTANCING
attribute vec3 gardenWindAnchor;
uniform float gardenWindTime;
uniform float gardenWindStrength;
#endif`);
        shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_INSTANCING
vec3 gardenVertex=(instanceMatrix*vec4(transformed,1.0)).xyz;
float gardenHeight=clamp(gardenVertex.y-gardenWindAnchor.y,0.0,2.0);
float gardenPhase=gardenWindTime*1.7+gardenWindAnchor.x*.29+gardenWindAnchor.z*.19;
float gardenWeight=gardenHeight*gardenHeight*.045*gardenWindStrength;
vec3 gardenDelta=vec3(sin(gardenPhase)*gardenWeight,0.0,cos(gardenPhase*.83)*gardenWeight*.52);
// Convert the world-aligned instance-local offset back into vertex coordinates.
vec3 gardenX=instanceMatrix[0].xyz;
vec3 gardenY=instanceMatrix[1].xyz;
vec3 gardenZ=instanceMatrix[2].xyz;
transformed+=vec3(dot(gardenDelta,gardenX)/max(dot(gardenX,gardenX),.0000001),
 dot(gardenDelta,gardenY)/max(dot(gardenY,gardenY),.0000001),
 dot(gardenDelta,gardenZ)/max(dot(gardenZ,gardenZ),.0000001));
#endif`);
      };
      material.customProgramCacheKey=()=> 'flower-garden-wind-v1';
      material.needsUpdate=true;
    }
    return copy;
  }
  function reset(){time.value=0;strength.value=0;}
  return {geometry,reset,update(dt){
    if(Number.isFinite(dt)&&dt>0)time.value+=dt;
    strength.value=reducedMotion?.()?0:1;
  }};
}

export function bubblePose(seed,t,ground,out){
  const phase=cyclePhase(t,1/seed.life,seed.phase);
  out.x=BUBBLE_SITE.x+seed.dx+.45*Math.sin(phase*TAU+seed.phase*TAU);
  out.z=BUBBLE_SITE.z+seed.dz+.33*Math.cos(phase*TAU+seed.phase*TAU);
  out.y=ground(BUBBLE_SITE.x+seed.dx,BUBBLE_SITE.z+seed.dz)+.30+phase*2.55;
  out.scale=seed.radius*Math.min(1,phase*9,(1-phase)*8);
  return out;
}

export function addPondAtmosphere(THREE,{scene,getTerrainHeight:ground,reducedMotion,waterActors}){
  const root=new THREE.Group();root.name='Flower Garden pond atmosphere';scene.add(root);
  const random=seededRandom(34117);
  const bubbleGeo=new THREE.SphereGeometry(1,10,7);
  const bubbleMat=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.42,depthWrite:false,wireframe:false});
  const shineMat=new THREE.MeshBasicMaterial({color:0xf9ffff,transparent:true,opacity:.75,depthWrite:false});
  const bubbles=new THREE.InstancedMesh(bubbleGeo,bubbleMat,BUBBLE_COUNT);
  const shines=new THREE.InstancedMesh(bubbleGeo,shineMat,BUBBLE_COUNT);
  bubbles.name='Floating pond bubbles';shines.name='Bubble highlights';
  const tint=[0xbeeaf7,0xf4c9ea,0xd6e2fc,0xe5f8db,0xfce4bc];
  const seeds=Array.from({length:BUBBLE_COUNT},(_,i)=>{
    bubbles.setColorAt(i,new THREE.Color(tint[i%tint.length]));
    return {dx:(random()-.5)*2.2,dz:(random()-.5)*1.8,life:5+random()*4,phase:random(),radius:.08+random()*.15};
  });
  const bubbleCenter=new THREE.Vector3(BUBBLE_SITE.x,ground(BUBBLE_SITE.x,BUBBLE_SITE.z)+1.6,BUBBLE_SITE.z);
  for(const batch of [bubbles,shines]){
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    batch.boundingSphere=new THREE.Sphere(bubbleCenter.clone(),4.6);
    batch.renderOrder=3;root.add(batch);
  }
  const transform=new THREE.Object3D(),p={},bubbleGate=createAnimationDistanceGate();
  function poseBubbles(t){
    seeds.forEach((seed,i)=>{
      bubblePose(seed,t,ground,p);
      transform.position.set(p.x,p.y,p.z);transform.scale.setScalar(p.scale);transform.updateMatrix();
      bubbles.setMatrixAt(i,transform.matrix);
      transform.position.set(p.x-p.scale*.32,p.y+p.scale*.48,p.z+p.scale*.66);
      transform.scale.setScalar(p.scale*.21);transform.updateMatrix();shines.setMatrixAt(i,transform.matrix);
    });
    bubbles.instanceMatrix.needsUpdate=shines.instanceMatrix.needsUpdate=true;
  }
  // One dynamic line batch: soft ambient rings, duck wakes and a frog landing ripple.
  const ringCount=16,segments=24;
  const positions=new Float32Array(ringCount*segments*6);
  const colors=new Float32Array(ringCount*segments*8);
  const rippleGeo=new THREE.BufferGeometry();
  rippleGeo.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
  rippleGeo.setAttribute('color',new THREE.BufferAttribute(colors,4).setUsage(THREE.DynamicDrawUsage));
  rippleGeo.boundingSphere=new THREE.Sphere(new THREE.Vector3(POND.x,POND.waterY,POND.z),8);
  const rippleMat=new THREE.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false});
  const lines=new THREE.LineSegments(rippleGeo,rippleMat);
  lines.name='Animated pond ripples and duck wakes';lines.renderOrder=2;root.add(lines);
  const rippleGate=createAnimationDistanceGate(),pondCenter=new THREE.Vector3(POND.x,POND.waterY,POND.z);
  const ambient=[[-17.7,11.1],[-17.9,15.5],[-10.8,11.6],[-10.5,14.0],[-17.1,17.1],[-10.7,16.8]];
  let cursor=0;
  function ring(x,z,r,opacity,stretch=1,yaw=0){
    for(let i=0;i<segments;i++){
      const a=i*TAU/segments,b=(i+1)*TAU/segments;
      for(const angle of [a,b]){
        const dx=Math.cos(angle)*r,dz=Math.sin(angle)*r*stretch;
        const vx=x+dx*Math.cos(yaw)+dz*Math.sin(yaw),vz=z-dx*Math.sin(yaw)+dz*Math.cos(yaw);
        const k=cursor++;
        positions.set([vx,POND.waterY+.017,vz],k*3);
        const visible=pondDistance(vx,vz)<.93&&Math.abs(vx-POND.x)>1.48;
        colors.set([.68,.91,.91,visible?opacity:0],k*4);
      }
    }
  }
  let frogAge=10,frogX=0,frogZ=0,frogWasAirborne=false;
  function poseRipples(t){
    cursor=0;
    ambient.forEach(([x,z],i)=>{
      const f=cyclePhase(t,.32,i*.37);
      ring(x,z,.10+f*.58,.35*Math.sin(Math.PI*f));
    });
    for(const [i,duck] of (waterActors?.ducks??[]).entries()){
      const {x,z}=duck.position,yaw=duck.rotation.y;
      for(let j=0;j<2;j++){
        const f=cyclePhase(t,.9,j*.5+i*.11);
        const trail=.14+f*.40;
        ring(x-Math.sin(yaw)*trail,z-Math.cos(yaw)*trail,.13+f*.26,.38*Math.sin(Math.PI*f),1.45,yaw);
      }
    }
    const f=Math.min(1,frogAge/1.5);
    ring(frogX,frogZ,.10+f*.64,.6*Math.sin(Math.PI*f));
    // Clear unused slots if an actor is absent.
    rippleGeo.setDrawRange(0,cursor);
    rippleGeo.attributes.position.needsUpdate=rippleGeo.attributes.color.needsUpdate=true;
  }
  let elapsed=0,previousStill=null,disposed=false;
  function reset(){
    elapsed=0;frogAge=10;frogWasAirborne=false;previousStill=null;
    const still=Boolean(reducedMotion?.());
    bubbles.visible=shines.visible=!still;lines.visible=!still;
    poseBubbles(0);poseRipples(0);
  }
  reset();
  return {reset,update(dt,player){
    if(disposed||!Number.isFinite(dt)||dt<=0)return;
    elapsed+=dt;frogAge+=dt;
    const still=Boolean(reducedMotion?.()),force=still!==previousStill;previousStill=still;
    const frog=waterActors?.frog;
    if(frog){
      const air=frog.position.y>POND.waterY+.14;
      if(frogWasAirborne&&!air){frogAge=0;frogX=frog.position.x;frogZ=frog.position.z;}
      frogWasAirborne=air;
    }
    bubbles.visible=shines.visible=lines.visible=!still;
    if(still)return;
    if(force||bubbleGate(dt,player,bubbleCenter))poseBubbles(elapsed);
    if(force||rippleGate(dt,player,pondCenter))poseRipples(elapsed);
  },unload(){
    if(disposed)return;disposed=true;root.removeFromParent();
    for(const batch of [bubbles,shines])batch.dispose();
    for(const item of [bubbleGeo,bubbleMat,shineMat,rippleGeo,rippleMat])item.dispose();
  }};
}
