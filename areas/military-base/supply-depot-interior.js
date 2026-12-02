// Walkable supply warehouse. All furnishings remain outside the central
// loading lane and are included in the existing static instance batches.
export function buildSupplyDepotInterior(kit,hall){
  const {group,box,part,beam,solid}=kit;
  const root=group('Supply Depot garage interior',0,.475,0,0,hall);
  const dark=0x33464b,steel=0x788b89,wood=0xb28a59,olive=0x708472,
    sand=0xc6b28b,yellow=0xe0b659,white=0xe6ebdc;
  function crate(parent,x,y,z,w,h,d,tint){
    box(parent,tint,x,y+h/2,z,w,h,d);
    for(const s of [-1,1]){
      box(parent,dark,x+s*(w/2-.045),y+h/2,z+d/2+.015,.075,h-.05,.035);
      box(parent,wood,x+s*(w/2-.045),y+h+.018,z,.075,.036,d);
    }
    box(parent,white,x,y+h*.66,z+d/2+.037,w*.29,h*.23,.012);
  }
  function pallet(parent,x,z,w,d){
    for(const dx of [-w*.36,0,w*.36])box(parent,wood,x+dx,.055,z,.11,.11,d);
    for(const dz of [-d*.37,0,d*.37])box(parent,0xc49a65,x,.134,z+dz,w,.05,.18);
  }
  // Rear storage shelves; separate collision footprints, not a full room
  // blocker. A clear access aisle remains in front of every shelf.
  for(const [i,x] of [-5.7,-1.9,1.9,5.7].entries()){
    const rack=group('Supply Depot storage rack '+(i+1),x,0,-5.0,0,root);
    const w=3.2,d=1.20;
    for(const sx of [-1,1])for(const sz of [-1,1])
      box(rack,steel,sx*(w/2-.075),1.50,sz*(d/2-.055),.13,3,.12);
    for(const y of [.18,1.10,2.04]){
      box(rack,steel,0,y,0,w,.11,d);
      box(rack,yellow,0,y+.045,d/2+.01,w,.045,.04);
      for(let k=0;k<3;k++){
        const h=.40+.07*((i+k+Math.round(y))%3);
        crate(rack,(k-1)*.98,y+.065,0,.81,h,.83,(i+k)%2?olive:sand);
      }
    }
    beam(rack,dark,[-1.48,.22,-.55],[1.48,2.94,-.55],.08);
    solid(rack,0,0,w,d,3.0);
  }
  // Palletized freight and steel drums on one side of the bay.
  for(const [i,z] of [-2.65,-.45,1.80].entries()){
    const stack=group('Supply Depot freight pallet '+(i+1),-6.18,0,z,0,root);
    pallet(stack,0,0,1.83,1.52);
    for(const x of [-.43,.43])crate(stack,x,.16,0,.79,.62,1.28,i%2?olive:sand);
    if(i!==1)crate(stack,0,.80,0,1.42,.49,1.14,wood);
    solid(stack,0,0,1.88,1.58,i===1?.80:1.31);
  }
  const drums=group('Supply Depot storage drums',6.45,0,-2.55,0,root);
  for(const x of [-.43,.43])for(const z of [-.43,.43]){
    part(drums,'drum',olive,x,.44,z,.35,.88,.35);
    for(const y of [.13,.68,.88])part(drums,'drum',steel,x,y,z,.365,.055,.365);
    part(drums,'drum',dark,x+.08,.915,z,.07,.025,.07);
  }
  solid(drums,0,0,1.62,1.62,.94);
  const bench=group('Supply Depot packing workbench',6.22,0,.0,0,root);
  for(const x of [-.92,.92])for(const z of [-.38,.38])box(bench,steel,x,.45,z,.12,.90,.12);
  box(bench,dark,0,.92,0,2.0,.14,1.0);
  box(bench,steel,0,.26,0,1.9,.09,.9);
  crate(bench,-.48,1.0,0,.63,.39,.62,sand);
  box(bench,wood,.42,1.014,0,.72,.028,.51);
  for(const k of [-1,0,1])box(bench,steel,.42+k*.12,1.065,-.06,.06,.045,.35);
  box(bench,dark,0,1.58,-.42,1.92,.95,.10);
  for(let i=0;i<5;i++){
    const x=-.72+i*.36;
    box(bench,steel,x,1.59,-.35,.07,.44,.038);
    box(bench,yellow,x,1.44,-.31,.10,.14,.08);
  }
  solid(bench,0,0,2.02,1.0,2.1);
  const cart=group('Supply Depot hand trolley',6.28,0,2.6,-.2,root);
  box(cart,steel,0,.20,0,.80,.10,1.04);
  for(const s of [-1,1]){
    part(cart,'drum',dark,s*.39,.16,-.38,.16,.09,.16,[0,0,Math.PI/2]);
    part(cart,'drum',dark,s*.39,.12,.39,.12,.08,.12,[0,0,Math.PI/2]);
    beam(cart,steel,[s*.32,.23,-.43],[s*.32,1.04,-.53],.055);
  }
  box(cart,steel,0,1.04,-.53,.72,.07,.07);
  crate(cart,0,.26,.04,.65,.45,.73,olive);
  solid(cart,0,0,.93,1.20,1.1);
  // Paint pedestrian/stock boundaries outside the clear 9.2-wide entrance.
  for(const side of [-1,1]){
    box(root,yellow,side*4.74,.012,-.3,.085,.009,9.35);
    for(let k=0;k<7;k++)box(root,white,side*5.0,.016,-3.6+k*1.12,.16,.009,.37);
  }
  for(const x of [-3.8,3.8])for(const z of [-2.65,2.45]){
    const lamp=group('Supply Depot ceiling fixture',x,3.75,z,0,root);
    box(lamp,dark,0,0,0,2.18,.14,.35);
    box(lamp,0xffecd2,0,-.086,0,2.02,.04,.26,[],true);
  }
  for(const x of [-7.7,7.7]){
    box(root,dark,x,3.45,0,.15,.18,10.6);
    for(const z of [-4,-1,2,5])box(root,steel,x,3.45,z,.23,.26,.10);
  }
}
