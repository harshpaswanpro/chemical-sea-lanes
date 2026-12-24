import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import atlas from 'world-atlas/land-110m.json'
import { feature } from 'topojson-client'
import data from './data.json'
import { compare, breakEven, hub, trip } from './model.js'

const $ = i => document.getElementById(i), calm = matchMedia('(prefers-reduced-motion:reduce)').matches
const c = { ...data.c }, R = 100, usd = x => '$' + Math.round(x).toLocaleString('en-US')
let from = 'Nhava Sheva', to = 'Houston', shut = false, run = null, seed = 7
const lane = () => data.lanes.find(l => l.from === from && l.to === to), miles = () => lane()[shut ? 'no_suez' : 'usual']
const at = (lon, lat, r = R) => { const a = lon * Math.PI / 180, b = lat * Math.PI / 180; return new T.Vector3(r * Math.cos(b) * Math.sin(a), r * Math.sin(b), r * Math.cos(b) * Math.cos(a)) }

// scene
// Without 3D graphics, show a picture and keep the panel working.
const flat = () => { const d = document.createElement('div'); d.style.padding = '24px'; d.innerHTML = '<p>This browser cannot show the 3D view, so here is a picture. The panel still works.</p><img src="scene.jpg" alt="A picture of the 3D view" style="width:100%;border-radius:6px">'; for (const c of $('stage').children) c.style.display = 'none'; $('stage').append(d); $('stage').style.overflow = 'auto'; return { domElement: $('gl'), shadowMap: {}, setPixelRatio() { }, setSize() { }, setAnimationLoop() { }, render() { }, capabilities: { getMaxAnisotropy: () => 1 } } }
const gl = (() => { try { return new T.WebGLRenderer({ canvas: $('gl'), antialias: true }) } catch { return flat() } })(); gl.setPixelRatio(Math.min(devicePixelRatio, 2))
gl.shadowMap.enabled = true
const scene = new T.Scene(); scene.background = new T.Color('#bfe0dc')
const cam = new T.PerspectiveCamera(38, 1, 1, 2000), orb = new OrbitControls(cam, gl.domElement)
orb.enablePan = false; orb.minDistance = 135; orb.maxDistance = 420; orb.enableDamping = !calm
scene.add(new T.HemisphereLight('#ffffff', '#4b8f8d', 2.1)); const sun = new T.DirectionalLight('#fff4dc', 2.2); cam.add(sun); sun.position.set(-60, 90, 40); scene.add(cam)

// the sea, with land painted from Natural Earth outlines
const cv = document.createElement('canvas'); cv.width = 4096; cv.height = 2048; const g = cv.getContext('2d')
g.fillStyle = '#0b6b70'; g.fillRect(0, 0, 4096, 2048)
g.strokeStyle = '#ffffff16'; g.lineWidth = 2; for (let i = 0; i <= 24; i++) { g.beginPath(); g.moveTo(i * 4096 / 24, 0); g.lineTo(i * 4096 / 24, 2048); g.stroke() } for (let i = 1; i < 12; i++) { g.beginPath(); g.moveTo(0, i * 2048 / 12); g.lineTo(4096, i * 2048 / 12); g.stroke() }
const land = feature(atlas, atlas.objects.land); g.fillStyle = '#efdfb8'; g.strokeStyle = '#b99a5b'; g.lineWidth = 3
// Unroll each outline so that land crossing the date line or a pole is painted whole
for (const f of land.features ?? [land]) for (const poly of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) {
  const rings = poly.map(ring => { let off = 0, px = ring[0][0]; const o = ring.map(([x, y]) => { if (x - px > 180) off -= 360; else if (px - x > 180) off += 360; px = x; return [x + off, y] }); if (Math.abs(off) > 180) { const pole = o[0][1] < 0 ? -90 : 90; o.push([o.at(-1)[0], pole], [o[0][0], pole]) } return o })
  for (const s of [-360, 0, 360]) { g.beginPath(); for (const r of rings) { r.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo']((x + s + 180) / 360 * 4096, (90 - y) / 180 * 2048)); g.closePath() } g.fill('evenodd'); g.stroke() }
}
const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8
const ball = new T.Mesh(new T.SphereGeometry(R, 128, 64), new T.MeshStandardMaterial({ map, roughness: .75 })); ball.rotation.y = -Math.PI / 2; scene.add(ball)

const mat = (col, o = {}) => new T.MeshStandardMaterial({ color: col, roughness: .5, ...o })
const stand = (o, p) => { o.position.copy(p); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), p.clone().normalize()); return o }

