import { crearFlor } from './flor.js';
import { crearDesliza } from './desliza.js';
const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const corta = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), suave = x => { x = corta(x); return x * x * (3 - 2 * x); }, G = Math.PI / 180;

// WhatsApp
for (const a of $$('[data-wa]')) { a.href = 'https://wa.me/5492994058587?text=' + encodeURIComponent(a.dataset.wa); a.target = '_blank'; a.rel = 'noopener'; }

// Horario de hoy, con la hora de Neuquén
{
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Argentina/Salta', weekday: 'short', month: 'numeric', day: 'numeric' }).formatToParts(new Date()).map(x => [x.type, x.value]));
  const dia = { Mon: 'lunes', Tue: 'martes', Wed: 'miércoles', Thu: 'jueves', Fri: 'viernes', Sat: 'sábado', Sun: 'domingo' }[p.weekday];
  const feriado = ['1/1', '3/24', '4/2', '5/1', '5/25', '6/20', '7/9', '12/8', '12/25'].includes(p.month + '/' + p.day);
  $('#hoy').textContent = feriado ? 'Hoy es feriado: consultanos el horario' : dia === 'domingo' ? 'Hoy domingo, cerrado. Mañana desde las 9' : `Hoy ${dia}, ${dia === 'sábado' ? '9 a 18' : '9 a 12 y 13 a 20'}`;
}

// Precios
const solapas = $$('[role=tab]'), listas = $$('.lista'); let elegida = 0;
for (const l of listas) $$('tbody tr', l).forEach((r, i) => r.style.setProperty('--n', i));
const elegir = (i, foco) => { elegida = i; solapas.forEach((s, k) => { s.setAttribute('aria-selected', k === i); s.tabIndex = k === i ? 0 : -1; listas[k].hidden = k !== i; }); if (foco) solapas[i].focus(); medir(); };
solapas.forEach((s, i) => { s.onclick = () => elegir(i); s.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); elegir((i + d + 4) % 4, true); } }; });
for (const a of $$('[data-lista]')) a.addEventListener('click', () => elegir(+a.dataset.lista));

// La flor. Orden de colores: derecha, abajo a la derecha, abajo, abajo a la izquierda (y sus opuestos), como en el logo.
const lienzo = $('#flor'); let flor = null;
try { flor = crearFlor(lienzo, ['#A9D2DB', '#A5A4C9', '#88C8E1', '#C3ABCA']); } catch (e) { console.warn(e); }
if (!flor) document.documentElement.classList.add('sin-gl');

