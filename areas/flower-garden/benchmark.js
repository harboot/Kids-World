// The scene's existing interaction IDs supply the targets for this workload.
const feedingSpot = [-2.55, 0, 1.25];
const flowerSpot = [-2.6, 0, 2.65];
const potSpot = [4.2, 0, -.75];

export const rabbitHillScenarios = [
  { id: 'idle', title: 'Idle', durationMs: 8000, animate: false },
  { id: 'animation', title: 'Animal and environment animation', durationMs: 9000 },
  {
    id: 'feeding', title: 'Rabbit feeding', durationMs: 10_000,
    steps: [
      { at: 250, action: 'Grab carrot', run: api => api.grab('rabbit-carrot-1', [0, .15, 0]) },
      { at: 1000, action: 'Drop carrot near rabbit', run: api => api.drop(feedingSpot) },
      { at: 9500, action: 'Verify rabbit began eating', run: api => {
        const carrot = api.object('move-ground-carrot');
        return Boolean(carrot && carrot.scale.x < 1.79);
      } },
    ],
    tick(api, elapsed) {
      if (elapsed >= 250 && elapsed < 1000) api.dragToward(feedingSpot, (elapsed - 250) / 750);
    },
  },
  {
    id: 'apple-tree', title: 'Apple tree interaction', durationMs: 9000,
    steps: [
      // A carrot still on the ground can block the apple's landing zone.
      { at: 0, action: 'Restore apple landing area', run: api => api.reset({ measure: false }) },
      { at: 250, action: 'Shake apple tree', run: api =>
        api.tap('hill-apple-tree', [0, 1, 0]) || api.tap('hill-apple-tree', [0, 3.2, 0]) },
    ],
  },
  {
    id: 'drag-drop', title: 'Drag and drop objects', durationMs: 8000,
    steps: [
      { at: 250, action: 'Grab pink flower pot', run: api => api.grab('decor-flower-pot', [0, .28, 0]) },
      { at: 2500, action: 'Place pink flower pot', run: api => api.drop(flowerSpot) },
      { at: 3250, action: 'Grab yellow flower pot', run: api => api.grab('decor-yellow-pot', [0, .3, 0]) },
      { at: 6000, action: 'Place yellow flower pot', run: api => api.drop(potSpot) },
    ],
    tick(api, elapsed) {
      if (elapsed >= 250 && elapsed < 2500) api.dragToward(flowerSpot, (elapsed - 250) / 2250);
      if (elapsed >= 3250 && elapsed < 6000) api.dragToward(potSpot, (elapsed - 3250) / 2750);
    },
  },
  {
    id: 'zoom-pan', title: 'Maximum zoom and camera pan', durationMs: 8000,
    steps: [{ at: 0, action: 'Zoom in', run: api => api.zoom(.5, .5) }],
    tick(api, elapsed, ms) {
      const horizontal = Math.cos(elapsed / 850);
      api.pan(horizontal * ms * .14, Math.sin(elapsed / 850) * ms * .055);
    },
  },
  {
    id: 'reset', title: 'Repeated scene reset', durationMs: 8000,
    steps: [0, 1500, 3000, 4500, 6000].map(at => ({
      at, action: 'Reset scene', run: api => api.reset(),
    })),
  },
];
