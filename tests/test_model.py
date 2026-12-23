import json
import statistics as st
import subprocess
from pathlib import Path

import pytest
import yaml

from sealanes import model

C = yaml.safe_load(Path("config.yml").read_text())
LANES = json.loads(Path("reports/lanes.json").read_text())


def test_trip_days_by_hand():
    assert model.trip_days(3360, C) == 7 + 10 + 6


def test_no_uncertainty_means_no_safety_stock():
    assert model.safety(40, 1, 0, 0, 1.65) == 0


def test_sharing_a_warehouse_never_needs_more_safety_stock():
    for n in (2, 10, 40):
        one = model.compare(9000, {**C, "customers": 1})["hub_safety"]
        assert model.compare(9000, {**C, "customers": n})["hub_safety"] <= n * one + 1e-9


def test_late_ships_are_a_shared_risk():
    """With steady use, pooling customers does not reduce safety stock at all."""
    c = {**C, "swing": 0}
    one = model.compare(9000, {**c, "customers": 1})["hub_safety"]
    assert model.compare(9000, {**c, "customers": 10})["hub_safety"] == pytest.approx(10 * one)


def test_break_even_is_the_switching_point():
    b = model.break_even_use(9748, C)
    low, high = (model.compare(9748, {**C, "use_t": b + d}) for d in (0, 0.05))
    assert low["hub_cost"] < low["direct_cost"] and high["hub_cost"] >= high["direct_cost"]


def test_simulation_meets_its_target():
    runs = [model.run_hub(9748, C, seed=s)["served"] for s in range(200)]
    assert st.mean(runs) > 0.95


def test_closing_suez_never_shortens_a_route():
    assert len(LANES) == 20
    assert all(r["no_suez"] >= r["usual"] for r in LANES)
    assert all(r["no_suez"] == r["usual"] for r in LANES if r["to"] == "Los Angeles")


def test_page_and_python_agree():
    cases = [{**C, "customers": n, "use_t": u, "delay_sd_days": d} for n in (1, 7, 30) for u in (1, 4) for d in (0, 4, 12)]
    js = ("import {compare,hub} from './web/model.js';const c=" + json.dumps(cases)
          + ";console.log(JSON.stringify(c.map((x,i)=>{const r=compare(9748,x),h=hub(9748,x,i+1);for(let d=0;d<365;d++)h.step();"
            "return [r.directCost,r.hubCost,h.stock,h.served/h.wanted]})))")
    out = json.loads(subprocess.run(["node", "--input-type=module", "-e", js], capture_output=True, text=True, check=True).stdout)
    for i, (case, got) in enumerate(zip(cases, out)):
        r, h = model.compare(9748, case), model.run_hub(9748, case, seed=i + 1)
        assert got == pytest.approx([r["direct_cost"], r["hub_cost"], h["log"][-1][0], h["served"]])
