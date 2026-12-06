// Update-loop driven, serializable sequence. No timers or global state.
// Pose channels can overlap; event markers fire once per forward traversal.
export function createInteractionSequence({duration,markers=[],startOffset=.001,available=()=>true}){
  if(!Number.isFinite(duration)||duration<=0||!Number.isFinite(startOffset)||startOffset<=0||startOffset>=duration||
     markers.some(m=>!Number.isFinite(m.at)||m.at<0||m.at>duration||typeof m.run!=='function'))
    throw new RangeError('Invalid interaction sequence');
  const ordered=[...markers].sort((a,b)=>a.at-b.at);
  let time=0;
  function advance(dt){
    if(!time||!Number.isFinite(dt)||dt<=0)return;
    if(!available()){time=0;return;}
    const previous=time,next=Math.min(duration,time+dt);
    time=next>=duration?0:next;
    for(const m of ordered)if(previous<m.at&&m.at<=next)m.run();
  }
  return {
    get active(){return time>0;},get time(){return time;},
    start({restart=false}={}){
      if(!available()||time&&!restart)return false;
      time=startOffset;
      for(const m of ordered)if(m.at<=startOffset)m.run();
      return true;
    },
    update:advance,reset(){time=0;},captureState:()=>time,
    restoreState(value){time=Number.isFinite(value)&&value>0&&value<duration?value:0;},
  };
}
// Sample a timed pose without owning the scene's gameplay state.
export function sequenceProgress(time,start,duration){
  if(!Number.isFinite(duration)||duration<=0)throw new RangeError('Invalid sequence segment');
  return Math.max(0,Math.min(1,(time-start)/duration));
}
export const crossedMarker=(previous,delta,at)=>previous<at&&previous+delta>=at;
