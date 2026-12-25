import fs from "node:fs";
import { solve, predict } from "./src/core.js";
import assert from "node:assert/strict";
const read = (f) => fs.readFileSync(f, "utf8");
const { trees, check } = JSON.parse(read("trees.json"));
check.forEach((v, i) =>
  assert(
    Math.abs(predict(trees, [8 + (((i >> 3) * 31) % 32), i % 8, 1]) - v) < 1e-5,
  ),
);
const benchmark = Array.from({ length: 52 }, (_, i) => {
  const r = solve(trees, { week: i + 1 });
  assert.equal(r.plan.sent, r.baseline.sent);
  assert(r.plan.sent <= r.budget);
  assert.equal(
    r.rows.reduce((s, x) => s + x.net, 0),
    0,
  );
  const used = Array(500).fill(0),
    net = Array(8).fill(0);
  for (const x of r.rows) {
    const final = x.start + x.qty + x.net;
    assert(final >= r.minimum);
    used[x.store - 1] += final;
    net[x.sku - 1] += x.net;
  }
  assert(net.every((v) => !v));
  r.shops.forEach((s, i) => assert(s.used === used[i] && s.used <= s.capacity));
  return [r.week, r.baseline.missing, r.plan.missing, r.plan.sent];
});
assert.throws(() => solve(trees, { week: 0 }));
assert.throws(() => solve(trees, { budget: 0 }));
assert.throws(() =>
  solve(trees, {
    stock: [
      [1, 1, 1],
      [1, 1, 2],
    ],
  }),
);
const total = (i) => benchmark.reduce((s, r) => s + r[i], 0);
console.log(
  "52 held-out weeks",
  total(1),
  total(2),
  100 * (1 - total(2) / total(1)),
);
fs.writeFileSync("benchmark.json", JSON.stringify(benchmark));
if (process.argv.includes("--test")) process.exit();
const html = read("src/index.html")
  .replace("/*css*/", () => read("src/style.css"))
  .replace("/*js*/", () => read("src/ui.js"));
fs.writeFileSync(
  "worker/index.js",
  [
    read("src/core.js"),
    "const trees=" +
      JSON.stringify(trees) +
      ",benchmark=" +
      JSON.stringify(benchmark) +
      ",past=" +
      read("history.json") +
      ",study=" +
      read("ablation.json") +
      ",html=" +
      JSON.stringify(html),
    read("src/worker.js"),
  ].join("\n"),
);
