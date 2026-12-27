// Live 3D for the car and the accumulator. Everything eases toward its target each frame, so motion stays smooth at any refresh rate.
(() => {
const LIB = '3d/lib/';   // three.js r128 and meshoptimizer 0.18.1, both MIT
const $ = i => document.getElementById(i), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const still = () => document.body.classList.contains('still');
const ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * t * (t * (6 * t - 15) + 10) };
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const seen = {};   // each script is fetched once, and models one after another so they do not slow each other down
const add = src => seen[src] = seen[src] || new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s) });
let libs; const three = () => libs = libs || add(LIB + 'three.min.js').then(() => Promise.all([add(LIB + 'GLTFLoader.js'), add(LIB + 'meshopt_decoder.js')])).then(() => MeshoptDecoder.ready);
let line = Promise.resolve();
const fetchModel = k => { const f = '3d/' + k + '.js'; return seen[f] || (seen[f] = 0, line = line.catch(() => {}).then(() => { delete seen[f]; return add(f) }), seen[f] = line) };
const model = async k => { await fetchModel(k); const s = atob(models[k]), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); delete models[k]; return new Promise((ok, no) => { const l = new THREE.GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder); l.parse(b.buffer, '', ok, no) }) };

function stage(img, exposure) {
  const box = img.parentElement, cv = document.createElement('canvas'); cv.className = 'live'; cv.setAttribute('aria-hidden', 'true'); img.after(cv);
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = exposure;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 1, .1, 40);
  // studio: grey room with soft white panels and one red panel, used for reflections
  const room = new THREE.Scene(), pane = (c, p, s) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...s), new THREE.MeshBasicMaterial({ color: new THREE.Color(...c), side: THREE.DoubleSide })); m.position.set(...p); room.add(m) };
  pane([.16, .16, .17], [0, 0, 0], [20, 14, 20]); pane([7, 7, 7], [-5, 6, 4], [5, .2, 3]); pane([5, 5, 5], [2, 6.5, -3], [9, .2, 1.6]); pane([3.2, 3.2, 3.3], [-9, 2, 2], [.2, 5, 3]); pane([1.6, .5, .45], [9, 2, 0], [.2, 5, 3]); pane([.02, .02, .02], [0, -6, 0], [18, .2, 18]);
  const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(room, .035).texture; pm.dispose();
  const sun = (c, i, x, y, z) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); scene.add(l) };
  sun(0xffffff, 1.5, -3, 4.5, 4); sun(0xffffff, .5, 3, 3, 3); sun(0xff4038, .35, 4, 2, -3);
  let w = 0, h = 0;
  const fit = () => { const q = img.getBoundingClientRect ? { w: img.offsetWidth, h: img.offsetHeight } : 0; if (q.w === w && q.h === h || !q.w) return; w = q.w; h = q.h; r.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth < 760 ? 1.75 : 2)); r.setSize(w, h, false); cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.style.left = img.offsetLeft + 'px'; cv.style.top = img.offsetTop + 'px'; cam.aspect = w / h };
  // horizontal field of view stays fixed until the box is wider than the picture's shape
  const lens = (hfov, shape) => { const t = Math.tan(hfov * Math.PI / 360); cam.fov = Math.atan(cam.aspect < shape ? t / cam.aspect : t / shape) * 360 / Math.PI; cam.updateProjectionMatrix() };
  return { r, scene, cam, cv, fit, lens, show() { cv.classList.add('in'); img.classList.add('out') } };
}
function run(el, tick) {
  let on = false, last = 0, id = 0;
  const f = t => { if (!on) return; id = requestAnimationFrame(f); const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; tick(dt, t / 1000) };
  const io = new IntersectionObserver(e => { const v = e[e.length - 1].isIntersecting; if (v && !on) { on = true; last = performance.now(); id = requestAnimationFrame(f) } else if (!v) { on = false; cancelAnimationFrame(id) } }, { rootMargin: '80px' }); io.observe(el);
}

