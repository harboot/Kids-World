import {actionEnvelope,arc,shakeAngle,lerp,wave as oscillate} from '../../core/object-animation.js';
import {createInteractionSequence} from '../../core/interaction-sequence.js';
import {addGroup} from '../../core/geometry.js';

// Scene-sized articulated characters, using existing geometry/material kit.
export function addPondCharacters(THREE,{scene,willow,bridge,bridgePosition,mesh,round,box,matte,batchParts,placementSurface,playCue,reducedMotion=()=>false}){
  const monkey=addGroup(THREE,willow,'Peekaboo monkey',0,2.7,.65);
  const brown=matte(0x94613e),cream=matte(0xf1c795),dark=matte(0x33251e);
  mesh(round,brown,0,-.26,0,.26,.34,.21,monkey);
  mesh(round,brown,0,.08,0,.32,.31,.28,monkey);
  for(const s of [-1,1]){
    mesh(round,brown,s*.31,.10,0,.15,.16,.12,monkey);
    mesh(round,cream,s*.32,.10,.09,.10,.11,.06,monkey);
    mesh(round,cream,s*.12,.10,.22,.15,.17,.08,monkey);
    mesh(round,dark,s*.11,.13,.29,.043,.055,.025,monkey);
    mesh(round,brown,s*.20,-.27,.12,.11,.25,.11,monkey);
  }
  mesh(round,cream,0,-.07,.28,.21,.15,.10,monkey);
  mesh(round,dark,0,-.06,.37,.055,.035,.025,monkey);
  batchParts(monkey);monkey.visible=false;

  const fisher=addGroup(THREE,scene,'Human fisherman',...bridgePosition);
  const skin=matte(0xe9b184),shirt=matte(0x5897ad),pants=matte(0x53647d),shoe=matte(0x594332);
  for(const s of [-1,1]){
    mesh(round,pants,s*.115,.30,0,.12,.30,.12,fisher);
    mesh(round,shoe,s*.115,.075,.07,.14,.075,.21,fisher);
  }
  mesh(round,shirt,0,.70,0,.28,.31,.18,fisher);
  mesh(round,skin,0,1.05,0,.09,.13,.09,fisher);
  mesh(round,skin,0,1.23,0,.23,.26,.21,fisher);
  mesh(round,matte(0x704a32),0,1.39,-.025,.235,.13,.205,fisher);
  for(const s of [-1,1]){
    mesh(round,dark,s*.078,1.25,.19,.027,.035,.018,fisher);
    mesh(round,skin,s*.23,1.22,0,.055,.09,.06,fisher);
  }
  const cap=matte(0x52734a);
  mesh(round,cap,0,1.44,-.015,.26,.10,.23,fisher);
  mesh(box,cap,0,1.40,.19,.28,.035,.22,fisher);
  const wave=addGroup(THREE,fisher,'Fisherman waving arm',-.27,.88,0);
  mesh(round,shirt,0,-.13,0,.105,.17,.10,wave);
  const elbow=addGroup(THREE,wave,'Waving forearm',0,-.25,0);
  mesh(round,skin,0,-.12,0,.079,.15,.075,elbow);
  mesh(round,skin,0,-.26,0,.09,.10,.07,elbow);
  const rodArm=addGroup(THREE,fisher,'Fishing arm',.27,.85,0);
  rodArm.rotation.x=-.85;rodArm.rotation.z=.36;
  mesh(round,shirt,0,-.13,0,.10,.16,.10,rodArm);
  mesh(round,skin,0,-.35,0,.08,.16,.08,rodArm);
  const rod=addGroup(THREE,fisher,'Fishing rod',.32,.61,.28);rod.rotation.y=-Math.PI/2;
  const pole=mesh(box,matte(0x805a38),.60,.30,0,1.38,.035,.035,rod);pole.rotation.z=.46;
  const tip=new THREE.Vector3(1.22,.61,0);
  const lineHeight=bridgePosition[1]+.61+.61-.06;
  mesh(box,matte(0xd2e6e5),tip.x,tip.y-lineHeight/2,0,.009,lineHeight,.009,rod);
  mesh(round,matte(0xee674e),tip.x,tip.y-lineHeight,0,.055,.08,.055,rod);
  batchParts(fisher);
  const willowAction=createInteractionSequence({duration:2.8,available:()=>willow.visible});
  const greetAction=createInteractionSequence({duration:2.4,available:()=>fisher.visible});
  const idleYaw=Math.PI/2,cameraYaw=Math.atan2(-bridgePosition[0],9.5-bridgePosition[2]);
  function pose(){
    const shake=willowAction.time,greet=greetAction.time,t=shake/2.8;
    willow.rotation.z=shake?shakeAngle(shake,12,reducedMotion()?.035:.12,arc(t)):0;
    monkey.visible=shake>.32&&shake<2.6;
    monkey.position.z=.65+actionEnvelope(shake-.32,2.6-.32,1/3)*1.45;
    const k=greet?actionEnvelope(greet,2.4,.2):0;
    fisher.rotation.y=lerp(idleYaw,cameraYaw,k);
    wave.rotation.z=-1.75*k;wave.rotation.x=-.25*k;
    elbow.rotation.z=-k*(.75+oscillate(greet,13,.38));
    rod.rotation.y=-fisher.rotation.y;
  }
  function activate(root,kind){
    if(!root.visible)return false;
    (kind==='shake'?willowAction:greetAction).start({restart:true});
    playCue?.([[kind==='shake'?74:79,{wave:'triangle',duration:.16,level:.08}]]);pose();return true;
  }
  pose();
  const fixed=(id,object)=>{const home=object.position.clone();return {id,sceneId:'duck-pond',object,dragSurface:placementSurface,enabled:()=>false,constrainPosition:p=>p.copy(home),place(){if(object.visible)return false;object.position.copy(home);return true;}};};
  const fixedTargets=[fixed('pond-bridge',bridge),fixed('pond-fisherman',fisher)];
  return {fixedTargets,tapTargets:[
    {id:'tap-pond-willow',sceneId:'duck-pond',object:willow,silent:true,onTap:()=>activate(willow,'shake')},
    {id:'tap-pond-fisherman',sceneId:'duck-pond',object:fisher,silent:true,onTap:()=>activate(fisher,'greet')},
  ],update(dt){willowAction.update(dt);greetAction.update(dt);pose();},reset(){willowAction.reset();greetAction.reset();pose();},captureState(){return {shake:willowAction.time,greet:greetAction.time};},restoreState(s){willowAction.restoreState(s?.shake);greetAction.restoreState(s?.greet);pose();}};
}
