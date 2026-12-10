// Service rules for a shop floor with several seated customers at once. Independent of any
// scene and of THREE: scenes feed it seats and time, and drive NPCs, bubbles and props from its
// events. (core/shop/visit.js is the one-visitor, step-by-step guide; this module is the open
// restaurant loop: many customers, picture requests, serving by dragging items to a table.)
//
// Made for ages 3-4: no score, money or penalty. The only clock is the random gap between
// arrivals and the short time a customer spends eating; a request waits as long as needed
// and a wrong delivery is simply refused (the scene returns the item to where it came from).
//
// Flow of one customer:
//   arrive() -> 'entering' (walking in) -> seated() -> 'waiting' with `want` (a request kind)
//   -> serve(table, kind) -> 'eating' for a few seconds -> trash appears on the table
//   -> next request ('waiting' again) or 'done' -> leave() -> 'leaving' -> gone().
//
// Config:
//   plans       [{id, weight, wants: [kind, ...]}] what a customer asks for, in order. The next
//               request comes only after the previous one was eaten.
//   kinds       {kind: {trash: kindOfTrash, eat: [minSeconds, maxSeconds]}}; `eat` is used when `consume` is not set.
//   consume     [min, max] seconds one customer spends consuming everything they ordered, drawn once on
//               arrival and shared equally between their items (so food then drink is not longer than food).
//   gap         [min, max] seconds between arrivals (random); the clock runs while customers are
//               inside, so visitors overlap or take turns depending on the draw.
//   maxInside   most customers inside at once.
//   available   kind => boolean; plans that need an unavailable kind are not drawn.
//   random      () => [0, 1)
// Events (onEvent / subscribe): {type: 'want', customer, kind} | 'serve' {customer, kind} |
//   'eating-end' {customer, kind} | 'trash' {trash} | 'trash-cleared' {trash} |
//   'done' {customer} | 'gone' {customer}
export const defaultKinds = {
  burger: { trash: 'wrapper', eat: [5, 8] },
  drink: { trash: 'cup', eat: [3, 5] },
};
export const defaultPlans = [
  { id: 'food', weight: 4, wants: ['burger'] },
  { id: 'drink', weight: 3, wants: ['drink'] },
  { id: 'food-then-drink', weight: 3, wants: ['burger', 'drink'] },
];

const between = (random, [min, max]) => min + (max - min) * random();

