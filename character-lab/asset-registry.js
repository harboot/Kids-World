import { repairGeometry } from './geometry-repair.js';
import { actionDuration } from './animation-engine.js';
import { validateAiResponse } from './ai-response-validator.js';
import { inspectGeometry, validateAnimation } from './validator.js';

const encoder = new TextEncoder();

function contextFor(entries, activeActionId) {
  const context = { accessories: [], animations: [], activeActionId };
  for (const { type, asset } of entries.values()) {
    (type === 'accessory' ? context.accessories : context.animations).push(asset);
  }
  return context;
}

function checkBudget(entries, activeId, limits) {
  const totals = { accessories: 0, animations: 0, nodes: 0, triangles: 0, keyframes: 0 };
  for (const { cost } of entries.values()) {
    for (const [key, value] of Object.entries(cost)) totals[key] += value;
  }
  for (const [key, value] of Object.entries(totals)) {
    if (value > limits[key]) throw new Error(`Session limit exceeded for ${key}.`);
  }
  if (encoder.encode(JSON.stringify(contextFor(entries, activeId))).length > limits.contextBytes) {
    throw new Error('Session context is too large.');
  }
}

export function createAssetRegistry({ spec, limits, defaultActionId, buildAccessory, selectAnimation, stopAnimation }) {
  let entries = new Map();
  let activeId = null;

  return {
    context() { return structuredClone(contextFor(entries, activeId)); },
    export(id) {
      const entry = entries.get(id);
      if (!entry) return null;
      return { filename: entry.asset.id + '.json', json: JSON.stringify(entry.asset, null, 2) + '\n' };
    },
    delete(id) {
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
      for (const { operation, type, targetId, asset: definition } of response.operations) {
        const id = operation === 'add' ? definition.id : targetId;
        if (touched.has(id) || id === defaultActionId) {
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
      const nextActive = Object.hasOwn(response, 'activeActionId') ? response.activeActionId :
        latestAnimation ?? (proposed.has(activeId) ? activeId : null);
      if (nextActive !== null && proposed.get(nextActive)?.type !== 'animation') {
        throw new Error('The selected action is missing or is not an animation.');
      }
      checkBudget(proposed, nextActive, limits);

      const staged = [];
      try {
        for (const [id, entry] of proposed) {
          if (entry.type !== 'accessory' || entry === entries.get(id)) continue;
          entry.handle = buildAccessory(entry.asset);
          staged.push(entry.handle);
          warnings.push(...(entry.handle.warnings ?? []).map(message => entry.asset.name + ': ' + message));
        }
        for (const handle of staged) handle.attach();
        if (nextActive !== activeId || proposed.get(nextActive) !== entries.get(activeId)) {
          selectAnimation(proposed.get(nextActive)?.asset ?? null);
        }
      } catch (error) {
        for (const handle of staged) handle.dispose();
        throw error;
      }

      for (const [id, entry] of entries) {
        if (proposed.get(id) !== entry) entry.handle?.dispose();
        if (!proposed.has(id) && entry.type === 'animation') stopAnimation?.(id);
      }
      entries = proposed;
      activeId = nextActive;
      return warnings;
    },
    reset() {
      selectAnimation(null);
      for (const entry of entries.values()) entry.handle?.dispose();
      entries.clear();
      activeId = null;
    },
  };
}
