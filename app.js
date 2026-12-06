'use strict';

/* ============================================================
   Breaking: freezes, combos y entrenos, con exportación al Calendario de Apple.
   Todo se guarda en este dispositivo (localStorage).
   ============================================================ */

const STORE_KEY = 'organizador.v1';
const DEFAULT_FREEZES = ['Baby', 'Estirado', 'Hombro', 'Cabeza', 'Chair', 'Codo', 'Pino'];
const DEFAULT_FOOTWORKS = ['6 step', '4 step', '3 step', '2 step', 'CC', 'Kick out', 'Coffee grinder', 'Sweep'];

// Cambios para sacar variantes de un footwork. {otra} = otra base tuya, {freeze} = uno de tus freezes
const IDEAS = [
  { cat: 'Contacto', items: ['Desliza con la rodilla en uno de los pasos', 'Apoya el codo en lugar de la mano', 'Hazlo con una sola mano', 'Pasa un tramo sin manos', 'Apoya el hombro o la cabeza un momento', 'Arrastra el pie en vez de pisar', 'Sustituye un paso por un toque de rodilla'] },
  { cat: 'Altura', items: ['Hazlo lo más pegado al suelo que puedas', 'Súbelo, casi de pie', 'Cambia de altura a mitad', 'Empieza arriba y termina abajo', 'Levanta la cadera en un paso'] },
  { cat: 'Ritmo', items: ['Doble tiempo', 'Medio tiempo', 'Para en seco cada dos pasos', 'Acelera y frena', 'Marca los golpes fuertes de la música', 'Un paso lento y el resto rápidos', 'Haz una pausa y sigue como si nada'] },
  { cat: 'Dirección', items: ['Gira entero mientras lo haces', 'Hazlo al revés', 'Cambia de sentido a mitad', 'Hazlo hacia tu lado malo', 'Desplázate mientras giras', 'Cambia el frente: mira hacia otro lado'] },
  { cat: 'Piernas', items: ['Una pierna estirada todo el rato', 'Cruza las piernas más de lo normal', 'Mete una patada (kick)', 'Mete un hook o un threading', 'Pasa una pierna por encima de la otra', 'Barre con la pierna (sweep)', 'Juega con los pies: punta y talón'] },
  { cat: 'Enlace', items: ['Entra desde {freeze}', 'Sal a {freeze}', 'Enlaza con {otra} sin parar', 'Termina con un giro o un power move', 'Sube a toprock al acabar', 'Mézclalo con {otra} a mitad'] },
];

// Niveles para casillas de la tabla y combos
const LEVELS = [
  { name: 'Sin probar', short: '' },
  { name: 'Aprendiendo', short: 'A' },
  { name: 'A veces', short: 'V' },
  { name: 'Limpio', short: 'L' },
];

const FOCUS = ['Toprock', 'Footwork', 'Power', 'Freezes', 'Transiciones', 'Combos', 'Flexibilidad', 'Fuerza', 'Musicalidad'];

const ALERTS = [
  { v: -1, l: 'Sin aviso' },
  { v: 0, l: 'A la hora' },
  { v: 10, l: '10 min antes' },
  { v: 30, l: '30 min antes' },
  { v: 60, l: '1 hora antes' },
  { v: 1440, l: '1 día antes' },
];
const DURATIONS = [15, 30, 45, 60, 90, 120, 150, 180];

const TITLES = { footwork: 'Footwork', freezes: 'Freezes', combos: 'Combos', entrenos: 'Entrenos', ajustes: 'Ajustes' };
const ADD_LABELS = { footwork: 'Nueva base', freezes: 'Editar freezes', combos: 'Nuevo combo', entrenos: 'Nuevo entreno' };

const ICON = {
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  cal: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/></svg>',
  video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="6.5" width="12.5" height="11" rx="2.5"/><path d="M15.5 10.5l5-3v9l-5-3z"/></svg>',
  shuffle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h3.5c4.5 0 6.5 10 11 10H21M3 17h3.5c1.6 0 2.8-1.3 3.9-3M14 9.5C15 8 16.2 7 17.5 7H21M18.5 4L21 7l-2.5 3M18.5 14l2.5 3-2.5 3"/></svg>',
};