// projects the livery from the side: uses each point's place on the car, so the model file needs no texture data
function wrap(mesh, root) {
  root.updateWorldMatrix(true, true); const M = root.matrixWorld.clone().invert().multiply(mesh.matrixWorld), a = mesh.geometry.attributes.position, uv = new Float32Array(a.count * 2), v = new THREE.Vector3();
  for (let i = 0; i < a.count; i++) { v.set(a.getX(i), a.getY(i), a.getZ(i)).applyMatrix4(M); uv[i * 2] = (4.45 - v.z) / 3; uv[i * 2 + 1] = 1 - v.y / 1.3 }
  mesh.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
function paint() {   // side view of the livery: x runs nose to tail, y is height
  const c = document.createElement('canvas'), W = c.width = 4096, H = c.height = 2048, g = c.getContext('2d');
  const X = y => (y + 4.45) / 3 * W, Y = z => (1 - z / 1.3) * H, line = (y, o) => .20 + .135 * (y + 4.4) + o;
  const band = (a, b, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(X(-4.5), Y(line(-4.5, a))); g.lineTo(X(-1.4), Y(line(-1.4, a))); g.lineTo(X(-1.4), b === null ? H : Y(line(-1.4, b))); g.lineTo(X(-4.5), b === null ? H : Y(line(-4.5, b))); g.fill() };
  g.fillStyle = '#101012'; g.fillRect(0, 0, W, H); band(-.045, null, '#e9e9e9'); band(0, -.028, '#cf0f1a');
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t;
}

async function car() {
  const spin = $('spin'), img = $('carimg'), btn = $('body'); await three(); const g = await model('car'), s = stage(img, .95);
  const piv = new THREE.Group(), root = g.scene, tex = paint(), P = []; root.position.set(-1.51, 0, -2.88); piv.add(root); s.scene.add(piv);
  // where each panel floats to when it is off the car: x side, y up, z forward
  const away = { nose: [0, .10, .42], side: [.8, .1, .05], sideL: [-.8, .1, .05], rear: [0, .55, -.45] }, lag = { rear: 0, side: .14, sideL: .14, nose: .28 };
  root.traverse(o => { const m = /^P_([a-zA-Z]+)_/.exec(o.name); if (m) { const mats = []; o.traverse(q => { if (q.isMesh) { if (q.material.name === 'body') wrap(q, root); q.material = q.material.name === 'body' ? new THREE.MeshPhysicalMaterial({ map: tex, roughness: .28, clearcoat: 1, clearcoatRoughness: .06 }) : q.material.clone(); q.material.side = THREE.DoubleSide; mats.push(q.material) } }); P.push({ o, p: o.position.clone(), d: away[m[1]], lag: lag[m[1]], mats }) } });
  let ang = 55 * Math.PI / 180, want = ang, vel = 0, held = false, px = 0, drag = 0, body = calm ? 1 : 0, goal = 1, seen = 0;
  const tick = dt => {
    s.fit(); const idle = calm || still() || held ? 0 : .42;
    if (held) { vel = damp(vel, drag / Math.max(dt, .008), 14, dt); want += drag; drag = 0 } else { vel = damp(vel, idle, 1.7, dt); want += vel * dt }
    ang = damp(ang, want, 16, dt); piv.rotation.y = ang; spin.setAttribute('aria-valuenow', Math.round(((ang * 180 / Math.PI) % 360 + 360) % 360));
    body = calm ? goal : body + Math.sign(goal - body) * Math.min(Math.abs(goal - body), dt / 1.9);
    for (const q of P) { const off = 1 - ease((body - q.lag) / .72); q.o.position.set(q.p.x + q.d[0] * off, q.p.y + q.d[1] * off, q.p.z + q.d[2] * off); q.o.visible = off < .995; const op = 1 - ease((off - .15) / .8); for (const m of q.mats) { const tr = op < .999; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true } m.opacity = op } }
    s.cam.position.set(0, 1.95, 7.02); s.lens(30.5, 1.875); s.cam.lookAt(0, .55, 0); s.r.render(s.scene, s.cam);
  };
  spin.addEventListener('pointerdown', e => { held = true; px = e.clientX; vel = 0; try { spin.setPointerCapture(e.pointerId) } catch {} });
  spin.addEventListener('pointermove', e => { if (held) { drag += (e.clientX - px) * 5.2 / Math.max(320, spin.offsetWidth); px = e.clientX } });
  for (const x of ['pointerup', 'pointercancel']) spin.addEventListener(x, () => { held = false; vel = Math.max(-7, Math.min(7, vel)) });
  spin.addEventListener('keydown', e => { const d = { ArrowLeft: -.35, ArrowRight: .35 }[e.key]; if (d) { e.preventDefault(); want += d } });
  btn.onclick = () => { goal = goal ? 0 : 1; btn.textContent = goal ? 'Take bodywork off' : 'Put bodywork on'; btn.setAttribute('aria-pressed', !!goal) };
  s.fit(); s.r.compile(s.scene, s.cam); tick(.016); s.show(); run(spin, tick); window.__car = () => ({ ang, body });
}

