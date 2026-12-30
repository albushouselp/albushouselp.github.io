// Lo que comparten equipo.html (limpiadoras) y gestion.html (nosotros).
const EXEC = 'https://script.google.com/macros/s/AKfycbyuiqs2txlGSNSJP3uerXycoMF5bu30pi51RF6RhzpiYAGJXRFXHgSJHC3DwUwL8UHZpg/exec';
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} } };
/** e.server = ha contestado el servidor (no vale la pena repetir). Sin e.server = no hay conexión o no se sabe. */
async function call(fn, ...args) {
  let t; const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 45000);
  try { t = await (await fetch(EXEC, { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn, args }) })).text(); t = JSON.parse(t); }
  catch (e) { throw new Error('Sin conexión. Comprueba internet y prueba otra vez.'); } finally { clearTimeout(tm); }
  if (t.error) { const e = new Error(t.error); e.server = true; throw e; }
  return t.r;
}
const newOp = () => (Date.now().toString(36) + Math.random().toString(36).slice(2, 10)).padEnd(12, '0');
const hm = m => !m ? '0 h' : [Math.floor(m / 60) ? Math.floor(m / 60) + ' h' : '', m % 60 ? m % 60 + ' min' : ''].filter(Boolean).join(' ');
const addDay = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
/** Hoy en Canarias, según el reloj del móvil. */
const dayNow = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Atlantic/Canary' }).format(new Date());
/** «Lunes 01/03/26» */
const dayTxt = d => { const w = new Date(d + 'T12:00:00Z').toLocaleDateString('es-ES', { weekday: 'long', timeZone: 'UTC' }); return w[0].toUpperCase() + w.slice(1) + ' ' + d.slice(8) + '/' + d.slice(5, 7) + '/' + d.slice(2, 4); };
const monTxt = m => { const s = new Date(m + '-15T12:00:00Z').toLocaleDateString('es-ES', { month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(' de ', ' '); return s[0].toUpperCase() + s.slice(1); };
const addMon = (m, n) => { const x = new Date(m + '-15T12:00:00Z'); x.setUTCMonth(x.getUTCMonth() + n); return x.toISOString().slice(0, 7); };
const units = (n, u) => n + (u ? ' ' + u + (n === 1 ? '' : u === 'par' ? 'es' : 's') : '');
const low = i => i.n !== null && i.n < i.want;
const left = i => i.n === null ? 'Sin contar' : i.n ? (i.n === 1 ? 'Queda ' : 'Quedan ') + units(i.n, i.u) : 'No queda';
const pic = id => `<img src="${ICONO[id] || ''}" alt="">`;
const ico = d => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const PEN = 'M4 20l1-4.500L16.500 4 20 7.500 8.500 19zM14 6.500L17.500 10', CHECK = 'M5 12.500l4.500 4.500L19 7';
const groups = its => [...new Set(its.map(i => i.g))].map(g => [g, its.filter(i => i.g === g)]);
/** horas { 'día|piso': min } → [{ d, p, m }], lo último primero */
const hourList = h => Object.keys(h || {}).map(k => ({ d: k.split('|')[0], p: k.split('|')[1], m: h[k] })).sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : a.p < b.p ? -1 : 1);
const total = l => l.reduce((t, x) => t + x.m, 0);
const byPiso = l => [...new Set(l.map(x => x.p))].sort().map(p => [p, total(l.filter(x => x.p === p))]);
let toastT;
function toast(text, label, f) {
  $('toast').innerHTML = `<span>${esc(text)}</span>` + (label ? `<button>${esc(label)}</button>` : ''); $('toast').hidden = false;
  if (label) $('toast').querySelector('button').onclick = () => { $('toast').hidden = true; f(); };
  clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, label ? 8000 : 4500);
}
/** Elegir el tiempo: − / + de 10 minutos y botones con lo más normal. */
const CHIPS = [30, 60, 90, 120, 150, 180, 210, 240];
const chipTxt = m => Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');
const timeHtml = m => `<div class="time"><button data-dm="-10" aria-label="10 minutos menos">−</button><output class="${m ? '' : 'z'}">${hm(m)}</output><button data-dm="10" aria-label="10 minutos más">+</button></div><div class="chips">${CHIPS.map(c => `<button data-m="${c}" aria-label="${hm(c)}" aria-pressed="${c === m}">${chipTxt(c)}</button>`).join('')}</div>`;
const timeTap = (b, m) => b.dataset.dm ? Math.max(0, Math.min(960, m + Number(b.dataset.dm))) : Number(b.dataset.m);