/* ---------- utilidades ---------- */
const $ = (sel, el = document) => el.querySelector(sel);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const ymd = (dt) => `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
const todayStr = () => ymd(new Date());
function addDays(str, n) {
  const [y, m, d] = str.split('-').map(Number);
  return ymd(new Date(y, m - 1, d + n));
}
const DOW = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const MON = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
function fmtDate(str) {
  if (!str) return '';
  const t = todayStr();
  if (str === t) return 'Hoy';
  if (str === addDays(t, 1)) return 'Mañana';
  if (str === addDays(t, -1)) return 'Ayer';
  const [y, m, d] = str.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return `${DOW[dt.getDay()]} ${d} ${MON[m - 1]}` + (y !== new Date().getFullYear() ? ` ${y}` : '');
}
function durLabel(m) {
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
}
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const isIOS = /iP(hone|od|ad)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;

/* ---------- estado y guardado ---------- */
function defaultState() {
  return {
    version: 1,
    freezes: DEFAULT_FREEZES.map((name) => ({ id: uid(), name })),
    footworks: DEFAULT_FOOTWORKS.map((name) => ({ id: uid(), name, level: 0, variants: [] })),
    matrix: {}, // lado bueno: "desdeId>haciaId" -> 0..3 ; "id>id" = nivel del propio freeze
    matrixBad: {}, // lo mismo para el lado malo
    combos: [],
    sessions: [],
    ui: { tab: 'freezes', genLen: 3, hideInstall: false },
  };
}
function load() {
  const base = defaultState();
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      const ui = { ...base.ui, ...(s.ui || {}) };
      // Antes había pestañas Tareas y Breaking: se abre en la sección de breaking que tenías
      if (!TITLES[ui.tab]) ui.tab = TITLES[ui.bTab] ? ui.bTab : 'freezes';
      return { ...base, ...s, ui };
    }
  } catch (e) { /* datos corruptos: empezamos de cero */ }
  return base;
}
let S = load();
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }
  catch (e) { toast('No se pudo guardar en el dispositivo'); }
}

/* ---------- vídeos de las variantes (IndexedDB: no caben en localStorage) ---------- */
const MAX_VIDEO_MB = 300;
let mediaDB = null;
function openMedia() {
  if (mediaDB) return mediaDB;
  mediaDB = new Promise((resolve, reject) => {
    const req = indexedDB.open('organizador-media', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('videos');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => { mediaDB = null; reject(req.error); };
  });
  return mediaDB;
}
async function media(mode, fn) {
  const db = await openMedia();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('videos', mode);
    const req = fn(tx.objectStore('videos'));
    tx.oncomplete = () => resolve(req && req.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}
const videoPut = (id, blob) => media('readwrite', (st) => st.put(blob, id));
const videoGet = (id) => media('readonly', (st) => st.get(id));
const videoDel = (id) => media('readwrite', (st) => st.delete(id)).catch(() => {});
const videoClear = () => media('readwrite', (st) => st.clear()).catch(() => {});
let videoUrls = [];
function releaseVideos() { videoUrls.forEach((u) => URL.revokeObjectURL(u)); videoUrls = []; }

/* ---------- toast ---------- */
let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2400);
}

/* ---------- hoja inferior ---------- */
const sheet = $('#sheet');
const panel = $('.sheet-panel', sheet);
let sheetTimer;
function openSheet(html, handlers = {}) {
  clearTimeout(sheetTimer);
  panel.innerHTML = html;
  panel.onclick = handlers.click || null;
  panel.onsubmit = handlers.submit || null;
  panel.onkeydown = handlers.keydown || null;
  panel.onchange = handlers.change || null;
  releaseVideos();
  panel.oninput = (e) => { const err = $('.error', panel); if (err) err.hidden = true; handlers.input && handlers.input(e); };
  panel.scrollTop = 0;
  sheet.hidden = false;
  void panel.offsetHeight; // fuerza el layout para que la animación de entrada arranque
  sheet.classList.add('open');
}
function closeSheet() {
  sheet.classList.remove('open');
  sheetTimer = setTimeout(() => { sheet.hidden = true; panel.innerHTML = ''; releaseVideos(); }, 250);
}
sheet.addEventListener('click', (e) => {
  if (e.target.classList.contains('sheet-backdrop') || e.target.closest('[data-close]')) closeSheet();
});
function formError(msg) {
  const err = $('.error', panel);
  if (err) { err.textContent = msg; err.hidden = false; err.scrollIntoView({ block: 'nearest' }); }
}
const sheetHead = (title, saveLabel = 'Guardar', formId = '') =>
  `<div class="sheet-head"><button type="button" class="link" data-close>Cancelar</button><h2>${title}</h2>` +
  `<button class="link strong" ${formId ? `type="submit" form="${formId}"` : 'type="button" data-act="save"'}>${saveLabel}</button></div>`;
const levelSeg = (name, value) =>
  `<div class="seg small">${LEVELS.map((l, i) => `<label><input type="radio" name="${name}" value="${i}" ${+value === i ? 'checked' : ''}><span>${l.name}</span></label>`).join('')}</div>`;
const durOptions = (v) => DURATIONS.map((m) => `<option value="${m}" ${+v === m ? 'selected' : ''}>${durLabel(m)}</option>`).join('');
const alertOptions = (v) => ALERTS.map((a) => `<option value="${a.v}" ${+v === a.v ? 'selected' : ''}>${a.l}</option>`).join('');
const calToggle = (checked, already) =>
  `<label class="toggle"><span>Añadir al Calendario de Apple<small>${already ? 'Ya lo añadiste antes. Actívalo solo si cambiaste algo.' : 'Solo si tiene fecha. Se abre la ventana del Calendario.'}</small></span>` +
  `<input type="checkbox" class="switch" name="addcal" ${checked ? 'checked' : ''}></label>`;

/* ============================================================
   CALENDARIO (.ics)
   ============================================================ */
function icsEscape(s) {
  return String(s || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}
function fold(line) {
  const cps = Array.from(line);
  if (cps.length <= 70) return line;
  const parts = [];
  for (let i = 0; i < cps.length; i += 70) parts.push((i ? ' ' : '') + cps.slice(i, i + 70).join(''));
  return parts.join('\r\n');
}
const icsDate = (d) => d.replace(/-/g, '');
const icsDateTime = (d, t) => `${icsDate(d)}T${t.replace(':', '')}00`;
function addMinutes(date, time, mins) {
  const [y, m, d] = date.split('-').map(Number);
  const [h, mi] = time.split(':').map(Number);
  const dt = new Date(y, m - 1, d, h, mi + mins);
  return { date: ymd(dt), time: `${pad(dt.getHours())}:${pad(dt.getMinutes())}` };
}
function utcStamp() {
  const d = new Date();
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}
function trigger(mins) { // minutos respecto al inicio (negativo = antes)
  return mins <= 0 ? `-PT${-mins}M` : `PT${mins}M`;
}
function vevent(ev) {
  const L = ['BEGIN:VEVENT', `UID:${ev.uid}@organizador.app`, `DTSTAMP:${utcStamp()}`];
  if (ev.time) {
    const end = addMinutes(ev.date, ev.time, ev.dur || 60);
    L.push(`DTSTART:${icsDateTime(ev.date, ev.time)}`, `DTEND:${icsDateTime(end.date, end.time)}`);
  } else {
    L.push(`DTSTART;VALUE=DATE:${icsDate(ev.date)}`, `DTEND;VALUE=DATE:${icsDate(addDays(ev.date, 1))}`);
  }
  L.push(`SUMMARY:${icsEscape(ev.title)}`);
  if (ev.notes) L.push(`DESCRIPTION:${icsEscape(ev.notes)}`);
  if (ev.alert >= 0) {
    // En eventos de todo el día el aviso se calcula desde las 9:00 de ese día
    const mins = ev.time ? -ev.alert : 9 * 60 - ev.alert;
    L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEscape(ev.title)}`, `TRIGGER:${trigger(mins)}`, 'END:VALARM');
  }
  L.push('END:VEVENT');
  return L.map(fold).join('\r\n');
}
function buildICS(events) {
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Breaking//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    ...events.map(vevent), 'END:VCALENDAR'].join('\r\n') + '\r\n';
}
const sessionTitle = (s) => 'Entreno de breaking' + (s.focus && s.focus.length ? ' · ' + s.focus.join(', ') : '');
const sessionEvent = (s) => ({ uid: 's-' + s.id, title: sessionTitle(s), notes: s.plan, date: s.date, time: s.time, dur: s.dur, alert: s.alert });

function addToCalendar(events, name) {
  events = events.filter((e) => e.date);
  if (!events.length) { toast('Ponle una fecha para poder añadirlo'); return false; }
  const ics = buildICS(events);
  if (isIOS) {
    // En iPhone, Safari abre la ventana «Añadir al Calendario» con un .ics
    window.location.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
  } else {
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = (name || 'evento').replace(/[^\wáéíóúñü -]/gi, '').trim().slice(0, 40) + '.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast('Archivo .ics descargado');
  }
  return true;
}

/* ============================================================
   NAVEGACIÓN
   ============================================================ */
