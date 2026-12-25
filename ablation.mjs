import { solve } from "./src/core.js";
import fs from "node:fs";
import assert from "node:assert/strict";
const { trees } = JSON.parse(fs.readFileSync("trees.json"));
const history = JSON.parse(fs.readFileSync("history.json"));
const methods = [
  "equal",
  "mean",
  "seasonal",
  "lightgbm",
  "transfer",
  "oracle",
  "relaxed",
];
const results = [];
const scored = (rows) =>
  rows.reduce((s, r) => s + Math.max(0, r.demand - r.start - r.qty - r.net), 0);
for (const [week, equal, deployed, limit] of JSON.parse(
  fs.readFileSync("benchmark.json"),
)) {
  const reference = solve(trees, { week });
  assert.equal(reference.plan.missing, deployed);
  const scores = { week, limit, equal };
  for (const method of methods.slice(1, -1)) {
    const transfer = method === "transfer";
    const lookup =
      method === "mean"
        ? history.mean
        : method === "seasonal"
          ? history.seasonal[week - 1]
          : null;
    const r = solve(
      trees,
      { week, budget: limit, transfer },
      { lookup, oracle: method === "oracle" },
    );
    // Forecast methods can run out of predicted gaps. Spend the remaining common volume
    // in cyclic store/SKU order without using any held-out demand.
    let extra = limit - r.plan.sent;
    while (extra > 0) {
      const before = extra;
      for (const row of r.rows) {
        const shop = r.shops[row.store - 1];
        if (shop.used < shop.capacity) {
          shop.used++;
          row.qty++;
          if (--extra === 0) break;
        }
      }
      assert(extra < before);
    }
    assert.equal(
      r.rows.reduce((s, x) => s + x.qty, 0),
      limit,
    );
    assert(r.shops.every((s) => s.used <= s.capacity));
    scores[method] = scored(r.rows);
  }
  assert.equal(scores.transfer, deployed);
  assert(
    scores.oracle <=
      Math.min(scores.mean, scores.seasonal, scores.lightgbm, equal),
  );
  // Ideal pooled inventory and perfect demand information, ignoring SKU, location and capacity.
  scores.relaxed = Math.max(
    0,
    reference.plan.demand -
      reference.rows.reduce((s, r) => s + r.start, 0) -
      limit,
  );
  assert(scores.relaxed <= Math.min(scores.transfer, scores.oracle));
  results.push(scores);
}
const totals = Object.fromEntries(
  methods.map((k) => [k, results.reduce((s, r) => s + r[k], 0)]),
);
console.log(totals);
const test = solve(trees, { week: 5 }),
  override = solve(trees, { week: 5, stock: [[1, 1, 7]] });
assert.deepEqual(
  test.rows.map((x) => x.demand),
  override.rows.map((x) => x.demand),
);
assert.deepEqual(
  test.rows.slice(1).map((x) => x.start),
  override.rows.slice(1).map((x) => x.start),
);
fs.writeFileSync(
  "ablation.json",
  JSON.stringify({ totals, results }, null, 2) + "\n",
);
