import { createHumanoidCharacter } from '../../core/humanoid/character-builder.js';

// Kristoff uses the shared body and facial geometry. His fitted winter
// tunic, fur, sash and mittens are Snow Basin-specific costume details.
export function buildKristoff(THREE, actor, material){
  const fur=material(0xb8a999),sash=material(0x64536d),buckle=material(0xc1a27b);
  const mitten=material(0x4b3c37);
  const rig=createHumanoidCharacter({
    id:'snow-kristoff',
    body:{preset:'muscular',height:1.94,shoulderWidth:.52,hipWidth:.255,
      headSize:1.43,handSize:1.06,armThickness:1.13,legThickness:1.13,
      chestScale:1.16,chestDepth:1.12,waistWidth:1.08},
    skin:{color:'#e0a77b'},
    face:{preset:'square',expression:'smile',eyeColor:'#654b36',
      noseShape:'straight',noseSize:1.15,eyeSize:1.05},
    hair:{style:'side_parted',color:'#e4b750'},
    clothing:{top:{style:'long_sleeve_shirt',color:'#38424d',trimColor:'#4e5964'},
      bottom:{style:'trousers',color:'#555d67'},footwear:{style:'boots',color:'#4b3c37',trimColor:'#403431'}}
  },{hooks:{parts:{
    torso(ctx,base){
      base();
      // Shallow fitted bands share the same scale factors as the torso;
      // no legacy absolute-height collar or detached body overlays.
      ctx.shaped('chest','Kristoff fur collar',[[.195,.105,.087],[.211,.10,.084],[.237,.079,.074]],fur,undefined,10);
      ctx.shaped('hips','Kristoff fur hem',[[.043,.172,.115],[.075,.177,.117],[.103,.173,.115]],fur,undefined,10);
      ctx.shaped('spine','Kristoff purple sash',[[.005,.166,.116],[.023,.169,.119],[.062,.169,.119],[.077,.166,.116]],sash,undefined,10);
      // Fitted to the same local cross-section as the sash.
      const scale=1.94/1.82;
      ctx.mesh('spine',new THREE.BoxGeometry(.057,.038,.016),buckle,{
        name:'Kristoff sash buckle',position:[.035*scale,.042*scale,.126*1.12*scale]});
    },
    arm(ctx,base,side){
      base();
      ctx.shaped(side+'Elbow','Kristoff fur cuff',[[ -.218,.052,.052],[-.207,.059,.059],[-.177,.061,.061],[-.163,.058,.058]],fur,undefined,10);
      // Cover the small exposed forearm below the cuff with a mitten sleeve.
      ctx.shaped(side+'Elbow','Kristoff mitten sleeve',[[-.27,.040,.039],[-.23,.044,.042],[-.207,.046,.046]],mitten);
    },
    hand(ctx,base,side){
      const sign=side==='left'?1:-1;
      ctx.shaped(side+'Wrist','Kristoff mitten',[[ -.111,.028,.033],[-.090,.047,.038],[-.040,.049,.039],[-.012,.043,.033],[.009,.034,.031]],mitten);
      ctx.rounded(side+'Wrist',mitten,[-sign*.038,-.046,.017],[.024,.039,.025],[0,0,-sign*.34],'Kristoff mitten thumb');
    },
    foot(ctx,base,side){
      base();
      ctx.shaped(side+'Ankle','Kristoff boot fur',[[.019,.054,.064,.005],[.035,.059,.064,.005],[.054,.054,.059,.002]],fur,undefined,10);
    }
  }}});
  actor.add(rig.root);
  actor.userData.humanoidRigVersion=rig.spec.version;
  for(const [id,joint] of rig.joints)joint.userData.humanoidJointId=id;
  rig.joints.get('head').name='Kristoff head';
  for(const side of ['right','left'])rig.joints.get(side+'Shoulder').name='Kristoff arm';
  return rig;
}