const view = $('#view');
function render() {
  const tab = S.ui.tab;
  document.querySelectorAll('.tabbar button').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  $('#title').textContent = TITLES[tab];
  $('#addBtn').hidden = tab === 'ajustes';
  $('#addBtn').setAttribute('aria-label', ADD_LABELS[tab] || 'Añadir');
  let html = '';
  if (tab !== 'ajustes' && isIOS && !isStandalone && !S.ui.hideInstall) {
    html += `<div class="banner"><div><b>Instálala en tu iPhone:</b> toca Compartir y luego «Añadir a pantalla de inicio».</div><button data-act="hide-install">Vale</button></div>`;
  }
  if (tab === 'footwork') html += footworkHTML();
  else if (tab === 'combos') html += combosHTML();
  else if (tab === 'entrenos') html += sessionsHTML();
  else if (tab === 'freezes') html += freezesHTML();
  else html += settingsHTML();
  view.innerHTML = html;
}
document.querySelector('.tabbar').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tab]');
  if (!b) return;
  S.ui.tab = b.dataset.tab;
  save();
  render();
  window.scrollTo(0, 0);
});
$('#addBtn').addEventListener('click', () => {
  if (S.ui.tab === 'footwork') openNewFootwork();
  else if (S.ui.tab === 'combos') openComboForm();
  else if (S.ui.tab === 'entrenos') openSessionForm();
  else openFreezeEditor();
});

/* ============================================================
   BREAKING
   ============================================================ */
let lastCombo = null; // último combo generado (lista de ids de freeze)

const SIDES = { good: { name: 'Lado bueno', key: 'matrix' }, bad: { name: 'Lado malo', key: 'matrixBad' } };
const curSide = () => (S.ui.side === 'bad' ? 'bad' : 'good');
const sideMatrix = (side = curSide()) => S[SIDES[side].key] || (S[SIDES[side].key] = {});
const lvl = (a, b, side) => sideMatrix(side)[`${a}>${b}`] || 0;
const fzName = (id) => (S.freezes.find((f) => f.id === id) || {}).name || '?';

/* ---------- tabla de freezes ---------- */
function freezesHTML() {
  const F = S.freezes;
  if (!F.length) {
    return `<div class="empty"><b>Sin freezes</b>Añade los freezes que entrenas para montar la tabla.<br><button class="btn" data-act="edit-freezes">Añadir freezes</button></div>`;
  }
  const side = curSide();
  let html = `<div class="seg">${Object.entries(SIDES).map(([k, v]) => `<button data-act="side" data-v="${k}" class="${side === k ? 'on' : ''}">${v.name}</button>`).join('')}</div>`;
  html += `<p class="hint">Fila = desde qué freeze sales · columna = a cuál llegas. Toca una casilla para cambiar el nivel. La diagonal (círculos) es el freeze solo.</p>`;
  html += `<div class="matrix-wrap"><table class="matrix"><thead><tr><th></th>${F.map((f) => `<th scope="col"><span>${esc(f.name)}</span></th>`).join('')}</tr></thead><tbody>`;
  for (const a of F) {
    html += `<tr><th scope="row">${esc(a.name)}</th>`;
    for (const b of F) {
      const s = lvl(a.id, b.id);
      const label = a.id === b.id ? `${a.name} solo` : `${a.name} a ${b.name}`;
      html += `<td><button class="cell s${s} ${a.id === b.id ? 'self' : ''}" data-act="cell" data-a="${a.id}" data-b="${b.id}" aria-label="${esc(label)}: ${LEVELS[s].name}">${LEVELS[s].short}</button></td>`;
    }
    html += '</tr>';
  }
  html += '</tbody></table></div>';
  html += `<div class="legend">${LEVELS.map((l, i) => `<span><i class="s${i}"></i>${l.name}</span>`).join('')}</div>`;

  let clean = 0, prog = 0, total = 0;
  for (const a of F) for (const b of F) {
    if (a.id === b.id) continue;
    total++;
    const s = lvl(a.id, b.id);
    if (s === 3) clean++;
    else if (s > 0) prog++;
  }
  html += `<div class="stats">
    <div class="stat"><small>Limpias</small><b>${clean}</b></div>
    <div class="stat"><small>En progreso</small><b>${prog}</b></div>
    <div class="stat"><small>Dominio</small><b>${total ? Math.round((clean / total) * 100) : 0}%</b></div>
  </div>`;

  html += `<div class="card"><h3>Combo para entrenar${side === 'bad' ? ' · lado malo' : ''}</h3>
    <p class="muted">Encadena transiciones que ya tienes marcadas y da prioridad a las que estás aprendiendo.</p>
    <div class="gen-row">
      <select id="genLen" aria-label="Número de freezes">${[2, 3, 4, 5].map((n) => `<option value="${n}" ${S.ui.genLen === n ? 'selected' : ''}>${n} freezes</option>`).join('')}</select>
      <button class="btn primary" data-act="gen">${ICON.shuffle} Generar</button>
    </div>
    ${lastCombo ? `<div class="combo-line">${lastCombo.map((id) => `<span class="step">${esc(fzName(id))}</span>`).join('<span class="arrow">→</span>')}</div>
      ${lastCombo.length < S.ui.genLen ? '<p class="hint">No hay más transiciones marcadas para alargarlo.</p>' : ''}
      <button class="btn block" data-act="save-gen">Guardar en mis combos</button>` : ''}
  </div>
  <button class="btn block" data-act="edit-freezes">Editar lista de freezes</button>`;
  return html;
}
function cycleCell(a, b) {
  const k = `${a}>${b}`;
  const m = sideMatrix();
  m[k] = ((m[k] || 0) + 1) % LEVELS.length;
  if (!m[k]) delete m[k];
  save();
  render();
}
function generateCombo(len) {
  const ok = [];
  for (const a of S.freezes) for (const b of S.freezes) {
    if (a.id === b.id) continue;
    const s = lvl(a.id, b.id);
    if (s > 0) ok.push({ a: a.id, b: b.id, s });
  }
  if (!ok.length) return null;
  const w = (s) => (s === 1 ? 3 : s === 2 ? 2 : 1); // más peso a lo que estás aprendiendo
  const pick = (arr) => {
    let r = Math.random() * arr.reduce((t, x) => t + w(x.s), 0);
    for (const x of arr) { r -= w(x.s); if (r <= 0) return x; }
    return arr[arr.length - 1];
  };
  let best = null;
  for (let i = 0; i < 40 && (!best || best.length < len); i++) {
    const first = pick(ok);
    const chain = [first.a, first.b];
    while (chain.length < len) {
      const last = chain[chain.length - 1];
      const next = ok.filter((x) => x.a === last && !chain.includes(x.b));
      if (!next.length) break;
      chain.push(pick(next).b);
    }
    if (!best || chain.length > best.length) best = chain;
  }
  return best;
}
function openFreezeEditor() {
  let draft = S.freezes.map((f) => ({ ...f }));
  const rows = () => draft.map((f, i) => `<div class="fz-row" data-i="${i}">
      <input value="${esc(f.name)}" data-i="${i}" aria-label="Nombre del freeze">
      <button type="button" data-act="up" aria-label="Subir" ${i === 0 ? 'style="visibility:hidden"' : ''}>${ICON.up}</button>
      <button type="button" class="del" data-act="rm" aria-label="Borrar">${ICON.trash}</button>
    </div>`).join('');
  const sync = () => panel.querySelectorAll('.fz-row input').forEach((inp) => { draft[+inp.dataset.i].name = inp.value; });
  const redraw = () => { $('#fzList', panel).innerHTML = rows() || '<p class="hint" style="padding:10px 14px;margin:0">No hay freezes.</p>'; };
  const addNew = () => {
    const inp = $('#fzNew', panel);
    const name = inp.value.trim();
    if (!name) { formError('Escribe el nombre del freeze.'); inp.focus(); return; }
    sync();
    draft.push({ id: uid(), name });
    inp.value = '';
    redraw();
    inp.focus();
  };
  openSheet(`${sheetHead('Tus freezes')}
    <div class="list" id="fzList">${rows()}</div>
    <div class="quick" style="margin-top:12px"><input id="fzNew" placeholder="Nuevo freeze (p. ej. Airchair)" enterkeyhint="done" aria-label="Nuevo freeze"><button type="button" data-act="add" aria-label="Añadir freeze">${ICON.plus}</button></div>
    <p class="error" hidden></p>
    <p class="hint">Si borras un freeze también se borran sus casillas de la tabla.</p>`, {
    click(e) {
      const a = e.target.closest('[data-act]');
      if (!a) return;
      const act = a.dataset.act;
      if (act === 'add') return addNew();
      if (act === 'up' || act === 'rm') {
        sync();
        const i = +a.closest('.fz-row').dataset.i;
        if (act === 'up' && i > 0) [draft[i - 1], draft[i]] = [draft[i], draft[i - 1]];
        if (act === 'rm') draft.splice(i, 1);
        redraw();
      }
      if (act === 'save') {
        sync();
        const pending = $('#fzNew', panel).value.trim();
        if (pending) draft.push({ id: uid(), name: pending });
        draft = draft.map((f) => ({ ...f, name: f.name.trim() })).filter((f) => f.name);
        const ids = new Set(draft.map((f) => f.id));
        for (const side of Object.keys(SIDES)) {
          const m = sideMatrix(side);
          for (const k of Object.keys(m)) {
            const [x, y] = k.split('>');
            if (!ids.has(x) || !ids.has(y)) delete m[k];
          }
        }
        S.freezes = draft;
        if (lastCombo && lastCombo.some((id) => !ids.has(id))) lastCombo = null;
        save(); closeSheet(); render(); toast('Freezes guardados');
      }
    },
    keydown(e) {
      if (e.key === 'Enter' && e.target.id === 'fzNew') { e.preventDefault(); addNew(); }
    },
  });
}

