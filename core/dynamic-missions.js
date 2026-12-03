// One replayable incident per visit. Each definition owns its scenario data and
// visual reset, while this controller owns dispatch, progress and completion.
export function createDynamicMissions(definitions, { random = Math.random, onFinish = () => {} } = {}) {
  const completed = new Set();
  const lastPoint = new Map();
  const rows = definitions.map(({ id, title, total }) => ({ id, title, total, current: 0, complete: false }));
  const byId = new Map(definitions.map((definition, index) => [definition.id, { definition, row: rows[index] }]));
  let active = null;

  function start(id) {
    const entry = byId.get(id);
    if (active || !entry) return false;
    const { definition, row } = entry;
    const choices = definition.points.filter(point => point !== lastPoint.get(id));
    const point = choices.length ? choices[Math.floor(random() * choices.length)] : definition.points[0];
    lastPoint.set(id, point);
    row.current = 0;
    row.complete = false;
    active = { id, definition, row, point, phase: 'respond' };
    definition.begin(active);
    return true;
  }

  function advance(phase) {
    if (!active) return;
    active.phase = phase;
    active.row.current = Math.min(active.row.current + 1, active.row.total - 1);
  }

  function finish() {
    if (!active) return;
    const { id, definition, row } = active;
    active = null;
    completed.add(id);
    row.current = row.total;
    row.complete = true;
    definition.clear();
    onFinish(id, completed.size === rows.length);
  }

  function reset() {
    if (active) {
      const { id, definition, row } = active;
      active = null;
      definition.clear();
      row.complete = completed.has(id);
      row.current = row.complete ? row.total : 0;
    }
  }

  return { rows, start, advance, finish, reset, get active() { return active; } };
}