// ports
const ports = new T.Group(); scene.add(ports); const pins = {}
const label = (text, dark) => { const k = document.createElement('canvas'); k.width = 512; k.height = 96; const x = k.getContext('2d'); x.font = '700 54px Candara,Optima,"Segoe UI",sans-serif'; const w = x.measureText(text).width + 40; x.fillStyle = dark ? '#10292c' : '#ffffff'; x.beginPath(); x.roundRect(256 - w / 2, 8, w, 80, 14); x.fill(); x.fillStyle = dark ? '#fff' : '#10292c'; x.textAlign = 'center'; x.fillText(text, 256, 66); const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthWrite: false })); s.scale.set(21, 3.94, 1); return s }
for (const [side, set] of [['from', data.c.india], ['to', data.c.usa]]) for (const [name, [x, y]] of Object.entries(set)) {
  const p = new T.Group(), post = new T.Mesh(new T.CylinderGeometry(.35, .35, 3.4, 12), mat('#10292c')), top = new T.Mesh(new T.SphereGeometry(1.15, 20, 14), mat('#ffffff'))
  post.position.y = 1.7; top.position.y = 3.8; p.add(post, top); stand(p, at(x, y)); const hit = new T.Mesh(new T.SphereGeometry(3.2), new T.MeshBasicMaterial({ visible: false })); hit.position.y = 3; hit.userData = { side, name }; p.add(hit)
  const on = label(name, true); on.position.y = 7.4; p.add(on); ports.add(p); pins[name] = { top, on, side }
}

// drums and ships
const drumBody = new T.CylinderGeometry(1, 1, 2.5, 22), ringG = new T.TorusGeometry(1.02, .09, 8, 24), red = mat('#d6382b', { metalness: .25, roughness: .38 }), blue = mat('#1f5fbf', { metalness: .25, roughness: .38 }), dark = mat('#7d1c14'), lid = mat('#f2f2ee')
const drum = m => { const d = new T.Group(), b = new T.Mesh(drumBody, m); b.position.y = 1.25; d.add(b); for (const y of [.55, 1.25, 1.95]) { const r = new T.Mesh(ringG, m); r.rotation.x = Math.PI / 2; r.position.y = y; d.add(r) } const l = new T.Mesh(new T.CylinderGeometry(.8, .8, .06, 22), lid); l.position.y = 2.53; d.add(l); return d }
const pile = new T.Group(); scene.add(pile); const spots = []
for (let layer = 0; layer < 4; layer++) for (let q = 0; q < 9; q++) spots.push([(q % 3 - 1) * 2.15, layer * 2.6, (Math.floor(q / 3) - 1) * 2.15])
const drums = spots.map(p => { const d = drum(red); d.position.set(...p); d.scale.setScalar(.98); pile.add(d); return d })
const slab = new T.Mesh(new T.CylinderGeometry(5, 5.2, .5, 40), mat('#ffffff')); slab.position.y = -.2; pile.add(slab)
const hull = (() => { const s = new T.Shape(); s.moveTo(-4, -1.1); s.lineTo(2.4, -1.1); s.quadraticCurveTo(4.2, -.7, 4.9, 0); s.quadraticCurveTo(4.2, .7, 2.4, 1.1); s.lineTo(-4, 1.1); s.closePath(); return new T.ExtrudeGeometry(s, { depth: 1.2, bevelEnabled: false }).rotateX(-Math.PI / 2) })()
const boxes = ['#d6382b', '#f4c542', '#1f5fbf', '#ffffff'].map(x => mat(x)), hullM = mat('#10292c'), boxG = new T.BoxGeometry(1.25, .75, .8), cabin = new T.BoxGeometry(1, 2.4, 1.6)
const ship = () => { const s = new T.Group(); s.add(new T.Mesh(hull, hullM)); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) { const b = new T.Mesh(boxG, boxes[(i * 3 + j + k * 2) % 4]); b.position.set(i * 1.35 - 1.6, 1.6 + k * .8, (j - .5) * .9); s.add(b) } const h = new T.Mesh(cabin, boxes[3]); h.position.set(-3.3, 2.3, 0); s.add(h); s.scale.setScalar(.85); scene.add(s); return s }
const fleet = Array.from({ length: 14 }, ship)