/* ---------- footwork ---------- */
let lastIdea = null; // { baseId, parts: [{ cat, text }] }
const fwById = (id) => S.footworks.find((f) => f.id === id);
function generateIdea(baseId, n) {
  const F = S.footworks;
  if (!F.length) return null;
  const base = fwById(baseId) || F[Math.floor(Math.random() * F.length)];
  const others = F.filter((f) => f.id !== base.id).map((f) => f.name);
  const freezes = S.freezes.map((f) => f.name);
  const pool = IDEAS.filter((g) => g.cat !== 'Enlace' || freezes.length || others.length);
  const parts = shuffle(pool).slice(0, n).map((g) => {
    const ok = g.items.filter((t) => (!t.includes('{otra}') || others.length) && (!t.includes('{freeze}') || freezes.length));
    const text = ok[Math.floor(Math.random() * ok.length)]
      .replace('{otra}', () => shuffle(others)[0])
      .replace('{freeze}', () => shuffle(freezes)[0]);
    return { cat: g.cat, text };
  });
  return { baseId: base.id, parts };
}
const ideaText = (idea) => idea.parts.map((p) => p.text).join(' · ');
function ideaHTML(idea) {
  const base = fwById(idea.baseId);
  if (!base) return '';
  return `<div class="idea"><span class="step">${esc(base.name)}</span>
    <ul class="idea-list">${idea.parts.map((p) => `<li><small>${p.cat}</small>${esc(p.text)}</li>`).join('')}</ul></div>`;
}
function footworkHTML() {
  const F = S.footworks;
  const n = S.ui.ideaN || 2;
  let html = `<div class="card"><h3>Idea para variar</h3>
    <p class="muted">Coge una base y le mete cambios de contacto, altura, ritmo, dirección, piernas o enlaces.</p>
    <div class="gen-row">
      <select id="ideaBase" aria-label="Base">${[`<option value="">Cualquier base</option>`, ...F.map((f) => `<option value="${f.id}" ${S.ui.ideaBase === f.id ? 'selected' : ''}>${esc(f.name)}</option>`)].join('')}</select>
      <select id="ideaN" aria-label="Número de cambios">${[1, 2, 3].map((k) => `<option value="${k}" ${n === k ? 'selected' : ''}>${k} ${k === 1 ? 'cambio' : 'cambios'}</option>`).join('')}</select>
    </div>
    <button class="btn primary block" data-act="idea" style="margin-top:10px">${ICON.shuffle} ${lastIdea ? 'Otra idea' : 'Darme una idea'}</button>
    ${lastIdea ? `${ideaHTML(lastIdea)}<button class="btn block" data-act="save-idea">Guardar como variante</button>` : ''}
  </div>`;
  if (!F.length) {
    return html + `<div class="empty"><b>Sin bases</b>Añade los footworks básicos que entrenas.<br><button class="btn" data-act="new-fw">Nueva base</button></div>`;
  }
  html += `<section class="group"><h3>Tus bases</h3><div class="list">${F.map((f) => {
    const clean = f.variants.filter((v) => v.level === 3).length;
    const meta = [`<span>${f.variants.length} ${f.variants.length === 1 ? 'variante' : 'variantes'}</span>`];
    if (f.variants.length) meta.push(`<span>${clean} limpias</span>`);
    const vids = f.variants.filter((v) => v.video).length;
    if (vids) meta.push(`<span>${ICON.video.replace('<svg', '<svg class="ico"')} ${vids}</span>`);
    return `<div class="row" data-id="${f.id}">
      <div class="row-main" data-act="open-fw"><div class="row-title">${esc(f.name)}</div><div class="row-meta">${meta.join('')}</div></div>
      <button class="badge s${f.level || 0}" data-act="fw-level" aria-label="Nivel de ${esc(f.name)}">${LEVELS[f.level || 0].name}</button>
    </div>`;
  }).join('')}</div></section>
  <p class="hint">Toca una base para ver y apuntar sus variantes. Toca el nivel para cambiarlo.</p>`;
  return html;
}
function openNewFootwork() {
  openSheet(`${sheetHead('Nueva base', 'Añadir', 'fwForm')}
    <form id="fwForm" class="form" novalidate>
      <label class="field"><span>Nombre</span><input name="name" placeholder="Pretzel, Swipe step…" autofocus></label>
      <p class="error" hidden></p>
    </form>`, {
    submit(e) {
      e.preventDefault();
      const name = String(new FormData(e.target).get('name') || '').trim();
      if (!name) return formError('Escribe el nombre del footwork.');
      const f = { id: uid(), name, level: 0, variants: [] };
      S.footworks.push(f);
      S.ui.tab = 'footwork';
      save(); render();
      openFootwork(f.id);
    },
  });
}
function openFootwork(id) {
  const f = fwById(id);
  if (!f) return;
  let openVid = null; // variante desplegada
  let pickFor = null; // variante a la que se le está poniendo vídeo
  const rows = () => (f.variants.length ? f.variants.map((v) => {
    const open = openVid === v.id;
    return `<div class="variant ${open ? 'open' : ''}" data-vid="${v.id}">
      <div class="row">
        <div class="row-main" data-act="v-open"><div class="row-title">${esc(v.name)}</div>
          <div class="row-meta">${v.video ? `<span class="has-video">${ICON.video.replace('<svg', '<svg class="ico"')} Vídeo</span>` : '<span>Sin vídeo</span>'}</div></div>
        <button type="button" class="badge s${v.level || 0}" data-act="v-level">${LEVELS[v.level || 0].name}</button>
        <button type="button" class="icon-del" data-act="v-del" aria-label="Borrar variante">${ICON.trash}</button>
      </div>
      ${open ? `<div class="variant-body">
        ${v.video ? `<video class="vid" controls playsinline preload="metadata" data-src="${v.id}"></video>` : ''}
        <div class="grid2">
          <button type="button" class="btn" data-act="v-video">${ICON.video} ${v.video ? 'Cambiar vídeo' : 'Añadir vídeo'}</button>
          ${v.video ? '<button type="button" class="btn danger" data-act="v-video-del">Quitar vídeo</button>' : ''}
        </div>
      </div>` : ''}
    </div>`;
  }).join('') : '<p class="hint" style="padding:12px 14px;margin:0">Todavía no hay variantes. Escribe una o pide una idea.</p>');
  const loadVideos = () => {
    releaseVideos();
    panel.querySelectorAll('video[data-src]').forEach(async (el) => {
      try {
        const blob = await videoGet(el.dataset.src);
        if (!blob) { el.replaceWith(Object.assign(document.createElement('p'), { className: 'hint', textContent: 'No se encuentra el vídeo en este dispositivo.' })); return; }
        const url = URL.createObjectURL(blob);
        videoUrls.push(url);
        el.src = url;
      } catch (err) { toast('No se pudo cargar el vídeo'); }
    });
  };
  const redraw = () => { $('#varList', panel).innerHTML = rows(); loadVideos(); save(); render(); };
  const addVariant = () => {
    const inp = $('#varNew', panel);
    const name = inp.value.trim();
    if (!name) { formError('Escribe la variante o pide una idea.'); inp.focus(); return; }
    const v = { id: uid(), name, level: 1, createdAt: Date.now() };
    f.variants.push(v);
    openVid = v.id;
    inp.value = '';
    redraw();
    toast('Variante guardada');
  };
  const removeVideo = async (v) => { await videoDel(v.id); delete v.video; };
  openSheet(`<div class="sheet-head"><span></span><h2>${esc(f.name)}</h2><button type="button" class="link strong" data-close>Listo</button></div>
    <label class="field"><span>Nombre de la base</span><input id="fwName" value="${esc(f.name)}"></label>
    <div class="field"><span>Variantes</span><div class="list" id="varList">${rows()}</div></div>
    <div class="quick"><input id="varNew" placeholder="Nueva variante" enterkeyhint="done" aria-label="Nueva variante"><button type="button" data-act="v-add" aria-label="Añadir variante">${ICON.plus}</button></div>
    <button type="button" class="btn block" data-act="v-idea">${ICON.shuffle} Sugerir una idea para ${esc(f.name)}</button>
    <p class="hint">Toca una variante para ver o grabar su vídeo.</p>
    <input type="file" accept="video/*" id="vidFile" class="visually-hidden" tabindex="-1" aria-hidden="true">
    <p class="error" hidden></p>
    <div class="actions"><button type="button" class="btn danger" data-act="fw-del">${ICON.trash} Eliminar base</button></div>`, {
    async click(e) {
      const a = e.target.closest('[data-act]');
      if (!a) return;
      const act = a.dataset.act;
      const vid = a.closest('[data-vid]') ? a.closest('[data-vid]').dataset.vid : null;
      const v = vid ? f.variants.find((x) => x.id === vid) : null;
      if (act === 'v-add') addVariant();
      if (act === 'v-idea') {
        const idea = generateIdea(f.id, S.ui.ideaN || 2);
        if (idea) { const inp = $('#varNew', panel); inp.value = ideaText(idea); inp.focus(); }
      }
      if (act === 'v-open') { openVid = openVid === vid ? null : vid; redraw(); }
      if (act === 'v-level' && v) { v.level = ((v.level || 0) + 1) % LEVELS.length; redraw(); }
      if (act === 'v-video' && v) { pickFor = v.id; $('#vidFile', panel).click(); }
      if (act === 'v-video-del' && v && confirm('¿Quitar el vídeo de esta variante?')) { await removeVideo(v); redraw(); toast('Vídeo quitado'); }
      if (act === 'v-del' && v && (!v.video || confirm('Esta variante tiene vídeo. ¿Borrarla con su vídeo?'))) {
        if (v.video) await removeVideo(v);
        f.variants = f.variants.filter((x) => x.id !== vid);
        if (openVid === vid) openVid = null;
        redraw();
      }
      if (act === 'fw-del' && confirm(`¿Eliminar ${f.name} y sus ${f.variants.length} variantes${f.variants.some((x) => x.video) ? ' con sus vídeos' : ''}?`)) {
        for (const x of f.variants) if (x.video) await videoDel(x.id);
        S.footworks = S.footworks.filter((x) => x.id !== f.id);
        if (lastIdea && lastIdea.baseId === f.id) lastIdea = null;
        if (S.ui.ideaBase === f.id) S.ui.ideaBase = '';
        save(); closeSheet(); render(); toast('Base eliminada');
      }
    },
    async change(e) {
      if (e.target.id !== 'vidFile') return;
      const file = e.target.files[0];
      e.target.value = '';
      const v = f.variants.find((x) => x.id === pickFor);
      if (!file || !v) return;
      if (file.type && !file.type.startsWith('video/')) { toast('Ese archivo no es un vídeo'); return; }
      if (file.size > MAX_VIDEO_MB * 1024 * 1024) { toast(`El vídeo pasa de ${MAX_VIDEO_MB} MB. Recórtalo un poco.`); return; }
      toast('Guardando vídeo…');
      try {
        await videoPut(v.id, file);
        v.video = { type: file.type || 'video/mp4', size: file.size, at: Date.now() };
        openVid = v.id;
        redraw();
        toast('Vídeo guardado');
      } catch (err) {
        toast('No hay espacio para guardar el vídeo');
      }
    },
    keydown(e) {
      if (e.key === 'Enter' && e.target.id === 'varNew') { e.preventDefault(); addVariant(); }
    },
    input(e) {
      if (e.target.id === 'fwName') {
        const name = e.target.value.trim();
        if (name) { f.name = name; $('.sheet-head h2', panel).textContent = name; save(); render(); }
      }
    },
  });
}

