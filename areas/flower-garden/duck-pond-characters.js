import {actionEnvelope,arc,shakeAngle,lerp,jumpHeight,wave as oscillate} from '../../core/object-animation.js';
import {createInteractionSequence} from '../../core/interaction-sequence.js';
import {createMonkeyModel,createFishermanModel} from '../../core/objects/playset-characters.js';

// Scene-sized articulated characters, using existing geometry/material kit.
export function addPondCharacters(THREE,{scene,willow,bridge,bridgePosition,mesh,round,box,matte,batchParts,placementSurface,playCue,reducedMotion=()=>false}){
  const {root:monkey}=createMonkeyModel(THREE,{parent:willow,mesh,matte,round,batchParts,y:2.7,z:.65});
  monkey.visible=false;
  const {root:fisher,wave,elbow,rod}=createFishermanModel(THREE,{parent:scene,mesh,matte,round,box,batchParts,position:bridgePosition});
  const willowAction=createInteractionSequence({duration:2.8,available:()=>willow.visible});
  const greetAction=createInteractionSequence({duration:2.4,available:()=>fisher.visible});
  const QUAKE=3,quakeAction=createInteractionSequence({duration:QUAKE,available:()=>bridge.visible&&fisher.visible}),fisherY=bridgePosition[1];
  const idleYaw=Math.PI/2,cameraYaw=Math.atan2(-bridgePosition[0],9.5-bridgePosition[2]);
  function pose(){
    const shake=willowAction.time,greet=greetAction.time,t=shake/2.8;
    willow.rotation.z=shake?shakeAngle(shake,12,reducedMotion()?.035:.12,arc(t)):0;
    monkey.visible=shake>.32&&shake<2.6;
    monkey.position.z=.65+actionEnvelope(shake-.32,2.6-.32,1/3)*1.45;
    const quake=quakeAction.time,qe=quake?actionEnvelope(quake,QUAKE,.15,.3):0,calm=reducedMotion()?.35:1;
    const k=Math.max(greet?actionEnvelope(greet,2.4,.2):0,qe),beat=quake||greet;
    // The deck trembles and the fisherman panics: arm up, hopping, then calms down as the shaking fades.
    bridge.rotation.z=shakeAngle(quake,23,.03*calm,qe);bridge.rotation.x=shakeAngle(quake,31,.012*calm,qe);
    bridge.position.y=oscillate(quake,41,.025*calm)*qe;
    fisher.position.y=fisherY+jumpHeight(quake/.7,.13*calm)*qe;
    fisher.rotation.z=shakeAngle(quake,19,.07*calm,qe);
    fisher.rotation.y=lerp(idleYaw,cameraYaw,k);
    wave.rotation.z=-1.75*k;wave.rotation.x=-.25*k;
    elbow.rotation.z=-k*(.75+oscillate(beat,quake?26:13,.38));
    rod.rotation.y=-fisher.rotation.y;
  }
  function activate(root,kind){
    if(!root.visible)return false;
    (kind==='shake'?willowAction:greetAction).start({restart:true});
    playCue?.([[kind==='shake'?74:79,{wave:'triangle',duration:.16,level:.08}]]);pose();return true;
  }
  pose();
  function quake(){
    if(!bridge.visible||!fisher.visible||!quakeAction.start())return false;
    playCue?.([[40,{wave:'noise',duration:.7,level:.14}],[46,{wave:'triangle',duration:.6,level:.1},.25],[43,{wave:'noise',duration:.5,level:.1},.9]]);pose();return true;
  }
  const fixed=(id,object)=>{const home=object.position.clone();return {id,sceneId:'duck-pond',object,dragSurface:placementSurface,enabled:()=>false,constrainPosition:p=>p.copy(home),place(){if(object.visible)return false;object.position.copy(home);return true;}};};
  const fixedTargets=[fixed('pond-bridge',bridge),fixed('pond-fisherman',fisher)];
  return {fixedTargets,tapTargets:[
    {id:'tap-pond-willow',sceneId:'duck-pond',object:willow,silent:true,onTap:()=>activate(willow,'shake')},
    {id:'tap-pond-fisherman',sceneId:'duck-pond',object:fisher,silent:true,onTap:()=>activate(fisher,'greet')},
  ],quake,update(dt){willowAction.update(dt);greetAction.update(dt);quakeAction.update(dt);pose();},reset(){willowAction.reset();greetAction.reset();quakeAction.reset();pose();},captureState(){return {shake:willowAction.time,greet:greetAction.time,quake:quakeAction.time};},restoreState(s){willowAction.restoreState(s?.shake);greetAction.restoreState(s?.greet);quakeAction.restoreState(s?.quake);pose();}};
}