export function createServiceFloor({
  plans = defaultPlans, kinds = defaultKinds, consume = null, gap = [6, 14], firstGap = [1.5, 3], maxInside = 6,
  available = () => true, random = Math.random, onEvent,
} = {}) {
  if (!Array.isArray(plans) || !plans.length) throw new TypeError('A service floor needs plans');
  for (const plan of plans) {
    if (!plan?.id || !(plan.weight > 0) || !plan.wants?.length || !plan.wants.every(kind => kinds[kind])) throw new TypeError('Invalid plan');
  }
  const listeners = new Set(onEvent ? [onEvent] : []);
  const emit = event => { for (const fn of listeners) fn(event); };
  const customers = new Map();
  const trash = new Map();
  let countdown = between(random, firstGap), serial = 0, served = 0;

  const seatKey = (table, side) => `${table}:${side}`;
  const find = id => customers.get(id) ?? null;

  function drawPlan() {
    const options = plans.filter(plan => plan.wants.every(available));
    if (!options.length) return null;
    let roll = random() * options.reduce((sum, plan) => sum + plan.weight, 0);
    for (const plan of options) if ((roll -= plan.weight) < 0) return plan;
    return options[options.length - 1];
  }
  function ask(customer) {
    customer.want = customer.plan.wants[customer.stage] ?? null;
    if (customer.want) { customer.state = 'waiting'; customer.waited = 0; emit({ type: 'want', customer, kind: customer.want }); }
  }
  function finishEating(customer) {
    const kind = customer.eatingKind;
    customer.eatingKind = null;
    const dish = { id: `${seatKey(customer.table, customer.side)}:${kinds[kind].trash}`, table: customer.table, side: customer.side, kind: kinds[kind].trash };
    trash.set(dish.id, dish);
    emit({ type: 'eating-end', customer, kind });
    emit({ type: 'trash', trash: dish });
    customer.stage++;
    if (customer.stage < customer.plan.wants.length) ask(customer);
    else { customer.state = 'done'; customer.want = null; emit({ type: 'done', customer }); }
  }

  const api = {
    get customers() { return [...customers.values()]; },
    get inside() { return customers.size; },
    get servedCount() { return served; },
    get trash() { return [...trash.values()]; },
    find,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },

    // True when the random gap has run out and there is room for one more customer.
    get arrivalDue() { return countdown <= 0 && customers.size < maxInside && drawable(); },
    occupied: (table, side) => [...customers.values()].some(c => c.table === table && c.side === side),
    // A table with trash on it stays unused until the player tidies it.
    dirty: table => [...trash.values()].some(t => t.table === table),

    // A new customer is on the way to the given seat. Returns null when nobody can come.
    arrive(visitor, { table, side }) {
      if (api.occupied(table, side) || customers.size >= maxInside) return null;
      const plan = drawPlan();
      if (!plan) return null;
      const customer = { id: ++serial, visitor, table, side, plan, consume: consume ? between(random, consume) : null, stage: 0, state: 'entering', want: null, eatingKind: null, eatLeft: 0, waited: 0 };
      customers.set(customer.id, customer);
      countdown = between(random, gap);
      return customer;
    },
    // The customer reached the chair and now asks for the first item.
    seated(id) {
      const customer = find(id);
      if (customer?.state === 'entering') ask(customer);
      return !!customer;
    },
    // Customers at this table that currently wait for `kind`, longest wait first.
    askers(table, kind) {
      return [...customers.values()].filter(c => c.table === table && c.state === 'waiting' && c.want === kind && !c.reserved)
        .sort((a, b) => b.waited - a.waited || a.id - b.id);
    },
    // Customers anywhere who wait for `kind` and have no item on its way yet, longest waiting first.
    askersAnywhere(kind) {
      return [...customers.values()].filter(c => c.state === 'waiting' && c.want === kind && !c.reserved)
        .sort((a, b) => b.waited - a.waited || a.id - b.id);
    },
    // An item is on its way to this customer (carried slowly); nobody else is served in its place.
    reserve(id, on = true) {
      const customer = find(id);
      if (customer) customer.reserved = on;
      return !!customer;
    },
    canServe: (table, kind) => api.askers(table, kind).length > 0,
    // An item of `kind` reached `table`. It satisfies one customer who asked for it; with two
    // hungry customers at the table either one will do. Returns the customer or null (refused).
    // With `id`, the customer the item was carried to (they must still be waiting for it).
    serve(table, kind, id) {
      const customer = id === undefined ? api.askers(table, kind)[0] : find(id);
      if (!customer || customer.table !== table || customer.state !== 'waiting' || customer.want !== kind) return null;
      customer.reserved = false;
      customer.state = 'eating';
      customer.want = null;
      customer.eatingKind = kind;
      customer.eatLeft = customer.consume !== null ? customer.consume / customer.plan.wants.length : between(random, kinds[kind].eat);
      served++;
      emit({ type: 'serve', customer, kind });
      return customer;
    },
    // Customer is ready to walk out (state 'done'), or must go now (table moved away).
    leave(id) {
      const customer = find(id);
      if (!customer || customer.state === 'leaving') return false;
      customer.state = 'leaving';
      customer.reserved = false;
      customer.want = null;
      customer.eatingKind = null;
      return true;
    },
    // The visitor has vanished outside; the seat is free again.
    gone(id) {
      const customer = find(id);
      if (!customer) return false;
      customers.delete(id);
      emit({ type: 'gone', customer });
      return true;
    },
    clearTrash(id) {
      const dish = trash.get(id);
      if (!dish) return false;
      trash.delete(id);
      emit({ type: 'trash-cleared', trash: dish });
      return true;
    },
    // Advances the arrival clock, waiting times and eating timers.
    update(dt) {
      countdown -= dt;
      for (const customer of customers.values()) {
        if (customer.state === 'waiting') customer.waited += dt;
        else if (customer.state === 'eating' && (customer.eatLeft -= dt) <= 0) finishEating(customer);
      }
    },
    // Customers that may still come in before the room is full.
    get freeSlots() { return maxInside - customers.size; },
    // Starts the first-arrival clock again (for example until the first chair is placed).
    restart() { countdown = between(random, firstGap); },
    reset() { customers.clear(); trash.clear(); countdown = between(random, firstGap); },
  };
  function drawable() { return plans.some(plan => plan.wants.every(available)); }
  return api;
}