/* ---------- combos ---------- */
function combosHTML() {
  if (!S.combos.length) {
    return `<div class="empty"><b>Monta tus combos</b>Guarda las cadenas que entrenas para tus rondas: footwork, power y freezes.<br><button class="btn" data-act="new-combo">Nuevo combo</button></div>`;
  }
  const sorted = [...S.combos].sort((a, b) => (a.level || 0) - (b.level || 0) || b.createdAt - a.createdAt);
  return `<p class="hint">Toca el nivel para cambiarlo rápido.</p><div class="list">${sorted.map((c) => `
    <div class="row" data-id="${c.id}">
      <div class="row-main" data-act="edit-combo">
        <div class="row-title">${esc(c.name || 'Combo')}</div>
        <div class="combo-line small">${c.steps.map((s) => `<span class="step">${esc(s)}</span>`).join('<span class="arrow">→</span>')}</div>
      </div>
      <button class="badge s${c.level || 0}" data-act="combo-level">${LEVELS[c.level || 0].name}</button>
    </div>`).join('')}</div>`;
}
function openComboForm(combo, presetSteps, presetName = '') {
  const isNew = !combo;
  const steps = combo ? [...combo.steps] : [...(presetSteps || [])];
  const drawSteps = () => {
    $('#stepsBox', panel).innerHTML = steps.length
      ? steps.map((s, i) => `<span class="step">${esc(s)}<button type="button" data-act="rm-step" data-i="${i}" aria-label="Quitar ${esc(s)}">×</button></span>`).join('<span class="arrow">→</span>')
      : '<span class="muted">Toca los freezes o footworks de abajo, o escribe otro paso.</span>';
  };
  const addCustom = () => {
    const inp = $('#customStep', panel);
    const v = inp.value.trim();
    if (!v) { formError('Escribe el paso que quieres añadir.'); inp.focus(); return; }
    steps.push(v); inp.value = ''; drawSteps(); inp.focus();
  };
  openSheet(`${sheetHead(isNew ? 'Nuevo combo' : 'Editar combo', 'Guardar', 'comboForm')}
    <form id="comboForm" class="form" novalidate>
      <label class="field"><span>Nombre (opcional)</span><input name="name" value="${esc(combo ? combo.name : presetName)}" placeholder="Salida de ronda"></label>
      <div class="field"><span>Pasos</span><div id="stepsBox" class="steps-box"></div></div>
      <div class="field"><span>Añadir freeze</span><div class="chips wrap">${S.freezes.map((f) => `<button type="button" class="chip" data-act="add-step" data-v="${esc(f.name)}">${esc(f.name)}</button>`).join('')}</div></div>
      ${S.footworks.length ? `<div class="field"><span>Añadir footwork</span><div class="chips wrap">${S.footworks.map((f) => `<button type="button" class="chip" data-act="add-step" data-v="${esc(f.name)}">${esc(f.name)}</button>`).join('')}</div></div>` : ''}
      <div class="field"><span>Otro paso</span><div class="quick" style="margin:0"><input id="customStep" placeholder="6 step, CC, windmill…" enterkeyhint="done"><button type="button" data-act="add-custom" aria-label="Añadir paso">${ICON.plus}</button></div></div>
      <div class="field"><span>Nivel</span>${levelSeg('level', combo ? combo.level || 0 : 1)}</div>
      <label class="field"><span>Notas</span><textarea name="notes" rows="2" placeholder="Música, en qué parte de la ronda…">${esc(combo ? combo.notes : '')}</textarea></label>
      <p class="error" hidden></p>
      ${isNew ? '' : `<div class="actions"><button type="button" class="btn danger" data-act="del">${ICON.trash} Eliminar combo</button></div>`}
    </form>`, {
    submit(e) {
      e.preventDefault();
      const pendingStep = $('#customStep', panel).value.trim();
      if (pendingStep) steps.push(pendingStep);
      if (!steps.length) return formError('Añade al menos un paso al combo.');
      const fd = new FormData(e.target);
      const data = { name: String(fd.get('name') || '').trim(), steps: [...steps], level: +fd.get('level') || 0, notes: String(fd.get('notes') || '').trim() };
      if (isNew) S.combos.push({ id: uid(), createdAt: Date.now(), ...data });
      else Object.assign(S.combos.find((c) => c.id === combo.id), data);
      S.ui.tab = 'combos';
      save(); closeSheet(); render(); toast(isNew ? 'Combo guardado' : 'Cambios guardados');
    },
    click(e) {
      const a = e.target.closest('[data-act]');
      if (!a) return;
      if (a.dataset.act === 'add-step') { steps.push(a.dataset.v); drawSteps(); }
      if (a.dataset.act === 'rm-step') { steps.splice(+a.dataset.i, 1); drawSteps(); }
      if (a.dataset.act === 'add-custom') addCustom();
      if (a.dataset.act === 'del' && confirm('¿Eliminar este combo?')) {
        S.combos = S.combos.filter((c) => c.id !== combo.id);
        save(); closeSheet(); render(); toast('Combo eliminado');
      }
    },
    keydown(e) {
      if (e.key === 'Enter' && e.target.id === 'customStep') { e.preventDefault(); addCustom(); }
    },
  });
  drawSteps();
}

