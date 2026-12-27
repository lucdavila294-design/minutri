/* Mi Nutri — contador de calorías personal (PWA). Todo el estado vive en el teléfono (localStorage)
   y se respalda en el almacenamiento nativo y en archivos de respaldo. La IA usa la API de Anthropic. */
(() => {
'use strict';

/* ============ utilidades ============ */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const r0 = n => Math.round(+n || 0);
const r1 = n => Math.round((+n || 0) * 10) / 10;
const fmt = n => r0(n).toLocaleString('es-PY');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const dk = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const fromKey = k => { const [a, b, c] = k.split('-').map(Number); return new Date(a, b - 1, c); };
const addDays = (k, n) => { const d = fromKey(k); d.setDate(d.getDate() + n); return dk(d); };
const today = () => dk(new Date());
const hhmm = t => new Date(t).toLocaleTimeString('es-PY', { hour: '2-digit', minute: '2-digit', hour12: false });
const DOW = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
const MEALS = [['desayuno', 'Desayuno'], ['almuerzo', 'Almuerzo'], ['merienda', 'Merienda'], ['cena', 'Cena'], ['snack', 'Snack']];
const mealName = id => (MEALS.find(m => m[0] === id) || [0, 'Comida'])[1];
const mealNow = () => { const h = new Date().getHours(); return h < 11 ? 'desayuno' : h < 15 ? 'almuerzo' : h < 19 ? 'merienda' : h < 23 ? 'cena' : 'snack'; };
const THEMES = [['Mango', '#FFD23F'], ['Coral', '#FF8F6B'], ['Menta', '#5FD4A6'], ['Cielo', '#6CB8FF'], ['Lila', '#B99BFF'], ['Rosa', '#FF93C2']];

/* ============ íconos ============ */
const sv = (d, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  home: sv('<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>', 2.2),
  hex: sv('<path d="M12 2 20.5 7v10L12 22 3.5 17V7z"/><path d="m12 8 1.2 2.6 2.8.3-2.1 1.9.6 2.8L12 14.2 9.5 15.6l.6-2.8L8 10.9l2.8-.3z"/>', 2),
  chart: sv('<path d="M5 20V12M12 20V5M19 20v-9"/>', 2.6),
  plus: sv('<path d="M12 5v14M5 12h14"/>', 2.6),
  gear: sv('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  x: sv('<path d="M6 6l12 12M18 6 6 18"/>', 2.4),
  back: sv('<path d="M15 5l-7 7 7 7"/>', 2.4),
  fwd: sv('<path d="m9 5 7 7-7 7"/>', 2.4),
  cam: sv('<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.6"/>', 2.2),
  img: sv('<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="m21 16-5-5-9 9"/>'),
  search: sv('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', 2.4),
  text: sv('<path d="M4 6V4h12v2M10 4v14M7 18h6M15 12h6M18 12v8"/>', 2.2),
  mark: sv('<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/>', 2.2),
  barcode: sv('<path d="M4 5v14M7 5v14M11 5v14M14 5v14M17 5v14M20 5v14"/>', 2),
  dumbbell: sv('<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>', 2.6),
  scale: sv('<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M8.5 9.5a5 5 0 0 1 7 0L13 12"/>', 2.2),
  drop: sv('<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>', 2.2),
  flame: sv('<path d="M12 22c4 0 7-2.7 7-7 0-3-1.6-5.6-3.6-7.6.1 2-1 3.5-2.4 3.6C13.5 7.5 12 4.5 9 2c.3 4-4 6.2-4 12 0 4.3 3 8 7 8z"/>', 2),
  fork: sv('<path d="M7 3v8a2 2 0 0 0 2 2v8M11 3v8M3 3v8a2 2 0 0 0 2 2M17 21V3c2.2 1.3 3.5 3.8 3.5 7S19 14 17 14"/>', 2),
  bolt: sv('<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>', 2.2),
  moon: sv('<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>', 2.2),
  restart: sv('<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/>', 2.2),
  brain: sv('<path d="M9 3a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 3 3V3zM15 3a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-3 3V3z"/>', 2),
  mic: sv('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>', 2.2),
  chat: sv('<path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z"/>', 2.2),
  swap: sv('<path d="M8 4v16M8 4 5 7M8 4l3 3M16 20V4M16 20l-3-3M16 20l3-3"/>', 2),
  chev: sv('<path d="m9 6 6 6-6 6"/>', 2.4),
  bell: sv('<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0"/>', 2.2),
  music: sv('<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>', 2),
  palette: sv('<path d="M12 3a9 9 0 1 0 0 18c1.1 0 2-.9 2-2 0-.6-.2-1-.5-1.4-.3-.4-.5-.8-.5-1.3 0-1 .9-1.8 2-1.8H17a4 4 0 0 0 4-4c0-4.2-4-7.5-9-7.5z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10.5" cy="7" r="1.2"/><circle cx="15" cy="7.5" r="1.2"/>', 2),
  layout: sv('<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>', 2),
  ruler: sv('<path d="M3 17 17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2"/>', 2),
  cloud: sv('<path d="M7 18a5 5 0 0 1-.5-10A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9z"/>', 2.2),
  key: sv('<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M15 8l2 2"/>', 2.2),
  clock: sv('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 2.2),
  target: sv('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>', 2.2),
  pie: sv('<path d="M21 12A9 9 0 1 1 12 3v9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>', 2),
  activity: sv('<path d="M3 12h4l3-8 4 16 3-8h4"/>', 2.2),
  trash: sv('<path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3"/>', 2),
  star: sv('<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>', 2),
  sparkle: sv('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>', 2),
  heart: sv('<path d="M12 20s-8-4.8-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15.2 12 20 12 20z"/>', 2),
  refresh: sv('<path d="M20 11A8 8 0 0 0 5.3 7M4 13a8 8 0 0 0 14.7 4M5 3v4h4M19 21v-4h-4"/>', 2.2),
  edit: sv('<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/>', 2),
  check: sv('<path d="m5 12 5 5 9-10"/>', 2.6),
};
const EXI = { walk: ['#FDE7EF', '#E5487A'], run: ['#E3F7F1', '#1FA67A'], mountain: ['#E9E7FF', '#6C5CE7'], bike: ['#FFF1DB', '#F08A00'], gym: ['#FDE6E6', '#E04848'], hiit: ['#E5F0FF', '#3B7BF2'], stretch: ['#FFE9E9', '#E85D5D'], dance: ['#FFF7D6', '#C99700'], row: ['#E8F1FF', '#3A6FD8'], swim: ['#E0F6FF', '#1593C9'], ball: ['#FFEDEA', '#E2583E'], racket: ['#EAF4FF', '#2F7DD3'], fight: ['#FBE8FF', '#B03FD1'], home: ['#EEF6E8', '#4A9A2B'], heart: ['#FFE8EC', '#E23B5B'] };

/* ============ estado ============ */
const KEY = 'nutri.v1';
const DEF = {
  v: 1, profile: null, goals: {}, days: {}, weights: {}, coins: 0, claimed: {}, saved: [], plans: {}, repairs: [],
  fast: { start: null, history: [] },
  set: { theme: '#FFD23F', sound: true, haptics: true, unit: 'kg', mealsPerDay: 3, winStart: '11:00', winEnd: '22:00', order: ['consumed', 'burn', 'meals', 'plan', 'water', 'score', 'fiber', 'fast', 'weight'], toggles: {}, appKey: '', lastSync: 0 },
  reminders: [
    { id: 'desayuno', title: '¿Qué desayunaste? 🍳', body: 'Registrá tu desayuno en segundos con una foto.', time: '08:00', on: true, meal: 'desayuno', skipIfLogged: true },
    { id: 'almuerzo', title: 'Hora del almuerzo 🍽️', body: 'Sacale una foto a tu plato antes de comer.', time: '12:30', on: true, meal: 'almuerzo', skipIfLogged: true },
    { id: 'merienda', title: 'Merienda ☕', body: '¿Tomaste algo? No olvides registrarlo.', time: '16:30', on: false, meal: 'merienda', skipIfLogged: true },
    { id: 'cena', title: 'Registrá tu cena 🌙', body: 'Cerrá el día con todo anotado.', time: '20:30', on: true, meal: 'cena', skipIfLogged: true },
    { id: 'agua1', title: 'Tomá agua 💧', body: 'Un vaso ahora te acerca a tu meta.', time: '10:00', on: true },
    { id: 'agua2', title: 'Tomá agua 💧', body: 'Un vaso ahora te acerca a tu meta.', time: '15:00', on: true },
    { id: 'agua3', title: 'Tomá agua 💧', body: 'Último empujón para tu meta de agua.', time: '18:00', on: true },
    { id: 'peso', title: 'Hora de pesarte ⚖️', body: 'En ayunas y después del baño, así es más preciso.', time: '07:00', on: false },
    { id: 'racha', title: '¡No pierdas tu racha! 🔥', body: 'Registrá al menos una comida hoy.', time: '21:30', on: true, meal: 'any', skipIfLogged: true },
  ],
};
let S;
try { S = Object.assign(structuredClone(DEF), JSON.parse(localStorage.getItem(KEY) || 'null') || {}); } catch (e) { S = structuredClone(DEF); }
S.set = Object.assign(structuredClone(DEF.set), S.set || {});
DEF.set.order.forEach(c => { if (!S.set.order.includes(c)) S.set.order.push(c); });
const ui = { tab: 'home', date: today(), statWeek: 0, fab: false };

let syncT, statusT;
function save(opts = {}) {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Memoria del teléfono llena'); }
  mirror(); pushWidget();
  if (!opts.local) { clearTimeout(statusT); statusT = setTimeout(scheduleAll, 1500); }
}
const day = k => S.days[k] || (S.days[k] = { foods: [], water: 0, ex: [] });
const dayOr = k => S.days[k] || { foods: [], water: 0, ex: [] };

/* ============ cálculos ============ */
function auto(p) {
  const bmr = 10 * p.kg + 6.25 * p.cm - 5 * p.age + (p.sex === 'm' ? 5 : -161);
  const tdee = bmr * p.act;
  const delta = { perder: -[250, 500, 750][p.pace], mantener: 0, ganar: [200, 350, 500][p.pace] }[p.goal];
  const kcal = Math.max(p.sex === 'm' ? 1500 : 1200, tdee + delta);
  const pro = p.kg * (p.goal === 'perder' ? 2 : p.goal === 'ganar' ? 1.8 : 1.6);
  const fat = kcal * 0.27 / 9;
  const carb = Math.max(50, (kcal - pro * 4 - fat * 9) / 4);
  return { kcal: r0(kcal / 10) * 10, pro: r0(pro), carb: r0(carb), fat: r0(fat), fiber: r0(kcal / 1000 * 14), water: Math.round(p.kg * 35 / 250) * 250, burn: r0(bmr * (p.act - 1.2) + 150), fast: 14, weight: p.goalKg || p.kg, bmr: r0(bmr), tdee: r0(tdee) };
}
const T = () => Object.assign(auto(S.profile), Object.fromEntries(Object.entries(S.goals).filter(([, v]) => v != null && v !== '')));
function tot(k) {
  const d = dayOr(k), t = { kcal: 0, pro: 0, carb: 0, fat: 0, fiber: 0, burn: 0, n: d.foods.length, score: 0, scored: 0, cats: { comida: 0, postre: 0, snack: 0, bebida: 0 } };
  d.foods.forEach(f => {
    t.kcal += f.kcal; t.pro += f.pro; t.carb += f.carb; t.fat += f.fat; t.fiber += f.fiber || 0;
    if (f.score) { t.score += f.score; t.scored++; }
    t.cats[f.cat || 'comida'] = (t.cats[f.cat || 'comida'] || 0) + 1;
  });
  (d.ex || []).forEach(e => t.burn += e.kcal);
  t.avgScore = t.scored ? t.score / t.scored : 0;
  return t;
}
const logged = k => (S.days[k]?.foods.length > 0) || S.repairs.includes(k);
function streak() {
  let n = 0, k = today();
  if (!logged(k)) k = addDays(k, -1);
  while (logged(k)) { n++; k = addDays(k, -1); }
  return n;
}
function lostStreak() { // racha perdida ayer que se puede recuperar
  const y = addDays(today(), -1);
  if (logged(y)) return 0;
  let n = 0, k = addDays(y, -1);
  while (logged(k) && n < 400) { n++; k = addDays(k, -1); }
  return n;
}
const lastWeight = () => { const ks = Object.keys(S.weights).sort(); return ks.length ? S.weights[ks.at(-1)] : S.profile?.kg; };
const wDisp = kg => S.set.unit === 'lb' ? r1(kg * 2.20462) : r1(kg);
const wUnit = () => S.set.unit;
const scoreLabel = s => s >= 85 ? 'Excelente' : s >= 70 ? 'Muy buena' : s >= 55 ? 'Buena' : s >= 40 ? 'Regular' : 'Mejorable';

/* ============ sonido y vibración ============ */
let actx;
function tone(seq) {
  if (!S.set.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    let t = actx.currentTime;
    seq.forEach(([f, d, type = 'sine', v = .18]) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d); t += d * .7;
    });
  } catch (e) {}
}
const sfx = {
  pop: () => { tone([[660, .08], [990, .12]]); buzz(12); },
  coin: () => { tone([[988, .08, 'square', .08], [1319, .22, 'square', .08]]); buzz([10, 30, 10]); },
  success: () => { tone([[523, .1], [659, .1], [784, .1], [1047, .25]]); buzz([15, 40, 15]); },
  tap: () => buzz(8),
};
function buzz(p) { if (!S.set.haptics) return; try { if (window.Native?.isNative) window.Native.Haptics.impact({ style: (Array.isArray(p) ? window.Native.ImpactStyle.Medium : window.Native.ImpactStyle.Light) }); else navigator.vibrate?.(p); } catch (e) {} }

/* ============ confeti ============ */
function confetti() {
  const c = $('#confetti'), x = c.getContext('2d');
  c.width = innerWidth * devicePixelRatio; c.height = innerHeight * devicePixelRatio; x.scale(devicePixelRatio, devicePixelRatio);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cols = [S.set.theme, '#151517', '#F25C6B', '#4C8DFF', '#34C27A', '#F5A524'];
  const P = Array.from({ length: 140 }, () => ({ x: innerWidth / 2, y: innerHeight * .4, vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4, r: Math.random() * 6 + 4, c: cols[Math.random() * cols.length | 0], a: Math.random() * 6, s: Math.random() * .3 - .15 }));
  let f = 0;
  (function loop() {
    x.clearRect(0, 0, innerWidth, innerHeight);
    P.forEach(p => { p.vy += .35; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.s; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore(); });
    if (++f < 150) requestAnimationFrame(loop); else x.clearRect(0, 0, innerWidth, innerHeight);
  })();
}

/* ============ UI genérica ============ */
function toast(t) { const e = document.createElement('div'); e.className = 'toast'; e.textContent = t; document.body.appendChild(e); setTimeout(() => e.remove(), 2400); }
let layer = [], ignorePop = 0;
function openSheet(html, mount) {
  const bg = document.createElement('div'); bg.className = 'sheet-bg';
  bg.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;
  bg.addEventListener('click', e => { if (e.target === bg) closeTop(); });
  bg.style.zIndex = 40 + layer.length * 2; document.body.appendChild(bg); layer.push(bg); history.pushState({ l: layer.length }, '');
  mount && mount(bg.querySelector('.sheet'));
  return bg.querySelector('.sheet');
}
function openFull(html, mount, cls = '') {
  const el = document.createElement('div'); el.className = 'full ' + cls; el.innerHTML = html;
  el.style.zIndex = 40 + layer.length * 2; el.style.zIndex = 40 + layer.length * 2; document.body.appendChild(el); layer.push(el); history.pushState({ l: layer.length }, '');
  mount && mount(el);
  return el;
}
function closeTop(fromPop) {
  const el = layer.pop(); if (!el) return;
  if (el._cleanup) el._cleanup();
  const inner = el.classList.contains('sheet-bg') ? el.querySelector('.sheet') : el;
  inner.classList.add('closing'); el.style.pointerEvents = 'none'; setTimeout(() => el.remove(), 240);
  if (!fromPop) { ignorePop++; history.back(); }
}
function closeAll() { const n = layer.length; while (layer.length) closeTop(true); if (n) { ignorePop++; history.go(-n); } }
addEventListener('popstate', () => { if (ignorePop) { ignorePop--; return; } if (ui.fab) { toggleFab(false); return; } if (layer.length) closeTop(true); });
const xbtn = (a = 'close') => `<button class="xbtn" data-a="${a}" aria-label="Cerrar">${I.x}</button>`;

function countUp(el, to, dur = 700) {
  if (!el) return; const from = +el.dataset.v || 0; el.dataset.v = to;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || from === to) { el.textContent = fmt(to); return; }
  const t0 = performance.now();
  (function f(t) { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = fmt(from + (to - from) * e); if (p < 1) requestAnimationFrame(f); })(t0);
}
const ring = (pct, size, stroke, color, track = 'var(--line)') => {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, v = clamp(pct, 0, 1);
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" style="transform:rotate(-90deg)"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${track}" stroke-width="${stroke}"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - v)}" style="transition:stroke-dashoffset 1s cubic-bezier(.2,.8,.2,1)"/></svg>`;
};

