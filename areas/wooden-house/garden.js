import { buildPlayground } from './playground.js';
import { buildNeighborhood } from './neighborhood.js';
import { ENTRY_X, ENTRY_WIDTH, ENTRY_HEIGHT, FRONT, SIDE, YARD, FRONT_GARDEN_EDGE } from './layout.js';
import { EYE_HEIGHT } from '../../core/player.js';
import { colors } from './interior.js';

export function buildGarden(THREE,scene,builder){
  const {group,part,solid}=builder;
  const yard=group('Fenced front garden',0,0,0);
  part(yard,0x91b970,0,-.15,0,100,.28,100);
  const mid=(YARD.front+YARD.back)/2;
  // Split the front pickets around a real-looking closed garden gate, aligned
  // with the front path. The existing yard boundary still prevents exit.
  const gateWidth=2.24,gateLeft=ENTRY_X-gateWidth/2,gateRight=ENTRY_X+gateWidth/2;
  const leftSpan=gateLeft-YARD.left,rightSpan=YARD.right-gateRight;
  for(const [x,z,w,d] of [[YARD.left+leftSpan/2,YARD.front,leftSpan,.14],
    [gateRight+rightSpan/2,YARD.front,rightSpan,.14],
    [0,YARD.back,28,.14],[YARD.left,mid,.14,25],[YARD.right,mid,.14,25]]){
    const horizontal=w>d,n=Math.ceil(Math.max(w,d)/.48);
    for(const y of [.35,.83])part(yard,0xe9dcc0,x,y,z,w,y===.35?.11:.13,d);
    for(let i=0;i<=n;i++){
      const t=i/n-.5;
      part(yard,0xf1e4ca,x+(horizontal?t*w:0),.62,z+(horizontal?0:t*d),.13,1.24,.13);
    }
  }
  // A pair of substantial posts and two closed wooden leaves, with real
  // gaps between pickets, diagonal braces, hinges and a central latch.
  const gate=group('Closed front garden gate',ENTRY_X,0,YARD.front,yard);
  const paint=0xf1e4ca,rail=0xe4d3b7,post=0xe9dbc3,metal=0x58656a;
  const g=(parent,c,x,y,z,w,h,d,shape='box')=>part(parent,c,x,y,z,w,h,d,shape);
  for(const side of [-1,1]){
    const x=side*gateWidth/2;
    g(gate,post,x,.76,0,.22,1.52,.23);
    g(gate,rail,x,.095,0,.30,.19,.30);
    g(gate,paint,x,1.53,0,.30,.085,.30);
    g(gate,paint,x,1.61,0,.29,.14,.29,'peak');
    const leafWidth=gateWidth/2-.15;
    const leaf=group('Garden gate leaf',side*(leafWidth/2+.035),0,0,gate);
    for(const y of [.29,.82])g(leaf,rail,0,y,.025,leafWidth,.105,.10);
    for(let i=0;i<5;i++){
      const px=(i-2)*leafWidth/5,h=1.18+.11*(1-Math.abs(i-2)/2);
      g(leaf,paint,px,.10+h/2,0,.135,h,.095);
      g(leaf,paint,px,.10+h+.045,0,.135,.09,.095,'peak');
    }
    // Diagonal brace on the garden-facing side, anchored at both rails.
    const brace=g(leaf,rail,0,.55,-.079,Math.hypot(leafWidth-.12,.53),.085,.055);
    brace.rotation.z=-side*Math.atan2(.53,leafWidth-.12);
    for(const y of [.31,.83]){
      g(gate,metal,x-side*.095,y,-.105,.24,.085,.045);
      g(gate,metal,x-side*.18,y,-.135,.054,.054,.023,'ball');
    }
  }
  // Central latch, handle and small lock detail face the garden.
  g(gate,metal,0,.87,-.105,.24,.065,.055);
  g(gate,metal,-.15,.87,-.14,.095,.15,.045);
  g(gate,metal,.15,.87,-.14,.095,.15,.045);
  g(gate,0xbaa276,.03,.76,-.155,.10,.13,.055);
  g(gate,metal,.03,.835,-.155,.065,.065,.05,'round');
  // Finish the path at the gate with a slightly raised stone threshold.
  g(gate,0xc9c2ad,0,.025,-.19,2.16,.045,.48);
  // Front path joins the new threshold and leaves the flowerbed accessible.
  part(yard,0xc6ad89,ENTRY_X,.013,(FRONT+YARD.front)/2,2.15,.045,YARD.front-FRONT-.25);
  for(let i=0;i<8;i++)part(yard,0xddd0b7,ENTRY_X,.043,6.2+i*.99,1.84,.023,.76);
  const tree=(x,z,scale=1)=>{
    part(yard,0x806044,x,.83*scale,z,.27*scale,1.66*scale,.28*scale,'round');
    for(const [dx,dy,dz] of [[0,2.0,0],[-.43,1.66,.1],[.4,1.7,-.14]])part(yard,0x68964f,x+dx*scale,dy*scale,z+dz*scale,1.48*scale,1.62*scale,1.41*scale,'facet');
  };
  for(const [x,z,s] of [[-11.8,10,1.1],[-11,-3,.9],[11,-4,1.1],[-17,9,1.2],[17,11,1.3],[-17,-12,1.4],[14,-14,1.4]]){
    tree(x,z,s);if(Math.abs(x)<14&&z>-10)solid(x,z,.36*s,.36*s,2*s);
  }
  for(const x of [-12.5,-.9,3.4])part(yard,0x739a58,x,.32,13.75,1.4,.66,.86,'facet');
  // Tall raised planters bridge the full gap between the house and the
  // perimeter fence. No route around them or through gaps between pots.
  for(const side of [-1,1]){
    const start=SIDE-.08,end=YARD.right-.03,span=end-start;
    // Both long planters sit on the same line behind the house facade.
    // The side-yard boundary is still enforced by outsideFrontGarden.
    const barrierZ=FRONT-.72;
    const barrier=group(side<0?'West garden planter barrier':'East garden planter barrier',side*(start+end)/2,0,barrierZ,yard);
    part(barrier,0xa17b5c,0,.32,0,span,.64,.88);
    part(barrier,0xc89f79,0,.66,0,span+.035,.10,.94);
    part(barrier,0x796047,0,.72,0,span-.17,.025,.70);
    for(let i=0;i<5;i++){
      const px=(i-2)*span/5;
      part(barrier,0x678e4c,px,1.04,0,span/5+.18,.74,.77,'facet');
      part(barrier,0x83a85b,px+.09,1.25,.06,.66,.64,.67,'facet');
      if(i%2===0){
        part(barrier,0xd7a86f,px,.94,.33,.35,.37,.35,'taper');
        part(barrier,0x538345,px,1.29,.33,.38,.42,.35,'facet');
        part(barrier,side<0?0xeaa0b2:0xe9cf6c,px,1.52,.33,.20,.14,.20,'ball');
      }
    }
    solid(side*(start+end)/2,barrierZ,span,.90,1.57);
  }
  buildNeighborhood(yard,builder);
  buildPlayground(builder,yard);

  const x=6.5,z=10.5;
  const bed=group('Front garden flowerbed',x,0,z,scene);
  part(bed,0x8b6445,0,.10,0,5.05,.22,2.65);
  for(const side of [-1,1]){
    part(bed,0xc69b72,side*2.60,.16,0,.14,.32,2.80);
    part(bed,0xc69b72,0,.16,side*1.37,5.06,.32,.14);
  }
  solid(x,z,5.34,2.88,.33);
  const blossoms=[];
  for(let i=0;i<24;i++){
    const px=(i%6-2.5)*.78,pz=(Math.floor(i/6)-1.5)*.60,h=.37+(i%3)*.09;
    const plant=group('Garden flower '+(i+1),px,.22,pz,bed);
    part(plant,0x508847,0,h/2,0,.037,h,.037,'round');
    for(const side of [-1,1])part(plant,0x679b50,side*.10,h*.46,0,.23,.075,.11,'ball').rotation.z=side*.5;
    const bloom=group('Flower bloom',0,h,0,plant);blossoms.push(bloom);
    for(let p=0;p<5;p++){
      const a=p*Math.PI*2/5;
      part(bloom,[0xf08fa7,0xf2cf63,0xac91dc][i%3],Math.sin(a)*.105,0,Math.cos(a)*.105,.155,.075,.155,'ball');
    }
    part(bloom,0xf5cf55,0,.035,0,.13,.09,.13,'ball');
  }
  const can=group('Garden watering can',-2.27,.22,-1.13,bed);
  part(can,0x74a6b6,0,.20,0,.32,.35,.29,'round');
  part(can,0x74a6b6,.22,.29,0,.39,.065,.065,'round').rotation.z=-Math.PI/2+.30;
  part(can,0xc1d8db,.40,.35,0,.10,.12,.12,'ball');
  part(can,0x457d92,0,.39,0,.23,.05,.18,'round');
  const drops=group('Flower watering droplets',x,0,z,scene);
  const dropMeshes=Array.from({length:36},(_,i)=>part(drops,0x91d8f3,0,0,0,.047,.105,.047,'ball',false));
  drops.visible=false;
  return {
    id:'water-flowers',label:'Water the Flowers',actionLabel:'Water the Flowers',hint:'Go out through the front door and water the flowers in the large garden on the right.',
    x,z,floor:0,anchorY:.72,radius:3.25,duration:1.1,outdoor:true,requiresView:false,repeatable:true,
    sound:[[74,{duration:.16,endPitch:82,level:.10}],[81,{duration:.23,endPitch:88,level:.10},.30]],
    render(t,moving){
      drops.visible=moving&&t>0&&t<1;
      can.rotation.z=moving?-.40*Math.sin(t*Math.PI):0;
      dropMeshes.forEach((drop,i)=>{
        const p=(t*3+i/36)%1;
        drop.position.set((i%9-4)*.52,.25+(1-p)*.98,(Math.floor(i/9)-1.5)*.64);
      });
      blossoms.forEach((b,i)=>{b.scale.setScalar(1+.13*(moving?Math.sin(t*Math.PI):t));b.rotation.z=moving?Math.sin(t*8+i)*.10:0;});
    }
  };
}

