import * as T from 'three'
import { $, calm, makeStage, makeSound, veil } from './stage.js'
import { makeQuay } from './quay.js'
import { makeGlobe, at, R } from './globe.js'
import data from './data.json'
import { compare, breakEven } from './model.js'
import { season, byRule, TURNS } from './season.js'

const c = { ...data.c }, base = { ...data.c }, usd = x => '$' + Math.round(x).toLocaleString('en-US'), one = x => x.toFixed(1)
const st = makeStage($('gl'), 'scene.jpg'), snd = makeSound($('sound')); let Q = null, G = null, mode = 'intro', seed = 6, z, s, over = false, from = 'Nhava Sheva', to = 'Houston', shut = false
const tall = () => innerWidth < innerHeight, VIEW = { intro: () => tall() ? [[2.4, 2.5, 14.5], [4.2, 1.4, -6], 62] : [[1.2, 2.3, 9.6], [3.2, 2.2, -6], 58], play: () => tall() ? [[-2, 5, 16.5], [3.4, -2.6, -4], 66] : [[-.6, 4.3, 11.8], [4.3, 1.7, -6], 58], globe: () => tall() ? [[0, 0, 46], [0, -8.4, 0], 50] : [[0, 0, 33], [5.6, 0, 0], 42] }
const show = m => { for (const k of ['intro', 'book', 'globe']) $(k).hidden = k !== m; $('fade').hidden = m === 'globe'; st.pins([]) }, goto = (v, t = 1.8, w = .25) => { mode = v; st.fly(...VIEW[v](), t, w) }

// ---------- the quay ----------
const lane0 = data.lanes.find(l => l.from === 'Nhava Sheva' && l.to === 'Houston')
function begin() { z = season(lane0.usual, base, ++seed); s = z.start(); over = false; const f = () => { if (Q) { st.scene(Q.scene, LOOK.quay); st.free = .7 } show('book'); goto('play', mode === 'intro' ? 1.8 : 0); snd.room(.12, 520); sea(true); turn() }; mode === 'globe' ? veil(f) : f() }
const sea = now => { if (!Q) return; const L = s.ships.map(x => ({ id: x.id, d: x.at - s.day })).filter(x => x.d < 37).sort((a, b) => a.d - b.d).slice(0, 4); Q.sea(L, now); Q.stock(s.stock); st.shadows(); st.pins([...L.map(x => ({ at: Q.where(x.d).setY(17).toArray(), html: `about ${x.d} days`, cls: 'tag' })), { at: [-.2, 2.7, .6], html: `${Math.round(s.stock)} tonnes`, cls: `tag ${s.stock < z.use * 7 ? 'low' : ''}` }]) }
function turn() {
  const left = s.stock / z.use, on = s.ships.length; $('who').textContent = `Week ${s.turn * 2 + 1} of 32`; $('msg').textContent = s.turn === 0 ? 'Order now and the ship comes in about six weeks. What you order today must cover the days after that.' : (s.came ? `${s.came === 1 ? 'A ship' : s.came + ' ships'} came in. ` : 'No ship came in. ') + (s.lastDry ? `The quay was empty on ${s.lastDry} ${s.lastDry === 1 ? 'day' : 'days'}.` : 'Every factory got its drums.')
  $('nums').innerHTML = [['On the quay', `${one(s.stock)} t`], ['Lasts about', `${Math.floor(left)} days`, left < 10], ['On the way', `${on} × 20 t`], ['Met on time', s.wanted ? `${Math.floor(100 * s.served / s.wanted + 1e-6)}%` : '–']].map(([a, b, l]) => `<dt>${a}</dt><dd class="${l ? 'low' : ''}">${b}</dd>`).join('')
  $('acts').className = ''; $('acts').innerHTML = '<button data-k="0">Order nothing</button><button class="go" data-k="1">Order 1 container</button><button data-k="2">Order 2 containers</button>'; $('acts').querySelectorAll('button').forEach(b => b.onclick = () => next(+b.dataset.k))
}
function next(k) { const d = s.dry; s = z.go(s, k); s.lastDry = s.dry - d; if (s.came) snd.tone([110, 82], 'sawtooth', .7, .1, 1.6); else snd.hiss(1.2, 500, .08); if (s.lastDry) snd.bad(); sea(); s.turn >= TURNS ? end() : (turn(), $('acts').querySelector(`[data-k="${k}"]`).focus({ preventScroll: true })) }
function end() {
  over = true; const r = byRule(z, base), p = x => 100 * x.served / x.wanted, h = x => x.held / x.day, mine = p(s), rule = p(r); $('who').textContent = `${Math.floor(mine + 1e-6)}% met on time`; $('msg').textContent = mine >= 99.95 ? (h(s) < h(r) + .05 ? 'Every factory kept running, and you held no more stock than the rule. Excellent.' : 'Every factory kept running. The rule did it with less stock.') : `The factories stood without drums on ${s.dry} days. The rule counts the ships at sea too, and orders before the quay looks empty.`
  $('nums').innerHTML = [['You, stock on average', `${one(h(s))} t`], ['Rule, met on time', `${Math.floor(rule + 1e-6)}%`], ['Rule, stock on average', `${one(h(r))} t`]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); $('acts').className = 'two'; $('acts').innerHTML = '<button class="go" id="more">Is this quay worth it?</button><button id="again">Another season</button>'; $('more').onclick = globe; $('again').onclick = begin; $('more').focus({ preventScroll: true })
}

