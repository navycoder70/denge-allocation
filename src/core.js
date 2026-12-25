export const version = "denge-lgb-1.0";
export const cities = [
  "İstanbul",
  "Ankara",
  "İzmir",
  "Bursa",
  "Antalya",
  "Adana",
  "Samsun",
  "Trabzon",
  "Erzurum",
  "Gaziantep",
  "Diyarbakır",
  "Van",
];
export const products = ["Mont", "Tişört"].flatMap((p) =>
  ["Lacivert", "Krem"].flatMap((c) =>
    ["M", "L"].map((s) => [p, c, s].join(" / ")),
  ),
);
export function predict(trees, features) {
  let score = 0;
  for (let t of trees) {
    while (Array.isArray(t)) t = t[features[t[0]] <= t[1] ? 2 : 3];
    score += t;
  }
  return score;
}
function validate(ok, msg) {
  if (!ok) throw new RangeError(msg);
}
export function solve(
  trees,
  { week = 1, budget = 40000, minimum = 3, transfer = true, stock = [] } = {},
  {
    lookup = null,
    oracle = false,
    capacityPct = 100,
    demandPct = 0,
    promoPct = 0,
    seasonShift = 0,
  } = {},
) {
  validate(
    Number.isInteger(week) &&
      week >= 1 &&
      week <= 52 &&
      Number.isInteger(budget) &&
      budget >= 0 &&
      budget <= 150000 &&
      Number.isInteger(minimum) &&
      minimum >= 0 &&
      minimum <= 6 &&
      typeof transfer === "boolean",
    "Hafta 1–52, depo 0–150000, teşhir 0–6 olmalı.",
  );
  validate(
    Array.isArray(stock) && stock.length <= 4000,
    "En fazla 4000 satır yükleyin.",
  );
  const overrides = new Map();
  for (const row of stock) {
    validate(
      Array.isArray(row) && row.length === 3 && row.every(Number.isInteger),
      "Stok verisi geçersiz.",
    );
    const [store, sku, count] = row,
      key = (store - 1) * 8 + sku - 1;
    validate(
      store >= 1 &&
        store <= 500 &&
        sku >= 1 &&
        sku <= 8 &&
        count >= 0 &&
        count <= 500 &&
        !overrides.has(key),
      "Mağaza, SKU veya stok değeri geçersiz ya da satır tekrarlanıyor.",
    );
    overrides.set(key, count);
  }
  const season = Math.cos(((week - 1 + seasonShift) * 2 * Math.PI) / 52);
  let seed = 9871 * week;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const shops = [],
    rows = [],
    moves = [];
  let left = budget;
  for (let i = 0; i < 500; i++) {
    const traffic = 8 + ((i * 31) % 32),
      shop = {
        id: i + 1,
        city: cities[i % 12],
        capacity: Math.round(((260 + ((i * 47) % 160)) * capacityPct) / 100),
        used: 0,
        base: 0,
      };
    shops.push(shop);
    for (let j = 0; j < 8; j++) {
      const generated = Math.floor(rand() * 32);
      const start = overrides.get(i * 8 + j) ?? generated;
      const factor = (1 + demandPct / 100) * (1 + promoPct / 100);
      const mu =
        traffic * (1 + (j < 4 ? 0.55 : -0.55) * season) * (j % 2 ? 0.85 : 1.15);
      const demand = Math.round(mu * (0.78 + 0.44 * rand()) * factor);
      const forecast = oracle
        ? demand
        : Math.round(
            (lookup?.[i * 8 + j] ?? predict(trees, [traffic, j, season])) *
              factor,
          );
      const qty = Math.max(0, minimum - start);
      shop.used += start + qty;
      left -= qty;
      rows.push({
        store: i + 1,
        sku: j + 1,
        start,
        forecast,
        demand,
        qty,
        equal: qty,
        net: 0,
      });
    }
    shop.base = shop.used;
    validate(
      shop.used <= shop.capacity,
      "Mağaza " + shop.id + " için kapasite aşılıyor.",
    );
  }
  validate(
    left >= 0,
    "Teşhir için en az " + (budget - left) + " adet gerekiyor.",
  );
  const gap = (r) => r.forecast - r.start - r.qty - r.net;
  // One warehouse unit reduces one unit of forecast shortfall up to demand.
  // With a shared pool and disjoint store caps any such feasible fill is optimal for fixed transfers.
  if (transfer) {
    const donors = new Map();
    for (const r of rows) {
      const k = ((r.store - 1) % 12) * 8 + r.sku;
      if (-gap(r) > 0 && r.start > minimum) {
        if (!donors.has(k)) donors.set(k, []);
        donors.get(k).push(r);
      }
    }
    for (const r of rows) {
      const shop = shops[r.store - 1],
        pool = donors.get(((r.store - 1) % 12) * 8 + r.sku);
      while (pool?.length && gap(r) > 0 && shop.used < shop.capacity) {
        const d = pool.at(-1),
          qty = Math.min(
            -gap(d),
            d.start + d.net - minimum,
            gap(r),
            shop.capacity - shop.used,
          );
        if (!qty) {
          pool.pop();
          continue;
        }
        d.net -= qty;
        r.net += qty;
        shops[d.store - 1].used -= qty;
        shop.used += qty;
        moves.push({ from: d.store, to: r.store, sku: r.sku, qty });
      }
    }
  }
  const priority = [...rows].sort((a, b) => gap(b) - gap(a));
  for (const r of priority) {
    const shop = shops[r.store - 1],
      add = Math.max(0, Math.min(gap(r), shop.capacity - shop.used, left));
    r.qty += add;
    shop.used += add;
    left -= add;
  }
  let remain = budget - left - rows.reduce((s, r) => s + r.equal, 0);
  while (remain > 0) {
    let before = remain;
    for (const r of rows) {
      const shop = shops[r.store - 1];
      if (shop.base < shop.capacity) {
        shop.base++;
        r.equal++;
        if (!--remain) break;
      }
    }
    if (remain === before) throw Error("capacity");
  }
  function score(group, base) {
    let missing = 0,
      excess = 0,
      sent = 0,
      demand = 0,
      empty = 0;
    for (const r of group) {
      const q = base ? r.equal : r.qty,
        delta = r.start + q + (base ? 0 : r.net) - r.demand;
      missing += Math.max(0, -delta);
      excess += Math.max(0, delta);
      sent += q;
      demand += r.demand;
      empty += +(delta < 0);
    }
    return { missing, excess, sent, demand, empty };
  }
  return {
    version,
    week,
    minimum,
    budget,
    transfer,
    plan: score(rows, false),
    baseline: score(rows, true),
    shops,
    rows,
    moves,
  };
}
