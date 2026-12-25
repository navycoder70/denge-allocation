# Denge · Multi-SKU allocation

[Live application](https://denge-mehmet-ozlu.candyladybird1024.chatgpt.site) · [API health](https://denge-mehmet-ozlu.candyladybird1024.chatgpt.site/api/health) · [Telemetry](https://denge-mehmet-ozlu.candyladybird1024.chatgpt.site/api/metrics) · [Türkçe](README.tr.md)

An independent portfolio experiment with simulated demand and live server inference. No employer data, commercial planning rules or shipment integrations.

**Architecture** — Turkish web UI → Cloudflare Worker → exported LightGBM trees → constrained allocation → D1 summary. The UI sends only numeric options and optional stock overrides. Plan rows are returned to the caller. No CSV uploads are persisted. The latest 1,000 traces store server timing through the first database round trip, timestamp, model version, units and shortage. Metrics summarize the most recent 100 calls.

**Evaluation** — 500 stores × 8 variants × 104 training weeks. Frozen model over 52 independent holdout weeks. With 40,000 pooled units per week and display minimum 3, unmet demand fell from 1,390,196 to 454,451 units (67.31%). Equal allocation uses the same shipment volume. The difference includes city-level transfers. This is a simulation with known synthetic seasonality. No real-world impact claim.

**Reproduce** — Node 22. Create worker/ then run `npm run build` and `node api-test.mjs`. The builder checks Python/JS inference parity, constraints, transfer conservation and baseline volume. Retrain via `pip install numpy==2.5.5 lightgbm==4.7.0` and `python train.py` on Python 3.12. The output module worker/index.js expects D1 binding DB with the schema in drizzle/. CI checks the model, SQLite-backed API adapter and public health. Releases use a separate hosted deployment step.

**API** — GET /api/benchmark returns week, baseline shortfall, plan shortfall and shipment count. POST /api/plan accepts JSON such as `{"week":12,"budget":40000,"transfer":true,"minimum":3,"stock":[[1,1,12]]}`. The stock tuple is store ID, SKU and opening inventory. Invalid capacities and duplicate rows return 400. Only synthetic inputs are intended.

**Limits** — Forecast gaps drive deterministic allocation. One additional unit covers one forecast gap until store capacity binds. The shared warehouse pool ignores SKU-specific availability. Transfers are a heuristic, not globally optimized. Independent weeks do not model carryover or freight costs. Next evaluation should isolate transfer effects, SKU supply and logistics costs.

[Watch the narrated-by-captions demo (64 seconds)](https://raw.githubusercontent.com/navycoder70/denge-allocation/main/docs/demo.mp4)
