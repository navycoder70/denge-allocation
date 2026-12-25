const $ = (s) => document.querySelector(s),
  fmt = (x) => x.toLocaleString("tr-TR", { maximumFractionDigits: 2 });
const products = ["Mont", "Tişört"].flatMap((p) =>
  ["Lacivert", "Krem"].flatMap((c) =>
    ["M", "L"].map((s) => [p, c, s].join(" / ")),
  ),
);
const grid = (head, rows) =>
  "<table><thead><tr>" +
  head
    .split(";")
    .map((t) => "<th>" + t + "</th>")
    .join("") +
  "</tr></thead><tbody>" +
  rows
    .map((r) => "<tr>" + r.map((t) => "<td>" + t + "</td>").join("") + "</tr>")
    .join("") +
  "</tbody></table>";
const tiles = (items) =>
  items
    .map(([t, v]) => "<div>" + t + "<strong>" + v + "</strong></div>")
    .join("");
const csv = (name, head, rows) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      ["\ufeff" + [head, ...rows.map((r) => r.join(";"))].join("\r\n")],
      { type: "text/csv;charset=utf-8" },
    ),
  );
  a.download = name + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
let data,
  city = "",
  lines = [],
  moves = [],
  timer;
products.forEach((p, i) => $("#sku").add(new Option(p, i + 1)));
const head =
  "Mağaza;Şehir;SKU;Ürün;Stok;Tahmin;Net transfer;Sevk;Test talebi;Açık";
function draw() {
  if (!data) return;
  lines = data.rows
    .filter(
      (r) =>
        (!city || data.shops[r.store - 1].city === city) &&
        (!$("#sku").value || r.sku === +$("#sku").value) &&
        (!$("#find").value || r.store === +$("#find").value) &&
        (!$("#moving").checked || r.net),
    )
    .map((r) => [
      r.store,
      data.shops[r.store - 1].city,
      r.sku,
      products[r.sku - 1],
      r.start,
      r.forecast,
      r.net,
      r.qty,
      r.demand,
      Math.max(0, r.demand - r.start - r.net - r.qty),
    ]);
  $("#table").innerHTML = grid(head, lines.slice(0, 100));
  $("#count").textContent =
    fmt(lines.length) +
    " sonuç · İlk 100 satır gösterilir. CSV, filtrelenen tüm satırları içerir.";
  $("#caption").textContent = city || "Tüm mağazalar";
  for (const b of document.querySelectorAll("#map button"))
    b.classList.toggle("on", b.textContent === city);
}
$(".filters").oninput = draw;
$("#all").onclick = () => {
  city = "";
  draw();
};
$("#sample").onclick = () =>
  csv("stok", "store;sku;stock", [
    [1, 1, 12],
    [2, 4, 25],
  ]);
$("#download").onclick = () => csv("plan", head, lines);
$("#exportMoves").onclick = () =>
  csv("transfer", "Kaynak;Hedef;SKU;Adet", moves);
