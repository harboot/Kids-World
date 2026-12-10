// "Pay at the counter" step shared by the Little Town shops: the visitor walks to the front of a counter, holds a
// bill out and the bill travels to the register while a short pay animation plays. No money is counted.
//   const payment = createCounterPayment(THREE, scene, { engine, walker, counter, seconds: 1.8, offsets, bill });
//   payment.pay(visitor, { give, retry })
// `counter` is the station the pay action reserves ({object, footprint, available()}; a shop whose staff keep the
// real counter passes a virtual station that follows it). `offsets(footprint)` lists local standing spots in front of
// the counter (first is the best); `bill(out)` gives the world point the bill travels to (default the counter top);
// `onReceive(visitor)` is called once when the bill reaches the register.
// `pay` walks by the shortest route to any spot; when the counter is hidden, unreachable, or after 12 tries it just
// calls `give()` (the visitor leaves without paying). A busy counter calls `retry(seconds)`; call `pay` again then.
// The pay pose ('pay') is added by the shop's person builder; `visitor.tries` is used as the try counter.
export function createCounterPayment(THREE, scene, { engine, walker, counter, seconds = 1.8, offsets = defaultOffsets, bill: billPoint = null, onReceive = null }) {
  const bill = new THREE.Mesh(new THREE.BoxGeometry(.16, .012, .09), new THREE.MeshStandardMaterial({ color: 0x76a85a, flatShading: true }));
  bill.name = 'Payment bill';
  bill.visible = false;
  scene.add(bill);
  const hand = new THREE.Vector3(), billTo = new THREE.Vector3();
  const standingSpots = (list = offsets(counter.footprint)) => list.map(([x, z]) => new THREE.Vector3(x, 0, z).applyQuaternion(counter.object.quaternion).add(counter.object.position));
  // The visitor holds a bill out to the cashier: it travels from the hand to the counter top.
  function showBill(visitor, activity) {
    const t = activity.time / activity.seconds;
    bill.visible = t > .25 && t < .8;
    // The bill reaches the register: shops hook a cashier reaction or a coin sound here (once per payment).
    if (t >= .6 && !activity.received) { activity.received = true; onReceive?.(visitor); }
    if (!bill.visible) return;
    const { root } = visitor.actor;
    hand.set(0, 1.05, .32).applyAxisAngle(THREE.Object3D.DEFAULT_UP, root.rotation.y).add(root.position);
    if (billPoint) billPoint(billTo); else billTo.copy(counter.object.position).setY(.99);
    bill.position.lerpVectors(hand, billTo, Math.min(1, (t - .25) / .35));
    bill.rotation.y = root.rotation.y;
  }
  return {
    bill, spots: standingSpots, offsets: () => offsets(counter.footprint),
    pay(visitor, { give, retry }) {
      visitor.tries++;
      const route = counter.object.visible && visitor.tries <= 12 ? walker.routeTo(visitor, standingSpots()) : null;
      if (!route) return give();
      const offset = offsets(counter.footprint)[route.index];
      walker.walkPath(visitor, route.points, () => {
        const started = engine.requestAction(counter, {
          kind: 'pay', names: [visitor.actor.name], approaches: [offset], faceStation: true, seconds, manual: true,
          onUpdate: activity => showBill(visitor, activity),
          onFinish: () => { bill.visible = false; give(); },
        }, visitor.actor.name);
        if (!started) retry(.6);
      });
    },
    reset() { bill.visible = false; },
  };
}
function defaultOffsets({ halfZ }) { const z = halfZ + .55; return [[0, z], [-.45, z], [.45, z], [0, z + .5]]; }
