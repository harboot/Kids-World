// Thick opaque, motor-driven security leaves require generator power.
export function buildHeadquartersDoor(kit,moving,{reducedMotion=()=>false,hasPower=()=>false,notify=()=>{}}={}){
  const {THREE,group,box}=kit,{add}=moving;
  const root=kit.scene.getObjectByName('Central Headquarters');
  const entrance=group('HQ armored automatic entrance',0,.68,9.02,0,root);
  const steel=0x60736f,dark=0x293e45,trim=0x8b9d91,amber=0xe7b94e;
  const leaves=[];
  for(const side of [-1,1]){
    const leaf=group(side<0?'HQ steel door left':'HQ steel door right',side*1.28,0,0,0,entrance);
    add(leaf,'box',steel,0,1.65,0,2.56,3.30,.20);
    add(leaf,'box',dark,0,1.65,0,2.42,3.15,.23);
    for(const face of [-1,1]){
      add(leaf,'box',steel,0,1.65,face*.135,2.32,3.02,.075);
      for(const y of [.52,1.65,2.77])add(leaf,'box',trim,0,y,face*.184,2.30,.14,.07);
      for(const x of [-1.03,1.03]){
        add(leaf,'box',trim,x,1.65,face*.185,.12,2.92,.07);
        for(const y of [.30,1.03,2.30,3.0])add(leaf,'drum',dark,x,y,face*.23,.038,.025,.038,[Math.PI/2,0,0]);
      }
      add(leaf,'box',amber,-side*1.12,1.42,face*.237,.10,.44,.028);
    }
    leaves.push({side,leaf,sync:kit.movingSolid(leaf,0,0,2.56,.29,3.3)});
  }
  box(entrance,dark,0,3.38,0,5.46,.18,.42);
  for(const side of [-1,1]){
    box(entrance,trim,side*2.61,1.65,0,.16,3.3,.36);
    kit.solid(entrance,side*2.61,0,.16,.36,3.3);
  }
  const red=group('HQ door closed indicator',0,3.47,.25,0,entrance);
  const green=group('HQ door open indicator',0,3.47,.25,0,entrance);
  add(red,'box',0xd57e54,0,0,0,.26,.07,.05,[],true);
  add(green,'box',0x83dfa7,0,0,0,.26,.07,.05,[],true);
  let open=0,hold=0,warned=false;
  const local=new THREE.Vector3();
  function pose(){
    for(const {side,leaf,sync} of leaves){leaf.position.x=side*(1.28+2.60*open);sync();}
    red.scale.setScalar(open<.95?1:0);green.scale.setScalar(open>=.95?1:0);
  }
  function update(dt,player){
    if(!player)return;
    local.set(player.x,player.y??2.36,player.z);entrance.worldToLocal(local);
    const near=Math.abs(local.x)<3.0&&Math.abs(local.z)<3.7&&local.y<3.5;
    const threshold=Math.abs(local.x)<5.2&&Math.abs(local.z)<.85&&local.y<3.5;
    const powered=hasPower();
    if(!powered&&near&&!warned){notify('Headquarters door locked. Start the generator first.');warned=true;}
    if(!near||powered)warned=false;
    if(!powered){hold=0;if(open===0||!threshold){open=0;pose();}return;}
    if(near||threshold)hold=.65;
    else hold=Math.max(0,hold-dt);
    const goal=hold>0?1:0;
    const step=reducedMotion()?1:Math.max(0,dt)*1.45;
    open+=Math.sign(goal-open)*Math.min(Math.abs(goal-open),step);pose();
  }
  function reset(){open=0;hold=0;warned=false;pose();}
  reset();return {update,reset};
}
