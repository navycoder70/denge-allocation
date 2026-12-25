export function allocate(shops, budget) {
  const seen = new Set();
  if (!Number.isSafeInteger(budget) || budget < 0)
    throw new RangeError("budget");
  const ranked = shops
    .map(({ id, stock, demand, capacity }, index) => {
      if (
        ![id, stock, demand, capacity].every(
          (x) => Number.isSafeInteger(x) && x >= 0,
        ) ||
        id === 0 ||
        stock > capacity ||
        seen.has(id)
      )
        throw new RangeError("store");
      seen.add(id);
      return {
        id,
        index,
        gap: Math.max(0, Math.min(capacity, demand) - stock),
      };
    })
    .sort((a, b) => b.gap - a.gap || a.id - b.id);
  const sent = Array(shops.length).fill(0);
  for (const { index, gap } of ranked) {
    sent[index] = Math.min(budget, gap);
    budget -= sent[index];
  }
  return sent;
}
