import { addGroup } from '../geometry.js';

// Procedural animal models for water playsets. The caller owns geometry,
// materials, animation and placement. +Z is forward; roots are surface anchors.
export function createPondAnimalGeometries(THREE){
  return {
    rounded:new THREE.IcosahedronGeometry(1,2),
    facet:new THREE.IcosahedronGeometry(1,0),
    bill:new THREE.SphereGeometry(1,12,6),
  };
}

export function createDuckModel(THREE,{parent,mesh,matte,rounded,facet,bill,batchParts=()=>{},
  name='Duck',duckling=false,scale=1,x=0,y=0,z=0}){
  const root=addGroup(THREE,parent,name,x,y,z);root.scale.setScalar(scale);
  const body=addGroup(THREE,root,'Duck body');
  const feather=matte(duckling?0xffdb55:0xfff4dd),light=matte(duckling?0xffed88:0xfff9ec);
  const shade=matte(duckling?0xeeb73a:0xe6d8c1),orange=matte(duckling?0xf49a33:0xed852c);
  const lower=matte(0xd97727),eye=matte(0x302a26),glint=matte(0xfffbf1);
  const part=(g,geo,mat,x,y,z,sx,sy,sz)=>mesh(geo,mat,x,y,z,sx,sy,sz,g);
  // Low buoyant body with rounded breast and a small upturned feather tail.
  part(body,rounded,feather,0,.24,-.065,.355,.30,.50);
  part(body,rounded,light,0,.27,.19,.30,.28,.27);
  const tail=part(body,facet,shade,0,.37,-.47,.23,.17,.24);tail.rotation.x=-.3;
  for(const side of [-1,1]){
    const tip=part(body,rounded,light,side*.11,.39,-.48,.12,.11,.21);
    tip.rotation.x=.28;tip.rotation.y=side*.17;
  }

  // A shorter, fuller neck and larger round head distinguish the duckling.
  part(body,rounded,feather,0,duckling?.43:.48,.23,duckling?.22:.17,duckling?.25:.34,.21);
  const head=addGroup(THREE,body,'Duck head',0,duckling?.62:.76,.29);
  const h=duckling?1.12:1;
  part(head,rounded,feather,0,.045,0,.245*h,.245*h,.23*h);
  part(head,rounded,light,0,-.065,.105,.205*h,.155*h,.15*h);
  // Broad two-part bill with a darker lower mandible and tiny nostrils.
  part(head,bill,orange,0,-.035,.247*h,.155*h,.057,.175*h);
  part(head,bill,lower,0,-.081,.249*h,.147*h,.035,.16*h);
  for(const side of [-1,1]){
    const x=side*.183*h;
    part(head,rounded,eye,x,.087*h,.143*h,.054*h,.062*h,.046*h);
    part(head,rounded,glint,x+side*.012,.105*h,.18*h,.017,.018,.012);
    part(head,facet,lower,side*.066,-.002,.31*h,.019,.009,.025);
  }
  if(duckling){
    const tuft=part(head,facet,light,-.015,.275,-.055,.075,.105,.10);tuft.rotation.z=.25;
  }
  batchParts(head);

  // Hinged wing roots are independently rotatable for flapping.
  const wings=[],feet=[];
  for(const side of [-1,1]){
    const wing=addGroup(THREE,body,'Duck wing',side*.26,.31,.09);
    const w=part(wing,rounded,shade,side*.063,-.048,-.13,.126,.151,.322);w.rotation.x=-.18;
    part(wing,rounded,light,side*.125,-.008,-.13,.083,.108,.25);
    for(let j=0;j<2;j++){
      const featherTip=part(wing,facet,feather,side*.092,-.04-j*.055,-.33+j*.075,.065,.06,.14);
      featherTip.rotation.x=.25;
    }
    batchParts(wing);wings.push(wing);
    // Paddle feet are just below the floating waterline, visible in the model preview.
    const foot=addGroup(THREE,body,'Duck paddle foot',side*.16,.015,-.15);
    part(foot,rounded,orange,0,-.045,0,.055,.075,.058);
    part(foot,facet,orange,0,-.09,.074,.12,.028,.14);
    batchParts(foot);feet.push(foot);
  }
  batchParts(body);
  return {root,body,head,wings,feet};
}

export function createFrogModel(THREE,{parent,mesh,matte,rounded,facet,batchParts=()=>{},
  name='Frog',scale=1,x=0,y=0,z=0}){
  const root=addGroup(THREE,parent,name,x,y,z);root.scale.setScalar(scale);
  const body=addGroup(THREE,root,'Frog body');
  const green=matte(0x67b64b),highlight=matte(0x93cf56),dark=matte(0x438e40),belly=matte(0xe3eeb1);
  const eye=matte(0x354435),white=matte(0xf9f5d9),pupil=matte(0x212c23);
  const part=(g,geo,mat,x,y,z,sx,sy,sz)=>mesh(geo,mat,x,y,z,sx,sy,sz,g);
  part(body,rounded,green,0,.27,-.075,.27,.23,.33);
  part(body,rounded,belly,0,.18,.10,.205,.148,.205);
  const head=addGroup(THREE,body,'Frog head',0,.35,.13);
  part(head,rounded,green,0,.045,.055,.295,.185,.22);
  part(head,rounded,highlight,0,-.026,.139,.248,.115,.145);
  for(const side of [-1,1]){
    part(head,rounded,green,side*.185,.177,.077,.132,.14,.132);
    part(head,rounded,white,side*.193,.198,.143,.097,.103,.081);
    part(head,rounded,pupil,side*.193,.203,.208,.049,.062,.032);
    part(head,facet,white,side*.180,.230,.233,.019,.021,.015);
    part(head,facet,eye,side*.07,.047,.257,.022,.014,.019);
    const mouth=part(head,rounded,dark,side*.078,-.039,.270,.085,.010,.015);
    mouth.rotation.z=side*.10;
  }
  batchParts(head);
  const hindLegs=[],frontLegs=[];
  for(const side of [-1,1]){
    const hind=addGroup(THREE,body,'Frog hind leg',side*.195,.165,-.17);
    const thigh=part(hind,rounded,dark,side*.08,0,-.018,.165,.15,.215);
    thigh.rotation.y=side*.24;
    const shin=part(hind,rounded,green,side*.115,-.091,.115,.115,.075,.187);
    shin.rotation.y=-side*.2;
    for(let i=0;i<3;i++){
      const toe=part(hind,rounded,highlight,side*(.065+i*.055),-.133,.26-i*.014,.035,.031,.10);
      toe.rotation.y=side*(i-1)*.19;
    }
    batchParts(hind);hindLegs.push(hind);
    const front=addGroup(THREE,body,'Frog front leg',side*.18,.22,.13);
    const arm=part(front,rounded,green,side*.045,-.078,.065,.068,.13,.075);arm.rotation.x=-.38;
    for(let i=0;i<3;i++)
      part(front,rounded,highlight,side*(.02+i*.047),-.181,.152-i*.013,.029,.024,.069);
    batchParts(front);frontLegs.push(front);
  }
  batchParts(body);
  return {root,body,head,hindLegs,frontLegs};
}
