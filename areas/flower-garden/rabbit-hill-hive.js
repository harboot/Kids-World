import {wave,actionEnvelope} from '../../core/object-animation.js';
import {addGroup} from '../../core/geometry.js';

// Local tree attachment; flight paths follow the tree even while it is moved.
export function addRabbitHillHive(THREE,{tree,mesh,round,matte,playCue,reducedMotion}){
  const hive=addGroup(THREE,tree,'Hanging beehive',.50,1.80,.43);
  const gold=matte(0xe3a735),dark=matte(0x563e28),wing=matte(0xfff4d9);
  for(const [y,r] of [[-.28,.18],[-.15,.26],[0,.30],[.15,.25],[.27,.16]])
    mesh(round,gold,0,y,0,r,.12,r,hive);
  mesh(round,dark,0,-.11,.24,.095,.09,.045,hive);
  const bees=Array.from({length:3},(_,i)=>{
    const g=addGroup(THREE,tree,'Hive bee '+i);
    mesh(round,gold,0,0,0,.12,.085,.16,g);
    mesh(round,dark,0,0,.035,.123,.087,.045,g);
    mesh(round,dark,0,0,.145,.065,.063,.055,g);
    const wings=[-1,1].map(side=>mesh(round,wing,side*.11,.07,0,.115,.025,.085,g));
    g.visible=false;return {g,wings};
  });
  let time=5;
  function pose(){
    for(let i=0;i<bees.length;i++){
      const {g,wings}=bees[i],t=Math.max(0,Math.min(1,(time-i*.12)/4.45));
      g.visible=time>=i*.12&&t<1;
      const a=t*Math.PI*4+i*.34,r=1.65,blend=actionEnvelope(t,1,1/7);
      g.position.set(hive.position.x+(Math.cos(a)*r-hive.position.x)*blend,
        hive.position.y+(.5+.18*Math.sin(a*2+i))*blend,
        hive.position.z+(Math.sin(a)*r-hive.position.z)*blend);
      g.rotation.y=-a;
      wings.forEach((w,j)=>w.rotation.z=(j===0?-1:1)*(.35+(reducedMotion?.()?0:wave(time,48,.55))));
    }
  }
  return {tapTargets:[{id:'hill-beehive',sceneId:'rabbit-hill',object:hive,silent:true,onTap(){
    if(!tree.visible||time<5)return false;time=0;pose();
    playCue?.([[79,{wave:'triangle',duration:.25,level:.045}],[83,{duration:.22,level:.035},.15]]);
    return true;
  }}],update(dt){if(time<5){time=Math.min(5,time+dt);pose();}},
    captureState(){return time;},restoreState(state){time=state??5;pose();},reset(){time=5;pose();}};
}