export function buildFrontDoor(scene,builder){
  const {group,part}=builder;
  const width=ENTRY_WIDTH-.12,height=ENTRY_HEIGHT-.08;
  const hingeX=ENTRY_X-width/2;
  const frame=group('Ground floor garden doorway',ENTRY_X,0,FRONT,scene);
  for(const x of [-ENTRY_WIDTH/2,ENTRY_WIDTH/2])part(frame,colors.walnut,x,ENTRY_HEIGHT/2,0,.12,ENTRY_HEIGHT,.30);
  part(frame,colors.walnut,0,ENTRY_HEIGHT,0,ENTRY_WIDTH+.12,.13,.30);
  const hinge=group('Wooden House garden door',hingeX,0,FRONT,scene);
  part(hinge,0x9f7956,width/2,height/2,0,width,height,.095);
  for(const y of [.58,1.68]){
    part(hinge,colors.oak,width/2,y,-.061,width-.25,.81,.029);
    part(hinge,0x9f7956,width/2,y,-.080,width-.38,.69,.022);
  }
  for(const sign of [-1,1])part(hinge,colors.gold,width-.17,1.07,sign*.097,.12,.12,.11,'ball');
  let angle=0;
  function update(dt,player,still){
    if(!player)return;
    const near=Math.abs(player.y-EYE_HEIGHT)<.95&&Math.hypot(player.x-ENTRY_X,player.z-FRONT)<2.5;
    const target=near?-Math.PI*.52:0;
    const next=still?target:angle+Math.max(-dt*3.5,Math.min(dt*3.5,target-angle));
    // Keep a player in the swept leaf safe when it swings outward.
    if(!near||!touchesAt(player.x,player.z,.34,next)||Math.abs(player.y-EYE_HEIGHT)>.95)angle=next;
    hinge.rotation.y=angle;
  }
  function touchesAt(x,z,radius,a){
    const dx=x-hingeX,dz=z-FRONT,c=Math.cos(a),s=Math.sin(a);
    const along=Math.max(0,Math.min(width,dx*c-dz*s));
    return Math.hypot(dx-along*c,dz+along*s)<radius+.055;
  }
  return {
    update,
    blocks(x,z,radius,feet){
      return feet<=ENTRY_HEIGHT&&feet>=-.1&&touchesAt(x,z,radius,angle);
    },
    reset(){angle=0;hinge.rotation.y=0;}
  };
}

