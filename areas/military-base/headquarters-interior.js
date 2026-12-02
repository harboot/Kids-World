// Walkable HQ geometry with named operator and briefing seat anchors.
export const headquartersFloor=.68;
const pale=0xc4d1c6, wall=0x8ea6a0, slate=0x344e5a, frame=0x59747b,
  deskTint=0x5e8a83, green=0x74d2a2, blue=0x78b9e1, amber=0xe8b866,
  screen=0x1d3949, white=0xe7e4cf;
export function buildHeadquartersInterior(kit,hq){
  const {group,box,part,solid,beam}=kit;
  const root=group('Headquarters command interior',0,headquartersFloor,0,0,hq);
  // Overhead surfaces and trim remain purely decorative; the structural
  // collision walls are built in buildings.js.
  box(root,0xb6c6bd,0,3.63,0,19.20,.12,18.45);
  for(const side of [-1,1]){
    box(root,wall,side*9.61,1.04,0,.045,2.08,18.0);
    box(root,slate,side*9.58,.14,0,.035,.28,18.0);
    box(root,frame,side*9.58,2.43,0,.04,.12,18.0);
  }
  box(root,wall,0,1.04,-9.27,19.20,2.08,.045);
  box(root,slate,0,.14,-9.24,19.20,.28,.045);
  for(const x of [-6.4,0,6.4])for(const z of [-6.5,-2,2.5,7]){
    const lamp=group('Headquarters ceiling fixture',x,3.48,z,0,root);
    box(lamp,slate,0,0,0,2.20,.12,.46);
    box(lamp,0xe1f3ec,0,-.075,0,2.02,.04,.33,[],'powered');
  }
  // Long clear central corridor and colored floor zones.
  for(const side of [-1,1]){
    box(root,0x8db2a7,side*1.55,.012,0,.055,.014,17.5);
    for(const z of [-7.45,-.55,4.45]){
      box(root,0x9aaea6,side*5.50,.013,z,7.20,.012,.05);
    }
  }
  const mat=group('Headquarters entrance runner',0,0,7.5,0,root);
  box(mat,0x537b7e,0,.016,0,3.02,.026,2.78);
  for(const side of [-1,1])box(mat,0x8fbaa9,side*1.38,.034,0,.055,.01,2.60);
  function block(name,x,z,w,d,h,tint,yaw=0){
    const n=group(name,x,0,z,yaw,root);
    box(n,tint,0,h/2,0,w,h,d);
    solid(n,0,0,w,d,h);
    return n;
  }
  function monitor(parent,name,x,y,z,w,h,tint,mode){
    const n=group(name,x,y,z,0,parent);
    box(n,slate,0,0,0,w,h,.13);
    box(n,screen,0,0,.076,w-.12,h-.12,.035,[],'powered');
    const ww=w-.24,hh=h-.24;
    if(mode==='radar'){
      for(const r of [.17,.29,.42])part(n,'rotorRing',tint,0,0,.10,hh*r,.023,hh*r,[Math.PI/2,0,0],'powered');
      box(n,tint,0,0,.115,ww*.86,.025,.016,[],'powered');
      box(n,tint,0,0,.115,.022,hh*.84,.016,[],'powered');
      for(const [a,b] of [[-.26,.18],[.16,-.22],[.31,.31]])box(n,amber,ww*a,hh*b,.12,.065,.065,.022,[],'powered');
    }else if(mode==='map'){
      for(let i=-2;i<=2;i++){
        box(n,0x416575,ww*i/5,0,.107,.018,hh*.85,.015,[],'powered');
        box(n,0x416575,0,hh*i/5,.108,ww*.9,.018,.015,[],'powered');
      }
      for(const [a,b,c,d] of [[-.34,.25,-.10,.05],[-.10,.05,.16,.26],[.16,.26,.34,-.20],[-.28,-.25,.12,-.12]])
        beam(n,tint,[a*ww,b*hh,.12],[c*ww,d*hh,.12],.035);
      for(const [a,b] of [[-.34,.25],[.16,.26],[.34,-.20]])box(n,amber,a*ww,b*hh,.132,.075,.075,.025,[],'powered');
    }else if(mode==='camera'){
      // Stylized live-looking base camera views, not extra render cameras.
      box(n,0x526e78,0,-hh*.22,.105,ww*.93,hh*.40,.022,[],'powered');
      for(let i=0;i<4;i++){
        const a=(i-1.5)*ww*.22,ht=hh*(.22+(i%3)*.08);
        box(n,0x75978f,a,-hh*.03+ht/2,.126,ww*.15,ht,.025,[],'powered');
      }
      box(n,amber,-ww*.40,hh*.34,.14,.07,.07,.021,[],'powered');
    }else{
      for(let i=0;i<6;i++){
        const yy=hh*(.34-i*.12);
        box(n,tint,-ww*.18,yy,.108,ww*(.35+.06*(i%3)),.026,.02,[],'powered');
        box(n,i%3===0?amber:0x537f88,ww*.33,yy,.108,ww*.17,.026,.02,[],'powered');
      }
    }
    box(n,green,w*.42,-h*.43,.101,.05,.035,.022,[],'powered');
    return n;
  }
  // The command wall spans the rear, leaving space in front for operators.
  const wallPanel=group('Headquarters main video wall',0,0,-8.82,0,root);
  box(wallPanel,slate,0,1.70,0,16.2,2.95,.28);
  solid(wallPanel,0,0,16.2,.31,3.18);
  for(const [i,mode] of ['camera','radar','map','map','status','camera'].entries()){
    monitor(wallPanel,'HQ video wall display '+(i+1),(i-2.5)*2.59,1.97,.20,2.46,1.82,i%2?blue:green,mode);
    box(wallPanel,frame,(i-2.5)*2.59,.78,.19,2.46,.10,.08);
    for(let j=0;j<3;j++)box(wallPanel,j===1?amber:green,(i-2.5)*2.59-.87+j*.18,.81,.25,.075,.04,.025,[],'powered');
  }
  function chair(parent,x,z,yaw,name){
    const c=group(name,x,0,z,yaw,parent);
    part(c,'drum',slate,0,.09,0,.32,.08,.32);
    part(c,'drum',frame,0,.28,0,.06,.34,.06);
    box(c,slate,0,.49,0,.54,.10,.52);
    box(c,slate,0,.80,-.25,.54,.54,.11);
    for(const side of [-1,1]){
      box(c,frame,side*.29,.65,0,.075,.045,.35);
      box(c,frame,side*.29,.56,-.14,.045,.16,.045);
    }
    solid(c,0,0,.66,.69,1.08);
    group('Seat anchor',0,.52,0,0,c);
    return c;
  }
  function station(x,z,index,mode){
    const d=group('HQ operator workstation '+index,x,0,z,0,root);
    for(const side of [-1,1])box(d,frame,side*2.05,.42,0,.12,.84,1.05);
    box(d,deskTint,0,.88,0,4.48,.15,1.22);
    box(d,slate,0,.52,-.49,4.16,.57,.10);
    solid(d,0,0,4.48,1.22,.955);
    for(const [i,xx] of [-1.1,1.1].entries()){
      const seat=index*2-1+i;
      if(mode==='laptop'){
        group('HQ keyboard right '+seat,xx+.13,1.045,.32,0,d);
        group('HQ keyboard left '+seat,xx-.13,1.045,.32,0,d);
        const laptop=group('HQ operator laptop '+seat,xx,.986,.25,0,d);
        box(laptop,slate,0,.015,0,.63,.03,.44);
        box(laptop,frame,0,.24,-.19,.63,.46,.055,[.15,0,0]);
        box(laptop,screen,0,.24,-.153,.56,.39,.025,[.15,0,0],'powered');
        for(let k=0;k<4;k++)box(laptop,green,-.10,.34-k*.065,-.123,.26,.022,.02,[],'powered');
        for(let k=0;k<4;k++)box(laptop,0x9daea8,0,.04,-.08+k*.06,.47,.016,.029);
      }else{
        for(const dx of [-.42,.42]){
          monitor(d,'HQ workstation monitor '+seat,xx+dx,1.35,-.35,.75,.55,dx<0?green:blue,dx<0?'status':'map');
          box(d,frame,xx+dx,1.02,-.35,.065,.20,.08);
        }
        box(d,slate,xx,.982,.39,.57,.045,.23);
        for(let k=0;k<4;k++)for(let q=0;q<12;q++)
          box(d,0x879d9a,xx+(q-5.5)*.039,1.011,.309+k*.047,.033,.014,.036);
        box(d,0x415d62,xx+.39,.961,.39,.23,.009,.28);
        part(d,'cap',slate,xx+.39,.99,.39,.068,.036,.105);
        group('HQ keyboard right '+seat,xx+.13,1.02,.39,0,d);
        group('HQ keyboard left '+seat,xx-.13,1.02,.39,0,d);
        group('HQ mouse '+seat,xx+.39,1.026,.39,0,d);
        box(d,slate,xx+.64,.35,-.33,.28,.66,.53);
        box(d,green,xx+.64,.49,-.052,.04,.04,.02,[],'powered');
      }
      const c=chair(d,xx,1.00,Math.PI,'HQ operator chair '+seat);
      group('HQ operator position '+seat,0,.52,0,0,c);
      part(d,'drum',white,xx-.64,1.05,.35,.065,.15,.065);
    }
  }
  station(-5.25,-5.55,1,'pc');
  station(5.25,-5.55,2,'pc');
  station(-5.25,-2.35,3,'pc');
  station(5.25,-2.35,4,'laptop');

  // Tactical map table on the west, briefing table on the east.
  const tactical=block('HQ tactical command table',-5.5,1.65,4.65,2.16,1.00,slate);
  box(tactical,deskTint,0,1.04,0,4.85,.10,2.33);
  box(tactical,0x244b50,0,1.105,0,4.10,.035,1.78,[],'powered');
  for(let i=-4;i<=4;i++)box(tactical,0x527a7c,i*.43,1.13,0,.025,.018,1.65,[],'powered');
  for(let j=-2;j<=2;j++)box(tactical,0x527a7c,0,1.13,j*.30,3.92,.018,.025,[],'powered');
  for(const [x,z,w,d] of [[-1.2,-.35,.48,.40],[-.3,.36,.68,.33],[.65,-.4,.45,.58],[1.4,.25,.5,.44]]){
    box(tactical,0x79b799,x,1.17,z,w,.07,d,[],'powered');
    box(tactical,amber,x,1.23,z,.07,.06,.07,[],'powered');
  }
  for(const [x,z] of [[-1.4,1.65],[1.4,1.65]])group('HQ command officer position',x,0,z,Math.PI,tactical);
  const briefing=block('HQ briefing table',5.55,1.45,3.95,1.40,.91,deskTint);
  box(briefing,0x8ea59c,0,.945,0,4.08,.08,1.52);
  for(const side of [-1,1])for(const xx of [-1.25,0,1.25]){
    chair(briefing,xx,side*1.40,side===1?Math.PI:0,'HQ briefing chair');
    box(briefing,white,xx,1.006,side*.35,.25,.018,.36,[0,side*.10,0]);
  }
  const board=group('HQ briefing display',9.28,0,1.65,-Math.PI/2,root);
  monitor(board,'HQ briefing presentation screen',0,2.03,0,3.95,1.88,blue,'map');

  const reception=block('HQ security reception',-5.8,6.55,3.38,.94,1.12,deskTint);
  box(reception,pale,0,1.15,0,3.52,.09,1.04);
  const securityScreen=monitor(reception,'HQ reception monitor',-.75,1.46,.22,.60,.45,green,'status');
  securityScreen.rotation.y=Math.PI;
  box(reception,slate,-.75,1.22,-.35,.52,.045,.22);
  for(let k=0;k<4;k++)for(let q=0;q<10;q++)box(reception,0x8fa5a0,-.75+(q-4.5)*.044,1.25,-.42+k*.046,.037,.013,.035);
  group('HQ security keyboard right',-.88,1.26,-.35,0,reception);
  group('HQ security keyboard left',-.62,1.26,-.35,0,reception);
  box(reception,white,.60,1.22,.15,.30,.035,.40);
  chair(reception,-.75,-.91,0,'HQ security chair');

  for(const [i,z] of [5.4,6.65,7.9].entries()){
    const rack=group('HQ communications server rack '+(i+1),8.76,0,z,-Math.PI/2,root);
    box(rack,slate,0,1.10,0,.89,2.2,.78);
    box(rack,frame,0,2.23,0,.95,.09,.85);
    for(let k=0;k<8;k++){
      box(rack,0x47636d,0,.30+k*.22,.40,.78,.16,.045);
      for(let q=0;q<3;q++)box(rack,q===1?amber:green,-.30+q*.12,.30+k*.22,.432,.035,.035,.018,[],'powered');
      for(let q=0;q<4;q++)box(rack,slate,.09+q*.055,.30+k*.22,.434,.024,.08,.016);
    }
    solid(rack,0,0,.95,.85,2.27);
  }
  // Architectural details in place of text: acoustic wall panels, ducts,
  // cable trays, recessed strips, equipment and framed graphic insignia.
  for(const side of [-1,1]){
    for(const z of [-7,-4.3,-1.6,1.1,3.8,6.5]){
      const panel=group('HQ acoustic wall panel',side*9.54,0,z,side<0?Math.PI/2:-Math.PI/2,root);
      box(panel,0x607b7c,0,1.80,0,1.82,1.82,.075);
      for(let i=0;i<9;i++)box(panel,0x415c63,(i-4)*.18,1.80,.052,.045,1.65,.025);
      box(panel,0x92a9a1,0,2.74,.045,1.84,.07,.04);
    }
    box(root,0x50676b,side*8.3,3.22,-.3,.34,.30,16.6);
    for(const z of [-7,-3,1,5,8]){
      box(root,0x798f8c,side*8.3,3.18,z,.43,.39,.09);
      box(root,slate,side*8.3,3.04,z,.56,.085,.62);
      for(let k=0;k<5;k++)box(root,frame,side*8.3+(k-2)*.09,2.989,z,.045,.022,.49);
    }
    box(root,0x557276,side*1.62,3.39,0,.12,.08,17.0);
    box(root,0x82aeb0,side*1.62,3.33,0,.055,.035,16.7,[],'powered');
  }
  for(const [x,z] of [[-4.6,-5.4],[4.6,-5.4],[-4.6,3.4],[4.6,6.9]]){
    const backup=group('HQ emergency ceiling fixture',x,3.44,z,0,root);
    box(backup,slate,0,0,0,1.06,.12,.34);
    box(backup,0xe4d9b1,0,-.075,0,.91,.035,.25,[],true);
  }
  for(const side of [-1,1]){
    const crest=group('HQ geometric wall insignia',side*5.0,0,9.19,Math.PI,root);
    box(crest,slate,0,2.18,0,1.42,1.15,.06);
    part(crest,'octagon',0x8aa79e,0,2.19,.054,.46,.048,.46,[Math.PI/2,0,0]);
    part(crest,'tip',0xe6c477,0,2.19,.09,.65,.60,.04);
    box(crest,0xe6c477,0,1.98,.12,.60,.055,.03);
  }
  // Low-profile tabletop items are attached to the furniture and keep the
  // hand targets and walking routes unobstructed.
  for(let i=1;i<=4;i++){
    const desk=root.getObjectByName('HQ operator workstation '+i);
    box(desk,0x243d45,0,1.07,-.31,.36,.21,.29);
    for(let q=0;q<4;q++)box(desk,q%2?amber:green,-.12+q*.075,1.11,-.146,.025,.023,.012,[],'powered');
    for(let k=0;k<3;k++)box(desk,white,0,.99+k*.016,.40,.30,.012,.20,[0,k*.06,0]);
    box(desk,slate,0,.99,-.03,.18,.04,.24);
  }
  const equipment=block('HQ backup power cabinet',8.70,4.25,.85,.64,.74,slate);
  box(equipment,0x768d87,0,.78,0,.91,.08,.70);
  for(let k=0;k<3;k++)box(equipment,k===1?amber:green,-.20+k*.16,.58,-.331,.055,.04,.018,[],'powered');
  // Small wall clock and storage cupboards near the entrance.
  const clock=group('HQ wall clock',-9.29,2.65,6.3,Math.PI/2,root);
  part(clock,'drum',slate,0,0,0,.31,.08,.31,[Math.PI/2,0,0]);
  part(clock,'drum',white,0,0,.053,.27,.02,.27,[Math.PI/2,0,0]);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    box(clock,slate,Math.sin(a)*.22,Math.cos(a)*.22,.070,.024,.045,.014,[0,0,-a]);
  }
  box(clock,slate,0,.081,.082,.035,.16,.015);
  box(clock,slate,.068,.022,.089,.15,.022,.015,[0,0,-.25]);
  for(const z of [3.7,5.0]){
    const cabinet=block('HQ document cabinet',-8.85,z,.75,1.00,1.74,frame);
    for(let i=0;i<3;i++){
      box(cabinet,0x829a95,.39,.36+i*.54,0,.035,.44,.85);
      box(cabinet,slate,.42,.36+i*.54,0,.045,.065,.22);
    }
  }
}
