// Compatibility wrapper for older scene consumers; rendering lives in CORE.
import { createSoftShadows } from '../../core/soft-shadows.js';
export function createRabbitHillShadows(THREE,options){
  return createSoftShadows(THREE,{name:'Rabbit Hill soft object shadows',...options});
}
