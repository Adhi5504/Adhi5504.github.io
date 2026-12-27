// Operation of a standard six-transistor SRAM cell: circuit and simplified chip layout, moving in step.
(() => {
const box = document.getElementById('sram'); if (!box) return;
const $ = s => box.querySelector(s), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const st = (t, a, b) => { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t) };
// node voltages through one read, as a share of the supply. The cell stores Q = 0.
const V = t => { const wl = st(t, .2, .26) - st(t, .82, .88), drop = st(t, .34, .66); return { WL: wl, BL: .62 + .38 * st(t, 0, .14) - .38 * drop, BLB: 1, Q: .2 * st(t, .24, .32) * (1 - .5 * drop) * (1 - st(t, .82, .88)), QB: 1, OUT: st(t, 0, .06) * (1 - st(t, .7, .75)), PRE: st(t, 0, .03) - st(t, .14, .18), SE: st(t, .66, .7) - st(t, .84, .9), I: st(t, .25, .33) - st(t, .82, .87) } };
const mix = v => { const a = [92, 84, 86], b = [255, 255, 255]; return `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * v)).join()})` };

const mos = (x, y, side, p, id) => { const g = x + side * 16; return `<g data-m="${id}"><path class="ch" d="M${x} ${y - 20}V${y + 20}"/><path d="M${g} ${y - 18}V${y + 18}"/>${p ? `<circle cx="${g + side * 6}" cy="${y}" r="5"/>` : ''}<path d="M${g + side * (p ? 11 : 0)} ${y}H${x + side * 40}"/></g>` };
$('.circ').innerHTML = `<svg viewBox="0 0 640 500" role="img" aria-label="Circuit of a six-transistor SRAM cell between two bitlines, with a sense amplifier below">
<g class="w" data-n="WL"><path d="M100 30H540M150 30V202M490 30V202M130 202H170M470 202H510"/></g>
<g class="w" data-n="BL"><path d="M60 52V442H262M60 220H130"/></g><g class="w" data-n="BLB"><path d="M580 52V442H378M580 220H510"/></g>
<g class="w" data-n="VDD"><path d="M228 72H412M250 72V110M390 72V110"/></g><g class="w" data-n="GND"><path d="M228 374H412M250 330V374M390 330V374"/></g>
<g class="w" data-n="Q"><path d="M170 220H250M250 150V290M250 200H282a8 8 0 0 1 16 0H350M350 130V310"/></g><g class="w" data-n="QB"><path d="M470 220H390M390 150V290M390 240H358a8 8 0 0 0 -16 0H290M290 130V310"/></g>
${mos(250, 130, 1, 1, 'PU1')}${mos(250, 310, 1, 0, 'PD1')}${mos(390, 130, -1, 1, 'PU2')}${mos(390, 310, -1, 0, 'PD2')}
<g data-m="PG1"><path class="ch" d="M130 220H170"/></g><g data-m="PG2"><path class="ch" d="M470 220H510"/></g>
<circle class="dot" cx="250" cy="220" r="5"/><circle class="dot" cx="390" cy="220" r="5"/>
<g class="pre"><rect x="38" y="36" width="44" height="18" rx="3"/><rect x="558" y="36" width="44" height="18" rx="3"/></g>
<g class="sa"><path d="M262 420H378L352 466H288Z"/><path d="M320 466V492"/></g>
<path class="cur" d="M60 62V220H250V374"/>
<text x="60" y="26" class="c">Precharge</text><text x="320" y="20" class="c">Wordline WL</text><text x="22" y="330">BL</text><text x="592" y="330">BLB</text><text x="320" y="64" class="c">VDD</text><text x="320" y="394" class="c">Ground</text><text x="200" y="212" class="q">Q = 0</text><text x="404" y="212" class="q">QB = 1</text><text x="320" y="446" class="c sat">Sense</text><text x="334" y="492" class="out"></text></svg>`;

const ct = (x, y, n) => `<g data-n="${n}" class="ct"><rect x="${x - 12}" y="${y - 12}" width="24" height="24"/><path d="M${x - 7} ${y - 7}L${x + 7} ${y + 7}M${x + 7} ${y - 7}L${x - 7} ${y + 7}"/></g>`;
$('.lay6').innerHTML = `<svg viewBox="0 0 640 500" role="img" aria-label="Simplified chip layout of the same six-transistor cell">
<rect class="well" x="208" y="28" width="224" height="430"/>
<g class="nd"><rect x="80" y="50" width="50" height="385"/><rect x="510" y="50" width="50" height="385"/></g><g class="pd"><rect x="240" y="122" width="34" height="313"/><rect x="366" y="50" width="34" height="310"/></g>
<g class="po"><rect data-g="WL" x="34" y="140" width="142" height="22"/><rect data-g="WL" x="464" y="318" width="142" height="22"/><rect data-g="Q" x="244" y="140" width="362" height="22"/><rect data-g="QB" x="34" y="318" width="362" height="22"/></g>
<g class="mt"><path data-g="Q" d="M105 240H257V151"/><path data-g="QB" d="M535 240H383V329"/></g>
${ct(105, 75, 'BL')}${ct(105, 240, 'Q')}${ct(105, 410, 'GND')}${ct(257, 151, 'Q')}${ct(257, 410, 'VDD')}${ct(383, 75, 'VDD')}${ct(383, 329, 'QB')}${ct(535, 75, 'GND')}${ct(535, 240, 'QB')}${ct(535, 410, 'BLB')}
<path class="cur" d="M105 78V408"/>
<text x="105" y="38" class="c">BL</text><text x="535" y="38" class="c">Ground</text><text x="105" y="458" class="c">Ground</text><text x="535" y="458" class="c">BLB</text><text x="257" y="452" class="c">VDD</text><text x="383" y="44" class="c">VDD</text><text x="20" y="130">WL gate</text><text x="620" y="360" class="e">WL gate</text><text x="180" y="228" class="c q">Q = 0</text><text x="460" y="228" class="c q">QB = 1</text>
<g class="key"><rect class="nd1" x="40" y="478" width="16" height="14"/><text x="62" y="491">n-type silicon</text><rect class="pd1" x="190" y="478" width="16" height="14"/><text x="212" y="491">p-type silicon</text><rect class="po1" x="345" y="478" width="16" height="14"/><text x="367" y="491">Polysilicon gate</text><rect class="mt1" x="510" y="478" width="16" height="14"/><text x="532" y="491">Metal</text></g></svg>`;

const cur = [...box.querySelectorAll('.cur')], nodes = [...box.querySelectorAll('[data-n]')], mosf = [...box.querySelectorAll('[data-m]')], gates = [...box.querySelectorAll('[data-g]')], pre = $('.pre'), sa = $('.sa'), sat = $('.sat'), out = $('.out');
let t = 0, off = 0, live = 0, last = 0;
const draw = () => {
  const v = { ...V(t), VDD: 1, GND: 0 };
  for (const e of nodes) e.style.setProperty('--v', mix(v[e.dataset.n]));
  const on = { PG1: v.WL, PG2: v.WL, PD1: 1, PU2: 1, PU1: 0, PD2: 0 }; for (const e of mosf) e.style.setProperty('--on', on[e.dataset.m]);
  for (const e of gates) e.style.opacity = .42 + .58 * v[e.dataset.g];
  for (const e of cur) { e.style.opacity = v.I; e.style.strokeDashoffset = -off }
  pre.style.opacity = .3 + .7 * v.PRE; pre.classList.toggle('on', v.PRE > .5); sa.classList.toggle('on', v.SE > .5); sat.classList.toggle('on', v.SE > .5); out.textContent = t > .72 ? 'Out = 0' : '';
};
const tick = now => { if (!live) return; requestAnimationFrame(tick); const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; if (!calm && !document.body.classList.contains('still')) { t = (t + dt / 9) % 1; off += dt * 62 } draw() };
new IntersectionObserver(e => { const v = e[e.length - 1].isIntersecting; if (v && !live) { live = 1; last = performance.now(); requestAnimationFrame(tick) } else if (!v) live = 0 }, { rootMargin: '60px' }).observe(box);
if (calm) t = .5; draw(); window.__sram = x => { if (x != null) { t = x; draw() } return t };
})();
