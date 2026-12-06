// Reusable scalar animation state. Callers choose model axes and own visibility.
const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const step=dt=>Number.isFinite(dt)&&dt>0?Math.min(dt,.25):0;
export function createRotationalAnimation({speed=0,angle=0,response=3}={}){
  let theta=angle,velocity=speed;
  return {
    get angle(){return theta;},get speed(){return velocity;},
    update(dt,targetSpeed){
      dt=step(dt);if(!Number.isFinite(targetSpeed))targetSpeed=0;
      velocity+=(targetSpeed-velocity)*(1-Math.exp(-response*dt));
      theta=((theta+velocity*dt)%TAU+TAU)%TAU;return theta;
    },
    reset(){theta=angle;velocity=speed;},
    captureState:()=>[theta,velocity],
    restoreState(state){theta=Number.isFinite(state?.[0])?state[0]:angle;velocity=Number.isFinite(state?.[1])?state[1]:speed;},
  };
}
export function createPendulumAnimation({period=2.4,amplitude=.35,response=3}={}){
  let phase=0,extent=0;
  return {
    get angle(){return Math.sin(phase)*extent;},
    update(dt,strength=1){
      dt=step(dt);const target=amplitude*clamp(Number.isFinite(strength)?strength:0,0,1.5);
      extent+=(target-extent)*(1-Math.exp(-response*dt));
      phase=(phase+dt*TAU/period)%TAU;
      return Math.sin(phase)*extent;
    },
    reset(){phase=0;extent=0;},
    captureState:()=>[phase,extent],
    restoreState(state){phase=Number.isFinite(state?.[0])?state[0]:0;extent=Number.isFinite(state?.[1])?state[1]:0;},
  };
}
// A coherent breeze with slow variation and a decaying, repeatable gust.
// strength is shared by rotational, pendulum, vegetation and flying objects.
export function createWindResponse({reducedMotion=()=>false}={}){
  let time=0,gust=0,travel=0;
  const strength=()=>.57+.19*Math.sin(time*.56)+.13*Math.sin(time*1.27+.6)+gust*.48;
  return {
    get time(){return time;},get strength(){return strength();},get travel(){return travel;},
    get motion(){return reducedMotion?.()?.35:1;},
    gust(){gust=1;},
    update(dt){dt=step(dt);if(reducedMotion?.()||!dt)return false;
      time+=dt;gust*=Math.exp(-dt*.48);travel+=dt*(.55+.72*strength());return true;
    },
    reset(){time=gust=travel=0;},
    captureState:()=>({time,gust,travel}),
    restoreState(s){time=Number.isFinite(s?.time)?s.time:0;gust=Number.isFinite(s?.gust)?clamp(s.gust,0,1):0;travel=Number.isFinite(s?.travel)?s.travel:time;},
  };
}