/* ============ IA (Claude Opus 5.5, directo desde el teléfono) ============ */
const MODEL = 'claude-opus-5-5';
let apiKey = '';
const N = window.Native || {};
async function loadKey() { try { apiKey = (await N.Preferences.get({ key: 'anthropic_key' })).value || ''; } catch (e) { apiKey = localStorage.getItem('anthropic_key') || ''; } }
async function storeKey(k) { apiKey = k; try { await N.Preferences.set({ key: 'anthropic_key', value: k }); } catch (e) { localStorage.setItem('anthropic_key', k); } }
let claude = null;
function client() {
  if (!apiKey) throw Object.assign(new Error('Cargá tu API key de Anthropic en Ajustes → API key'), { code: 'nokey' });
  if (!claude || claude._k !== apiKey) { claude = window.makeClaude(apiKey); claude._k = apiKey; }
  return claude;
}
const BASE = { model: MODEL, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' };
const FOOD_PROMPT = `Sos un nutricionista experto en comida de Paraguay y Latinoamérica.
Identificá cada alimento o bebida por separado, estimá el peso en gramos de forma realista y calculá calorías, macros y fibra para ESA porción.
Si hay una foto, para cada alimento indicá dónde está su centro en la imagen (x e y de 0 a 100, desde arriba a la izquierda).
Clasificá la comida en category: "comida", "postre", "snack" o "bebida".
health_score: 1 a 10 según calidad nutricional. tip: un consejo corto y concreto (máx 120 caracteres), en español de Paraguay usando "vos".
Si la imagen no es comida, devolvé items vacío y explicalo en tip.
Respondé SOLO con JSON válido, sin texto extra, con esta forma:
{"title":"nombre corto del plato","category":"comida","health_score":7,"tip":"...","items":[{"name":"...","grams":150,"kcal":0,"protein":0,"carbs":0,"fat":0,"fiber":0,"x":50,"y":50}]}`;
function aiError(e) {
  if (e.code === 'nokey') return e;
  const st = e.status;
  const msg = st === 401 ? 'Tu API key no es válida. Revisala en Ajustes.' : st === 429 ? 'Demasiadas consultas seguidas, esperá un momento.' : st === 400 && /credit/i.test(e.message || '') ? 'Tu cuenta de Anthropic no tiene saldo.' : !navigator.onLine ? 'Sin conexión a internet.' : 'No se pudo conectar con la IA. Probá de nuevo.';
  return Object.assign(new Error(msg), { status: st });
}
const jsonOf = t => { const a = t.indexOf('{'), b = t.lastIndexOf('}'); return JSON.parse(t.slice(a, b + 1)); };
async function ai(body) {
  try {
    const c = client(), content = [];
    let prompt;
    if (body.mode === 'food') {
      if (body.image) content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: body.image } });
      prompt = FOOD_PROMPT + (body.text ? `\n\nDescripción del usuario: "${String(body.text).slice(0, 600)}"` : '');
    } else if (body.mode === 'exercise') {
      prompt = `Estimá calorías quemadas por una persona de ${+body.kg || 70} kg haciendo "${String(body.text).slice(0, 120)}" durante ${+body.min || 30} minutos. Respondé SOLO JSON: {"kcal":numero}`;
    } else if (body.mode === 'plan') {
      prompt = `Sos nutricionista en Paraguay. Armá un plan de comidas para HOY para esta persona: ${String(body.context).slice(0, 1500)}
Usá comida accesible en Paraguay, variada y rica. Respondé SOLO JSON:
{"meals":[{"meal":"desayuno|almuerzo|merienda|cena|snack","name":"...","kcal":0,"protein":0,"carbs":0,"fat":0,"minutes":10,"ingredients":["..."],"steps":["..."]}]}`;
    }
    content.push({ type: 'text', text: prompt });
    const msg = await c.beta.messages.create({ ...BASE, max_tokens: 8000, output_config: { effort: body.mode === 'plan' ? 'medium' : 'low' }, messages: [{ role: 'user', content }] });
    if (msg.stop_reason === 'refusal') throw Object.assign(new Error('La IA no pudo analizar esto.'), { code: 'refusal' });
    return jsonOf(msg.content.filter(b => b.type === 'text').map(b => b.text).join(''));
  } catch (e) { throw e.code === 'refusal' || e instanceof SyntaxError ? Object.assign(new Error(e.code ? e.message : 'Respuesta inesperada, probá de nuevo.'), { code: 'x' }) : aiError(e); }
}
async function aiChat(system, messages, onText) {
  try {
    const stream = client().beta.messages.stream({ ...BASE, max_tokens: 4000, output_config: { effort: 'low' }, system, messages });
    stream.on('text', () => {});
    let out = '';
    stream.on('text', t => { out += t; onText(out); });
    const m = await stream.finalMessage();
    if (m.stop_reason === 'refusal' || !out.trim()) { out += (out ? '\n' : '') + '(No puedo responder eso.)'; onText(out); }
    return out;
  } catch (e) { throw aiError(e); }
}

/* ============ respaldo (archivo) ============ */
function exportData() { const c = JSON.parse(JSON.stringify(S)); return JSON.stringify(c); }
function importData(txt) {
  const data = JSON.parse(txt); if (!data || !data.profile) throw new Error('El respaldo no es válido');
  S = Object.assign(structuredClone(DEF), data); S.set = Object.assign(structuredClone(DEF.set), data.set || {}); save(); scheduleAll();
}
// Copia de seguridad en el almacenamiento nativo, además de localStorage.
let mirrorT;
function mirror() { clearTimeout(mirrorT); mirrorT = setTimeout(() => { try { N.Preferences?.set({ key: 'state_backup', value: JSON.stringify(S) }); } catch (e) {} }, 1500); }
async function restoreMirror() {
  if (S.profile) return false;
  try { const v = (await N.Preferences.get({ key: 'state_backup' })).value; if (v) { const d = JSON.parse(v); if (d.profile) { S = Object.assign(structuredClone(DEF), d); S.set = Object.assign(structuredClone(DEF.set), d.set || {}); localStorage.setItem(KEY, v); return true; } } } catch (e) {}
  return false;
}

/* ============ notificaciones locales (las programa el teléfono) ============ */
const LN = N.LocalNotifications;
async function notifPerm() { if (!LN) return 'unsupported'; try { return (await LN.checkPermissions()).display; } catch (e) { return 'unsupported'; } }
async function enablePush() {
  if (!LN) { toast('Las notificaciones funcionan en la app instalada'); return false; }
  const p = await LN.requestPermissions();
  if (p.display !== 'granted') { toast('Permiso de notificaciones denegado. Activalo en Ajustes del teléfono.'); return false; }
  try { const ex = await LN.checkExactNotificationSetting?.(); if (ex && ex.exact_alarm !== 'granted') await LN.changeExactNotificationSetting?.(); } catch (e) {}
  await scheduleAll(); return true;
}
// Canal de importancia alta (5) para que Android muestre los recordatorios como ventana emergente.
// La importancia de un canal no se puede cambiar una vez creado: si hay que cambiarla, usar otro id.
const CH = 'recordatorios_alta';
let chReady = false;
async function ensureChannel() { if (chReady || !LN?.createChannel) return; try { await LN.createChannel({ id: CH, name: 'Recordatorios', description: 'Comidas, agua y peso', importance: 5, visibility: 1, vibration: true }); chReady = true; } catch (e) { console.warn('canal', e); } }
async function scheduleAll() {
  if (!LN) return;
  try {
    if ((await LN.checkPermissions()).display !== 'granted') return;
    const pend = await LN.getPending();
    if (pend.notifications.length) await LN.cancel({ notifications: pend.notifications.map(n => ({ id: n.id })) });
    if (!S.profile) return; // sin perfil (datos borrados / recalculando): no quedan recordatorios
    await ensureChannel();
    const now = Date.now(), list = [], tk = today(), st = statusPayload();
    S.reminders.forEach((r, i) => {
      if (!r.on || !/^\d{1,2}:\d{2}$/.test(r.time || '')) return;
      const [h, m] = r.time.split(':').map(Number);
      for (let d = 0; d < 7; d++) {
        const at = fromKey(addDays(tk, d)); at.setHours(h, m, 0, 0);
        if (at.getTime() <= now + 30000) continue;
        if (d === 0 && r.skipIfLogged && st.logged.includes(r.meal)) continue; // ya registraste esa comida hoy
        list.push({ id: 1000 + i * 10 + d, title: r.title, body: r.body, schedule: { at, allowWhileIdle: true }, channelId: CH, smallIcon: 'ic_stat_nutri', iconColor: '#FFB800', extra: { a: r.meal ? 'scan' : r.id.startsWith('agua') ? 'water' : r.id === 'peso' ? 'weight' : '' } });
      }
    });
    if (list.length) await LN.schedule({ notifications: list });
  } catch (e) { console.warn('notif', e); }
}
async function testNotif() { await ensureChannel(); await LN.schedule({ notifications: [{ id: 999, title: '¡Listo! 🎉', body: 'Las notificaciones de Mi Nutri funcionan.', schedule: { at: new Date(Date.now() + 3000), allowWhileIdle: true }, channelId: CH, smallIcon: 'ic_stat_nutri', iconColor: '#FFB800' }] }); }
function statusPayload() {
  const k = today(), foods = dayOr(k).foods;
  return { date: k, logged: [...new Set(foods.map(f => f.meal))].concat(foods.length ? ['any'] : []) };
}
const pushStatus = () => scheduleAll();

/* ============ render principal ============ */
const app = $('#app');
function render() {
  document.documentElement.style.setProperty('--theme', S.set.theme);
  document.querySelector('meta[name=theme-color]').content = ui.tab === 'stats' ? getComputedStyle(document.body).backgroundColor : S.set.theme;
  if (N.isNative) { const dark = matchMedia('(prefers-color-scheme: dark)').matches && (ui.tab === 'stats' || !S.profile); N.SystemBars.setStyle({ style: dark ? N.SystemBarsStyle.Dark : N.SystemBarsStyle.Light }).catch(() => {}); }
  if (!S.profile) return onboarding();
  ({ home: renderHome, retos: renderRetos, stats: renderStats })[ui.tab]();
  renderDock();
}
function renderDock() {
  let d = $('#dock');
  if (!d) { d = document.createElement('div'); d.id = 'dock'; d.className = 'dock'; document.body.appendChild(d); }
  d.innerHTML = `<div class="wrap"><nav class="tabs">${[['home', I.home, 'Inicio'], ['retos', I.hex, 'Retos'], ['stats', I.chart, 'Estadísticas']].map(([t, ic, n]) => `<button class="${ui.tab === t ? 'on' : ''}" data-a="tab" data-v="${t}" aria-label="${n}">${ic}</button>`).join('')}</nav>
  <button class="fab ${ui.fab ? 'open' : ''}" data-a="fab" aria-label="Agregar">${I.plus}</button></div>`;
}

