"""Sea distances from the open searoute network, by Suez and with Suez closed."""
import json
from pathlib import Path

import searoute


def measure(c):
    out = []
    for a, p in c["india"].items():
        for b, q in c["usa"].items():
            row = {"from": a, "to": b}
            for name, shut in (("usual", ["northwest"]), ("no_suez", ["northwest", "suez"])):
                r = searoute.searoute(p, q, units="naut", restrictions=shut)
                row[name] = round(r.properties["length"])
                row[name + "_path"] = [[round(x, 2), round(y, 2)] for x, y in r.geometry.coordinates]
            out.append(row)
    return out


def load(c, path=Path("reports/lanes.json")):
    if not path.exists():
        path.write_text(json.dumps(measure(c)))
    return json.loads(path.read_text())
