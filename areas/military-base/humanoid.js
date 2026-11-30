import { createHumanoidCharacter } from '../../core/humanoid/character-builder.js';

export const hex=color=>'#'+color.toString(16).padStart(6,'0');

export function createMilitaryHuman(kit, moving, npc, config, profile) {
  const rig=createHumanoidCharacter(config,{profile});
  npc.add(rig.root);
  rig.root.userData.militaryHumanoid=true;
  for(const [id,joint] of rig.joints)joint.userData.humanoidJointId=id;
  rig.root.userData.humanoidRigVersion=rig.spec.version;
  // Preserve the area's existing animated instancing. When supplied a
  // lightweight test kit without batching, leave the original meshes.
  if(moving.addHumanoid)moving.addHumanoid(rig);
  return rig;
}

// A low-poly helmet shell follows the crown, not the neck socket. The
// brim is shallow and overlaps short hair; eyes remain uncovered.
export function mountHelmet(kit,moving,head,tint,variant='guard',scale=1) {
  const helmet=kit.group('Military helmet',0,0,0,0,head);
  const {add}=moving;
  const s=scale;
  add(helmet,'dome',tint,0,.175*s,-.004*s,.146*s,.103*s,.132*s);
  add(helmet,'box',tint,0,.181*s,.092*s,.248*s,.022*s,.122*s);
  if(variant==='crew')add(helmet,'box',0xb58a44,0,.194*s,.146*s,.11*s,.022*s,.017*s);
  if(variant==='medic'){
    add(helmet,'box',0xe8dfc8,0,.215*s,.119*s,.074*s,.052*s,.016*s);
    add(helmet,'box',0xbc5448,0,.215*s,.129*s,.015*s,.041*s,.008*s);
    add(helmet,'box',0xbc5448,0,.215*s,.129*s,.045*s,.015*s,.008*s);
  }
  return helmet;
}
