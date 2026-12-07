// Short original procedural cues, using the existing scene audio bus.
const note=(pitch,duration,level,offset=0,extra={})=>[pitch,{duration,level,...extra},offset];
const noise=(pitch,endPitch,duration,level,offset=0,q=1)=>note(pitch,duration,level,offset,{wave:'noise',endPitch,q,attack:.025});
const tone=(pitch,endPitch,duration,level,offset=0)=>note(pitch,duration,level,offset,{wave:'triangle',endPitch,attack:.035});
export const farmSounds={
  cow:[tone(43,37,.70,.105),tone(55,48,.62,.045,.035),noise(55,42,.60,.028,0,1.5)],
  calf:[tone(57,51,.43,.085),tone(69,62,.34,.030,.04)],
  hen:[tone(74,69,.10,.08),noise(79,70,.09,.028,.02),tone(76,67,.15,.075,.17)],
  rooster:[tone(69,76,.16,.075),tone(76,83,.23,.092,.18),tone(83,74,.42,.09,.42)],
  chick:[note(88,.10,.065,0,{endPitch:94}),note(91,.12,.055,.16,{endPitch:85})],
  feed:[noise(77,64,.27,.056),noise(72,61,.13,.035,.14)],
  eat:[noise(73,61,.17,.055),noise(74,65,.13,.045,.28)],
  egg:[note(78,.12,.055,0,{wave:'sine'}),note(85,.20,.045,.10,{wave:'sine'})],
  basket:[note(67,.18,.045),note(74,.17,.04,.12),note(79,.21,.045,.24)],
  lay:[tone(73,68,.12,.065),note(81,.20,.035,.18)],
  bucket:[note(64,.19,.052,0,{wave:'triangle'}),note(76,.13,.035,.08)],
  milk:[noise(80,68,.22,.045,0,1.4),noise(82,69,.27,.045,.46,1.4),noise(79,68,.28,.04,.95,1.4),noise(81,67,.25,.04,1.43,1.4),noise(79,65,.24,.035,1.95,1.4)],
  full:[note(69,.2,.065),note(76,.21,.055,.12),note(81,.28,.05,.24)],
  pump:[noise(67,51,.26,.065),noise(74,65,.35,.04,.15),noise(74,62,.48,.05,.52),noise(74,62,.70,.045,1.02)],
  drink:[noise(68,53,.18,.045),noise(72,60,.20,.04,.25),noise(68,55,.16,.033,.52)],
  brush:[noise(69,80,.24,.04),noise(78,64,.25,.04,.32),noise(69,80,.24,.04,.65),noise(78,64,.25,.04,.98)],
  tractorStart:[tone(40,49,.42,.075),tone(45,43,.56,.058,.40),noise(47,39,.48,.03,.35)],
  tractorRun:[tone(40,41,.65,.046),noise(47,42,.5,.027,0,1.8),tone(43,41,.37,.04,.52)],
  mud:[noise(68,47,.25,.085,0,1.1),noise(80,60,.12,.028,.08)],
  birds:[note(88,.13,.025,0,{endPitch:94}),note(93,.09,.023,.20,{endPitch:86}),note(89,.15,.025,.43,{endPitch:95})],
  breeze:[noise(63,49,1.8,.022,0,.6)],
};
export function playFarmSound(playCue,key,root){
  const notes=farmSounds[key];if(!notes)return false;
  const p=root?.position;
  return playCue?.(notes,p?{x:p.x,z:p.z,eyeY:p.y+.5,range:28,near:4,floorTolerance:9}:undefined)??false;
}
export const farmMusic={
  beat:.64,
  bars:[
    {chord:[48,55,60],melody:[[0,72],[1,76],[2,79],[3,76]]},
    {chord:[53,57,60],melody:[[0,77],[1.5,76],[2.5,72]]},
    {chord:[55,59,62],melody:[[0,74],[1,79],[2,77],[3,74]]},
    {chord:[48,55,64],melody:[[0,76],[1.5,72],[3,67]]},
    {chord:[45,52,60],melody:[[0,72],[1,76],[2,81],[3,79]]},
    {chord:[53,57,60],melody:[[0,77],[1.5,72],[2.5,69]]},
    {chord:[55,59,62],melody:[[0,74],[1,77],[2,79],[3,74]]},
    {chord:[48,55,64],melody:[[0,76],[1.5,72],[3,72]]},
  ],
  accompaniment:[{voices:[0],duration:1.6,level:.045,wave:'sine',attack:.04},{voices:[1,2],offset:1,spread:2,duration:.85,level:.025,wave:'triangle',attack:.07}],
  melody:[{duration:.38,level:.047,wave:'sine',attack:.028},{duration:.27,level:.015,wave:'triangle',attack:.025}],
};
