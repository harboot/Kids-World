import { characterId, defaultCharacter, patchCharacter } from './character.js';
import { repairGeometry } from './geometry-repair.js';
import { actionDuration } from './animation-engine.js';
import { validateAiResponse } from './ai-response-validator.js';
import { inspectGeometry, validateAnimation } from './validator.js';

const encoder = new TextEncoder();

function contextFor(entries, activeActionId, character) {
  const context = { accessories: [], animations: [], activeActionId };
  for (const { type, asset } of entries.values()) {
    (type === 'accessory' ? context.accessories : context.animations).push(asset);
  }
  if (character) context.character = character;
  return context;
}

function checkBudget(entries, activeId, limits, character) {
  const totals = { accessories: 0, animations: 0, nodes: 0, triangles: 0, keyframes: 0 };
  for (const { cost } of entries.values()) {
    for (const [key, value] of Object.entries(cost)) totals[key] += value;
  }
  for (const [key, value] of Object.entries(totals)) {
    if (value > limits[key]) throw new Error(`Session limit exceeded for ${key}.`);
  }
  if (encoder.encode(JSON.stringify(contextFor(entries, activeId, character))).length > limits.contextBytes) {
    throw new Error('Session context is too large.');
  }
}

export function createAssetRegistry({ spec, limits, defaultActionId, buildAccessory, selectAnimation, stopAnimation, stageCharacter }) {
  let entries = new Map();
  let activeId = null;
  let character = stageCharacter ? defaultCharacter() : undefined;

  return {
    context() { return structuredClone(contextFor(entries, activeId, character)); },
    export(id) {
      if (id === characterId && character) return {filename:characterId+'.json',json:JSON.stringify(character,null,2)+'\n'};
      const entry = entries.get(id);
      if (!entry) return null;
      return { filename: entry.asset.id + '.json', json: JSON.stringify(entry.asset, null, 2) + '\n' };
    },
    delete(id) {
      if (id === characterId && character) {
        this.apply({version:1,message:'Base restored.',operations:[{operation:'remove',type:'character',targetId:characterId}]});
        return true;
      }
      const entry = entries.get(id);
      if (!entry) return false;
      if (activeId === id) {
        selectAnimation(null);
        activeId = null;
      }
      if (entry.type === 'animation') stopAnimation?.(id);
      entry.handle?.dispose();
      entries.delete(id);
      return true;
    },
    select(id) {
      const entry = entries.get(id);
      if (entry?.type !== 'animation') return false;
      selectAnimation(entry.asset);
      activeId = id;
      return true;
    },
    apply(response) {
      validateAiResponse(response, limits.operations);
      const proposed = new Map(entries);
      const touched = new Set();
      const warnings = [];
      let latestAnimation;
      let nextCharacter = character;
      let rebuild = false;
      for (const { operation, type, targetId, asset: definition } of response.operations) {
        if (type === 'character') {
          if (!stageCharacter || rebuild) throw new Error('Only one character mutation is supported per request.');
          nextCharacter = operation === 'remove' ? defaultCharacter() : patchCharacter(character, definition);
          rebuild = true;
          continue;
        }
        const id = operation === 'add' ? definition.id : targetId;
        if (touched.has(id) || id === defaultActionId || id === characterId) {
          throw new Error(`Asset ID "${id}" is repeated or reserved.`);
        }
        touched.add(id);
        const existing = proposed.get(id);
        if (operation === 'add' ? existing : existing?.type !== type) {
          throw new Error(`Invalid ${operation} target "${id}".`);
        }
        if (operation === 'remove') {
          proposed.delete(id);
          continue;
        }
        if (definition.id !== id) throw new Error('A replacement must preserve its asset ID.');
        let asset = structuredClone(definition);
        let cost;
        if (type === 'accessory') {
          const repaired = repairGeometry(asset);
          asset = repaired.asset;
          warnings.push(...repaired.warnings.map(message => asset.name + ': ' + message));
          cost = { accessories: 1, ...inspectGeometry(asset, spec) };
        } else {
          validateAnimation(asset, spec);
          if (actionDuration(asset) > limits.actionSeconds) throw new Error('Action playback duration exceeds the session limit.');
          cost = { animations: 1, keyframes: asset.tracks.reduce((sum, track) => sum + track.keys.length, 0) };
          latestAnimation = id;
        }
        proposed.set(id, { type, asset, cost });
      }
      const garments = [...proposed].filter(([,entry]) => entry.type === 'accessory' && entry.asset.garment);
      if (garments.length > 1) {
        const keep = garments.filter(([id]) => touched.has(id)).at(-1) ?? garments.at(-1);
        for (const [id] of garments) if (id !== keep[0]) proposed.delete(id);
        warnings.push('Only one fitted top is worn; the latest requested top replaced the previous one.');
      }
      const helmets = [...proposed].filter(([,entry]) => entry.type === 'accessory' && entry.asset.headwear);
      if (helmets.length > 1) {
        const keep = helmets.filter(([id])=>touched.has(id)).at(-1) ?? helmets.at(-1);
        for (const [id] of helmets) if (id !== keep[0]) proposed.delete(id);
        warnings.push('Latest fitted headwear replaced the previous one.');
      }
      const nextActive = Object.hasOwn(response, 'activeActionId') ? response.activeActionId :
        latestAnimation ?? (proposed.has(activeId) ? activeId : null);
      if (nextActive !== null && proposed.get(nextActive)?.type !== 'animation') {
        throw new Error('The selected action is missing or is not an animation.');
      }
      checkBudget(proposed, nextActive, limits, nextCharacter);

      const staged = [];
      let replacement;
      try {
        if (rebuild) replacement = stageCharacter(nextCharacter);
        for (const [id, entry] of proposed) {
          if (entry.type !== 'accessory' || (!rebuild && entry === entries.get(id))) continue;
          let handle;
          try { handle = (replacement?.buildAccessory ?? buildAccessory)(entry.asset); }
          catch (error) {
            if (!rebuild || touched.has(id)) throw error;
            proposed.delete(id);
            warnings.push(entry.asset.name + ': could not be fitted to the changed body; removed.');
            continue;
          }
          proposed.set(id, {...entry, handle});
          staged.push(handle);
          warnings.push(...(handle.warnings ?? []).map(message => entry.asset.name + ': ' + message));
        }
        for (const handle of staged) handle.attach();
        if (rebuild || nextActive !== activeId || proposed.get(nextActive) !== entries.get(activeId)) {
          (replacement?.selectAnimation ?? selectAnimation)(proposed.get(nextActive)?.asset ?? null);
        }
      } catch (error) {
        for (const handle of staged) handle.dispose();
        replacement?.dispose();
        throw error;
      }

      for (const [id, entry] of entries) {
        if (proposed.get(id) !== entry) entry.handle?.dispose();
        if (!proposed.has(id) && entry.type === 'animation') stopAnimation?.(id);
      }
      replacement?.commit();
      character = nextCharacter;
      entries = proposed;
      activeId = nextActive;
      return warnings;
    },
    reset() {
      selectAnimation(null);
      for (const entry of entries.values()) entry.handle?.dispose();
      entries.clear();
      activeId = null;
      if (stageCharacter) {
        character=defaultCharacter();
        stageCharacter(character).commit();
      }
    },
  };
}