/* ---------- entrenos ---------- */
function sessionRow(s) {
  const meta = [`<span class="${!s.done && s.date < todayStr() ? 'late' : ''}">${fmtDate(s.date)}${s.time ? ' · ' + s.time : ''}</span>`, `<span>${durLabel(s.dur || 60)}</span>`];
  if (s.calAt) meta.push(`<span title="En el Calendario">${ICON.cal}</span>`);
  return `<div class="row task ${s.done ? 'done' : ''}" data-id="${s.id}">
    <button class="check" data-act="toggle-session" aria-label="${s.done ? 'Marcar como pendiente' : 'Marcar como hecho'}">${s.done ? ICON.check : ''}</button>
    <div class="row-main" data-act="edit-session"><div class="row-title">${esc(s.focus && s.focus.length ? s.focus.join(' · ') : 'Entreno')}</div><div class="row-meta">${meta.join('')}</div></div>
  </div>`;
}
function sessionsHTML() {
  const t = todayStr();
  const month = t.slice(0, 7);
  const doneMonth = S.sessions.filter((s) => s.done && s.date.startsWith(month));
  const mins = doneMonth.reduce((m, s) => m + (+s.dur || 0), 0);
  const upcoming = S.sessions.filter((s) => !s.done && s.date >= t).sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1));
  const missed = S.sessions.filter((s) => !s.done && s.date < t).sort((a, b) => (a.date < b.date ? 1 : -1));
  const done = S.sessions.filter((s) => s.done).sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 20);

  let html = `<div class="stats">
    <div class="stat"><small>Este mes</small><b>${doneMonth.length}</b></div>
    <div class="stat"><small>Horas</small><b>${Math.round((mins / 60) * 10) / 10}</b></div>
    <div class="stat"><small>Próximos</small><b>${upcoming.length}</b></div>
  </div>`;
  if (!S.sessions.length) {
    return html + `<div class="empty"><b>Planifica tu próximo entreno</b>Elige en qué te vas a centrar y añádelo a tu Calendario.<br><button class="btn" data-act="new-session">Nuevo entreno</button></div>`;
  }
  const sec = (title, items, cls = '') => items.length ? `<section class="group"><h3 class="${cls}">${title}</h3><div class="list">${items.map(sessionRow).join('')}</div></section>` : '';
  return html + sec('Próximos', upcoming) + sec('¿Lo hiciste?', missed, 'late') + sec('Hechos', done);
}
function suggestPlan() {
  const tr = [], weak = [];
  for (const side of Object.keys(SIDES)) {
    const tag = side === 'bad' ? ' (lado malo)' : '';
    for (const a of S.freezes) for (const b of S.freezes) {
      const s = lvl(a.id, b.id, side);
      if (s !== 1 && s !== 2) continue;
      if (a.id === b.id) weak.push(a.name + tag);
      else tr.push(`${a.name} → ${b.name}${tag}`);
    }
  }
  const lines = ['Calentamiento: 10 min'];
  const vars = [];
  for (const f of S.footworks) for (const v of f.variants) if (v.level === 1 || v.level === 2) vars.push(`${f.name}: ${v.name}`);
  if (vars.length) lines.push('Footwork: ' + shuffle(vars).slice(0, 2).join(' | '));
  else { const idea = generateIdea('', 2); if (idea) lines.push(`Footwork: ${fwById(idea.baseId).name} · ${ideaText(idea)}`); }
  const pickTr = shuffle(tr).slice(0, 4);
  if (pickTr.length) lines.push('Transiciones: ' + pickTr.join(', '));
  if (weak.length) lines.push('Aguantar: ' + shuffle(weak).slice(0, 3).join(', '));
  const cs = S.combos.filter((c) => (c.level || 0) < 3).slice(0, 3).map((c) => c.name || c.steps.join(' → '));
  if (cs.length) lines.push('Combos: ' + cs.join(' | '));
  if (lines.length === 1) lines.push('Marca transiciones en la tabla de freezes para que te sugiera más.');
  return lines.join('\n');
}
function openSessionForm(sess) {
  const isNew = !sess;
  const x = sess ? { ...sess } : { date: todayStr(), time: '18:00', dur: 90, focus: [], plan: '', notes: '', alert: 30, done: false };
  openSheet(`${sheetHead(isNew ? 'Nuevo entreno' : 'Editar entreno', 'Guardar', 'sessForm')}
    <form id="sessForm" class="form" novalidate>
      <div class="grid2">
        <label class="field"><span>Fecha</span><input type="date" name="date" value="${x.date}"></label>
        <label class="field"><span>Hora</span><input type="time" name="time" value="${x.time || ''}"></label>
      </div>
      <div class="grid2">
        <label class="field"><span>Duración</span><select name="dur">${durOptions(x.dur)}</select></label>
        <label class="field"><span>Aviso</span><select name="alert">${alertOptions(x.alert)}</select></label>
      </div>
      <div class="field"><span>En qué te centras</span><div class="chips wrap">${FOCUS.map((f) => `<label class="chip"><input type="checkbox" name="focus" value="${f}" ${x.focus.includes(f) ? 'checked' : ''}>${f}</label>`).join('')}</div></div>
      <label class="field"><span>Plan</span><textarea name="plan" rows="4" placeholder="Qué vas a trabajar">${esc(x.plan)}</textarea></label>
      <button type="button" class="btn" data-act="suggest">${ICON.shuffle} Sugerir plan con tu tabla de freezes</button>
      ${isNew ? '' : `<label class="field"><span>Cómo fue</span><textarea name="notes" rows="3" placeholder="Qué salió, qué no, qué repetir">${esc(x.notes)}</textarea></label>
      <label class="toggle"><span>Entreno hecho</span><input type="checkbox" class="switch" name="done" ${x.done ? 'checked' : ''}></label>`}
      ${calToggle(isNew || !x.calAt, !!x.calAt)}
      <p class="error" hidden></p>
      ${isNew ? '' : `<div class="actions"><button type="button" class="btn danger" data-act="del">${ICON.trash} Eliminar entreno</button></div>`}
    </form>`, {
    submit(e) {
      e.preventDefault();
      const fd = new FormData(e.target);
      const date = String(fd.get('date') || '');
      if (!date) return formError('Elige la fecha del entreno.');
      const data = {
        date, time: String(fd.get('time') || ''), dur: +fd.get('dur') || 90, alert: +fd.get('alert'),
        focus: fd.getAll('focus'), plan: String(fd.get('plan') || '').trim(),
      };
      if (!isNew) { data.notes = String(fd.get('notes') || '').trim(); data.done = !!fd.get('done'); }
      let s;
      if (isNew) { s = { id: uid(), createdAt: Date.now(), notes: '', done: false, calAt: null, ...data }; S.sessions.push(s); }
      else { s = S.sessions.find((y) => y.id === sess.id); Object.assign(s, data); }
      if (fd.get('addcal')) s.calAt = Date.now();
      S.ui.tab = 'entrenos';
      save(); closeSheet(); render();
      if (fd.get('addcal')) addToCalendar([sessionEvent(s)], 'Entreno');
      else toast(isNew ? 'Entreno guardado' : 'Cambios guardados');
    },
    click(e) {
      const a = e.target.closest('[data-act]');
      if (!a) return;
      if (a.dataset.act === 'suggest') {
        const ta = panel.querySelector('textarea[name=plan]');
        ta.value = (ta.value.trim() ? ta.value.trim() + '\n' : '') + suggestPlan();
        const fz = panel.querySelector('input[name=focus][value=Freezes]');
        const tr = panel.querySelector('input[name=focus][value=Transiciones]');
        if (fz) fz.checked = true;
        if (tr) tr.checked = true;
      }
      if (a.dataset.act === 'del' && confirm('¿Eliminar este entreno?')) {
        S.sessions = S.sessions.filter((y) => y.id !== sess.id);
        save(); closeSheet(); render(); toast('Entreno eliminado');
      }
    },
  });
}

