# Denge v2 · What changed the shortfall?

[Compare plans](https://denge-mehmet-ozlu.candyladybird1024.chatgpt.site/#studio) · [Results](https://denge-mehmet-ozlu.candyladybird1024.chatgpt.site/api/ablation)

For each of the 52 holdout weeks freeze opening inventory, realized synthetic demand, store capacities, minimum display and the number shipped by the original policy. The 40,000-unit budget is a ceiling. Recorded shipments range from 32,031 to 35,348. If a comparator runs out of forecast gaps, allocate the residual volume cyclically. Because volume is inherited from the deployed policy this is a conditional comparison.

| Policy | Unmet units |
|---|---:|
| Equal | 1,390,196 |
| Rounded 104-week per-SKU/store mean | 1,060,420 |
| Same week last year | 857,399 |
| LightGBM without transfers | 759,926 |
| LightGBM with transfers | 454,451 |
| Perfect information without transfers | 622,089 |
| Relaxed pooled shortfall floor | 4,423 |

Switching from seasonal naive to LightGBM with fixed allocation reduces shortfall by 97,473. Adding city transfers after that reduces it by 305,475. Neither amount is independent of the order of interventions. Perfect information cannot move excess stock between stores in the no-transfer scenario. The relaxed floor discards product and location constraints and is not a feasible dispatch plan.

Run node ablation.mjs after node assemble.mjs. Recreate history.json with train.py. The script also checks that a single inventory override leaves all demand draws and unrelated stock unchanged.

POST /api/scenario accepts week, budget, minimum, method (lightgbm, seasonal, mean), transfer, capacityPct, demandPct, promoPct, seasonShift and cost. Seasonal shifts are in weeks. Cost is per transfer unit and affects accounting only. Campaign uplift is a user assumption, not a fitted causal effect.
