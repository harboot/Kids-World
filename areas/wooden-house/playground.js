export function buildPlayground({group,part,solid},yard){
  const root=group('Front left playground',-9.0,0,10.25,yard);
  // Equipment is decorative: keep the surrounding play space walkable.
  part(root,0xcbb78d,0,.010,0,7.40,.036,6.25);
  part(root,0xe1cc9e,0,.033,0,7.04,.014,5.90);
  const red=0xd97160,blue=0x638fbb,yellow=0xe8b952,green=0x739e77;
  const slide=group('Playground slide',-1.8,0,-1.0,root);
  for(const side of [-1,1]){
    part(slide,blue,side*.43,.87,-.55,.11,1.74,.12);
    part(slide,blue,side*.43,.87,.13,.11,1.74,.12);
    part(slide,yellow,side*.43,1.97,-.19,.075,.47,.83);
    part(slide,blue,side*.43,.87,-1.10,.085,2.17,.10).rotation.x=-.55;
  }
  part(slide,yellow,0,1.70,-.20,.92,.13,.86);
  for(let i=0;i<6;i++)part(slide,red,0,.25+i*.25,-1.65+i*.15,.78,.085,.24);
  const slope=Math.atan2(1.49,2.35);
  part(slide,red,0,.91,1.42,.83,.11,Math.hypot(1.49,2.35)).rotation.x=slope;
  for(const side of [-1,1])part(slide,yellow,side*.43,.99,1.42,.095,.21,Math.hypot(1.49,2.35)).rotation.x=slope;
  part(slide,red,0,.135,2.74,.87,.10,.49);
  solid(-10.8,9.25,1.0,1.6,1.85);
  solid(-10.8,10.67,1.0,2.65,1.65);

  const swings=group('Playground swings',1.6,0,-1.48,root);
  for(const side of [-1,1]){
    for(const end of [-1,1]){
      const leg=part(swings,green,side*1.29,1.10,end*.62,.13,2.49,.13);
      leg.rotation.x=-end*.50;
    }
    part(swings,blue,side*1.29,2.22,0,.18,.19,.19,'ball');
  }
  part(swings,blue,0,2.25,0,2.86,.16,.16);
  for(const x of [-.65,.65]){
    for(const side of [-1,1])part(swings,0x827d72,x+side*.23,1.46,0,.028,1.43,.028,'round');
    part(swings,red,x,.73,0,.59,.10,.34);
  }
  solid(-7.4,8.77,2.85,1.40,2.38);

  const seesaw=group('Playground seesaw',1.3,0,1.85,root);
  part(seesaw,blue,0,.30,0,.48,.60,.52,'taper');
  const beam=group('Seesaw beam',0,.66,0,seesaw);
  beam.rotation.z=.115;
  part(beam,yellow,0,0,0,2.56,.13,.22);
  for(const side of [-1,1]){
    part(beam,red,side*1.06,.09,0,.49,.12,.44);
    part(beam,green,side*.72,.23,0,.075,.43,.075,'round');
    part(beam,green,side*.72,.44,0,.10,.07,.41);
  }
  solid(-7.7,12.10,2.72,.65,1.18);
}