/* ============================================================
   AJUSTES
   ============================================================ */
function settingsHTML() {
  const t = todayStr();
  const nCal = S.sessions.filter((s) => !s.done && s.date >= t).length;
  return `
    <div class="card"><h3>Calendario de Apple</h3>
      <p class="muted">Cada entreno tiene la opción «Añadir al Calendario de Apple». En el iPhone se abre la ventana del Calendario para confirmarlo.</p>
      <button class="btn block" data-act="export-all-cal">${ICON.cal} Añadir los próximos entrenos (${nCal})</button>
      <p class="hint" style="margin-top:8px">Si algo ya estaba en el Calendario, puede salir repetido.</p>
    </div>
    <div class="card"><h3>Instalar en el iPhone</h3>
      <ol class="steps-list muted"><li>Abre esta página en Safari.</li><li>Toca el botón Compartir.</li><li>Elige «Añadir a pantalla de inicio».</li></ol>
      <p class="hint" style="margin:8px 0 0">${isStandalone ? 'Ya la estás usando instalada.' : 'Instalada funciona sin conexión y como una app normal.'}</p>
    </div>
    <div class="card"><h3>Copia de seguridad</h3>
      <p class="muted">Tus datos se guardan solo en este dispositivo. Haz una copia de vez en cuando. Los vídeos de las variantes no van en la copia.</p>
      <button class="btn block" data-act="backup">Exportar copia</button>
      <label class="btn block" style="margin-top:8px">Importar copia<input type="file" accept="application/json,.json" id="importFile" class="visually-hidden"></label>
    </div>
    <div class="card"><button class="btn danger block" data-act="reset">Borrar todos los datos</button></div>
    <p class="hint center">Breaking v2 · ${S.footworks.length} footworks · ${S.freezes.length} freezes · ${S.combos.length} combos · ${S.sessions.length} entrenos</p>`;
}
async function exportBackup() {
  const { ui, ...data } = S;
  const json = JSON.stringify({ ...data, exportedAt: new Date().toISOString() }, null, 2);
  const name = `organizador-${todayStr()}.json`;
  const file = new File([json], name, { type: 'application/json' });
  if (isIOS && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Copia de Breaking' }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  toast('Copia descargada');
}
function importBackup(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const d = JSON.parse(reader.result);
      if (!Array.isArray(d.freezes)) throw new Error('formato');
      if (!confirm('Esto sustituye todos tus datos actuales por los de la copia. ¿Continuar?')) return;
      const base = defaultState();
      S = { ...base, ...d, ui: { ...S.ui } };
      delete S.exportedAt;
      lastCombo = null; lastIdea = null;
      save(); render(); toast('Copia importada');
    } catch (e) {
      toast('Ese archivo no es una copia válida');
    }
  };
  reader.readAsText(file);
}

