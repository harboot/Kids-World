// Original, quiet garden score and short procedural effects on the CORE audio bus.
const note=(pitch,duration,level,offset=0,extra={})=>[pitch,{duration,level,...extra},offset];
const noise=(pitch,endPitch,duration,level,offset=0,q=1)=>note(pitch,duration,level,offset,{wave:'noise',endPitch,q,attack:.025});
const bell=(pitches,level=.05)=>pitches.map((p,i)=>note(p,.23,level,i*.12,{wave:'sine',attack:.025}));
export const vegetableSounds={
  tomato:[noise(77,62,.28,.04),note(67,.12,.05,.23,{endPitch:57})],
  eggplant:[noise(70,59,.3,.045),note(60,.17,.055,.24,{endPitch:48})],
  tree:[noise(75,60,.48,.05),note(64,.15,.05,.24,{endPitch:52})],
  corn:[note(80,.08,.052),note(88,.06,.055,.18),note(84,.09,.052,.39),note(91,.08,.045,.6)],
  pumpkin:bell([60,65,69]),cabbage:[noise(76,61,.38,.055),...bell([79,83],.04)],
  flowers:bell([76,81,84],.045),scarecrow:[noise(68,58,.35,.04),note(64,.2,.04,.16)],
  well:[noise(58,45,.32,.05),noise(74,64,.5,.05,1.3),noise(77,66,.4,.045,2.3)],
  cart:[noise(51,44,.5,.045),noise(62,48,.4,.035,.5)],
  greenhouse:[noise(59,45,.32,.045),...bell([67,72],.035)],
  rabbit:[note(82,.12,.04,0,{endPitch:69}),note(84,.13,.04,.24,{endPitch:70})],
  sparrow:[note(88,.12,.05,0,{endPitch:94}),note(92,.11,.045,.2,{endPitch:85})],
  snail:bell([72,65],.035),farmer:bell([67,71,74],.045),
  plant:[noise(65,48,.16,.05),note(72,.17,.045,.08)],
  water:[noise(82,68,.32,.05,0,1.5),noise(78,66,.4,.045,.37,1.5),noise(80,65,.38,.035,.79,1.5)],
  ripe:bell([72,76,79],.05),pull:[noise(66,47,.2,.065),note(76,.19,.05,.1,{endPitch:84})],
  collect:bell([76,83],.055),full:bell([72,76,79,84],.06),empty:bell([79,72],.045),
  birds:[note(88,.13,.025,0,{endPitch:94}),note(93,.10,.023,.22,{endPitch:87}),note(90,.14,.025,.48,{endPitch:96})],
  breeze:[noise(64,51,1.8,.025,0,.65)],
  irrigation:[noise(80,71,1.1,.022,0,1.5),noise(74,65,.6,.017,.7,1.3)],
};
export function playVegetableSound(playCue,key,root){
  const notes=vegetableSounds[key];if(!notes)return false;
  const p=root?.position;
  return playCue?.(notes,p?{x:p.x,z:p.z,eyeY:p.y+.5,range:28,near:4,floorTolerance:9}:undefined)??false;
}
export const vegetableMusic={
  beat:.58,
  bars:[
    {chord:[48,55,64],melody:[[0,76],[1,79],[2.5,84]]},
    {chord:[45,52,60],melody:[[0,81],[1.5,76],[3,72]]},
    {chord:[53,57,65],melody:[[0,77],[1,81],[2.5,79]]},
    {chord:[55,59,62],melody:[[0,74],[1.5,72],[3,71]]},
    {chord:[48,55,64],melody:[[0,72],[1,76],[2,79],[3,76]]},
    {chord:[50,53,69],melody:[[0,74],[1.5,77],[3,81]]},
    {chord:[55,59,62],melody:[[0,79],[1,74],[2,71]]},
    {chord:[48,55,64],melody:[[0,72],[2,76],[3,72]]},
  ],
  accompaniment:[{voices:[0],duration:1.8,level:.038,wave:'sine',attack:.08},{voices:[1,2],offset:1,spread:2,duration:.9,level:.022,wave:'triangle',attack:.07}],
  melody:[{duration:.4,level:.044,wave:'sine',attack:.035},{duration:.22,level:.014,wave:'triangle',attack:.025}],
};
