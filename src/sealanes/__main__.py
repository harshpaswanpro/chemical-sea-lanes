"""python -m sealanes : rebuilds reports/, assets/ and docs/index.html"""
import json
import statistics as st
import subprocess
from pathlib import Path

import yaml

from . import lanes, model
from .report import charts, workbook


def summary(c, rows):
    base = next(r for r in rows if (r["from"], r["to"]) == ("Nhava Sheva", "Houston"))
    miles, far = base["usual"], base["no_suez"]
    east = [r for r in rows if r["to"] != "Los Angeles"]
    extra = [(r["no_suez"] - r["usual"]) / (c["ship_knots"] * 24) for r in east]
    runs = [model.run_hub(miles, c, seed=s) for s in range(1, 501)]
    now, shut = model.compare(miles, c), model.compare(far, c)
    late = model.compare(miles, {**c, "delay_sd_days": 2 * c["delay_sd_days"]})
    year = c["customers"] * c["use_t"] * 12
    return {
        "base": {k: round(v, 2) for k, v in now.items()},
        "suez_closed": {k: round(v, 2) for k, v in shut.items()},
        "delay_doubled_hub_safety": round(late["hub_safety"], 2),
        "extra_days_east_and_gulf": [round(min(extra), 1), round(max(extra), 1)],
        "extra_goods_at_sea_t": round(year / 365 * (shut["lead_days"] - now["lead_days"]), 1),
        "break_even_use_by_customers": {n: model.break_even_use(miles, {**c, "customers": n}) for n in (3, 5, 10, 20, 40)},
        "break_even_by_delivery_cost": {d: model.break_even_use(miles, {**c, "deliver": d}) for d in (40, 55, 70, 85, 100)},
        "simulated": {"years": 500, "demand_served_on_time": round(st.mean(r["served"] for r in runs), 4),
                      "days_short_a_year": round(st.mean(r["short_days"] for r in runs), 2)},
        "best_lane_to": {b: min((r for r in rows if r["to"] == b), key=lambda r: r["usual"])["from"] for b in c["usa"]},
    }


def main():
    c = yaml.safe_load(Path("config.yml").read_text())
    rows = lanes.load(c)
    s = summary(c, rows)
    Path("reports/summary.json").write_text(json.dumps(s, indent=1))
    charts(c, rows, s)
    workbook(c, rows)
    Path("web/data.json").write_text(json.dumps({"c": c, "lanes": rows}))
    subprocess.run(["npm", "run", "build", "--silent"], check=True)
    print(json.dumps(s, indent=1))


main()
