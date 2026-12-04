import { EYE_HEIGHT } from '../../core/player.js';
import { worldPoint } from './layout.js';
import { curb } from './streets.js';
import { slateElevator } from './office-lobby.js';

// Three ordered clicks; lift traversal is independent of mission progress.
export function createHarbootMission({THREE,scene,notify=()=>{},playCue=()=>{},reducedMotion=()=>false},lot,dc,onFinish=()=>{}){
 const row={id:'technician',title:'Technician: Restore Network',total:3,current:0,complete:false};
 const root=new THREE.Group();root.name='HARBOOT network recovery';root.position.set(lot.x,0,lot.z);root.rotation.y=lot.yaw;scene.add(root);
 const navy=0x263949,steel=0x9baab3,cyan=0x53f5ff,red=0xf35a4c,orange=0xe9aa54;
 const boxGeo=new THREE.BoxGeometry(),ringGeo=new THREE.TorusGeometry(.44,.06,6,20),sphereGeo=new THREE.IcosahedronGeometry(.5,1);
 const materials=new Map(),basic=new THREE.MeshBasicMaterial();
 function mesh(parent,geometry,color,x,y,z,w,h,d,opts={}){
   const key=color+':'+!!opts.unlit;
   if(!materials.has(key))materials.set(key,opts.unlit?new THREE.MeshBasicMaterial({color}):new THREE.MeshLambertMaterial({color,flatShading:true}));
   const m=new THREE.Mesh(geometry,materials.get(key));m.position.set(x,y,z);
   m.scale.set(w,h,d);m.rotation.set(opts.pitch??0,opts.yaw??0,opts.roll??0,'YXZ');parent.add(m);return m;
 }
 const box=(parent,c,x,y,z,w,h,d,o)=>mesh(parent,boxGeo,c,x,y,z,w,h,d,o);
 // Power-state meshes are grouped into a handful of instanced draw calls.
 // Static rack chassis remain in the existing city batches; no per-frame allocation.
 function batch(name,entries){
   const g=new THREE.Group();g.name=name;root.add(g);
   const tr=new THREE.Object3D(),tint=new THREE.Color();
   const shapes={box:boxGeo,tire:ringGeo,round:sphereGeo};
   for(const shape of Object.keys(shapes)){
     const rows=entries.filter(p=>p[0]===shape);
     if(!rows.length)continue;
     const inst=new THREE.InstancedMesh(shapes[shape],basic,rows.length);
     rows.forEach(([_,color,x,y,z,w,h,d,o={}],j)=>{
       tr.position.set(x,y,z);tr.rotation.set(o.pitch??0,o.yaw??0,o.roll??0,'YXZ');tr.scale.set(w,h,d);tr.updateMatrix();
       inst.setMatrixAt(j,tr.matrix);inst.setColorAt(j,tint.set(color));
     });
     inst.instanceMatrix.needsUpdate=true;inst.instanceColor.needsUpdate=true;inst.computeBoundingSphere();g.add(inst);
   }
   return g;
 }
 // Order the original instance buffer: room lights first, then complete
 // racks in a spatial wave from the back wall toward the command table.
 // Changing InstancedMesh.count reveals each rack without extra draw calls
 // or per-frame matrix/geometry uploads.
 const racks=[...(dc.rackPower??[])].sort((a,b)=>a.z-b.z||a.x-b.x);
 const rackIndices=new Set();
 for(const r of racks)for(let j=r.start;j<r.end;j++)rackIndices.add(j);
 const orderedPower=dc.powered.filter((_,j)=>!rackIndices.has(j));
 const ambientCount=orderedPower.length,rackEnds=[];
 for(const r of racks){
   orderedPower.push(...dc.powered.slice(r.start,r.end));
   rackEnds.push(orderedPower.length);
 }
 const powered=batch('HARBOOT powered server lights',orderedPower);
 const powerMesh=powered.children[0]; // All powered entries are boxes.
 const hologram=batch('HARBOOT active hologram',dc.hologram);
 const hologramPivot=new THREE.Vector3(0,dc.floor+1.10,3.8);
 function showPower(count){
   if(powerMesh)powerMesh.count=count;
   powered.visible=count>0;
 }
 function showHologram(progress){
   const k=Math.max(0,Math.min(1,progress)),scale=k*k*(3-2*k);
   hologram.visible=k>0;
   hologram.scale.setScalar(Math.max(.001,scale));
   hologram.position.copy(hologramPivot).multiplyScalar(1-Math.max(.001,scale));
 }
 function showOnline(online){
   showPower(online?orderedPower.length:0);
   powered.visible=online;
   showHologram(online?1:0);
 }
 function revealRecovery(elapsed){
   const rackCount=Math.min(racks.length,Math.floor(Math.max(0,elapsed)/3*racks.length));
   showPower(rackCount?rackEnds[rackCount-1]:ambientCount);
   showHologram((elapsed-3)/2);
 }
 // Left lift panel, visible from the lobby aisle. Broken pipe ends are
 // capped independently; the missing bridge appears on the first click.
 const cable=new THREE.Group();cable.name='HARBOOT power cable repaired';root.add(cable);
 const z=slateElevator.entranceZ+.32,x=-2.45,y=curb+1.56;
 for(const side of [-1,1]){
   box(root,steel,x+side*.60,y,z,.43,.22,.20);
   box(root,navy,x+side*.41,y,z,.12,.25,.25);
   box(root,orange,x+side*.28,y,z+.015,.22,.105,.12);
   box(root,steel,x+side*.69,y+.38,z,.16,.58,.17);
 }
 box(cable,orange,x,y,z+.015,.38,.105,.12);
 box(cable,steel,x,y,z,.45,.21,.19);
 box(cable,cyan,x,y,z+.112,.25,.065,.024,{unlit:true});
 const lamp=box(root,red,x,curb+2.19,z,.26,.10,.05,{unlit:true});
 const ready=box(root,cyan,x,curb+2.19,z+.035,.26,.10,.05,{unlit:true});
 // The eighth side-wall rack at z=.28 is away from all three DC NPCs.
 const faultZ=-10.6+8*1.36,fx=-2.54,fy=dc.floor+1.43;
 const damage=new THREE.Group();damage.name='HARBOOT damaged server';root.add(damage);
 box(damage,0x39282a,fx,fy,faultZ,.075,.235,.89);
 for(let j=0;j<3;j++)box(damage,0x161f25,fx+.052,fy-.07+j*.07,faultZ,.026,.028,.62);
 box(damage,red,fx+.072,fy+.058,faultZ+.34,.035,.068,.08,{unlit:true});
 const smoke=new THREE.Group();smoke.name='HARBOOT server smoke';root.add(smoke);
 const puffs=[];
 for(let j=0;j<5;j++){
   const p=mesh(smoke,sphereGeo,j%2?0x666d75:0x454e56,fx+.10,fy+.20,faultZ,.22,.22,.22);
   puffs.push(p);
 }
 const button=box(root,0x693c40,.44,dc.floor+1.105,4.48,.25,.07,.24);
 const buttonOn=box(root,cyan,.44,dc.floor+1.15,4.48,.20,.045,.19,{unlit:true});
 // Small unobtrusive floating markers for the current click target only.
 const markers=[];
 function interaction(label,u,v,floor,anchor,stage,action){
   const [wx,wz]=worldPoint(lot,u,v);
   const marker=mesh(root,ringGeo,orange,u,floor+.065,v,.64,.64,.12,{pitch:Math.PI/2,unlit:true});
   markers.push(marker);
   return {label,x:wx,z:wz,anchorY:floor+anchor,radius:1.30,
     get active(){return row.current===stage;},
     reachable:p=>row.current===stage&&Math.abs(p.y-floor-EYE_HEIGHT)<.45,
     act(controls={}){if(row.current!==stage)return;row.current++;apply();action(controls);}
   };
 }
 const cue=[[520,{duration:.10,level:.12}],[760,{duration:.17,level:.12}]];
 const interactions=[
   interaction('Reconnect power cable',x,slateElevator.entranceZ+.90,curb,1.55,0,()=>{notify('Power cable connected. Take the lift to the datacenter.');playCue(cue);}),
   interaction('Replace damaged server',-1.96,faultZ,dc.floor,1.43,1,()=>{notify('Server replaced. Start the system at the command table.');playCue(cue);}),
   interaction('Start system',0,2.22,dc.floor,1.10,2,startRecoveryCinematic)
 ];
 function apply(){
   const online=row.current===3;
   row.complete=online;
   cable.visible=row.current>=1;lamp.visible=row.current===0;ready.visible=row.current>=1;
   damage.visible=smoke.visible=row.current<2;buttonOn.visible=online;
   showOnline(online);
   markers.forEach((m,j)=>m.visible=row.current===j);
 }
 // A dedicated guided camera leaves the player's position and view intact.
 // All shot endpoints are in the clear central aisle, below the ceiling.
 const cinematicCamera=new THREE.PerspectiveCamera(68,1,.05,100);
 const point=(u,y,v)=>{const [x,z]=worldPoint(lot,u,v);return new THREE.Vector3(x,dc.floor+y,z);};
 const shots=[
   {duration:3,from:point(.40,1.70,-5.0),to:point(.50,1.58,1.25),
     focusFrom:point(-2.65,1.40,-4.0),focusTo:point(-2.65,1.48,2.4)},
   {duration:2,from:point(-1.55,2.17,.90),to:point(-1.46,1.91,2.12),
     focusFrom:point(0,1.47,3.8),focusTo:point(0,1.70,3.8)}
 ];
 const target=new THREE.Vector3();
 let cinematic=null;
 function finishRecovery(){
   showOnline(true);
   notify('Network restored! All servers are online.');
   playCue([...cue,[940,{duration:.23,level:.13}]]);
   onFinish();
 }
 function drawShot(shot,k){
   const eased=k*k*(3-2*k);
   cinematicCamera.position.lerpVectors(shot.from,shot.to,eased);
   target.lerpVectors(shot.focusFrom,shot.focusTo,eased);
   cinematicCamera.lookAt(target);
   cinematicCamera.updateMatrixWorld();
 }
 function startRecoveryCinematic({guideCamera}={}){
   if(reducedMotion?.()||!guideCamera){finishRecovery();return;}
   drawShot(shots[0],0);
   const release=guideCamera(()=>{},{camera:cinematicCamera,fov:68});
   if(typeof release!=='function'){finishRecovery();return;}
   cinematic={release,shot:0,elapsed:0,total:0};
   revealRecovery(0);
   notify('Starting servers...');
   playCue(cue);
 }
 function stopCinematic(){
   if(!cinematic)return;
   const {release}=cinematic;cinematic=null;release();
 }
 function updateCinematic(dt){
   if(!cinematic)return;
   if(reducedMotion?.()){stopCinematic();finishRecovery();return;}
   cinematic.elapsed+=dt;
   cinematic.total+=dt;
   revealRecovery(cinematic.total);
   while(cinematic&&cinematic.elapsed>=shots[cinematic.shot].duration){
     cinematic.elapsed-=shots[cinematic.shot].duration;
     cinematic.shot++;
     if(cinematic.shot===shots.length){stopCinematic();finishRecovery();return;}
     if(cinematic.shot===1)notify('Initializing holographic command center...');
   }
   const shot=shots[cinematic.shot];
   drawShot(shot,cinematic.elapsed/shot.duration);
 }
 let time=0;
 function reset(){stopCinematic();row.current=0;time=0;apply();updateSmoke(0);}
 function updateSmoke(t){
   puffs.forEach((p,j)=>{
     const a=(t*.73+j/5)%1,size=.15+a*.28;
     p.position.set(fx+.11+Math.sin(j*2.4+a*3)*.10,Math.min(dc.ceiling-.19,fy+.20+a*.88),faultZ+Math.cos(j*1.7+a*2)*.13);
     p.scale.set(size,size*.94,size);
   });
 }
 reset();
 return {row,interactions,reset,
   get hint(){return ['HARBOOT: reconnect the broken power cable beside the lobby lift, or drive an emergency vehicle.',
     'HARBOOT: take the lift and replace the smoking server.',
     'HARBOOT: start the system at the command table.',
     'Network online. Drive an emergency vehicle to take another call, or visit the rooftop.'][row.current];},
   update(dt,viewer){
     if(!Number.isFinite(dt)||dt<=0)return;
     updateCinematic(dt);
     if(!smoke.visible||reducedMotion?.())return;
     if(viewer&&(Math.hypot(viewer.x-lot.x,viewer.z-lot.z)>26||Math.abs(viewer.y-dc.floor-EYE_HEIGHT)>4))return;
     time+=dt;updateSmoke(time);
   }
 };
}