// A playable tree house replaces the small east lawn tree.
export function buildTreeHouse(THREE,scene,builder,{reducedMotion=()=>false}={}){
  const {group,part}=builder;
  const L=9.65,R=13.35,F=10.55,B=14.45,H=2.25,X=11.25,W=1.02,Z=7.45,D=F-Z;
  const A=10.78,C=12.55,T=H+2.36,CL=9.87,CR=13.02,G=.79;
  const root=group('Tree house architecture',0,0,0);
  const wood=[0xb47b4c,0xc78d55,0xd39b61,0xc18a55],dark=0x775039,trim=0xf0d4a0,green=0x578d82;
  const p=(c,x,y,z,w,h,d,shape='box',parent=root)=>part(parent,c,x,y,z,w,h,d,shape);
  function beam(a,b,w,c=dark){
    const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),delta=bv.clone().sub(av),m=av.clone().add(bv).multiplyScalar(.5);
    const mesh=p(c,m.x,m.y,m.z,w,delta.length(),w);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
  }
  // Mature shade tree: broad trunk, flared roots, spreading limbs and a layered crown.
  // The lower branches and foliage stay above the cabin roof and clear of the stairs.
  p(0x80563b,13.12,3.65,11.12,1.02,7.30,1.04,'taper');
  p(0x986744,13.12,.18,11.12,1.34,.36,1.27,'taper');
  for(const [x,z] of [[12.55,10.72],[13.62,11.62],[12.78,11.80],[13.58,10.62]]){
    beam([13.12,.57,11.12],[x,.08,z],.23,0x80563b);
  }
  // Cherry-like spreading crown: outward-growing branches and rounded, layered foliage.
  // Keep the broad crown above the roof and the balcony sight line.
  for(const [x,y,z,w] of [
    [10.65,6.35,10.10,.35],[9.45,6.85,10.95,.23],
    [14.65,6.55,9.65,.31],[15.65,6.95,10.85,.22],
    [11.10,6.65,13.15,.30],[13.45,6.80,13.70,.27],
    [13.05,7.45,11.12,.27]
  ])beam([13.12,4.90,11.12],[x,y,z],w,0x80563b);
  // Flattened spherical lobes rather than angular cones; broad umbrella silhouette.
  for(const [x,y,z,w,h,d,c] of [
    [9.65,6.75,10.75,3.15,1.75,2.75,0x487b43],
    [11.20,6.65,9.45,3.20,1.80,2.85,0x50864a],
    [13.10,6.68,9.25,3.30,1.90,2.90,0x568c4b],
    [15.00,6.70,10.15,3.25,1.80,2.75,0x4d8147],
    [15.45,6.95,11.65,2.95,1.75,2.80,0x5d904f],
    [13.85,6.85,13.10,3.45,1.85,2.85,0x54884a],
    [11.85,6.78,13.10,3.25,1.75,2.85,0x588e4c],
    [10.15,6.85,12.25,3.10,1.70,2.65,0x52864a],
    [10.10,7.40,10.50,2.60,1.45,2.40,0x6b9e53],
    [11.65,7.65,9.85,2.85,1.60,2.55,0x73a456],
    [13.65,7.70,9.95,3.00,1.65,2.60,0x6a9c53],
    [15.00,7.50,11.20,2.60,1.50,2.45,0x659750],
    [13.80,7.55,12.55,3.00,1.65,2.70,0x76a85a],
    [11.65,7.55,12.30,2.90,1.65,2.70,0x70a457],
    [12.65,8.05,11.20,3.30,1.75,2.95,0x80ae60],
    [12.30,6.75,11.15,3.75,1.85,3.30,0x54894b]
  ])p(c,x,y,z,w,h,d,'ball');
  for(const [x,z] of [[9.92,10.83],[9.92,14.16],[13.06,14.16]]){
    p(dark,x,H/2,z,.20,H,.20);p(0xa29a83,x,.085,z,.40,.17,.40);
  }
  for(const x of [9.92,13.06]){
    beam([x,.45,14.14],[x,H-.12,12.1],.14);beam([x,.45,10.83],[x,H-.12,12.4],.14);
  }
  p(dark,(L+R)/2,H-.19,(F+B)/2,R-L,.21,B-F);
  for(let i=0;i<14;i++){const w=(R-L)/14;p(wood[i%4],L+(i+.5)*w,H-.06,(F+B)/2,w-.012,.12,B-F-.018);}
  // Real walkable staircase with a continuous 0.726 grade below the movement limit.
  // Low stepping stones mark the clear entrance without adding collision.
  for(let i=0;i<3;i++)p(0xd6c8a9,X+(i-1)*.57,.015,6.98,.49,.035,.43);
  for(let i=0;i<15;i++){
    const z=Z+(i+.5)*D/15,h=H*(i+.5)/15;
    p(wood[i%4],X,h-.065,z,W*2,.13,D/15+.014);
    p(dark,X,h-.125,z-D/15*.46,W*2,.11,.05);
  }
  for(const side of [-1,1]){
    const x=X+side*W;beam([x,.04,Z],[x,H-.05,F],.16);
    for(let i=0;i<=7;i++){const t=i/7;p(dark,x,H*t+.46,Z+t*D,.095,.92,.095);}
    beam([x,.94,Z],[x,H+.94,F],.11,wood[2]);beam([x,.48,Z],[x,H+.48,F],.065,wood[0]);
  }
  function rail(x1,z1,x2,z2){
    const n=Math.max(2,Math.ceil(Math.hypot(x2-x1,z2-z1)/.32));
    for(let i=0;i<=n;i++){const t=i/n;p(i===0||i===n?dark:wood[1],x1+(x2-x1)*t,H+.48,z1+(z2-z1)*t,.075,.96,.075);}
    for(const h of [.18,.94])beam([x1,H+h,z1],[x2,H+h,z2],h>.5?.12:.075,wood[2]);
  }
  rail(L,F,L,B);rail(R,F,R,B);rail(L,B,R,B);rail(L,F,X-W,F);rail(X+W,F,R,F);
  // Open doors on both ends and actual window cutouts.
  function wall(x1,x2,z1,z2,y1,y2){
    const n=Math.max(1,Math.ceil((y2-y1)/.18)),h=(y2-y1)/n;
    for(let i=0;i<n;i++)p(wood[i%4],(x1+x2)/2,y1+(i+.5)*h,(z1+z2)/2,x2-x1,h-.006,z2-z1);
  }
  for(const z of [A,C]){
    wall(CL,X-G,z-.07,z+.07,H,T);wall(X+G,CR,z-.07,z+.07,H,T);wall(X-G,X+G,z-.07,z+.07,H+2.04,T);
    for(const side of [-1,1])p(trim,X+side*G,H+1.02,z,.11,2.04,.20);
    p(trim,X,H+2.09,z,G*2+.11,.10,.20);
  }
  for(const x of [CL,CR]){
    const w1=11.17,w2=12.13,y1=H+.98,y2=H+1.87;
    wall(x-.07,x+.07,A,w1,H,T);wall(x-.07,x+.07,w2,C,H,T);
    wall(x-.07,x+.07,w1,w2,H,y1);wall(x-.07,x+.07,w1,w2,y2,T);
    for(const z of [w1,w2])p(trim,x,(y1+y2)/2,z,.22,y2-y1+.10,.10);
    for(const y of [y1,y2])p(trim,x,y,(w1+w2)/2,.25,.10,w2-w1+.14);
    p(trim,x,(y1+y2)/2,(w1+w2)/2,.08,.89,.052);
    const sign=x===CL?-1:1;
    for(const z of [w1-.14,w2+.14])p(green,x+sign*.105,(y1+y2)/2,z,.07,.82,.24);
    p(dark,x+sign*.10,y1-.08,(w1+w2)/2,.33,.10,1.11);
  }
  for(const x of [CL,CR])for(const z of [A,C])p(dark,x,H+1.15,z,.17,2.30,.17);
  const mid=(CL+CR)/2,halfRoof=1.82,rise=.72,roofDepth=C-A+.34,roofPitch=Math.atan2(rise,halfRoof),len=Math.hypot(halfRoof,rise);
  for(const side of [-1,1]){
    for(let i=0;i<6;i++){const t=(i+.5)/6;p(i%2?0x4e7c76:0x5c9288,mid+side*halfRoof*t,T+rise*(1-t),(A+C)/2,len/6+.035,.09,roofDepth).rotation.z=-side*roofPitch;}
    p(trim,mid+side*halfRoof,T-.015,(A+C)/2,.11,.14,roofDepth+.03);
  }
  p(dark,mid,T+rise+.055,(A+C)/2,.14,.13,roofDepth+.06);
  for(const z of [A,C])for(let i=0;i<5;i++)p(wood[i%4],mid,T+rise*(i+.5)/5,z,(CR-CL)*(1-i/5),rise/5,.12);
  // Reading nook, pillows, books, rug and flower boxes on the balcony.
  p(wood[2],10.16,H+.43,11.66,.47,.12,1.15);
  for(const z of [11.21,12.10])p(dark,10.16,H+.22,z,.12,.43,.12);
  p(0xd49b6f,10.16,H+.52,11.66,.43,.075,1.08);
  p(0x779c9b,10.13,H+.64,11.31,.27,.19,.28,'ball');p(0xe4bb6b,10.13,H+.64,11.97,.27,.19,.28,'ball');
  p(wood[2],12.66,H+.52,11.72,.39,.09,.63);
  for(let i=0;i<4;i++)p([0xd49b6f,green,0xebca78,0xe9e0c8][i],12.66,H+.69,11.51+i*.13,.22,.25,.095);
  p(0xefe3c6,11.24,H+.012,11.67,.95,.020,1.03);
  for(let i=0;i<3;i++)p(0xd8a87b,11.24,H+.029,11.34+i*.32,.86,.012,.045);
  for(const x of [10.05,12.98]){
    p(dark,x,H+.28,14.04,.42,.29,.45);
    for(let i=0;i<3;i++){const dx=(i-1)*.105;p(0x5b8d52,x+dx,H+.53,14.04,.055,.26,.055,'round');p(i%2?0xe9ba59:0xdc8996,x+dx,H+.68,14.04,.13,.12,.13,'ball');}
  }
  const tx=12.32,tz=13.42,lensY=H+1.36;
  p(dark,tx,H+.085,tz,.44,.17,.44,'round');p(0xa2835b,tx,H+.61,tz,.14,1.05,.14,'round');p(0xb99b58,tx,H+1.18,tz,.27,.22,.27,'ball');
  const scope=group('Tree house brass telescope',tx,lensY,tz,root);
  p(0xb6914d,0,0,0,.20,.72,.20,'round',scope).rotation.x=Math.PI/2;
  for(const z of [-.33,.34])p(dark,0,0,z,.24,.075,.24,'round',scope).rotation.x=Math.PI/2;
  p(0x799da8,0,0,.39,.18,.035,.18,'round',scope).rotation.x=Math.PI/2;
  p(0x383a38,0,0,-.39,.13,.055,.13,'round',scope).rotation.x=Math.PI/2;
  // The flagpole is bolted to the rear-left corner post, from deck to finial.
  const flag=group('Tree house fluttering flag',L,H,B,scene);
  // p defaults to the static architecture root. Explicitly parent EVERY part
  // to flag so local coordinates are transformed into the balcony location.
  const poleBase=p(dark,0,.075,0,.18,.15,.18,'box',flag);
  poleBase.name='Tree house flag pole base';
  const pole=p(dark,0,1.12,0,.080,2.24,.080,'round',flag);
  pole.name='Tree house flag pole';
  p(0xa58b62,0,.94,0,.13,.09,.13,'round',flag);
  p(0xe6b963,0,2.27,0,.13,.13,.13,'ball',flag);
  // One continuous cloth surface, with the first column permanently pinned into the pole.
  const flagSegments=16,flagRows=4;
  const flagGeometry=new THREE.PlaneGeometry(.88,.46,flagSegments,flagRows);
  const cloth=new THREE.Mesh(flagGeometry,new THREE.MeshLambertMaterial({
    color:0xd98260,side:THREE.DoubleSide
  }));
  cloth.name='Tree house continuous flag cloth';
  cloth.position.set(.025,1.94,0);
  cloth.frustumCulled=false;
  flag.add(cloth);
  const vertices=flagGeometry.attributes.position;
  function poseFlag(t){
    for(let row=0;row<=flagRows;row++)for(let col=0;col<=flagSegments;col++){
      const u=col/flagSegments,v=row/flagRows,i=row*(flagSegments+1)+col;
      const wave=u*.09*Math.sin(t*3.3-u*7.5+v*.4);
      vertices.setXYZ(i,u*.88,(.5-v)*(.46-.06*u)-u*.018,wave);
    }
    vertices.needsUpdate=true;
    flagGeometry.computeVertexNormals();
  }
  let time=0;
  poseFlag(0);
  const within=(x,z,l,r,f,b)=>x>=l&&x<=r&&z>=f&&z<=b;
  const isDeck=(x,z)=>within(x,z,L,R,F,B);
  const isStair=(x,z)=>within(x,z,X-W,X+W,Z,F);
  function ground(x,z){if(isDeck(x,z))return H;if(isStair(x,z))return H*(z-Z)/D;return undefined;}
  function nearRect(x,z,r,l,rr,f,b){const dx=Math.max(0,l-x,x-rr),dz=Math.max(0,f-z,z-b);return dx*dx+dz*dz<r*r;}
  const walls=[
    [L-.035,L+.045,F,B],[R-.045,R+.035,F,B],[L,R,B-.045,B+.035],
    [L,X-W,F-.045,F+.045],[X+W,R,F-.045,F+.045],
    [X-W-.045,X-W+.045,Z,F],[X+W-.045,X+W+.045,Z,F],
    [CL-.07,CL+.07,A,C],[CR-.07,CR+.07,A,C],
    [CL,X-G,A-.07,A+.07],[X+G,CR,A-.07,A+.07],
    [CL,X-G,C-.07,C+.07],[X+G,CR,C-.07,C+.07],
    [9.92,10.40,11.08,12.24],[12.47,12.86,11.40,12.04],
    [tx-.22,tx+.22,tz-.22,tz+.22],[12.55,13.65,10.56,11.70]
  ];
  function blocks(x,z,r){return walls.some(([l,rr,f,b])=>nearRect(x,z,r,l,rr,f,b));}
  function ceiling(x,z){return within(x,z,CL,CR,A-.1,C+.1)?T-.09:undefined;}
  // Bench and telescope are decorative; the tree house has no action prompts.
  return {ground,blocks,ceiling,
    reset(){time=0;poseFlag(0);},
    update(dt,pos){
      if(!pos||Math.hypot(pos.x-11.5,pos.z-12)>18||reducedMotion())return;
      time=(time+dt)%100;poseFlag(time);
    }
  };
}

