import { createNpcAnimationController } from '../core/humanoid/animation-controller.js';
import { NPC_ANIMATIONS, NPC_ANIMATION_NAMES } from '../core/humanoid/animation-library.js';

export const previewLabel = name => name.replaceAll('_',' ').replace(/^./,s=>s.toUpperCase());
export const previewNames = layer => NPC_ANIMATION_NAMES.filter(name=>NPC_ANIMATIONS[name].layer===layer);
const gaitSpeed={walk:1.15,run:2.65,sneak:.55};

// The preview owns the NPC controller exclusively while active. The Lab
// keeps the AI player and its selected asset intact, but does not update it.
export function createSharedPreview(character) {
  character.reset();
  const controller=createNpcAnimationController(character);
  let speed=1,still=false;
  return {
    setBase(name){controller.setBase(name);},
    playAction(name,{side='default',loop=NPC_ANIMATIONS[name]?.loop}={}){
      if(!name){controller.stop();return;}
      controller.play(name,{...(side==='default'?{}:{side}),loop});
    },
    setFace(options){controller.setFace(options);},
    setSpeed(value){if(!Number.isFinite(value)||value<.25||value>2)throw new Error('Invalid preview speed.');speed=value;},
    setStill(value){still=Boolean(value);},
    toggleFreeze(){if(controller.state.frozen)controller.unfreeze();else controller.freeze();},
    resume(){controller.unfreeze();},
    stop(){controller.stop();},
    update(dt){
      const scaled=dt*speed;
      // Simulate traveled distance without moving the actor or adding an
      // alternative gait. This is the same distance input used by NPC areas.
      const distance=(gaitSpeed[controller.state.base]??0)*scaled*character.spec.dimensions.height/1.82;
      controller.update(scaled,{distance,still});
    },
    reset(){speed=1;still=false;controller.reset();},
    get state(){return controller.state;},
    get status(){
      const {base,action,frozen}=controller.state;
      return 'Shared · '+previewLabel(base)+(action?' + '+previewLabel(action):'')+(frozen?' · Frozen':'');
    },
    dispose(){controller.dispose();character.reset();},
  };
}

export function bindSharedPreview(panel, getPreview, changed) {
  const field=id=>panel.querySelector('#preview-'+id);
  const base=field('base'),action=field('action'),side=field('side'),loop=field('loop'),pause=field('pause'),info=field('info');
  const speed=field('speed'),expression=field('expression'),yaw=field('yaw'),pitch=field('pitch'),talking=field('talking'),still=field('still');
  function add(select,value,label){
    const option=document.createElement('option');option.value=value;option.textContent=label;select.append(option);
  }
  for(const name of previewNames('base'))add(base,name,previewLabel(name));
  add(action,'','None');
  for(const name of previewNames('action'))add(action,name,previewLabel(name));
  const use=fn=>{const p=getPreview();if(!p)return;fn(p);changed();};
  const playAction=p=>p.playAction(action.value,{side:side.value,loop:loop.checked});
  function updateFace(p){p.setFace({expression:expression.value,talking:talking.checked,lookYaw:Number(yaw.value),lookPitch:Number(pitch.value)});}
  function sync(){
    const p=getPreview();if(!p)return;
    const frozen=p.state.frozen;
    pause.textContent=frozen?'Resume':'Freeze';pause.setAttribute('aria-pressed',String(frozen));
    if(info.textContent!==p.status)info.textContent=p.status;
  }
  function replay(){use(p=>{p.resume();p.setBase(base.value);playAction(p);});}
  function trigger(){use(p=>{p.resume();if(action.value)playAction(p);else p.setBase(base.value);});}
  function reset(){
    base.value='idle';action.value='';side.value='default';loop.checked=false;
    speed.value='1';field('speed-value').textContent='1×';
    expression.value='neutral';yaw.value=pitch.value='0';talking.checked=still.checked=false;
    use(p=>p.reset());
  }
  base.addEventListener('change',()=>use(p=>{p.resume();p.setBase(base.value);}));
  action.addEventListener('change',()=>{
    loop.checked=NPC_ANIMATIONS[action.value]?.loop??false;
    use(p=>{p.resume();playAction(p);});
  });
  for(const el of [side,loop])el.addEventListener('change',()=>use(playAction));
  for(const el of [expression,yaw,pitch,talking])el.addEventListener('input',()=>use(updateFace));
  speed.addEventListener('input',()=>use(p=>{p.setSpeed(Number(speed.value));field('speed-value').textContent=speed.value+'×';}));
  still.addEventListener('change',()=>use(p=>p.setStill(still.checked)));
  field('play').addEventListener('click',replay);
  pause.addEventListener('click',()=>use(p=>p.toggleFreeze()));
  field('stop').addEventListener('click',()=>{action.value='';loop.checked=false;use(p=>{p.resume();p.stop();});});
  field('reset').addEventListener('click',reset);
  return {sync,reset,trigger};
}