const form = $("form");
let revision = 0;
function stale() {
  revision++;
  $("#result").hidden = true;
  $("#status").textContent = "Hesaplama bekliyor";
}
form.oninput = stale;
$("#file").onchange = stale;
async function plan() {
  const token = ++revision;
  $("#result").hidden = true;
  $("#error").textContent = "";
  $("#status").textContent = "Hesaplanıyor…";
  $(".primary").disabled = true;
  try {
    let stock = [];
    const f = $("#file").files[0];
    if (f) {
      if (f.size > 90000) throw Error("En fazla 90 KB yükleyin.");
      const rows = (await f.text()).trim().split(/\r?\n/);
      if (!/^store[,;]sku[,;]stock$/.test(rows.shift()))
        throw Error("CSV şablonunu kontrol edin.");
      stock = rows.map((row) =>
        row
          .split(/[,;]/)
          .map((x) => (/^\d+$/.test(x.trim()) ? Number(x) : null)),
      );
    }
    const input = {
      stock,
      week: +form.week.value,
      minimum: +form.minimum.value,
      budget: +form.budget.value,
      transfer: form.transfer.checked,
    };
    const res = await fetch("/api/plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const d = await res.json();
    if (token !== revision) return;
    if (!res.ok) throw Error(d.error);
    data = d;
    const a = d.plan,
      b = d.baseline;
    $("#status").textContent = "Plan hazır · " + d.version;
    $("#period").textContent = d.week + ". hafta";
    $(".stats").innerHTML = tiles([
      [
        "Açıkta azalma",
        b.missing ? "%" + fmt(100 * (1 - a.missing / b.missing)) : "—",
      ],
      ["Depodan sevk", fmt(a.sent)],
      ["Transfer adedi", fmt(d.moves.reduce((s, m) => s + m.qty, 0))],
      ["Karşılanamayan", fmt(a.missing)],
    ]);
    $("#bars").innerHTML = [b, a]
      .map(
        (r, i) =>
          "<div>" +
          (i ? "Denge" : "Eşit dağıtım") +
          "<b>" +
          fmt(r.missing) +
          '</b></div><i style="width:' +
          (100 * r.missing) / Math.max(1, a.missing, b.missing) +
          '%"></i>',
      )
      .join("");
    $("#explain").textContent =
      "Aynı sevkiyat miktarıyla " +
      fmt(b.missing - a.missing) +
      " birim daha az açık. Denge planında fazla stok " +
      fmt(a.excess) +
      " adet.";
    $("#trace").textContent =
      "İşlem #" +
      d.trace +
      " · Sunucu " +
      fmt(d.ms) +
      " ms · Kapasite kullanımı %" +
      fmt(
        (100 * d.shops.reduce((s, r) => s + r.used, 0)) /
          d.shops.reduce((s, r) => s + r.capacity, 0),
      );
    const positions = [
      [13, 10],
      [35, 42],
      [9, 56],
      [19, 32],
      [26, 85],
      [47, 79],
      [51, 14],
      [69, 12],
      [80, 37],
      [62, 82],
      [72, 60],
      [92, 64],
    ];
    $("#map").replaceChildren();
    positions.forEach(([x, y], i) => {
      const btn = document.createElement("button");
      btn.textContent = d.shops[i].city;
      btn.style.cssText = "left:" + x + "%;top:" + y + "%";
      btn.onclick = () => {
        city = btn.textContent;
        draw();
      };
      $("#map").append(btn);
    });
    moves = d.moves.map((m) => [m.from, m.to, m.sku, m.qty]);
    $("#moves").innerHTML = grid("Kaynak;Hedef;SKU;Adet", moves);
    draw();
    $("#result").hidden = false;
  } catch (e) {
    $("#error").textContent = e.message;
    $("#status").textContent = "Hesaplanamadı";
  } finally {
    $(".primary").disabled = false;
  }
}
form.onsubmit = (e) => {
  e.preventDefault();
  plan();
};
async function metrics() {
  try {
    const res = await fetch("/api/metrics"),
      m = await res.json();
    $("#metrics").innerHTML =
      "<p>" +
      m.samples +
      " ölçüm · " +
      m.version +
      '</p><div class="stats">' +
      tiles(
        m.percentiles.map((v, i) => [
          ["P50", "P95", "P99"][i],
          v == null ? "—" : fmt(v) + " ms",
        ]),
      ) +
      "</div>" +
      grid(
        "İşlem;Zaman;Model;ms",
        m.recent.map((r) => [
          r.id,
          new Date(r.at).toLocaleString("tr"),
          r.model,
          r.duration,
        ]),
      );
  } catch {
    $("#metrics").textContent = "Ölçümler alınamadı.";
  }
}
$("#refresh").onclick = metrics;
async function historyView() {
  try {
    const rows = await (await fetch("/api/benchmark")).json();
    const sum = (i) => rows.reduce((s, r) => s + r[i], 0),
      max = Math.max(...rows.flatMap((r) => r.slice(1, 3)));
    $("#backtest").innerHTML =
      "<h2>%" +
      fmt(100 * (1 - sum(2) / sum(1))) +
      " daha az açık</h2><p>Gri · Eşit dağıtım " +
      fmt(sum(1)) +
      " &nbsp; Yeşil · Denge " +
      fmt(sum(2)) +
      '</p><svg viewBox="0 0 1040 210" role="img" aria-label="52 haftalık açık grafiği">' +
      rows
        .map(([w, a, b], i) =>
          [a, b]
            .map(
              (v, j) =>
                '<rect x="' +
                (20 * i + j * 8) +
                '" width="8" y="' +
                (205 - (v / max) * 200) +
                '" height="' +
                (v / max) * 200 +
                '" fill="' +
                (j ? "#09806b" : "#a4b9c7") +
                '"><title>' +
                w +
                ". hafta · " +
                v +
                "</title></rect>",
            )
            .join(""),
        )
        .join("") +
      "</svg><div class=scroll>" +
      grid("Hafta;Eşit dağıtım açığı;Denge açığı;Sevk", rows) +
      "</div>";
  } catch {
    $("#backtest").textContent = "Sonuçlar alınamadı.";
  }
}
for (const b of document.querySelectorAll("nav button"))
  b.onclick = () => {
    clearInterval(timer);
    for (const s of document.querySelectorAll("section"))
      s.hidden = s.id !== b.dataset.id;
    $("nav .on").classList.remove("on");
    b.classList.add("on");
    $("h1").textContent =
      b.dataset.id === "home" ? "Dağıtım planı" : b.textContent;
    if (b.dataset.id === "health") {
      metrics();
      timer = setInterval(metrics, 15000);
    }
    if (b.dataset.id === "eval") historyView();
  };
plan();

const methods = {
  equal: "Eşit dağıtım",
  mean: "104 haftalık ortalama",
  seasonal: "Geçen yıl aynı hafta",
  lightgbm: "LightGBM",
  transfer: "LightGBM + transfer",
  oracle: "Gerçek talep · transfersiz",
  relaxed: "Sınırsız havuz · teorik alt sınır",
};
const options = [
  ["budget", "Depo stoğu", 40000, 0, 150000],
  ["minimum", "Asgari teşhir", 3, 0, 6],
  ["capacityPct", "Kapasite (%)", 100, 90, 150],
  ["promoPct", "Kampanya etkisi (%)", 0, 0, 80],
  ["demandPct", "Talep değişimi (%)", 0, -40, 80],
  ["seasonShift", "Sezon kayması (hafta)", 0, -12, 12],
  ["cost", "Transfer (₺/adet)", 2, 0, 1000],
];
$("#scenarios").innerHTML = ["A", "B"]
  .map(
    (id, i) =>
      "<fieldset><legend>Plan " +
      id +
      "</legend>" +
      options
        .map(
          ([k, label, value, min, max]) =>
            "<label>" +
            label +
            '<input type=number required name="' +
            id +
            k +
            '" min="' +
            min +
            '" max="' +
            max +
            '" value="' +
            value +
            '"></label>',
        )
        .join("") +
      '<label>Tahmin<select name="' +
      id +
      'method"><option value="lightgbm">LightGBM</option><option value="mean">Ortalama</option><option value="seasonal">Mevsimsel</option></select></label><label class="check"><input type=checkbox name="' +
      id +
      'transfer" ' +
      (i ? "checked" : "") +
      ">Transfer</label></fieldset>",
  )
  .join("");
const compare = $("#compare");
let change = 0;
compare.oninput = () => {
  change++;
  $("#diff").textContent = "";
};
compare.onsubmit = async (e) => {
  e.preventDefault();
  const current = ++change;
  $("#diff").textContent = "Hesaplanıyor…";
  try {
    const plans = await Promise.all(
      ["A", "B"].map(async (id) => {
        const v = (k) => compare.elements.namedItem(id + k);
        const input = {
          week: Number(compare.elements.namedItem("week").value),
          transfer: v("transfer").checked,
          method: v("method").value,
          ...Object.fromEntries(options.map(([k]) => [k, +v(k).value])),
        };
        const res = await fetch("/api/scenario", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const result = await res.json();
        if (!res.ok) throw Error(id + " · " + result.error);
        return result;
      }),
    );
    if (current !== change) return;
    $("#diff").innerHTML =
      grid(
        "Ölçü;Plan A;Plan B;B − A",
        Object.entries({
          demand: "Talep",
          sent: "Sevk",
          missing: "Açık",
          excess: "Fazla stok",
          moves: "Transfer",
          expense: "Transfer (₺)",
          fill: "Karşılanan (%)",
        }).map(([k, name]) => [
          name,
          fmt(plans[0][k]),
          fmt(plans[1][k]),
          fmt(plans[1][k] - plans[0][k]),
        ]),
      ) +
      "<p>İki planda talep veya sevkiyat farklıysa fark yalnızca modele ait değildir.</p>";
  } catch (err) {
    if (current === change) $("#diff").textContent = err.message;
  }
};
async function explain() {
  const r = await fetch("/api/ablation");
  if (!r.ok) return;
  const a = (await r.json()).totals;
  $("#study").innerHTML =
    grid(
      "Yöntem;52 haftalık açık",
      Object.entries(a).map(([k, v]) => [methods[k], fmt(v)]),
    ) +
    "<p>Transfer kapalıyken mevsimsel yöntemden LightGBM’e geçiş " +
    fmt(a.seasonal - a.lightgbm) +
    " birim, LightGBM planına transfer eklemek " +
    fmt(a.lightgbm - a.transfer) +
    " birim daha az açık üretti. Katkılar bu sıraya bağlıdır.</p>";
}
explain().catch(() => {
  $("#study").textContent = "Ölçümler alınamadı.";
});
if (location.hash === "#studio" || location.hash === "#eval")
  $('nav button[data-id="' + location.hash.slice(1) + '"]').click();
