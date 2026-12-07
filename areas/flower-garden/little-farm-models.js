import {addGroup} from '../../core/geometry.js';

// Scene-local models. +Z is forward; separate limbs/head leave room for Phase 4B poses.
export function createFarmModels(THREE,{mesh,matte,round,batchParts}){
  const box=new THREE.BoxGeometry(1,1,1), sphere=round;
  const cylinder=new THREE.CylinderGeometry(.5,.5,1,8);
  const cone=new THREE.ConeGeometry(.5,1,8);
  const egg=new THREE.SphereGeometry(1,12,8);
  const part=(g,geo,c,x,y,z,w,h,d)=>mesh(geo,matte(c),x,y,z,w,h,d,g);
  const b=(g,c,x,y,z,w,h,d)=>part(g,box,c,x,y,z,w,h,d);
  const r=(g,c,x,y,z,w,h,d)=>part(g,sphere,c,x,y,z,w,h,d);
  const wood=0xa66e42,trim=0xe8c392,roof=0xb64e3c;
  function shelter(g){
    b(g,0xd8b58b,0,.09,0,4.5,.18,2.8);
    for(const x of [-2.04,2.04])for(const z of [-1.2,1.2])b(g,wood,x,1.24,z,.19,2.48,.19);
    for(let i=0;i<8;i++)b(g,i%2?0xc89868:0xd0a577,-1.96+i*.56,1.25,-1.24,.54,2.24,.12);
    for(const side of [-1,1]){
      for(let i=0;i<4;i++)b(g,trim,side*2.04,.38+i*.31,0,.15,.17,2.46);
      const slab=b(g,roof,side*1.12,2.77,0,2.53,.15,3.13);slab.rotation.z=-side*.45;
      for(let i=0;i<6;i++)b(g,0xd08153,side*1.12,2.87,-1.39+i*.55,2.5,.045,.045).rotation.z=-side*.45;
    }
    b(g,0x824633,0,3.29,0,.17,.16,3.2);
    b(g,wood,0,.25,1.40,3.5,.38,.55);
    b(g,trim,0,.47,1.65,3.5,.16,.10);
    batchParts(g);
  }
  function coop(g){
    const cream=0xe8c89a;
    b(g,wood,0,.38,0,2.7,.18,1.75);
    for(const x of [-1.13,1.13])for(const z of [-.68,.68])b(g,wood,x,.21,z,.15,.42,.15);
    b(g,cream,0,1.22,-.77,2.7,1.68,.12);
    for(const x of [-1.29,1.29])b(g,cream,x,1.22,0,.12,1.68,1.65);
    b(g,cream,0,2.02,0,2.7,.14,1.68);
    for(const side of [-1,1])b(g,roof,side*.73,2.33,0,1.65,.14,2.03).rotation.z=-side*.42;
    b(g,0x824633,0,2.67,0,.13,.13,2.05);
    const nests=addGroup(THREE,g,'Egg nesting rack',0,.52,.46);
    b(nests,wood,0,0,0,2.55,.13,.82);
    for(let i=0;i<4;i++)b(nests,trim,-1.26+i*.84,.34,0,.09,.68,.82);
    b(nests,trim,0,.08,.43,2.55,.16,.09);
    for(let i=0;i<3;i++){
      const x=-.84+i*.84;
      b(nests,0xd8b25b,x,.10,0,.69,.09,.67);
      for(let j=0;j<5;j++)b(nests,0xe8ca76,x-.26+j*.12,.155,.03,.045,.025,.56).rotation.y=(j-2)*.12;
      const eggs=addGroup(THREE,nests,'Nest '+(i+1),x,.25,0);
      for(let j=0;j<1;j++){
        const e=part(eggs,egg,j?0xf2d1a1:0xfff5df,0,.22,.05,.34,.48,.34);e.rotation.z=.28-j*.5;e.name='Egg '+(i+1)+'-'+(j+1);
      }
    }
    const ramp=b(g,wood,0,.24,1.26,.65,.09,.98);ramp.rotation.x=.38;
    for(let i=0;i<4;i++)b(g,trim,0,.12+i*.08,1.65-i*.21,.62,.06,.06);
    batchParts(g);batchParts(nests);
  }
  function cow(g,{brown=false,calf=false}={}){
    const hide=brown?0xb77c48:0xf5eee1,patch=brown?0x754b30:0x353637;
    r(g,hide,0,1.08,0,.65,.64,1.04);
    // Shallow irregular markings embedded in the body rather than coplanar decals.
    r(g,patch,-.49,1.16,-.24,.19,.35,.49);
    r(g,patch,.49,1.22,.23,.19,.37,.43);
    r(g,patch,.05,1.52,-.35,.40,.20,.47);
    r(g,hide,0,1.15,.60,.46,.55,.60);
    for(const x of [-.40,.40])for(const z of [-.64,.52]){
      const leg=addGroup(THREE,g,'Leg',x,.82,z);
      part(leg,cylinder,hide,0,-.36,0,.26,.73,.27);
      b(leg,patch,0,-.70,.035,.28,.22,.31);
    }
    const head=addGroup(THREE,g,'Head',0,1.49,.90);
    r(head,hide,0,.03,.13,.43,.46,.47);
    r(head,0xe7aaa9,0,-.20,.43,.40,.23,.27);
    for(const side of [-1,1]){
      r(head,patch,side*.15,-.20,.65,.052,.037,.025);
      r(head,0x30282a,side*.28,.11,.42,.065,.077,.055);
      r(head,0xffffff,side*.275,.135,.465,.019,.022,.014);
      r(head,hide,side*.48,.19,.03,.23,.115,.13).rotation.z=side*.28;
      r(head,0xd99392,side*.49,.19,.13,.13,.065,.043);
      const horn=part(head,cone,0xe2c59d,side*.25,.46,.03,.18,.30,.18);horn.rotation.z=-side*.28;
    }
    const tail=addGroup(THREE,g,'Tail',0,1.23,-.94);
    b(tail,hide,0,-.23,-.04,.075,.51,.075).rotation.x=.15;
    r(tail,patch,0,-.49,-.10,.105,.15,.09);
    if(!calf){
      const udder=addGroup(THREE,g,'Udder',0,.69,-.39);
      r(udder,0xe5a3a0,0,0,0,.28,.17,.32);
      for(const x of [-.12,.12])for(const z of [-.12,.12])part(udder,cylinder,0xd98b89,x,-.15,z,.073,.17,.073);
    }
    if(calf)g.scale.setScalar(.65);
    batchParts(g);batchParts(head);
  }
  function chicken(g,{color=0xc38446,rooster=false,chick=false}={}){
    const dark=chick?0xeabb48:rooster?0x365e54:0x986137;
    r(g,color,0,.45,0,.34,.33,.43);
    const head=addGroup(THREE,g,'Head',0,.68,.25);
    r(head,color,0,.12,.06,.23,.26,.24);
    const beak=part(head,cone,0xefad39,0,.08,.32,.18,.23,.18);beak.rotation.x=Math.PI/2;
    for(const side of [-1,1]){
      r(head,0x292528,side*.16,.18,.22,.04,.05,.038);
      const wing=addGroup(THREE,g,'Wing',side*.29,.46,0);
      r(wing,dark,0,0,0,.12,.23,.29).rotation.x=-.24;
      const leg=addGroup(THREE,g,'Leg',side*.13,.22,0);
      part(leg,cylinder,0xe5a33d,0,-.08,0,.065,.27,.065);
      for(let i=-1;i<=1;i++)b(leg,0xe5a33d,i*.045,-.20,.07,.035,.04,.17).rotation.y=i*.31;
    }
    if(!chick){
      for(let i=0;i<3;i++)r(head,0xc43e37,0,.36+i*.022,-.09+i*.09,.07,.10+(rooster?.05:0),.075);
      r(head,0xc43e37,0,-.10,.23,.09,.12,.08);
    }
    const tail=addGroup(THREE,g,'Tail',0,.54,-.32);
    for(let i=-1;i<=1;i++)r(tail,dark,i*.095,.13,-.12,.105,rooster?.43:.24,.13).rotation.x=-.55;
    if(chick)g.scale.setScalar(.52);
    if(rooster)g.scale.setScalar(1.18);
    batchParts(g);batchParts(head);
  }
  return {shelter,coop,cow,chicken};
}
