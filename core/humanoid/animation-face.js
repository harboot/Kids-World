// Optional face layer: only shared head meshes, no new geometry or materials.
// Custom portraits can retain their local expression/eyelid implementation.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=(v,d=0)=>Number.isFinite(v)?v:d;
export function createNpcFace(character,{blinkInterval=4.1,initialPhase=0}={}){
  const head=character.joints.get('head');
  const parts=(character.meshes??[]).filter(m=>m.parent===head&&m.userData.humanoidPart==='head');
  const eyeParts=parts.filter(m=>m.name==='eye');
  const eyes=parts.filter(m=>m.name==='eye'||m.name==='iris'||(m.name==='cream'&&eyeParts.some(e=>Math.abs(e.position.x-m.position.x)<e.scale.x&&Math.abs(e.position.y-m.position.y)<e.scale.y)));
  const mouth=parts.filter(m=>m.name==='mouth'||m.name==='mouth corner');
  const brows=parts.filter(m=>m.name==='eyebrow');
  const centerMouth=mouth.find(m=>m.name==='mouth');
  const extraCorners=centerMouth&&!mouth.some(m=>m.name==='mouth corner')?[-1,1].map(sign=>{
    const m=centerMouth.clone();m.name='NPC animated mouth corner';m.visible=false;head.add(m);return {m,sign};
  }):[];
  const records=[...new Set([...eyes,...mouth,...brows])].map(m=>({m,p:m.position.clone(),s:m.scale.clone(),r:m.rotation.clone()}));
  let time=finite(initialPhase),disposed=false;
  const restore=()=>{for(const {m,p,s,r} of records){m.position.copy(p);m.scale.copy(s);m.rotation.copy(r);}for(const {m} of extraCorners)m.visible=false;};
  return {
    update(dt,{expression='neutral',talking=false,closed=false,lookYaw=0,lookPitch=0,still=false}={}){
      if(disposed)return;
      if(!Number.isFinite(dt)||dt<0)throw new Error('Invalid face animation delta.');
      if(!still)time+=dt;
      restore();
      const period=Math.max(1,finite(blinkInterval,4.1));
      const phase=((time%period)+period)%period;
      const blink=closed?0:still?1:phase<.16?1-.93*Math.sin(Math.PI*phase/.16):1;
      const speech=talking&&!still?.35+.65*Math.abs(Math.sin(time*13)):0;
      const yaw=clamp(finite(lookYaw),-1,1),pitch=clamp(finite(lookPitch),-1,1);
      for(const {m,sign} of extraCorners){
        if(!centerMouth.visible||!['smile','sad'].includes(expression))continue;
        const bend=expression==='smile'?1:-1;
        m.visible=true;m.position.copy(centerMouth.position);m.scale.copy(centerMouth.scale);
        m.position.x+=sign*centerMouth.scale.x*.77;m.position.y+=bend*centerMouth.scale.y*.40;
        m.position.z-=centerMouth.scale.z*.12;m.scale.x*=.52;m.scale.y*=.60;m.rotation.z=sign*bend*.36;
      }
      for(const {m,p,s,r} of records){
        if(!m.visible)continue; // never reveal a fitted helmet's hidden face
        if(eyes.includes(m)){
          const center=eyeParts.reduce((best,e)=>!best||Math.abs(e.position.x-p.x)<Math.abs(best.position.x-p.x)?e:best,null);
          const ey=center?.position.y??p.y;
          m.scale.y=s.y*Math.max(.025,blink);
          m.position.y=ey+(p.y-ey)*blink;
          if(m.name!=='eye'){m.position.x+=yaw*s.x*.30;m.position.y+=pitch*s.y*.20*blink;}
        }else if(mouth.includes(m)){
          m.scale.y=s.y*(1+1.8*speech+(expression==='surprised'?1.6:0));
          if(expression==='smile'||expression==='sad'){const sign=expression==='smile'?1:-1;m.position.y+=sign*s.y*.3;m.rotation.z=r.z+Math.sign(p.x)*sign*.24;}
        }else{
          const sign=Math.sign(p.x);
          if(expression==='angry')m.rotation.z=r.z+sign*.32;
          if(expression==='sad')m.rotation.z=r.z-sign*.26;
          if(expression==='surprised')m.position.y+=s.y*.8;
        }
      }
    },
    reset(){time=finite(initialPhase);restore();},
    dispose(){if(!disposed){restore();for(const {m} of extraCorners)m.removeFromParent();disposed=true;}},
  };
}
