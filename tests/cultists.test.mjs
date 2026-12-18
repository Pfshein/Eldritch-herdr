import test from "node:test";
import assert from "node:assert/strict";
import { assignSlots, pageCount, visibleAgents } from "../mods/eldritch-shore/model.js";
import { actorBoxes, viewFrame, zones } from "../mods/eldritch-shore/world.js";

const capacity = {idle:10, working:10, blocked:20, done:10, error:10};
const full = Object.entries(capacity).flatMap(([status, length]) =>
  Array.from({length}, (_, i) => ({address: status + i, status})));
const frame = {x:0, y:0, scale:1};
const slots = assignSlots(full, zones);

function layout(agents, seats, view = frame, page = 0) {
  return actorBoxes(visibleAgents(agents, seats, zones, page), seats, view);
}

test("each cultist keeps the original solo sprite size at every occupancy", () => {
  const sizes = {idle:[51,102], working:[155,163], blocked:[104,110], done:[98,120], error:[110,110]};
  for (const status of Object.keys(capacity)) {
    const group = full.filter(a => a.status === status);
    for (let n = 1; n <= group.length; n++) {
      const shown = layout(group.slice(0,n), slots);
      assert.equal(shown.length, n);
      for (const {box:{sprite}} of shown) {
        assert.deepEqual([sprite.w, sprite.h], sizes[status], status + " × " + n);
      }
    }
  }
});

test("fractional zoom gives every slot at a station identical pixel dimensions", () => {
  for (const view of [viewFrame(850,450), viewFrame(1536,870), viewFrame(2560,640)]) {
    const sizes = new Map();
    for (const {agent,box:{sprite}} of layout(full, slots, view)) {
      const size = [sprite.w, sprite.h];
      if (!sizes.has(agent.status)) sizes.set(agent.status, size);
      assert.deepEqual(size, sizes.get(agent.status), agent.status);
    }
  }
});

test("all 60 click targets stay separate after rounding to screen pixels", () => {
  for (const view of [frame, viewFrame(800,301), viewFrame(1536,870), viewFrame(2560,640)]) {
    const bodies = layout(full, slots, view);
    assert.equal(bodies.length, 60);
    for (const [i, {agent,box:a}] of bodies.entries()) {
      assert.ok(a.w > 0 && a.h > 0);
      for (const {agent:other,box:b} of bodies.slice(i+1)) {
        assert.ok(a.x+a.w <= b.x || b.x+b.w <= a.x || a.y+a.h <= b.y || b.y+b.h <= a.y,
          agent.address + " overlaps " + other.address);
      }
    }
  }
});

test("a rear prisoner keeps their seat and regains the full target when the front clears", () => {
  const rear = layout(full, slots).find(({agent}) => agent.address === "blocked11");
  const remaining = [rear.agent];
  const [solo] = layout(remaining, assignSlots(remaining, zones, slots));
  assert.deepEqual(solo.box.sprite, rear.box.sprite);
  assert.ok(solo.box.h > rear.box.h);
  assert.equal(solo.box.h, 104);
});

test("overflow uses a new page at the same scale", () => {
  const more = full.concat({address:"working10",status:"working"}, {address:"blocked20",status:"blocked"});
  const seats = assignSlots(more, zones, slots);
  assert.equal(pageCount(seats, zones), 2);
  assert.deepEqual(layout(more, seats), layout(full, slots));
  const next = layout(more, seats, frame, 1);
  assert.equal(next.length, 2);
  for (const {agent,box} of next) {
    const first = layout(full, slots).find(b => b.agent.status === agent.status && slots[b.agent.address].index === 0);
    assert.deepEqual([box.sprite.w,box.sprite.h], [first.box.sprite.w,first.box.sprite.h]);
  }
});
