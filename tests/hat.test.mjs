import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hatBox, showNewYearHat } from "../mods/eldritch-shore/tide.js";
import { compactFrame, deepLayer, project, viewFrame } from "../mods/eldritch-shore/world.js";

const layout = JSON.parse(readFileSync(new URL("../layouts/eldritch-shore.json", import.meta.url), "utf8"));
const option = layout.options.new_year_hat;

test("Auto covers December 15 through January 14 on the local calendar", () => {
  assert.equal(option.default, "auto");
  for (const year of [2026, 2027, 2028]) {
    const auto = date => showNewYearHat(option.default, date);
    assert.equal(auto(new Date(year,11,14,23,59,59)), false);
    assert.equal(auto(new Date(year,11,15,0,0)), true);
    assert.equal(auto(new Date(year+1,0,1)), true);
    assert.equal(auto(new Date(year+1,0,14,23,59,59)), true);
    assert.equal(auto(new Date(year+1,0,15,0,0)), false);
  }
});

test("Always and Off override the season", () => {
  assert.deepEqual(option.choices.map(c => c.value), ["auto", "always", "off"]);
  for (const date of [new Date(2026,11,31), new Date(2027,5,10)]) {
    assert.equal(showNewYearHat("off",date), false);
    assert.equal(showNewYearHat("always",date), true);
  }
  // Old layouts without a control keep their original appearance.
  assert.equal(showNewYearHat(undefined,new Date(2026,11,31)), false);
});

test("the hat stays on the crown in compact, normal and wide views", () => {
  for (const [width, height] of [[640,96],[1280,298],[720,301],[1536,870],[2560,500]]) {
    const frame = height <= 300 ? compactFrame(width,height) : viewFrame(width,height);
    const head = project(deepLayer, frame);
    const hat = hatBox(head);
    assert.ok(hat.x >= 0 && hat.x + hat.w <= width);
    assert.ok(hat.y >= 0 && hat.y + hat.h < head.y + head.h * 0.4);
    // The hem occupies the left 80% of the sprite, the pompom hangs to the right.
    assert.ok(Math.abs(hat.x + hat.w * 0.4 - (head.x + head.w / 2)) < 2);
  }
});
