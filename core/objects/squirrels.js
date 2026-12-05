import { addGroup } from '../geometry.js';

// Articulated squirrel with independent body, head, paws and tail.
export function createSquirrelModel(THREE,{parent,mesh,round,facet,matte,batchParts=()=>{},name='Squirrel',scale=1}){
  // A small red squirrel with articulated paws and a bushy tail.
  const squirrel=addGroup(THREE,parent,name);
  squirrel.scale.setScalar(scale);
  const body=addGroup(THREE,squirrel,'Squirrel body');
  const coat=matte(0xb76f39),cream=matte(0xe6b67f),dark=matte(0x302924);
  mesh(round,coat,0,.23,-.04,.16,.20,.28,body);
  mesh(round,cream,0,.21,.13,.12,.15,.15,body);
  const head=addGroup(THREE,body,'Squirrel head',0,.37,.15);
  mesh(round,coat,0,0,0,.15,.16,.145,head);
  mesh(round,cream,0,-.045,.13,.09,.07,.09,head);
  mesh(facet,dark,0,-.02,.205,.035,.027,.025,head);
  const paws=[];
  for(const side of [-1,1]){
    mesh(facet,coat,side*.09,.15,-.025,.05,.10,.05,head);
    mesh(round,dark,side*.115,.035,.09,.025,.032,.024,head);
    for(const front of [true,false]){
      const paw=addGroup(THREE,body,'Squirrel paw',side*.11,.15,front?.14:-.19);
      mesh(round,coat,0,-.07,.025,.065,.10,.11,paw);
      batchParts(paw);paws.push({paw,side,front});
    }
  }
  const tail=addGroup(THREE,body,'Bushy tail',0,.20,-.27);
  mesh(round,coat,0,.17,-.13,.18,.30,.18,tail).rotation.x=-.35;
  mesh(round,matte(0xc98243),0,.42,-.12,.16,.23,.15,tail).rotation.x=.30;
  batchParts(head);batchParts(body);batchParts(tail);
  return {root:squirrel,body,head,paws,tail};
}

// Compact vertex-color variant used by legacy garden wildlife. The caller owns
// its shared segment cache and resources; the rig remains independently animated.
export function createCompactSquirrelModel({parent,group,model,name='Squirrel'}){
  const squirrel=group(name,parent);
  const squirrelBody=group('Squirrel animated body',squirrel);
  model(squirrelBody,'squirrel-body',[
    [0xb76f39,0,.16,0,.13,.15,.24],[0xe6b67f,0,.14,.14,.105,.11,.15],[0xb76f39,0,.26,.19,.12,.13,.11],[0xe6b67f,0,.22,.27,.08,.06,.065],
    ...[-1,1].flatMap(s=>[[0x96562d,s*.075,.39,.17,.038,.075,.038,'facet'],[0x302924,s*.09,.29,.25,.023,.025,.021]])
  ]);
  const squirrelLegs=[];
  for(const side of [-1,1])for(const front of [true,false]){
    const leg=group(front?'Squirrel foreleg':'Squirrel hindleg',squirrelBody);
    leg.position.set(side*.095,front?.14:.13,front?.14:-.13);
    model(leg,front?'squirrel-foreleg':'squirrel-hindleg',[
      [0xb76f39,0,-.054,0,front?.042:.063,.069,.049],
      [0x96562d,0,-.103,.031,.049,.031,.071]
    ]);
    squirrelLegs.push({leg,side,front});
  }
  const tail=group('Bushy squirrel tail',squirrelBody);tail.position.set(0,.17,-.19);
  model(tail,'squirrel-tail',[[0xa96232,0,.17,-.10,.14,.25,.14,'round',-.35],[0xc37e40,0,.35,-.08,.13,.20,.13,'round',.25]]);
  return {root:squirrel,body:squirrelBody,legs:squirrelLegs,tail};
}