/* ============================================================
   EVENTOS DE LA VISTA PRINCIPAL
   ============================================================ */
view.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const id = el.closest('[data-id]') ? el.closest('[data-id]').dataset.id : null;
  switch (el.dataset.act) {
    case 'hide-install': S.ui.hideInstall = true; save(); render(); break;
    case 'cell': cycleCell(el.dataset.a, el.dataset.b); break;
    case 'gen': {
      lastCombo = generateCombo(S.ui.genLen);
      if (!lastCombo) toast('Marca alguna transición en la tabla primero');
      render();
      break;
    }
    case 'save-gen': if (lastCombo) openComboForm(null, lastCombo.map(fzName), curSide() === 'bad' ? 'Lado malo' : ''); break;
    case 'idea': {
      lastIdea = generateIdea(S.ui.ideaBase, S.ui.ideaN || 2);
      if (!lastIdea) toast('Añade alguna base primero');
      render();
      break;
    }
    case 'save-idea': {
      const f = lastIdea && fwById(lastIdea.baseId);
      if (f) { f.variants.push({ id: uid(), name: ideaText(lastIdea), level: 1, createdAt: Date.now() }); lastIdea = null; save(); render(); toast(`Guardada en ${f.name}`); }
      break;
    }
    case 'new-fw': openNewFootwork(); break;
    case 'open-fw': openFootwork(id); break;
    case 'fw-level': {
      const f = fwById(id);
      if (f) { f.level = ((f.level || 0) + 1) % LEVELS.length; save(); render(); }
      break;
    }
    case 'side': S.ui.side = el.dataset.v; lastCombo = null; save(); render(); break;
    case 'edit-freezes': openFreezeEditor(); break;
    case 'new-combo': openComboForm(); break;
    case 'edit-combo': openComboForm(S.combos.find((c) => c.id === id)); break;
    case 'combo-level': {
      const c = S.combos.find((y) => y.id === id);
      if (c) { c.level = ((c.level || 0) + 1) % LEVELS.length; save(); render(); }
      break;
    }
    case 'new-session': openSessionForm(); break;
    case 'edit-session': openSessionForm(S.sessions.find((s) => s.id === id)); break;
    case 'toggle-session': {
      const s = S.sessions.find((y) => y.id === id);
      if (s) { s.done = !s.done; save(); render(); if (s.done) toast('¡Entreno hecho!'); }
      break;
    }
    case 'export-all-cal': {
      const t = todayStr();
      const evs = S.sessions.filter((s) => !s.done && s.date >= t).map(sessionEvent);
      if (!evs.length) { toast('No tienes entrenos próximos'); break; }
      S.sessions.forEach((s) => { if (!s.done && s.date >= t) s.calAt = Date.now(); });
      save();
      addToCalendar(evs, 'entrenos');
      break;
    }
    case 'backup': exportBackup(); break;
    case 'reset':
      if (confirm('Se borrarán todos tus footworks (con sus vídeos), freezes, combos y entrenos de este dispositivo. No se puede deshacer. ¿Seguro?')) {
        localStorage.removeItem(STORE_KEY);
        videoClear();
        S = defaultState();
        lastCombo = null;
        save(); render(); toast('Datos borrados');
      }
      break;
  }
});
view.addEventListener('change', (e) => {
  if (e.target.id === 'importFile') { importBackup(e.target.files[0]); e.target.value = ''; }
  if (e.target.id === 'genLen') { S.ui.genLen = +e.target.value; save(); }
  if (e.target.id === 'ideaBase') { S.ui.ideaBase = e.target.value; save(); }
  if (e.target.id === 'ideaN') { S.ui.ideaN = +e.target.value; save(); }
});

/* ---------- arranque ---------- */
render();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