// A small companion with local garden-only navigation and an explicit home state.
export function buildDogHouse(THREE,scene,builder,{obstacles,treeHouse,reducedMotion=()=>false}){
  const {group,part,solid}=builder;
  const hx=1.25,hz=13.55,entryZ=12.05,homeZ=13.45;
  const root=group('Garden dog house',hx,0,hz);
  const wood=[0xc38b56,0xd29c63,0xb87a4b],trim=0xf0d5a3,dark=0x77513a,roof=0xa95449;
  const p=(parent,c,x,y,z,w,h,d,shape='box',lit=true)=>part(parent,c,x,y,z,w,h,d,shape,lit);
  // Open-front kennel, individual boards, framed doorway and gable shingles.
  p(root,dark,0,.07,0,1.81,.14,1.77);
  for(let i=0;i<8;i++)p(root,wood[i%3],(i-3.5)*.209,.15,0,.198,.04,1.65);
  for(const side of [-1,1]){
    for(let i=0;i<7;i++)p(root,wood[i%3],side*.84,.26+i*.158,0,.12,.15,1.64);
    p(root,trim,side*.83,.74,-.85,.15,1.20,.15);
    p(root,trim,side*.83,.74,.85,.15,1.20,.15);
  }
  for(let i=0;i<7;i++)p(root,wood[(i+1)%3],0,.26+i*.158,.80,1.60,.15,.12);
  for(const side of [-1,1]){
    for(let i=0;i<7;i++)p(root,wood[i%3],side*.65,.26+i*.158,-.80,.38,.15,.12);
    p(root,trim,side*.47,.71,-.87,.095,1.12,.11);
  }
  p(root,trim,0,1.22,-.87,1.03,.11,.12);
  p(root,wood[1],0,1.30,-.80,1.58,.13,.12);
  const rw=1.02,rise=.55,ang=Math.atan2(rise,rw),length=Math.hypot(rw,rise);
  for(const side of [-1,1]){
    for(let i=0;i<5;i++){
      const t=(i+.5)/5;
      p(root,i%2?roof:0xb96955,side*rw*t,1.36+rise*(1-t),0,length/5+.026,.09,1.99).rotation.z=-side*ang;
    }
    p(root,trim,side*rw,1.35,0,.10,.11,2.03);
  }
  p(root,0x8d473c,0,1.95,0,.13,.12,2.03);
  for(const z of [-.8,.8])for(let i=0;i<4;i++)p(root,wood[i%3],0,1.37+(i+.5)*rise/4,z,1.66*(1-i/4),rise/4-.008,.12);
  // Bone-shaped sign, soft bedding and porch.
  p(root,dark,0,1.41,-.89,.51,.22,.065);
  p(root,trim,0,1.41,-.932,.25,.08,.04);
  for(const x of [-.15,.15])for(const y of [1.36,1.46])p(root,trim,x,y,-.935,.11,.105,.045,'ball');
  p(root,0x739b94,0,.205,.25,.94,.10,.93,'ball');
  p(root,0x93b4a5,0,.258,.27,.80,.06,.77,'ball');
  p(root,wood[0],0,.06,-1.03,1.16,.12,.55);
  solid(hx,hz,1.83,1.80,2.0);
  const bowls=group('Dog food water and ball',hx,0,hz);
  function bowl(x,z,c,inside){
    p(bowls,c,x,.065,z,.41,.13,.41,'taper');
    p(bowls,inside,x,.138,z,.33,.028,.33,'round');
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      p(bowls,c,x+.182*Math.cos(a),.145,z+.182*Math.sin(a),.068,.082,.068,'ball');
    }
  }
  bowl(-1.13,-.93,0xc87b57,0x795437);
  for(let i=0;i<7;i++){const a=i*2.39996,r=i===0?0:.105;p(bowls,0xa87549,-1.13+Math.cos(a)*r,.172,-.93+Math.sin(a)*r,.065,.057,.061,'facet');}
  bowl(1.12,-.93,0x619cae,0x8bd2e7);
  p(bowls,0xc8eef4,1.09,.155,-.95,.14,.011,.025,'ball');
  p(bowls,0xe3b448,1.12,.145,-1.60,.29,.29,.29,'ball');
  p(bowls,0x628eaa,1.12,.145,-1.60,.295,.052,.292,'ball').rotation.z=.60;
  // Friendly low-poly puppy, forward local +Z, articulated legs, ears and tail.
  const dog=group('Garden puppy',hx,.18,homeZ,scene);
  const tan=0xc68b51,cream=0xf5e1bd,brown=0x8d5835,ink=0x302823;
  const body=group('Puppy body',0,0,0,dog);
  p(body,tan,0,.38,-.06,.44,.42,.77,'ball');
  p(body,cream,0,.35,.24,.39,.34,.25,'ball');
  p(body,brown,.14,.48,-.18,.22,.20,.34,'ball');
  const head=group('Puppy head',0,.53,.31,body);
  p(head,tan,0,.10,.06,.46,.43,.42,'ball');
  p(head,cream,0,.01,.29,.32,.23,.25,'ball');
  p(head,ink,0,.07,.409,.13,.10,.08,'ball');
  p(head,cream,0,.16,.264,.10,.23,.06,'ball');
  for(const side of [-1,1]){
    p(head,ink,side*.137,.16,.236,.060,.073,.042,'ball');
    p(head,0xffffff,side*.137-.009,.18,.256,.019,.021,.013,'ball');
  }
  p(head,0x694135,0,-.065,.364,.13,.022,.04,'ball');
  p(head,0xe0a197,0,-.102,.361,.076,.068,.045,'ball');
  const ears=[];
  for(const side of [-1,1]){
    const ear=group('Puppy floppy ear',side*.20,.20,.025,head);
    p(ear,brown,side*.045,-.12,-.015,.16,.32,.18,'ball');
    ears.push({ear,side});
  }
  p(body,0x578d82,0,.47,.245,.30,.06,.30,'round').rotation.x=Math.PI/2;
  p(body,0xe6bc63,0,.41,.407,.09,.09,.035,'ball');
  const legs=[];
  for(const side of [-1,1])for(const end of [-1,1]){
    const joint=group('Puppy leg',side*.14,.31,end*.255-.035,body);
    p(joint,tan,0,-.115,0,.13,.24,.13,'ball');
    p(joint,cream,0,-.246,.035,.15,.115,.18,'ball');
    legs.push({joint,phase:side===end?0:Math.PI});
  }
  const tail=group('Puppy wagging tail',0,.48,-.40,body);
  p(tail,brown,0,.105,-.10,.11,.29,.11,'ball').rotation.x=-.68;
  p(tail,cream,0,.22,-.19,.105,.14,.105,'ball').rotation.x=-.55;
  const shadow=new THREE.Mesh(new THREE.CircleGeometry(1,18).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({color:0x413624,transparent:true,opacity:.18,depthWrite:false}));
  shadow.name='Puppy soft ground shadow';shadow.scale.set(.33,.54,1);scene.add(shadow);
  // Garden nav grid is built once after all static obstacles are registered.
  // No diagonal corner-cutting; clearance includes the dog's body radius.
  const step=.32,minX=-13.42,maxX=13.42,minZ=6.38,maxZ=14.42,r=.32;
  const nx=Math.floor((maxX-minX)/step)+1,nz=Math.floor((maxZ-minZ)/step)+1,total=nx*nz;
  let nav;
  const cellX=i=>minX+(i%nx)*step,cellZ=i=>minZ+Math.floor(i/nx)*step;
  const rectHit=(x,z,o)=>Math.hypot(Math.max(0,o.left-x,x-o.right),Math.max(0,o.front-z,z-o.back))<r;
  function safe(x,z){
    if(x<minX||x>maxX||z<minZ||z>maxZ)return false;
    if(treeHouse.ground(x,z)!==undefined||treeHouse.blocks(x,z,r,0))return false;
    if(obstacles.some(o=>o.height>.09&&rectHit(x,z,o)))return false;
    for(const bx of [-12.5,-.9,3.4])if(Math.abs(x-bx)<.95&&Math.abs(z-13.75)<.65)return false;
    if(Math.hypot(x-(hx-1.13),z-(hz-.93))<.45||Math.hypot(x-(hx+1.12),z-(hz-.93))<.45)return false;
    if(Math.hypot(x-(hx+1.12),z-(hz-1.60))<.35)return false;
    return true;
  }
  function initNav(){
    nav=new Uint8Array(total);
    for(let i=0;i<total;i++)nav[i]=Number(safe(cellX(i),cellZ(i)));
  }
  function nearest(x,z){
    let best=-1,d=Infinity;
    for(let i=0;i<total;i++)if(nav[i]){
      const dd=(cellX(i)-x)**2+(cellZ(i)-z)**2;if(dd<d){d=dd;best=i;}
    }
    return best;
  }
  function plan(x,z){
    if(!nav)initNav();
    const start=nearest(dog.position.x,dog.position.z),end=nearest(x,z);
    if(start<0||end<0)return [];
    const prev=new Int32Array(total);prev.fill(-1);prev[start]=start;
    const queue=new Int32Array(total);let head=0,tail=1;queue[0]=start;
    while(head<tail&&prev[end]<0){
      const i=queue[head++],ix=i%nx,iz=Math.floor(i/nx);
      for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
        if(ix+dx<0||ix+dx>=nx||iz+dz<0||iz+dz>=nz)continue;
        const j=i+dx+dz*nx;
        if(!nav[j]||prev[j]>=0||(dx&&dz&&(!nav[i+dx]||!nav[i+dz*nx])))continue;
        prev[j]=i;queue[tail++]=j;
      }
    }
    if(prev[end]<0)return [];
    const route=[];for(let i=end;i!==start;i=prev[i])route.push([cellX(i),cellZ(i)]);
    route.push([cellX(start),cellZ(start)]);route.reverse();
    if(safe(x,z)&&Math.hypot(cellX(end)-x,cellZ(end)-z)<step)route.push([x,z]);
    return route;
  }
  let state='home',route=[],replan=0,phase=0,elapsed=0,homeIntent=false;
  const groundPlayer=p=>p&&Math.abs(p.y-EYE_HEIGHT)<.75&&p.z>FRONT&&p.z<YARD.front&&Math.abs(p.x)<YARD.right;
  const inside=p=>p&&p.z<=FRONT;
  function setState(next){state=next;dog.userData.behavior=next;route=[];replan=0;}
  function reset(){
    setState('home');homeIntent=false;phase=0;elapsed=0;
    dog.position.set(hx,.18,homeZ);dog.rotation.y=Math.PI;
    body.position.y=0;head.rotation.set(0,0,0);tail.rotation.set(0,0,0);
    for(const {joint} of legs)joint.rotation.x=0;
    for(const {ear,side} of ears)ear.rotation.z=side*.12;
    shadow.visible=false;
  }
  function moveTo(x,z,dt,speed){
    const dx=x-dog.position.x,dz=z-dog.position.z,d=Math.hypot(dx,dz);
    if(d<.025){dog.position.x=x;dog.position.z=z;return true;}
    const target=Math.atan2(dx,dz),turn=Math.atan2(Math.sin(target-dog.rotation.y),Math.cos(target-dog.rotation.y));
    dog.rotation.y+=Math.max(-dt*10,Math.min(dt*10,turn));
    const move=Math.min(d,speed*dt);dog.position.x+=dx/d*move;dog.position.z+=dz/d*move;
    return move>=d-.001;
  }
  reset();
  function update(dt,player){
    if(!player)return;
    dt=Math.min(Math.max(dt,0),.15);elapsed+=dt;
    const outdoor=groundPlayer(player),distance=Math.hypot(player.x-dog.position.x,player.z-dog.position.z);
    if(state==='home'&&outdoor&&distance<2.5){homeIntent=false;setState('leaving');}
    if(inside(player)&&state!=='home')homeIntent=true;
    let moving=false;
    if(state==='leaving'){
      moving=true;
      if(moveTo(hx,entryZ,dt,1.65)){setState(homeIntent?'returning':'following');}
    }else if(state==='following'||state==='returning'){
      if(homeIntent&&state==='following')setState('returning');
      const returning=state==='returning';
      replan-=dt;
      if(returning&&Math.hypot(dog.position.x-hx,dog.position.z-entryZ)<.08){setState('entering');}
      else if(returning||outdoor){
        const desired=returning?0:1.35;
        if(returning||distance>desired+.25){
          if(replan<=0||route.length===0){
            const d=Math.max(.001,distance),tx=returning?hx:player.x+(dog.position.x-player.x)/d*desired,
              tz=returning?entryZ:player.z+(dog.position.z-player.z)/d*desired;
            route=plan(tx,tz);replan=.55;
          }
          let remaining=dt;
          // Advance through a short route segment without cutting obstacle corners.
          while(remaining>0&&route.length){
            const [x,z]=route[0],d=Math.hypot(x-dog.position.x,z-dog.position.z),speed=returning?1.85:Math.min(3.2,1.7+distance*.22);
            moving=moving||d>.025;
            if(moveTo(x,z,remaining,speed)){route.shift();remaining-=d/speed;}else break;
          }
        }else route=[];
      }else route=[];
    }else if(state==='entering'){
      moving=true;
      if(moveTo(hx,homeZ,dt,1.55)){reset();}
    }
    // The kennel has a shallow raised floor. Keep paws on it when entering/leaving.
    dog.position.y=.18*THREE.MathUtils.clamp((dog.position.z-12.45)/.40,0,1)*(Math.abs(dog.position.x-hx)<.44?1:0);
    shadow.position.set(dog.position.x,.018,dog.position.z);
    shadow.visible=state!=='home'&&dog.position.z<12.65;
    const animate=!reducedMotion()&&distance<24;
    if(animate){
      phase+=dt*(moving?10:2.5);
      body.position.y=moving?Math.abs(Math.sin(phase))*.024:Math.sin(elapsed*2.8)*.008;
      head.rotation.x=moving?Math.sin(phase)*.045:Math.sin(elapsed*2)*.035;
      head.rotation.y=!moving&&outdoor?THREE.MathUtils.clamp(Math.atan2(Math.sin(Math.atan2(player.x-dog.position.x,player.z-dog.position.z)-dog.rotation.y),Math.cos(Math.atan2(player.x-dog.position.x,player.z-dog.position.z)-dog.rotation.y)),-.5,.5):0;
      tail.rotation.y=Math.sin(elapsed*(state==='home'?3:8))*.50;
      for(const {joint,phase:offset} of legs)joint.rotation.x=moving?Math.sin(phase+offset)*.48:0;
      for(const {ear,side} of ears)ear.rotation.z=side*(.12+(moving?Math.sin(phase)*.065:0));
    }else{
      body.position.y=0;head.rotation.set(0,0,0);tail.rotation.y=0;
      for(const {joint} of legs)joint.rotation.x=0;
    }
  }
  return {update,reset};
}