// sailing lane
let tube, curve, dock = new T.Vector3()
function draw() {
  tube?.geometry.dispose(); if (tube) scene.remove(tube)
  const raw = lane()[(shut ? 'no_suez' : 'usual') + '_path'], pts = []
  raw.forEach(([x, y], i) => { const p = at(x, y, 1); if (i) { const q = at(...raw[i - 1], 1), n = Math.max(1, Math.ceil(q.angleTo(p) / .04)); for (let k = 1; k < n; k++) pts.push(q.clone().lerp(p, k / n).normalize().multiplyScalar(R + .5)) } pts.push(p.multiplyScalar(R + .5)) })
  curve = new T.CatmullRomCurve3(pts, false, 'centripetal'); curve.arcLengthDivisions = 900
  tube = new T.Mesh(new T.TubeGeometry(curve, 700, .38, 8), mat(shut ? '#d6382b' : '#ffffff', { emissive: shut ? '#d6382b' : '#ffffff', emissiveIntensity: .35 })); scene.add(tube)
  const [x, y] = data.c.usa[to]; dock = at(x - (to === 'Los Angeles' ? -7 : 6), y + 5); stand(pile, dock); pile.scale.setScalar(1.35)
  for (const [n, p] of Object.entries(pins)) { const on = n === from || n === to; p.on.visible = on; p.top.material.color.set(on ? '#d6382b' : '#ffffff'); p.top.scale.setScalar(on ? 1.45 : 1) }
}
const O = new T.Vector3()
function go(p, target, now) { orb.minDistance = target === O ? 135 : 26; if (now || calm) { cam.position.copy(p); orb.target.copy(target) } else fly = { a: cam.position.clone(), b: p, ta: orb.target.clone(), tb: target, t: 0 } }
const look = (where, dist, now) => go(where.clone().normalize().multiplyScalar(dist), O, now)
// Stand beside the drums, looking slightly down at them
function near() { const up = dock.clone().normalize(), south = new T.Vector3(0, -1, 0).projectOnPlane(up).normalize(), east = new T.Vector3().crossVectors(south, up); go(dock.clone().addScaledVector(up, 24).addScaledVector(south, 40).addScaledVector(east, 10), dock.clone().addScaledVector(up, 3)) }
let fly = null
const mid = () => curve.getPointAt(.5).add(at(...data.c.usa[to]).multiplyScalar(.45)).add(at(...data.c.india[from]).multiplyScalar(.45))

// words and numbers
function words() {
  const r = compare(miles(), c), low = r.hubCost < r.directCost, b = breakEven(miles(), c), most = Math.max(r.hubCost, r.directCost)
  $('verdict').textContent = low ? `Keep stock in ${to}` : 'Ship each order from India'
  $('why').textContent = `It costs ${usd(Math.abs(r.hubCost - r.directCost))} a year less on these numbers. ` + (b ? `The US warehouse is cheaper while each customer uses up to ${b.toFixed(b < 10 ? 1 : 0)} tonnes a month.` : 'No order size makes the US warehouse cheaper here.')
  $('bd').style.width = r.directCost / most * 100 + '%'; $('bh').style.width = r.hubCost / most * 100 + '%'; $('cd').textContent = usd(r.directCost); $('ch').textContent = usd(r.hubCost)
  $('bd').parentElement.classList.toggle('win', !low); $('bh').parentElement.classList.toggle('win', low)
  $('wd').textContent = Math.round(r.lead) + ' days'; $('wh').textContent = c.truck_days + ' days'; $('mi').textContent = miles().toLocaleString('en-US')
  const ex = (lane().no_suez - lane().usual) / (c.ship_knots * 24)
  $('suezNote').textContent = ex < .5 ? `This route crosses the Pacific, so Suez does not matter.` : shut ? `Going around Africa adds ${ex.toFixed(0)} days. The safety stock in ${to} rises only from ${compare(lane().usual, c).hubSafety.toFixed(1)} to ${r.hubSafety.toFixed(1)} tonnes, but every shipment is paid for ${ex.toFixed(0)} days longer.` : `Close it and watch the ships go around Africa.`
  if (!run) fill(r.hub)
}
function fill(t) { const n = Math.max(0, Math.round(t / perDrum())); drums.forEach((d, i) => d.visible = i < n); $('stock').textContent = `${Math.max(0, t).toFixed(1)} t in stock (1 drum = ${perDrum()} t)` }
const perDrum = () => { const r = compare(miles(), c); return Math.max(1, Math.ceil((r.hub * 1.6 + c.container_t) / drums.length)) }
const change = () => { stop(); draw(); words() }

