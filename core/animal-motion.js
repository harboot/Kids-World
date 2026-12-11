import {distanceXZ} from './object-attraction.js';
import {faceTargetYaw,smoothTurn} from './object-animation.js';
import {stepStraight} from './npc/pass-through.js';

// Locomotion policy; rigs retain their own walk/run/swim poses.
export function createAnimalMotion({nav,heightAt,canMove=()=>true,turnRate=9,arrival=.075,
  offsets=[0,.42,-.42,.85,-.85,1.27,-1.27],stuckSeconds=Infinity}){
  function turn(a,angle,dt){
    if(canMove(a))a.root.rotation.y=smoothTurn(a.root.rotation.y,angle,dt,turnRate);
  }
  // Pass-through is latched per leg (hysteresis): once an animal starts walking straight through objects toward a
  // goal it keeps doing so until it arrives, so it never flips between steering around and pushing through.
  function passStep(a,goal,dt,stride){
    const p=a.root.position,next={x:p.x,z:p.z},yaw=stepStraight(next,goal,stride);
    if(yaw===null||!(nav.inside?.(a,next.x,next.z)??true))return false;
    p.set(next.x,heightAt(next.x,next.z),next.z);turn(a,yaw,dt);a.moving=true;return true;
  }
  function move(a,goal,dt){
    if(!canMove(a)){a.moving=false;return false;}
    const p=a.root.position,d=distanceXZ(p,goal);
    if(d<arrival){a.moving=false;a.passGoal=null;a.blocked=0;return true;}
    const stride=Math.min(d,a.speed*dt),angle=faceTargetYaw(p,goal);
    if(a.passGoal&&distanceXZ(a.passGoal,goal)>.3)a.passGoal=null;
    if(a.passGoal&&passStep(a,goal,dt,stride)){if(distanceXZ(p,goal)<arrival){a.passGoal=null;a.blocked=0;return true;}return false;}
    for(const offset of offsets){
      const dir=angle+offset,x=p.x+Math.sin(dir)*stride,z=p.z+Math.cos(dir)*stride;
      if(!nav.line(a,p,{x,z},true))continue;
      const nextDistance=Math.hypot(x-goal.x,z-goal.z);
      p.set(x,heightAt(x,z),z);turn(a,dir,dt);a.moving=true;
      // A sidestep (offset) or slow progress both count as blocked, so a narrow gap is detected before the animal jitters.
      a.blocked=(offset!==0&&stuckSeconds<Infinity)||d-nextDistance<stride*.45?a.blocked+dt:Math.max(0,a.blocked-dt*2);
      if(a.blocked>=stuckSeconds*.6){a.passGoal={x:goal.x,z:goal.z};}
      return distanceXZ(p,goal)<arrival;
    }
    a.blocked+=dt;
    // Last resort (core/npc/pass-through.js): stuck too long, so step straight on through objects, inside the play area only.
    if(a.blocked>=stuckSeconds*.6){
      a.passGoal={x:goal.x,z:goal.z};
      if(passStep(a,goal,dt,stride))return distanceXZ(p,goal)<arrival;
    }
    a.moving=false;turn(a,angle,dt);return false;
  }
  function followRoute(a,dt){
    if(!a.path.length){a.moving=false;return true;}
    if(move(a,a.path[0],dt))a.path.shift();
    return a.path.length===0;
  }
  function chase(a,goal,dt,{reach=.23,blockedLimit=.4,replanDelay=.8}={}){
    if(!canMove(a)){a.moving=false;return;}
    if(distanceXZ(a.root.position,goal)<reach){a.path=[];a.moving=false;return;}
    a.reroute=Math.max(0,a.reroute-dt);
    if(a.blocked<blockedLimit&&nav.line(a,a.root.position,goal)){
      a.path=[];move(a,goal,dt);return;
    }
    if(a.reroute===0){a.path=nav.route(a,goal,{dynamic:true});a.reroute=replanDelay;}
    followRoute(a,dt);
  }
  function routeTo(a,goal,options){a.path=nav.route(a,goal,options);return a.path.length>0;}
  return {turn,move,followRoute,chase,routeTo};
}

// A bounded breadcrumb trail lets followers take the leader's actual route.
export function recordTrail(trail,point,{spacing=.125,capacity=220}={}){
  const last=trail.at(-1);
  if(!last||distanceXZ(last,point)>spacing){trail.push({x:point.x,z:point.z});if(trail.length>capacity)trail.shift();}
}
export function pointBehind(trail,position,yaw,distance){
  let next=position;
  for(let i=trail.length-1;i>=0;i--){
    const p=trail[i],d=distanceXZ(p,next);
    if(d>=distance&&d>0){const t=distance/d;return {x:next.x+(p.x-next.x)*t,z:next.z+(p.z-next.z)*t};}
    distance-=d;next=p;
  }
  return {x:next.x-Math.sin(yaw)*distance,z:next.z-Math.cos(yaw)*distance};
}
// Pick a reachable wander goal; caller owns random source and timing.
export function chooseWanderGoal(nav,actor,candidates){
  for(const goal of candidates){const path=nav.route(actor,goal,{exact:true});if(path.length)return path;}
  return [];
}