const logo1 = $('#logo-inicio'), logo2 = $('#logo-cierre'), dial = $('.dial'), pasos = $$('.paso'), precios = $('.precios'), diag = $('.diagnostico'), donde = $('.donde'), raiz = document.documentElement;
let W, H, movil, m = {}, y = scrollY, inicio = performance.now(), mx = 0, my = 0, ix = 0, iy = 0, vt = 0, baja, lejos;
const centro = l => { const r = $('.figura', l).getBoundingClientRect(), k = r.width / 214; return { x: r.left + 112 * k, y: r.top + scrollY + 112 * k, r: 95.5 * k }; };
function medir() {
  W = raiz.clientWidth; H = lienzo.clientHeight; movil = W <= 820;
  const t = e => e.getBoundingClientRect().top + scrollY;
  m = { a: centro(logo1), z: centro(logo2), dial: t(dial), dialFin: t(dial) + dial.offsetHeight - innerHeight, precios: t(precios), diag: t(diag), donde: t(donde) };
  m.px = movil ? W * .5 : W * .06; m.py = movil ? -H * .06 : innerHeight * .5; m.r = movil ? Math.max(H * 1.02, W * 2.05) : Math.max(W * .92, H * 1.25);
  raiz.style.setProperty('--px', m.px + 'px'); raiz.style.setProperty('--py', m.py + 'px');
  for (const p of pasos) { const u = p.lastElementChild; const alto = u.offsetTop + u.offsetHeight; p.style.setProperty('--alto', alto + 'px');
    // centro del texto visto desde la flor: acompaña al pétalo pero se inclina menos, para poder leerlo
    p._x = movil ? 0 : p.offsetLeft + p.offsetWidth / 2 - m.px; p._y = movil ? innerHeight * .19 - m.py + alto / 2 : 0; }
  flor?.medir(W, H);
}
const mezcla = (a, b, k) => { if (k <= 0) return a; if (k >= 1) return b; const o = {}; for (const i in a) o[i] = a[i] + (b[i] - a[i]) * k; return o; };
function estado(t) {
  const e = corta((t - inicio) / 2400), abre = 1 - Math.pow(1 - e, 4), foco = movil ? 90 : 0;
  // Dial: gira siempre junto con el scroll, sin frenar; apenas más lento con cada pétalo de frente
  const q = corta((y - m.dial) / (m.dialFin - m.dial)) * 3, p = q - .07 * Math.sin(q * Math.PI * 2);
  const plana = { abre: .13, curva: -.12, separa: 0, solo: 0, fuerza: 1, fondo: 1 };
  const A = { ...plana, x: m.a.x, y: m.a.y - y, r: m.a.r * (.35 + .65 * abre), giro: (1 - abre) * -150 * G, abre: 1.42 + (.13 - 1.42) * abre };
  const B = { x: m.px, y: m.py, r: m.r, giro: (foco - 45 - 45 * p) * G, abre: .3, curva: -.25, separa: 0, solo: 1, fuerza: .92, fondo: .36 };
  const giroC = (movil ? 90 : 180) - 45 - 45 * vt;
  const C = { ...B, x: movil ? W * .5 : W * 1.06, y: movil ? -H * .1 : H * .5, r: movil ? m.r : W * .8, giro: (giroC - 360) * G, fuerza: movil ? .36 : .5, fondo: .3 };
  const D = { ...plana, x: W * (movil ? .8 : .74), y: H * .5, r: movil ? W * .7 : W * .3, giro: -430 * G, abre: .35, curva: .5, separa: movil ? .7 : 1.02, fuerza: .55 };
  const k = suave((y - m.donde) / (m.z.y - H * .5 - m.donde));
  const Z = { ...plana, x: m.z.x, y: m.z.y - y, r: m.z.r * (.4 + .6 * k), giro: -360 * G + (k - 1) * 150 * G, abre: 1.3 + (.13 - 1.3) * k };
  const ab = suave(y / m.dial);
  let s = mezcla(A, B, ab); s.fuerza *= 1 - .4 * Math.sin(ab * Math.PI);
  s = mezcla(s, C, suave((y - m.dialFin) / (m.precios - m.dialFin)));
  s = mezcla(s, D, suave((y - m.diag + H) / (H * .9)));
  if (y > m.donde) s = Z;
  s.foco = (y > m.dialFin + H * .5 && !movil ? 180 : foco) * G; s.ix = iy * .2; s.iy = -ix * .28; s.papel = [1, 1, 1]; s.p = p; return s;
}
const saltos = $$('.salto'), desliza = crearDesliza();
function cuadro(t) {
  requestAnimationFrame(cuadro); if (document.hidden || !m.a) return;
  y = desliza.paso(t); ix += (mx - ix) * .05; iy += (my - iy) * .05; vt += (elegida - vt) * .09;
  const s = estado(t);
  if (flor) { flor.vigilar(t); if (y < m.donde + H * .3 || y > m.z.y - m.z.r * 1.4 - H) flor.pintar(s, t); }
  // la mujer del logo: entra de un salto y se va hacia arriba
  const e = 1 - Math.pow(1 - corta((t - inicio - 350) / 1500), 4), sale = corta(y / (H * .42));
  if (y < H) { saltos[0].style.transform = `translate(${(1 - e) * -26 + sale * 34}px,${(1 - e) * 60 - sale * 90 + Math.sin(t / 1300) * 1.6}px)`; saltos[0].style.opacity = Math.min(e * 1.4, 1 - sale); }
  else if (y > m.donde) { const k = suave((y - m.z.y + H) / (H * .5)); saltos[1].style.transform = `translate(${(1 - k) * -26}px,${(1 - k) * 60 + Math.sin(t / 1300) * 1.6}px)`; saltos[1].style.opacity = k; }
  // los textos giran pegados a su pétalo
  if (y > m.dial - H && y < m.dialFin + H) {
    const entra = suave((y - m.dial + H * .42) / (H * .4)), previa = (1 - entra) * .8;
    pasos.forEach((el, i) => { const d = i - s.p + (i ? 0 : previa), o = corta(1 - Math.abs(d) * 1.9) * (i ? 1 : entra); el.style.opacity = o; el.style.transform = `rotate(${d * 45}deg) translate(${el._x}px,${el._y}px) rotate(${d * -25}deg) translate(${-el._x}px,${-el._y}px)`; el.style.pointerEvents = o > .8 ? '' : 'none'; });
  }
  const l = y > H * .5, b = y > 24; if (l !== lejos) raiz.classList.toggle('lejos', lejos = l); if (b !== baja) raiz.classList.toggle('baja', baja = b);
}
medir(); requestAnimationFrame(cuadro); document.fonts.ready.then(medir);
new ResizeObserver(medir).observe(document.body); addEventListener('resize', medir);
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
// el enlace a Tratamientos y el foco por teclado llevan al paso correcto
pasos.forEach((el, i) => el.addEventListener('focusin', () => { if (el.style.pointerEvents === 'none') desliza.ir(m.dial + (m.dialFin - m.dial) * i / 3); }));
const v = $('video'); new IntersectionObserver(([x]) => { x.isIntersecting ? v.play().catch(() => {}) : v.pause(); }).observe(v);
window.__m = { info: () => flor?.info(), get m() { return m; } };
