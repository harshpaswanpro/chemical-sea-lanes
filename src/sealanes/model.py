"""Stock, cost and a day-by-day check. web/model.js repeats these sums for the page."""
import math


def trip_days(miles, c):
    return c["before_sailing_days"] + miles / (c["ship_knots"] * 24) + c["after_arrival_days"]


def safety(days, day_use, day_sd, delay_sd, z):
    """Stock that covers both uneven use and late ships."""
    return z * math.sqrt(days * day_sd**2 + (day_use * delay_sd) ** 2)


def compare(miles, c):
    n, use = c["customers"], c["use_t"] / 30
    sd = c["swing"] * c["use_t"] / math.sqrt(30)
    lead, year = trip_days(miles, c), n * c["use_t"] * 12
    own = c["container_t"] / 2 + safety(lead, use, sd, c["delay_sd_days"], c["z"])
    direct = n * own
    hub_safety = safety(lead, n * use, sd * math.sqrt(n), c["delay_sd_days"], c["z"])
    hub = c["container_t"] / 2 + hub_safety
    shelf = n * (c["truck_lot_t"] / 2 + safety(c["truck_days"], use, sd, 0, c["z"]))
    money = c["price"] * c["hold"]
    return {
        "lead_days": lead, "direct_stock": direct, "hub_stock": hub, "hub_safety": hub_safety,
        "shelf_stock": shelf, "direct_cost": direct * money,
        "hub_cost": (hub + shelf) * money + hub * c["store"] * 12 + year * c["deliver"],
    }


def break_even_use(miles, c):
    """Largest monthly use per customer (to 0.05 t) at which the US warehouse is cheaper."""
    best = 0
    for i in range(1, 401):
        r = compare(miles, {**c, "use_t": i / 20})
        if r["hub_cost"] < r["direct_cost"]:
            best = i / 20
    return best


def dice(seed):
    """mulberry32, so Python and the page draw the same random numbers."""
    a = seed & 0xFFFFFFFF
    def imul(x, y):
        return (x * y) & 0xFFFFFFFF
    def draw():
        nonlocal a
        a = (a + 0x6D2B79F5) & 0xFFFFFFFF
        t = imul(a ^ (a >> 15), 1 | a)
        t = ((t + imul(t ^ (t >> 7), 61 | t)) & 0xFFFFFFFF) ^ t
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296
    return draw


def bell(draw):
    return math.sqrt(-2 * math.log(1 - draw())) * math.cos(2 * math.pi * draw())


def run_hub(miles, c, days=365, seed=1):
    """Run the US warehouse one day at a time. Unmet orders wait until stock lands."""
    draw, n = dice(seed), c["customers"]
    use, sd = n * c["use_t"] / 30, c["swing"] * c["use_t"] / math.sqrt(30) * math.sqrt(n)
    lead = trip_days(miles, c)
    r = compare(miles, c)
    point = use * lead + r["hub_safety"]
    stock, ships, log = r["hub_stock"], [], []
    k = 1
    while stock + c["container_t"] * len(ships) <= point:
        ships.append((round(lead * k * c["container_t"] / (use * lead + c["container_t"])), 0))
        k += 1
    wanted = served = 0.0
    for day in range(1, days + 1):
        stock += c["container_t"] * sum(s[0] == day for s in ships)
        ships = [s for s in ships if s[0] > day]
        ask = max(0.0, use + sd * bell(draw))
        wanted += ask
        served += min(ask, max(0.0, stock))
        stock -= ask
        while stock + c["container_t"] * len(ships) <= point:
            ships.append((day + max(1, round(lead + c["delay_sd_days"] * bell(draw))), day))
        log.append((stock, len(ships)))
    return {"served": served / wanted, "short_days": sum(s < 0 for s, _ in log), "log": log}
