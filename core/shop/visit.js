// Shared play loop for the Little Town shops: an OPEN/CLOSED sign, one active visitor at a
// time and a data-driven visit (arrive, request, serve, finish, leave, tidy). It holds
// rules and state only; scenes drive NPCs, bubbles and animation from its events.
//
// Made for ages 3-4: nothing here has a timer, a penalty or a score. A request waits for as
// long as the child needs, and a wrong tap is simply ignored.
//
// Config:
//   requests  [{id, bubble, phases: {arrive|request|serve|finish|leave|tidy: [step]}}]
//             Visitors take the requests in order and repeat.
//   defaults  {phases} used for every phase a request does not define itself, so shops
//             only list what differs (for example a cheese burger's serve steps).
//   required  ids of furniture that must be placed before the sign can be flipped to OPEN.
//   onEvent   optional listener, same as subscribe().
// Step: {id, action: 'auto' | 'tap' | 'drag' | 'choose', target?, item?, choices?, expect?, bubble?}
//   auto    completed by the scene with complete(id) once its animation ends (walking in,
//           leaving, cleaning animation). Never advanced by a tap.
//   tap     input('tap', {target})
//   drag    input('drag', {target, item}); target is where the item is dropped
//   choose  input('choose', {target, choice}); choice must be in `choices` (and equal to
//           `expect` when given); the pick is stored in visit.choices[step.id].
//   bubble  picture id shown over the visitor; undefined keeps the request's picture during
//           request and serve and hides it otherwise; null always hides it.
// Events: {type: 'sign', open} | 'visitor' {request} | 'phase' {phase} | 'step' {step}
//         'visit-complete' {request, count} | 'closed'
export const VISIT_PHASES = ['arrive', 'request', 'serve', 'finish', 'leave', 'tidy'];
const ACTIONS = ['auto', 'tap', 'drag', 'choose'];

function normalize(config) {
  const { requests, defaults = {}, required = [] } = config ?? {};
  if (!Array.isArray(requests) || !requests.length) throw new TypeError('A shop needs at least one request');
  const ids = new Set();
  const fix = (steps, where) => {
    if (steps === undefined) return undefined;
    if (!Array.isArray(steps)) throw new TypeError(`Steps of ${where} must be a list`);
    return steps.map(step => {
      if (!step?.id || !ACTIONS.includes(step.action)) throw new TypeError(`Invalid step in ${where}`);
      if (step.action === 'choose' && !step.choices?.length) throw new TypeError(`Step ${step.id} needs choices`);
      if (step.action === 'choose' && step.expect !== undefined && !step.choices.includes(step.expect)) throw new TypeError(`Step ${step.id} expects an unknown choice`);
      if (step.action !== 'auto' && step.action !== 'choose' && step.target === undefined) throw new TypeError(`Step ${step.id} needs a target`);
      return { ...step };
    });
  };
  const phasesOf = (phases = {}, where) => {
    for (const key of Object.keys(phases)) if (!VISIT_PHASES.includes(key)) throw new TypeError(`Unknown phase ${key} in ${where}`);
    return Object.fromEntries(Object.entries(phases).map(([key, steps]) => [key, fix(steps, `${where}.${key}`)]));
  };
  const base = phasesOf(defaults.phases, 'defaults');
  const list = requests.map(request => {
    if (!request?.id || ids.has(request.id)) throw new TypeError('Requests need unique ids');
    ids.add(request.id);
    const own = phasesOf(request.phases, request.id);
    const phases = {};
    for (const phase of VISIT_PHASES) phases[phase] = own[phase] ?? base[phase] ?? [];
    const stepIds = new Set();
    for (const phase of VISIT_PHASES) for (const step of phases[phase]) {
      if (stepIds.has(step.id)) throw new TypeError(`Duplicate step ${step.id} in ${request.id}`);
      stepIds.add(step.id);
    }
    if (!VISIT_PHASES.some(phase => phases[phase].length)) throw new TypeError(`Request ${request.id} has no steps`);
    return { id: request.id, bubble: request.bubble ?? null, phases };
  });
  return { requests: list, required: [...new Set(required)] };
}

