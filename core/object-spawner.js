// Reusable scene-scoped pooled item respawn, with optional growth.
export function createObjectSpawner(items,{delay=8,growthFraction=.45,scale=1,minScale=.12}={}){
  if(!Number.isFinite(delay)||delay<0||!Number.isFinite(growthFraction)||growthFraction<0||growthFraction>1)throw new RangeError('Invalid respawn settings');
  const remaining=items.map(()=>0);
  function show(i){items[i].visible=true;items[i].scale.setScalar(scale);}
  function apply(i){
    if(remaining[i]===0){show(i);return;}
    const growth=growthFraction===0?0:Math.max(0,Math.min(1,1-remaining[i]/(delay*growthFraction)));
    items[i].visible=growth>0;items[i].scale.setScalar(scale*Math.max(minScale,growth));
  }
  return {
    snapshot:()=>remaining.slice(),
    restore(values){items.forEach((_,i)=>{remaining[i]=values[i];apply(i);});},
    ready(i){return remaining[i]===0&&items[i]?.visible===true;},
    consume(i){
      if(!items[i]||remaining[i]>0||!items[i].visible)return false;
      remaining[i]=delay;
      if(delay===0)show(i);else items[i].visible=false;
      return true;
    },
    update(dt){
      if(!Number.isFinite(dt)||dt<=0)return;
      for(let i=0;i<items.length;i++){
        if(remaining[i]<=0)continue;
        remaining[i]=Math.max(0,remaining[i]-dt);
        apply(i);
      }
    },
    reset(){items.forEach((_,i)=>{remaining[i]=0;show(i);});},
  };
}