/* ---------- inicio ---------- */
// Meta de calorías del día: con "Sumar ejercicio" activo, lo quemado se suma a la meta.
const kcalGoal = (G, t) => G.kcal + (S.goals.addEx ? t.burn : 0);
function renderHome() {
  const k = ui.date, t = tot(k), G = T(), d = dayOr(k), isToday = k === today();
  const meta = kcalGoal(G, t), left = meta - t.kcal;
  const wk0 = addDays(today(), -6);
  let strip = ''; for (let i = 0; i < 7; i++) { const kk = addDays(wk0, i); strip += `<button data-a="day" data-v="${kk}" class="${kk === k ? 'on' : ''} ${logged(kk) ? 'done' : ''}">${DOW[fromKey(kk).getDay()]}<b>${fromKey(kk).getDate()}</b></button>`; }
  const title = isToday ? 'Hoy' : k === addDays(today(), -1) ? 'Ayer' : fromKey(k).toLocaleDateString('es-PY', { weekday: 'long', day: 'numeric' });
  const pct = clamp(t.kcal / meta, 0, 1), arcLen = Math.PI * 130;
  const cards = S.set.order.filter(id => !(S.set.hidden || []).includes(id)).map(id => CARD[id] && CARD[id](k, t, G, d)).filter(Boolean).join('');
  app.innerHTML = `<section class="screen tinted"><div class="hero">
    <div class="hero-top"><h1>${esc(title[0].toUpperCase() + title.slice(1))}</h1>
      <div class="row" style="gap:8px"><button class="pill" data-a="streak" aria-label="Ver racha"><span class="flame">${I.flame.replace('<svg', '<svg width="18" height="18" fill="#FF6B2C" stroke="#FF6B2C"')}</span>${streak()}</button>
      <button class="iconbtn" data-a="coach" aria-label="Coach IA">${I.chat}</button><button class="iconbtn" data-a="settings" aria-label="Ajustes">${I.gear}</button></div></div>
    <div class="weekstrip">${strip}</div>
    <div class="gauge"><svg viewBox="0 0 300 170"><path d="M20 160 A130 130 0 0 1 280 160" fill="none" stroke="rgba(0,0,0,.12)" stroke-width="22" stroke-linecap="round"/>
      <path d="M20 160 A130 130 0 0 1 280 160" fill="none" stroke="${left < 0 ? '#E0413A' : 'var(--theme-ink)'}" stroke-width="22" stroke-linecap="round" stroke-dasharray="${arcLen}" stroke-dashoffset="${arcLen}" id="arc"/></svg>
      <div class="val"><strong id="leftv" data-v="0">0</strong><span>${left >= 0 ? 'kcal restantes' : 'kcal de más'}</span></div></div>
    <div class="hero-sub"><div><b>${fmt(t.kcal)}</b>consumidas</div><div><b>${fmt(t.burn)}</b>quemadas</div><div><b>${fmt(G.kcal)}</b>meta</div></div>
  </div><div class="wrap"><div class="cards stagger">${cards}</div>
  <button class="reorder" data-a="reorder">${I.swap.replace('<svg', '<svg width="18" height="18"')} Cambiar orden</button></div></section>`;
  requestAnimationFrame(() => {
    countUp($('#leftv'), Math.abs(left));
    const a = $('#arc'); if (a) a.style.cssText = `transition:stroke-dashoffset 1.1s cubic-bezier(.2,.8,.2,1);stroke-dashoffset:${arcLen * (1 - pct)}`;
    document.querySelectorAll('.bar i[data-w]').forEach(b => b.style.width = b.dataset.w + '%');
    document.querySelectorAll('[data-count]').forEach(e => countUp(e, +e.dataset.count));
  });
}
const tog = id => !!S.set.toggles[id];
const more = id => `<button class="more" data-a="cardmenu" data-v="${id}" aria-label="Opciones">•••</button>`;
const plusBtn = (a, v = '') => `<button class="plus" data-a="${a}" data-v="${v}" aria-label="Agregar">${I.plus}</button>`;
const CARD = {
  consumed(k, t, G) {
    const alt = tog('consumed'), val = alt ? kcalGoal(G, t) - t.kcal : t.kcal;
    const m = (n, v, g, c) => `<div><div class="n">${n}</div><div class="v">${r0(v)}<span>/${g} g</span></div><div class="bar"><i data-w="${clamp(v / g * 100, 0, 100)}" style="background:${c}"></i></div></div>`;
    return `<div class="card">${plusBtn('fab')}<div class="lbl"><button data-a="toggle" data-v="consumed">${alt ? 'Calorías restantes' : 'Calorías consumidas'} ${I.swap.replace('<svg', '<svg width="14" height="14"')}</button></div>
      <div class="big"><span data-count="${val}">0</span></div>
      <div class="macrow">${m('Carbohid.', t.carb, G.carb, 'var(--carb)')}${m('Grasas', t.fat, G.fat, 'var(--fat)')}${m('Proteínas', t.pro, G.pro, 'var(--pro)')}</div>
      <div class="foot"><span>Meta: ${fmt(G.kcal)} kcal</span>${more('consumed')}</div></div>`;
  },
  burn(k, t, G) {
    const alt = tog('burn'), val = alt ? t.burn : Math.max(0, G.burn - t.burn);
    return `<div class="card">${plusBtn('exercise')}<div class="lbl"><button data-a="toggle" data-v="burn">${alt ? 'Calorías quemadas' : 'Calorías por quemar'} ${I.swap.replace('<svg', '<svg width="14" height="14"')}</button></div>
      <div class="big"><span data-count="${val}">0</span></div>
      ${(dayOr(k).ex || []).map(e => `<div class="list"><button class="it" data-a="exdetail" data-v="${e.id}"><span class="thumb" style="background:${EXI[e.icon]?.[0] || 'var(--soft)'};color:${EXI[e.icon]?.[1] || 'inherit'}">${I.dumbbell}</span><span class="t"><b>${esc(e.name)}</b><span>${e.min} min</span></span><span class="k">−${fmt(e.kcal)}</span></button></div>`).join('')}
      <div class="foot"><span>Meta: ${fmt(G.burn)} kcal</span>${more('burn')}</div></div>`;
  },
  meals(k, t, G, d) {
    const fs = d.foods.slice().sort((a, b) => a.t - b.t);
    return `<div class="card"><div class="lbl">Comidas de ${k === today() ? 'hoy' : 'este día'}</div>
      ${fs.length ? `<div class="list" style="margin-top:6px">${fs.map(f => `<button class="it" data-a="food" data-v="${f.id}">${f.img ? `<img class="thumb" src="${f.img}" alt="">` : `<span class="thumb">${esc(f.name[0].toUpperCase())}</span>`}<span class="t"><b>${esc(f.name)}</b><span>${fmt(f.kcal)} kcal • ${mealName(f.meal)} ${hhmm(f.t)}</span></span>${f.score ? `<span class="badge">${f.score}/10</span>` : ''}</button>`).join('')}</div>`
      : `<div class="empty" style="font-size:20px">Todavía no registraste comidas</div>`}
      <button class="cta" data-a="scan">${I.cam.replace('<svg', '<svg width="20" height="20"')} Escanear comida</button></div>`;
  },
  plan(k) {
    const p = S.plans[k];
    return `<div class="card"><div class="lbl">Plan de comidas ${p ? `<span class="badge">${fmt(p.meals.reduce((a, m) => a + m.kcal, 0))} kcal</span>` : ''}</div>
      ${p ? `<div class="list" style="margin-top:6px">${p.meals.map((m, i) => `<button class="it" data-a="recipe" data-v="${i}"><span class="thumb" style="background:var(--theme);color:var(--theme-ink)">${I.fork}</span><span class="t"><b>${esc(m.name)}</b><span>${fmt(m.kcal)} kcal • ${r0(m.minutes)} min • ${mealName(m.meal)}</span></span>${I.chev.replace('<svg', '<svg width="18" height="18" style="color:var(--mut)"')}</button>`).join('')}</div>
        <button class="cta" data-a="genplan">${I.refresh.replace('<svg', '<svg width="18" height="18"')} Generar otro plan</button>`
      : `<div class="empty" style="font-size:20px">Tu menú del día, a medida</div><p class="sub" style="margin:6px 0 0">La IA arma desayuno, almuerzo, merienda y cena según tus metas.</p>
        <button class="cta" data-a="genplan">${I.sparkle.replace('<svg', '<svg width="18" height="18"')} Generar mi plan de hoy</button>`}</div>`;
  },
  water(k, t, G, d) {
    const n = Math.max(6, Math.ceil(G.water / 250)), f = Math.floor((d.water || 0) / 250);
    const wa = ui.waterAnim && ui.waterAnim.k === k ? ui.waterAnim : null; // vasos que se llenan o vacían en este render
    let g = ''; for (let i = 0; i < Math.min(n, 11); i++) g += `<button class="glass ${i < f ? 'f' : ''}${wa && i >= wa.a && i < wa.b ? ' new' : ''}${wa && i >= wa.b && i < wa.a ? ' drain' : ''}${i === f ? ' next' : ''}" style="--dl:${wa ? Math.abs(i - Math.min(wa.a, wa.b)) * 110 : 0}ms" data-a="glass" data-v="${i}" aria-label="Vaso ${i + 1}"><i></i>${i === f ? '<b>+</b>' : ''}</button>`;
    return `<div class="card">${plusBtn('water', 250)}<div class="lbl">Agua</div><div class="big"><span data-count="${d.water || 0}">0</span><small>ml</small></div>
      <div class="glasses">${g}</div>
      <div class="foot"><span>Meta: ${fmt(G.water)} ml</span>${more('water')}</div></div>`;
  },
  score(k, t) {
    const s = r0(t.avgScore * 10), good = dayOr(k).foods.filter(f => f.score >= 7).length;
    return `<div class="card"><div class="lbl">Puntuación nutricional</div>
      <div class="scorering">${ring(s / 100, 56, 6, s >= 70 ? 'var(--ok)' : s >= 50 ? 'var(--carb)' : 'var(--bad)')}<b style="position:absolute;inset:0;display:grid;place-items:center;font-size:15px">${s || 0}</b></div>
      ${t.scored ? `<div class="big" style="padding-right:64px">${scoreLabel(s)}</div><span class="sub">${t.scored} comida${t.scored > 1 ? 's' : ''} con puntaje</span>` : `<div class="empty">Aún sin<br>puntuación</div>`}
      <div class="hexes">${[0, 1, 2, 3].map(i => `<div class="hex ${i < good ? 'on' : ''}" style="animation-delay:${i * .08}s">${i < good ? I.star.replace('<svg', '<svg width="22" height="22" fill="currentColor"') : ''}</div>`).join('')}</div>
      <p class="sub" style="text-align:center;margin:4px 0 0">Ganá una estrella por cada comida con 7+ puntos</p></div>`;
  },
  fiber(k, t, G) {
    const lv = t.fiber >= G.fiber ? 'Excelente' : t.fiber >= G.fiber * .6 ? 'Bueno' : t.fiber > 0 ? 'Bajo' : 'Nivel diario';
    return `<div class="card"><div class="lbl">Fibra</div><div class="scorering">${ring(t.fiber / G.fiber, 56, 6, 'var(--fib)')}</div>
      <div class="big" style="${t.fiber ? '' : 'color:var(--mut)'}">${lv}</div><div class="bar" style="margin-top:10px"><i data-w="${clamp(t.fiber / G.fiber * 100, 0, 100)}" style="background:var(--fib)"></i></div>
      <div class="foot"><span>${r1(t.fiber)} / ${G.fiber} g</span>${more('fiber')}</div></div>`;
  },
  fast(k, t, G) {
    const st = fastState(), h = st.ms / 3.6e6;
    return `<div class="card"><div class="lbl">Ayuno ${S.fast.start ? '<span class="badge" style="background:#E7F8EE;color:var(--ok)">en curso</span>' : ''}</div>
      <div class="scorering">${ring(h / G.fast, 56, 6, '#8B6CFF')}</div>
      <div class="big">${Math.floor(h)}<small>h</small> ${String(Math.floor((h % 1) * 60)).padStart(2, '0')}<small>min</small></div>
      <span class="sub">${S.fast.start ? 'de ayuno · meta ' + G.fast + ' h' : st.last ? 'desde tu última comida' : 'Empezá tu primer ayuno'}</span>
      <button class="cta" data-a="fasttoggle">${I.moon.replace('<svg', '<svg width="18" height="18"')} ${S.fast.start ? 'Terminar ayuno' : 'Empezar ayuno'}</button></div>`;
  },
  weight(k, t, G) {
    const w = lastWeight(), diff = w - G.weight;
    return `<div class="card">${plusBtn('weight')}<div class="lbl">Peso</div><div class="big">${wDisp(w)}<small>${wUnit()}</small></div>
      <div class="foot"><span>${Math.abs(diff) < .1 ? '¡Estás en tu meta! 🎉' : `${wDisp(Math.abs(diff))} ${wUnit()} por ${diff > 0 ? 'encima' : 'debajo'} de la meta: ${wDisp(G.weight)} ${wUnit()}`}</span>${more('weight')}</div></div>`;
  },
};
function fastState() {
  if (S.fast.start) return { ms: Date.now() - S.fast.start };
  let last = 0; [today(), addDays(today(), -1)].forEach(k => dayOr(k).foods.forEach(f => last = Math.max(last, f.t)));
  return { ms: last ? Date.now() - last : 0, last };
}

/* ---------- retos ---------- */
function weekKeys(offset = 0) { // lunes a domingo
  const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + offset * 7);
  return Array.from({ length: 7 }, (_, i) => { const x = new Date(d); x.setDate(d.getDate() + i); return dk(x); });
}
function challenges() {
  const k = today(), t = tot(k), G = T(), d = dayOr(k), wk = weekKeys().filter(x => x <= k);
  const calOk = x => { const tt = tot(x); return tt.n && tt.kcal >= G.kcal * .9 && tt.kcal <= G.kcal * 1.05; };
  const fastsThisWeek = S.fast.history.filter(f => wk.includes(dk(new Date(f.end))) && (f.end - f.start) / 3.6e6 >= G.fast).length;
  const daily = [
    { id: 'first', icon: I.restart, n: 'Empezar el día', d: 'Registrá tu primera comida', v: Math.min(1, d.foods.length), max: 1, rw: 15 },
    { id: 'three', icon: I.fork, n: 'Mantenete constante', d: 'Registrá comidas 3 veces', v: Math.min(3, d.foods.length), max: 3, rw: 25 },
    { id: 'bal', icon: I.bolt, n: 'Balance calórico', d: 'Llegá al 90% de tu meta sin pasarte', v: Math.min(r0(t.kcal), r0(G.kcal * .9)), max: r0(G.kcal * .9), ok: calOk(k), rw: 35 },
    { id: 'mind', icon: I.brain, n: 'Comé conscientemente', d: 'Obtené 70+ puntos en 3 comidas', v: Math.min(3, d.foods.filter(f => f.score >= 7).length), max: 3, rw: 35 },
    { id: 'h2o', icon: I.drop, n: 'Hidratación', d: 'Llegá a tu meta de agua', v: Math.min(d.water || 0, G.water), max: G.water, rw: 20 },
  ];
  const weekly = [
    { id: 'wcal', icon: I.bolt, n: 'Control de calorías', d: 'Cumplí tu meta de calorías 5 días', v: Math.min(5, wk.filter(calOk).length), max: 5, rw: 150 },
    { id: 'wh2o', icon: I.drop, n: 'Héroe de la hidratación', d: 'Cumplí tu meta de agua 5 días', v: Math.min(5, wk.filter(x => (dayOr(x).water || 0) >= G.water).length), max: 5, rw: 100 },
    { id: 'wkg', icon: I.scale, n: 'Seguí tu progreso', d: 'Registrá tu peso', v: Math.min(1, wk.filter(x => S.weights[x] != null).length), max: 1, rw: 100 },
    { id: 'wfast', icon: I.moon, n: 'Flujo de ayuno', d: 'Cumplí tu meta de ayuno 3 veces', v: Math.min(3, fastsThisWeek), max: 3, rw: 100 },
    { id: 'wstreak', icon: I.flame, n: 'Mantené la racha', d: 'Registrá comidas 5 días', v: Math.min(5, wk.filter(logged).length), max: 5, rw: 150 },
    { id: 'wpro', icon: I.dumbbell, n: 'Proteína al día', d: 'Llegá a tu meta de proteína 4 días', v: Math.min(4, wk.filter(x => tot(x).pro >= G.pro * .95).length), max: 4, rw: 120 },
  ];
  const wid = weekKeys()[0];
  daily.forEach(c => { c.key = c.id + '@' + k; c.done = c.ok ?? c.v >= c.max; c.claimed = !!S.claimed[c.key]; });
  weekly.forEach(c => { c.key = c.id + '@' + wid; c.done = c.v >= c.max; c.claimed = !!S.claimed[c.key]; });
  return { daily, weekly };
}
function renderRetos() {
  const { daily, weekly } = challenges();
  const now = new Date(), hLeft = 23 - now.getHours(), dLeft = 7 - ((now.getDay() + 6) % 7) - 1;
  const lost = lostStreak();
  const item = c => `<div class="ch ${c.done ? 'done' : ''}"><div class="ico">${c.done ? I.check : c.icon}</div><div class="t"><b>${c.n}</b><span>${c.d}</span>
    <div class="pr"><div class="bar"><i data-w="${clamp(c.v / c.max * 100, 0, 100)}"></i><em>${fmt(c.v)} / ${fmt(c.max)}</em></div>
    ${c.claimed ? `<span class="rw" style="color:var(--ok)">${I.check.replace('<svg', '<svg width="16" height="16"')}</span>` : c.done ? `<button class="claim" data-a="claim" data-v="${c.key}" data-r="${c.rw}">+${c.rw}</button>` : `<span class="rw">${c.rw} <span class="coin">B</span></span>`}</div></div></div>`;
  app.innerHTML = `<section class="screen tinted"><div class="wrap stagger">
    <div class="ptitle"><h1 style="color:var(--theme-ink)">Retos</h1><span class="coins"><span class="coin">B</span><span data-count="${S.coins}">0</span></span></div>
    ${lost >= 2 ? `<div class="card" style="margin-bottom:12px"><div class="row"><div style="font-size:40px" class="flame">${I.flame.replace('<svg', '<svg width="44" height="44" fill="#FF6B2C" stroke="#FF6B2C"')}</div><div style="flex:1"><b style="font-size:17px">¿Recuperar tu racha de ${lost} días?</b><div class="sub" style="margin:2px 0 0">Ayer no registraste nada.</div></div></div>
      <button class="btn" data-a="repair" ${S.coins < 300 ? 'disabled' : ''}>Recuperar por 300 <span class="coin">B</span></button></div>` : ''}
    <div class="card" style="margin-bottom:12px"><div class="sec"><span>Diario <span class="tag">${daily.filter(c => c.done).length}/${daily.length}</span></span><span>${hLeft}h restantes</span></div>${daily.map(item).join('')}</div>
    <div class="card"><div class="sec"><span>Semanal <span class="tag">${weekly.filter(c => c.done).length}/${weekly.length}</span></span><span class="left">${dLeft}d ${hLeft}h restantes</span></div>${weekly.map(item).join('')}</div>
    <p class="sub" style="text-align:center;color:var(--theme-ink);opacity:.7;margin-top:14px">Usá tus monedas para recuperar rachas perdidas.</p>
  </div></section>`;
  requestAnimationFrame(() => { document.querySelectorAll('.bar i[data-w]').forEach(b => b.style.width = b.dataset.w + '%'); document.querySelectorAll('[data-count]').forEach(e => countUp(e, +e.dataset.count)); });
}