export function createShopVisit(config) {
  const { requests, required } = normalize(config);
  const listeners = new Set(config.onEvent ? [config.onEvent] : []);
  let isOpen = false, closing = false, order = 0, count = 0;
  let placed = new Set();
  let visit = null; // {request: index, phase, step, choices}

  const emit = event => { for (const fn of listeners) fn(event); };
  const requestOf = v => requests[v.request];
  const stepOf = v => v && requestOf(v).phases[v.phase][v.step] || null;
  const missing = () => required.filter(id => !placed.has(id));

  // Moves to the first existing step at or after (phase, step); null when the visit is over.
  function seek(v, phase, step) {
    let p = VISIT_PHASES.indexOf(phase), s = step;
    while (p < VISIT_PHASES.length) {
      if (s < requestOf(v).phases[VISIT_PHASES[p]].length) return { phase: VISIT_PHASES[p], step: s };
      p++; s = 0;
    }
    return null;
  }
  function enter(position, previousPhase) {
    visit.phase = position.phase; visit.step = position.step;
    if (position.phase !== previousPhase) emit({ type: 'phase', phase: position.phase, request: requestOf(visit).id });
    emit({ type: 'step', step: stepOf(visit), phase: visit.phase });
  }
  function startVisit() {
    const index = order++ % requests.length;
    visit = { request: index, phase: 'arrive', step: 0, choices: {} };
    emit({ type: 'visitor', request: requests[index].id });
    const position = seek(visit, 'arrive', 0);
    enter(position, null);
  }
  function finishVisit() {
    const request = requestOf(visit).id;
    visit = null; count++;
    emit({ type: 'visit-complete', request, count });
    if (isOpen && !closing) startVisit();
    else if (closing) { closing = false; isOpen = false; emit({ type: 'closed' }); }
  }
  function advance() {
    const previous = visit.phase;
    const position = seek(visit, visit.phase, visit.step + 1);
    if (!position) return finishVisit();
    enter(position, previous);
  }

  const api = {
    get isOpen() { return isOpen; },
    get closing() { return closing; },
    get phase() { return visit ? visit.phase : null; },
    get active() { return !!visit; },
    get visitCount() { return count; },
    get requestId() { return visit ? requestOf(visit).id : null; },
    get choices() { return visit ? { ...visit.choices } : {}; },
    get required() { return [...required]; },
    missing,
    step: () => stepOf(visit),
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },

    // Furniture placement feeds the OPEN rule. Removing a required piece while open is
    // allowed only because scenes block moves while a visit runs (see canDecorate).
    setPlaced(id, value = true) { if (value) placed.add(id); else placed.delete(id); },
    isPlaced: id => placed.has(id),

    // Flip the sign to OPEN. Fails with the list of missing furniture so the hand guide
    // can show the first one; decoration can continue afterwards.
    open() {
      if (isOpen) {
        if (closing) { closing = false; emit({ type: 'sign', open: true }); }
        return { ok: true, missing: [] };
      }
      const lacking = missing();
      if (lacking.length) return { ok: false, missing: lacking };
      isOpen = true; closing = false;
      emit({ type: 'sign', open: true });
      if (!visit) startVisit();
      return { ok: true, missing: [] };
    },
    // Flip to CLOSED. A running visit is allowed to finish first.
    close() {
      if (!isOpen) return { ok: true, finishing: false };
      emit({ type: 'sign', open: false });
      if (visit) { closing = true; return { ok: true, finishing: true }; }
      isOpen = false;
      emit({ type: 'closed' });
      return { ok: true, finishing: false };
    },
    // Furniture can be moved and rotated only while the shop is closed and idle.
    canDecorate: () => !isOpen && !visit,

    // Picture shown over the visitor's head, or null.
    bubble() {
      const step = stepOf(visit);
      if (!step) return null;
      if (step.bubble !== undefined) return step.bubble;
      return visit.phase === 'request' || visit.phase === 'serve' ? requestOf(visit).bubble : null;
    },

    // Player input. Returns {ok: true, step, phase} when it matches the current step;
    // otherwise {ok: false, reason}; nothing changes and nothing is penalised.
    input(action, { target, item, choice } = {}) {
      const step = stepOf(visit);
      if (!step) return { ok: false, reason: 'no-visit' };
      if (step.action === 'auto' || step.action !== action) return { ok: false, reason: 'wrong-action' };
      if (step.target !== undefined && step.target !== target) return { ok: false, reason: 'wrong-target' };
      if (step.item !== undefined && step.item !== item) return { ok: false, reason: 'wrong-item' };
      if (action === 'choose') {
        if (!step.choices.includes(choice) || (step.expect !== undefined && step.expect !== choice)) return { ok: false, reason: 'wrong-choice' };
        visit.choices[step.id] = choice;
      }
      const done = { ok: true, step, phase: visit.phase };
      advance();
      return done;
    },
    // The scene reports that an automatic step (walk in, leave, cleaning animation) ended.
    complete(stepId) {
      const step = stepOf(visit);
      if (!step || step.action !== 'auto' || step.id !== stepId) return { ok: false, reason: 'wrong-step' };
      const done = { ok: true, step, phase: visit.phase };
      advance();
      return done;
    },

    // The single next action the hand guide should point at, or null (nothing to do yet:
    // the scene is animating, or no hint applies).
    nextAction() {
      if (!visit) {
        if (isOpen) return null;
        const lacking = missing();
        return lacking.length ? { kind: 'place', id: lacking[0] } : { kind: 'sign', to: 'open' };
      }
      const step = stepOf(visit);
      if (step.action === 'auto') return null;
      const hint = { kind: 'step', phase: visit.phase, id: step.id, action: step.action, target: step.target };
      if (step.item !== undefined) hint.item = step.item;
      if (step.action === 'choose') hint.choice = step.expect ?? step.choices[0];
      return hint;
    },

    reset() { isOpen = false; closing = false; order = 0; count = 0; visit = null; placed = new Set(); },
    captureState() {
      return {
        open: isOpen, closing, order, count, placed: [...placed],
        visit: visit && { request: requestOf(visit).id, phase: visit.phase, step: visit.step, choices: { ...visit.choices } },
      };
    },
    // Unknown or stale data (for example a request removed in a newer version) falls back
    // to a clean closed shop rather than throwing.
    restoreState(state) {
      api.reset();
      if (!state) return;
      placed = new Set((state.placed ?? []).filter(id => typeof id === 'string'));
      order = Number.isInteger(state.order) && state.order >= 0 ? state.order : 0;
      count = Number.isInteger(state.count) && state.count >= 0 ? state.count : 0;
      const saved = state.visit, index = saved ? requests.findIndex(r => r.id === saved.request) : -1;
      if (index >= 0 && VISIT_PHASES.includes(saved.phase) && requests[index].phases[saved.phase][saved.step]) {
        visit = { request: index, phase: saved.phase, step: saved.step, choices: { ...saved.choices } };
        isOpen = true; closing = !!state.closing;
      } else if (state.open) isOpen = true;
      if (isOpen && !visit && missing().length) isOpen = false;
      if (isOpen && !visit && !closing) startVisit();
    },
  };
  return api;
}
