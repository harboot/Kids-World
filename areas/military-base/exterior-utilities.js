// Building-local decoration: no new walkable surfaces, physics bodies or
// animation. All geometry is batched through the existing scenery kit.
// The rear facades are used to avoid the doors and mission paths.
const sites=[
  ['Central Headquarters',20,19,6.8],
  ['Field Hospital',14,10.2,3.24],
  ['Barracks 01',10.8,14,2.885],
  ['Barracks 02',10.45,15,2.885],
  ['Equipment Stores',12.4,7.3,4.48],
  ['Helicopter Hangar',22.8,8,3.67],
  ['Supply Depot',17,13,4.48],
  ['Motor Pool Garage',34,14.7,5.58],
  ['Air Traffic Control',4.15,3.95,7.1],
  ['Robot Maintenance Station',14.6,11.2,4.48],
  ['Generator building',7.6,7.6,3.335],
  ['North Post CCTV room',4.6,4.0,2.785],
  ['Radar Control Station',5.65,4.73,2.78],
  ['West security booth',2.45,2.72,2.80],
  ['East security booth',2.45,2.72,2.80],
  ['West Post booth',2.45,2.72,2.80],
  ['East Post booth',2.45,2.72,2.80],
  ['West lookout',5.6,6,6.66],
  ['Northwest lookout',5.6,6,6.66],
  ['Northeast lookout',5.6,6,6.66],
  ['South lookout',5.6,6,6.66],
];
export function buildExteriorUtilities(kit){
  const {scene,group,box,part,beam}=kit;
  const metal=0x859a94,pipe=0x637e7e,dark=0x41595d,cable=0x3b5053,trim=0x9daea2;
  for(const [name,w,d,eave] of sites){
    const root=scene.getObjectByName(name);
    if(!root)continue;
    const g=group('Exterior utility details',0,0,0,0,root);
    const rear=-d/2-.13;
    const small=w<5;
    // Raised edges and recessed dark center create a recognizable gutter.
    box(g,metal,0,eave-.13,rear,w+.16,.12,.24);
    box(g,dark,0,eave-.055,rear,w+.10,.025,.13);
    for(const z of [-.107,.107])box(g,trim,0,eave-.035,rear+z,w+.16,.10,.032);
    for(const side of [-1,1]){
      const x=side*(w/2-.24),z=rear-.06;
      const r=small?.055:.085;
      beam(g,pipe,[x,eave-.12,z],[x,eave-.42,z-.14],r*2,r*2,'drum');
      beam(g,pipe,[x,eave-.42,z-.14],[x,.29,z-.14],r*2,r*2,'drum');
      beam(g,pipe,[x,.29,z-.14],[x,.16,z-.34],r*2,r*2,'drum');
      for(let y=.6;y<eave-.6;y+=1.25){
        part(g,'drum',trim,x,y,z-.14,r*1.20,.075,r*1.20);
        box(g,metal,x,y,z+.015,r*2.8,.10,.11);
      }
    }
    // Surface-mounted electrical conduits and junction boxes remain
    // close to the side wall, above the walkway and clear of openings.
    const side=w/2+.105, run=Math.min(d/2-.32,2.8), y=Math.min(eave-.65,2.15);
    const zz=-d/2+.34;
    for(let i=0;i<(small?1:2);i++){
      const yy=y-i*.18;
      beam(g,i?metal:cable,[side,yy,zz],[side,yy,zz+run],.075,.075,'drum');
      beam(g,i?metal:cable,[side,yy,zz+run],[side,.75+i*.15,zz+run],.075,.075,'drum');
      for(let z=zz+.4;z<zz+run;z+=.85)box(g,trim,side,yy,z,.13,.14,.075);
    }
    box(g,dark,side,.70,zz+run,.16,.42,.36);
    box(g,metal,side+.10,.70,zz+run,.055,.35,.29);
    box(g,0xc6a658,side+.135,.74,zz+run,.023,.09,.10);
    // Vent panel on the other side, with individually recessed louvers.
    const vent=group('Exterior ventilation grille',-w/2-.075,Math.min(eave-.62,2.04),-d/2+.60,-Math.PI/2,g);
    box(vent,dark,0,0,0,small?.38:.64,small?.30:.48,.12);
    for(let i=0;i<4;i++)box(vent,metal,0,(i-1.5)*(small?.06:.095),.072,small?.30:.54,.035,.045);
  }
  // The open Titan gantry has no roof to drain: route power conduits along
  // the rear uprights instead, never through the catwalk or lift.
  const gantry=scene.getObjectByName('Robot Hangar');
  if(gantry){
    const g=group('Exterior utility details',0,0,0,0,gantry);
    for(const side of [-1,1]){
      const x=side*11.05,z=-6.36;
      beam(g,cable,[x,.6,z],[x,27.5,z],.14,.14,'drum');
      beam(g,pipe,[x+.24,.6,z],[x+.24,27.5,z],.095,.095,'drum');
      for(let y=2;y<27;y+=2.5)box(g,metal,x+.10,y,z,.44,.14,.16);
      box(g,dark,x,1.55,z-.12,.52,.82,.28);
      box(g,trim,x,1.55,z-.29,.43,.70,.055);
    }
    beam(g,cable,[-11.05,27.5,-6.36],[11.05,27.5,-6.36],.14,.14,'drum');
  }
}
