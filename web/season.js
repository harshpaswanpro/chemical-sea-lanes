// Running the quay by hand: 16 decisions, one every two weeks. The luck is fixed before you start.
import { trip, compare, dice } from './model.js'
export const STEP = 14, TURNS = 16
const bell = d => Math.sqrt(-2 * Math.log(1 - d())) * Math.cos(2 * Math.PI * d())
export function season(mi, c, seed) {
  const d = dice(seed), use = c.customers * c.use_t / 30, sd = c.swing * c.use_t / Math.sqrt(30) * Math.sqrt(c.customers), lead = trip(mi, c), ask = Array.from({ length: STEP * (TURNS + 1) }, () => Math.max(0, use + sd * bell(d))), late = Array.from({ length: 80 }, () => c.delay_sd_days * bell(d)), first = [Math.round(10 + late[78] / 2), Math.round(30 + late[79] / 2)]
  return { use, lead, point: use * lead + compare(mi, c).hubSafety, start: () => ({ day: 0, stock: 17, ships: first.map((x, i) => ({ id: i, at: x })), n: 0, wanted: 0, served: 0, dry: 0, held: 0, turn: 0 }),
    go(s, k) { s = { ...s, ships: s.ships.slice() }; for (let i = 0; i < k; i++) s.ships.push({ id: 10 + s.n, at: s.day + Math.max(1, Math.round(lead + late[s.n++])) }); s.came = 0; for (let i = 0; i < STEP; i++) { s.day++; const a = s.ships.filter(x => x.at <= s.day).length; s.came += a; s.stock += a * c.container_t; s.ships = s.ships.filter(x => x.at > s.day); const q = ask[s.day]; s.wanted += q; const g = Math.min(q, s.stock); s.served += g; if (g < q - 1e-9) s.dry++; s.stock -= g; s.held += s.stock } s.turn++; return s } }
}
// the reorder rule from the model, with two more weeks of cover because it is checked every two weeks
export function byRule(z, c) { let s = z.start(); while (s.turn < TURNS) { let k = 0; while (s.stock + c.container_t * (s.ships.length + k) <= z.point + z.use * STEP) k++; s = z.go(s, k) } return s }
