// The same sums as src/sealanes/model.py. tests/test_page.py compares the two.
export const trip = (mi, c) => c.before_sailing_days + mi / (c.ship_knots * 24) + c.after_arrival_days
const safety = (days, use, sd, late, z) => z * Math.sqrt(days * sd ** 2 + (use * late) ** 2)
export function compare(mi, c) {
  const n = c.customers, use = c.use_t / 30, sd = c.swing * c.use_t / Math.sqrt(30), lead = trip(mi, c)
  const direct = n * (c.container_t / 2 + safety(lead, use, sd, c.delay_sd_days, c.z))
  const hubSafety = safety(lead, n * use, sd * Math.sqrt(n), c.delay_sd_days, c.z), hub = c.container_t / 2 + hubSafety
  const shelf = n * (c.truck_lot_t / 2 + safety(c.truck_days, use, sd, 0, c.z)), money = c.price * c.hold
  return { lead, direct, hub, hubSafety, shelf, directCost: direct * money, hubCost: (hub + shelf) * money + hub * c.store * 12 + n * c.use_t * 12 * c.deliver }
}
export function breakEven(mi, c) {
  let best = 0
  for (let i = 1; i <= 400; i++) { const r = compare(mi, { ...c, use_t: i / 20 }); if (r.hubCost < r.directCost) best = i / 20 }
  return best
}
export function dice(seed) {
  let a = seed >>> 0
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
}
const bell = d => Math.sqrt(-2 * Math.log(1 - d())) * Math.cos(2 * Math.PI * d())
const round = x => { const f = Math.floor(x), r = x - f; return r < .5 ? f : r > .5 ? f + 1 : f % 2 ? f + 1 : f } // as Python rounds
export function hub(mi, c, seed) {
  const d = dice(seed), n = c.customers, use = n * c.use_t / 30, sd = c.swing * c.use_t / Math.sqrt(30) * Math.sqrt(n), lead = trip(mi, c), r = compare(mi, c)
  const point = use * lead + r.hubSafety, s = { stock: r.hub, ships: [], day: 0, wanted: 0, served: 0, short: 0, point }
  for (let k = 1; s.stock + c.container_t * s.ships.length <= point; k++) { const at = round(lead * k * c.container_t / (use * lead + c.container_t)); s.ships.push({ at, left: at - lead }) }
  s.step = () => {
    s.day++; s.stock += c.container_t * s.ships.filter(x => x.at === s.day).length; s.ships = s.ships.filter(x => x.at > s.day)
    const ask = Math.max(0, use + sd * bell(d)); s.wanted += ask; s.served += Math.min(ask, Math.max(0, s.stock)); s.stock -= ask; if (s.stock < 0) s.short++
    while (s.stock + c.container_t * s.ships.length <= point) s.ships.push({ at: s.day + Math.max(1, round(lead + c.delay_sd_days * bell(d))), left: s.day })
  }
  return s
}
