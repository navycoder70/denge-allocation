import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
import service from "./worker/index.js";
const db = new DatabaseSync(":memory:");
for (const f of readdirSync("drizzle")
  .filter((f) => f.endsWith(".sql"))
  .sort())
  db.exec(readFileSync("drizzle/" + f, "utf8"));
const DB = {
  prepare(sql) {
    const stmt = db.prepare(sql);
    return {
      bind(...args) {
        return () => ({
          meta: { last_row_id: stmt.run(...args).lastInsertRowid },
        });
      },
      first: () => stmt.get(),
      all: () => ({ results: stmt.all() }),
    };
  },
  batch(tasks) {
    return tasks.map((f) => f());
  },
};
async function call(path, data, status = 200) {
  const response = await service.fetch(
    new Request(
      "https://example.com/api/" + path,
      data
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          }
        : {},
    ),
    { DB },
  );
  assert.equal(response.status, status);
  return response.json();
}
assert.equal((await call("health")).runs, 0);
await call("plan", { week: 53 }, 400);
const plan = await call("plan", { week: 25, stock: [[1, 1, 7]] });
assert.equal(plan.rows[0].start, 7);
assert.equal((await call("metrics")).recent[0].id, plan.trace);
assert.equal((await call("health")).runs, 1);
assert.equal((await call("benchmark")).length, 52);

const params = {
  week: 10,
  budget: 40000,
  minimum: 3,
  transfer: true,
  method: "seasonal",
  capacityPct: 100,
  promoPct: 0,
  demandPct: 0,
  seasonShift: 0,
  cost: 2,
};
const a = await call("scenario", params);
assert.equal(a.expense, 2 * a.moves);
assert.equal(
  a.demand,
  (await call("scenario", { ...params, method: "mean" })).demand,
);
await call("scenario", { ...params, minimum: 8 }, 400);
assert.equal((await call("ablation")).results.length, 52);