// ---------- the globe ----------
const lane = () => data.lanes.find(l => l.from === from && l.to === to), miles = () => lane()[shut ? 'no_suez' : 'usual'], PORT = [...Object.entries(data.c.india).map(([n, p]) => [n, p, 'from']), ...Object.entries(data.c.usa).map(([n, p]) => [n, p, 'to'])]
function globe() { veil(() => { if (st.gl) { G ??= makeGlobe(); st.scene(G.scene, LOOK.globe); st.free = 0 } show('globe'); goto('globe', 0, 0); snd.room(.05, 180); route(true) }) }
const turnTo = () => { const a = data.c.india[from][0], b = to === 'Los Angeles' && !shut ? data.c.usa[to][0] + 360 : data.c.usa[to][0]; const pacific = !lane().usual_path.some(p => Math.abs(p[0]) < 20); G.face(pacific ? (a + data.c.usa[to][0] + 360) / 2 : (a + data.c.usa[to][0]) / 2 + (shut ? 4 : 0), pacific ? 22 : shut ? 4 : 20) }
function route(face) { if (G) { G.lane(lane()[(shut ? 'no_suez' : 'usual') + '_path'], shut); if (face) turnTo(); ports() } words() }
const w3 = new T.Vector3(); function ports() { st.pins(PORT.map(([n, p, side]) => { const v = at(...p, R * 1.01); return { at: v.toArray(), live: q => q.copy(v).applyMatrix4(G.world.matrixWorld), hide: () => { w3.copy(v).applyMatrix4(G.world.matrixWorld); return w3.dot(st.cam.position) < R * R * .97 }, html: `<span>${n}</span>`, cls: `port ${n === from || n === to ? 'on' : ''}`, go: () => { side === 'from' ? from = n : to = n; $(side).value = n; route(false) } } })) }
function words() {
  const r = compare(miles(), c), low = r.hubCost < r.directCost, b = breakEven(miles(), c), most = Math.max(r.hubCost, r.directCost); $('verdict').textContent = low ? `Keep stock in ${to}` : 'Ship each order from India'
  $('why').textContent = `It costs ${usd(Math.abs(r.hubCost - r.directCost))} a year less on these numbers. ` + (b ? `The US warehouse is cheaper while each customer uses up to ${b.toFixed(b < 10 ? 1 : 0)} tonnes a month.` : 'No order size makes the US warehouse cheaper here.')
  $('ch').textContent = usd(r.hubCost); $('cd').textContent = usd(r.directCost); for (const [id, v, w] of [['bh', r.hubCost, low], ['bd', r.directCost, !low]]) { $(id).classList.toggle('win', w); $(id).querySelector('i').style.transform = `scaleX(${v / most})` }
  const ex = (lane().no_suez - lane().usual) / (c.ship_knots * 24); $('route').textContent = `${miles().toLocaleString('en-US')} nautical miles. An order takes about ${Math.round(r.lead)} days, against ${c.truck_days} from the warehouse. ` + (ex < .5 ? 'This route crosses the Pacific, so Suez does not matter.' : shut ? `Going around Africa adds ${ex.toFixed(0)} days. Safety stock rises only from ${one(compare(lane().usual, c).hubSafety)} to ${one(r.hubSafety)} tonnes.` : '')
}
for (const [id, set] of [['from', data.c.india], ['to', data.c.usa]]) { $(id).innerHTML = Object.keys(set).map(n => `<option>${n}</option>`).join(''); $(id).value = id === 'from' ? from : to; $(id).onchange = e => { id === 'from' ? from = e.target.value : to = e.target.value; route(true) } }
$('suez').onclick = () => { shut = !shut; $('suez').setAttribute('aria-pressed', shut); $('suez').textContent = shut ? 'Open the Suez Canal' : 'Close the Suez Canal'; route(true) }; $('back').onclick = begin
const SL = [['use_t', 'Each customer uses', .5, 10, .5, v => `${v} t a month`], ['customers', 'Customers', 1, 40, 1, v => v], ['delay_sd_days', 'Ships are off by about', 0, 14, 1, v => `${v} days`], ['deliver', 'Local delivery', 20, 200, 10, v => `$${v} a tonne`], ['price', 'Price of the chemical', 500, 8000, 250, v => `${usd(v)} a tonne`]]
$('sliders').innerHTML = SL.map(([k, l, a, b, d]) => `<div class="sl"><label for="s_${k}">${l}</label><span id="v_${k}"></span><input type="range" id="s_${k}" min="${a}" max="${b}" step="${d}" value="${c[k]}"></div>`).join(''); for (const [k, , , , , f] of SL) { const i = $('s_' + k), put = () => $('v_' + k).textContent = f(c[k]); put(); i.oninput = () => { c[k] = +i.value; put(); words() } }
// drag turns the Earth
let hold = null; $('gl').addEventListener('pointerdown', e => { if (mode === 'globe') hold = [e.clientX, e.clientY] }); $('gl').addEventListener('pointermove', e => { if (!hold || !G) return; const k = 12 / innerHeight * (tall() ? .5 : .28); G.world.rotation.y += (e.clientX - hold[0]) * k; G.world.rotation.x = Math.max(-1.2, Math.min(1.2, G.world.rotation.x + (e.clientY - hold[1]) * k)); hold = [e.clientX, e.clientY] }); for (const k of ['pointerup', 'pointercancel']) $('gl').addEventListener(k, () => { hold = null })
addEventListener('keydown', e => { if (mode !== 'globe' || !G || !e.key.startsWith('Arrow') || e.target.matches('input,select')) return; e.preventDefault(); G.world.rotation.y += { ArrowLeft: .12, ArrowRight: -.12 }[e.key] ?? 0; G.world.rotation.x += { ArrowUp: .1, ArrowDown: -.1 }[e.key] ?? 0 })

const LOOK = { quay: { exposure: .86, bloom: .28, threshold: 1.1, vignette: .5 }, globe: { exposure: 1.05, bloom: .35, threshold: 1.05, vignette: .5 } }
st.frame = (now, dt) => { if (mode === 'globe') G?.frame(now, dt, calm); else Q?.frame(now, dt, calm) }
st.resized = () => { if (!Q || !st.home) return; st.fly(...VIEW[mode](), 0, mode === 'globe' ? 0 : .25) }
$('start').onclick = begin; $('skip').onclick = globe; $('about').onclick = () => $('info').showModal(); $('shut').onclick = () => $('info').close(); st.free = .7
document.fonts.load('400 40px Head').finally(() => { if (st.gl) { Q = makeQuay(); Q.stock(36); Q.sea([{ id: 1, d: 11 }, { id: 2, d: 31 }], true); st.scene(Q.scene, LOOK.quay) } st.start(); st.fly(...VIEW.intro(), 0, .5); if (Q) { st.bake(Q.scene, Q.room, [0, 2, 6], .55); st.shadows() } })
window.__go = { begin, next, globe }