async function pack() {
  const sec = $('pack'), img = $('packimg'), li = [...$('parts').children], when = [.03, .16, .32, .46, .60, .78]; await three(); const g = await model('acc'), s = stage(img, .82);
  const piv = new THREE.Group(), root = g.scene, E = []; root.position.set(-1.5, 0, -2.34); piv.add(root); s.scene.add(piv);
  root.traverse(o => { if (o.userData && o.userData.d) { const d = o.userData.d; E.push({ o, p: o.position.clone(), d: [d[0], d[2], -d[1]], a: o.userData.a, b: o.userData.b }) } });
  // deeper orange for the high-voltage parts, as on the real cables
  root.traverse(o => { if (o.isMesh && !o.material.userData.done) { const m = o.material, c = m.color; m.userData.done = 1; if (c.r > .55 && c.g > .08 && c.g < .5 && c.b < .1) c.setRGB(.78, .052, .002) } });
  let f = 0, sway = 0;
  const tick = (dt, t) => {
    s.fit(); const q = sec.getBoundingClientRect(), raw = Math.min(1, Math.max(0, -q.top / (q.height - innerHeight))), goal = Math.min(1, Math.max(0, (raw - .04) / .86));
    f = calm ? goal : damp(f, goal, 5.5, dt); if (Math.abs(goal - f) < 1e-5) f = goal;
    if (!calm && !still()) sway += dt; const up = ease(f / .5);
    E.forEach((e, i) => { const k = ease((f - e.a) / (e.b - e.a)), fl = k * .0045 * Math.sin(sway * 1.1 + i * 1.7); e.o.position.set(e.p.x + e.d[0] * k, e.p.y + e.d[1] * k + fl, e.p.z + e.d[2] * k) });
    piv.rotation.y = (-38 + 30 * ease(f) + 3.2 * Math.sin(sway * .45) * (.35 + .65 * up)) * Math.PI / 180;
    s.cam.position.set(0, 2.45, 3.56); s.lens(17.6 + 8.6 * ease(f / .62), 1.333); s.cam.lookAt(-.03, .30, .08); s.r.render(s.scene, s.cam);
    let k = 0; when.forEach((w, i) => { if (f >= w) k = i; li[i].classList.toggle('on', f >= w) }); li.forEach((l, i) => l.classList.toggle('now', i === k));
  };
  s.fit(); s.r.compile(s.scene, s.cam); tick(.016, 0); s.show(); run(sec, tick); window.__pack = () => f;
}
window.live3d = { car, pack, warm: () => three().then(() => fetchModel('car')).then(() => fetchModel('acc')) };
})();
