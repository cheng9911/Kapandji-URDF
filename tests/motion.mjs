import assert from "node:assert/strict";
import { pose, trajectory, score, toCSV } from "../static/motion.js";
const m = {
  home: [0, 0.1],
  joints: [
    { name: "one", lower: -1, upper: 1, velocity: 1 },
    { name: "two", lower: 0, upper: 2, velocity: 2 },
  ],
};
const r = { k: 1, via: [0.5, 1.1], end: [0.75, 1.6], gap: 0.03 };
const settings = {
  hz: 50,
  duration: 1,
  unit: "rad",
  cycle: true,
  channels: [
    { index: 0, sign: -1, offset: 90, order: 2 },
    { index: 1, sign: 1, offset: 0, order: 1 },
  ],
};
assert.deepEqual(pose(m, r, 0.5), r.via);
assert.equal(score([{ k: 0, gap: null }, r, { k: 2, gap: 2 }], 1), 1);
const d = trajectory(m, [r, r], settings);
assert.ok(d.one_way_s >= 1.5);
assert.deepEqual(d.columns, ["time_s", "level", "two", "one"]);
assert.deepEqual(d.samples.at(-1).slice(2), d.samples[0].slice(2));
assert.equal(d.samples[0][3], Math.PI / 2);
assert.equal(d.samples.length, d.one_way_s * 50 * 4 + 1);
assert.ok(toCSV(d).includes("one_rad"));
for (let i = 1; i < d.samples.length; i++) {
  assert.ok(Math.abs(d.samples[i][0] - d.samples[i - 1][0] - 0.02) < 1e-8);
  assert.ok(Math.abs(d.samples[i][3] - d.samples[i - 1][3]) <= 0.02000001);
}
assert.throws(() => trajectory(m, [r], { ...settings, hz: 0 }));
assert.throws(() =>
  trajectory(m, [r], {
    ...settings,
    channels: [settings.channels[0], settings.channels[0]],
  }),
);