/* ---------- estadísticas ---------- */
function renderStats() {
  const wk = weekKeys(ui.statWeek), G = T(), tk = today();
  const ts = wk.map(k => tot(k));
  const sum = ts.reduce((a, t) => { a.n += t.n; Object.keys(t.cats).forEach(c => a.c[c] = (a.c[c] || 0) + t.cats[c]); return a; }, { n: 0, c: {} });
  const label = ui.statWeek === 0 ? 'Esta semana' : fromKey(wk[0]).toLocaleDateString('es-PY', { day: '2-digit', month: 'short' }) + ' – ' + fromKey(wk[6]).toLocaleDateString('es-PY', { day: '2-digit', month: 'short' });
  const days = wk.map(k => `<em class="${k === tk ? 'today' : ''}">${DOW[fromKey(k).getDay()]}</em>`);
  const bars = (vals, goal, color, fmtV = fmt) => {
    const mx = Math.max(goal * 1.25, ...vals, 1);
    return `<div class="chart">${vals.map((v, i) => `<div class="c">${v ? `<s>${fmtV(v)}</s>` : ''}<i class="${goal && v > goal * 1.05 && color === 'cal' ? 'over' : ''}" style="height:${v / mx * 100}%;${color !== 'cal' ? 'background:' + color : ''};animation-delay:${i * .04}s"></i>${days[i]}</div>`).join('')}
      ${goal ? `<div class="goal" style="bottom:calc(22px + ${goal / mx} * (100% - 22px))"></div>` : ''}</div>`;
  };
  const scored = ts.filter(t => t.scored), avgS = scored.length ? r0(scored.reduce((a, t) => a + t.avgScore * 10, 0) / scored.length) : 0;
  const maxS = scored.length ? r0(Math.max(...scored.map(t => t.avgScore * 10))) : 0;
  const totP = ts.reduce((a, t) => a + t.pro * 4, 0), totC = ts.reduce((a, t) => a + t.carb * 4, 0), totF = ts.reduce((a, t) => a + t.fat * 9, 0), totM = totP + totC + totF || 1;
  const gm = G.pro * 4 + G.carb * 4 + G.fat * 9;
  const foods = {}; wk.forEach(k => dayOr(k).foods.forEach(f => foods[f.name] = (foods[f.name] || 0) + 1));
  const top = Object.entries(foods).sort((a, b) => b[1] - a[1]);
  const ws = Object.keys(S.weights).sort().map(k => [k, S.weights[k]]);
  const card = (title, body) => `<div class="card"><div class="lbl">${title}</div>${body}</div>`;
  const avg = arr => { const a = arr.filter(Boolean); return a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0; };
  app.innerHTML = `<section class="screen"><div class="wrap">
    <div class="stat-head"><div><h1>Estadísticas</h1><p>${label}</p></div><div class="arrows"><button data-a="wk" data-v="-1" aria-label="Semana anterior">${I.back}</button><button data-a="wk" data-v="1" ${ui.statWeek >= 0 ? 'disabled' : ''} aria-label="Semana siguiente">${I.fwd}</button></div></div>
    <div class="cards stagger">
    <div class="card sum"><div style="position:relative;width:130px;height:130px">${ring(sum.n ? 1 : 0, 130, 14, 'var(--ink)')}<div style="position:absolute;inset:0;display:grid;place-items:center;text-align:center"><div><b style="font-size:30px" data-count="${sum.n}">0</b><div class="sub" style="margin:0">Total</div></div></div></div>
      <div class="counts">${[['comida', 'Comidas', 'var(--fat)'], ['postre', 'Postres', 'var(--fib)'], ['snack', 'Snacks', 'var(--pro)'], ['bebida', 'Bebidas', 'var(--carb)']].map(([c, n, col]) => `<div><b><span class="dot" style="background:${col}"></span>${sum.c[c] || 0}</b><span>${n}</span></div>`).join('')}</div></div>
    ${card('Puntuación nutricional', `<div class="trio"><div><b>${avgS}</b><span>Punt. prom.</span></div><div><b>${maxS}</b><span>Punt. máxima</span></div><div><b>${scored.length}</b><span>Días con puntaje</span></div></div>${bars(ts.map(t => r0(t.avgScore * 10)), 70, 'var(--ok)', String)}`)}
    ${card('Calorías', `<div class="trio"><div><b>${fmt(avg(ts.map(t => t.kcal)))}</b><span>Promedio/día</span></div><div><b>${fmt(G.kcal)}</b><span>Meta</span></div><div><b>${wk.filter(k => { const t = tot(k); return t.n && t.kcal <= G.kcal * 1.05 && t.kcal >= G.kcal * .9; }).length}</b><span>Días en meta</span></div></div>${bars(ts.map(t => t.kcal), G.kcal, 'cal')}`)}
    ${card('Balance de macronutrientes', `<div class="chart">${ts.map((t, i) => { const m = t.pro * 4 + t.carb * 4 + t.fat * 9; return `<div class="c">${m ? `<div class="stack" style="height:100%;animation-delay:${i * .04}s"><span style="flex:${t.carb * 4};background:var(--carb)"></span><span style="flex:${t.fat * 9};background:var(--fat)"></span><span style="flex:${t.pro * 4};background:var(--pro)"></span></div>` : ''}${days[i]}</div>`; }).join('')}</div>
      <div class="legend"><span><i class="dot" style="background:var(--carb)"></i>Carbos ${r0(totC / totM * 100)}% <small>(meta ${r0(G.carb * 4 / gm * 100)}%)</small></span><span><i class="dot" style="background:var(--fat)"></i>Grasas ${r0(totF / totM * 100)}% <small>(meta ${r0(G.fat * 9 / gm * 100)}%)</small></span><span><i class="dot" style="background:var(--pro)"></i>Proteínas ${r0(totP / totM * 100)}% <small>(meta ${r0(G.pro * 4 / gm * 100)}%)</small></span></div>`)}
    ${card('Proteínas', `<div class="trio"><div><b>${r0(avg(ts.map(t => t.pro)))} g</b><span>Promedio/día</span></div><div><b>${G.pro} g</b><span>Meta</span></div><div><b>${ts.filter(t => t.pro >= G.pro * .95).length}</b><span>Días en meta</span></div></div>${bars(ts.map(t => r0(t.pro)), G.pro, 'var(--pro)')}`)}
    ${card('Agua', `<div class="trio"><div><b>${fmt(avg(wk.map(k => dayOr(k).water || 0)))}</b><span>ml prom./día</span></div><div><b>${fmt(G.water)}</b><span>Meta ml</span></div><div><b>${wk.filter(k => (dayOr(k).water || 0) >= G.water).length}</b><span>Días en meta</span></div></div>${bars(wk.map(k => dayOr(k).water || 0), G.water, 'var(--wat)')}`)}
    ${card('Fibra', `<div class="trio"><div><b>${r1(avg(ts.map(t => t.fiber)))} g</b><span>Promedio/día</span></div><div><b>${G.fiber} g</b><span>Meta</span></div><div><b>${ts.filter(t => t.fiber >= G.fiber).length}</b><span>Días en meta</span></div></div>${bars(ts.map(t => r1(t.fiber)), G.fiber, 'var(--fib)', String)}
      ${ts.some(t => t.n) && avg(ts.map(t => t.fiber)) < G.fiber * .6 ? `<p class="sub" style="margin:10px 0 0"><b style="color:var(--ink)">Tu fibra está baja.</b> Sumá frutas con cáscara, verduras, poroto, lentejas o avena.</p>` : ''}`)}
    ${card('Diversidad alimentaria', `<div class="trio"><div><b>${top.length}</b><span>Alimentos distintos</span></div><div><b>${sum.n}</b><span>Registros</span></div><div><b>${top.length >= 20 ? 'Alta' : top.length >= 10 ? 'Media' : 'Baja'}</b><span>Variedad</span></div></div>
      <div class="list" style="margin-top:8px">${top.slice(0, 5).map(([n, c]) => `<div class="it"><span class="t"><b>${esc(n)}</b></span><span class="badge">${c}×</span></div>`).join('') || '<p class="sub" style="margin:10px 0 0">Registrá comidas para ver tu variedad.</p>'}</div>`)}
    ${card('Peso', `<div class="trio"><div><b>${wDisp(lastWeight())}</b><span>Actual (${wUnit()})</span></div><div><b>${ws.length ? wDisp(ws[0][1]) : '—'}</b><span>Inicial</span></div><div><b>${wDisp(G.weight)}</b><span>Meta</span></div></div><svg class="line" id="wline"></svg>`)}
    </div></div></section>`;
  requestAnimationFrame(() => { document.querySelectorAll('[data-count]').forEach(e => countUp(e, +e.dataset.count)); drawWeight($('#wline'), ws, G.weight); });
}
function drawWeight(svg, ws, goal) {
  if (!svg) return;
  const W = svg.clientWidth || 320, H = 170, p = 30;
  if (ws.length < 2) { svg.innerHTML = `<text x="${W / 2}" y="85" text-anchor="middle" fill="var(--mut)" font-size="14" font-weight="600">Registrá tu peso 2+ días para ver la curva</text>`; return; }
  const vals = ws.map(w => w[1]).concat([goal]), lo = Math.min(...vals) - 1, hi = Math.max(...vals) + 1;
  const t0 = fromKey(ws[0][0]).getTime(), t1 = fromKey(ws.at(-1)[0]).getTime();
  const X = k => p + (fromKey(k).getTime() - t0) / (t1 - t0 || 1) * (W - p * 2), Y = v => 12 + (hi - v) / (hi - lo) * (H - 40);
  const pts = ws.map(([k, v]) => [X(k), Y(v)]);
  const path = pts.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join(' ');
  svg.innerHTML = `<defs><linearGradient id="wg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--theme)" stop-opacity=".5"/><stop offset="1" stop-color="var(--theme)" stop-opacity="0"/></linearGradient></defs>
    <line x1="${p}" x2="${W - p}" y1="${Y(goal)}" y2="${Y(goal)}" stroke="var(--ok)" stroke-dasharray="5 5" stroke-width="2"/><text x="${W - p}" y="${Y(goal) - 6}" text-anchor="end" font-size="12" font-weight="700" fill="var(--ok)">meta</text>
    <path d="${path} L${pts.at(-1)[0]} ${H - 28} L${pts[0][0]} ${H - 28}Z" fill="url(#wg)"/>
    <path d="${path}" fill="none" stroke="var(--ink)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    ${pts.map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="4" fill="var(--card)" stroke="var(--ink)" stroke-width="2.5"/>`).join('')}
    <text x="${p}" y="${H - 6}" font-size="12" fill="var(--mut)" font-weight="600">${fromKey(ws[0][0]).toLocaleDateString('es-PY', { day: 'numeric', month: 'short' })}</text>
    <text x="${W - p}" y="${H - 6}" text-anchor="end" font-size="12" fill="var(--mut)" font-weight="600">${fromKey(ws.at(-1)[0]).toLocaleDateString('es-PY', { day: 'numeric', month: 'short' })}</text>`;
}

/* ============ menú del botón + ============ */
function toggleFab(open = !ui.fab) {
  ui.fab = open;
  $('#fabmenu')?.remove(); $('#fabscrim')?.remove();
  document.querySelector('.fab')?.classList.toggle('open', open);
  if (!open) return;
  sfx.tap();
  const G = T(), t = tot(ui.date), d = dayOr(ui.date);
  const sc = document.createElement('div'); sc.className = 'scrim'; sc.id = 'fabscrim'; sc.onclick = () => toggleFab(false); document.body.appendChild(sc);
  const m = document.createElement('div'); m.className = 'fabmenu'; m.id = 'fabmenu';
  m.innerHTML = `
    <button class="mi" data-a="exercise"><span><b>Entrenamiento</b><span>${fmt(Math.max(0, G.burn - t.burn))} kcal restantes</span></span><span class="ic">${I.dumbbell}</span></button>
    <button class="mi" data-a="weight"><span><b>Peso</b><span>${wDisp(lastWeight())} ${wUnit()}</span></span><span class="ic">${I.scale}</span></button>
    <button class="mi" data-a="water" data-v="250"><span><b>Agua</b><span>${fmt(d.water || 0)} ml · tocá para +250</span></span><span class="ic">${I.drop}</span></button>
    <hr><div class="mini">
      <button data-a="saved"><span class="ic">${I.mark}</span>Guardado</button><button data-a="search"><span class="ic">${I.search}</span>Buscar</button>
      <button data-a="describe"><span class="ic">${I.text}</span>Describir</button><button data-a="barcode"><span class="ic">${I.barcode}</span>Código</button></div>
    <hr><button class="mi scan" data-a="scan"><span><b>Escanear alimento</b><span>${fmt(Math.max(0, kcalGoal(G, t) - t.kcal))} kcal restantes</span></span><span class="ic">${I.cam}</span></button>`;
  document.body.appendChild(m);
}

/* ============ registrar comidas ============ */
let pendingMeal = null;
function addFoods(items, meta = {}) {
  const k = ui.date, d = day(k), now = Date.now(), first = k === today() && !logged(k), before = chSnap();
  const t = k === today() ? now : fromKey(k).setHours(13, 0, 0, 0);
  items.forEach(f => d.foods.push({ id: uid(), name: f.name, grams: r0(f.grams), kcal: r0(f.kcal), pro: r1(f.pro), carb: r1(f.carb), fat: r1(f.fat), fiber: r1(f.fiber || 0), cat: f.cat || meta.cat || 'comida', score: f.score || meta.score || 0, img: meta.img || f.img || '', meal: meta.meal || f.meal || pendingMeal || mealNow(), t }));
  pendingMeal = null; save(); sfx.pop(); closeAll(); toggleFab(false); ui.tab = 'home'; render();
  if (first) setTimeout(showStreak, 320); // primera comida del día: celebrar la racha
  else toast(items.length > 1 ? `${items.length} alimentos agregados` : `${items[0].name} agregado`);
  chNotify(before, first ? 0 : 2500);
}
const mealChips = (sel, a = 'pickmeal') => `<div class="chips" style="margin-top:12px">${MEALS.map(([id, n]) => `<button class="chip ${id === sel ? 'on' : ''}" data-a="${a}" data-v="${id}">${n}</button>`).join('')}</div>`;

/* ---------- cámara ---------- */
async function openCamera() {
  toggleFab(false);
  const el = document.createElement('div'); el.className = 'cam';
  el.innerHTML = `<video playsinline autoplay muted></video><div class="frame"></div>
    <div class="top">${xbtn()}<span style="font-weight:700">Escanear comida</span><span style="width:44px"></span></div>
    <div class="hint">Encuadrá todo el plato</div>
    <div class="ctrls"><button class="side" data-a="gallery" aria-label="Galería">${I.img}</button><button class="shutter" data-a="shoot" aria-label="Tomar foto"><i></i></button><button class="side" data-a="describe" aria-label="Describir">${I.text}</button></div>`;
  el.style.zIndex = 40 + layer.length * 2; document.body.appendChild(el); layer.push(el); history.pushState({ l: layer.length }, '');
  let stream;
  el._cleanup = () => stream && stream.getTracks().forEach(t => t.stop());
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1600 }, height: { ideal: 1600 } }, audio: false });
    el.querySelector('video').srcObject = stream;
  } catch (e) {
    closeTop(); $('#camfile').click();
  }
}
async function shoot() {
  const v = document.querySelector('.cam video'); if (!v || !v.videoWidth) return;
  sfx.tap();
  const c = document.createElement('canvas'), s = Math.min(v.videoWidth, v.videoHeight);
  c.width = c.height = Math.min(1024, s);
  c.getContext('2d').drawImage(v, (v.videoWidth - s) / 2, (v.videoHeight - s) / 2, s, s, 0, 0, c.width, c.height);
  closeTop();
  analyzeImage(c);
}
async function fileToCanvas(file) {
  const bmp = await createImageBitmap(file);
  const s = Math.min(bmp.width, bmp.height), c = document.createElement('canvas');
  c.width = c.height = Math.min(1024, s);
  c.getContext('2d').drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, c.width, c.height);
  return c;
}
function thumbOf(c) { const t = document.createElement('canvas'); t.width = t.height = 120; t.getContext('2d').drawImage(c, 0, 0, 120, 120); return t.toDataURL('image/jpeg', .7); }

/* ---------- análisis con IA ---------- */
let R = null; // resultado actual
async function analyzeImage(canvas, text) {
  const preview = canvas ? canvas.toDataURL('image/jpeg', .82) : null;
  const mine = R = { preview, thumb: canvas ? thumbOf(canvas) : '', items: [], meal: pendingMeal || (ui.date === today() ? mealNow() : 'almuerzo'), text };
  const el = openFull(`${preview ? `<div class="photo-wrap"><img src="${preview}" alt="Tu comida"><div class="dim"></div><div class="scanline"></div>
    <div style="position:absolute;top:calc(var(--safe-t) + 10px);left:14px">${xbtn()}</div></div>` : `<div class="wrap"><div class="topbar">${xbtn()}</div></div>`}
    <div class="result" style="${preview ? '' : 'margin-top:0'}"><div class="loader"><div class="spinner"></div><div id="ldtxt">Identificando alimentos…</div></div>
    <div class="skel" style="width:60%"></div><div class="skel"></div><div class="skel" style="width:80%"></div></div>`, null, 'dark-top');
  const msgs = ['Identificando alimentos…', 'Estimando porciones…', 'Calculando calorías y macros…', 'Casi listo…'];
  let mi = 0; const iv = setInterval(() => { const l = el.querySelector('#ldtxt'); if (l) l.textContent = msgs[Math.min(++mi, msgs.length - 1)]; }, 1800);
  try {
    const out = await ai({ mode: 'food', image: preview ? preview.split(',')[1] : undefined, text });
    clearInterval(iv);
    if (R !== mine || !el.isConnected) return; // el usuario ya cerró o sacó otra foto
    R.title = out.title || 'Tu comida'; R.cat = out.category || 'comida'; R.score = clamp(r0(out.health_score), 1, 10); R.tip = out.tip || '';
    R.items = (out.items || []).map(f => ({ name: String(f.name || 'Alimento').slice(0, 60), grams: +f.grams || 100, base: +f.grams || 100, kcal: +f.kcal || 0, pro: +f.protein || 0, carb: +f.carbs || 0, fat: +f.fat || 0, fiber: +f.fiber || 0, x: clamp(+f.x || 50, 8, 92), y: clamp(+f.y || 50, 8, 92), b: null }));
    R.items.forEach(f => f.b = { kcal: f.kcal, pro: f.pro, carb: f.carb, fat: f.fat, fiber: f.fiber });
    renderResult(el);
    sfx.success();
  } catch (e) {
    clearInterval(iv);
    el.querySelector('.result').innerHTML = `<h2>No se pudo analizar</h2><p class="sub">${esc(e.code === 'nokey' ? 'Primero cargá tu API key de Anthropic en Ajustes → API key de Anthropic.' : e.message)}</p>
      <button class="btn" data-a="retry">Intentar de nuevo</button><button class="btn ghost" data-a="describe">Describir con texto</button>`;
    el._retry = () => { closeTop(); setTimeout(() => analyzeImage(canvas, text), 260); };
  }
}
function scaled(f) { const k = f.grams / f.base; return { kcal: f.b.kcal * k, pro: f.b.pro * k, carb: f.b.carb * k, fat: f.b.fat * k, fiber: f.b.fiber * k }; }
function renderResult(el) {
  const its = R.items.map(f => ({ ...f, ...scaled(f) }));
  const sum = its.reduce((a, f) => ({ kcal: a.kcal + f.kcal, pro: a.pro + f.pro, carb: a.carb + f.carb, fat: a.fat + f.fat, fiber: a.fiber + f.fiber }), { kcal: 0, pro: 0, carb: 0, fat: 0, fiber: 0 });
  const pw = el.querySelector('.photo-wrap');
  if (pw) { pw.querySelector('.scanline')?.remove(); pw.querySelector('.dim')?.remove(); pw.querySelectorAll('.bubble').forEach(b => b.remove());
    its.forEach((f, i) => pw.insertAdjacentHTML('beforeend', `<div class="bubble" style="left:${f.x}%;top:${f.y}%;animation-delay:${.15 + i * .12}s"><i>${esc(f.name[0])}</i><div><b>${fmt(f.kcal)} kcal</b><span>${r0(f.grams)}g</span></div></div>`)); }
  const res = el.querySelector('.result');
  if (!its.length) { res.innerHTML = `<h2>No encontré comida</h2><p class="sub">${esc(R.tip || 'Probá con otra foto, más cerca y con buena luz.')}</p><button class="btn" data-a="close">Volver</button>`; return; }
  res.innerHTML = `<div class="row" style="justify-content:space-between;align-items:flex-start"><div><span class="badge">${esc(R.cat)}</span><h2 style="margin-top:8px">${esc(R.title)}</h2></div>
    <button class="xbtn" data-a="savefav" aria-label="Guardar en favoritos">${I.mark}</button></div>
    <div style="font-size:44px;font-weight:800;letter-spacing:-1.5px;line-height:1">${fmt(sum.kcal)} <span style="font-size:18px;color:var(--mut);letter-spacing:0">kcal</span></div>
    <div class="kpis"><div class="kpi"><span>Carbohid.</span><b style="color:var(--carb)">${r0(sum.carb)} g</b></div><div class="kpi"><span>Grasas</span><b style="color:var(--fat)">${r0(sum.fat)} g</b></div><div class="kpi"><span>Proteínas</span><b style="color:var(--pro)">${r0(sum.pro)} g</b></div></div>
    <div class="health"><b>${R.score}/10</b><div class="bar"><i style="width:${R.score * 10}%;background:${R.score >= 7 ? 'var(--ok)' : R.score >= 5 ? 'var(--carb)' : 'var(--bad)'}"></i></div><span class="sub" style="margin:0">Salud</span></div>
    ${R.tip ? `<p class="sub" style="margin:10px 2px 0">💡 ${esc(R.tip)}</p>` : ''}
    <div class="list" style="margin-top:10px">${its.map((f, i) => `<div class="it"><span class="t"><b>${esc(f.name)}</b><span>${fmt(f.kcal)} kcal · P${r0(f.pro)} C${r0(f.carb)} G${r0(f.fat)}</span></span>
      <span class="qty"><button data-a="g-" data-v="${i}" aria-label="Menos">−</button><input inputmode="numeric" value="${r0(f.grams)}" data-gi="${i}" aria-label="Gramos"><button data-a="g+" data-v="${i}" aria-label="Más">+</button></span></div>`).join('')}</div>
    <p class="sub" style="margin:6px 0 0;font-size:12px">Gramos editables · los valores se recalculan solos</p>
    ${mealChips(R.meal, 'rmeal')}
    <button class="btn" data-a="saveR">Registrar en ${mealName(R.meal)}</button>
    <div class="row" style="margin-top:10px;gap:8px"><input class="in" id="fix" placeholder="Corregir: ej. era arroz integral, sin aceite"><button class="sendbtn" data-a="fixR" aria-label="Recalcular">${I.refresh}</button></div>`;
  res.querySelectorAll('[data-gi]').forEach(inp => inp.addEventListener('change', () => { R.items[+inp.dataset.gi].grams = Math.max(1, +inp.value || 1); renderResult(el); }));
}
function saveResult(fav) {
  const items = R.items.map(f => { const s = scaled(f); return { name: f.name, grams: f.grams, kcal: s.kcal, pro: s.pro, carb: s.carb, fat: s.fat, fiber: s.fiber }; });
  if (fav) {
    const tt = items.reduce((a, f) => ({ kcal: a.kcal + f.kcal, pro: a.pro + f.pro, carb: a.carb + f.carb, fat: a.fat + f.fat, fiber: a.fiber + f.fiber, grams: a.grams + f.grams }), { kcal: 0, pro: 0, carb: 0, fat: 0, fiber: 0, grams: 0 });
    S.saved.unshift({ id: uid(), name: R.title, ...tt, cat: R.cat, score: R.score, img: R.thumb }); save(); sfx.pop(); toast('Guardado en favoritos'); return;
  }
  addFoods(items, { img: R.thumb, cat: R.cat, score: R.score, meal: R.meal });
}

/* ---------- buscar, guardados, describir, código ---------- */
function openSearch(mode = 'search') {
  toggleFab(false); pendingMeal = ui.date === today() ? mealNow() : 'almuerzo';
  const el = openFull(`<div class="wrap"><div class="topbar">${xbtn()}<span></span></div>
    <input class="search" id="q" placeholder="${mode === 'saved' ? 'Buscar en guardados' : 'Buscar alimento'}" autocomplete="off">
    <div class="chips" id="tabs">${[['search', 'Todos'], ['recent', 'Recientes'], ['saved', 'Guardados']].map(([v, n]) => `<button class="chip ${v === mode ? 'on' : ''}" data-a="stab" data-v="${v}">${n}</button>`).join('')}</div>
    ${mealChips(pendingMeal || (ui.date === today() ? mealNow() : 'almuerzo'))}
    <div id="res" class="list" style="margin-top:8px"></div>
    <button class="btn ghost" data-a="describe">${I.sparkle.replace('<svg', '<svg width="18" height="18"')} No lo encuentro: describirlo con IA</button></div>`);
  el._mode = mode;
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  el._draw = () => {
    const q = norm(el.querySelector('#q').value);
    let list;
    if (el._mode === 'saved') list = S.saved.map(f => ({ ...f, src: 'saved' }));
    else if (el._mode === 'recent') { const seen = new Set(); list = []; Object.keys(S.days).sort().reverse().forEach(k => S.days[k].foods.slice().reverse().forEach(f => { if (!seen.has(f.name) && list.length < 40) { seen.add(f.name); list.push({ ...f, src: 'recent' }); } })); }
    else list = S.saved.map(f => ({ ...f, src: 'saved' })).concat(FOODS.map(f => ({ name: f[0], grams: f[1], kcal: f[2], pro: f[3], carb: f[4], fat: f[5], fiber: f[6], cat: f[7], src: 'db' })));
    list = list.filter(f => norm(f.name).includes(q)).slice(0, 60);
    el._list = list;
    el.querySelector('#res').innerHTML = list.map((f, i) => `<div class="it">${f.img ? `<img class="thumb" src="${f.img}" alt="">` : `<span class="thumb">${esc(f.name[0])}</span>`}<span class="t"><b>${esc(f.name)}</b><span>${fmt(f.kcal)} kcal · ${r0(f.grams)} g${f.src === 'saved' ? ' · ★' : ''}</span></span>
      <button class="plus" style="position:static;width:42px;height:42px" data-a="pickfood" data-v="${i}" aria-label="Agregar">${I.plus}</button></div>`).join('') || `<p class="sub" style="padding:20px 0;text-align:center">${el._mode === 'saved' ? 'Todavía no guardaste comidas. Tocá ★ al registrar una.' : 'Sin resultados.'}</p>`;
  };
  el.querySelector('#q').addEventListener('input', el._draw); el._draw();
}
function portionSheet(f) {
  let g = r0(f.grams) || 100; const base = g;
  const sh = openSheet(`<h2>${esc(f.name)}</h2><p class="sub">${fmt(f.kcal)} kcal por ${base} g</p>
    <div class="stepper"><button data-a="ps" data-v="-">−</button><div class="num"><span id="pg">${g}</span><small> g</small></div><button data-a="ps" data-v="+">+</button></div>
    <div class="chips" style="justify-content:center">${[.5, 1, 1.5, 2].map(m => `<button class="chip" data-a="psm" data-v="${m}">${m === 1 ? '1 porción' : m + '×'}</button>`).join('')}</div>
    <div class="kpis" id="pk"></div><button class="btn" data-a="psok">Agregar a ${mealName(pendingMeal || (ui.date === today() ? mealNow() : 'almuerzo'))}</button>`);
  const draw = () => { const k = g / base; sh.querySelector('#pg').textContent = g; sh.querySelector('#pk').innerHTML = `<div class="kpi"><span>Calorías</span><b>${fmt(f.kcal * k)}</b></div><div class="kpi"><span>Proteínas</span><b>${r0(f.pro * k)} g</b></div><div class="kpi"><span>Carbos</span><b>${r0(f.carb * k)} g</b></div>`; };
  sh._ps = v => { g = Math.max(5, v === '+' ? g + (base >= 100 ? 10 : 5) : g - (base >= 100 ? 10 : 5)); draw(); };
  sh._psm = m => { g = r0(base * m); draw(); };
  sh._ok = () => { const k = g / base; addFoods([{ name: f.name, grams: g, kcal: f.kcal * k, pro: f.pro * k, carb: f.carb * k, fat: f.fat * k, fiber: (f.fiber || 0) * k, cat: f.cat, score: f.score, img: f.img }]); };
  draw();
}
function openDescribe() {
  toggleFab(false);
  openFull(`<div class="wrap"><div class="topbar">${xbtn()}<h3>Describir comida</h3><span style="width:44px"></span></div>
    <h2 style="margin-top:18px">¿Qué comiste?</h2><p class="sub">Escribilo como se lo contarías a alguien. La IA calcula todo.</p>
    <textarea class="in" id="desc" placeholder="Ej: un plato de tallarín con salsa, 2 rebanadas de pan felipe y un vaso de coca"></textarea>
    <div class="chips" style="margin-top:10px">${['2 empanadas de carne y una coca', 'Un lomito completo', 'Tereré con 3 chipas', 'Ensalada de pollo con palta'].map(s => `<button class="chip" data-a="ex-desc" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div>
    <button class="btn" data-a="godesc">${I.sparkle.replace('<svg', '<svg width="18" height="18"')} Calcular con IA</button></div>`, el => setTimeout(() => el.querySelector('#desc').focus(), 300));
}
async function openBarcode() {
  toggleFab(false);
  if (!('BarcodeDetector' in window)) {
    return openSheet(`<h2>Código de barras</h2><p class="sub">Escribí el número que aparece debajo del código.</p><input class="in" id="bc" inputmode="numeric" placeholder="7840000000000"><button class="btn" data-a="bcgo">Buscar producto</button>`);
  }
  const el = document.createElement('div'); el.className = 'cam';
  el.innerHTML = `<video playsinline autoplay muted></video><div class="frame" style="top:35%;bottom:40%"></div><div class="top">${xbtn()}<span style="font-weight:700">Código de barras</span><span style="width:44px"></span></div><div class="hint">Apuntá al código del producto</div>`;
  el.style.zIndex = 40 + layer.length * 2; document.body.appendChild(el); layer.push(el); history.pushState({ l: layer.length }, '');
  let stream, alive = true;
  el._cleanup = () => { alive = false; stream && stream.getTracks().forEach(t => t.stop()); };
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } } });
    const v = el.querySelector('video'); v.srcObject = stream;
    const det = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
    const loop = async () => {
      if (!alive) return;
      try { const c = await det.detect(v); if (c[0]) { buzz(30); closeTop(); return lookupBarcode(c[0].rawValue); } } catch (e) {}
      setTimeout(loop, 250);
    };
    v.onloadeddata = loop;
  } catch (e) { closeTop(); toast('No se pudo abrir la cámara'); }
}
async function lookupBarcode(code) {
  const sh = openSheet(`<div class="loader"><div class="spinner"></div>Buscando ${esc(code)}…</div>`);
  try {
    const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,brands,nutriments,serving_quantity`);
    const j = await r.json(); const p = j.product;
    if (!p || !p.nutriments) throw 0;
    const n = p.nutriments, g = +p.serving_quantity || 100, k = g / 100;
    closeTop();
    portionSheet({ name: [p.product_name, p.brands].filter(Boolean).join(' · ') || 'Producto ' + code, grams: g, kcal: (n['energy-kcal_100g'] || 0) * k, pro: (n.proteins_100g || 0) * k, carb: (n.carbohydrates_100g || 0) * k, fat: (n.fat_100g || 0) * k, fiber: (n.fiber_100g || 0) * k, cat: 'snack' });
  } catch (e) {
    sh.innerHTML = `<div class="grab"></div><h2>Producto no encontrado</h2><p class="sub">No está en la base de datos. Podés describirlo o sacarle una foto a la etiqueta.</p><button class="btn" data-a="describe">Describir con IA</button>`;
  }
}

/* ---------- detalle de comida ---------- */
function foodDetail(id) {
  const d = day(ui.date), f = d.foods.find(x => x.id === id); if (!f) return;
  openSheet(`${f.img ? `<img src="${f.img}" alt="" style="width:84px;height:84px;border-radius:50%;object-fit:cover;display:block;margin:0 auto 8px">` : ''}
    <h2 style="text-align:center">${esc(f.name)}</h2><p class="sub" style="text-align:center">${mealName(f.meal)} · ${hhmm(f.t)} · ${f.grams} g${f.score ? ` · salud ${f.score}/10` : ''}</p>
    <div class="grid2"><div><label class="f">Calorías</label><input class="in" id="fk" type="number" inputmode="decimal" value="${f.kcal}"></div><div><label class="f">Gramos</label><input class="in" id="fg" type="number" inputmode="decimal" value="${f.grams}"></div></div>
    <div class="grid3"><div><label class="f">Proteína</label><input class="in" id="fp" type="number" inputmode="decimal" value="${f.pro}"></div><div><label class="f">Carbos</label><input class="in" id="fc" type="number" inputmode="decimal" value="${f.carb}"></div><div><label class="f">Grasa</label><input class="in" id="ff" type="number" inputmode="decimal" value="${f.fat}"></div></div>
    ${mealChips(f.meal, 'fmeal')}
    <button class="btn" data-a="fsave" data-v="${id}">Guardar cambios</button>
    <div class="grid2"><button class="btn ghost" data-a="fdup" data-v="${id}">Repetir hoy</button><button class="btn ghost" data-a="ffav" data-v="${id}">${I.mark.replace('<svg', '<svg width="18" height="18"')} Guardar</button></div>
    <button class="link" style="color:var(--bad)" data-a="fdel" data-v="${id}">Eliminar</button>`, sh => sh._meal = f.meal);
}

/* ---------- ejercicio ---------- */
function openExercise() {
  toggleFab(false);
  const el = openFull(`<div class="wrap"><div class="topbar">${xbtn()}<span></span></div><input class="search" id="q" placeholder="Buscar entrenamiento" autocomplete="off"><div id="res" class="list"></div></div>`);
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const draw = () => { const q = norm(el.querySelector('#q').value); el.querySelector('#res').innerHTML = EXERCISES.map((e, i) => [e, i]).filter(([e]) => norm(e[0]).includes(q)).map(([e, i]) => `<button class="it" data-a="pickex" data-v="${i}"><span class="thumb" style="background:${EXI[e[2]][0]};color:${EXI[e[2]][1]}">${I.dumbbell}</span><span class="t"><b>${esc(e[0])}</b></span></button>`).join('') + (q ? `<button class="it" data-a="pickex" data-v="custom"><span class="thumb">${I.sparkle}</span><span class="t"><b>"${esc(el.querySelector('#q').value)}"</b><span>Calcular con IA</span></span></button>` : ''); };
  el.querySelector('#q').addEventListener('input', draw); draw();
}
function exerciseSheet(ex) {
  let min = 30; const kg = lastWeight();
  const sh = openSheet(`<h2>${esc(ex.name)}</h2><p class="sub">¿Cuánto tiempo?</p>
    <div class="stepper"><button data-a="exs" data-v="-">−</button><div class="num"><span id="em">${min}</span><small> min</small></div><button data-a="exs" data-v="+">+</button></div>
    <p style="text-align:center;font-size:20px;font-weight:800" id="ek"></p><button class="btn" data-a="exok">Agregar entrenamiento</button>`);
  const kc = () => ex.met ? r0(ex.met * kg * min / 60) : null;
  const draw = () => { sh.querySelector('#em').textContent = min; sh.querySelector('#ek').textContent = ex.met ? `≈ ${fmt(kc())} kcal` : 'La IA calcula las calorías'; };
  sh._exs = v => { min = Math.max(5, min + (v === '+' ? 5 : -5)); draw(); };
  sh._ok = async () => {
    if (sh._busy) return; sh._busy = true;
    let kcal = kc();
    if (kcal == null) { sh.querySelector('#ek').textContent = 'Calculando…'; try { kcal = r0((await ai({ mode: 'exercise', text: ex.name, min, kg })).kcal); } catch (e) { kcal = r0(5 * kg * min / 60); } }
    const d = day(ui.date); (d.ex = d.ex || []).push({ id: uid(), name: ex.name, min, kcal, icon: ex.icon || 'heart' });
    save(); sfx.pop(); closeAll(); render(); toast(`−${fmt(kcal)} kcal 💪`);
  };
  draw();
}

/* ---------- peso y agua ---------- */
function weightSheet() {
  toggleFab(false);
  let w = wDisp(S.weights[today()] ?? lastWeight());
  const sh = openSheet(`<h2>Registrar peso</h2><p class="sub">${new Date().toLocaleDateString('es-PY', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
    <div class="stepper"><button data-a="ws" data-v="-">−</button><div class="num"><span id="wv">${w.toFixed(1)}</span><small> ${wUnit()}</small></div><button data-a="ws" data-v="+">+</button></div>
    <input type="range" min="${r0(w) - 15}" max="${r0(w) + 15}" step="0.1" value="${w}" id="wr" style="width:100%;accent-color:var(--ink)" aria-label="Peso">
    <button class="btn" data-a="wok">Guardar</button>`);
  const draw = () => { sh.querySelector('#wv').textContent = w.toFixed(1); sh.querySelector('#wr').value = w; };
  sh._ws = v => { w = r1(w + (v === '+' ? .1 : -.1)); draw(); };
  sh.querySelector('#wr').oninput = e => { w = r1(+e.target.value); draw(); };
  sh._ok = () => { const kg = S.set.unit === 'lb' ? w / 2.20462 : w; S.weights[today()] = r1(kg); save(); sfx.success(); closeAll(); render(); toast('Peso guardado'); };
}
function addWater(ml) { const chB = chSnap(), d = day(ui.date), before = Math.floor((d.water || 0) / 250); d.water = Math.max(0, (d.water || 0) + ml); save(); sfx.pop(); toggleFab(false); ui.waterAnim = { k: ui.date, a: before, b: Math.floor(d.water / 250) }; render(); ui.waterAnim = null; if (ml > 0) chNotify(chB, 150); if (d.water >= T().water && d.water - ml < T().water) { confetti(); toast('¡Meta de agua cumplida! 💧'); } }

/* ---------- plan de comidas ---------- */
async function genPlan() {
  const G = T(), p = S.profile;
  const sh = openSheet(`<div class="loader"><div class="spinner"></div>Armando tu menú de hoy…</div>`);
  try {
    const ctx = `${p.sex === 'm' ? 'hombre' : 'mujer'}, ${p.age} años, ${lastWeight()} kg, objetivo ${p.goal}. Meta diaria ${G.kcal} kcal, proteína ${G.pro} g, carbos ${G.carb} g, grasas ${G.fat} g. ${S.set.mealsPerDay} comidas principales + snack opcional. Ventana de comida ${S.set.winStart}-${S.set.winEnd}. Comidas que suele comer: ${[...new Set(Object.values(S.days).flatMap(d => d.foods.map(f => f.name)))].slice(-25).join(', ') || 'sin datos'}.`;
    const out = await ai({ mode: 'plan', context: ctx });
    S.plans[ui.date] = { meals: (Array.isArray(out.meals) ? out.meals : []).map(m => ({ meal: m.meal, name: String(m.name || 'Comida'), kcal: +m.kcal || 0, pro: +m.protein || 0, carb: +m.carbs || 0, fat: +m.fat || 0, minutes: +m.minutes || 10, ingredients: Array.isArray(m.ingredients) ? m.ingredients.map(String) : [], steps: Array.isArray(m.steps) ? m.steps.map(String) : [] })) };
    save(); closeAll(); render(); sfx.success();
  } catch (e) { sh.innerHTML = `<div class="grab"></div><h2>No se pudo generar</h2><p class="sub">${esc(e.message)}</p><button class="btn" data-a="close">Cerrar</button>`; }
}
function recipe(i) {
  const m = S.plans[ui.date]?.meals[i]; if (!m) return;
  openSheet(`<span class="badge">${mealName(m.meal)} · ${r0(m.minutes)} min</span><h2 style="margin-top:8px">${esc(m.name)}</h2>
    <div class="kpis"><div class="kpi"><span>Calorías</span><b>${fmt(m.kcal)}</b></div><div class="kpi"><span>Proteínas</span><b>${r0(m.pro)} g</b></div><div class="kpi"><span>Carbos</span><b>${r0(m.carb)} g</b></div></div>
    <div class="recipe"><h3>Ingredientes</h3><ul>${m.ingredients.map(x => `<li>${esc(x)}</li>`).join('')}</ul><h3>Preparación</h3><ol>${m.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>
    <button class="btn" data-a="planlog" data-v="${i}">Lo comí: registrar</button>`);
}

/* ---------- ayuno ---------- */
function fastToggle() {
  if (S.fast.start) {
    const h = (Date.now() - S.fast.start) / 3.6e6;
    S.fast.history.push({ start: S.fast.start, end: Date.now() }); S.fast.start = null; save();
    if (h >= T().fast) { confetti(); sfx.success(); toast(`¡Ayuno de ${r0(h)} h completado! 🌙`); } else toast(`Ayuno de ${r1(h)} h registrado`);
  } else { S.fast.start = Date.now(); save(); sfx.pop(); toast('Ayuno iniciado. ¡Vos podés!'); }
  render();
}


/* ============ racha: pantalla completa, compromiso y aviso de progreso de retos ============ */
// Foto de los retos antes de un cambio, para avisar arriba cuál avanzó.
const chSnap = () => { const c = challenges(); return Object.fromEntries([...c.daily, ...c.weekly].map(x => [x.key, x])); };
let pendingBanner = null;
function chNotify(before, delay = 0) {
  const after = chSnap();
  const moved = Object.values(after).filter(c => before[c.key] && c.v > before[c.key].v && !before[c.key].done);
  // primero el que se completó; el balance calórico solo avisa al completarse (si no, saldría en cada comida)
  const c = moved.find(x => x.done) || moved.find(x => x.id !== 'bal' && x.id !== 'mind');
  if (!c) return;
  const show = () => progressBanner(c, before[c.key].v);
  if (layer.some(l => l.classList.contains('streakscr'))) pendingBanner = show; else setTimeout(show, delay);
}
function progressBanner(c, oldV) {
  document.querySelectorAll('.pbanner').forEach(e => e.remove());
  const big = c.max >= 100, f0 = clamp(oldV / c.max, 0, 1), f1 = clamp(c.v / c.max, 0, 1), C = 2 * Math.PI * 17;
  const e = document.createElement('button'); e.className = 'pbanner' + (c.done ? ' done' : ''); e.dataset.a = 'goretos';
  e.innerHTML = `<span class="pb-ic">${c.icon}</span><span class="pb-t"><b>${esc(c.n)}</b><span>${c.done ? '¡Completado! Cobralo en Retos 🎁' : `${big ? `${fmt(c.v)} / ${fmt(c.max)}${c.id === 'h2o' ? ' ml' : ' kcal'}` : `${esc(c.d)} (${c.v} / ${c.max})`}`}</span></span>
    <svg class="pb-ring" viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="none" stroke="rgba(255,255,255,.15)" stroke-width="5"/><circle cx="20" cy="20" r="17" fill="none" stroke="${c.done ? '#3BC46F' : '#FF8A3D'}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - f0)}" transform="rotate(-90 20 20)"/></svg>`;
  document.body.appendChild(e);
  requestAnimationFrame(() => requestAnimationFrame(() => { e.querySelector('.pb-ring circle:last-child').style.strokeDashoffset = C * (1 - f1); }));
  if (c.done) sfx.coin();
  setTimeout(() => { e.classList.add('out'); setTimeout(() => e.remove(), 350); }, 3400);
}
const COMMITS = [[7, 'Súper'], [14, 'Genial'], [30, 'Increíble'], [50, 'Legendario']];
function showStreak() {
  const n = streak(), tk = today(), d0 = addDays(tk, -3); // 3 días antes, hoy y 3 después: se ve la racha reciente
  let week = ''; for (let i = 0; i < 7; i++) { const k = addDays(d0, i), ok = logged(k);
    week += `<div class="sw ${k === tk ? 'today' : ''} ${ok ? 'ok' : ''} ${k > tk ? 'fut' : ''}"><span>${DOW[fromKey(k).getDay()]}</span><i>${ok ? I.check : ''}</i></div>`; }
  const cm = S.commit, reached = cm && !cm.done && n >= cm.days;
  if (reached) { cm.done = true; save(); }
  const msg = reached ? `¡Cumpliste tu compromiso de ${cm.days} días! 🏆 Sos imparable.`
    : n <= 1 ? '¡Nació una racha! Seguí registrando cada día para que crezca.'
    : n < 7 ? `¡${n} días seguidos! No cortes ahora, vas muy bien.` : `¡${n} días! Esto ya es un hábito de verdad.`;
  const goal = cm && !cm.done ? `<div class="stk-goal"><div class="row"><span>Tu meta: ${cm.days} días</span><b>${Math.min(n, cm.days)}/${cm.days}</b></div><div class="bar"><i style="width:${clamp(n / cm.days * 100, 0, 100)}%"></i></div></div>` : '';
  const el = openFull(`<div class="stk-rays"></div><div class="stk">
      <div class="stk-flame">${I.flame.replace('<svg', '<svg fill="url(#stkg)" stroke="#E8590C" stroke-width="1.2"').replace('<path', '<defs><linearGradient id="stkg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD23F"/><stop offset="1" stop-color="#FF6B2C"/></linearGradient></defs><path')}<span class="stk-badge">${I.check}</span></div>
      <div class="stk-n">0</div><div class="stk-l">${n === 1 ? 'día' : 'días'} de racha</div>
      <div class="stk-week">${week}</div><p class="stk-msg">${msg}</p>${goal}</div>
    <div class="stk-act"><button class="btn" data-a="stkok">${cm && !cm.done ? '¡Seguimos! 🔥' : 'Estoy comprometido'}</button></div>`, null, 'streakscr');
  const nEl = el.querySelector('.stk-n'), t0 = performance.now();
  const tick = t => { const p = Math.min(1, (t - t0) / 700); nEl.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(tick); };
  setTimeout(() => requestAnimationFrame(tick), 250);
  sfx.success(); if (reached || n === 1 || n % 7 === 0) setTimeout(confetti, 300);
  el._cleanup = () => { const b = pendingBanner; pendingBanner = null; if (b) setTimeout(b, 450); };
}
function commitScreen() {
  const n = streak(); let sel = (COMMITS.find(([d]) => d > n) || COMMITS.at(-1))[0];
  const el = openFull(`<div class="wrap cmt"><div class="topbar">${xbtn()}<span></span></div>
      <h1 class="cmt-h">¡Comprometete a construir un hábito duradero!</h1><div class="cmt-list"></div>
      <div class="cmt-tip"><span class="flame">${I.flame.replace('<svg', '<svg width="46" height="46" fill="#FF6B2C" stroke="#FF6B2C"')}</span><p>Una meta concreta te ayuda a <b>no cortar la racha</b> en los días difíciles.</p></div>
      <button class="btn" data-a="cmtok">Comprometerme con esta meta</button></div>`);
  el._draw = () => { el.querySelector('.cmt-list').innerHTML = COMMITS.map(([d, l]) => `<button class="cmt-o ${d === sel ? 'on' : ''}" data-a="cmtsel" data-v="${d}"><b>${d} días de racha</b><span>${l}</span></button>`).join(''); };
  el._sel = v => { sel = +v; sfx.tap(); el._draw(); };
  el._ok = () => { S.commit = { days: sel, from: today(), done: false }; save(); closeTop(); render(); confetti(); toast(`¡Meta: ${sel} días de racha! 🔥`); };
  el._draw();
}

/* ---------- coach IA ---------- */
let chat = [];
function openCoach() {
  const el = openFull(`<div class="wrap"><div class="topbar">${xbtn()}<h3>Coach IA</h3><button class="xbtn" data-a="chatclear" aria-label="Nueva conversación">${I.refresh}</button></div>
    <div class="chat" id="chat"></div></div>
    <form class="composer" id="cform"><div class="cin-wrap"><input class="in" id="cin" placeholder="Preguntale a tu coach…" autocomplete="off">${N.isNative && N.SpeechRecognition ? `<button type="button" class="micbtn" data-a="mic" aria-label="Hablarle al coach"><span class="mici">${I.mic}</span><span class="stopi"></span></button><div class="recbar" aria-live="polite"><span class="recdot"></span><span class="rectxt">Escuchando…</span><span class="rectime">0:00</span></div>` : ''}</div><button class="sendbtn" aria-label="Enviar">${I.fwd}</button></form>`, null, 'coach');
  el._sc = el.querySelector('.wrap');
  el._cleanup = () => { if (el._abortRec) el._abortRec(); };
  const draw = () => {
    el.querySelector('#chat').innerHTML = chat.length ? chat.map(m => `<div class="msg ${m.role === 'user' ? 'u' : 'a'}">${esc(m.content)}</div>`).join('')
      : `<div style="text-align:center;padding:30px 0"><div class="logo" style="margin:0 auto 14px">${I.chat.replace('<svg', '<svg width="44" height="44"')}</div><h2>Tu coach de nutrición</h2><p class="sub">Conoce tus metas y lo que comiste.</p></div>
        <div class="chips" style="flex-wrap:wrap;justify-content:center">${['¿Qué ceno para cerrar bien el día?', 'Ideas de desayuno con mucha proteína', '¿Cómo voy esta semana?', '¿Qué snack me conviene ahora?'].map(s => `<button class="chip" data-a="chatsug" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div>`;
    el._sc.scrollTop = el._sc.scrollHeight;
  };
  el._draw = draw; draw();
  el.querySelector('#cform').addEventListener('submit', e => { e.preventDefault(); if (el._stopRec) return el._stopRec(); const q = el.querySelector('#cin').value.trim(); el.querySelector('#cin').value = ''; if (q) askOnce(q, el); });
}
// Micrófono: el reconocimiento de voz del teléfono pasa lo que decís a texto.
// Mientras hablás se ve una barra con el tiempo y el texto que el teléfono va reconociendo.
// Ojo: Android avisa "stopped" ANTES de entregar el texto final, por eso se espera un momento antes de enviar.
async function toggleMic() {
  const el = layer.at(-1), SR = N.SpeechRecognition; if (!el || !SR) return;
  if (el._stopRec) return el._stopRec(); // segundo toque: terminar y enviar
  if (el._busy) return toast('Esperá que termine de responder');
  try {
    if (!(await SR.available()).available) return toast('Tu teléfono no tiene reconocimiento de voz');
    let p = await SR.checkPermissions(); if (p.speechRecognition !== 'granted') p = await SR.requestPermissions();
    if (p.speechRecognition !== 'granted') return toast('Activá el permiso de micrófono para Mi Nutri');
  } catch (e) { return toast('No se pudo usar el micrófono'); }
  const form = el.querySelector('#cform'), txt = el.querySelector('.rectxt'), tm = el.querySelector('.rectime');
  let text = '', subs = [], endT = null, heard = false, done = false, quiet = false;
  const t0 = Date.now();
  const show = () => { txt.textContent = text ? (text.length > 40 ? '…' + text.slice(-40) : text) : form.classList.contains('proc') ? 'Procesando…' : 'Escuchando…'; };
  const finish = () => {
    if (done) return; done = true; clearInterval(tick); clearTimeout(endT); subs.forEach(x => x.remove());
    el._stopRec = el._abortRec = null; form.classList.remove('recording', 'proc'); SR.stop().catch(() => {});
    const q = text.trim(); if (quiet || !el.isConnected) return;
    if (q) askOnce(q, el); else toast('No te escuché, probá de nuevo');
  };
  const settle = ms => { clearTimeout(endT); endT = setTimeout(finish, ms); };
  const stop = () => { if (!form.classList.contains('proc')) { form.classList.add('proc'); show(); SR.stop().catch(() => {}); } settle(1800); };
  const tick = setInterval(() => {
    const sec = Math.floor((Date.now() - t0) / 1000); tm.textContent = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
    if (sec >= 45) stop(); // tope de duración
    if (!heard && sec >= 8) finish(); // silencio: Android cancela sin avisar
  }, 250);
  el._stopRec = stop; el._abortRec = () => { quiet = true; finish(); };
  form.classList.add('recording'); show();
  try { N.Haptics.impact({ style: N.ImpactStyle.Light }); } catch (e) {}
  subs.push(await SR.addListener('partialResults', d => { const m = d.matches && d.matches[0]; if (m) { text = m; heard = true; show(); if (form.classList.contains('proc')) settle(450); } }));
  subs.push(await SR.addListener('listeningState', st => { if (st.status === 'started') heard = true; if (st.status === 'stopped') { form.classList.add('proc'); show(); settle(1800); } }));
  try { await SR.start({ language: 'es-419', maxResults: 1, partialResults: true, popup: false }); } catch (e) { finish(); }
}
const askOnce = (q, el) => { if (!el || el._busy) return; el._busy = true; ask(q, el).finally(() => { el._busy = false; }); };
async function ask(q, el) {
  chat.push({ role: 'user', content: q }, { role: 'assistant', content: '…' }); el._draw();
  const G = T(), k = today(), t = tot(k), p = S.profile;
  const hist = weekKeys().map(x => { const tt = tot(x); return tt.n ? `${x}: ${r0(tt.kcal)} kcal, P${r0(tt.pro)} C${r0(tt.carb)} G${r0(tt.fat)}, agua ${dayOr(x).water || 0} ml` : null; }).filter(Boolean).join(' | ');
  const system = `Sos el coach de nutrición personal del usuario dentro de su app. Hablás español de Paraguay (usás "vos"), cálido, directo y práctico. Conocés la comida local (chipa, sopa paraguaya, mandioca, asado, tereré, empanadas). Respuestas cortas (máx. 150 palabras), con números concretos y sin tablas ni markdown pesado. No reemplazás a un médico: si mencionan síntomas o condiciones médicas, sugerí consultar a un profesional.
Perfil: ${p.sex === 'm' ? 'hombre' : 'mujer'}, ${p.age} años, ${p.cm} cm, ${lastWeight()} kg, meta ${G.weight} kg, objetivo: ${p.goal} peso.
Metas diarias: ${G.kcal} kcal, proteína ${G.pro} g, carbos ${G.carb} g, grasas ${G.fat} g, fibra ${G.fiber} g, agua ${G.water} ml.
Hoy (${k}, ${new Date().toLocaleTimeString('es-PY', { hour: '2-digit', minute: '2-digit' })}): ${r0(t.kcal)} kcal, P${r0(t.pro)} C${r0(t.carb)} G${r0(t.fat)}, fibra ${r1(t.fiber)} g, agua ${dayOr(k).water || 0} ml, quemadas ${t.burn} kcal. Comidas: ${dayOr(k).foods.map(f => f.name).join(', ') || 'ninguna todavía'}.
Semana: ${hist || 'sin datos'}. Racha: ${streak()} días.`;
  const msgs = chat.slice(0, -1).slice(-16).map(m => ({ role: m.role, content: m.content }));
  const last = chat.at(-1);
  try {
    last.content = await aiChat(system, msgs, txt => { last.content = txt; const b = el.querySelector('#chat .msg:last-child'); if (b) b.textContent = txt; el._sc.scrollTop = el._sc.scrollHeight; });
  } catch (e) { last.content = e.message; }
  el._draw();
}

/* ============ ajustes ============ */
function openSettings() {
  const el = openFull('', null); el.style.background = 'var(--bg)'; el._draw = () => drawSettings(el); el._draw();
}
function drawSettings(el) {
  const G = T(), p = S.profile, A = auto(p);
  const opt = (a, ic, col, t, v = '', extra = '') => `<button class="opt" data-a="${a}" ${extra}><span class="oi" style="color:${col}">${ic}</span><span class="ot">${t}</span><span class="ov">${v}</span><span class="chev">${I.chev.replace('<svg', '<svg width="18" height="18"')}</span></button>`;
  const sw = (key, ic, col, t) => `<button class="opt" data-a="setsw" data-v="${key}"><span class="oi" style="color:${col}">${ic}</span><span class="ot">${t}</span><span class="switch ${S.set[key] ? 'on' : ''}"></span></button>`;
  const actName = { 1.2: 'Sedentario', 1.375: 'Ligero', 1.55: 'Moderado', 1.725: 'Intenso', 1.9: 'Muy intenso' }[p.act];
  el.innerHTML = `<div class="cfg-head"><button class="xbtn" data-a="close" aria-label="Volver">${I.back}</button><h3>Configuración</h3><span></span></div><div class="wrap">
    <div class="group"><div class="gt">Metas</div>
      ${opt('goal', I.flame, '#FF6B2C', 'Calorías', fmt(G.kcal) + ' kcal', 'data-v="kcal"')}
      ${opt('goal', I.pie, '#F5A524', 'Macros', `${G.carb}/${G.fat}/${G.pro} g`, 'data-v="macros"')}
      ${opt('goal', I.clock, '#8B6CFF', 'Ayuno', G.fast + ' h', 'data-v="fast"')}
      ${opt('goal', I.drop, '#3FA9F5', 'Agua', fmt(G.water) + ' ml', 'data-v="water"')}
      ${opt('goal', I.scale, '#E04848', 'Peso meta', wDisp(G.weight) + ' ' + wUnit(), 'data-v="weight"')}
      ${opt('goal', I.activity, '#B03FD1', 'Calorías por quemar', fmt(G.burn) + ' kcal', 'data-v="burn"')}
      <button class="opt" data-a="addex"><span class="oi" style="color:var(--ok)">${I.bolt}</span><span class="ot">Sumar ejercicio a mis calorías<br><small style="color:var(--mut);font-weight:500">Comer más los días que entrenás</small></span><span class="switch ${S.goals.addEx ? 'on' : ''}"></span></button>
      ${opt('recalc', I.restart, 'var(--mut)', 'Recalcular plan', '')}</div>
    <div class="group"><div class="gt">Actividad</div>${opt('goal', I.activity, '#4A9A2B', 'Nivel de actividad', actName, 'data-v="act"')}
      <div class="opt" style="cursor:default"><span class="oi" style="color:var(--mut)">${I.target}</span><span class="ot">Metabolismo basal / gasto diario</span><span class="ov">${fmt(A.bmr)} / ${fmt(A.tdee)}</span></div></div>
    <div class="group"><div class="gt">Preferencias alimentarias</div>
      ${opt('goal', I.fork, '#E5487A', 'Comidas por día', S.set.mealsPerDay, 'data-v="meals"')}
      ${opt('goal', I.clock, '#1FA67A', 'Ventana de alimentación', S.set.winStart + ' – ' + S.set.winEnd, 'data-v="window"')}</div>
    <div class="group"><div class="gt">Aplicación</div>
      ${opt('reminders', I.bell, '#F5B400', 'Notificaciones y recordatorios', S.reminders.filter(r => r.on).length + ' activos')}
      ${sw('sound', I.music, '#6C5CE7', 'Efectos de sonido')}${sw('haptics', I.activity, '#3B7BF2', 'Vibración')}
      ${opt('reorder', I.layout, '#1593C9', 'Diseño de inicio', '')}
      ${opt('unit', I.ruler, '#C99700', 'Sistema de medición', S.set.unit === 'kg' ? 'Métrico (kg)' : 'Imperial (lb)')}
      <div class="opt" style="flex-wrap:wrap;cursor:default"><span class="oi" style="color:#E2583E">${I.palette}</span><span class="ot">Color de la app</span>
        <div class="themes" style="width:100%;padding-left:38px">${THEMES.map(([n, c]) => `<button class="${S.set.theme === c ? 'on' : ''}" style="background:${c}" data-a="theme" data-v="${c}" aria-label="${n}"></button>`).join('')}</div></div></div>
    <div class="group"><div class="gt">Tus datos</div>
      ${opt('appkey', I.key, '#151517', 'API key de Anthropic', apiKey ? 'Configurada ✓' : 'Falta configurar')}
      ${opt('export', I.cloud, '#3FA9F5', 'Copiar respaldo de mis datos', '')}
      ${opt('restore', I.refresh, '#1FA67A', 'Restaurar desde un respaldo', '')}
      <button class="opt red" data-a="wipe"><span class="oi" style="color:var(--bad)">${I.trash}</span><span class="ot">Borrar todos mis datos</span></button></div>
    <p class="sub" style="text-align:center">Mi Nutri 1.0 · uso personal</p></div>`;
}
function goalSheet(key) {
  const G = T(), A = auto(S.profile);
  const f = {
    kcal: ['Calorías diarias', [['kcal', 'kcal', G.kcal]], A.kcal + ' kcal'], water: ['Meta de agua', [['water', 'ml', G.water]], A.water + ' ml'],
    fast: ['Meta de ayuno', [['fast', 'horas', G.fast]], '14 h'], burn: ['Calorías por quemar', [['burn', 'kcal', G.burn]], A.burn + ' kcal'],
    weight: ['Peso meta', [['weight', wUnit(), wDisp(G.weight)]], ''], macros: ['Macros diarios', [['carb', 'Carbohidratos (g)', G.carb], ['fat', 'Grasas (g)', G.fat], ['pro', 'Proteínas (g)', G.pro]], `${A.carb}/${A.fat}/${A.pro} g`],
  }[key];
  if (key === 'act') return openSheet(`<h2>Nivel de actividad</h2>${[[1.2, 'Sedentario', 'Oficina, poco movimiento'], [1.375, 'Ligero', '1–3 entrenos por semana'], [1.55, 'Moderado', '3–5 entrenos por semana'], [1.725, 'Intenso', '6–7 entrenos por semana'], [1.9, 'Muy intenso', 'Trabajo físico + entreno']].map(([v, n, d]) => `<button class="choice ${S.profile.act === v ? 'on' : ''}" style="margin-top:8px" data-a="setact" data-v="${v}"><span>${n}<small>${d}</small></span></button>`).join('')}`);
  if (key === 'meals') return openSheet(`<h2>Comidas por día</h2><div class="grid3" style="margin-top:12px">${[2, 3, 4, 5, 6].map(n => `<button class="choice ${S.set.mealsPerDay === n ? 'on' : ''}" style="justify-content:center" data-a="setmeals" data-v="${n}">${n}</button>`).join('')}</div>`);
  if (key === 'window') return openSheet(`<h2>Ventana de alimentación</h2><p class="sub">El horario en el que comés. Se usa para tu plan y tu ayuno.</p><div class="grid2"><div><label class="f">Desde</label><input class="in" type="time" id="ws" value="${S.set.winStart}"></div><div><label class="f">Hasta</label><input class="in" type="time" id="we" value="${S.set.winEnd}"></div></div><button class="btn" data-a="setwin">Guardar</button>`);
  openSheet(`<h2>${f[0]}</h2>${f[2] ? `<p class="sub">Recomendado para vos: ${f[2]}</p>` : ''}${f[1].map(([k, l, v]) => `<label class="f">${l}</label><input class="in" type="number" inputmode="decimal" data-g="${k}" value="${v}">`).join('')}
    <button class="btn" data-a="setgoal">Guardar</button><button class="link" data-a="resetgoal" data-v="${f[1].map(x => x[0]).join(',')}">Volver al recomendado</button>`);
}
function remindersScreen() {
  const el = openFull('', null); el.style.background = 'var(--bg)';
  el._draw = () => {
    const perm = el._perm || 'prompt';
    el.innerHTML = `<div class="cfg-head"><button class="xbtn" data-a="close" aria-label="Volver">${I.back}</button><h3>Notificaciones</h3><span></span></div><div class="wrap">
      <div class="group" style="padding:16px"><b style="font-size:17px">${perm === 'granted' ? 'Notificaciones activadas ✓' : 'Activá las notificaciones'}</b>
        <p class="sub" style="margin:6px 0 0">${perm === 'granted' ? 'Te avisamos a la hora elegida. Si ya registraste esa comida, no te molestamos.' : perm === 'unsupported' ? 'Las notificaciones funcionan en la app instalada.' : perm === 'denied' ? 'Están bloqueadas. Activalas en Ajustes del teléfono → Apps → Mi Nutri → Notificaciones.' : 'Recordatorios para tus comidas, agua, peso y racha.'}</p>
        ${perm !== 'unsupported' ? `<button class="btn ${perm === 'granted' ? 'ghost' : ''}" data-a="pushon">${perm === 'granted' ? 'Enviar notificación de prueba' : 'Activar notificaciones'}</button>` : ''}</div>
      <div class="group">${S.reminders.map((r, i) => `<div class="rem"><span class="t"><b>${esc(r.title.replace(/\s\S+$/u, ''))}</b><span>${esc(r.body)}</span></span><input type="time" value="${r.time}" data-rt="${i}" aria-label="Hora"><button class="switch ${r.on ? 'on' : ''}" data-a="remsw" data-v="${i}" aria-label="Activar"></button></div>`).join('')}</div></div>`;
    el.querySelectorAll('[data-rt]').forEach(inp => inp.addEventListener('change', () => { if (!/^\d{1,2}:\d{2}$/.test(inp.value)) { inp.value = S.reminders[+inp.dataset.rt].time; return; } S.reminders[+inp.dataset.rt].time = inp.value; save(); pushStatus(); }));
  };
  el._draw(); notifPerm().then(p => { el._perm = p; el._draw(); });
}
function reorderScreen() {
  const names = { consumed: 'Calorías consumidas', burn: 'Calorías por quemar', meals: 'Comidas de hoy', plan: 'Plan de comidas', water: 'Agua', score: 'Puntuación nutricional', fiber: 'Fibra', fast: 'Ayuno', weight: 'Peso' };
  const el = openFull('', null);
  el._draw = () => { el.innerHTML = `<div class="wrap"><div class="topbar">${xbtn()}<h3>Cambiar orden</h3><span style="width:44px"></span></div><p class="sub">Ordená las tarjetas de inicio. Las ocultas no se muestran.</p>
    <div class="draglist">${S.set.order.map((id, i) => `<div class="dr"><b style="${S.set.hidden?.includes(id) ? 'opacity:.4' : ''}">${names[id]}</b><button data-a="mv" data-v="${i}" data-d="-1" aria-label="Subir" ${i === 0 ? 'disabled' : ''}>↑</button><button data-a="mv" data-v="${i}" data-d="1" aria-label="Bajar" ${i === S.set.order.length - 1 ? 'disabled' : ''}>↓</button><button data-a="hidecard" data-v="${id}" aria-label="Ocultar">${S.set.hidden?.includes(id) ? '+' : '−'}</button></div>`).join('')}</div>
    <button class="btn" data-a="close">Listo</button></div>`; };
  el._draw();
}
function appKeySheet(first) {
  openSheet(`<h2>API key de Anthropic</h2><p class="sub">Activa el escaneo con IA, el plan de comidas y el coach. Creala en console.anthropic.com → API Keys. Queda guardada solo en este teléfono.</p>
    <input class="in" id="akey" placeholder="sk-ant-..." autocomplete="off" type="password" value="${esc(apiKey)}">
    <button class="btn" data-a="savekey" data-v="${first ? 1 : ''}">Guardar</button>`);
}

/* ============ onboarding ============ */
const OB = { step: 0, d: { sex: 'm', age: 30, cm: 170, kg: 75, goal: 'perder', act: 1.375, pace: 1, goalKg: 70 } };
function onboarding() {
  $('#dock')?.remove();
  const d = OB.d, steps = ['welcome', 'sex', 'age', 'cm', 'kg', 'goal', 'goalKg', 'pace', 'act', 'calc', 'plan'];
  const s = steps[OB.step], pr = OB.step / (steps.length - 1) * 100;
  const head = s === 'welcome' ? '' : `<div class="prog"><button class="xbtn" data-a="obback" aria-label="Atrás">${I.back}</button><div class="bar"><i style="width:${pr}%"></i></div></div>`;
  const choice = (key, v, t, sub = '') => `<button class="choice ${d[key] == v ? 'on' : ''}" data-a="obset" data-k="${key}" data-v="${v}"><span>${t}${sub ? `<small>${sub}</small>` : ''}</span></button>`;
  const num = (key, unit, min, max, step = 1) => `<div class="bigin"><input id="obn" type="number" inputmode="decimal" min="${min}" max="${max}" step="${step}" value="${d[key]}" data-k="${key}"><span>${unit}</span></div>`;
  const B = {
    welcome: () => `<div class="body" style="align-items:center;text-align:center"><div class="logo">${LOGO}</div><h1 style="margin-top:26px">Contá calorías<br>con una foto</h1><p class="sub">Tu nutricionista de bolsillo: escaneá tu plato, seguí tus macros y llegá a tu meta.</p></div><button class="btn" data-a="obnext">Empezar</button><button class="link" data-a="obrestore">Ya tengo un respaldo: restaurar</button>`,
    sex: () => `<h1>¿Cuál es tu sexo?</h1><p class="sub">Lo usamos para calcular tu metabolismo.</p><div class="body">${choice('sex', 'm', 'Hombre')}${choice('sex', 'f', 'Mujer')}</div>`,
    age: () => `<h1>¿Cuántos años tenés?</h1><div class="body">${num('age', 'años', 14, 99)}</div><button class="btn" data-a="obnext">Continuar</button>`,
    cm: () => `<h1>¿Cuánto medís?</h1><div class="body">${num('cm', 'cm', 120, 220)}</div><button class="btn" data-a="obnext">Continuar</button>`,
    kg: () => `<h1>¿Cuánto pesás hoy?</h1><div class="body">${num('kg', 'kg', 35, 250, .1)}</div><button class="btn" data-a="obnext">Continuar</button>`,
    goal: () => `<h1>¿Cuál es tu objetivo?</h1><div class="body">${choice('goal', 'perder', 'Bajar de peso', 'Perder grasa sin pasar hambre')}${choice('goal', 'mantener', 'Mantener mi peso', 'Comer mejor y sentirme bien')}${choice('goal', 'ganar', 'Ganar músculo', 'Subir de peso de forma limpia')}</div>`,
    goalKg: () => `<h1>¿Cuál es tu peso meta?</h1><p class="sub">Hoy: ${d.kg} kg</p><div class="body">${num('goalKg', 'kg', 35, 250, .1)}</div><button class="btn" data-a="obnext">Continuar</button>`,
    pace: () => `<h1>¿A qué ritmo?</h1><div class="body">${choice('pace', 0, 'Tranqui', '~0,25 kg por semana')}${choice('pace', 1, 'Recomendado', '~0,5 kg por semana')}${choice('pace', 2, 'Rápido', '~0,75 kg por semana')}</div>`,
    act: () => `<h1>¿Qué tan activo sos?</h1><div class="body">${choice('act', 1.2, 'Sedentario', 'Oficina, poco movimiento')}${choice('act', 1.375, 'Ligero', '1–3 entrenos por semana')}${choice('act', 1.55, 'Moderado', '3–5 entrenos por semana')}${choice('act', 1.725, 'Intenso', '6–7 entrenos por semana')}</div>`,
    calc: () => `<div class="body" style="align-items:center;text-align:center"><div class="fastring">${ring(0, 180, 14, 'var(--ink)')}<b id="calcp">0%</b></div><h1 style="margin-top:10px;font-size:32px">Creando tu plan…</h1><p class="sub" id="calct">Calculando tu metabolismo</p></div>`,
    plan: () => { const A = auto(d); const wk = d.goal === 'mantener' ? 0 : Math.abs(d.kg - d.goalKg) / [0.25, 0.5, 0.75][d.pace]; const eta = new Date(Date.now() + wk * 7 * 864e5);
      return `<div class="body plan-reveal"><p class="sub" style="margin:0">Tu meta diaria</p><div class="kc">${fmt(A.kcal)}</div><p style="font-weight:700;margin:0">kcal por día</p>
        <div class="kpis" style="margin-top:22px"><div class="kpi"><span>Carbos</span><b style="color:var(--carb)">${A.carb} g</b></div><div class="kpi"><span>Grasas</span><b style="color:var(--fat)">${A.fat} g</b></div><div class="kpi"><span>Proteínas</span><b style="color:var(--pro)">${A.pro} g</b></div></div>
        ${wk ? `<p class="sub" style="margin-top:18px">Llegarías a <b style="color:var(--ink)">${d.goalKg} kg</b> cerca del <b style="color:var(--ink)">${eta.toLocaleDateString('es-PY', { day: 'numeric', month: 'long', year: 'numeric' })}</b></p>` : ''}</div>
        <button class="btn" data-a="obfinish">¡Empezar!</button>`; },
  };
  app.innerHTML = `<div class="${s === 'welcome' ? 'welcome' : ''}" style="min-height:100vh"><div class="onb">${head}${B[s]()}</div></div>`;
  const n = $('#obn'); if (n) { n.addEventListener('input', () => d[n.dataset.k] = +n.value); setTimeout(() => n.focus(), 350); }
  if (s === 'calc') {
    const txt = ['Calculando tu metabolismo', 'Ajustando a tu actividad', 'Repartiendo tus macros', 'Personalizando tu plan'];
    let p = 0; const iv = setInterval(() => { p = Math.min(100, p + 2); const c = $('#calcp'); if (!c) return clearInterval(iv); c.textContent = p + '%'; c.previousElementSibling.outerHTML = ring(p / 100, 180, 14, 'var(--ink)'); $('#calct').textContent = txt[Math.min(3, p / 26 | 0)]; if (p >= 100) { clearInterval(iv); sfx.success(); OB.step++; onboarding(); } }, 45);
  }
}
const LOGO = `<svg viewBox="0 0 64 64" width="60" height="60"><circle cx="32" cy="34" r="20" fill="#151517"/><circle cx="48" cy="22" r="9" fill="var(--theme)"/><path d="M24 34a8 8 0 0 1 8-8" stroke="var(--theme)" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;

/* ============ eventos ============ */
const A = {
  tab: v => { ui.tab = v; toggleFab(false); sfx.tap(); scrollTo(0, 0); render(); },
  fab: () => toggleFab(),
  day: v => { ui.date = v; sfx.tap(); render(); },
  close: () => closeTop(),
  settings: openSettings, coach: openCoach,
  toggle: v => { S.set.toggles[v] = !S.set.toggles[v]; save({ local: true }); sfx.tap(); render(); },
  cardmenu: v => ({ consumed: () => openSettings() || goalSheet('kcal'), burn: () => goalSheet('burn'), water: () => goalSheet('water'), fiber: () => toast('Meta: 14 g por cada 1.000 kcal'), weight: () => goalSheet('weight') }[v] || (() => {}))(),
  scan: () => { pendingMeal = null; openCamera(); },
  shoot, gallery: () => $('#gallery').click(),
  describe: () => { pendingMeal = null; if (layer.length && layer.at(-1).classList.contains('cam')) closeTop(); setTimeout(openDescribe, 50); },
  'ex-desc': v => { $('#desc').value = v; },
  godesc: () => { const t = $('#desc').value.trim(); if (!t) return toast('Escribí qué comiste'); closeTop(); setTimeout(() => analyzeImage(null, t), 260); },
  retry: () => layer.at(-1)._retry?.(),
  'g-': v => { const f = R.items[+v]; f.grams = Math.max(5, f.grams - (f.base >= 100 ? 10 : 5)); renderResult(layer.at(-1)); },
  'g+': v => { const f = R.items[+v]; f.grams += f.base >= 100 ? 10 : 5; renderResult(layer.at(-1)); },
  rmeal: v => { R.meal = v; renderResult(layer.at(-1)); },
  saveR: () => saveResult(false), savefav: () => saveResult(true),
  fixR: () => { const fx = $('#fix').value.trim(); if (!fx) return; const img = R.preview; closeTop(); setTimeout(() => { const c = document.createElement('canvas'); if (!img) return analyzeImage(null, (R.text || '') + '. Corrección: ' + fx); const im = new Image(); im.onload = () => { c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); analyzeImage(c, 'Corrección del usuario: ' + fx); }; im.src = img; }, 260); },
  search: () => openSearch('search'), saved: () => openSearch('saved'), barcode: () => { pendingMeal = null; openBarcode(); },
  stab: v => { const el = layer.at(-1); el._mode = v; el.querySelectorAll('[data-a=stab]').forEach(b => b.classList.toggle('on', b.dataset.v === v)); el._draw(); },
  pickmeal: (v, b) => { pendingMeal = v; b.parentElement.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === b)); },
  pickfood: v => portionSheet(layer.at(-1)._list[+v]),
  ps: v => layer.at(-1).querySelector('.sheet')._ps(v), psm: v => layer.at(-1).querySelector('.sheet')._psm(+v), psok: () => layer.at(-1).querySelector('.sheet')._ok(),
  bcgo: () => { const c = $('#bc').value.trim(); if (c) { closeTop(); setTimeout(() => lookupBarcode(c), 260); } },
  food: foodDetail,
  fmeal: (v, b) => { layer.at(-1).querySelector('.sheet')._meal = v; b.parentElement.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === b)); },
  fsave: id => { const f = day(ui.date).foods.find(x => x.id === id); Object.assign(f, { kcal: +$('#fk').value || 0, grams: +$('#fg').value || 0, pro: +$('#fp').value || 0, carb: +$('#fc').value || 0, fat: +$('#ff').value || 0, meal: layer.at(-1).querySelector('.sheet')._meal }); save(); closeTop(); render(); },
  fdel: id => { const d = day(ui.date); d.foods = d.foods.filter(x => x.id !== id); save(); closeTop(); render(); toast('Eliminado'); },
  fdup: id => { const f = day(ui.date).foods.find(x => x.id === id); ui.date = today(); addFoods([{ ...f, pro: f.pro, carb: f.carb }], { img: f.img, cat: f.cat, score: f.score, meal: mealNow() }); },
  ffav: id => { const f = day(ui.date).foods.find(x => x.id === id); S.saved.unshift({ ...f, id: uid() }); save(); sfx.pop(); toast('Guardado ★'); },
  exercise: openExercise,
  pickex: v => { if (v === 'custom') return exerciseSheet({ name: $('#q').value.trim() }); const e = EXERCISES[+v]; exerciseSheet({ name: e[0], met: e[1], icon: e[2] }); },
  exs: v => layer.at(-1).querySelector('.sheet')._exs(v), exok: () => layer.at(-1).querySelector('.sheet')._ok(),
  exdetail: id => openSheet(`<h2>Eliminar entrenamiento</h2><p class="sub">¿Querés borrarlo de este día?</p><button class="btn red" data-a="exdel" data-v="${id}">Eliminar</button>`),
  exdel: id => { const d = day(ui.date); d.ex = d.ex.filter(e => e.id !== id); save(); closeAll(); render(); },
  weight: weightSheet, ws: v => layer.at(-1).querySelector('.sheet')._ws(v), wok: () => layer.at(-1).querySelector('.sheet')._ok(),
  water: v => addWater(+v || 250),
  glass: v => { const d = day(ui.date), i = +v, f = Math.floor((d.water || 0) / 250); addWater((i === f - 1 ? i * 250 : (i + 1) * 250) - (d.water || 0)); },
  genplan: genPlan, recipe: v => recipe(+v),
  planlog: v => { const m = S.plans[ui.date].meals[+v]; addFoods([{ name: m.name, grams: 0, kcal: m.kcal, pro: m.pro, carb: m.carb, fat: m.fat, fiber: 0, score: 8 }], { meal: m.meal }); },
  fasttoggle: fastToggle,
  claim: (v, b) => { if (S.claimed[v]) return; S.claimed[v] = 1; S.coins += +b.dataset.r; save(); sfx.coin(); confetti(); render(); toast(`+${b.dataset.r} monedas 🪙`); },
  repair: () => { if (S.coins < 300) return; S.coins -= 300; S.repairs.push(addDays(today(), -1)); save(); sfx.success(); confetti(); render(); toast('¡Racha recuperada! 🔥'); },
  wk: v => { ui.statWeek = Math.min(0, ui.statWeek + +v); render(); },
  reorder: reorderScreen,
  mv: (v, b) => { const i = +v, j = i + +b.dataset.d, o = S.set.order;[o[i], o[j]] = [o[j], o[i]]; save(); layer.at(-1)._draw(); render(); },
  hidecard: v => { const h = S.set.hidden = S.set.hidden || []; h.includes(v) ? h.splice(h.indexOf(v), 1) : h.push(v); save(); layer.at(-1)._draw(); render(); },
  goal: goalSheet,
  setgoal: () => { document.querySelectorAll('[data-g]').forEach(i => { if (i.dataset.g === 'weight' && S.set.unit === 'lb') S.goals.weight = r1(+i.value / 2.20462); else S.goals[i.dataset.g] = +i.value || null; }); save(); closeTop(); refreshSettings(); render(); toast('Meta actualizada'); },
  resetgoal: v => { v.split(',').forEach(k => delete S.goals[k]); save(); closeTop(); refreshSettings(); render(); },
  setact: v => { S.profile.act = +v; save(); closeTop(); refreshSettings(); render(); },
  setmeals: v => { S.set.mealsPerDay = +v; save(); closeTop(); refreshSettings(); },
  setwin: () => { S.set.winStart = $('#ws').value; S.set.winEnd = $('#we').value; save(); closeTop(); refreshSettings(); },
  addex: () => { S.goals.addEx = !S.goals.addEx; save(); refreshSettings(); render(); },
  recalc: () => { closeAll(); OB.step = 1; OB.d = { ...S.profile, goalKg: S.profile.goalKg || S.profile.kg }; S._redo = true; S.profile = null; render(); },
  setsw: v => { S.set[v] = !S.set[v]; save({ local: true }); refreshSettings(); sfx.tap(); },
  unit: () => { S.set.unit = S.set.unit === 'kg' ? 'lb' : 'kg'; save(); refreshSettings(); render(); },
  theme: v => { S.set.theme = v; save(); sfx.tap(); refreshSettings(); render(); },
  reminders: remindersScreen,
  remsw: v => { S.reminders[+v].on = !S.reminders[+v].on; save(); layer.at(-1)._draw(); pushStatus(); },
  pushon: async () => { try { const el = layer.at(-1); if (await notifPerm() === 'granted') { await scheduleAll(); await testNotif(); toast('En 3 segundos te llega una de prueba'); } else if (await enablePush()) { toast('¡Notificaciones activadas! 🔔'); sfx.success(); } el._perm = await notifPerm(); el._draw(); } catch (e) { toast(e.message); } },
  appkey: () => appKeySheet(false), appkeyfirst: () => appKeySheet(true),
  savekey: async () => { await storeKey($('#akey').value.trim()); closeTop(); refreshSettings(); toast(apiKey ? 'API key guardada ✓' : 'API key borrada'); },
  restore: () => openSheet(`<h2>Restaurar respaldo</h2><p class="sub">Pegá el texto que copiaste con "Copiar respaldo". Reemplaza los datos actuales.</p><textarea class="in" id="bk" placeholder='{"v":1,...}'></textarea><button class="btn" data-a="dorestore">Restaurar</button>`),
  dorestore: () => { try { importData($('#bk').value.trim()); closeAll(); render(); toast('Datos restaurados ✓'); } catch (e) { toast('El texto no es un respaldo válido'); } },
  obrestore: () => A.restore(),
  export: () => navigator.clipboard?.writeText(exportData()).then(() => toast('Respaldo copiado: pegalo en WhatsApp o Notas'), () => toast('No se pudo copiar')),
  wipe: (v, b) => { if (!b.dataset.sure) { b.dataset.sure = 1; b.querySelector('.ot').textContent = 'Tocá de nuevo para confirmar'; return; } S = structuredClone(DEF); save(); closeAll(); render(); },
  chatsug: v => askOnce(v, layer.at(-1)), mic: toggleMic,
  streak: showStreak, stkok: () => { const again = !S.commit || S.commit.done; closeTop(); if (again) setTimeout(commitScreen, 300); },
  cmtsel: v => layer.at(-1)._sel(v), cmtok: () => layer.at(-1)._ok(),
  goretos: (v, b) => { b.remove(); closeAll(); ui.tab = 'retos'; render(); }, chatclear: () => { chat = []; layer.at(-1)._draw(); },
  obnext: () => { const n = $('#obn'); if (n) { const v = +n.value; if (!v || v < +n.min || v > +n.max) return toast(`Ingresá un valor entre ${n.min} y ${n.max}`); OB.d[n.dataset.k] = v; } if (OB.step === 0 && OB.d.goalKg === 70) OB.d.goalKg = OB.d.kg; OB.step++; sfx.tap(); onboarding(); },
  obback: () => { OB.step = Math.max(0, OB.step - 1); if (OB.d.goal === 'mantener' && (OB.step === 6 || OB.step === 7)) OB.step = 5; onboarding(); },
  obset: (v, b) => { const k = b.dataset.k; OB.d[k] = isNaN(+v) ? v : +v; sfx.tap(); if (k === 'kg' || k === 'goal') OB.d.goalKg = OB.d.goal === 'mantener' ? OB.d.kg : OB.d.goal === 'perder' ? r0(OB.d.kg * .9) : r0(OB.d.kg * 1.06); setTimeout(() => { OB.step++; if (OB.d.goal === 'mantener' && ['goalKg', 'pace'].includes(['welcome', 'sex', 'age', 'cm', 'kg', 'goal', 'goalKg', 'pace', 'act', 'calc', 'plan'][OB.step])) OB.step = 8; onboarding(); }, 180); },
  obfinish: () => { const d = OB.d; S.profile = { sex: d.sex, age: d.age, cm: d.cm, kg: d.kg, goal: d.goal, act: d.act, pace: d.pace, goalKg: d.goal === 'mantener' ? d.kg : d.goalKg }; if (S.weights[today()] == null) S.weights[today()] = d.kg; delete S._redo; S.goals = { addEx: S.goals.addEx }; save(); confetti(); sfx.success(); ui.tab = 'home'; render(); if (!apiKey) setTimeout(() => appKeySheet(false), 900); scheduleAll(); },
};
function refreshSettings() { layer.forEach(l => l._draw && l._draw()); }
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  const f = A[b.dataset.a]; if (!f) return;
  if (b.dataset.a !== 'fab' && ui.fab && b.closest('#fabmenu')) { ui.fab = false; $('#fabmenu')?.remove(); $('#fabscrim')?.remove(); document.querySelector('.fab')?.classList.remove('open'); f(b.dataset.v, b); return; }
  f(b.dataset.v, b);
});
document.addEventListener('change', async e => {
  if (e.target.id === 'gallery' || e.target.id === 'camfile') {
    const file = e.target.files[0]; e.target.value = ''; if (!file) return;
    if (layer.length && layer.at(-1).classList.contains('cam')) closeTop();
    try { analyzeImage(await fileToCanvas(file)); } catch (err) { toast('No se pudo leer la imagen'); }
  }
});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.profile && !layer.length) { if (ui.date !== today() && ui.date === addDays(today(), -1)) ui.date = today(); render(); } });

/* ============ arranque ============ */
// Widget de Android: la app deja un resumen del día en Preferences (SharedPreferences "CapacitorStorage")
// y el widget lo lee. Se recalcula con cada cambio (con un pequeño retraso para agrupar).
let widgetT;
function pushWidget() {
  if (!N.isNative || !N.NutriWidget || !S.profile) return;
  clearTimeout(widgetT);
  widgetT = setTimeout(async () => {
    try {
      const k = today(), t = tot(k), G = T();
      const w = { date: k, goal: Math.round(kcalGoal(G, t)), eaten: Math.round(t.kcal), water: dayOr(k).water || 0, waterGoal: G.water, streak: streak(), logged: logged(k), pro: Math.round(t.pro), proGoal: G.pro };
      await N.Preferences.set({ key: 'widget', value: JSON.stringify(w) });
      await N.NutriWidget.refresh();
    } catch (e) { console.warn('widget', e); }
  }, 400);
}
// Botones del widget: abren la app con minutri://scan o minutri://water
const widgetAct = u => String(u || '').replace(/^minutri:\/\//, '').split(/[/?#]/)[0];
function handleAction(a) {
  if (!S.profile || !a) return;
  closeAll(); toggleFab(false);
  if (a === 'scan') setTimeout(openCamera, 250);
  if (a === 'water') setTimeout(() => addWater(250), 250);
  if (a === 'weight') setTimeout(weightSheet, 250);
}
(async () => {
  await loadKey();
  if (await restoreMirror()) toast('Datos recuperados ✓');
  render();
  if (N.isNative) {
    N.App.addListener('backButton', () => { if (ui.fab) return toggleFab(false); if (layer.length) return closeTop(); if (!S.profile && OB.step > 0) return A.obback(); if (ui.tab !== 'home') { ui.tab = 'home'; render(); return; } N.App.minimizeApp(); });
    N.App.addListener('resume', () => { if (S.profile && !layer.length) { ui.date = today(); render(); } scheduleAll(); pushWidget(); });
    LN.addListener('localNotificationActionPerformed', ev => handleAction(ev.notification?.extra?.a));
    N.App.addListener('appUrlOpen', e => handleAction(widgetAct(e.url)));
    N.App.getLaunchUrl().then(r => { if (r && r.url) setTimeout(() => handleAction(widgetAct(r.url)), 600); }).catch(() => {});
    pushWidget();
    scheduleAll();
  }
})();
})();
