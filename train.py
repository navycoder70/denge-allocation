"""Synthetic, frozen weekly demand model. Hold out the entire third year."""
import json
import numpy as np
import lightgbm as lgb
from pathlib import Path

def compact(t):
    if 'leaf_value' in t:
        return round(t['leaf_value'],8)
    return [t['split_feature'],t['threshold'],compact(t['left_child']),compact(t['right_child'])]

i=np.arange(4000)
store=i//8
sku=i%8
traffic=8+(store*31)%32
history=[]
rng=np.random.default_rng(312)
for week in range(104):
    winter=np.cos(week*2*np.pi/52)
    mu=traffic*(1+np.where(sku<4,.55,-.55)*winter)*np.where(sku%2,.85,1.15)
    history.append((np.column_stack((traffic,sku,np.full(4000,winter))),rng.poisson(mu)))
x=np.vstack([a for a,b in history])
y=np.hstack([b for a,b in history])
model=lgb.LGBMRegressor(n_estimators=28,num_leaves=12,max_depth=5,learning_rate=.13,n_jobs=2,verbosity=-1,random_state=42).fit(x,y)
trees=[compact(t['tree_structure']) for t in model.booster_.dump_model()['tree_info']]
Path('trees.json').write_text(json.dumps(dict(trees=trees,check=model.booster_.predict(history[0][0][:32]).tolist()),separators=(',',':')))


panel = np.stack([b for _, b in history])
Path('history.json').write_text(json.dumps(dict(mean=np.rint(panel.mean(0)).astype(int).tolist(),seasonal=panel[-52:].tolist()),separators=(',',':')))
