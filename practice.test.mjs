import assert from "node:assert/strict";
import { test } from "node:test";
const { allocate } = await import(
  process.env.SHOW_SOLUTION === "1" ? "./solution.mjs" : "./exercise.mjs"
);
const store = (id, stock, demand, capacity) =>
  Object.freeze({ id, stock, demand, capacity });
test("boş liste ve sıfır bütçe", () => {
  assert.deepEqual(allocate([], 0), []);
  assert.deepEqual(allocate([store(1, 1, 9, 10)], 0), [0]);
});
test("açığı kapasiteyle sınırla, gereksiz sevkiyat yapma", () => {
  assert.deepEqual(
    allocate([store(1, 2, 9, 4), store(2, 5, 3, 8)], 10),
    [2, 0],
  );
});
test("yüksek karşılanabilir açık önce gelir, girdi değişmez", () => {
  const shops = Object.freeze([store(1, 1, 7, 3), store(2, 0, 5, 7)]);
  assert.deepEqual(allocate(shops, 6), [1, 5]);
});
test("eşitlikte küçük mağaza numarası önce gelir", () => {
  assert.deepEqual(allocate([store(7, 0, 3, 4), store(2, 0, 3, 4)], 4), [1, 3]);
});
test("hatalı girdiyi reddet", () => {
  for (const items of [
    [store(1, 3, 4, 2)],
    [store(0, 0, 1, 1)],
    [store(1, -1, 2, 3)],
    [store(1, 0, 3, 4), store(1, 1, 4, 5)],
  ])
    assert.throws(() => allocate(items, 5), RangeError);
  for (const n of [-1, 0.5, NaN])
    assert.throws(() => allocate([], n), RangeError);
});
test("100 örnekte toplam sevkiyat mümkün olan en yüksek miktardır", () => {
  for (let i = 1; i <= 100; i++) {
    const shops = Array.from({ length: 7 }, (_, j) =>
      store(j + 1, (j + i) % 5, (i * 7 + j * 11) % 19, 7 + j),
    );
    const room = shops.map((s) =>
      Math.max(0, Math.min(s.demand, s.capacity) - s.stock),
    );
    const sent = allocate(shops, i);
    assert.equal(sent.length, shops.length);
    assert(sent.every((n, j) => Number.isInteger(n) && n >= 0 && n <= room[j]));
    assert.equal(
      sent.reduce((a, b) => a + b),
      Math.min(
        i,
        room.reduce((a, b) => a + b),
      ),
    );
  }
});
