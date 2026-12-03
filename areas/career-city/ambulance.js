// Dedicated ambulance van body. Local +Z is forward. Keep the fleet's
// existing wheelbase and collision dimensions; remove the upper shell only
// in the driving view, restoring it for parking and rescue cinematics.
export function addAmbulanceBody(THREE,kit,ground,{width,depth,height,color}){
 const {part,batchParts}=kit,w=width-.24,half=depth/2,top=height-.22;
 const ivory=0xf3f0e3,white=0xfff7e7,dark=0x293841,steel=0xa8b8bc,glass=0x507d91,
       red=0xe04c49,teal=color,seatColor=0x4d6570;
 const upper=new THREE.Group();upper.name='Ambulance upper cabin';ground.add(upper);
 const dash=new THREE.Group();dash.name='Ambulance dashboard';ground.add(dash);
 const rear=new THREE.Group();rear.name='Ambulance patient compartment';ground.add(rear);
 const rearDoors=[];
 const box=(parent,c,x,y,z,a,b,d)=>part(parent,'box',c,x,y,z,a,b,d);
 function panel(parent,c,x,y,z,a,b,d,pitch=0){
   const m=box(parent,c,x,y,z,a,b,d);m.rotation.x=pitch;return m;
 }
 // Thin side panels cut away around the tyres; the floor is not a solid
 // block filling the driver's legs or the stretcher compartment.
 const sideProfile=new THREE.Shape(),archR=.445,axles=[-depth*.295,depth*.30],lo=.28;
 sideProfile.moveTo(-half+.12,.42);sideProfile.lineTo(-half+.22,lo);
 for(const z of axles){
   sideProfile.lineTo(z-archR,lo);sideProfile.lineTo(z-archR,.37);
   for(let i=1;i<=10;i++){
     const a=Math.PI-Math.PI*i/10;sideProfile.lineTo(z+archR*Math.cos(a),.37+archR*Math.sin(a));
   }
   sideProfile.lineTo(z+archR,lo);
 }
 sideProfile.lineTo(half-.19,lo);sideProfile.lineTo(half-.06,.48);
 sideProfile.lineTo(half-.10,.94);sideProfile.lineTo(1.85,1.10);
 sideProfile.lineTo(.56,1.15);sideProfile.lineTo(-half+.11,1.15);sideProfile.closePath();
 const skin=new THREE.ExtrudeGeometry(sideProfile,{depth:.083,bevelEnabled:false,steps:1,curveSegments:1});
 skin.translate(0,0,-.0415);skin.rotateY(-Math.PI/2);
 const skinMaterial=new THREE.MeshLambertMaterial({color:ivory,flatShading:true});
 for(const side of [-1,1]){
   const m=new THREE.Mesh(skin,skinMaterial);m.position.x=side*(w/2-.043);ground.add(m);
 }
 box(ground,dark,0,.46,0,w*.80,.19,depth-.36);
 box(ground,steel,0,.57,0,w*.88,.06,depth-.30);
 // Sloping bonnet, wraparound lamps, grille and bumper.
 panel(ground,ivory,0,1.07,2.04,w*.91,.16,.91,.16);
 box(ground,ivory,0,.75,half-.16,w*.92,.43,.22);
 box(ground,dark,0,.51,half-.018,w*.96,.19,.16);
 box(ground,steel,0,.57,half+.075,w*.76,.058,.035);
 box(ground,dark,0,.79,half-.025,w*.43,.24,.09);
 for(let i=0;i<4;i++)box(ground,steel,0,.708+i*.048,half+.031,w*.39,.017,.028);
 box(ground,white,0,.53,half+.10,.37,.13,.025);
 for(const side of [-1,1]){
   const lamp=box(ground,0xfff3c9,side*w*.33,.88,half-.018,.44,.20,.105);lamp.rotation.y=side*.14;
   box(ground,0xe1b55d,side*w*.435,.79,half+.027,.12,.08,.025);
   box(ground,teal,side*(w/2+.008),1.045,1.21,.028,.16,1.19);
   box(ground,dark,side*(w/2+.028),1.12,.88,.035,.045,.19);
   box(ground,dark,side*w*.49,1.38,1.52,.11,.075,.18);
   box(ground,ivory,side*w*.505,1.43,1.52,.16,.20,.28);
   box(ground,glass,side*w*.505,1.43,1.36,.13,.15,.026);
   box(ground,dark,side*w*.47,.37,.77,.11,.11,.68);
 }
 // Upper driver's cabin: raked windscreen and pillars, no obstruction when driving.
 const roof=box(upper,white,0,2.33,1.10,w*.90,.13,1.43);roof.name='Cab roof';
 panel(upper,glass,0,1.79,1.87,w*.87,1.06,.058,-.34);
 for(const side of [-1,1]){
   const x=side*w*.44;
   panel(upper,ivory,x,1.77,1.88,.093,1.14,.105,-.34);
   box(upper,ivory,x,1.77,.43,.11,1.16,.10);
   const g=box(upper,glass,x,1.76,1.13,.058,.87,1.21);g.rotation.z=side*.095;
   box(upper,ivory,x,1.23,1.12,.074,.085,1.38);
 }
 // Raised patient module, distinct from the cab; hollow aisle and rear doors.
 const rearFront=.38,rearBack=-half+.10,rz=(rearFront+rearBack)/2,len=rearFront-rearBack;
 box(upper,white,0,top-.055,rz,w,.11,len+.12);
 box(rear,dark,0,.59,rz,w*.90,.075,len);
 for(const side of [-1,1]){
   const x=side*(w/2-.066);
   box(rear,ivory,x,1.78,rz,.13,1.40,len);
   box(rear,teal,side*(w/2+.012),1.19,rz,.035,.23,len-.12);
   box(rear,glass,side*(w/2+.018),1.95,-1.03,.042,.48,.80);
   box(rear,white,side*(w/2+.045),1.95,-1.03,.027,.37,.055);
   // Geometric medical emblem on the side, separate arms avoid z-fighting.
   const xx=side*(w/2+.045),zz=-.10;
   box(rear,red,xx,1.85,zz,.028,.62,.17);
   for(const s of [-1,1])box(rear,red,xx,1.85,zz+s*.20,.028,.17,.23);
   box(rear,steel,x,2.38,rz,.08,.065,len-.07);
   box(rear,red,side*w*.43,1.00,rearBack-.06,.22,.24,.09);
   box(rear,white,side*w*.43,.81,rearBack-.083,.18,.08,.035);
   const door=new THREE.Group();
   door.name='Ambulance rear door '+(side<0?'left':'right');
   door.position.set(side*(w/2-.045),.64,rearBack);
   ground.add(door);
   const dx=-side*(w/4-.015),dw=w/2-.09;
   box(door,ivory,dx,.89,0,dw,1.78,.105);
   box(door,glass,dx,1.25,-.066,dw-.22,.53,.045);
   box(door,teal,dx,.49,-.071,dw-.04,.21,.04);
   box(door,dark,dx-side*.29,.65,-.105,.08,.13,.055);
   batchParts(door);rearDoors.push({door,side});
 }
 box(ground,dark,0,.45,-half+.045,w*.96,.18,.18);
 box(ground,steel,0,.53,-half-.057,w*.82,.065,.065);
 // Medical equipment and attendant bench leave the middle free for loading.
 box(rear,seatColor,.71,.90,-.78,.51,.13,1.33);
 box(rear,seatColor,.93,1.16,-.78,.10,.45,1.33);
 box(rear,white,-.79,1.24,-.80,.48,.99,1.38);
 for(const z of [-1.21,-.78,-.35]){
   box(rear,teal,-.53,1.26,z,.035,.66,.37);
   box(rear,steel,-.50,1.31,z,.025,.06,.13);
 }
 const monitor=box(rear,dark,-.78,1.93,-.42,.42,.33,.43);
 box(rear,0x90cfb4,-.556,1.93,-.42,.028,.24,.32);
 // Visible dashboard is low and in front of the driver's seat.
 box(dash,dark,0,1.24,1.80,w*.86,.31,.43);
 box(dash,seatColor,0,1.425,1.86,w*.87,.08,.37);
 box(dash,dark,-.49,1.47,1.68,.63,.18,.22);
 box(dash,0x435d65,-.49,1.47,1.553,.55,.14,.026);
 for(let i=0;i<3;i++){
   const x=-.68+i*.19;
   const dial=part(dash,'wheel',0xc2d8d6,x,1.47,1.532,.023,.115,.115);dial.rotation.y=Math.PI/2;
   const needle=box(dash,dark,x,1.47,1.512,.014,.077,.014);needle.rotation.z=(i-1)*.64;
 }
 box(dash,dark,.16,1.36,1.548,.43,.29,.095);
 box(dash,0x6faeaa,.16,1.41,1.488,.34,.145,.026);
 for(let i=0;i<4;i++)box(dash,[red,0xd9ae62,teal,steel][i],.02+i*.093,1.255,1.484,.060,.045,.025);
 box(dash,dark,.70,1.38,1.548,.40,.14,.063);
 for(let i=0;i<4;i++)box(dash,steel,.70,1.33+i*.027,1.509,.34,.012,.015);
 box(dash,dark,0,.89,.91,.27,.34,.64);
 box(dash,steel,0,1.12,.95,.058,.19,.058);
 box(dash,dark,0,1.23,.95,.13,.08,.13);
 for(const x of [-.49,.49]){
   box(dash,dark,x,.75,.70,.62,.26,.66);
   box(dash,seatColor,x,.94,.70,.60,.14,.62);
   panel(dash,seatColor,x,1.28,.38,.58,.60,.15,.13);
   box(dash,dark,x,1.65,.34,.29,.16,.15);
 }
 const wheel=new THREE.Group();wheel.name='Ambulance steering wheel';
 wheel.position.set(-.49,1.40,1.21);wheel.rotation.x=1.06;dash.add(wheel);
 const steering=new THREE.Group();wheel.add(steering);
 part(steering,'ring',dark,0,0,0,.43,.48,.43);
 box(steering,seatColor,0,0,0,.37,.035,.055);
 box(steering,seatColor,0,0,.095,.042,.035,.19);
 part(steering,'disc',steel,0,.018,0,.12,.05,.12);
 batchParts(upper,[roof]);batchParts(rear);batchParts(dash);batchParts(steering);
 return {upper,roof,rearDoors,steer(value){steering.rotation.y=value*1.05;},reset(){steering.rotation.y=0;}};
}
