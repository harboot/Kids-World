// Cosmetic military jobs. All props use the area's existing moving batches.
const dark=0x30434b,steel=0x8c9c9d,green=0x638e72,blue=0x72c4df,wood=0xc49b65;
export function createSoldierActivity(kit,moving,rig,action){
  const {group}=kit,{add}=moving;
  const joints=rig.joints, joint=id=>joints.get(id);
  const hips=joint('hips'),chest=joint('chest'),head=joint('head');
  const arms=['right','left'].map(s=>joint(s+'Shoulder'));
  const elbows=['right','left'].map(s=>joint(s+'Elbow'));
  const legs=['right','left'].map(s=>joint(s+'Hip'));
  const knees=['right','left'].map(s=>joint(s+'Knee'));
  const ankles=['right','left'].map(s=>joint(s+'Ankle'));
  const available=['radio','binoculars','stretch','squat','dumbbell','sweep','clipboard','drink','crate','wrench','signal','tablet'];
  if(!available.includes(action))return null;
  function prop(name,side=0){
    const s=side?'left':'right',hand=joint(s+'Wrist')??joint(s+'Hand')??elbows[side];
    return group(name,0,hand===elbows[side]?-.30:-.06,0,0,hand);
  }
  let item;
  if(action==='radio'){
    item=prop('Handheld military radio');
    add(item,'box',dark,0,0,0,.10,.18,.075);
    add(item,'box',green,0,.025,.042,.065,.042,.012);
    add(item,'box',dark,0,.17,-.015,.025,.18,.025);
    for(let j=0;j<3;j++)add(item,'box',steel,0,-.045-j*.018,.042,.054,.007,.01);
  }else if(action==='binoculars'){
    item=group('Field binoculars',0,.04,.225,0,head);
    for(const s of [-1,1]){
      add(item,'drum',dark,s*.084,0,.035,.066,.17,.066,[Math.PI/2,0,0]);
      add(item,'drum',blue,s*.084,0,.125,.044,.018,.044,[Math.PI/2,0,0]);
    }
    add(item,'box',steel,0,0,.035,.10,.055,.06);
  }else if(action==='dumbbell'){
    for(let i=0;i<2;i++){
      const weight=prop('Training dumbbell',i);
      add(weight,'drum',steel,0,0,.015,.035,.25,.035,[0,0,Math.PI/2]);
      for(const s of [-1,1])add(weight,'drum',dark,s*.12,0,.015,.09,.075,.09,[0,0,Math.PI/2]);
    }
  }else if(action==='sweep'){
    item=prop('Yard maintenance broom');
    add(item,'drum',wood,0,-.39,0,.027,1.00,.027);
    add(item,'box',dark,0,-.90,0,.35,.08,.14);
    add(item,'box',wood,0,-.96,0,.34,.12,.14);
  }else if(action==='clipboard'||action==='tablet'){
    item=group(action==='tablet'?'Equipment diagnostic tablet':'Inspection clipboard',0,.035,.38,0,chest);
    item.rotation.x=-.28;
    add(item,'box',dark,0,0,0,.33,.035,.24);
    add(item,'box',action==='tablet'?blue:0xe7dfbc,0,.024,0,.28,.012,.20,[],action==='tablet');
    for(let j=0;j<3;j++)add(item,'box',action==='tablet'?0xc5f4da:green,0,.034,-.065+j*.055,.19,.006,.012);
  }else if(action==='drink'){
    item=prop('Military water canteen');
    add(item,'drum',green,0,0,.055,.069,.16,.069);
    add(item,'drum',dark,0,.092,.055,.042,.034,.042);
    add(item,'box',steel,0,-.01,.124,.10,.048,.02);
  }else if(action==='crate'){
    item=group('Handheld supply parcel',0,-.12,.38,0,chest);
    add(item,'box',wood,0,0,0,.48,.30,.33);
    for(const s of [-1,1])add(item,'box',0x827352,s*.15,0,.002,.045,.305,.337);
    add(item,'box',0xe8e1c4,0,.025,.17,.13,.095,.012);
  }else if(action==='wrench'){
    item=prop('Technician spanner');
    add(item,'box',steel,0,0,.08,.04,.04,.20);
    for(const s of [-1,1])add(item,'box',steel,s*.043,0,.19,.035,.05,.085,[0,s*.18,0]);
  }else if(action==='signal'){
    for(let i=0;i<2;i++){
      const wand=prop('Ground crew signal wand',i);
      add(wand,'drum',dark,0,-.03,0,.035,.13,.035);
      add(wand,'drum',0xffb749,0,-.16,0,.032,.20,.032,[],true);
    }
  }
  const setArm=(i,x,z,e)=>{arms[i].rotation.set(x,0,z);elbows[i].rotation.set(e,0,0);};
  return (time,index,stopped)=>{
    const t=time*1.55+index*.67;
    const wave=Math.sin(t),pulse=.5+.5*wave;
    chest.rotation.set(0,0,0);
    head.rotation.set(.06,0,0);
    hips.position.y=.79;
    for(let i=0;i<2;i++){
      setArm(i,0,i===0?-.08:.08,0);
      legs[i].rotation.set(0,0,0);knees[i].rotation.x=0;ankles[i].rotation.x=0;
    }
    // Stationary workers keep their props in a sensible pose even if a player
    // is nearby; they never translate through the player.
    if(action==='radio'){
      setArm(0,-.90,-.14,-1.26);head.rotation.set(.04,.16*wave,0);
      setArm(1,-.15,.10,-.22-.15*pulse);
    }else if(action==='binoculars'){
      setArm(0,-1.08,-.17,-1.27);setArm(1,-1.08,.17,-1.27);head.rotation.y=.40*Math.sin(t*.45);
    }else if(action==='stretch'){
      const a=1.2+1.72*pulse;
      setArm(0,-.15,-a,-.12);setArm(1,-.15,a,-.12);
      chest.rotation.z=.09*wave;head.rotation.z=-.06*wave;
    }else if(action==='squat'){
      const a=.12+.55*pulse;
      hips.position.y=.79-.24*pulse;
      chest.rotation.x=.20*pulse;
      for(let i=0;i<2;i++){
        setArm(i,-1.00,i===0?-.12:.12,-.23);
        legs[i].rotation.x=-a;knees[i].rotation.x=a*1.85;ankles[i].rotation.x=-a*.85;
      }
    }else if(action==='dumbbell'){
      for(let i=0;i<2;i++)setArm(i,-.12,i===0?-.10:.10,-.20-1.70*(.5+.5*Math.sin(t+i*Math.PI)));
    }else if(action==='sweep'){
      setArm(0,-.45,-.10-.14*wave,-.52);
      setArm(1,-.62,.13,-.85);
      item.rotation.set(.10,.15,.22*wave);
      chest.rotation.y=.16*wave;head.rotation.x=.24;
    }else if(action==='clipboard'||action==='tablet'){
      setArm(0,-.69+.08*wave,-.06,-1.08+.12*wave);
      setArm(1,-.70,.05,-1.06);head.rotation.x=.31+.06*wave;
    }else if(action==='drink'){
      const sip=Math.pow(pulse,3);
      setArm(0,-.42-.66*sip,-.08,-.45-1.05*sip);
      head.rotation.x=-.18*sip;
    }else if(action==='crate'){
      for(let i=0;i<2;i++)setArm(i,-.65,i===0?-.04:.04,-.92);
      head.rotation.y=.16*wave;chest.rotation.y=.04*wave;
    }else if(action==='wrench'){
      setArm(0,-.95+.12*wave,-.09,-.88+.15*wave);
      setArm(1,-.74,.09,-.68);item.rotation.y=.35*wave;head.rotation.x=.20;
    }else if(action==='signal'){
      setArm(0,-.28,-1.0-.45*wave,-.16);
      setArm(1,-.28,1.0+.45*wave,-.16);
    }
  };
}