for (const [id, set] of [['from', data.c.india], ['to', data.c.usa]]) { $(id).innerHTML = Object.keys(set).map(n => `<option>${n}</option>`).join(''); $(id).value = id === 'from' ? from : to; $(id).onchange = e => { id === 'from' ? from = e.target.value : to = e.target.value; change(); look(mid(), 330) } }
const show = { customers: v => v, use_t: v => v + ' t', delay_sd_days: v => '± ' + v + ' days', deliver: v => '$' + v, price: v => usd(v) }
for (const k in show) { const i = $(k); i.value = c[k]; const put = () => $(k + '_v').textContent = show[k](+i.value); put(); i.oninput = () => { c[k] = +i.value; put(); stop(); words() } }
$('suez').onclick = () => { shut = !shut; $('suez').setAttribute('aria-pressed', shut); $('suez').textContent = shut ? 'Open the Suez Canal' : 'Close the Suez Canal'; change(); look(at(shut ? 10 : 10, 5), 330) }

// a year in the warehouse
function stop() { if (!run) return; run = null; $('live').hidden = true; $('go').textContent = 'Run one year'; fleet.forEach(s => s.visible = false) }
$('go').onclick = () => { if (run) return stop(), words(); run = hub(miles(), c, seed++); run.clock = 0; $('live').hidden = false; $('result').textContent = ''; $('go').textContent = 'Stop'; look(dock.clone().lerp(curve.getPointAt(.8), .3), 255); if (innerWidth < 760) scrollTo({ top: 0 }) }
$('view').onclick = near; $('whole').onclick = () => look(mid(), 330)

const ray = new T.Raycaster(), hits = ports.children.map(p => p.children[2]); let down
gl.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; fly = null })
gl.domElement.addEventListener('pointerup', e => { if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; const b = gl.domElement.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); const h = ray.intersectObjects([ball, ...hits])[0]?.object.userData; if (h?.name) { h.side === 'from' ? from = h.name : to = h.name; $(h.side).value = h.name; change() } })

const place = (s, f) => { const p = curve.getPointAt(Math.min(.999, Math.max(.001, f))), up = p.clone().normalize(), fw = curve.getTangentAt(Math.min(.999, Math.max(.001, f))), side = new T.Vector3().crossVectors(fw, up).normalize(); s.position.copy(p); s.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3().crossVectors(up, side).normalize(), up, side)); s.visible = true }
new ResizeObserver(() => { const b = $('stage').getBoundingClientRect(); gl.setSize(b.width, b.height, false); cam.aspect = b.width / b.height; cam.fov = b.width < b.height ? 50 : 38; cam.updateProjectionMatrix() }).observe($('stage'))
let last = performance.now(), t0 = 0
gl.setAnimationLoop(now => {
  const dt = Math.min(.1, (now - last) / 1000); last = now; t0 += dt
  if (fly) { fly.t = Math.min(1, fly.t + dt / 1.3); const e = 1 - (1 - fly.t) ** 3, len = fly.a.length() + (fly.b.length() - fly.a.length()) * e; cam.position.copy(fly.a.clone().normalize().lerp(fly.b.clone().normalize(), e).normalize().multiplyScalar(len)); orb.target.lerpVectors(fly.ta, fly.tb, e); if (fly.t === 1) fly = null }
  if (run) {
    run.clock += dt * (calm ? 60 : 14)
    while (run.day < Math.min(365, Math.floor(run.clock))) run.step()
    fill(run.stock); const d = Math.min(365, run.clock); $('day').textContent = `Day ${Math.floor(d)}`; $('bar').style.width = d / 3.65 + '%'
    const L = trip(miles(), c), out = run.ships.map(s => (d - s.left) / (s.at - s.left)).map(f => (f * L - c.before_sailing_days) / (L - c.before_sailing_days - c.after_arrival_days)).filter(f => f > 0 && f < 1)
    fleet.forEach((s, i) => i < out.length ? place(s, out[i]) : s.visible = false); $('sea').textContent = `${out.length} ship${out.length === 1 ? '' : 's'} at sea`
    if (run.day >= 365) { const p = run.served / run.wanted * 100; const m = `This year ${p.toFixed(1)}% of demand was met on time. The warehouse was empty on ${run.short} day${run.short === 1 ? '' : 's'}.`; stop(); $('live').hidden = false; $('result').textContent = m; words() }
  } else fleet.forEach((s, i) => i < 3 && !calm ? place(s, (t0 * .012 + i / 3) % 1) : i < 3 ? place(s, (i + .5) / 3) : s.visible = false)
  orb.update(); gl.render(scene, cam)
})
draw(); look(mid(), 330, true); words(); window.__sea = { compare, breakEven, hub, data, cam }
