/* Vyora: workouts (timers, gym log, programs, yoga, steps) and money tracking */
'use strict';
// 8.3: the same code builds two apps: Vyora (everything) and RepRise (APP_MODE 'gym': gym only, see gym.js).
const GYM = window.APP_MODE === 'gym';
// 9.0: Vyora is Money + Life only. Fitness now lives in RepRise; its data stays stored here (and in backups) but is not shown.
const VY = !GYM;

/* ---------- helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const clone = o => JSON.parse(JSON.stringify(o));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
const pad = n => String(n).padStart(2, '0');

function fmt(sec) { // 35:03 or 1:05:20
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}
function fmtShort(sec) { // :40, 2:00
  sec = Math.max(0, Math.round(sec));
  const m = Math.floor(sec / 60), s = sec % 60;
  return m ? `${m}:${pad(s)}` : `:${pad(s)}`;
}
function fmtMins(sec) {
  const m = Math.round(sec / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)}h${m % 60 ? ' ' + (m % 60) + 'm' : ''}`;
}
const dkey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WD = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const WDL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const shortDate = t => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

/* ---------- icons ---------- */
const I = {
  file: '<path d="M7 3.5h7l4.5 4.5v11.5a1.5 1.5 0 0 1-1.5 1.5H7a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 7 3.5Z"/><path d="M14 3.5V8h4.5M9 12.5h6M9 16h6"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20.5 20.5"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5"/><circle cx="12" cy="7.6" r="1.2" fill="currentColor" stroke="none"/>',
  share: '<circle cx="17.5" cy="5.5" r="2.5"/><circle cx="6.5" cy="12" r="2.5"/><circle cx="17.5" cy="18.5" r="2.5"/><path d="M8.7 10.8l6.6-4M8.7 13.2l6.6 4"/>',
  swap: '<path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5"/>',
  repeat: '<path d="M4 11V9a3 3 0 0 1 3-3h12l-3-3M20 13v2a3 3 0 0 1-3 3H5l3 3"/>',
  home: '<path d="M4 10.5L12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>',
  heart: '<path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.9c0 5.6-7.5 10.2-7.5 10.2z" fill="currentColor" stroke="none"/>',
  timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V9.5M10 2.5h4M18.5 6.5l1.5-1.5"/>',
  run: '<circle cx="14.5" cy="4.5" r="2"/><path d="M8 21l3-6 3 2.5V22M6.5 11.5l2.5-3 4-1 3 3.5 3 1M11 15l1.8-5"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><circle cx="12" cy="15" r="1.4" fill="currentColor" stroke="none"/>',
  feet: '<path d="M8.5 3.5c1.8 0 2.8 1.9 2.8 4.3S10 12 8.4 12 5.7 10.5 5.7 8.1 6.7 3.5 8.5 3.5zM6 14.5h5v1.7a2.5 2.5 0 0 1-5 0z"/><path d="M15.5 7.5c1.8 0 2.8 1.9 2.8 4.3S17 16 15.4 16s-2.7-1.5-2.7-3.9 1-4.6 2.8-4.6zM13 18.5h5v.5a2.5 2.5 0 0 1-5 0z"/>',
  chart: '<path d="M4 20h16"/><path d="M6 16l4-5 3.5 3L19 7"/><circle cx="19" cy="7" r="1.4" fill="currentColor" stroke="none"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l2-1.5-2-3.5-2.4 1a7.5 7.5 0 0 0-2.6-1.5L14 2.5h-4l-.4 2.5A7.5 7.5 0 0 0 7 6.5l-2.4-1-2 3.5 2 1.5a7.6 7.6 0 0 0 0 3l-2 1.5 2 3.5 2.4-1a7.5 7.5 0 0 0 2.6 1.5l.4 2.5h4l.4-2.5a7.5 7.5 0 0 0 2.6-1.5l2.4 1 2-3.5z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
  more: '<circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  chevR: '<path d="M9 5l7 7-7 7"/>',
  chevL: '<path d="M15 5l-7 7 7 7"/>',
  chevU: '<path d="M5 15l7-7 7 7"/>',
  chevD: '<path d="M5 9l7 7 7-7"/>',
  play: '<path d="M7 4.5v15l13-7.5z" fill="currentColor"/>',
  pause: '<path d="M7 4.5h3.5v15H7zM13.5 4.5H17v15h-3.5z" fill="currentColor"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  cube: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
  next: '<path d="M5 5l10 7-10 7z" fill="currentColor"/><path d="M18.5 5v14"/>',
  prev: '<path d="M19 5L9 12l10 7z" fill="currentColor"/><path d="M5.5 5v14"/>',
  sliders: '<path d="M4 7h10M18 7h2M4 12h4M12 12h8M4 17h12M20 17h0"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="17" r="2"/>',
  sound: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  mute: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2" fill="currentColor"/><circle cx="4.5" cy="12" r="1.2" fill="currentColor"/><circle cx="4.5" cy="18" r="1.2" fill="currentColor"/>',
  stopwatch: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V9.5M10 2.5h4M18.5 6.5l1.5-1.5"/>',
  rounds: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v4h-4"/>',
  prepare: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6"/><circle cx="12" cy="16.5" r="1.2" fill="currentColor" stroke="none"/>',
  pausebars: '<path d="M7.5 4.5h3v15h-3zM13.5 4.5h3v15h-3z" fill="currentColor" stroke="none"/>',
  snow: '<path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5M9.5 4l2.5 2 2.5-2M9.5 20l2.5-2 2.5 2"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/>',
  edit: '<path d="M4.5 19.5l1-4.5L16 4.5l3.5 3.5L9 18.5z"/><path d="M13.5 7l3.5 3.5"/>',
  addset: '<rect x="3.5" y="3.5" width="17" height="17" rx="3" stroke-dasharray="3 2.5"/><path d="M12 8v8M8 12h8"/>',
  reset: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4.5v4h4"/>',
  bolt: '<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z" fill="currentColor" stroke="none"/>',
  dumbbell: '<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  unlock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 7.6-1.7"/>',
  scale: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M8.5 9.5a5 5 0 0 1 7 0L13 12"/>',
  trophy: '<path d="M7.5 4.5h9v4a4.5 4.5 0 0 1-9 0z"/><path d="M7.5 6.5H4.5a3 3 0 0 0 3 4M16.5 6.5h3a3 3 0 0 1-3 4M12 13v3.5M8.5 20h7M9.5 16.5h5V20h-5z"/>',
  upload: '<path d="M12 15.5V4M7.5 8.5L12 4l4.5 4.5M4.5 15v3.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V15"/>',
  download: '<path d="M12 4v11.5M7.5 11L12 15.5 16.5 11M4.5 15v3.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V15"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  note: '<path d="M6 3.5h9l4 4v13H6z"/><path d="M15 3.5v4h4M9 12h7M9 16h5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>',
  moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
  lotus: '<path d="M12 19c-3.5 0-6.5-2.2-7.5-5.5 2.6-.3 5 .6 7.5 3 2.5-2.4 4.9-3.3 7.5-3-1 3.3-4 5.5-7.5 5.5z"/><path d="M12 16.5c-1.8-1.8-2.6-4.2-2-7 .7-1.8 1.4-3 2-4 .6 1 1.3 2.2 2 4 .6 2.8-.2 5.2-2 7z"/>',
  wallet: '<rect x="3.5" y="6" width="17" height="13.5" rx="3"/><path d="M3.5 9.5h17M16 14.5h1.5"/><path d="M6 6l9-2.5 1 2.5"/>',
  list2: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  pie: '<path d="M12 3.5v8.5h8.5A8.5 8.5 0 1 1 12 3.5z"/><path d="M15 3.8a8.5 8.5 0 0 1 5.2 5.2H15z"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  scan: '<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16"/><path d="M8 12h8"/>',
  clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M5 4 2.5 6.5M19 4l2.5 2.5"/>',
  locate: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="8"/>',
  pin: '<path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7"/>',
  camera: '<path d="M3 8.5A1.5 1.5 0 0 1 4.5 7h3L9 5h6l1.5 2h3A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"/><circle cx="12" cy="13" r="3.5"/>',
  pill: '<rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="m8.5 8.5 7 7"/>',
  drop: '<path d="M12 3.5s6 6.4 6 10.7a6 6 0 0 1-12 0C6 9.9 12 3.5 12 3.5z"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8 7h8M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/>',
  cake: '<path d="M4 20h16v-7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2zM4 15.5c1.3 1 2.7 1 4 0s2.7-1 4 0 2.7 1 4 0 2.7-1 4 0M12 11V7.5M12 4.5v.01"/>',
  cart: '<path d="M3 4h2.5l2 11h10.5l2-8H6.5"/><circle cx="9" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/>',
  book: '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5zM5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3M9 7h6"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.6 5.7 3.6 9s-1.1 6.3-3.6 9c-2.5-2.7-3.6-5.7-3.6-9S9.5 5.7 12 3z"/>',
  leaf: '<path d="M5 19c0-8 5-13 15-14-1 10-6 15-14 15M5 19l7-7"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  flame: '<path d="M12 21.5c-4 0-6.5-2.7-6.5-6.2 0-3.6 2.8-5.6 3.8-9.3 2 1.3 3 3 3 4.8 1-.6 1.7-1.7 1.9-3 2.4 1.9 4.3 4.7 4.3 7.6 0 3.5-2.5 6.1-6.5 6.1z"/>',
};
const ic = (n, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${I[n] || ''}</svg>`;

/* ---------- native bridge (Capacitor) ---------- */
const Cap = window.Capacitor;
const isNative = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
const P = {};
if (isNative) {
  for (const n of ['LocalNotifications', 'Haptics', 'App', 'TextToSpeech', 'KeepAwake', 'Filesystem', 'Share', 'AudioDuck', 'Steps', 'Ocr', 'AppLock', 'Widget', 'Alarm', 'Speech', 'Vault', 'Place', 'Sms']) {
    try { if (Cap.isPluginAvailable(n)) P[n] = Cap.registerPlugin(n); } catch (e) { /* plugin missing */ }
  }
}

/* ---------- 7.7: Android ripple on every button, row and card you can tap ---------- */
document.addEventListener('pointerdown', e => {
  const b = e.target.closest && e.target.closest('button, .set-row, .srow, [role=button]');
  if (!b || b.disabled || b.closest('.dock, .ring-wrap, .run-btns')) return;
  const cs = getComputedStyle(b); if (cs.position === 'static') b.style.position = 'relative';
  if (cs.overflow !== 'hidden') b.style.overflow = 'hidden';
  const r = b.getBoundingClientRect(); const d = Math.max(r.width, r.height) * 2.2;
  const sp = document.createElement('span'); sp.className = 'rpl';
  sp.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
  b.appendChild(sp); setTimeout(() => sp.remove(), 500);
}, { passive: true });

/* ---------- 7.7: one place for notifications + quiet hours ----------
   Every notification Vyora schedules passes through here. Types switched off in Settings → Notifications are
   dropped, and automatic ones that fall inside quiet hours move to the end of quiet hours. Your own reminders,
   alarms, tasks, medicines and the rest-over alert are never moved. */
const NF_TYPES = [
  ['workout', 'Workout reminders', 'Planned-workout nudges and the afternoon nudge'], ['rest', 'Rest timer', 'Countdown in the shade and rest-over alert'],
  ['money', 'Money', 'Bills, salary day, budget, lend and borrow'], ['health', 'Water and health', 'Drink-water and health check-ins'],
  ['review', 'Night review', '21:30 mood and day check-in'], ['sleep', 'Bedtime', 'Wind-down before bed'],
];
function nfType(id) {
  if ((id >= 500 && id <= 506) || (id >= 520 && id <= 526)) return 'workout';
  if (id === 93010 || id === 93011) return 'rest';
  if ((id >= 600 && id <= 702) || (id >= 760 && id <= 789)) return 'money';
  if (id === 710 || (id >= 90000 && id < 91000)) return 'health';
  if (id >= 91000 && id < 92000) return 'sleep';
  if (id === 92000) return 'review';
  return 'personal';
}
const QUIET_SHIFT = new Set(['workout', 'money', 'health', 'review']);
const hm2m = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
function inQuiet(mins) { const a = hm2m(S.quietFrom || '22:00'), b = hm2m(S.quietTo || '07:00'); return a <= b ? mins >= a && mins < b : mins >= a || mins < b; }
function shapeNotif(n) {
  const t = nfType(n.id); const on = S.nf || {};
  if (t !== 'personal' && on[t] === false) return null;
  if (!S.quietOn || !QUIET_SHIFT.has(t) || !n.schedule) return n;
  const sc = n.schedule; const [eh, em] = (S.quietTo || '07:00').split(':').map(Number);
  if (sc.at) { const d = new Date(sc.at); if (inQuiet(d.getHours() * 60 + d.getMinutes())) { const x = new Date(d); x.setHours(eh, em, 0, 0); if (x <= d) x.setDate(x.getDate() + 1); return Object.assign({}, n, { schedule: Object.assign({}, sc, { at: x }) }); } }
  else if (sc.on && sc.on.hour != null && inQuiet(sc.on.hour * 60 + (sc.on.minute || 0))) return Object.assign({}, n, { schedule: Object.assign({}, sc, { on: Object.assign({}, sc.on, { hour: eh, minute: em }) }) });
  return n;
}
if (P.LocalNotifications && P.LocalNotifications.schedule) {
  const raw = P.LocalNotifications.schedule.bind(P.LocalNotifications);
  P.LocalNotifications.schedule = opts => { const list = ((opts && opts.notifications) || []).map(shapeNotif).filter(Boolean); return list.length ? raw(Object.assign({}, opts, { notifications: list })) : Promise.resolve({ notifications: [] }); };
}
// Vyora 9: remove workout, rest-timer and weekly-scorecard notifications left from the fitness side.
async function vyCleanup() {
  if (!P.LocalNotifications) return;
  try {
    const p = await P.LocalNotifications.getPending();
    const ids = (p.notifications || []).filter(n => ['workout', 'rest'].includes(nfType(n.id)) || n.id === 710).map(n => ({ id: n.id }));
    if (ids.length) await P.LocalNotifications.cancel({ notifications: ids });
  } catch (e) { /* ignore */ }
}
async function scheduleFourPm() {
  if (VY) return;
  if (!P.LocalNotifications) return;
  const ids = [520, 521, 522, 523, 524, 525, 526];
  try { await P.LocalNotifications.cancel({ notifications: ids.map(id => ({ id })) }); } catch (e) { /* ignore */ }
  if (S.fourPm === false) return;
  const st = computeStats(); const now = new Date(); const out = [];
  const [hh, mm] = String(S.fourPmAt || '16:00').split(':').map(Number);
  for (let i = 0; i < 7; i++) {
    const d = addDays(new Date(), i); d.setHours(hh, mm || 0, 0, 0);
    if (d <= now || st.days.has(dkey(d))) continue;
    if (Array.isArray(S.restDays) && S.restDays.includes(d.getDay())) continue;
    const streak = i === 0 ? st.cur : 0;
    out.push({ id: ids[i], title: streak ? `Keep your ${streak}-day streak 🔥` : 'No workout yet today', body: streak ? 'You haven\'t trained yet today. A 15-minute session or 10,000 steps keeps it alive.' : 'Even 15 minutes counts. Tap to pick a quick workout.', channelId: 'kw_remind', schedule: { at: d, allowWhileIdle: true }, extra: { mm_action: 'start' }, smallIcon: 'ic_stat_kw', iconColor: S.accent });
  }
  try { if (out.length) await P.LocalNotifications.schedule({ notifications: out }); } catch (e) { /* notifications off */ }
}
function rescheduleAll() {
  try { scheduleFourPm(); } catch (e) { /* ignore */ }
  try { scheduleReminders(true); } catch (e) { /* ignore */ }
  try { Life.reschedule && Life.reschedule(); } catch (e) { /* ignore */ }
  try { Money.rescheduleBills && Money.rescheduleBills(); } catch (e) { /* ignore */ }
}

/* ---------- storage ---------- */
const DB = {
  get(k, d) { try { const v = localStorage.getItem('kw_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  // Returns false when the phone couldn't save, so screens never claim success after a failed write.
  set(k, v) { try { localStorage.setItem('kw_' + k, JSON.stringify(v)); } catch (e) { DB.failAt = Date.now(); toast('Could not save. Phone storage may be full. Free some space and try again.'); return false; } if (k !== 'gymdraft') pushWidget(); return true; },
  failAt: 0,
  del(k) { try { localStorage.removeItem('kw_' + k); } catch (e) { /* ignore */ } },
};
const DEFAULTS = {
  beeps: true, voice: true, countdown: true, voiceCount: false, halfway: true, vibrate: true, flash: true, keepAwake: true,
  background: true, suggest: true, artPhotos: true, streakFreeze: true, restTips: true, restNotify: true, restFlash: false, stepWorkout: true, stepWorkoutGoal: 10000, progRule: 'steady', nightReview: true, weekStart: 1, notifAsked: false, stepGoal: 8000, height: null, sound: 'classic', duck: true, theme: 'light', accent: '#0891B2', unit: 'kg', lastBackup: 0,
};
const S = Object.assign({}, DEFAULTS, DB.get('settings', {}));
const saveSettings = () => DB.set('settings', S);
// Problems are kept in a small local log (message and place only, never your data) and shown in Settings.
const SCHEMA = 6;
if ((DB.get('schema', 0) || 0) < SCHEMA) DB.set('schema', SCHEMA);
let lastErrToast = 0;
function logProblem(msg, where) {
  try {
    const l = DB.get('errlog', []); l.push({ at: Date.now(), msg: String(msg || 'Error').slice(0, 160), where: String(where || '').replace(/^.*\//, '').slice(0, 60) });
    DB.set('errlog', l.slice(-20));
    if (Date.now() - lastErrToast > 15000 && typeof toast === 'function') { lastErrToast = Date.now(); toast('Something went wrong on this screen. Your data is safe.'); }
  } catch (e) { /* ignore */ }
}
window.addEventListener('error', e => { if (e.target && e.target.tagName === 'IMG') return; logProblem(e.message, `${e.filename || ''}:${e.lineno || ''}`); });
window.addEventListener('unhandledrejection', e => { const m = String(e.reason && e.reason.message || e.reason || ''); if (/cancel/i.test(m)) return; logProblem(m, 'async'); });
// 5.5: new light, colourful look for everyone once (dark mode is still in Settings).
if (!S.v55) { S.v55 = 1; S.theme = 'light'; if (String(S.accent).toUpperCase() === '#00E5FF') S.accent = '#2F6BFF'; saveSettings(); }
// Each section has its own colour on active tabs and main buttons (plus its label and dot, never colour alone):
// Fitness uses your accent (cyan by default), Money green, Life soft lavender.
// 7.0 Prism Flow: one cobalt colour for actions everywhere (sections are told apart by the dock and headings).
const PRISM = '#3F51D9';
// One source for the version: the installed APK reports its own (e.g. 7.0.23); the web preview uses this.
const APP_VERSION = '9.0';
let appBuild = null;
const SECTION_COLORS = {}, SECTION_INK = {}, SECTION_TEXT = {};
const curAccent = () => S.accent || PRISM;
if (!S.v70) {
  S.v70 = 1;
  if (!S.accent || ['#0891B2', '#2F6BFF', '#00E5FF'].includes(String(S.accent).toUpperCase())) S.accent = PRISM;
  if (S.motion == null) S.motion = 'system';
  saveSettings();
}
// Reduced motion: when the phone asks for it, or the app's Motion setting says Reduce.
const reduceMotion = () => S.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches;
// 8.0 Glow: smoky dark glass over soft coloured light becomes the new look once (Light and Dark stay in Settings).
if (!S.v80) { S.v80 = 1; S.theme = 'glow'; saveSettings(); }
// RepRise starts light, like its design; Glow and Dark stay in Settings.
if (GYM && !S.gymInit) { S.gymInit = 1; S.theme = 'light'; S.accent = '#16171B'; saveSettings(); }
// Vyora 9: new Money + Life design. Glow is retired (Light or Dark); a saved fitness section opens Home instead.
if (VY && !S.vy9) { S.vy9 = 1; if (S.theme === 'glow') S.theme = 'light'; if (S.mode === 'muscle') S.mode = 'home'; saveSettings(); }
const isGlow = () => S.theme === 'glow';
const isDark = () => (S.theme === 'system' ? matchMedia('(prefers-color-scheme: dark)').matches : S.theme !== 'light');
try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (S.theme === 'system') applyTheme(); }); matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => applyTheme()); } catch (e) { /* old WebView */ }
if (!S.v61) { S.v61 = 1; if (['#2F6BFF', '#00E5FF'].includes(String(S.accent).toUpperCase())) S.accent = '#0891B2'; saveSettings(); }
// 6.0: Vyora look, cleaner Today (money moves to the Money side), remember where you were in each section.
if (!S.v6) {
  S.v6 = 1; S.theme = S.theme || 'light'; S.landing = S.landing || 'last'; S.backSafe = S.backSafe !== false;
  S.todayOrder = ['plan', 'adherence', 'ready', 'strength', 'fuel', 'checkin', 'program', 'quick', 'steps', 'last', 'quote', 'money'];
  S.todayHidden = [...new Set([...(S.todayHidden || []), 'money'])];
  saveSettings();
}

const COLORS = ['#00E5FF', '#22D46A', '#FFD43B', '#FF9F1C', '#FF4057', '#B26BFF', '#FF5FC8', '#4D8DFF'];
const ACCENTS = [['Prism cobalt', '#3F51D9'], ['Teal', '#0891B2'], ['Green', '#16A34A'], ['Violet', '#7C5CD6']];
const PHASE = { prepare: '#E0A100', work: '#16A36A', rest: '#D64561', cyclerest: '#E07B1F', cooldown: '#3F51D9', stopwatch: '#3F51D9', done: '#3F51D9', flow: '#8E79D6', ease: '#8A96B0' };

const iv = (name, kind, dur) => ({ id: uid(), name, kind, dur });
const mk = (o) => Object.assign({ id: uid(), name: 'New timer', desc: '', color: COLORS[0], prepare: 10, sets: [{ id: uid(), intervals: [iv('Work', 'work', 30), iv('Rest', 'rest', 30)], rounds: 8 }], cycles: 1, cycleRest: 60, cooldown: 0, noLog: false }, o);

function seedTimers() {
  return [
    mk({ name: 'Core and Rotational Power', color: '#22D46A', prepare: 10, sets: [{ id: uid(), intervals: [iv('Work', 'work', 30), iv('Rest', 'rest', 30)], rounds: 4 }], cycles: 8, cycleRest: 59 }),
    mk({ name: 'My Tabata', color: '#00E5FF', prepare: 10, sets: [{ id: uid(), intervals: [iv('Work', 'work', 20), iv('Rest', 'rest', 10)], rounds: 8 }], cycles: 1 }),
  ];
}

const TEMPLATES = [
  { group: 'HIIT & Cardio', items: [
    mk({ id: 't-tabata', name: 'Tabata', desc: 'Classic 20/10 interval timer with 8 rounds.', color: '#4D8DFF', prepare: 10, sets: [{ id: 's', intervals: [iv('Work', 'work', 20), iv('Rest', 'rest', 10)], rounds: 8 }], cycles: 1 }),
    mk({ id: 't-interval', name: 'Interval', desc: '40/20 with 10 rounds and 3 cycles.', color: '#22D46A', prepare: 10, sets: [{ id: 's', intervals: [iv('Work', 'work', 40), iv('Rest', 'rest', 20)], rounds: 10 }], cycles: 3, cycleRest: 120 }),
    mk({ id: 't-hiitb', name: 'HIIT Beginner', desc: '30/30 HIIT with 8 rounds and 2 cycles.', color: '#FFD43B', prepare: 10, sets: [{ id: 's', intervals: [iv('Work', 'work', 30), iv('Rest', 'rest', 30)], rounds: 8 }], cycles: 2, cycleRest: 120 }),
    mk({ id: 't-hiita', name: 'HIIT Advanced', desc: '45/15 HIIT with 10 rounds and 2 cycles.', color: '#FF4057', prepare: 10, sets: [{ id: 's', intervals: [iv('Work', 'work', 45), iv('Rest', 'rest', 15)], rounds: 10 }], cycles: 2, cycleRest: 120 }),
    mk({ id: 't-emom', name: 'EMOM 12', desc: 'Every minute on the minute, 12 minutes.', color: '#B26BFF', prepare: 10, sets: [{ id: 's', intervals: [iv('Minute', 'work', 60)], rounds: 12 }], cycles: 1 }),
    mk({ id: 't-fullbody', name: 'Full Body Circuit', desc: '6 named exercises, 40/20, 3 rounds.', color: '#22D46A', prepare: 10, sets: [{ id: 's', intervals: [
      iv('Jumping jacks', 'work', 40), iv('Rest', 'rest', 20), iv('Squats', 'work', 40), iv('Rest', 'rest', 20), iv('Push-ups', 'work', 40), iv('Rest', 'rest', 20),
      iv('Lunges', 'work', 40), iv('Rest', 'rest', 20), iv('Plank', 'work', 40), iv('Rest', 'rest', 20), iv('Burpees', 'work', 40), iv('Rest', 'rest', 20)], rounds: 1 }], cycles: 3, cycleRest: 90 }),
    mk({ id: 't-core', name: 'Cardio & Core', desc: 'Core blast with mountain climbers.', color: '#4D8DFF', prepare: 10, sets: [{ id: 's', intervals: [
      iv('Mountain climbers', 'work', 30), iv('Rest', 'rest', 15), iv('Russian twists', 'work', 30), iv('Rest', 'rest', 15),
      iv('Bicycle crunch', 'work', 30), iv('Rest', 'rest', 15), iv('Leg raises', 'work', 30), iv('Rest', 'rest', 15), iv('Plank', 'work', 45), iv('Rest', 'rest', 15)], rounds: 1 }], cycles: 3, cycleRest: 60 }),
  ] },
  { group: 'Strength rest timers', items: [
    mk({ id: 't-r60', name: 'Quick Rest', desc: 'A 1-minute rest between sets.', color: '#FF9F1C', prepare: 0, sets: [{ id: 's', intervals: [iv('Rest', 'rest', 60)], rounds: 1 }], cycles: 1, noLog: true }),
    mk({ id: 't-r90', name: 'Standard Rest', desc: '90 seconds between sets.', color: '#FF5FC8', prepare: 0, sets: [{ id: 's', intervals: [iv('Rest', 'rest', 90)], rounds: 1 }], cycles: 1, noLog: true }),
    mk({ id: 't-r180', name: 'Heavy Lift Rest', desc: '3 minutes for heavy compound sets.', color: '#B26BFF', prepare: 0, sets: [{ id: 's', intervals: [iv('Rest', 'rest', 180)], rounds: 1 }], cycles: 1, noLog: true }),
  ] },
];
const allTemplates = () => TEMPLATES.flatMap(g => g.items);

const EXERCISES = {
  Chest: ['Bench Press', 'Incline Bench Press', 'Dumbbell Bench Press', 'Incline Dumbbell Press', 'Chest Fly', 'Cable Crossover', 'Pec Deck', 'Push-ups', 'Dips'],
  Back: ['Deadlift', 'Pull-ups', 'Chin-ups', 'Lat Pulldown', 'Barbell Row', 'Dumbbell Row', 'Seated Cable Row', 'T-Bar Row', 'Face Pull'],
  Legs: ['Squat', 'Front Squat', 'Leg Press', 'Romanian Deadlift', 'Lunges', 'Bulgarian Split Squat', 'Leg Extension', 'Leg Curl', 'Hip Thrust', 'Calf Raise'],
  Shoulders: ['Overhead Press', 'Dumbbell Shoulder Press', 'Arnold Press', 'Lateral Raise', 'Front Raise', 'Rear Delt Fly', 'Shrugs', 'Upright Row'],
  Arms: ['Barbell Curl', 'Dumbbell Curl', 'Hammer Curl', 'Preacher Curl', 'Cable Curl', 'Tricep Pushdown', 'Skull Crusher', 'Overhead Tricep Extension', 'Close-Grip Bench Press'],
  Core: ['Plank', 'Crunches', 'Hanging Leg Raise', 'Russian Twist', 'Cable Crunch', 'Ab Wheel Rollout', 'Side Plank'],
};

let timers = DB.get('timers', null);
if (!Array.isArray(timers)) { timers = seedTimers(); DB.set('timers', timers); }
let log = DB.get('log', []);
let body = DB.get('body', []);
let plan = DB.get('plan', null);
let customEx = DB.get('customEx', []);
const saveTimers = () => DB.set('timers', timers);
let fourT = null;
const saveLog = () => { const r = DB.set('log', log); setTimeout(checkStreakRecord, 400); clearTimeout(fourT); fourT = setTimeout(() => { try { scheduleFourPm(); } catch (e) { /* ignore */ } }, 800); return r; };
const saveBody = () => DB.set('body', body);
const savePlan = () => DB.set('plan', plan);
const emptyPlan = () => { const p = {}; for (let d = 0; d < 7; d++) p[d] = { rest: false, items: [], remind: false, time: '06:00' }; return p; };
// 8.2: Kiran's HYROX 5-day plan becomes the weekly plan once (the old plan is kept as 'plan_before_hyrox').
if (!S.v82hx) {
  S.v82hx = 1;
  const old = DB.get('plan', null); if (old) DB.set('plan_before_hyrox', old);
  const HXW = { 1: ['hx-a', 'HYROX A · Lower strength'], 2: ['hx-r1', 'HYROX Run 1 · Easy run + core'], 3: ['hx-b', 'HYROX B · Upper + pulls'], 4: ['hx-c', 'HYROX C · Stations'], 6: ['hx-r2', 'HYROX Run 2 · Compromised run + core'] };
  const np = {}; for (let d = 0; d < 7; d++) { const o = (old && old[d]) || {}; const w = HXW[d]; np[d] = { rest: !w, items: w ? [{ type: 'wk', ref: w[0], name: w[1] }] : [], remind: !!o.remind, time: o.time || '06:00' }; }
  plan = np; DB.set('plan', plan); saveSettings();
}
const hasPlan = () => plan && Object.values(plan).some(d => d.rest || d.items.length);

/* ---------- units ---------- */
const KG_LB = 2.20462;
const wUnit = () => S.unit === 'lb' ? 'lb' : 'kg';
const lUnit = () => S.unit === 'lb' ? 'in' : 'cm';
const trim1 = v => { const r = Math.round(v * 10) / 10; return String(r).replace(/\.0$/, ''); };
const wOut = kg => kg == null || kg === '' ? '' : trim1(S.unit === 'lb' ? kg * KG_LB : kg);
const wIn = v => { const n = parseFloat(v); if (isNaN(n)) return null; return S.unit === 'lb' ? n / KG_LB : n; };
const lOut = cm => cm == null || cm === '' ? '' : trim1(S.unit === 'lb' ? cm / 2.54 : cm);
const lIn = v => { const n = parseFloat(v); if (isNaN(n)) return null; return S.unit === 'lb' ? n * 2.54 : n; };

/* ---------- theme ---------- */
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function lum([r, g, b]) { const f = c => { c /= 255; return c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); }
function applyTheme() {
  const root = document.documentElement;
  const light = !isDark();
  root.dataset.theme = light ? 'light' : 'dark';
  root.dataset.glow = isGlow() ? '1' : '';
  root.classList.toggle('rm', reduceMotion());
  // Cobalt is too dark on the dark canvas, so dark mode uses the light cobalt with dark text on filled buttons.
  let acc = curAccent(); root.dataset.mode = S.mode || 'home';
  root.dataset.gym = GYM ? '1' : '';
  root.dataset.vy = VY ? '1' : '';
  // Vyora: its violet in both themes (unless you picked your own colour).
  if (VY && acc.toUpperCase() === PRISM) acc = light ? '#5B4CF0' : '#7C6CFF';
  // RepRise: near-black actions on light, the logo's gold on dark (unless you picked your own colour).
  if (GYM && (acc.toUpperCase() === PRISM || acc.toUpperCase() === '#16171B')) acc = light ? '#16171B' : '#CBA663';
  if (isGlow() && acc.toUpperCase() === PRISM) acc = '#E4E6F2'; // Glow: soft silver light, like the Vyora mark
  else if (!light && acc.toUpperCase() === PRISM) acc = '#B5BFFF';
  const rgb = hexRgb(acc); const [r, g, b] = rgb;
  const ink = acc === '#E4E6F2' ? '#14151B' : acc === '#B5BFFF' ? '#17215D' : (lum(rgb) > 0.4 ? '#071114' : '#FFFFFF');
  // On a light background, bright accents need darkening to stay readable as text.
  let text = acc;
  if (light && acc.toUpperCase() === PRISM) text = PRISM;
  else if (light) { let k = 1, c = rgb; while (lum(c) > 0.16 && k > 0.3) { k -= 0.05; c = rgb.map(v => Math.round(v * k)); } text = `rgb(${c.join(',')})`; }
  root.style.setProperty('--accent', acc);
  root.style.setProperty('--accent-ink', ink);
  root.style.setProperty('--accent-text', text);
  root.style.setProperty('--accent-soft', `rgba(${r},${g},${b},${light ? .1 : .16})`);
  root.style.setProperty('--accent-line', `rgba(${r},${g},${b},.35)`);
  root.style.setProperty('--accent-glow', `rgba(${r},${g},${b},${light ? .07 : .2})`); // soft, diffuse: under 0.08 in light mode
  PHASE.stopwatch = S.accent; PHASE.done = S.accent;
  const meta = $('meta[name="theme-color"]'); if (meta) meta.content = light ? '#F4F6FC' : isGlow() ? '#08090D' : '#101526';
  try { const SB = Cap && Cap.Plugins && Cap.Plugins.SystemBars; if (isNative && SB) SB.setStyle({ style: light ? 'LIGHT' : 'DARK' }).catch(() => {}); } catch (e) { /* ignore */ }
}
applyTheme();

/* ---------- step builder ---------- */
function buildSteps(t) {
  const steps = [];
  if (t.prepare > 0) steps.push({ kind: 'prepare', label: 'Prepare', dur: t.prepare });
  const C = Math.max(1, t.cycles | 0 || 1);
  const totalSets = t.sets.length;
  for (let c = 1; c <= C; c++) {
    const cyc = [];
    t.sets.forEach((s, si) => {
      const R = Math.max(1, s.rounds | 0 || 1);
      for (let r = 1; r <= R; r++) {
        s.intervals.forEach(v => {
          if (v.dur > 0) cyc.push({ kind: v.kind, label: v.name || (v.kind === 'work' ? 'Work' : 'Rest'), dur: v.dur, set: si + 1, sets: totalSets, round: r, rounds: R, cycle: c, cycles: C, pose: v.pose });
        });
      }
    });
    // No point resting at the very end of a cycle: the cycle rest or the finish follows.
    while (cyc.length > 1 && (cyc[cyc.length - 1].kind === 'rest' || cyc[cyc.length - 1].kind === 'ease')) cyc.pop();
    steps.push(...cyc);
    if (c < C && t.cycleRest > 0) steps.push({ kind: 'cyclerest', label: 'Recover', sub: 'Rest between cycles', dur: t.cycleRest, cycle: c, cycles: C });
  }
  if (t.cooldown > 0) steps.push({ kind: 'cooldown', label: 'Cooldown', dur: t.cooldown });
  return steps;
}
const totalOf = t => buildSteps(t).reduce((a, s) => a + s.dur, 0);

/* ---------- feedback: sound, voice, vibration ---------- */
const SOUNDS = {
  classic: { name: 'Classic', tick: [[740, .13, 0, 'triangle']], go: [[1046, .5, 0, 'triangle']] },
  bell: { name: 'Bell', tick: [[1320, .25, 0, 'sine', 0, true]], go: [[880, 1.2, 0, 'sine', 0, true], [1760, 1.0, 0, 'sine', 0, true, .35]] },
  boxing: { name: 'Boxing bell', tick: [[520, .1, 0, 'square', 0, false, .4]], go: [[1200, .5, 0, 'sine', 0, true], [1200, .5, .18, 'sine', 0, true], [1200, .8, .36, 'sine', 0, true]] },
  whistle: { name: 'Whistle', tick: [[1600, .1, 0, 'sine']], go: [[1900, .55, 0, 'sine', 2300]] },
  digital: { name: 'Digital', tick: [[1000, .07, 0, 'square', 0, false, .35]], go: [[1500, .09, 0, 'square', 0, false, .35], [1500, .09, .14, 'square', 0, false, .35], [1500, .25, .28, 'square', 0, false, .35]] },
};
const Snd = {
  ctx: null,
  unlock() {
    try {
      if (!this.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) this.ctx = new AC(); }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    } catch (e) { /* ignore */ }
  },
  tone(freq, dur, when = 0, type = 'triangle', sweep = 0, ring = false, vol = .9) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (sweep) o.frequency.exponentialRampToValueAtTime(sweep, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    if (ring) g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    else { g.gain.setValueAtTime(vol, t + Math.max(0.02, dur - 0.04)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
    o.connect(g).connect(this.ctx.destination);
    o.start(t); o.stop(t + dur + 0.05);
  },
  play(kind, force) {
    if (!S.beeps && !force) return;
    duck(1200);
    (SOUNDS[S.sound] || SOUNDS.classic)[kind].forEach(a => this.tone(a[0], a[1], a[2], a[3], a[4], a[5], a[6]));
  },
  tick() { this.play('tick'); },
  go() { this.play('go'); },
  finish() { if (!S.beeps) return; duck(2000); this.tone(784, .18, 0); this.tone(988, .18, .2); this.tone(1318, .6, .4); },
};
let duckTimer = null;
function duck(ms) {
  if (!P.AudioDuck || !S.duck) return;
  if (!duckTimer) P.AudioDuck.duck().catch(() => {});
  clearTimeout(duckTimer);
  duckTimer = setTimeout(() => { duckTimer = null; P.AudioDuck.release().catch(() => {}); }, ms);
}
let lastSpeak = 0;
async function say(text, force) {
  if ((!S.voice && !force) || !text) return;
  lastSpeak = Date.now();
  duck(2200);
  if (P.TextToSpeech) {
    try { await P.TextToSpeech.speak({ text, lang: 'en-US', rate: 1.05, pitch: 1.0, volume: 1.0, category: 'playback', queueStrategy: 0 }); return; } catch (e) { /* fall through */ }
  }
  try {
    if ('speechSynthesis' in window) {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text); u.rate = 1.05; u.lang = 'en-US';
      speechSynthesis.speak(u);
    }
  } catch (e) { /* ignore */ }
}
function buzz(ms = 300) {
  if (!S.vibrate) return;
  if (P.Haptics) { P.Haptics.vibrate({ duration: ms }).catch(() => {}); return; }
  try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { /* ignore */ }
}

/* Keep screen on */
const Awake = {
  lock: null, want: false,
  keep: null,
  // A workout keeps running when the screen turns off or the app is minimised:
  // a CPU wake lock stops the phone from sleeping, and a near-silent sound keeps the app's timers at full speed.
  bgOn() {
    if (P.AudioDuck && P.AudioDuck.keepCpu) P.AudioDuck.keepCpu({ on: true }).catch(() => {});
    try {
      Snd.unlock(); const c = Snd.ctx; if (!c || this.keep) return;
      const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 40; g.gain.value = 0.0015;
      o.connect(g); g.connect(c.destination); o.start(); this.keep = o;
    } catch (e) { /* ignore */ }
  },
  bgOff() {
    if (P.AudioDuck && P.AudioDuck.keepCpu) P.AudioDuck.keepCpu({ on: false }).catch(() => {});
    try { if (this.keep) this.keep.stop(); } catch (e) { /* ignore */ }
    this.keep = null;
  },
  async on() {
    this.want = true;
    this.bgOn();
    if (!S.keepAwake) return;
    if (P.KeepAwake) { P.KeepAwake.keepAwake().catch(() => {}); return; }
    try { if ('wakeLock' in navigator && !document.hidden) this.lock = await navigator.wakeLock.request('screen'); } catch (e) { /* ignore */ }
  },
  off() {
    this.want = false;
    this.bgOff();
    if (P.KeepAwake) { P.KeepAwake.allowSleep().catch(() => {}); }
    try { this.lock && this.lock.release(); } catch (e) { /* ignore */ }
    this.lock = null;
  },
};

/* ---------- notifications: background phase alerts + plan reminders ---------- */
const PHASE_IDS = [1, 99]; for (let i = 100; i < 175; i++) PHASE_IDS.push(i);
const BG = {
  exact: null,
  async init() {
    if (!P.LocalNotifications) return;
    try {
      await P.LocalNotifications.createChannel({ id: 'kw_phase', name: 'Timer phase alerts', description: 'Sound when a work/rest phase changes while the app is in the background', importance: 5, visibility: 1, vibration: true });
      await P.LocalNotifications.createChannel({ id: 'kw_status', name: 'Workout running', description: 'Shows that a timer is running', importance: 2, visibility: 1, vibration: false });
      // Bills, medicines and documents: content hidden on the lock screen.
      await P.LocalNotifications.createChannel({ id: 'kw_private', name: 'Private reminders', description: 'Bills, medicines and documents. Details are hidden on the lock screen.', importance: 4, visibility: 0, vibration: true });
      await P.LocalNotifications.createChannel({ id: 'kw_remind', name: 'Reminders', description: 'Workout plan, reminders, tasks, medicine and water', importance: 4, visibility: 1, vibration: true });
      P.LocalNotifications.addListener('localNotificationActionPerformed', a => { if (a && a.notification && a.notification.id >= 500) go('today'); });
    } catch (e) { /* ignore */ }
    this.refreshExact();
  },
  async refreshExact() {
    if (!P.LocalNotifications) return;
    try { const r = await P.LocalNotifications.checkExactNotificationSetting(); this.exact = r.exact_alarm === 'granted'; } catch (e) { this.exact = null; }
  },
  async ensurePermission(force) {
    if (!P.LocalNotifications) return false;
    try {
      const p = await P.LocalNotifications.checkPermissions();
      if (p.display === 'granted') return true;
      if (force || !S.notifAsked) { S.notifAsked = true; saveSettings(); const r = await P.LocalNotifications.requestPermissions(); return r.display === 'granted'; }
    } catch (e) { /* ignore */ }
    return false;
  },
  async schedule() {
    const R = Run.cur;
    if (!P.LocalNotifications || !S.background || !R || !R.running || R.mode !== 'timer') return;
    await this.cancel();
    const e = R.elapsed(), now = Date.now();
    const idx = R.locate(e);
    const exact = this.exact !== false;
    const list = [{ id: 1, title: R.timer.name, body: 'Workout running · tap to return', channelId: 'kw_status', ongoing: true, autoCancel: false, smallIcon: 'ic_stat_kw', iconColor: S.accent }];
    let id = 100;
    for (let i = idx + 1; i < R.steps.length && id < 170; i++) {
      const st = R.steps[i];
      const bits = [fmtShort(st.dur)];
      if (st.rounds > 1) bits.push(`Round ${st.round}/${st.rounds}`);
      if (st.cycles > 1) bits.push(`Cycle ${st.cycle}/${st.cycles}`);
      list.push({ id: id++, title: st.label.toUpperCase(), body: bits.join(' · '), channelId: 'kw_phase', schedule: { at: new Date(now + (R.cum[i] - e)), allowWhileIdle: true }, isExactNotification: exact, smallIcon: 'ic_stat_kw', iconColor: PHASE[st.kind] || S.accent, autoCancel: true });
    }
    list.push({ id: 99, title: 'WORKOUT COMPLETE 💪', body: `${R.timer.name} · ${fmt(R.total / 1000)}`, channelId: 'kw_phase', schedule: { at: new Date(now + (R.total - e)), allowWhileIdle: true }, isExactNotification: exact, smallIcon: 'ic_stat_kw', iconColor: S.accent });
    try { await P.LocalNotifications.schedule({ notifications: list }); } catch (err) { console.warn('schedule failed', err); }
  },
  async cancel() {
    if (!P.LocalNotifications) return;
    // Only timer notifications: plan reminders (ids 500+) must stay scheduled.
    try { await P.LocalNotifications.cancel({ notifications: PHASE_IDS.map(id => ({ id })) }); } catch (e) { /* ignore */ }
  },
};
async function scheduleReminders(silent) {
  if (!P.LocalNotifications || VY) return;
  try { await P.LocalNotifications.cancel({ notifications: [0, 1, 2, 3, 4, 5, 6].map(d => ({ id: 500 + d })) }); } catch (e) { /* ignore */ }
  if (!plan) return;
  const list = [];
  for (let d = 0; d < 7; d++) {
    const day = plan[d]; if (!day || !day.remind || day.rest || !day.items.length) continue;
    const [hh, mm] = (day.time || '06:00').split(':').map(Number);
    list.push({ id: 500 + d, title: `${WDL[d]}: time to train 💪`, body: day.items.map(i => i.name).join(' · '), channelId: 'kw_remind', schedule: { on: { weekday: d + 1, hour: hh, minute: mm }, allowWhileIdle: true }, isExactNotification: false, smallIcon: 'ic_stat_kw', iconColor: S.accent });
  }
  if (!list.length) return;
  const ok = silent ? (await P.LocalNotifications.checkPermissions().catch(() => ({}))).display === 'granted' : await BG.ensurePermission(true);
  if (!ok) { if (!silent) toast('Allow notifications to get workout reminders'); return; }
  try { await P.LocalNotifications.schedule({ notifications: list }); } catch (e) { console.warn('reminders failed', e); }
}

/* ---------- home-screen widget ---------- */
var widgetTimer = 0;
function pushWidget(now) {
  setTimeout(pushTodayWidget, 50);
  if (!P.Widget) return;
  clearTimeout(widgetTimer);
  widgetTimer = setTimeout(async () => {
    try {
      const m = Money.widgetData(); const st = computeStats();
      const k = dkey(new Date()); const day = plan && plan[new Date().getDay()];
      const todays = log.filter(x => x.date === k);
      const workout = todays.length ? todays[todays.length - 1].title || 'Workout done' : !hasPlan() ? 'No weekly plan yet' : !day || day.rest ? 'Rest day' : day.items.map(i => i.name).join(' + ') || 'Nothing planned';
      await P.Widget.update({ steps: STP.today || 0, stepGoal: S.stepGoal, stepsOn: !!STP.enabled, money: !!m.money, locked: !!m.locked, left: m.left || 0, safe: m.safe || 0, workout, done: todays.length > 0, streak: st.cur, accent: S.accent });
    } catch (e) { /* widget not added or plugin missing */ }
    try { if (typeof Life !== 'undefined') await Life.widgetPush(); } catch (e) { /* ignore */ }
  }, now ? 50 : 1500);
}

let appVisible = true;
let yogaClock = 0;
function onBackground() {
  if (!appVisible) return;
  appVisible = false;
  Money.onHide();
  AppGate.hide();
  pushWidget(true);
  if (Run.cur && Run.cur.running) BG.schedule();
}
function onForeground() {
  if (appVisible) return;
  appVisible = true;
  BG.cancel();
  BG.refreshExact();
  if (Run.cur) { Run.cur.resync = true; Run.tick(); if (Run.cur && Run.cur.running) Awake.on(); }
  if (Gym.cur) Gym.tickClock();
  stepsRefresh();
  AppGate.resume();
  Money.onShow();
  setTimeout(() => { if (!$('#applock')) Money.clipCheck(); }, 700);
  Life.onResume();
  if (lifeMode() && !$('#layer > .screen')) Life.refresh();
  if (!Run.cur && !$('#layer > .screen') && currentTab === 'today') render();
}
document.addEventListener('visibilitychange', () => (document.hidden ? onBackground() : onForeground()));
if (P.App) {
  P.App.addListener('appStateChange', s => (s.isActive ? onForeground() : onBackground()));
  P.App.addListener('backButton', () => handleBack());
}


/* ---------- step counter ---------- */
const STP = { avail: false, granted: false, enabled: false, batteryOk: true, live: true, today: 0, days: DB.get('steps', {}), updated: 0 };
const fmtN = n => Math.round(n || 0).toLocaleString('en-IN');
const strideM = () => (S.height ? S.height * 0.415 / 100 : 0.75);
const stepsKm = n => (n || 0) * strideM() / 1000;
const stepsKcal = n => { const lb = latestBody(); return stepsKm(n) * (lb ? lb.kg : 70) * 0.78; };
const distStr = n => S.unit === 'lb' ? `${trim1(stepsKm(n) / 1.609)} mi` : `${trim1(stepsKm(n))} km`;
const stepsOn = (k) => STP.days[k] || 0;

async function stepsInit() {
  if (!P.Steps) return;
  if (VY) { try { const st = await P.Steps.status(); if (st.enabled) await P.Steps.stop(); } catch (e) { /* ignore */ } STP.enabled = false; return; }
  try {
    const st = await P.Steps.status();
    STP.avail = !!st.available; STP.granted = !!st.granted; STP.enabled = !!st.enabled && !!st.granted; STP.batteryOk = st.batteryOk !== false; STP.live = st.live !== false;
    P.Steps.setGoal({ goal: S.stepGoal }).catch(() => {});
    if (STP.enabled) {
      await stepsRefresh();
      // One-time repair: an earlier version could count the phone's whole since-restart total as today's steps.
      if (!DB.get('stepfix1', false)) {
        DB.set('stepfix1', true);
        if (STP.today > 25000 && new Date().getHours() < 12) { await resetTodaySteps(true); toast('Fixed a step-count glitch. Today\'s steps start again from now.'); }
      }
    } else if (currentTab === 'today' && !Run.cur) rerenderKeepScroll();
  } catch (e) { /* ignore */ }
}
async function stepsRefresh() {
  if (!P.Steps || !STP.enabled) return;
  try { mergeSteps(await P.Steps.refresh()); } catch (e) { /* ignore */ }
  try { const st = await P.Steps.status(); const ok = st.batteryOk !== false; if (ok !== STP.batteryOk) { STP.batteryOk = ok; paintStepsCard(); } } catch (e) { /* ignore */ }
}
async function stepsBattery() {
  if (!P.Steps || !P.Steps.openBatterySettings) { toast(`Open phone Settings → Apps → ${APP_NAME} → Battery and choose "Unrestricted".`); return; }
  try { await P.Steps.openBatterySettings(); } catch (e) { toast(`Open phone Settings → Apps → ${APP_NAME} → Battery and choose "Unrestricted".`); }
}
function mergeSteps(r) {
  if (!r) return;
  const k = dkey(new Date());
  const before = STP.days[k] || 0;
  // The phone's own record wins for every day it has; older days from a restored backup stay as they are.
  Object.entries(r.days || {}).forEach(([d, v]) => { STP.days[d] = v || 0; });
  STP.today = r.today || 0; STP.days[k] = STP.today;
  // Show when the phone last really read the sensor, not when the screen asked.
  STP.updated = r.lastAt || (r.fresh ? Date.now() : STP.updated);
  DB.set('steps', STP.days);
  if (before < S.stepGoal && STP.today >= S.stepGoal && before > 0) toast(`🎉 Step goal reached: ${fmtN(STP.today)} steps`);
  const swg = S.stepWorkoutGoal || 10000;
  if (S.stepWorkout !== false && before > 0 && before < swg && STP.today >= swg) { toast(`${fmtN(STP.today)} steps: counts as today's workout. Streak safe 🔥`); try { pushWidget(true); scheduleFourPm(); } catch (e) { /* ignore */ } }
  paintStepsCard();
}
async function enableSteps() {
  if (!P.Steps) { toast('Step counting works in the installed app'); return; }
  if (!STP.avail) { toast('This phone has no step sensor, so steps can\'t be counted'); return; }
  try {
    const p = await P.Steps.requestPermission();
    if (!p.granted) { toast(`Allow "Physical activity" for ${APP_NAME} in phone settings to count steps`); return; }
    await BG.ensurePermission(true);
    if (!S.height) await askHeight();
    STP.granted = true; STP.enabled = true;
    P.Steps.setGoal({ goal: S.stepGoal }).catch(() => {});
    const had = STP.days[dkey(new Date())] || 0;
    const r0 = await P.Steps.start(); mergeSteps(r0);
    toast(STP.today > had ? `Step counting is on. ${fmtN(STP.today - had)} steps since your phone started this morning are counted.` : 'Step counting is on. It counts from now on.');
    rerenderKeepScroll();
    try { const st = await P.Steps.status(); STP.batteryOk = st.batteryOk !== false; } catch (e) { /* ignore */ }
    if (!STP.batteryOk && await confirmBox(`Keep counting when ${APP_NAME} is closed?`, `Your phone's battery saver can pause background step readings, which puts evening steps on the next day. Allow ${APP_NAME} to run in the background; it uses almost no battery.`, [{ label: 'Allow background use', cls: 'primary', value: 1 }, { label: 'Not now', cls: 'ghost', value: 0 }])) stepsBattery();
  } catch (e) { toast(`Step counting didn't start. Allow Physical activity for ${APP_NAME} in phone Settings, then try again.`); }
}
async function resetTodaySteps(silent) {
  if (!P.Steps) return;
  try { const r = await P.Steps.resetToday(); STP.days[dkey(new Date())] = 0; DB.set('steps', STP.days); mergeSteps(r); } catch (e) { /* ignore */ }
  if (!silent) { toast('Today\'s steps reset. Counting from now.'); rerenderKeepScroll(); }
}
async function disableSteps() {
  if (P.Steps) { try { await P.Steps.stop(); } catch (e) { /* ignore */ } }
  STP.enabled = false; rerenderKeepScroll();
}
function askHeight() {
  return new Promise(res => {
    let done = false;
    const s = sheet(`<h2>Your height</h2><p class="sub">Used to work out distance from your steps.</p>
      <div class="unit-in"><input class="field" id="hgt" inputmode="decimal" placeholder="${S.unit === 'lb' ? '68' : '172'}" value="${S.height ? esc(lOut(S.height)) : ''}" style="font-size:40px;text-align:center"><span>${lUnit()}</span></div>
      <div class="btns two"><button class="btn" data-a="skip">Skip</button><button class="btn primary" data-a="ok">Save</button></div>`, { onClose: () => { if (!done) res(); } });
    setTimeout(() => { const i = $('#hgt', s.el); i && i.focus(); }, 250);
    s.el.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'ok') {
        const v = lIn($('#hgt', s.el).value);
        if (!v || v < 100 || v > 230) { toast(`Enter your height in ${lUnit()}`); return; }
        S.height = v; saveSettings();
      }
      done = true; s.close(); res();
    });
  });
}
function pickStepWorkoutGoal() {
  const s = sheet(`<h2>Steps that count as a workout</h2><p class="sub">On days you walk this much, the day counts as a workout and your streak continues. Your daily goal stays ${fmtN(S.stepGoal)}.</p>
    <div class="picker"><button class="pbtn" style="width:64px;height:64px" data-a="-" aria-label="Less">${ic('chevD')}</button><input class="pnum" id="swg" inputmode="numeric" style="width:170px;font-size:52px" value="${S.stepWorkoutGoal || 10000}" aria-label="Steps"><button class="pbtn" style="width:64px;height:64px" data-a="+" aria-label="More">${ic('chevU')}</button></div>
    <div class="presets">${[8000, 10000, 12000, 15000, 20000].map(g => `<button class="chip small" data-g="${g}">${fmtN(g)}</button>`).join('')}</div>
    <div class="btns two"><button class="btn" data-a="c">Cancel</button><button class="btn primary" data-a="ok">Save</button></div>`);
  const inp = $('#swg', s.el);
  s.el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.g) { inp.value = b.dataset.g; return; }
    const v = clamp(parseInt(inp.value, 10) || 10000, 2000, 60000);
    if (b.dataset.a === '+' || b.dataset.a === '-') { inp.value = clamp(v + (b.dataset.a === '+' ? 1000 : -1000), 2000, 60000); return; }
    if (b.dataset.a === 'c') return s.close();
    if (b.dataset.a === 'ok') { S.stepWorkoutGoal = v; saveSettings(); s.close(); rerenderKeepScroll(); toast(`${fmtN(v)} steps will count as a workout`); }
  });
}
function pickStepGoal() {
  const s = sheet(`<h2>Daily step goal</h2>
    <div class="picker"><button class="pbtn" style="width:64px;height:64px" data-a="-">${ic('chevD')}</button><input class="pnum" id="sg" inputmode="numeric" style="width:170px;font-size:52px" value="${S.stepGoal}"><button class="pbtn" style="width:64px;height:64px" data-a="+">${ic('chevU')}</button></div>
    <div class="presets">${[5000, 6000, 7500, 8000, 10000, 12000, 15000].map(g => `<button class="chip small" data-g="${g}">${fmtN(g)}</button>`).join('')}</div>
    <div class="btns two"><button class="btn" data-a="c">Cancel</button><button class="btn primary" data-a="ok">Set</button></div>`);
  const inp = $('#sg', s.el);
  s.el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.g) { inp.value = b.dataset.g; return; }
    const v = clamp(parseInt(inp.value, 10) || 8000, 1000, 50000);
    if (b.dataset.a === '+' || b.dataset.a === '-') { inp.value = clamp(v + (b.dataset.a === '+' ? 500 : -500), 1000, 50000); return; }
    if (b.dataset.a === 'c') return s.close();
    if (b.dataset.a === 'ok') { S.stepGoal = v; saveSettings(); if (P.Steps) P.Steps.setGoal({ goal: v }).catch(() => {}); s.close(); rerenderKeepScroll(); toast(`Goal set to ${fmtN(v)} steps`); }
  });
}
const SRING = 2 * Math.PI * 44;
function stepsCardHtml() {
  if (!STP.enabled) {
    return `<div class="steps-card off"><span class="qi">${ic('feet')}</span><div style="flex:1;min-width:0"><b>Count your steps</b><span>${isNative ? (STP.avail || !P.Steps ? 'Counts in the background all day with almost no battery use.' : 'This phone has no step sensor.') : 'Step counting works in the installed app.'}</span></div><button class="go" data-a="steps-on">Turn on</button></div>`;
  }
  return `<button class="steps-card" data-a="steps-go" id="stepsCard">
    <div class="sumr"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="trk" cx="50" cy="50" r="44"/><circle class="bar" id="stRing" cx="50" cy="50" r="44" stroke-dasharray="${SRING}" stroke-dashoffset="${SRING}"/></svg>
      <div class="sc">${ic('feet')}<b id="stN">0</b><span>of ${fmtN(S.stepGoal)}</span></div></div>
    <div class="sinfo"><div><b id="stKm">0</b><span>${S.unit === 'lb' ? 'miles' : 'km'}</span></div><div><b id="stKc">0</b><span>kcal</span></div><div><b id="stPc">0%</b><span>of goal</span></div><small id="stUp"></small></div>
  </button><div id="stWarn"></div>`;
}
function paintStepsCard() {
  const c = $('#stepsCard'); if (!c) return;
  const n = STP.today || stepsOn(dkey(new Date()));
  const pct = S.stepGoal ? n / S.stepGoal : 0;
  $('#stN', c).textContent = fmtN(n);
  $('#stRing', c).style.strokeDashoffset = (SRING * (1 - Math.min(1, pct))).toFixed(1);
  $('#stKm', c).textContent = trim1(S.unit === 'lb' ? stepsKm(n) / 1.609 : stepsKm(n));
  $('#stKc', c).textContent = fmtN(stepsKcal(n));
  $('#stPc', c).textContent = Math.round(pct * 100) + '%';
  c.classList.toggle('done', pct >= 1);
  const ago = STP.updated ? Math.round((Date.now() - STP.updated) / 60000) : null;
  $('#stUp', c).textContent = pct >= 1 ? 'Goal reached 🎉' : ago === null ? '' : ago < 1 ? 'Updated just now' : ago < 60 ? `Updated ${ago} min ago` : `Updated ${Math.floor(ago / 60)} h ago`;
  // Background readings held back: say so, and offer the fix.
  const w = $('#stWarn');
  if (w) w.innerHTML = !STP.batteryOk
    ? `<div class="mwarn stwarn">${ic('info')}<span><b>Battery saver can pause step counting</b> when ${APP_NAME} is closed, so steps may land on the wrong day. <button class="linkbtn" data-a="stepbat">Allow background use</button></span></div>`
    : (ago !== null && ago > 180 ? `<div class="mwarn stwarn">${ic('info')}<span>The phone hasn't saved steps for ${Math.floor(ago / 60)} h. The phone's sensor keeps counting, and the steps are added at the next reading. If this happens often, set ${APP_NAME}'s battery use to <b>Unrestricted</b>.</span></div>` : '');
}
setInterval(() => { if (appVisible && STP.enabled && currentTab === 'today' && !Run.cur) stepsRefresh(); }, 15000);

function stepStats(nDays) {
  const t = today0(); const arr = [];
  for (let i = nDays - 1; i >= 0; i--) { const d = addDays(t, -i); arr.push({ d, k: dkey(d), v: stepsOn(dkey(d)) }); }
  const withData = arr.filter(x => x.v > 0);
  const total = arr.reduce((a, x) => a + x.v, 0);
  const best = arr.reduce((a, x) => (x.v > a.v ? x : a), { v: 0 });
  let streak = 0; let d = new Date(t); if (stepsOn(dkey(d)) < S.stepGoal) d = addDays(d, -1);
  while (stepsOn(dkey(d)) >= S.stepGoal) { streak++; d = addDays(d, -1); }
  return { arr, total, avg: withData.length ? total / withData.length : 0, best, goalDays: arr.filter(x => x.v >= S.stepGoal).length, streak };
}
function stepBars(arr) {
  const W = 320, H = 150, L = 6, R = 6, T = 16, B = 18;
  const max = Math.max(S.stepGoal * 1.15, ...arr.map(x => x.v));
  const bw = (W - L - R) / arr.length;
  const Y = v => T + (1 - v / max) * (H - T - B);
  const gy = Y(S.stepGoal);
  const week = arr.length <= 7;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Steps per day">
    <line x1="${L}" x2="${W - R}" y1="${gy.toFixed(1)}" y2="${gy.toFixed(1)}" stroke="var(--accent)" stroke-width="1.2" stroke-dasharray="4 4" opacity=".8"/>
    ${arr.map((x, i) => {
      const h = Math.max(2, (H - T - B) - (Y(x.v) - T)); const x0 = L + i * bw + bw * 0.18; const w = bw * 0.64;
      const lbl = week ? WD[x.d.getDay()][0] : ((arr.length - 1 - i) % 5 === 0 ? `${x.d.getDate()}${x.d.getDate() <= 5 || i === 0 ? ' ' + MONTHS[x.d.getMonth()].slice(0, 3) : ''}` : '');
      return `<rect x="${x0.toFixed(1)}" y="${(H - B - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(4, w / 2).toFixed(1)}" fill="var(--accent)" opacity="${x.v >= S.stepGoal ? 1 : x.v ? .45 : .15}"/>
        ${lbl !== '' ? `<text class="lbl" x="${(x0 + w / 2).toFixed(1)}" y="${H - 4}" text-anchor="middle">${lbl}</text>` : ''}
        ${week && x.v ? `<text class="lbl" x="${(x0 + w / 2).toFixed(1)}" y="${(H - B - h - 4).toFixed(1)}" text-anchor="middle">${x.v >= 1000 ? trim1(x.v / 1000) + 'k' : x.v}</text>` : ''}`;
    }).join('')}
  </svg>`;
}
let stepsRange = 'week', prShowAll = false;

/* ---------- UI primitives ---------- */
const layer = $('#layer');
const backStack = []; // functions that close the top-most overlay

// Escape works like the phone's Back button: closes the top sheet or screen.
document.addEventListener('keydown', e => { if (e.key === 'Escape' && backStack.length) { e.preventDefault(); backStack[backStack.length - 1](); } });
function pushBack(fn) { backStack.push(fn); return () => { const i = backStack.lastIndexOf(fn); if (i >= 0) backStack.splice(i, 1); }; }
function handleBack() {
  if (backStack.length) { backStack[backStack.length - 1](); return; }
  // Back: current screen -> section root -> Today -> leave the app.
  if (isSettingsTab(currentTab)) { setMode(S.mode === 'money' ? 'money' : (S.mode || 'home')); return; }
  const d = destOf(currentTab), root = DESTS.find(x => x.id === d).root;
  if (currentTab !== root) { go(root); return; }
  if (d !== 'home') { setMode('home'); return; }
  if (P.App) P.App.minimizeApp ? P.App.minimizeApp().catch(() => P.App.exitApp()) : P.App.exitApp();
}

function toast(msg, { undo } = {}) {
  if (/could not|couldn|fail|wrong|error/i.test(msg)) { try { if (S.vibrate && P.Haptics) P.Haptics.notification({ type: 'ERROR' }); } catch (e) { /* ignore */ } }
  // A success message right after a failed save would be misleading, so it is dropped.
  if (Date.now() - (DB.failAt || 0) < 1500 && !/could not|couldn|fail|full|wrong|error/i.test(msg)) return;
  $$('.toast').forEach(t => t.remove());
  const t = el(`<div class="toast ${undo ? 'has-undo' : ''}" role="status">${esc(msg)}${undo ? '<button class="tundo">Undo</button>' : ''}</div>`);
  if (undo) $('.tundo', t).onclick = () => { t.remove(); undo(); };
  document.body.appendChild(t);
  setTimeout(() => t.remove(), undo ? 5000 : 2400);
}

function sheet(inner, { center = false, onClose } = {}) {
  const bd = el(`<div class="backdrop ${center ? 'center' : ''}"><div class="sheet">${center ? '' : '<div class="grab"></div>'}</div></div>`);
  const sh = $('.sheet', bd);
  if (typeof inner === 'string') sh.insertAdjacentHTML('beforeend', inner); else sh.appendChild(inner);
  let closed = false;
  const reduce = reduceMotion();
  const opener = document.activeElement;
  sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true'); sh.tabIndex = -1;
  const h2 = sh.querySelector('h2'); if (h2) { h2.id = h2.id || 'dlg' + Math.random().toString(36).slice(2, 8); sh.setAttribute('aria-labelledby', h2.id); }
  // Keep keyboard focus inside the sheet while it is open.
  bd.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const f = [...sh.querySelectorAll('button:not([disabled]), [href], input:not([disabled]):not([type=hidden]), select, textarea, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]')].filter(x => x.offsetParent !== null);
    if (!f.length) { e.preventDefault(); sh.focus(); return; }
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === sh)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  // Remember the control that opened the sheet; if the screen re-rendered, find its replacement by the same data attribute.
  const oKey = opener && opener.attributes ? [...opener.attributes].find(x => x.name.startsWith('data-')) : null;
  const oSel = oKey ? `[${oKey.name}${oKey.value ? `="${CSS.escape(oKey.value)}"` : ''}]` : null;
  const restore = () => setTimeout(() => { try { const t = opener && opener.isConnected ? opener : (oSel && document.querySelector(oSel)); const ae = document.activeElement; const idle = !ae || ae === document.body || !ae.isConnected || bd.contains(ae); if (idle && t && t.focus && !document.querySelector('.backdrop:not(.closing)')) t.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }, 120);
  const close = () => { if (closed) return; closed = true; unback(); onClose && onClose(); restore();
    if (reduce) { bd.remove(); return; } bd.classList.add('closing'); setTimeout(() => bd.remove(), 190); };
  const unback = pushBack(close);
  bd.addEventListener('click', e => { if (e.target === bd) close(); });
  // Drag the sheet down from its top to close it.
  if (!center) { let y0 = null, dy = 0;
    sh.addEventListener('touchstart', e => { if (sh.scrollTop > 0 || e.target.closest('input,textarea,select,.daygrid,.chartwrap,.x3d-stage')) { y0 = null; return; } y0 = e.touches[0].clientY; dy = 0; sh.style.transition = 'none'; }, { passive: true });
    sh.addEventListener('touchmove', e => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); if (dy > 0) sh.style.transform = `translateY(${dy}px)`; }, { passive: true });
    sh.addEventListener('touchend', () => { if (y0 == null) return; sh.style.transition = reduce ? '' : 'transform .32s cubic-bezier(.34,1.56,.64,1)'; if (dy > 110) close(); else { sh.style.transform = ''; setTimeout(() => { sh.style.transition = ''; }, 340); } y0 = null; }, { passive: true }); }
  layer.appendChild(bd);
  requestAnimationFrame(() => { if (!sh.contains(document.activeElement)) sh.focus({ preventScroll: true }); });
  return { el: sh, close };
}

function menu(title, items) {
  const s = sheet(`${title ? `<h2>${esc(title)}</h2>` : ''}<div></div>`);
  const box = s.el.lastElementChild;
  items.forEach(it => {
    const b = el(`<button class="menu-item ${it.danger ? 'danger' : ''}">${ic(it.icon)}<span>${esc(it.label)}</span></button>`);
    b.onclick = () => { s.close(); it.run(); };
    box.appendChild(b);
  });
}

function confirmBox(title, msg, buttons) {
  return new Promise(res => {
    const s = sheet(`<h2>${esc(title)}</h2>${msg ? `<p class="sub">${esc(msg)}</p>` : ''}<div class="btns"></div>`, { center: true, onClose: () => res(null) });
    const box = $('.btns', s.el);
    buttons.forEach(b => {
      const x = el(`<button class="btn ${b.cls || ''}">${esc(b.label)}</button>`);
      x.onclick = () => { res(b.value); s.close(); };
      box.appendChild(x);
    });
    // For destructive choices, the safe option (Cancel / Keep) gets focus first.
    if (buttons.some(b => b.cls === 'danger')) { const safe = [...box.children].find(x => x.classList.contains('ghost')); if (safe) requestAnimationFrame(() => safe.focus({ preventScroll: true })); }
  });
}

function promptText(title, { value = '', placeholder = '', suggestions = [], ok = 'Add', type = 'text', max = 40 } = {}) {
  return new Promise(res => {
    let done = false;
    const s = sheet(`<h2>${esc(title)}</h2>
      <input class="field ${type === 'password' || max > 40 ? 'body' : ''}" id="ptx" type="${type}" maxlength="${type === 'password' ? 64 : max}" placeholder="${esc(placeholder)}" value="${esc(value)}" style="margin:8px 0 12px" ${type === 'password' ? 'autocomplete="off"' : ''}>
      ${suggestions.length ? `<div class="presets" style="justify-content:flex-start">${suggestions.map(x => `<button class="chip small" data-s="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : ''}
      <div class="btns two"><button class="btn" data-a="c">Cancel</button><button class="btn primary" data-a="ok">${esc(ok)}</button></div>`, { onClose: () => { if (!done) res(null); } });
    const inp = $('#ptx', s.el);
    const finish = () => { const v = type === 'password' ? inp.value : inp.value.trim(); if (!v) { toast(type === 'password' ? 'Type the password' : 'Type a name first'); return; } done = true; s.close(); res(v); };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') finish(); });
    s.el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.s) { inp.value = b.dataset.s; return; }
      if (b.dataset.a === 'c') return s.close();
      if (b.dataset.a === 'ok') finish();
    });
    setTimeout(() => inp.focus(), 250);
  });
}

function pickDuration(title, sec, cb, { allowZero = false, presets = [10, 15, 20, 30, 45, 60, 90, 120, 180] } = {}) {
  let m = Math.floor(sec / 60), s = sec % 60;
  const sh = sheet(`<h2>${esc(title)}</h2>
    <div class="picker">
      <div class="pcol"><span class="lbl">MIN</span><button class="pbtn" data-a="m+">${ic('chevU')}</button><input class="pnum" id="pm" inputmode="numeric" maxlength="3"><button class="pbtn" data-a="m-">${ic('chevD')}</button></div>
      <div class="pcolon">:</div>
      <div class="pcol"><span class="lbl">SEC</span><button class="pbtn" data-a="s+">${ic('chevU')}</button><input class="pnum" id="ps" inputmode="numeric" maxlength="2"><button class="pbtn" data-a="s-">${ic('chevD')}</button></div>
    </div>
    <div class="presets">${presets.map(p => `<button class="chip small" data-p="${p}">${p >= 600 ? fmtMins(p) : fmtShort(p)}</button>`).join('')}</div>
    <div class="btns two"><button class="btn" data-a="cancel">Cancel</button><button class="btn primary" data-a="ok">Set</button></div>`);
  const pm = $('#pm', sh.el), ps = $('#ps', sh.el);
  const paint = () => { pm.value = m; ps.value = pad(s); $$('[data-p]', sh.el).forEach(b => b.classList.toggle('on', +b.dataset.p === m * 60 + s)); };
  const read = () => { m = clamp(parseInt(pm.value, 10) || 0, 0, 999); s = clamp(parseInt(ps.value, 10) || 0, 0, 59); };
  pm.onchange = () => { read(); paint(); }; ps.onchange = () => { read(); paint(); };
  pm.onfocus = () => pm.select(); ps.onfocus = () => ps.select();
  const step = a => {
    read();
    if (a === 'm+') m = Math.min(999, m + 1);
    if (a === 'm-') m = Math.max(0, m - 1);
    if (a === 's+') { s += 5; if (s >= 60) { s -= 60; m++; } }
    if (a === 's-') { if (s >= 5) s -= 5; else if (m > 0) { m--; s = 55 + s; } else s = 0; }
    paint();
  };
  sh.el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.p) { m = Math.floor(b.dataset.p / 60); s = b.dataset.p % 60; paint(); return; }
    const a = b.dataset.a;
    if (a === 'cancel') return sh.close();
    if (a === 'ok') { read(); const v = m * 60 + s; if (!allowZero && v < 1) { toast('Set at least 1 second'); return; } sh.close(); cb(v); return; }
    if (a) step(a);
  });
  paint();
}

function pickNumber(title, n, cb, { min = 1, max = 99, presets = [1, 2, 3, 4, 5, 6, 8, 10, 12] } = {}) {
  const sh = sheet(`<h2>${esc(title)}</h2>
    <div class="picker">
      <button class="pbtn" style="width:64px;height:64px" data-a="-">${ic('chevD')}</button>
      <input class="pnum" id="pn" inputmode="numeric" maxlength="3" style="width:140px">
      <button class="pbtn" style="width:64px;height:64px" data-a="+">${ic('chevU')}</button>
    </div>
    <div class="presets">${presets.map(p => `<button class="chip small" data-p="${p}">${p}</button>`).join('')}</div>
    <div class="btns two"><button class="btn" data-a="cancel">Cancel</button><button class="btn primary" data-a="ok">Set</button></div>`);
  const pn = $('#pn', sh.el);
  const paint = () => { pn.value = n; $$('[data-p]', sh.el).forEach(b => b.classList.toggle('on', +b.dataset.p === n)); };
  const read = () => { n = clamp(parseInt(pn.value, 10) || min, min, max); };
  pn.onchange = () => { read(); paint(); }; pn.onfocus = () => pn.select();
  sh.el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.p) { n = +b.dataset.p; paint(); return; }
    const a = b.dataset.a;
    if (a === 'cancel') return sh.close();
    if (a === 'ok') { read(); sh.close(); cb(n); return; }
    read(); n = clamp(n + (a === '+' ? 1 : -1), min, max); paint();
  });
  paint();
}

function quickRestSheet() {
  const s = sheet(`<h2>Rest timer</h2><p class="sub">Starts right away. The screen closes by itself when rest is over.</p>
    <div class="presets">${[30, 45, 60, 90, 120, 150, 180, 240].map(x => `<button class="chip" data-s="${x}">${fmtShort(x)}</button>`).join('')}</div>`);
  s.el.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; s.close(); startRest(+b.dataset.s); });
}
function startRest(sec) {
  startTimer(mk({ id: 'quick', name: `Rest ${fmtShort(sec)}`, prepare: 0, color: PHASE.cyclerest, sets: [{ id: 's', intervals: [iv('Rest', 'rest', sec)], rounds: 1 }], cycles: 1, noLog: true }), { autostart: true });
}

/* ---------- illustrations & quotes ---------- */
const QUOTES = {
  train: [
    'Strong is built one rep at a time.',
    'Show up. Even on the days you don’t feel like it.',
    'The only bad workout is the one you skipped.',
    'Small steps every day add up to big changes.',
    'Discipline is choosing what you want most over what you want now.',
    'Be stronger than your excuses.',
    'Today’s effort is tomorrow’s strength.',
    'One more rep. One more round. One more day.',
    'Consistency beats intensity.',
    'Sweat now, shine later.',
    'You don’t have to be extreme, just consistent.',
    'Your only competition is who you were yesterday.',
    'Make your body the strongest thing you own.',
    'Start where you are. Use what you have. Do what you can.',
  ],
  rest: [
    'Rest is part of the plan.',
    'Muscles grow while you recover.',
    'Recharge today, return stronger tomorrow.',
    'Sleep, eat well, come back hungry.',
    'Slow down today so you can speed up tomorrow.',
  ],
  progress: [
    'Progress, not perfection.',
    'Fall in love with the process.',
    'The summit is reached one step at a time.',
    'Look how far you’ve come.',
    'Every session is a vote for the person you want to be.',
  ],
  done: [
    'Done. That’s how strong people are made.',
    'Another one in the bank.',
    'You showed up. That’s the win.',
    'Proud of that one. Recover well.',
    'Future you says thank you.',
  ],
};
const dayIndex = (n, salt = 0) => { const d = today0(); const doy = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5); return (doy + salt) % n; };
// Random quote each time, never the same one twice in a row.
const lastQuote = {};
const pickQuote = set => { const list = QUOTES[set] || QUOTES.train; let q; for (let i = 0; i < 5; i++) { q = list[Math.floor(Math.random() * list.length)]; if (q !== lastQuote[set]) break; } lastQuote[set] = q; return q; };
// Tap any quote card for a new one.
document.addEventListener('click', e => { const f = e.target.closest && e.target.closest('figure.art'); if (!f) return; const q = f.querySelector('q'); if (q) { q.style.opacity = 0; setTimeout(() => { q.textContent = pickQuote(f.dataset.set || 'train'); q.style.opacity = 1; const fg = f.querySelector('.artfig'); if (fg && typeof Moves !== 'undefined') { fg.innerHTML = Moves.svgFor(pickMove(f.dataset.set || 'train'), { cls: 'artmv' }); Moves.mount(fg); }
  if (photosOn()) { const p = pickPhoto(f.dataset.set || 'train'); const old = f.querySelector('.artph'); if (p) { const tmp = document.createElement('div'); tmp.innerHTML = photoHtml(p); const img = tmp.firstChild, cred = tmp.lastChild; img.classList.add('incoming'); f.insertBefore(img, f.querySelector('figcaption')); img.addEventListener('load', () => { img.classList.remove('incoming'); if (old) { old.remove(); } const oc = f.querySelector('.artcred'); oc && oc.remove(); f.insertBefore(cred, f.querySelector('figcaption')); }, { once: true }); } } }, 150); } });

// Original vector scenes drawn in code. They use the accent colour, so they follow the theme picker.
const ART = {
  summit: g => `<defs><linearGradient id="s${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0A1622"/><stop offset="1" stop-color="#1B3446"/></linearGradient></defs>
    <rect width="400" height="180" fill="url(#s${g})"/>
    <circle cx="318" cy="64" r="30" fill="var(--accent)" opacity=".9"/><circle cx="318" cy="64" r="46" fill="var(--accent)" opacity=".12"/>
    ${[[40, 30], [120, 18], [210, 40], [372, 22], [262, 14], [160, 52]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4" fill="#fff" opacity=".7"/>`).join('')}
    <path d="M150 180 L260 70 L300 108 L335 82 L400 140 L400 180 Z" fill="#15222E"/>
    <path d="M248 82 L260 70 L272 82 L264 80 L258 86 Z" fill="#E9F1F6" opacity=".9"/>
    <path d="M260 70 L260 44" stroke="#E9F1F6" stroke-width="2"/><path d="M260 44 L278 50 L260 56 Z" fill="var(--accent)"/>
    <path d="M0 180 L0 120 L60 92 L118 128 L170 104 L240 150 L300 132 L400 170 L400 180 Z" fill="#0C141C"/>`,
  runner: g => `<defs><linearGradient id="r${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#170E2A"/><stop offset=".75" stop-color="#3A1C3D"/><stop offset="1" stop-color="#4A2440"/></linearGradient></defs>
    <rect width="400" height="180" fill="url(#r${g})"/>
    <circle cx="300" cy="132" r="58" fill="var(--accent)" opacity=".9"/><circle cx="300" cy="132" r="80" fill="var(--accent)" opacity=".1"/>
    <rect y="132" width="400" height="48" fill="#120A1C"/>
    <path d="M230 180 L292 132 L308 132 L370 180 Z" fill="#1E1229"/><path d="M299 180 L300 136" stroke="var(--accent)" stroke-width="2" stroke-dasharray="6 7" opacity=".7"/>
    <g stroke="#0B0612" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none">
      <circle cx="290" cy="76" r="8" fill="#0B0612" stroke="none"/>
      <path d="M287 87 L281 108"/><path d="M286 92 L298 100 L306 94"/><path d="M286 92 L274 98 L268 108"/>
      <path d="M281 108 L294 118 L292 132"/><path d="M281 108 L270 120 L258 118"/></g>`,
  barbell: g => `<defs><radialGradient id="b${g}" cx=".75" cy=".3" r=".9"><stop offset="0" stop-color="var(--accent)" stop-opacity=".45"/><stop offset=".55" stop-color="#121821" stop-opacity="1"/><stop offset="1" stop-color="#0B0E13"/></radialGradient></defs>
    <rect width="400" height="180" fill="url(#b${g})"/>
    ${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${200 + i * 40} 0 L${120 + i * 40} 180" stroke="#fff" stroke-opacity=".035" stroke-width="16"/>`).join('')}
    <g transform="rotate(-8 290 100)">
      <rect x="170" y="96" width="240" height="7" rx="3.5" fill="#C9D2DB"/>
      <rect x="208" y="58" width="16" height="84" rx="4" fill="var(--accent)"/><rect x="226" y="68" width="12" height="64" rx="4" fill="#E9EEF2"/><rect x="198" y="90" width="10" height="20" rx="2" fill="#9AA6B2"/>
      <rect x="352" y="58" width="16" height="84" rx="4" fill="var(--accent)"/><rect x="338" y="68" width="12" height="64" rx="4" fill="#E9EEF2"/><rect x="368" y="90" width="10" height="20" rx="2" fill="#9AA6B2"/>
    </g>`,
  rings: g => `<defs><linearGradient id="g${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0B1118"/><stop offset="1" stop-color="#16202B"/></linearGradient></defs>
    <rect width="400" height="180" fill="url(#g${g})"/>
    ${[78, 60, 44, 30, 18].map((r, i) => `<circle cx="310" cy="90" r="${r}" fill="none" stroke="var(--accent)" stroke-width="${i === 0 ? 3 : 2}" opacity="${0.25 + i * 0.17}" ${i % 2 ? '' : `stroke-dasharray="${r * 4.2} ${r * 2}"`} transform="rotate(${i * 50 - 90} 310 90)"/>`).join('')}
    <circle cx="310" cy="90" r="7" fill="var(--accent)"/>
    ${[[214, 36], [380, 160], [236, 150], [390, 28], [180, 96]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="var(--accent)" opacity=".55"/>`).join('')}`,
  stairs: g => `<defs><linearGradient id="t${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0D1A1F"/><stop offset="1" stop-color="#173039"/></linearGradient></defs>
    <rect width="400" height="180" fill="url(#t${g})"/>
    <circle cx="352" cy="52" r="40" fill="var(--accent)" opacity=".12"/>
    ${[0, 1, 2, 3, 4].map(i => `<rect x="${196 + i * 38}" y="${150 - i * 20}" width="${210 - i * 38}" height="${40 + i * 20}" fill="#0A1418" opacity="${1 - i * .1}"/><rect x="${196 + i * 38}" y="${150 - i * 20}" width="38" height="3" fill="var(--accent)" opacity="${.35 + i * .15}"/>`).join('')}
    <path d="M384 70 L384 34" stroke="#E9F1F6" stroke-width="2.5"/><path d="M384 34 L398 40 L384 46 Z" fill="var(--accent)"/>
    <g stroke="#E9F1F6" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"><circle cx="356" cy="40" r="5.5" fill="#E9F1F6" stroke="none"/><path d="M355 48 L352 60 L346 70"/><path d="M352 60 L360 70"/><path d="M354 52 L366 44"/><path d="M354 52 L344 56"/></g>`,
  night: g => `<defs><linearGradient id="n${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#060A16"/><stop offset="1" stop-color="#18213F"/></linearGradient></defs>
    <rect width="400" height="180" fill="url(#n${g})"/>
    ${[[30, 20], [90, 50], [150, 18], [200, 70], [250, 30], [370, 60], [330, 14], [120, 90], [60, 110], [390, 110]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.2 : 1.8}" fill="#fff" opacity="${i % 2 ? .5 : .85}"/>`).join('')}
    <circle cx="306" cy="66" r="30" fill="#F4F1E6"/><circle cx="320" cy="56" r="27" fill="#0B1022"/>
    <circle cx="306" cy="66" r="52" fill="var(--accent)" opacity=".08"/>
    <path d="M0 180 L0 140 C70 116 120 150 200 132 C270 116 330 140 400 124 L400 180 Z" fill="#0A1020"/>
    <path d="M0 180 L0 160 C90 146 170 170 260 156 C320 148 360 160 400 152 L400 180 Z" fill="#070B17"/>`,
};
let artSeq = 0;
// Quote cards: a bright colour card with the anatomy figure doing a random move. Tap for a new quote and move.
const ART_MOVES = {
  train: ['Jumping Jacks', 'Squat Jumps', 'Kettlebell Swing', 'Push-ups', 'Burpee', 'Mountain Climbers', 'Dumbbell Thruster', 'Box Jump', 'High Knees', 'Walking Lunge', 'Dumbbell Curl', 'Lateral Raise'],
  rest: ['Y:catcow', 'Y:child', 'Y:downdog', 'Y:warrior2', 'Y:triangle', 'Y:butterfly', 'Y:cobra', 'Y:mountain'],
  progress: ['Deadlift', 'Bench Press', 'Pull-ups', 'Overhead Press', 'Barbell Row', 'Squat', 'Hip Thrust'],
  done: ['Y:mountain', 'Arm Circles', 'Y:warrior2', 'Jumping Jacks', 'Y:chair'],
  money: ['Y:mountain', 'Walking Lunge', 'Step-Up', 'Y:warrior2', 'Farmer Carry'],
  life: ['Y:mountain', 'Y:warrior2', 'Jumping Jacks', 'Y:triangle', 'Walking Lunge', 'Arm Circles', 'Y:chair', 'High Knees'],
};
const pickMove = set => { const l = ART_MOVES[set] || ART_MOVES.train; return l[Math.floor(Math.random() * l.length)]; };
// Free photos from Unsplash (Unsplash License: free to use, no permission needed). Loaded on the phone when online and kept in
// the cache; if the phone is offline, a photo fails, or photos are turned off in Settings, the animated figure shows instead.
const ART_PHOTOS = {
  train: [['1517836357463-d25dfeac3438', 'Victor Freitas'], ['1541534741688-6078c6bfb5c5', 'John Arano'], ['1599058917212-d750089bc07e', 'Karsten Winegeart'], ['1583454110551-21f2fa2afe61', 'Anastase Maragos'], ['1517130038641-a774d04afb3c', 'Geert Pieters'], ['1536922246289-88c42f957773', 'Meghan Holmes'], ['1549476464-37392f717541', 'John Fornander'], ['1486218119243-13883505764c', 'Jenny Hill'], ['1518214598173-1666bc921d66', 'Jeremy Lapak'], ['1581889470536-467bdbe30cd0', 'Isaac Wendland']],
  rest: [['1552196563-55cd4e45efb3', 'Dane Wetton'], ['1552196527-bffef41ef674', 'Dane Wetton'], ['1607914660217-754fdd90041d', 'Luemen Rutkowski'], ['1518611012118-696072aa579a', 'bruce mars'], ['1602520628350-fbf9db1f02ae', 'Dex Ezekiel'], ['1588286840104-8957b019727f', 'Dylan Gillis'], ['1531353826977-0941b4779a1c', 'Greg Pappas'], ['1520206183501-b80df61043c2', 'bruce mars']],
  progress: [['1519834785169-98be25ec3f84', 'Ian Stauffer'], ['1456694441711-af0ab2d64c96', 'Samuel Clara'], ['1491555103944-7c647fd857e6', 'Joshua Earle'], ['1605388218317-0469d5836d17', 'Marc Wieland'], ['1573335553610-a871dfd95bf5', 'Frederik Löwer'], ['1497561813398-8fcc7a37b567', 'Benjamin Davies'], ['1589887305888-6254d60b5308', 'Mark König']],
  done: [['1551892589-865f69869476', 'Guille Álvarez'], ['1499209974431-9dddcece7f88', 'Zac Durant'], ['1497292682820-42687987a662', 'Nicholas Sampson'], ['1515191107209-c28698631303', 'Miguel Bruna'], ['1604419688742-6ded8cb99b71', 'Katie McBroom'], ['1629721671030-a83edbb11211', 'Afif Ramdhasuma']],
  money: [['1579621970795-87facc2f976d', 'micheile henderson'], ['1579621970588-a35d0e7ab9b6', 'micheile henderson'], ['1579621970563-ebec7560ff3e', 'micheile henderson'], ['1633158829585-23ba8f7c8caf', 'Towfiqu barbhuiya'], ['1607863680198-23d4b2565df0', 'Andre Taissin'], ['1604594849809-dfedbc827105', 'Mathieu Stern'], ['1459257831348-f0cdd359235f', 'Fabian Blank']],
  life: [['1497032628192-86f99bcd76bc', 'ian dooley'], ['1518655048521-f130df041f66', 'Leone Venter'], ['1533090161767-e6ffed986c88', 'Samantha Gades'], ['1542435503-956c469947f6', 'Jess Bailey'], ['1517971129774-8a2b38fa128e', 'Hannah Olinger'], ['1514369118554-e20d93546b30', 'Kyle Gregory Devaras'], ['1453928582365-b6ad33cbcf64', 'Lauren Mancke'], ['1759960034642-6fbdef7fb9e6', 'Aleksey Cherenkevich']],
};
const photoUrl = id => `https://images.unsplash.com/photo-${id}?w=900&q=70&auto=format&fit=crop`;
const photosOn = () => S.artPhotos !== false && navigator.onLine !== false;
const photoBad = new Set(); // photos that failed this session, so they are not tried again
const lastPhoto = {};
function pickPhoto(set) {
  const l = (ART_PHOTOS[set] || ART_PHOTOS.train).filter(p => !photoBad.has(p[0]));
  if (!l.length) return null;
  let p; for (let i = 0; i < 4; i++) { p = l[Math.floor(Math.random() * l.length)]; if (p[0] !== lastPhoto[set] || l.length === 1) break; }
  lastPhoto[set] = p[0]; return p;
}
const photoHtml = p => p ? `<img class="artph" alt="" src="${photoUrl(p[0])}" data-ph="${p[0]}" decoding="async" referrerpolicy="no-referrer" draggable="false"><span class="artcred">Photo: ${esc(p[1])} · Unsplash</span>` : '';
function artCard(scene, quote, { small = false, tag = '' } = {}) {
  const set = Object.keys(QUOTES).find(k => QUOTES[k].includes(quote)) || 'train';
  const ph = null; // 7.9: one calm card style, no photos
  return `<figure class="art art2 ${small ? 'small' : ''} art-${set}" data-set="${set}"><span class="artblob"></span><span class="artfig">${Moves.svgFor(pickMove(set), { cls: 'artmv' })}</span>${photoHtml(ph)}
    <figcaption>${tag ? `<span class="tag">${esc(tag)}</span>` : ''}<q>${esc(quote)}</q><small class="arthint">Tap for another</small></figcaption></figure>`;
}
// Photo loaded: fade it in over the figure. Failed: forget it and keep the figure.
document.addEventListener('load', e => { const t = e.target; if (t && t.classList && t.classList.contains('artph')) t.closest('figure').classList.add('hasph'); }, true);
document.addEventListener('error', e => { const t = e.target; if (t && t.classList && t.classList.contains('artph')) { photoBad.add(t.dataset.ph); const f = t.closest('figure'); const incoming = t.classList.contains('incoming'); t.remove(); if (f && !incoming) { f.classList.remove('hasph'); const c = f.querySelector('.artcred'); c && c.remove(); } } }, true);
// Start the figure animation on quote cards whenever they appear on screen.
new MutationObserver(ms => { if (ms.some(m => m.addedNodes.length)) $$('figure.art2 svg[data-mv]').forEach(s2 => { if (!s2.__mv) Moves.animate(s2); }); }).observe(document.body, { childList: true, subtree: true });
const TRAIN_SCENES = ['summit', 'runner', 'barbell', 'rings', 'stairs'];

/* ---------- tabs / views ---------- */
let currentTab = 'today';
let timersSeg = 'wk';
const view = $('#view');
const TABS = [
  { id: 'today', label: 'Today', icon: 'home' },
  { id: 'timers', label: 'Workout', icon: 'dumbbell' },
  { id: 'calendar', label: 'Calendar', icon: 'calendar' },
  { id: 'progress', label: 'Progress', icon: 'chart' },
  { id: 'settings', label: 'Settings', icon: 'gear' },
];
const MTABS = [
  { id: 'm-home', label: 'Overview', icon: 'wallet' },
  { id: 'm-txns', label: 'Spends', icon: 'list2' },
  { id: 'm-budget', label: 'Budget & bills', icon: 'target' },
  { id: 'm-insights', label: 'Insights', icon: 'pie' },
  { id: 'm-settings', label: 'Settings', icon: 'gear' },
];
const LTABS = [
  { id: 'l-home', label: 'Today', icon: 'leaf' },
  { id: 'l-notes', label: 'Notes', icon: 'note' },
  { id: 'l-tasks', label: 'Tasks', icon: 'check' },
  { id: 'l-clock', label: 'Clock', icon: 'clock' },
];
const moneyMode = () => S.mode === 'money';
const lifeMode = () => S.mode === 'life';
const homeMode = () => S.mode === 'home';
/* ===== Prism Flow shell: four fixed destinations (Today, Fitness, Money, Life) =====
   The dock never changes. Each destination has its own secondary tabs and remembers its last screen and scroll. */
const DESTS = [
  { id: 'home', label: 'Today', icon: 'home', root: 'home' },
  { id: 'muscle', label: 'Fitness', icon: 'dumbbell', root: 'today' },
  { id: 'money', label: 'Money', icon: 'wallet', root: 'm-home' },
  { id: 'life', label: 'Life', icon: 'leaf', root: 'l-home' },
];
// RepRise: Home, Exercises, [Start], Progress, Profile. Every older gym screen stays reachable from Home's tabs.
if (VY) DESTS.splice(0, DESTS.length, { id: 'home', label: 'Home', icon: 'home', root: 'home' }, { id: 'money', label: 'Money', icon: 'wallet', root: 'm-home' },
  { id: 'life', label: 'Life', icon: 'leaf', root: 'l-home' }, { id: 'me', label: 'Profile', icon: 'user', root: 'settings' });
if (GYM) DESTS.splice(0, DESTS.length, { id: 'gh', label: 'Home', icon: 'home', root: 'g-home' }, { id: 'gx', label: 'Exercises', icon: 'cube', root: 'g-lib' },
  { id: 'gp', label: 'Progress', icon: 'chart', root: 'progress' }, { id: 'gs', label: 'Profile', icon: 'user', root: 'settings' });
// Modules: switch whole sections off in Settings. Nothing is deleted; they come back when switched on.
const modOn = x => { const id = typeof x === 'string' ? x : x.id; if (GYM) return id !== 'money' && id !== 'life'; if (VY && id === 'muscle') return false; return id === 'home' || id === 'me' || S['mod_' + id] !== false; };
const CTX = {
  muscle: [['today', 'Overview'], ['timers', 'Train'], ['calendar', 'Calendar'], ['progress', 'Progress']],
  money: [['m-home', 'Overview'], ['m-txns', 'Spends'], ['m-budget', 'Budget'], ['m-insights', 'Insights']],
  life: [['l-home', 'Overview'], ['l-notes', 'Notes'], ['l-tasks', 'Tasks'], ['l-clock', 'Clock']],
};
if (GYM) CTX.gh = [['g-home', 'Today'], ['timers', 'Workouts'], ['calendar', 'Calendar'], ['today', 'Health']];
const destOf = t => GYM ? (t === 'g-lib' ? 'gx' : t === 'progress' ? 'gp' : (t === 'settings' || t === 'm-settings') ? 'gs' : 'gh') : (t === 'home' ? 'home' : t.startsWith('m-') ? 'money' : t.startsWith('l-') ? 'life' : t === 'settings' ? (VY ? 'me' : S.mode || 'muscle') : 'muscle');
const isSettingsTab = t => t === 'settings' || t === 'm-settings';
const scrollMem = {};
function renderTabs() {
  const d = isSettingsTab(currentTab) && !GYM && !(VY && currentTab === 'settings') ? '' : destOf(currentTab);
  const DD = DESTS.filter(modOn); const half = Math.ceil(DD.length / 2);
  $('#tabs').innerHTML = `<div class="dock n${DD.length}" role="tablist" aria-label="Main sections">${DD.map((x, i) => `${i === half ? (GYM ? `<button class="dkplus dkgo" data-gstart aria-label="Start today's workout">${ic('play')}</button>` : `<button class="dkplus" data-plus aria-label="Add something">${ic('plus')}</button>`) : ''}<button class="dk ${x.id === d ? 'on' : ''}" data-dest="${x.id}" role="tab" aria-selected="${x.id === d}"><span class="dki">${ic(x.icon)}</span><span class="dkl">${x.label}</span></button>`).join('')}<span class="dkpill" aria-hidden="true"></span></div>`;
  const ctx = $('#ctx'), list = !isSettingsTab(currentTab) && CTX[destOf(currentTab)];
  if (ctx) {
    ctx.hidden = !list;
    ctx.innerHTML = list ? `<div class="ctabs" role="tablist" aria-label="${esc((DESTS.find(x => x.id === destOf(currentTab)) || { label: APP_NAME }).label)} sections">${list.map(([id, n]) => `<button class="ct ${id === currentTab ? 'on' : ''}" data-tab="${id}" role="tab" aria-selected="${id === currentTab}">${n}</button>`).join('')}</div>` : '';
  }
  try { $$('[data-mb="settings"]', modebar).forEach(b => b.classList.toggle('on', isSettingsTab(currentTab))); } catch (e) { /* header not built yet */ }
  paintCtxAct();
  requestAnimationFrame(placeDockPill);
}
// The active pill slides to the chosen destination (transform only).
function placeDockPill() {
  const dock = $('#tabs .dock'); if (!dock) return;
  const on = $('.dk.on', dock), pill = $('.dkpill', dock);
  if (!on) { pill.style.opacity = 0; return; }
  pill.style.opacity = 1; pill.style.width = on.offsetWidth + 'px'; pill.style.transform = `translateX(${on.offsetLeft}px)`;
  const ct = $('#ctx .ct.on'); if (ct) ct.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
addEventListener('resize', () => placeDockPill());
// Context action above the dock: Resume an unfinished workout first, otherwise the main action of the section.
function paintCtxAct() {
  const box = $('#ctxact'); if (!box) return;
  const draft = DB.get('gymdraft', null), cs = DB.get('coachsession', null);
  const inPlayer = !!document.querySelector('#layer > .screen');
  const d = isSettingsTab(currentTab) ? '' : destOf(currentTab);
  let html = '';
  if ((draft || cs) && !inPlayer) html = `<button class="sessbar" data-ca="resume">${ic('dumbbell')}<span><b>Workout in progress</b><small>${esc((cs && cs.w && cs.w.name) || (draft && draft.title) || 'Gym workout')}</small></span><span class="sessgo">Resume</span></button>`;
  box.innerHTML = html; box.hidden = !html;
  document.body.classList.toggle('has-ctxact', !!html);
}
// Refresh the Resume banner when a player or editor screen opens or closes.
new MutationObserver(() => { clearTimeout(paintCtxAct._t); paintCtxAct._t = setTimeout(paintCtxAct, 60); }).observe($('#layer'), { childList: true });
const M_SETUP = () => { try { return !!Money.widgetData().money; } catch (e) { return false; } };
$('#tabs').addEventListener('click', e => {
  if (e.target.closest('[data-plus]')) { tap('MEDIUM'); return plusSheet(); }
  if (e.target.closest('[data-gstart]')) { tap('MEDIUM'); return Rep.start(); }
  const b = e.target.closest('[data-dest]'); if (!b) return; tap();
  const d = b.dataset.dest, cur = isSettingsTab(currentTab) && !GYM ? '' : destOf(currentTab);
  const root = DESTS.find(x => x.id === d).root;
  if (GYM && d !== cur) { scrollMem[currentTab] = view.scrollTop; return go(root); }
  // Tapping the active destination returns to its root (filters kept); another destination restores its last screen.
  if (d === cur) { if (currentTab !== root) go(root); else view.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' }); return; }
  scrollMem[currentTab] = view.scrollTop;
  setMode(d);
});
document.addEventListener('click', e => {
  const c = e.target.closest && e.target.closest('#ctxact [data-ca]'); if (!c) return; tap();
  const k = c.dataset.ca;
  if (k === 'resume') { if (DB.get('coachsession', null)) return Coach.offerResume(); return openGym({}); }
  if (k === 'start') return openStartSheet();
  if (k === 'money') return Money.quickAdd();
  if (k === 'life') return Life.quickAdd();
});
// Secondary tabs (Overview / Train / …)
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#ctx [data-tab]'); if (b) { tap(); go(b.dataset.tab); } });
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.btn.primary, .nu-go, .cplay, .qopt, .tring, .sgrid button')) tap(); }, true);
function tap(style = 'LIGHT') { if (!S.vibrate) return; try { if (P.Haptics) P.Haptics.impact({ style }); } catch (e) { /* ignore */ } }
const modeOfTab = t => (t === 'home' ? 'home' : t.startsWith('m-') ? 'money' : t.startsWith('l-') ? 'life' : 'muscle');
const TAB_ORDER = ['home', 'today', 'timers', 'workout', 'calendar', 'progress', 'm-home', 'm-txns', 'm-budget', 'm-insights', 'l-home', 'l-notes', 'l-tasks', 'l-clock'];
function enterAnim(dir) { view.dataset.dir = dir; view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter'); }
function go(tab) {
  // Money screens always pass through the Money lock.
  if (tab.startsWith('m-') && tab !== 'm-settings' && S.mode !== 'money') return Money.openMoney(tab.slice(2));
  if (!isSettingsTab(tab)) {
    S.lastTabs = Object.assign({}, S.lastTabs, { [modeOfTab(tab)]: tab });
    const m = modeOfTab(tab); if (S.mode !== m) { S.mode = m; paintModebar(); }
    saveSettings();
  }
  const sameDest = destOf(currentTab) === destOf(tab);
  const a = TAB_ORDER.indexOf(currentTab), b = TAB_ORDER.indexOf(tab);
  currentTab = tab; renderTabs(); render(); view.scrollTop = 0;
  enterAnim(!sameDest ? 'mode' : a < 0 || b < 0 || a === b ? 'up' : 'tab');
}
function render() {
  if (GYM && currentTab.startsWith('g-')) return Rep.render(currentTab);
  // Vyora 9: fitness screens aren't part of the app any more; anything that still points there lands on Home.
  if (VY && ['today', 'timers', 'calendar', 'progress'].includes(currentTab)) currentTab = 'home';
  if (currentTab === 'home') return VY && typeof Vy !== 'undefined' ? Vy.home() : viewHome();
  if (currentTab.startsWith('m-')) return Money.renderTab(currentTab.slice(2));
  if (currentTab.startsWith('l-')) return Life.renderTab(currentTab.slice(2));
  ({ today: viewToday, timers: viewTimers, calendar: viewCalendar, progress: viewProgress, settings: viewSettings })[currentTab]();
  if (GYM && typeof Rep !== 'undefined') Rep.after(currentTab);
}
// Page header: brand on the left, search and profile/settings on the right. (Kept as "modebar" for older code.)
const modebar = el(`<header id="modebar" class="phead">${GYM ? '<span class="brand rr" aria-label="RepRise"><img src="brand/reprise-mark.png" alt="" width="26" height="26">RepRise</span>' : `<span class="brand vy" aria-label="${APP_NAME}"><i class="vymark" aria-hidden="true"></i>Vyora</span>`}<div class="ph-r"><button class="mbtn" data-mb="search" aria-label="Search">${ic('search')}</button><button class="mbtn" data-mb="settings" aria-label="Settings">${ic('gear')}</button></div></header>`);
$('#app').insertBefore(modebar, $('#view'));
$('#app').insertBefore(el('<nav id="ctx" aria-label="Sections"></nav>'), $('#view'));
$('#app').insertBefore(el('<div id="ctxact" hidden></div>'), $('#tabs'));
// Private screens (locked Money, journal, documents) are hidden in recent apps and can't be screenshotted.
function updateSecure() { try { const on = (S.mode === 'money' && Money.lockOn()) || !!document.querySelector('#layer .secure-screen'); if (P.AppLock && P.AppLock.setSecure) P.AppLock.setSecure({ on }); } catch (e) { /* ignore */ } }
function paintModebar() { applyTheme(); updateSecure(); }
function placeModePill() { placeDockPill(); }
async function setMode(mode, quiet) {
  if (!modOn(mode)) mode = 'home';
  const lt = S.lastTabs || {};
  if (mode === 'money') {
    const ok = await Money.openMoney(lt.money ? lt.money.slice(2) : undefined);
    if (ok && scrollMem[currentTab]) view.scrollTop = scrollMem[currentTab];
    if (ok) enterAnim('mode');
    return ok;
  }
  if (VY && mode === 'me') { currentTab = 'settings'; renderTabs(); paintModebar(); if (!quiet) { render(); view.scrollTop = 0; enterAnim('mode'); } return; }
  if (VY && mode === 'muscle') mode = 'home';
  S.mode = mode; saveSettings();
  currentTab = mode === 'home' ? 'home' : mode === 'life' ? (lt.life || 'l-home') : quiet ? 'today' : (lt.muscle || 'today');
  renderTabs(); paintModebar();
  if (!quiet) { render(); view.scrollTop = scrollMem[currentTab] || 0; enterAnim('mode'); }
}
modebar.addEventListener('click', e => {
  const mb = e.target.closest('[data-mb]'); if (!mb) return; tap();
  if (mb.dataset.mb === 'search') return openSearch();
  scrollMem[currentTab] = view.scrollTop;
  // Money keeps its own settings (budget, lock, categories); everything else uses app settings.
  if (moneyMode()) return go('m-settings');
  return go('settings');
});

/* ---------- Today (unified summary) ---------- */
function viewHome() {
  const st = computeStats(); const now = new Date(); const h = now.getHours();
  const day = plan && plan[now.getDay()]; const draft = DB.get('gymdraft', null);
  const nu = nextUp(st, day, draft);
  const hh = Health.today();
  const steps = STP.today || stepsOn(dkey(now));
  const hab = Life.habitsInfo ? Life.habitsInfo() : { done: 0, total: 0 };
  const agenda = Life.agendaHtml ? Life.agendaHtml(4) : '';
  const pct = S.stepGoal ? Math.min(1, steps / S.stepGoal) : 0, R = 42, C = 2 * Math.PI * R;
  const money = M_SETUP() ? Money.todayChip() : '';
  view.innerHTML = `<div class="page home">
    <div class="hhead"><div class="hi">${h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'}${S.name ? ', ' + esc(S.name) : ''}</div><h1 class="ptitle">Your day, connected.</h1><div class="dt">${now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</div></div>
    <section class="feature ${nu.done ? 'done' : ''}" aria-label="Next workout">
      <span class="ftag">${esc(nu.tag)}</span><b class="ftitle">${esc(nu.title)}</b><span class="fsub">${esc(nu.sub)}${nu.more ? ' · ' + esc(nu.more) : ''}</span>
      <button class="fbtn" data-a="nu">${ic(nu.icon)}${esc(nu.btn)}</button>
      <span class="fart" aria-hidden="true">${Moves.svgFor(pickMove(nu.done ? 'done' : 'train'), { cls: 'artmv' })}</span>
    </section>
    <div class="sumcard" role="group" aria-label="Today in numbers">
      ${(() => { const wd = modOn('money') && M_SETUP() ? Money.widgetData() : null; const hr = new Date().getHours(); const focus = hr < 12 ? 'steps' : hr < 18 ? 'water' : (wd && !wd.locked ? 'money' : 'habits');
        const ring = (a, k, v, sub, f) => { const RR = 20, CC = 2 * Math.PI * RR; return `<button class="sumr ${a === focus ? 'focus' : ''}" style="--c:${CC.toFixed(1)}" data-a="${a}"><svg viewBox="0 0 48 48" aria-hidden="true"><circle class="trk" cx="24" cy="24" r="${RR}"/><circle class="bar" cx="24" cy="24" r="${RR}" stroke-dasharray="${CC.toFixed(1)}" stroke-dashoffset="${(CC * (1 - Math.max(0, Math.min(1, f)))).toFixed(1)}"/></svg><b>${v}</b><small>${sub}</small></button>`; };
        return ring('steps', 'steps', STP.enabled || steps ? fmtN(steps) : 'Off', STP.enabled || steps ? `of ${fmtN(S.stepGoal)} steps` : 'steps · tap', pct)
          + ring('water', 'water', `${String(Math.round(hh.w / 100) / 10).replace(/\.0$/, '')} L`, `of ${String(hh.tw / 1000).replace(/\.0+$/, '')} L water`, hh.tw ? hh.w / hh.tw : 0)
          + ring('protein', 'protein', `${Math.round(hh.p || 0)} g`, `of ${Math.round(hh.tp || 0)} g protein`, hh.tp ? (hh.p || 0) / hh.tp : 0)
          + (wd && !wd.locked ? ring('money', 'money', fmtINRk(wd.safe), 'safe to spend', wd.left > 0 ? Math.min(1, wd.safe / Math.max(1, wd.left) * 10) : 0)
            : ring('habits', 'habits', hab.total ? `${hab.done}/${hab.total}` : '0', hab.total ? 'habits done' : 'habits · add', hab.total ? hab.done / hab.total : 0)); })()}
    </div>
    ${getStartedHtml()}
    ${(() => { const ds = S.lastBackup ? Math.floor((Date.now() - S.lastBackup) / 864e5) : null; const need = (log.length >= 5 || Life.rawData.notes.length >= 5) && (ds === null || ds >= 7); return need ? `<button class="nudge" data-a="backup">${ic('upload')}<span><b>Back up your data.</b> ${ds === null ? "You haven't made a backup yet." : `Last backup was ${ds} days ago.`} Takes 5 seconds.</span></button>` : ''; })()}
    ${Life.nightReviewHtml ? Life.nightReviewHtml() : ''}
    <div class="sect"><span>Next up</span><button class="linkbtn" data-a="addrem">+ Reminder</button></div>
    <div class="block agenda">${agenda || '<div class="empty" style="padding:16px"><b>Nothing scheduled</b>Reminders, tasks, medicines and bills for today show up here.</div>'}</div>
    ${money ? `<div class="sect"><span>Money</span></div>${money}` : ''}
    ${weekGoalsHtml()}
    ${goalsHtml()}
    <button class="nudge" data-a="insights" style="margin-top:12px">${ic('chart')}<span><b>${new Date().getDay() === 0 ? "This week's insights are ready." : 'Weekly insights.'}</b> How your sleep, workouts, spending and mood connect.</span></button>
    <button class="tcustom" data-a="fitover">${ic('dumbbell')}Open Fitness overview</button>
  </div>`;
  checkGoalMilestones(); pushTodayWidget();
  view.querySelector('.page').addEventListener('click', async e => {
    if (Life.nightReviewClick && Life.nightReviewClick(e)) return;
    const gl = e.target.closest('[data-goal]'); if (gl) return goalSheet((S.goals || []).find(g => g.id === gl.dataset.goal));
    const b = e.target.closest('[data-a]');
    if (!b) { if (e.target.closest('.agenda')) { await Life.handleClick(e); setTimeout(() => { if (currentTab === 'home' && !$('#layer > .screen')) rerenderKeepScroll(); }, 200); } return; }
    switch (b.dataset.a) {
      case 'nu':
        if (nu.act === 'pi') return startPlanItem(day.items[nu.idx]);
        if (nu.act === 'resume') return openGym({});
        if (nu.act === 'coachresume') return Coach.offerResume();
        if (nu.act === 'yoga') return Yoga.openPicker();
        if (nu.act === 'workouts') { timersSeg = 'wk'; return go('timers'); }
        return openStartSheet();
      case 'steps': return STP.enabled ? go('progress') : enableSteps();
      case 'water': return Health.handle({ dataset: { h: 'nut' } });
      case 'habits': return Life.openTasks ? Life.openTasks('habits') : go('l-tasks');
      case 'protein': return Health.handle({ dataset: { h: 'nut' } });
      case 'gs': return getStartedDo(b.dataset.k);
      case 'gshide': S.gsHide = true; saveSettings(); return rerenderKeepScroll();
      case 'backup': return exportBackup();
      case 'addrem': return Life.openAdd ? Life.openAdd('reminder') : Life.quickAdd();
      case 'money': return Money.openMoney('home');
      case 'fitover': return setMode('muscle');
      case 'wgoals': return weekGoalsSheet();
      case 'goalnew': return goalSheet(null);
      case 'insights': return insightsSheet();
      default: if (e.target.closest('.agenda')) { await Life.handleClick(e); setTimeout(() => { if (currentTab === 'home' && !$('#layer > .screen')) rerenderKeepScroll(); }, 200); }
    }
  });
}

/* ---------- Outdoor walk / run with GPS ---------- */
const Route = (() => {
  let timer = null, scr = null;
  const km = m => (m / 1000).toFixed(2);
  // Pace = minutes per km. Shown from 100 m on, rounded to whole seconds (never "5:60"), capped at 60 min/km.
  const pace = (m, secs) => { if (!(m >= 100) || !(secs > 0)) return '–'; const p = Math.round(secs / (m / 1000)); if (p > 3600) return '–'; return `${Math.floor(p / 60)}:${pad(p % 60)} /km`; };
  // Moving time: only the parts where you were actually moving (0.4–8 m/s between GPS points), so waiting for GPS or standing at a signal doesn't spoil the pace.
  function moveStats(pts) {
    let mv = 0, recentD = 0, recentT = 0; const n = (pts || []).length; const tEnd = n ? pts[n - 1][2] : 0;
    for (let i = 1; i < n; i++) {
      const dt = (pts[i][2] - pts[i - 1][2]) / 1000; if (!(dt > 0) || dt > 60) continue;
      const d = dist2(pts[i - 1], pts[i]); const v = d / dt;
      if (v >= 0.4 && v <= 8) { mv += dt; if (tEnd - pts[i][2] <= 60000) { recentD += d; recentT += dt; } }
    }
    const cp = recentD >= 50 && recentT > 0 ? Math.round(recentT / (recentD / 1000)) : 0;
    return { moving: Math.round(mv), cur: cp && cp <= 3600 ? `${Math.floor(cp / 60)}:${pad(cp % 60)}` : '–' };
  }
  function pathSvg(pts, w = 320, h = 200) {
    if (!pts || pts.length < 2) return `<div class="empty" style="padding:24px">Waiting for GPS… stand in the open for a moment.</div>`;
    const lat = pts.map(p => p[0]), lng = pts.map(p => p[1]);
    const mnLa = Math.min(...lat), mxLa = Math.max(...lat), mnLn = Math.min(...lng), mxLn = Math.max(...lng);
    const k = Math.cos(((mnLa + mxLa) / 2) * Math.PI / 180);
    const sx = (mxLn - mnLn) * k || 1e-5, sy = (mxLa - mnLa) || 1e-5, sc = Math.min((w - 24) / sx, (h - 24) / sy);
    const X = v => 12 + ((v - mnLn) * k) * sc + ((w - 24) - sx * sc) / 2, Y = v => h - 12 - (v - mnLa) * sc - ((h - 24) - sy * sc) / 2;
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p[1]).toFixed(1)},${Y(p[0]).toFixed(1)}`).join(' ');
    const a = pts[0], z = pts[pts.length - 1];
    return `<svg class="routesvg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Route shape"><path d="${d}"/><circle class="s" cx="${X(a[1]).toFixed(1)}" cy="${Y(a[0]).toFixed(1)}" r="5"/><circle class="e" cx="${X(z[1]).toFixed(1)}" cy="${Y(z[0]).toFixed(1)}" r="6"/></svg>`;
  }
  /* Live map (OpenStreetMap through Leaflet, bundled in www/vendor). Falls back to the route shape when offline. */
  const Lf = () => window.Leaf || null;
  function mkMap(box, opts = {}) {
    const LL = Lf(); if (!LL || !box) return null;
    try {
      const m = LL.map(box, { zoomControl: false, attributionControl: true, dragging: opts.drag !== false, tap: true });
      LL.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m);
      m.attributionControl.setPrefix(false);
      return m;
    } catch (e) { return null; }
  }
  function dist2(a, b) { const R = 6371000, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLn = (b[1] - a[1]) * r; const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
  function splits(pts) {
    const out = []; let d = 0, lastT = 0, next = 1000;
    for (let i = 1; i < (pts || []).length; i++) {
      d += dist2(pts[i - 1], pts[i]);
      if (d >= next && pts[i][2] != null) { out.push(Math.round((pts[i][2] - lastT) / 1000)); lastT = pts[i][2]; next += 1000; }
    }
    return out;
  }
  // HYROX stations in race order, for the "next station" prompt on compromised runs.
  const STATIONS = ['SkiErg (or band pulldowns)', 'Sled push', 'Sled pull', 'Burpee broad jumps', 'Row (or kettlebell swings)', 'Farmer carry', 'Sandbag lunges', 'Wall balls'];
  let hyrox = false;
  async function start(kind, opts = {}) {
    hyrox = !!opts.hyrox;
    if (!P.Place) { toast('GPS walks work in the installed app'); return; }
    let st = await P.Place.status();
    if (!st.granted) { st = await P.Place.requestPermission(); if (!st.granted) { toast(`Location is needed to track the route. Allow it in phone Settings → Apps → ${APP_NAME}.`); return; } }
    if (!st.routeRunning) { try { await P.Place.startRoute({ kind }); } catch (e) { toast(String(e.message || e)); return; } }
    open(kind);
  }
  function open(kind) {
    if (scr) return;
    scr = el(`<section class="screen routescr live"><div class="rmapbox" id="rmapbox"><div class="rfallback" id="rmap">${pathSvg([])}</div></div>
      <div class="rtop"><button class="round-btn" data-a="min" aria-label="Minimise">${ic('chevL')}</button><b>${kind === 'run' ? 'Outdoor run' : 'Outdoor walk'}</b><button class="round-btn" data-a="centre" aria-label="Centre on me">${ic('locate')}</button></div>
      <div class="rpanel"><p class="rmsg" id="rmsg">Finding your location. Head outdoors for a clearer signal.</p>
        <div class="rbig"><div><b id="rkm">0.00</b><span>KILOMETRES</span></div><div><small>TIME</small><b id="rtime">0:00</b></div><div><small>AVG PACE /KM</small><b id="rpace">–</b></div></div>
        <p class="rcurp">Current pace <b id="rcur">–</b> /km · pace counts only moving time</p>
        <div class="rlap" id="rlap" aria-live="polite">${hyrox ? `HYROX run · tap <b>Lap</b> at each station. First: ${esc(STATIONS[0])}` : 'Tap <b>Lap</b> to time each part of your run'}</div>
        <div class="btns three"><button class="btn ghost" data-a="discard">Discard</button><button class="btn" data-a="lap">${ic('flag')}Lap</button><button class="btn primary" data-a="stop">${ic('check')}Finish</button></div></div></section>`);
    layer.appendChild(scr);
    let map = null, line = null, dot = null, follow = true;
    const laps = []; let lastX = { dist: 0, start: Date.now() };
    setTimeout(async () => {
      await loadLeaflet(); if (!scr) return;
      map = mkMap($('#rmapbox', scr));
      if (map) {
        $('#rmap', scr).style.display = 'none';
        const LL = Lf();
        line = LL.polyline([], { color: '#3F51D9', weight: 6, opacity: .9 }).addTo(map);
        dot = LL.circleMarker([12.97, 77.59], { radius: 8, color: '#fff', weight: 3, fillColor: '#2F80ED', fillOpacity: 1 });
        map.setView([12.97, 77.59], 16);
        map.on('dragstart', () => { follow = false; });
        P.Place.current().then(c => { if (map && c && c.lat && !line.getLatLngs().length) { dot.setLatLng([c.lat, c.lng]).addTo(map); if (follow) map.setView([c.lat, c.lng], 17); } }).catch(() => {});
      }
      tick();
    }, 60);
    const unback = pushBack(() => close());
    const close = () => { clearInterval(timer); timer = null; unback(); if (map) { try { map.remove(); } catch (e) { /* ignore */ } } if (scr) scr.remove(); scr = null; };
    const tick = async () => {
      try {
        const r = await P.Place.routeStatus(); const x = JSON.parse(r.route || '{}'); if (!scr) return;
        lastX = x;
        $('#rkm', scr).textContent = km(x.dist || 0);
        const secs = Math.round((Date.now() - (x.start || Date.now())) / 1000);
        const pts = x.pts || []; const ms = moveStats(pts);
        $('#rtime', scr).textContent = fmt(secs); $('#rpace', scr).textContent = pace(x.dist || 0, ms.moving || secs).replace(' /km', '');
        const cpe = $('#rcur', scr); if (cpe) cpe.textContent = ms.cur;
        $('#rmsg', scr).textContent = pts.length ? (pts.length < 3 ? 'GPS found. Start moving.' : 'Tracking keeps going with the screen off.') : 'Finding your location. Head outdoors for a clearer signal.';
        if (map && pts.length) {
          const ll = pts.map(p => [p[0], p[1]]); line.setLatLngs(ll); dot.setLatLng(ll[ll.length - 1]).addTo(map);
          if (follow) map.panTo(ll[ll.length - 1]);
        } else if (!map) $('#rmap', scr).innerHTML = pathSvg(pts);
      } catch (e) { /* ignore */ }
    };
    tick(); timer = setInterval(tick, 3000);
    scr.addEventListener('click', async e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'min') return close();
      if (b.dataset.a === 'lap') {
        const now = Date.now(), prev = laps[laps.length - 1] || { at: lastX.start || now, d: 0 };
        const lap = { at: now, d: lastX.dist || 0, secs: Math.round((now - prev.at) / 1000), m: Math.round((lastX.dist || 0) - prev.d) };
        laps.push(lap); buzz(80);
        const next = hyrox ? STATIONS[laps.length % STATIONS.length] : '';
        $('#rlap', scr).innerHTML = `Lap ${laps.length} · ${km(lap.m)} km · <b>${fmt(lap.secs)}</b>${next ? `<br>Next: <b>${esc(next)}</b>` : ''}`;
        say(`Lap ${laps.length}. ${Math.floor(lap.secs / 60)} minutes ${lap.secs % 60} seconds${next ? `. Next, ${next}` : ''}`);
        return;
      }
      if (b.dataset.a === 'centre') { follow = true; const ll = dot && dot.getLatLng(); if (map && ll) map.setView(ll, 17); return; }
      if (b.dataset.a === 'discard') { if (await confirmBox('Discard this walk?', 'The route is not saved.', [{ label: 'Discard walk', cls: 'danger', value: 1 }, { label: 'Keep tracking', cls: 'ghost', value: 0 }])) { try { await P.Place.stopRoute(); } catch (e2) { /* ignore */ } close(); paintCtxAction(); } return; }
      if (b.dataset.a === 'stop') {
        const r = await P.Place.stopRoute(); const x = JSON.parse(r.route || '{}'); close();
        const secs = x.secs || Math.round((Date.now() - x.start) / 1000);
        if (!(x.dist > 20)) { toast('Too short to save. Walk at least 20 m with GPS on.'); return; }
        const all = x.pts || [];
        const pts = all.filter((p, i, a) => i === a.length - 1 || i % Math.max(1, Math.ceil(a.length / 400)) === 0);
        const mv = moveStats(all).moving || secs;
        const entry = { id: uid(), date: dkey(new Date(x.start)), at: x.start, title: `${x.kind === 'run' ? 'Run' : 'Walk'} · ${km(x.dist)} km`, kind: 'route', rkind: x.kind, dur: secs, moving: mv, dist: x.dist, route: pts, splits: splits(all), laps: laps.map(l => ({ secs: l.secs, m: l.m })), hyrox: hyrox || undefined, notes: pace(x.dist, mv) };
        log.push(entry); saveLog(); rerenderKeepScroll(); view(entry.id);
      }
    });
  }
  /* Recap: map of the route, km, time, pace and per-km splits. */
  function view(id) {
    const x = log.find(e => e.id === id); if (!x) return;
    const sp = x.splits || splits(x.route);
    const best = sp.length ? Math.min(...sp) : 0;
    const r = el(`<section class="screen routescr recap"><div class="topbar"><button class="round-btn" data-a="close" aria-label="Back">${ic('chevL')}</button><h1>${x.rkind === 'run' || /^Run/.test(x.title) ? 'Run recap' : 'Walk recap'}</h1></div>
      <div class="page"><p class="sub" style="margin:0 0 10px">${esc(new Date(x.at).toLocaleString([], { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }))}</p>
      <div class="rcmap" id="rcmap"><div class="rfallback">${pathSvg(x.route)}</div></div>
      <div class="rstats"><div><b>${km(x.dist || 0)}</b><span>km</span></div><div><b>${fmt(x.dur)}</b><span>time${x.moving && x.moving < x.dur - 30 ? ` · ${fmt(x.moving)} moving` : ''}</span></div><div><b>${esc((x.notes || '–').replace(' /km', ''))}</b><span>avg pace /km</span></div></div>
      ${sp.length ? `<div class="sect">Splits</div><div class="block splits">${sp.map((t, i) => `<div class="split"><span>Km ${i + 1}</span><i style="width:${Math.max(18, Math.round(best / t * 100))}%"></i><b>${Math.floor(t / 60)}:${pad(t % 60)}</b></div>`).join('')}</div>` : '<p class="hint">Splits appear for routes longer than 1 km.</p>'}
      </div></section>`);
    layer.appendChild(r);
    let map = null;
    const close = () => { unback(); if (map) { try { map.remove(); } catch (e) { /* ignore */ } } r.remove(); };
    const unback = pushBack(close);
    r.addEventListener('click', e => { if (e.target.closest('[data-a="close"]')) close(); });
    setTimeout(async () => {
      if (!x.route || x.route.length < 2) return;
      await loadLeaflet(); if (!r.isConnected) return;
      map = mkMap($('#rcmap', r)); if (!map) return;
      const LL = Lf(); r.querySelector('#rcmap .rfallback').style.display = 'none';
      const ll = x.route.map(p => [p[0], p[1]]);
      const pl = LL.polyline(ll, { color: '#3F51D9', weight: 5 }).addTo(map);
      LL.circleMarker(ll[0], { radius: 7, color: '#fff', weight: 3, fillColor: '#16A34A', fillOpacity: 1 }).addTo(map);
      LL.circleMarker(ll[ll.length - 1], { radius: 7, color: '#fff', weight: 3, fillColor: '#DC2626', fillOpacity: 1 }).addTo(map);
      map.fitBounds(pl.getBounds(), { padding: [24, 24] });
    }, 80);
  }
  async function resumeIfRunning() { try { if (P.Place) { const st = await P.Place.status(); if (st.routeRunning) open('walk'); } } catch (e) { /* ignore */ } }
  return { start, open, view, pathSvg, resumeIfRunning };
})();
function routesHtml() {
  const rs = log.filter(x => x.kind === 'route').sort((a, b) => b.at - a.at).slice(0, 5);
  if (!rs.length) return '';
  return `<div class="sect">Walks & runs</div><div class="block" style="padding:0">${rs.map(x => `<button class="mini-row" data-route="${x.id}" style="width:100%;text-align:left"><span>${esc(x.title)}<small>${esc(shortDate(x.at))} · ${fmt(x.dur)} · ${esc(x.notes || '')}</small></span>${ic('chevR', 'chev')}</button>`).join('')}</div>`;
}

/* ---------- Weekly goals ---------- */
function weekGoalsHtml() {
  const g = Object.assign({ workouts: 4, steps: 50000, minutes: 150 }, S.weekGoals || {});
  const st = computeStats();
  let steps = 0; for (let i = 0; i < 7; i++) steps += stepsOn(dkey(addDays(st.weekStart, i)));
  const rows = [['Workouts', st.wkCount, g.workouts, ''], ['Steps', steps, g.steps, ''], ['Active minutes', Math.round(st.wkMin / 60), g.minutes, ' min']];
  return `<div class="sect"><span>This week</span><button class="linkbtn" data-a="wgoals">Edit goals</button></div>
    <div class="block wgoals">${rows.map(([n, v, t, u]) => `<div class="wg"><span><b>${n}</b><small>${fmtN(v)}${u} of ${fmtN(t)}${u}</small></span><span class="sbar"><i style="width:${Math.min(100, t ? v / t * 100 : 0).toFixed(1)}%"></i></span></div>`).join('')}</div>`;
}
function weekGoalsSheet() {
  const g = Object.assign({ workouts: 4, steps: 50000, minutes: 150 }, S.weekGoals || {});
  const s = sheet(`<h2>Weekly goals</h2><p class="sub">Shown on Today. The week starts on ${DAYN(S.weekStart)}.</p>
    <label class="flabel" for="gw">Workout days</label><input class="field" id="gw" inputmode="numeric" value="${g.workouts}">
    <label class="flabel" for="gs">Steps</label><input class="field" id="gs" inputmode="numeric" value="${g.steps}">
    <label class="flabel" for="gm">Active minutes (WHO suggests 150)</label><input class="field" id="gm" inputmode="numeric" value="${g.minutes}">
    <button class="btn primary" data-a="ok" style="margin-top:12px">Save goals</button>`);
  s.el.addEventListener('click', e => { if (!e.target.closest('[data-a="ok"]')) return; S.weekGoals = { workouts: Math.max(1, parseInt($('#gw', s.el).value) || 4), steps: Math.max(1000, parseInt($('#gs', s.el).value) || 50000), minutes: Math.max(10, parseInt($('#gm', s.el).value) || 150) }; saveSettings(); s.close(); rerenderKeepScroll(); });
}

/* ======================= 7.1 Across the app ======================= */

/* ---- Goals with milestones ---- */
const GOAL_TYPES = [['weight', '⚖️', 'Body weight'], ['savings', '💰', 'Savings'], ['steps', '👣', 'Steps'], ['workouts', '🏋️', 'Workouts'], ['custom', '🎯', 'Anything else']];
function goalNow(g) {
  if (g.type === 'weight') { const lb = body.filter(x => x.kg).sort((a, b) => b.at - a.at)[0]; return lb ? lb.kg : g.startVal; }
  if (g.type === 'steps') { let n = 0; for (let d = parseKey(g.start); d <= today0(); d = addDays(d, 1)) n += stepsOn(dkey(d)); return n; }
  if (g.type === 'workouts') return log.filter(x => x.date >= g.start).length;
  return g.value || 0; // savings & custom: you update it
}
function goalState(g) {
  const now = goalNow(g), down = g.type === 'weight' && g.target < g.startVal;
  const span = Math.abs(g.target - g.startVal) || 1;
  const done = down ? g.startVal - now : now - g.startVal;
  const pct = Math.max(0, Math.min(1, done / span));
  const t0 = parseKey(g.start), t1 = parseKey(g.deadline), tn = today0();
  const timePct = Math.max(0, Math.min(1, (tn - t0) / Math.max(1, t1 - t0)));
  const expect = g.startVal + (down ? -1 : 1) * span * timePct;
  const ahead = down ? now <= expect : now >= expect;
  const weeksLeft = Math.max(0, Math.ceil((t1 - tn) / (7 * 864e5)));
  const perWeek = weeksLeft ? Math.abs(g.target - now) / weeksLeft : 0;
  return { now, pct, timePct, expect, ahead, weeksLeft, perWeek, done: pct >= 1 };
}
const goalFmt = (g, v) => g.type === 'weight' ? `${wOut(v)} ${wUnit()}` : g.type === 'savings' ? `₹${fmtN(Math.round(v))}` : `${fmtN(Math.round(v))}${g.unit ? ' ' + g.unit : ''}`;
function goalsHtml() {
  const gs = (S.goals || []).filter(g => !g.archived);
  if (!gs.length) return `<div class="sect"><span>Goals</span><button class="linkbtn" data-a="goalnew">+ Add</button></div><button class="nudge" data-a="goalnew">${ic('target')}<span><b>Set a goal with milestones.</b> e.g. "Lose 5 kg by March" or "Save ₹1 lakh". Weekly checkpoints tell you if you're on track.</span></button>`;
  return `<div class="sect"><span>Goals</span><button class="linkbtn" data-a="goalnew">+ Add</button></div>
    <div class="block" style="padding:0">${gs.map(g => { const x = goalState(g); return `<button class="goalrow" data-goal="${g.id}"><span class="gl"><b>${(GOAL_TYPES.find(t => t[0] === g.type) || GOAL_TYPES[4])[1]} ${esc(g.title)}</b>
      <small>${x.done ? '🎉 Reached!' : `${goalFmt(g, x.now)} of ${goalFmt(g, g.target)} · ${x.ahead ? 'On track' : `Behind: aim for ${goalFmt(g, x.expect)} by now`}${x.weeksLeft && !x.done ? ` · ${goalFmt(g, x.perWeek)}/week to go` : ''}`}</small>
      <span class="gbar"><i style="width:${(x.pct * 100).toFixed(1)}%"></i>${[25, 50, 75].map(m => `<em style="left:${m}%" class="${x.pct * 100 >= m ? 'hit' : ''}"></em>`).join('')}<u style="left:${(x.timePct * 100).toFixed(1)}%" title="Where you should be today"></u></span></span></button>`; }).join('')}</div>`;
}
function checkGoalMilestones() {
  (S.goals || []).forEach(g => {
    if (g.archived) return; const x = goalState(g); const m = Math.floor(x.pct * 4) * 25;
    if (m > (g.hit || 0)) { g.hit = m; saveSettings(); setTimeout(() => toast(m >= 100 ? `🎉 Goal reached: ${g.title}!` : `🏁 ${m}% of "${g.title}" done`), 400); }
  });
}
function goalSheet(g0) {
  const g = g0 ? clone(g0) : { id: uid(), title: '', type: 'weight', start: dkey(new Date()), deadline: dkey(addDays(new Date(), 90)), target: '', startVal: '', value: 0, unit: '' };
  const lb = body.filter(x => x.kg).sort((a, b) => b.at - a.at)[0];
  const s = sheet(`<h2>${g0 ? 'Edit goal' : 'New goal'}</h2>
    <div class="presets" style="justify-content:flex-start">${GOAL_TYPES.map(([k, e, n]) => `<button class="chip small ${g.type === k ? 'on' : ''}" data-gt="${k}">${e} ${n}</button>`).join('')}</div>
    <label class="flabel" for="gtt">Goal</label><input class="field" id="gtt" value="${esc(g.title)}" placeholder="e.g. Lose 5 kg by March" maxlength="50">
    <div class="mrow2"><div><label class="flabel" for="gsv" id="gsvl">Starting value</label><input class="field" id="gsv" inputmode="decimal" value="${g.startVal !== '' ? g.startVal : ''}"></div><div><label class="flabel" for="gtv">Target</label><input class="field" id="gtv" inputmode="decimal" value="${g.target}"></div></div>
    <div class="mrow2"><div><label class="flabel" for="gst">Start</label><input class="field" type="date" id="gst" value="${g.start}"></div><div><label class="flabel" for="gdl">By</label><input class="field" type="date" id="gdl" value="${g.deadline}"></div></div>
    <div id="gman" ${['savings', 'custom'].includes(g.type) ? '' : 'hidden'}><label class="flabel" for="gval">Progress so far</label><input class="field" id="gval" inputmode="decimal" value="${g.value || 0}"></div>
    <p class="hint" id="gauto"></p>
    <div class="btns ${g0 ? 'two' : ''}">${g0 ? '<button class="btn danger" data-a="del">Delete goal</button>' : ''}<button class="btn primary" data-a="ok">Save goal</button></div>`);
  const hint = () => { $('#gman', s.el).hidden = !['savings', 'custom'].includes(g.type); $('#gauto', s.el).textContent = g.type === 'weight' ? 'Progress comes from your weigh-ins (Progress → Body weight).' : g.type === 'steps' ? 'Counts steps from the start date.' : g.type === 'workouts' ? 'Counts workouts from the start date.' : 'Update "Progress so far" whenever it changes.'; if (g.type === 'weight' && !$('#gsv', s.el).value && lb) $('#gsv', s.el).value = wOut(lb.kg); if (['steps', 'workouts'].includes(g.type) && !$('#gsv', s.el).value) $('#gsv', s.el).value = 0; };
  hint();
  s.el.addEventListener('click', async e => {
    const t = e.target.closest('[data-gt]'); if (t) { g.type = t.dataset.gt; $$('[data-gt]', s.el).forEach(x => x.classList.toggle('on', x === t)); $('#gsv', s.el).value = ''; return hint(); }
    const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'del') { if (await confirmBox(`Delete goal "${g.title}"?`, '', [{ label: 'Delete goal', cls: 'danger', value: 1 }, { label: 'Cancel', cls: 'ghost', value: 0 }])) { S.goals = S.goals.filter(x => x.id !== g.id); saveSettings(); s.close(); rerenderKeepScroll(); } return; }
    const num2 = v => parseFloat(String(v).replace(/,/g, ''));
    g.title = $('#gtt', s.el).value.trim(); g.startVal = num2($('#gsv', s.el).value); g.target = num2($('#gtv', s.el).value); g.start = $('#gst', s.el).value; g.deadline = $('#gdl', s.el).value; g.value = num2(($('#gval', s.el) || {}).value || 0) || 0;
    if (g.type === 'weight' && S.unit === 'lb') { g.startVal /= 2.20462; g.target /= 2.20462; }
    if (!g.title || isNaN(g.target) || isNaN(g.startVal) || !g.deadline || g.deadline <= g.start) { toast('Fill in the goal, start value, target and a date after the start'); return; }
    S.goals = (S.goals || []).filter(x => x.id !== g.id).concat(g); saveSettings(); s.close(); rerenderKeepScroll(); toast('Goal saved. Checkpoints at 25%, 50% and 75%.');
  });
}

/* ---- Weekly insights: links between your sleep, workouts, money and mood ---- */
const DAYN = i => ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][i];
function weeklyInsights() {
  const out = []; const days = []; for (let i = 1; i <= 28; i++) days.push(dkey(addDays(new Date(), -i)));
  const wset = new Set(log.map(x => x.date));
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  // Sleep vs workouts
  try {
    const H = Health.data; const sl = k => { const e = H.sleep[k]; if (!e) return null; const [bh, bm] = e.bed.split(':').map(Number), [wh, wm] = e.wake.split(':').map(Number); return (((wh * 60 + wm) - (bh * 60 + bm) + 1440) % 1440) / 60; };
    const a = avg(days.filter(k => wset.has(k)).map(sl).filter(v => v != null)), b = avg(days.filter(k => !wset.has(k)).map(sl).filter(v => v != null));
    if (a != null && b != null && Math.abs(a - b) >= 0.3) out.push(['😴', a > b ? `You sleep ${trim1(a - b)} h more on workout days.` : `You sleep ${trim1(b - a)} h less on workout days. Try training earlier.`]);
  } catch (e) { /* no sleep data */ }
  // Spending vs workouts (only while Money is open)
  try {
    if (!Money.isLocked() && !Money.isSealed()) {
      const tx = Money.data.txns.filter(t => t.type === 'expense' && days.includes(t.date));
      const food = k => tx.filter(t => t.date === k && /food|dining|swiggy|zomato|eat/i.test(t.catId + ' ' + (t.payee || ''))).reduce((a, t) => a + t.amount, 0);
      const a = avg(days.filter(k => wset.has(k)).map(food)), b = avg(days.filter(k => !wset.has(k)).map(food));
      if (a != null && b != null && b - a >= 50) out.push(['🍔', `Food spending is about ₹${fmtN(Math.round(b - a))} higher on days you skip workouts.`]);
      const tot = k => tx.filter(t => t.date === k).reduce((a2, t) => a2 + t.amount, 0);
      const byDow = [0, 0, 0, 0, 0, 0, 0]; days.forEach(k => { byDow[parseKey(k).getDay()] += tot(k); });
      const mx = byDow.indexOf(Math.max(...byDow)); if (byDow[mx] > 0) out.push(['📅', `${DAYN(mx)} is your biggest spending day.`]);
    }
  } catch (e) { /* Money locked */ }
  // Steps this week vs last week
  const sum = (from, n) => { let s0 = 0; for (let i = 0; i < n; i++) s0 += stepsOn(dkey(addDays(new Date(), -(from + i)))); return s0; };
  const tw = sum(0, 7), lw = sum(7, 7);
  if (tw && lw) out.push(['👣', tw >= lw ? `Steps are up ${Math.round((tw - lw) / lw * 100)}% on last week (${fmtN(tw)}).` : `Steps are down ${Math.round((lw - tw) / lw * 100)}% on last week. A 15-minute walk a day closes the gap.`]);
  // Mood vs workouts
  try {
    const moods = Life.journalMoods().filter(j => j.mood && days.includes(j.date));
    const a = avg(moods.filter(j => wset.has(j.date)).map(j => j.mood)), b = avg(moods.filter(j => !wset.has(j.date)).map(j => j.mood));
    if (a != null && b != null && a - b >= 0.4) out.push(['🙂', 'Your mood is better on days you work out.']);
  } catch (e) { /* journal locked */ }
  // Most active day
  const byDay = [0, 0, 0, 0, 0, 0, 0]; log.filter(x => days.includes(x.date)).forEach(x => { byDay[parseKey(x.date).getDay()]++; });
  const best = byDay.indexOf(Math.max(...byDay)); if (byDay[best] >= 2) out.push(['🏋️', `${DAYN(best)} is your most consistent workout day.`]);
  if (!out.length) out.push(['📈', 'Keep logging workouts, sleep, steps and spending. Insights appear after a week or two.']);
  return out;
}
function insightsSheet() {
  const ins = weeklyInsights();
  sheet(`<h2>Your week, connected</h2><p class="sub">Patterns from the last 4 weeks across Fitness, Money and Life. Everything is worked out on your phone.</p>
    <div class="block" style="padding:0">${ins.map(([e, t]) => `<div class="insrow"><span>${e}</span><p>${esc(t)}</p></div>`).join('')}</div>`);
}

/* ---- Location: asked once, after you've set up the app ---- */
async function askLocationOnce(force) {
  if (!isNative || !P.Place || (S.locAsked && !force)) return;
  S.locAsked = true; saveSettings();
  let st; try { st = await P.Place.status(); } catch (e) { return; }
  if (st.granted && !force) return;
  const ok = await confirmBox('Use your location?', `${APP_NAME} uses it only on your phone for:\n• Weather for where you are\n• Place reminders ("Buy milk" when you reach the shop)\n• Where each expense was made\n• Walk and run routes\n\nNothing is uploaded. You can change this anytime in Settings.`, [{ label: 'Allow location', cls: 'primary', value: 1 }, { label: 'Not now', cls: 'ghost', value: 0 }]);
  if (!ok) return;
  try { st = await P.Place.requestPermission(); } catch (e) { return; }
  if (st.granted) { toast('Location on. Weather now follows you.'); try { Life.weatherHere(false); } catch (e) { /* ignore */ } }
  else toast('Location was not allowed. You can turn it on in Settings later.');
}

/* ---- Automatic weekly backup (encrypted) ---- */
async function autoBackupSetup() {
  if (!P.Filesystem || !P.Vault) { toast('Automatic backup works in the installed app'); return; }
  const pw = await promptText('Password for automatic backups', { placeholder: 'At least 6 characters', ok: 'Next', type: 'password' }); if (!pw) return;
  if (pw.length < 6) { toast('Use at least 6 characters'); return; }
  const pw2 = await promptText('Type it again', { placeholder: 'Same password', ok: 'Turn on', type: 'password' }); if (pw2 !== pw) { toast('Passwords did not match'); return; }
  try { const r = await P.Vault.encrypt({ text: pw }); DB.set('autobk', { blob: r.data }); } catch (e) { toast('Could not store the password safely on this phone'); return; }
  S.autoBackup = true; saveSettings(); await runAutoBackup(true);
}
async function runAutoBackup(now) {
  if (!S.autoBackup || !P.Filesystem || !P.Vault) return;
  if (!now && S.autoBackupAt && Date.now() - S.autoBackupAt < 7 * 864e5) return;
  try {
    const k = DB.get('autobk', null); if (!k) return;
    const pw = (await P.Vault.decrypt({ data: k.blob })).text;
    const money = !Money.isLocked() && !Money.isSealed();
    const json = JSON.stringify(await encryptText(JSON.stringify(await backupData({ photos: false, money })), pw));
    const name = `Vyora/vyora-auto-${dkey(new Date())}.json`;
    await P.Filesystem.writeFile({ path: name, data: json, directory: 'DOCUMENTS', encoding: 'utf8', recursive: true });
    // Keep the newest 4.
    try { const ls = await P.Filesystem.readdir({ path: 'Vyora', directory: 'DOCUMENTS' }); const names = (ls.files || []).map(f => (f.name || f)).filter(n => /^vyora-auto-/.test(n)).sort(); for (const n of names.slice(0, Math.max(0, names.length - 4))) await P.Filesystem.deleteFile({ path: `Vyora/${n}`, directory: 'DOCUMENTS' }); } catch (e) { /* listing not allowed */ }
    S.autoBackupAt = Date.now(); S.autoBackupFile = name; S.autoBackupMoney = money; saveSettings();
    if (now) toast(`Backup saved to Documents/${name}${money ? '' : ' (Money was locked, so it is not included)'}`);
  } catch (e) { logProblem('Automatic backup failed: ' + String(e && e.message || e), 'backup'); if (now) toast('Automatic backup failed. Check storage space.'); }
}
async function shareAutoBackup() {
  if (!S.autoBackupFile) { toast('No automatic backup yet'); return; }
  try { const r = await P.Filesystem.getUri({ path: S.autoBackupFile, directory: 'DOCUMENTS' }); await P.Share.share({ title: `${APP_NAME} backup`, text: `${APP_NAME} automatic backup (password protected)`, files: [r.uri], dialogTitle: 'Save to Google Drive' }); }
  catch (e) { toast('Could not open the backup file'); }
}

/* ---- Today widget ---- */
function pushTodayWidget() {
  if (!P.Widget || !P.Widget.updateToday) return;
  try {
    const st = computeStats(); const day = plan && plan[new Date().getDay()]; const nu = nextUp(st, day, DB.get('gymdraft', null));
    const ag = (Life.agendaHtml ? Life.agendaHtml(1) : '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    P.Widget.updateToday({ workout: nu.done ? `✓ ${nu.title}` : nu.title, steps: STP.today || 0, goal: S.stepGoal || 8000, next: ag ? `Next: ${ag}` : 'Nothing scheduled' });
  } catch (e) { /* widget optional */ }
}

/* ---------- Start sheet (centre button) ---------- */
function openStartSheet() {
  const st = computeStats(); const day = plan && plan[new Date().getDay()]; const draft = DB.get('gymdraft', null);
  const nu = nextUp(st, day, draft);
  const recent = []; log.slice().sort((a, b) => b.at - a.at).forEach(x => { if (x.wk && !recent.includes(x.wk) && Coach.byId(x.wk)) recent.push(x.wk); });
  const s = sheet(`<h2>Start</h2>
    ${nu.act === 'pi' || nu.act === 'resume' ? `<button class="nextup sm" data-s="nu"><div class="nu-t"><span class="nu-tag">${esc(nu.tag)}</span><b>${esc(nu.title)}</b><span>${esc(nu.sub)}</span></div><span class="nu-go">${ic(nu.icon)}<span>${esc(nu.btn)}</span></span></button>` : ''}
    ${recent.length ? `<div class="sect">Do again</div><div class="block" style="padding:0">${recent.slice(0, 3).map(id => { const w = Coach.byId(id); return `<button class="wksrow" data-s="wk" data-id="${id}"><span class="wkth">${Moves.thumb(w.blocks[0].items[0].name)}</span><span class="wkt"><b>${esc(w.name)}</b><span>${w.blocks.reduce((a, b) => a + b.items.length, 0)} moves</span></span>${ic('play')}</button>`; }).join('')}</div>` : ''}
    <div class="sect">Quick start</div>
    <div class="sgrid">
      <button data-s="workouts">${ic('play')}<b>Guided workout</b></button><button data-s="gym">${ic('dumbbell')}<b>Gym log</b></button><button data-s="yoga">${ic('lotus')}<b>Yoga</b></button>
      <button data-s="rest">${ic('pausebars')}<b>Rest timer</b></button><button data-s="sw">${ic('stopwatch')}<b>Stopwatch</b></button><button data-s="timers">${ic('timer')}<b>My timers</b></button>
      <button data-s="walk">${ic('run')}<b>Outdoor walk</b></button><button data-s="runr">${ic('run')}<b>Outdoor run</b></button>
    </div>`);
  s.el.addEventListener('click', e => {
    const b = e.target.closest('[data-s]'); if (!b) return; s.close(); tap();
    setTimeout(() => {
      switch (b.dataset.s) {
        case 'nu': if (nu.act === 'resume') return openGym({}); return startPlanItem(day.items[nu.idx]);
        case 'walk': return Route.start('walk');
        case 'runr': return Route.start('run');
        case 'wk': return Coach.openDetail(Coach.byId(b.dataset.id));
        case 'workouts': timersSeg = 'wk'; if (moneyMode()) setMode('muscle', true); return go('timers');
        case 'timers': timersSeg = 'mine'; return go('timers');
        case 'gym': return openGym({});
        case 'yoga': return Yoga.openPicker();
        case 'rest': return quickRestSheet();
        case 'sw': return startStopwatch();
      }
    }, 120);
  });
}

/* ---------- search everything ---------- */
const SETTINGS_INDEX = [
  ['Step goal', 'settings', 'goal'], ['Back-friendly mode & painful moves', 'settings'], ['Open the app on (landing)', 'settings'], ['Height', 'settings', 'height'], ['Units (kg / lb)', 'settings'], ['Theme & accent colour', 'settings'], ['Sounds & voice', 'settings'],
  ['Back up data', 'backup'], ['Restore backup', 'settings'], ['Customise Today screen', 'customise'], ['Weekly plan & reminders', 'plan'], ['My program', 'prog'],
  ['Salary day', 'm-settings'], ['Monthly budget', 'm-settings'], ['Money lock', 'm-settings'], ['Accounts', 'm-settings'], ['Savings goals', 'm-settings'], ['Friends & splits', 'm-settings'], ['Import PhonePe statement', 'm-settings'], ['Export spreadsheet', 'm-settings'],
];
function openSearch() {
  const scr = el(`<section class="screen srchscr"><header class="topbar srch"><button class="round-btn" data-a="close" aria-label="Back">${ic('chevL')}</button><input class="field body" id="sq" placeholder="Search exercises, notes, payments…" autocomplete="off" enterkeyhint="search"></header><div class="scroll"><div class="page" id="sres"></div></div></section>`);
  layer.appendChild(scr);
  const close = () => { unback(); scr.remove(); };
  const unback = pushBack(close);
  const inp = $('#sq', scr); setTimeout(() => inp.focus(), 80);
  const row = (key, title, sub, right, icon) => `<button class="srow" data-k="${esc(key)}">${icon}<span class="wkt"><b>${esc(title)}</b><span>${esc(sub || '')}</span></span>${right ? `<span class="sr">${esc(right)}</span>` : ''}</button>`;
  const paint = () => {
    const q = inp.value.trim(); const k = q.toLowerCase(); const box = $('#sres', scr);
    if (!q) { box.innerHTML = `<div class="empty" style="padding-top:40px"><b>Search everything</b>Exercises and how-tos, workouts, timers, yoga routines, payments and settings.</div>`; return; }
    const ex = Moves.search(q, 6);
    const wks = [...Coach.mine, ...Coach.templates()].filter(w => w.name.toLowerCase().includes(k) || w.blocks.some(b => b.items.some(i => i.name.toLowerCase().includes(k)))).slice(0, 6);
    const tms = [...timers, ...allTemplates()].filter(t => t.name.toLowerCase().includes(k)).slice(0, 6);
    const tx = Money.searchTx(q);
    const sets = SETTINGS_INDEX.filter(x => x[0].toLowerCase().includes(k));
    const lf = Life.search(q);
    const sec = (title, html) => html ? `<div class="sect">${title}</div><div class="block" style="padding:0">${html}</div>` : '';
    box.innerHTML = sec('Exercises', ex.map(n => row('ex:' + n, n, (Moves.get(n).muscles.map(m => Moves.MNAME[m]).filter(Boolean).slice(0, 3).join(', ')), '', `<span class="wkth">${Moves.thumb(n)}</span>`)).join(''))
      + sec('Workouts', wks.map(w => row('wk:' + w.id, w.name, w.tpl ? 'Template' : 'My workout', '', `<span class="sico">${ic('play')}</span>`)).join(''))
      + sec('Timers & yoga', tms.map(t => row('tm:' + t.id, t.name, t.yoga ? 'Yoga & mobility' : fmt(totalOf(t)), '', `<span class="sico">${ic(t.yoga ? 'lotus' : 'timer')}</span>`)).join(''))
      + (tx === null ? sec('Payments', `<div class="empty" style="padding:14px">Unlock Money to search payments.</div>`) : sec('Payments', (tx || []).map(t => row('tx:' + t.id, t.title, t.sub, t.amt, `<span class="sico rs">₹</span>`)).join('')))
      + sec('Notes, tasks & dates', lf.map(x => row('lf:' + x.type + ':' + x.id, x.title, x.sub, '', `<span class="sico">${ic({ note: 'note', task: 'check', rem: 'bell', ev: 'cake', jr: 'book' }[x.type])}</span>`)).join(''))
      + sec('Settings', sets.map(x => row('st:' + x[1] + ':' + (x[2] || ''), x[0], x[1].startsWith('m-') ? 'Money settings' : 'Settings', '', `<span class="sico">${ic('gear')}</span>`)).join(''))
      || `<div class="empty" style="padding-top:40px"><b>Nothing found for "${esc(q)}"</b>Try a shorter word, like "squat" or "rent".<div class="btns"><button class="btn" data-a="sclear">Clear search</button></div></div>`;
    Moves.mount(box);
  };
  paint(); inp.addEventListener('input', paint);
  scr.addEventListener('click', e => {
    if (e.target.closest('[data-a="close"]')) return close();
    if (e.target.closest('[data-a="sclear"]')) { const q = $('#sq', scr); q.value = ''; q.dispatchEvent(new Event('input')); q.focus(); return; }
    const r = e.target.closest('[data-k]'); if (!r) return;
    const [type, ...rest] = r.dataset.k.split(':'); const v = rest.join(':');
    if (type === 'ex') return Moves.howTo(v);
    if (type === 'wk') { close(); return Coach.openDetail(Coach.byId(v)); }
    if (type === 'tm') { close(); const t = findTimer(v); if (t && t.yoga) return Yoga.showRoutine(t.id); return t && startTimer(t); }
    if (type === 'tx') return Money.editTx(v);
    if (type === 'lf') { const [lt, ...id] = rest; return Life.openResult(lt, id.join(':')); }
    if (type === 'st') {
      close();
      const [where] = v.split(':');
      if (where === 'backup') return exportBackup();
      if (where === 'customise') { if (moneyMode()) setMode('muscle', true); go('today'); return customiseToday(); }
      if (where === 'plan') return openPlanEditor();
      if (where === 'prog') { timersSeg = 'prog'; if (moneyMode()) setMode('muscle', true); return go('timers'); }
      if (where === 'm-settings') return Money.openMoney('settings');
      if (moneyMode()) setMode('muscle', true);
      return go('settings');
    }
  });
}

/* ---------- welcome / first run ---------- */
function maybeOnboard() {
  if (S.onboarded) return;
  if (log.length || body.length || Money.data.setup || Coach.mine.length || timers.length > 3) { S.onboarded = true; saveSettings(); return; }
  openOnboarding();
}
function openOnboarding() {
  const a = { name: S.name || '', kg: '', cm: S.height || '', unit: S.unit || 'kg', goal: 'fit', stepGoal: S.stepGoal || 8000, money: true, cycleDay: 1, budget: '' };
  // Vyora 9: name, then Money. (Body and fitness goal questions are RepRise's.)
  const ORD = VY ? [0, 3] : [0, 1, 2, 3]; let step = 0; const N = ORD.length;
  const scr = el(`<section class="screen onb"><div class="onb-top"><div class="qprog"><i id="obar"></i></div><button class="linkbtn" data-a="skip">Skip</button></div><div class="scroll"><div class="page" id="ob"></div></div>
    <div class="gym-bar"><button class="btn" data-a="back">Back</button><button class="btn primary" data-a="next" id="onext">Next</button></div></section>`);
  layer.appendChild(scr);
  const close = () => { unback(); scr.remove(); S.onboarded = true; saveSettings(); render(); setTimeout(() => askLocationOnce(), 700); };
  const unback = pushBack(() => {});
  const chip = (k, v, label, sub) => `<button class="qopt ${a[k] === v ? 'on' : ''}" data-k="${k}" data-v="${v}"><span class="qt"><b>${label}</b>${sub ? `<span>${sub}</span>` : ''}</span><span class="qc">${ic('check')}</span></button>`;
  const paint = () => {
    $('#obar', scr).style.width = ((step + 1) / N * 100) + '%';
    $('[data-a="back"]', scr).style.visibility = step ? 'visible' : 'hidden';
    $('#onext', scr).textContent = step === N - 1 ? 'Start using the app' : 'Next';
    const ob = $('#ob', scr);
    if (ORD[step] === 0) ob.innerHTML = `<div class="onb-brand"><img src="brand/vyora-mark.png" alt=""><span>VYORA</span></div><h1 class="onb-h">Welcome to ${APP_NAME}</h1><p class="sub" style="text-align:left">Fitness, money and your day in one place: workouts and health, spending and budgets, notes, tasks and alarms. Everything stays on this phone.</p>
      <div class="sect">What should we call you?</div><input class="field body" id="on" placeholder="Your first name" maxlength="20" value="${esc(a.name)}">`;
    if (ORD[step] === 1) ob.innerHTML = `<h1 class="onb-h">About you</h1><p class="sub" style="text-align:left">Used for protein and water targets, step distance and calories.</p>
      <div class="seg" style="background:var(--surface-2)"><button class="${a.unit === 'kg' ? 'on' : ''}" data-u="kg">kg · cm</button><button class="${a.unit === 'lb' ? 'on' : ''}" data-u="lb">lb · in</button></div>
      <div class="sect">Weight</div><div class="unit-in"><input class="field body" id="okg" inputmode="decimal" placeholder="${a.unit === 'lb' ? '160' : '72'}" value="${esc(String(a.kg))}"><span>${a.unit}</span></div>
      <div class="sect">Height</div><div class="unit-in"><input class="field body" id="ocm" inputmode="decimal" placeholder="${a.unit === 'lb' ? '68' : '172'}" value="${a.cm ? esc(String(a.unit === 'lb' ? Math.round(a.cm / 2.54) : a.cm)) : ''}"><span>${a.unit === 'lb' ? 'in' : 'cm'}</span></div>`;
    if (ORD[step] === 2) ob.innerHTML = `<h1 class="onb-h">Your main goal</h1>
      ${chip('goal', 'muscle', 'Build muscle', 'Strength workouts and progress tracking')}${chip('goal', 'fat', 'Lose fat', 'Conditioning, steps and protein')}${chip('goal', 'fit', 'Get fit & healthy', 'A bit of everything')}${chip('goal', 'mobility', 'Move better', 'Yoga and mobility first')}
      <div class="sect">Daily step goal</div><div class="presets" style="justify-content:flex-start">${[5000, 8000, 10000, 12000].map(v => `<button class="chip small ${a.stepGoal === v ? 'on' : ''}" data-sg="${v}">${v.toLocaleString('en-IN')}</button>`).join('')}</div>`;
    if (ORD[step] === 3) ob.innerHTML = `<h1 class="onb-h">Money (optional)</h1><p class="sub" style="text-align:left">Track spending from your salary day to the next. You can set this up later too.</p>
      ${chip('money', true, 'Set it up now', 'Salary day and monthly budget')}${chip('money', false, 'Maybe later', VY ? 'Only Life for now' : 'Only the fitness side for now')}
      <div id="omoney" ${a.money ? '' : 'hidden'}><div class="sect">Salary day</div><div class="daygrid">${Array.from({ length: 31 }, (_, i) => `<button class="${a.cycleDay === i + 1 ? 'on' : ''}" data-cd="${i + 1}">${i + 1}</button>`).join('')}</div>
      <div class="sect">Monthly budget</div><div class="amt"><span>₹</span><input id="obud" inputmode="numeric" placeholder="40000" value="${esc(String(a.budget))}"></div></div>`;
    Moves.mount(ob);
  };
  const read = () => {
    if (ORD[step] === 0) a.name = ($('#on', scr) || {}).value ? $('#on', scr).value.trim() : a.name;
    if (ORD[step] === 1) { const kg = parseFloat($('#okg', scr).value), cm = parseFloat($('#ocm', scr).value); a.kg = isNaN(kg) ? '' : kg; a.cm = isNaN(cm) ? '' : (a.unit === 'lb' ? cm * 2.54 : cm); }
    if (ORD[step] === 3 && a.money) { const b = parseFloat($('#obud', scr).value); a.budget = isNaN(b) ? '' : b; }
  };
  const finish = () => {
    S.name = a.name; S.unit = a.unit; S.goal = a.goal; S.stepGoal = a.stepGoal;
    if (a.cm) S.height = Math.round(a.cm);
    if (a.kg) { const kg = a.unit === 'lb' ? a.kg / KG_LB : a.kg; body.push({ id: uid(), at: Date.now(), date: dkey(new Date()), kg: Math.round(kg * 10) / 10 }); saveBody(); }
    if (a.money && a.budget >= 100) { const m = Money.data; m.setup = true; m.cycleDay = a.cycleDay; m.budget = Math.round(a.budget); Money.data = m; }
    saveSettings(); close();
    toast(a.name ? `All set, ${a.name}!` : 'All set!');
  };
  paint();
  scr.addEventListener('click', e => {
    const o = e.target.closest('[data-k]'); if (o) { a[o.dataset.k] = o.dataset.v === 'true' ? true : o.dataset.v === 'false' ? false : o.dataset.v; return paint(); }
    const u = e.target.closest('[data-u]'); if (u) { read(); a.unit = u.dataset.u; return paint(); }
    const sg = e.target.closest('[data-sg]'); if (sg) { a.stepGoal = +sg.dataset.sg; return paint(); }
    const cd = e.target.closest('[data-cd]'); if (cd) { read(); a.cycleDay = +cd.dataset.cd; return paint(); }
    const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'skip') return close();
    if (b.dataset.a === 'back') { read(); step = Math.max(0, step - 1); return paint(); }
    if (b.dataset.a === 'next') { read(); tap(); if (step === N - 1) return finish(); step++; paint(); }
  });
}
view.addEventListener('click', e => { if (currentTab.startsWith('m-')) Money.handleClick(e); else if (currentTab.startsWith('l-')) Life.handleClick(e); });
function rerenderKeepScroll() { const t = view.scrollTop; render(); view.scrollTop = t; }
const topbar = (title, right = '') => `<header class="topbar"><h1>${esc(title)}</h1>${right ? `<div class="tb-right">${right}</div>` : ''}</header>`;

function timerCard(t, { menuBtn = true } = {}) {
  return `<div class="tcard" data-id="${t.id}">
    <span class="bar" style="background:${t.color}"></span>
    <button class="main" data-act="start">
      <span class="row1"><span class="dur" style="color:${t.color}">${fmt(totalOf(t))}</span><span class="name">${esc(t.name)}</span></span>
      ${t.desc ? `<span class="desc">${esc(t.desc)}</span>` : ''}
    </button>
    ${menuBtn ? `<button class="more" data-act="menu" aria-label="Options">${ic('more')}</button>` : ''}
  </div>`;
}
const findTimer = id => timers.find(t => t.id === id) || allTemplates().find(t => t.id === id);

/* ---------- Today ---------- */
// Walking more than the step-workout target (e.g. 10,000) counts that day as a workout, so the streak continues.
const isStepWorkout = k => S.stepWorkout !== false && stepsOn(k) >= (S.stepWorkoutGoal || 10000);
const stepWorkoutDays = () => S.stepWorkout === false ? [] : Object.entries(STP.days).filter(([, v]) => v >= (S.stepWorkoutGoal || 10000)).map(([k]) => k);
function streakRecordHtml(st) {
  const ls = st.lastStreak, br = st.bestRun; if (!ls && !(br && br.len > st.cur)) return '';
  const fmtD = k => k ? parseKey(k).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : '';
  const target = ls && ls.len >= st.cur ? ls.len : (br && br.len > st.cur ? br.len : 0);
  return `<div class="srec">
    ${ls ? `<span><small>Last streak</small><b>${ls.len} ${ls.len === 1 ? 'day' : 'days'}</b><em>${fmtD(ls.from)}–${fmtD(ls.to)}</em></span>` : ''}
    ${br ? `<span><small>Best ever</small><b>${br.len} ${br.len === 1 ? 'day' : 'days'}</b><em>${fmtD(br.from)}–${fmtD(br.to)}</em></span>` : ''}
    ${target ? `<p>${target - st.cur + 1} more ${target - st.cur + 1 === 1 ? 'day' : 'days'} to beat your ${ls && target === ls.len ? 'last streak' : 'best'}.</p>` : st.cur && br && st.cur >= br.len ? '<p>This is your best streak ever. 🏆</p>' : ''}
  </div>`;
}
function computeStats() {
  const stepDays = stepWorkoutDays();
  const days = new Set([...log.map(x => x.date), ...stepDays]);
  const today = today0();
  let cur = 0; let d = new Date(today);
  if (!days.has(dkey(d))) d = addDays(d, -1);
  // Streak freeze: one missed day per week doesn't break the streak (Settings → Streak freeze).
  const wkOf = x => dkey(addDays(x, -((x.getDay() - S.weekStart + 7) % 7)));
  const frozen = new Set(); let freezes = 0;
  for (let guard = 0; guard < 4000; guard++) {
    if (days.has(dkey(d))) { cur++; d = addDays(d, -1); continue; }
    const prev = addDays(d, -1);
    if (S.streakFreeze !== false && cur > 0 && days.has(dkey(prev)) && !frozen.has(wkOf(d))) { frozen.add(wkOf(d)); freezes++; d = prev; continue; }
    break;
  }
  let best = 0, run = 0, prev = null; const runs = []; let runStart = null;
  [...days].sort().forEach(k => { const dt = parseKey(k); if (prev && Math.round((dt - prev) / 864e5) === 1) run++; else { if (run) runs.push({ len: run, from: runStart, to: dkey(prev) }); run = 1; runStart = k; } best = Math.max(best, run); prev = dt; });
  if (run) runs.push({ len: run, from: runStart, to: dkey(prev) });
  // "Last streak": the most recent streak that has ended. A new streak replaces it when it ends.
  const liveEnd = cur > 0 ? runs[runs.length - 1] : null;
  const ended = runs.filter(r => r !== liveEnd);
  const lastStreak = ended.length ? ended[ended.length - 1] : null;
  const bestRun = runs.reduce((a, r) => (r.len > (a ? a.len : 0) ? r : a), null);
  const offset = (today.getDay() - S.weekStart + 7) % 7;
  const weekStart = addDays(today, -offset);
  const inRange = (from, to) => log.filter(x => { const dt = parseKey(x.date); return dt >= from && dt < to; });
  const wk = inRange(weekStart, addDays(weekStart, 7));
  const mStart = new Date(today.getFullYear(), today.getMonth(), 1), mEnd = new Date(today.getFullYear(), today.getMonth() + 1, 1);
  const mo = inRange(mStart, mEnd);
  const sum = a => a.reduce((s, x) => s + (x.dur || 0), 0);
  const bars = []; for (let i = 0; i < 7; i++) { const dt = addDays(weekStart, i); const k = dkey(dt); bars.push({ k, dt, label: WD[dt.getDay()][0], mins: Math.round(sum(log.filter(x => x.date === k)) / 60), today: k === dkey(today), future: dt > today }); }
  return { days, stepDays: new Set(stepDays), cur, freezes, best, lastStreak, bestRun, runs, weekStart, wkCount: new Set(wk.map(x => x.date)).size, wkSessions: wk.length, wkMin: sum(wk), moCount: mo.length, moDays: new Set(mo.map(x => x.date)).size, moMin: sum(mo), bars, doneToday: days.has(dkey(today)) };
}

function itemDoneToday(it) {
  const k = dkey(new Date());
  const todays = log.filter(x => x.date === k);
  if (it.type === 'gym') return todays.some(x => x.kind === 'gym');
  if (it.type === 'prog') return todays.some(x => x.prog && x.prog.key === it.key);
  if (it.type === 'wk') return todays.some(x => x.wk === it.ref || x.title === it.name);
  return todays.some(x => x.title === it.name);
}
const itemIcon = t => t === 'timer' ? 'timer' : t === 'gym' || t === 'prog' || t === 'wk' ? 'dumbbell' : 'run';

/* Today: greeting, Next up, rings, then cards in your own order. */
const TODAY_CARDS = [
  ['plan', "Today's plan"], ['adherence', 'This week: sessions & sets'], ['ready', 'Sleep & readiness'], ['strength', 'Strength progress'], ['checkin', 'Daily check-in'], ['money', 'Money left (also on the Money side)'],
  ['fuel', 'Protein & water buttons'], ['program', 'My program'], ['steps', 'Steps details'], ['quick', 'Quick start'], ['quote', 'Quote of the day'], ['last', 'Last workout'],
];
// 7.7: first time only, show 4 cards on Today; the rest are one tap away in "Customise Today".
if (!S.todayV77) { if (!Array.isArray(S.todayOrder)) S.todayHidden = TODAY_CARDS.map(c => c[0]).filter(id => !['plan', 'checkin', 'steps', 'last'].includes(id)); S.todayV77 = true; try { saveSettings(); } catch (e) { /* settings not ready */ } }
function todayOrder() {
  const saved = Array.isArray(S.todayOrder) ? S.todayOrder.filter(id => TODAY_CARDS.some(c => c[0] === id)) : [];
  return [...saved, ...TODAY_CARDS.map(c => c[0]).filter(id => !saved.includes(id))];
}
const RING_R = 24, RING_L = 2 * Math.PI * RING_R;
function miniRing(id, label, val, sub, pct, color, off) {
  return `<button class="tring ${off ? 'off' : ''}" data-ring="${id}" aria-label="${esc(label)}: ${esc(val)}"><span class="trw"><svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="${RING_R}" class="trk"/><circle cx="30" cy="30" r="${RING_R}" class="bar" style="stroke:${color};stroke-dasharray:${RING_L.toFixed(1)};stroke-dashoffset:${(RING_L * (1 - Math.min(1, pct))).toFixed(1)}"/></svg>
    <b>${esc(val)}</b></span><span class="trl">${esc(label)}</span><small>${esc(sub)}</small></button>`;
}
function paintRings() { const r = $('.trings', view); if (r) r.outerHTML = ringsHtml(); }
function ringsHtml() {
  const h = Health.today();
  const steps = STP.today || stepsOn(dkey(new Date()));
  const k = n => n >= 10000 ? Math.round(n / 1000) + 'k' : n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(Math.round(n));
  return `<div class="trings">
    ${miniRing('steps', 'Steps', STP.enabled || steps ? k(steps) : 'Off', STP.enabled || steps ? `of ${k(S.stepGoal)}` : 'Tap to turn on', S.stepGoal ? steps / S.stepGoal : 0, 'var(--accent)', !STP.enabled && !steps)}
    ${miniRing('protein', 'Protein', Math.round(h.p) + 'g', `of ${h.tp} g`, h.tp ? h.p / h.tp : 0, '#FF9F1C')}
    ${miniRing('water', 'Water', String(Math.round(h.w / 100) / 10).replace(/\.0$/, '') + 'L', `of ${String(h.tw / 1000).replace(/\.0+$/, '')} L`, h.tw ? h.w / h.tw : 0, '#4D8DFF')}
    ${miniRing('sleep', 'Sleep', h.slept ? `${Math.floor(h.sleepH)}h${pad(Math.round((h.sleepH % 1) * 60))}` : 'Log', h.ready ? `ready ${h.ready.score}` : 'last night', h.sleepH / 8, '#9D8CFF', !h.slept)}
  </div>`;
}
// Suggest an easier day after short sleep or a very hard day yesterday (only before you've trained today).
function restAdvice(st) {
  if (st.doneToday || S.restTips === false || DB.get('easyskip', '') === dkey(new Date())) return null;
  let h = 0; try { h = Health.today().sleepH || 0; } catch (e) { /* no sleep data */ }
  const y = dkey(addDays(new Date(), -1)); const yd = log.filter(x => x.date === y);
  const ymin = Math.round(yd.reduce((a, x) => a + (x.dur || 0), 0) / 60);
  const ysets = yd.reduce((a, x) => a + (x.exercises || []).reduce((b, ex) => b + (ex.sets || []).length, 0), 0);
  const why = h && h < 6 ? `You slept ${Math.round(h * 10) / 10} h last night` : ysets >= 25 || ymin >= 90 ? `Yesterday was a big session (${ysets ? ysets + ' sets' : ymin + ' min'})` : '';
  if (!why) return null;
  return { tag: 'Take it easier today', title: 'Mobility & light movement', sub: `${why}. A gentle session helps you recover and keeps the streak.`, btn: 'Gentle yoga', act: 'yoga', icon: 'lotus', more: 'Or train lighter than usual' };
}
function nextUp(st, day, draft) {
  const dow = new Date().getDay();
  const cs = Coach.pendingSession();
  if (cs) { const n = Object.values(cs.done || {}).reduce((a, x) => a + (x || []).filter(y => y && !y.skipped && (y.r > 0 || y.t > 0)).length, 0); return { tag: 'Unfinished workout', title: cs.w.name, sub: `${n} set${n === 1 ? '' : 's'} done so far`, btn: 'Resume', act: 'coachresume', icon: 'play' }; }
  if (draft) return { tag: 'In progress', title: draft.title || 'Gym workout', sub: `${draft.exercises.length} exercises logged so far`, btn: 'Resume', act: 'resume', icon: 'dumbbell' };
  const easy = restAdvice(st); if (easy) return easy;
  if (hasPlan() && day && !day.rest && day.items.length) {
    const i = day.items.findIndex(it => !itemDoneToday(it));
    if (i >= 0) {
      const it = day.items[i]; const t = it.type === 'timer' ? findTimer(it.ref) : null; const pi = it.type === 'prog' ? Program.sessionInfo(it.key) : null;
      const sub = it.type === 'timer' ? (t ? `${Yoga.timers.some(y => y.id === it.ref) ? 'Yoga' : 'Timer'} · ${Math.round(totalOf(t) / 60)} min` : '') : it.type === 'prog' && pi ? `Week ${pi.week} of ${pi.weeks} · ${pi.n} exercises · ~${pi.min} min` : it.type === 'wk' ? (() => { const w = Coach.byId(it.ref); return w ? `Workout · ${w.blocks.reduce((n, b) => n + b.items.length, 0)} moves` : 'Workout not found'; })() : it.type === 'gym' ? 'Gym session' : 'From your weekly plan';
      return { tag: `Today · ${WDL[dow]}`, title: it.name, sub, btn: 'Start', act: 'pi', idx: i, icon: it.type === 'timer' ? 'timer' : 'play', more: day.items.length > 1 ? `${day.items.length - i - 1} more after this` : '' };
    }
    return { tag: 'All done', title: 'Today’s plan is complete', sub: `${st.cur}-day streak. Rest well or add a short stretch.`, btn: 'Stretch', act: 'yoga', icon: 'lotus', done: true };
  }
  if (hasPlan() && (!day || day.rest)) return { tag: 'Rest day', title: 'Recover and recharge', sub: 'A gentle yoga flow helps you bounce back faster.', btn: 'Yoga', act: 'yoga', icon: 'lotus', calm: true };
  return { tag: 'Ready when you are', title: 'Pick a guided workout', sub: 'Dumbbells, barbell or no equipment. The voice counts every rep.', btn: 'Browse', act: 'workouts', icon: 'play', alt: 'Plan my week', altAct: 'plan' };
}
// This week at a glance: training days done vs planned, and hard sets per muscle.
function adherenceHtml() {
  const t0 = today0(); const ws = S.weekStart ?? 1; const start = addDays(t0, -((t0.getDay() - ws + 7) % 7));
  let planned = 0, done = 0; const doneDays = new Set(log.filter(x => x.kind !== 'note' && parseKey(x.date) >= start).map(x => x.date));
  for (let i = 0; i < 7; i++) { const d = addDays(start, i); const p = plan && plan[d.getDay()]; if (p && !p.rest && p.items.length) planned++; }
  done = doneDays.size;
  const sets = Health.muscleSets(7); const top = Object.entries(sets).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 4);
  if (!planned && !done) return '';
  const pct = planned ? Math.min(1, done / planned) : (done ? 1 : 0);
  return `<div><div class="sect"><span>This week</span><button class="linkbtn" data-a="cal">Calendar</button></div><div class="block adh">
    <div class="adh-top"><b>${done}${planned ? ` of ${planned}` : ''}</b><span>training day${(planned || done) === 1 ? '' : 's'} ${planned ? 'done' : 'logged'}</span></div>
    <div class="adh-bar" role="progressbar" aria-valuenow="${Math.round(pct * 100)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${Math.round(pct * 100)}%"></i></div>
    ${top.length ? `<div class="adh-sets">${top.map(([m, v]) => `<span><b>${v}</b> ${esc(m)} sets</span>`).join('')}</div>` : '<p class="hint" style="margin:8px 0 0">Log sets in a workout to see weekly sets per muscle.</p>'}
  </div></div>`;
}
// Strength trend: best estimated 1-rep max in the last 4 weeks vs the 4 weeks before.
function strengthHtml() {
  const now = today0(), a = addDays(now, -27), b = addDays(now, -55);
  const best = {};
  log.forEach(x => { if (!x.exercises) return; const d = parseKey(x.date); if (d < b) return; const win = d >= a ? 'cur' : 'prev';
    x.exercises.forEach(ex => (ex.sets || []).forEach(st => { if (!(st.w > 0 && st.r > 0)) return; const v = e1rm(st.w, st.r); const o = best[ex.name] = best[ex.name] || { cur: 0, prev: 0, n: 0 }; o[win] = Math.max(o[win], v); o.n++; })); });
  const rows = Object.entries(best).filter(([, o]) => o.cur).sort((x, y) => y[1].n - x[1].n).slice(0, 3);
  if (!rows.length) return '';
  return `<div><div class="sect"><span>Strength</span><button class="linkbtn" data-a="progress">Progress</button></div><div class="block" style="padding:0">${rows.map(([n, o]) => { const ch = o.prev ? Math.round((o.cur - o.prev) / o.prev * 100) : null;
    return `<button class="srow" data-hist="${esc(n)}"><span class="wkth">${Moves.thumb(n)}</span><span class="wkt"><b>${esc(n)}</b><span>Best est. 1-rep max ${wOut(o.cur)} ${wUnit()} · last 4 weeks</span></span><span class="sr ${ch > 0 ? 'up' : ch < 0 ? 'down' : ''}">${ch == null ? 'New' : ch > 0 ? `▲ ${ch}%` : ch < 0 ? `▼ ${-ch}%` : '= same'}</span></button>`; }).join('')}</div></div>`;
}
function viewToday() {
  const st = computeStats();
  const now = new Date();
  const h = now.getHours();
  const hi = h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const dow = now.getDay();
  const day = plan && plan[dow];
  const draft = DB.get('gymdraft', null);
  const last = log.slice().sort((a, b) => b.at - a.at)[0];
  const daysSinceBackup = S.lastBackup ? Math.floor((Date.now() - S.lastBackup) / 864e5) : null;
  const needBackup = (log.length >= 5 || Life.rawData.notes.length >= 5) && (daysSinceBackup === null || daysSinceBackup >= 7);
  const nu = nextUp(st, day, draft);
  let planHtml;
  if (!hasPlan()) {
    planHtml = `<div class="rest-day"><b>No weekly plan yet.</b> Pick what you train on each day and get a reminder at your chosen time.</div>
      <div style="padding:0 16px 16px"><button class="btn primary" data-a="plan">Plan my week</button></div>`;
  } else if (!day || day.rest) {
    const nextIdx = [1, 2, 3, 4, 5, 6].map(i => (dow + i) % 7).find(d => plan[d] && !plan[d].rest && plan[d].items.length);
    planHtml = `<div class="rest-day"><b>Rest day.</b> Recovery is part of training.${nextIdx != null ? ` Next up on ${WDL[nextIdx]}: ${esc(plan[nextIdx].items.map(i => i.name).join(', '))}.` : ''}</div>`;
  } else if (!day.items.length) {
    planHtml = `<div class="rest-day">Nothing planned for today. Tap <b>Edit plan</b> to add something.</div>`;
  } else {
    planHtml = day.items.map((it, i) => {
      const done = itemDoneToday(it);
      const t = it.type === 'timer' ? findTimer(it.ref) : null;
      const pi = it.type === 'prog' ? Program.sessionInfo(it.key) : null;
      const sub = it.type === 'timer' ? (t ? `Timer · ${fmt(totalOf(t))}` : 'Timer not found') : it.type === 'wk' ? (() => { const w = Coach.byId(it.ref); return w ? `Workout · ${w.blocks.reduce((n, b) => n + b.items.length, 0)} moves` : 'Workout not found'; })() : it.type === 'gym' ? 'Gym session · sets & reps' : it.type === 'prog' ? (pi ? `Week ${pi.week}/${pi.weeks}${pi.deload ? ' · Deload' : ''} · ${pi.n} exercises · ~${pi.min} min` : 'Program ended') : 'Activity';
      return `<div class="pitem ${done ? 'done' : ''}"><span class="pi">${ic(it.type === 'timer' && Yoga.timers.some(t => t.id === it.ref) ? 'lotus' : itemIcon(it.type))}</span><span class="pt"><b>${esc(it.name)}</b><span>${done ? 'Done today ✓' : sub}</span></span>
        <button class="go" data-pi="${i}">${done ? 'Again' : it.type === 'note' ? 'Log' : 'Start'}</button></div>`;
    }).join('');
  }
  const rest = hasPlan() && (!day || day.rest);
  const CARD = {
    money: () => Money.todayChip(),
    ready: () => Health.sleepCardHtml(),
    plan: () => `<div><div class="sect">Today's plan</div><div class="plan-card"><div class="ph"><span class="t">${WDL[dow].toUpperCase()}</span>${hasPlan() ? '<button data-a="plan">Edit plan</button>' : ''}</div>${planHtml}</div></div>`,
    checkin: () => Health.checkinHtml(),
    adherence: () => adherenceHtml(),
    strength: () => strengthHtml(),
    fuel: () => Health.fuelHtml(),
    program: () => (Program.programCardHtml() || Program.levelNudge() ? `<div>${Program.programCardHtml()}${Program.levelNudge()}</div>` : ''),
    steps: () => stepsCardHtml(),
    quick: () => `<div><div class="sect">Quick start</div><div class="quick">
      <button class="qa" data-a="workouts"><span class="qi">${ic('play')}</span><b>Guided workouts</b><span>Templates or build your own</span></button>
      <button class="qa" data-a="gym"><span class="qi">${ic('dumbbell')}</span><b>Gym log</b><span>Sets, reps &amp; weight</span></button>
      <button class="qa" data-a="yoga"><span class="qi">${ic('lotus')}</span><b>Yoga &amp; mobility</b><span>Follow-along flows</span></button>
      <button class="qa" data-a="rest"><span class="qi">${ic('pausebars')}</span><b>Rest timer</b><span>:30 to 4:00</span></button>
      <button class="qa" data-a="sw"><span class="qi">${ic('stopwatch')}</span><b>Stopwatch</b><span>Count up with laps</span></button>
      <button class="qa" data-a="weight"><span class="qi">${ic('scale')}</span><b>Log weight</b><span>${body.length ? `Last: ${wOut(latestBody().kg)} ${wUnit()}` : 'Track your body weight'}</span></button>
    </div></div>`,
    quote: () => artCard(rest ? 'night' : TRAIN_SCENES[dayIndex(TRAIN_SCENES.length, 3)], rest ? pickQuote('rest') : pickQuote('train'), { tag: rest ? 'Rest day' : 'Today’s push', small: true }),
    last: () => (last ? `<div><div class="sect">Last workout</div>${entryCard(last)}</div>` : ''),
  };
  const hidden = new Set(S.todayHidden || []);
  const cards = todayOrder().filter(id => !hidden.has(id)).map(id => CARD[id]()).filter(Boolean).map(x => `<div class="tcardw">${x}</div>`).join('');
  view.innerHTML = `<div class="page today" style="padding-top:12px">
    <div class="hello2"><div><div class="hi">${hi}${S.name ? ', ' + esc(S.name) : ''}</div><div class="dt">${now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</div></div>
      <button class="streak2 ${fireTier(st.cur)}" data-a="cal" aria-label="${st.cur} day streak"><span>🔥</span><b>${st.cur}</b></button></div>
    <div class="week">${st.bars.map(b => {
      const planned = plan && plan[b.dt.getDay()] && !plan[b.dt.getDay()].rest && plan[b.dt.getDay()].items.length;
      const done = st.days.has(b.k);
      return `<div class="w ${done ? 'done' : ''} ${b.today ? 'today' : ''} ${planned && !done ? 'plan' : ''}">${WD[b.dt.getDay()].slice(0, 2)}<i>${done ? ic('check') : b.dt.getDate()}</i></div>`;
    }).join('')}</div>
    <div class="nextup ${nu.done ? 'done' : ''} ${nu.calm ? 'calm' : ''}">
      <div class="nu-t"><span class="nu-tag">${esc(nu.tag)}</span><b>${esc(nu.title)}</b><span>${esc(nu.sub)}${nu.more ? ' · ' + esc(nu.more) : ''}</span>
        ${nu.alt ? `<button class="nu-alt" data-a="${nu.altAct}">${esc(nu.alt)} →</button>` : ''}</div>
      <button class="nu-go" data-a="nu">${ic(nu.icon)}<span>${esc(nu.btn)}</span></button>
    </div>
    ${ringsHtml()}
    ${draft && nu.act !== 'resume' ? `<button class="nudge" data-a="resume" style="border-color:var(--accent-line)">${ic('dumbbell')}<span><b>Gym workout in progress.</b> ${esc(draft.title || 'Gym workout')} · ${draft.exercises.length} exercises. Tap to continue.</span></button>` : ''}
    ${cards}
    ${needBackup ? `<button class="nudge" data-a="backup">${ic('upload')}<span><b>Back up your data.</b> ${daysSinceBackup === null ? 'You haven\'t made a backup yet.' : `Last backup was ${daysSinceBackup} days ago.`} Takes 5 seconds.</span></button>` : ''}
    <button class="tcustom" data-a="customise">${ic('sliders')}Add or remove cards</button>
  </div>`;
  view.querySelector('.page').addEventListener('click', e => {
    const hh = e.target.closest('[data-h]'); if (hh) return Health.handle(hh);
    const rg = e.target.closest('[data-ring]');
    if (rg) { const r = rg.dataset.ring; if (r === 'steps') return STP.enabled ? go('progress') : enableSteps(); if (r === 'sleep') return Health.handle({ dataset: { h: 'sleep' } }); return Health.handle({ dataset: { h: 'nut' } }); }
    const pi = e.target.closest('[data-pi]');
    if (pi) return startPlanItem(day.items[+pi.dataset.pi]);
    const eid = e.target.closest('[data-eid]');
    if (eid) return openEntry(log.find(x => x.id === eid.dataset.eid));
    const hs = e.target.closest('[data-hist]'); if (hs) return Coach.history(hs.dataset.hist);
    const b = e.target.closest('[data-a]'); if (!b) return;
    switch (b.dataset.a) {
      case 'progress': return go('progress');
      case 'coachresume': return Coach.offerResume();
      case 'nu':
        if (nu.act === 'pi') return startPlanItem(day.items[nu.idx]);
        if (nu.act === 'resume') return openGym({});
        if (nu.act === 'coachresume') return Coach.offerResume();
        if (nu.act === 'yoga') return Yoga.openPicker();
        if (nu.act === 'workouts') { timersSeg = 'wk'; return go('timers'); }
        return;
      case 'cal': return go('calendar');
      case 'customise': return customiseToday();
      case 'plan': return openPlanEditor();
      case 'gym': return openGym({});
      case 'resume': return openGym({});
      case 'sw': return startStopwatch();
      case 'rest': return quickRestSheet();
      case 'weight': return openBodyEntry(null);
      case 'yoga': return Yoga.openPicker();
      case 'myprog': timersSeg = 'prog'; return go('timers');
      case 'workouts': timersSeg = 'wk'; return go('timers');
      case 'money': return Money.openMoney('home');
      case 'backup': return exportBackup();
      case 'steps-on': return enableSteps();
      case 'stepbat': return stepsBattery();
      case 'prog-new': case 'prog-next': case 'prog-level': return Program.handleAction(b.dataset.a, b);
      case 'steps-go': return go('progress');
    }
  });
  paintStepsCard();
}
function customiseToday() {
  let order = todayOrder(); const hidden = new Set(S.todayHidden || []);
  const s = sheet(`<h2>Customise Today</h2><p class="sub">Show, hide and reorder the cards. Next up and the rings always stay on top.</p><div class="block" style="padding:0" id="tcl"></div>
    <div class="btns two"><button class="btn" data-a="reset">Reset</button><button class="btn primary" data-a="ok">Done</button></div>`);
  const paint = () => { $('#tcl', s.el).innerHTML = order.map((id, i) => { const c = TODAY_CARDS.find(x => x[0] === id); return `<div class="tcrow ${hidden.has(id) ? 'off' : ''}"><button class="tctog" data-tg="${id}" aria-label="Show or hide"><span class="toggle sm ${hidden.has(id) ? '' : 'on'}"></span></button><span class="tcn">${esc(c[1])}</span><button class="round-btn sm" data-up="${i}" aria-label="Move up" ${i ? '' : 'disabled'}>${ic('chevU')}</button><button class="round-btn sm" data-dn="${i}" aria-label="Move down" ${i < order.length - 1 ? '' : 'disabled'}>${ic('chevD')}</button></div>`; }).join(''); };
  paint();
  s.el.addEventListener('click', e => {
    const tg = e.target.closest('[data-tg]'); if (tg) { const id = tg.dataset.tg; hidden.has(id) ? hidden.delete(id) : hidden.add(id); return paint(); }
    const up = e.target.closest('[data-up]'); if (up) { const i = +up.dataset.up; [order[i - 1], order[i]] = [order[i], order[i - 1]]; return paint(); }
    const dn = e.target.closest('[data-dn]'); if (dn) { const i = +dn.dataset.dn; [order[i + 1], order[i]] = [order[i], order[i + 1]]; return paint(); }
    const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'reset') { order = TODAY_CARDS.map(c => c[0]); hidden.clear(); return paint(); }
    S.todayOrder = order; S.todayHidden = [...hidden]; saveSettings(); s.close(); rerenderKeepScroll(); toast('Today screen updated');
  });
}

function startPlanItem(it) {
  if (!it) return;
  if (it.type === 'timer') { const t = findTimer(it.ref); if (!t) { toast('That timer was deleted. Edit your plan.'); return; } return startTimer(t); }
  if (it.type === 'gym') return openGym({ title: it.name });
  if (it.type === 'wk') { const w = Coach.byId(it.ref); if (!w) { toast('That workout was deleted. Edit your plan.'); return; } return Coach.openDetail(w); }
  if (it.type === 'prog') { if (!Program.sessionInfo(it.key)) { toast('This program has ended. Edit your plan.'); return; } return openGym({ progKey: it.key }); }
  openEntry(null, { title: it.name, cat: 'Other', date: dkey(new Date()) });
}

/* ---------- Timers ---------- */
const trainSeg = cur => `<div class="seg seg4">${[['wk', 'Workouts'], ['mine', 'Timers'], ['prog', 'Programs'], ['tpl', 'Templates']].map(([k, n]) => `<button class="${cur === k ? 'on' : ''}" data-seg="${k}">${n}</button>`).join('')}</div>`;
function viewWorkouts() {
  view.innerHTML = topbar('Train') + `<div class="page">${trainSeg('wk')}<div class="sect">Outdoor with GPS</div><div class="routego"><button class="btn" data-rgo="walk">${ic('run')}Outdoor walk</button><button class="btn primary" data-rgo="run">${ic('run')}Outdoor run</button></div>${Coach.listHtml()}</div>`;
  view.querySelector('.page').addEventListener('click', e => {
    const sg = e.target.closest('[data-seg]'); if (sg) { timersSeg = sg.dataset.seg; return render(); }
    Coach.handleList(e);
  });
}
function viewTimers() {
  if (timersSeg === 'prog') return viewProgramTab();
  if (timersSeg === 'wk') return viewWorkouts();
  const mine = timersSeg === 'mine';
  view.innerHTML = topbar('Train') + `<div class="page">
    ${trainSeg(timersSeg)}
    ${mine ? `
    <div class="sect">Outdoor with GPS</div>
    <div class="routego"><button class="btn" data-rgo="walk">${ic('run')}Outdoor walk</button><button class="btn primary" data-rgo="run">${ic('run')}Outdoor run</button></div>
    <div class="sect">Quick rest</div>
    <div class="chips" id="quick">${[30, 45, 60, 90, 120, 180].map(s => `<button class="chip" data-s="${s}">${fmtShort(s)}</button>`).join('')}</div>
    <div class="sect">Timers</div>
    <div class="tcard" data-id="__sw">
      <span class="bar" style="background:${PHASE.prepare}"></span>
      <button class="main" data-act="sw"><span class="row1"><span style="color:${PHASE.prepare}">${ic('stopwatch', 'ico')}</span><span class="name">My Stopwatch</span></span></button>
    </div>
    <div id="list">${timers.map(t => timerCard(t)).join('')}</div>
    ${timers.length ? '' : `<div class="empty"><b>No timers yet</b>Tap + to build one, or save one from Templates.</div>`}`
    : TEMPLATES.map(g => `<div class="sect">${esc(g.group)}</div>${g.items.map(t => timerCard(t)).join('')}`).join('')}
  </div>
  ${mine ? `<button class="fab" id="add" aria-label="New timer">${ic('plus')}</button>` : ''}`;
  if (mine) $('#add').onclick = () => openEditor(null);
  view.querySelector('.page').addEventListener('click', e => {
    const sg = e.target.closest('[data-seg]');
    if (sg) { timersSeg = sg.dataset.seg; return render(); }
    const q = e.target.closest('[data-s]');
    if (q) return startRest(+q.dataset.s);
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'sw') return startStopwatch();
    const id = b.closest('.tcard').dataset.id;
    if (mine) {
      const t = timers.find(x => x.id === id); if (!t) return;
      if (b.dataset.act === 'start') return startTimer(t);
      menu(t.name, [
        { icon: 'play', label: 'Start', run: () => startTimer(t) },
        { icon: 'edit', label: 'Edit', run: () => openEditor(t) },
        { icon: 'copy', label: 'Duplicate', run: () => { const c = clone(t); c.id = uid(); c.name = t.name + ' copy'; timers.splice(timers.indexOf(t) + 1, 0, c); saveTimers(); render(); } },
        { icon: 'chevU', label: 'Move up', run: () => { const i = timers.indexOf(t); if (i > 0) { timers.splice(i, 1); timers.splice(i - 1, 0, t); saveTimers(); render(); } } },
        { icon: 'trash', label: 'Delete', danger: true, run: async () => { if (await confirmBox(`Delete timer "${t.name}"?`, 'Workouts you already did with it stay in your history.', [{ label: 'Delete timer', cls: 'danger', value: 1 }, { label: 'Cancel', cls: 'ghost', value: 0 }])) { timers = timers.filter(x => x !== t); saveTimers(); render(); } } },
      ]);
    } else {
      const t = allTemplates().find(x => x.id === id);
      if (b.dataset.act === 'start') return startTimer(t);
      const copy = () => { const c = clone(t); c.id = uid(); c.sets.forEach(s => { s.id = uid(); s.intervals.forEach(v => (v.id = uid())); }); return c; };
      menu(t.name, [
        { icon: 'play', label: 'Start', run: () => startTimer(t) },
        { icon: 'heart', label: 'Save to My Timers', run: () => { timers.push(copy()); saveTimers(); toast('Saved to My Timers'); } },
        { icon: 'edit', label: 'Customize a copy', run: () => openEditor(copy(), { isNew: true }) },
      ]);
    }
  });
}

function viewProgramTab() {
  view.innerHTML = topbar('Train') + `<div class="page">${trainSeg('prog')}<div id="progbox"></div></div>`;
  Program.viewTab($('#progbox'));
  view.querySelector('.page').addEventListener('click', e => {
    const sg = e.target.closest('[data-seg]'); if (sg) { timersSeg = sg.dataset.seg; return render(); }
    const g = e.target.closest('[data-guide]'); if (g) return Program.guide(g.dataset.guide);
    const yr = e.target.closest('[data-yr]'); if (yr) return Yoga.showRoutine(yr.dataset.yr);
    const b = e.target.closest('[data-a]'); if (b) Program.handleAction(b.dataset.a, b);
  });
}

/* ---------- timer editor ---------- */
function openEditor(src, { isNew = !src } = {}) {
  const d = src ? clone(src) : mk({ name: '' });
  const scr = el(`<section class="screen">
    <header class="topbar"><div class="tb-left"><button class="round-btn" data-a="close" aria-label="Close">${ic('close')}</button></div>
      <h1>${isNew ? 'New Timer' : 'Edit Timer'}</h1>
      <div class="tb-right"><button class="round-btn accent" data-a="save" aria-label="Save">${ic('check')}</button></div></header>
    <div class="scroll"><div class="page" id="ed"></div></div></section>`);
  const ed = $('#ed', scr);
  let dirty = false;
  const close = async (force) => {
    if (!force && dirty) {
      const v = await confirmBox('Discard changes?', '', [{ label: 'Discard', cls: 'danger', value: 1 }, { label: 'Keep editing', cls: 'ghost', value: 0 }]);
      if (!v) return;
    }
    unback(); scr.remove();
  };
  const unback = pushBack(() => close());
  const touch = () => { dirty = true; const tot = $('#tot', ed); if (tot) tot.textContent = fmt(totalOf(d)); };

  const paint = () => {
    ed.innerHTML = `
      <div class="sect" style="margin-top:0"><span>Name</span><span class="total-pill">Total <b id="tot">${fmt(totalOf(d))}</b></span></div>
      <div class="namerow"><input class="field" id="nm" placeholder="TIMER NAME" maxlength="40" value="${esc(d.name)}"><button class="swatch" data-a="color" style="background:${d.color}" aria-label="Color"></button></div>
      <input class="field body" id="ds" placeholder="Short description…" maxlength="80" value="${esc(d.desc)}" style="margin-bottom:12px">
      <div class="block"><button class="row tap" data-a="prepare"><span class="ri" style="color:${PHASE.prepare}">${ic('prepare')}</span><span class="rt"><div class="t">Prepare</div><div class="s">Countdown before you start</div></span><span class="rv">${d.prepare ? fmtShort(d.prepare) : 'OFF'}</span>${ic('chevR', 'chev')}</button></div>
      ${d.sets.map((s, si) => `
        <div class="sethead"><span>SET ${si + 1}</span><button data-a="setmenu" data-si="${si}" aria-label="Set options">${ic('more')}</button></div>
        <div class="block">
          ${s.intervals.map((v, vi) => `<div class="ivrow">
            <button class="dot" data-a="kind" data-si="${si}" data-vi="${vi}" style="color:${PHASE[v.kind]}" aria-label="Toggle work/rest"></button>
            <input class="ivname" data-si="${si}" data-vi="${vi}" value="${esc(v.name)}" maxlength="30" placeholder="${v.kind === 'work' ? 'WORK' : 'REST'}">
            <button class="ivdur" data-a="dur" data-si="${si}" data-vi="${vi}">${fmtShort(v.dur)}</button>
            ${s.intervals.length > 1 ? `<button class="ivdel" data-a="delv" data-si="${si}" data-vi="${vi}" aria-label="Remove">${ic('close')}</button>` : '<span style="width:34px"></span>'}
          </div>`).join('')}
          <button class="addlink" data-a="addv" data-si="${si}">${ic('plus')}<span>Add interval to set</span></button>
          <button class="row tap" data-a="rounds" data-si="${si}" style="border-top:1px solid var(--line)"><span class="ri" style="color:var(--accent-text)">${ic('rounds')}</span><span class="rt"><div class="t">Rounds</div><div class="s">One round is all intervals in this set</div></span><span class="rv">${s.rounds}</span>${ic('chevR', 'chev')}</button>
        </div>`).join('')}
      <button class="addlink dashed" data-a="addset">${ic('addset')}<span>Add set</span></button>
      <div class="block">
        <button class="row tap" data-a="cycles"><span class="ri" style="color:${PHASE.cyclerest}">${ic('rounds')}</span><span class="rt"><div class="t">Cycles</div><div class="s">Number of repetitions of all sets</div></span><span class="rv">${d.cycles}</span>${ic('chevR', 'chev')}</button>
        ${d.cycles > 1 ? `<button class="row tap" data-a="cyclerest"><span class="ri" style="color:${PHASE.cyclerest}">${ic('pausebars')}</span><span class="rt"><div class="t">Rest between cycles</div><div class="s">Recovery interval</div></span><span class="rv">${d.cycleRest ? fmtShort(d.cycleRest) : 'OFF'}</span>${ic('chevR', 'chev')}</button>` : ''}
      </div>
      ${d.cooldown ? `<div class="block"><button class="row tap" data-a="cooldown"><span class="ri" style="color:${PHASE.cooldown}">${ic('snow')}</span><span class="rt"><div class="t">Cooldown</div><div class="s">Cooldown at the end</div></span><span class="rv">${fmtShort(d.cooldown)}</span>${ic('chevR', 'chev')}</button></div>`
        : `<button class="addlink dashed" data-a="cooldown" style="justify-content:space-between"><span style="display:flex;gap:10px;align-items:center"><span style="color:${PHASE.cooldown}">${ic('snow')}</span>Cooldown</span>${ic('plus')}</button>`}
      <div class="block"><button class="set-row" data-a="nolog"><span class="st"><div class="t">Log to calendar</div><div class="s">Record this timer in your workout calendar when it finishes</div></span><span class="toggle ${d.noLog ? '' : 'on'}"></span></button></div>
    `;
  };

  scr.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'nm') { d.name = t.value; dirty = true; }
    else if (t.id === 'ds') { d.desc = t.value; dirty = true; }
    else if (t.classList.contains('ivname')) { d.sets[t.dataset.si].intervals[t.dataset.vi].name = t.value; dirty = true; }
  });
  scr.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a, si = +b.dataset.si, vi = +b.dataset.vi;
    const set = d.sets[si];
    const upd = () => { touch(); paint(); };
    switch (a) {
      case 'close': return close();
      case 'save': {
        d.name = (d.name || '').trim() || 'My Timer';
        d.sets.forEach(s => s.intervals.forEach(v => { v.name = (v.name || '').trim() || (v.kind === 'work' ? 'Work' : 'Rest'); }));
        if (totalOf(d) < 1) { toast('Add at least one interval'); return; }
        const i = timers.findIndex(x => x.id === d.id);
        if (i >= 0) timers[i] = d; else timers.unshift(d);
        saveTimers(); close(true);
        if (currentTab !== 'timers') { timersSeg = 'mine'; go('timers'); } else { timersSeg = 'mine'; render(); }
        toast('Timer saved');
        return;
      }
      case 'color': {
        const s = sheet(`<h2>Color</h2><div class="colors">${COLORS.map(c => `<button data-c="${c}" class="${c === d.color ? 'on' : ''}" style="background:${c}"></button>`).join('')}</div>`);
        s.el.addEventListener('click', ev => { const c = ev.target.closest('[data-c]'); if (c) { d.color = c.dataset.c; s.close(); upd(); } });
        return;
      }
      case 'prepare': return pickDuration('Prepare', d.prepare, v => { d.prepare = v; upd(); }, { allowZero: true, presets: [0, 5, 10, 15, 20, 30] });
      case 'dur': return pickDuration(set.intervals[vi].name || 'Interval', set.intervals[vi].dur, v => { set.intervals[vi].dur = v; upd(); });
      case 'kind': { const v = set.intervals[vi]; const wasDefault = !v.name || v.name === 'Work' || v.name === 'Rest'; v.kind = v.kind === 'work' ? 'rest' : 'work'; if (wasDefault) v.name = v.kind === 'work' ? 'Work' : 'Rest'; return upd(); }
      case 'delv': set.intervals.splice(vi, 1); return upd();
      case 'addv': { const last = set.intervals[set.intervals.length - 1]; const k = last && last.kind === 'work' ? 'rest' : 'work'; set.intervals.push(iv(k === 'work' ? 'Work' : 'Rest', k, k === 'work' ? 30 : 15)); return upd(); }
      case 'rounds': return pickNumber('Rounds', set.rounds, v => { set.rounds = v; upd(); });
      case 'addset': d.sets.push({ id: uid(), intervals: [iv('Work', 'work', 30), iv('Rest', 'rest', 30)], rounds: 3 }); upd(); setTimeout(() => { const sc = $('.scroll', scr); sc.scrollTop = sc.scrollHeight; }, 30); return;
      case 'setmenu': return menu(`Set ${si + 1}`, [
        { icon: 'copy', label: 'Duplicate set', run: () => { const c = clone(set); c.id = uid(); c.intervals.forEach(v => (v.id = uid())); d.sets.splice(si + 1, 0, c); upd(); } },
        ...(si > 0 ? [{ icon: 'chevU', label: 'Move up', run: () => { d.sets.splice(si, 1); d.sets.splice(si - 1, 0, set); upd(); } }] : []),
        ...(d.sets.length > 1 ? [{ icon: 'trash', label: 'Delete set', danger: true, run: () => { d.sets.splice(si, 1); upd(); } }] : []),
      ]);
      case 'cycles': return pickNumber('Cycles', d.cycles, v => { d.cycles = v; upd(); });
      case 'cyclerest': return pickDuration('Rest between cycles', d.cycleRest, v => { d.cycleRest = v; upd(); }, { allowZero: true, presets: [0, 30, 45, 60, 90, 120, 180] });
      case 'cooldown': return pickDuration('Cooldown', d.cooldown || 120, v => { d.cooldown = v; upd(); }, { allowZero: true, presets: [0, 60, 120, 180, 300] });
      case 'nolog': d.noLog = !d.noLog; return upd();
    }
  });
  paint();
  layer.appendChild(scr);
  if (isNew && !src) setTimeout(() => $('#nm', scr).focus(), 250);
}

/* ---------- run engine ---------- */
const RING_C = 2 * Math.PI * 47;
const Run = {
  cur: null, timerId: null,
  tick() {
    const R = Run.cur; if (!R) return;
    if (R.mode === 'sw') return renderSW();
    const e = R.elapsed();
    if (e >= R.total) return finishRun();
    const idx = R.locate(e);
    const quiet = R.resync || !appVisible;
    if (idx !== R.idx) { R.idx = idx; R.lastSec = null; R.halfDone = false; onPhase(idx, !quiet); }
    R.resync = false;
    const st = R.steps[idx];
    const rem = R.cum[idx + 1] - e;
    const sec = Math.ceil(rem / 1000);
    if (sec !== R.lastSec) {
      if (R.lastSec !== null && R.running && !quiet) {
        if (S.countdown && sec <= 3 && sec >= 1 && st.dur >= 5 && st.kind !== 'ease') {
          if (S.voiceCount && S.voice) say(String(sec)); else Snd.tick();
        }
        if (S.halfway && st.kind === 'work' && st.dur >= 20 && !R.halfDone && sec === Math.ceil(st.dur / 2) && Date.now() - lastSpeak > 1500) { R.halfDone = true; say('Halfway'); }
      }
      R.lastSec = sec;
    }
    paintRun(e, idx, rem);
  },
};

function makeRun(timer, mode) {
  const steps = mode === 'timer' ? buildSteps(timer) : [];
  const cum = [0]; steps.forEach(s => cum.push(cum[cum.length - 1] + s.dur * 1000));
  return {
    mode, timer, steps, cum, total: cum[cum.length - 1], base: 0, since: 0, running: false, idx: -1, lastSec: null, laps: [], resync: false, locked: false,
    elapsed() { return this.base + (this.running ? Date.now() - this.since : 0); },
    locate(e) { let i = 0; while (i < this.steps.length - 1 && e >= this.cum[i + 1]) i++; return i; },
    seek(ms) { this.base = clamp(ms, 0, this.total || ms); if (this.running) this.since = Date.now(); this.idx = -1; this.resync = !this.running; },
  };
}

function startTimer(t, { autostart = false } = {}) {
  if (totalOf(t) < 1) { toast('This timer has no intervals'); return; }
  openRun(makeRun(clone(t), 'timer'));
  if (autostart) togglePlay();
}
function startStopwatch() { openRun(makeRun({ id: '__sw', name: 'My Stopwatch', color: PHASE.stopwatch }, 'sw')); }

let runEl = null, unbackRun = null;
function openRun(R) {
  closeRunUI();
  Run.cur = R;
  const sw = R.mode === 'sw';
  runEl = el(`<section class="run">
    <div class="run-top">
      <button class="run-close" data-a="x" aria-label="Close">${ic('close')}</button>
      <div class="run-meta"><div class="tot" id="rtot"></div><div class="nm">${esc(R.timer.name)}</div></div>
    </div>
    <div class="run-main" id="rmain">
      <div class="run-flash" id="rflash"></div>
      <div class="run-tools">
        ${sw ? `<button data-a="swreset">${ic('reset')}<span>RESET</span></button>` : `<button data-a="edit">${ic('sliders')}<span>EDIT</span></button>`}
        <button data-a="lock" class="lockbtn" aria-label="Lock screen">${ic('unlock')}<span>LOCK</span></button>
        <button data-a="sound"><span>${S.beeps || S.voice ? 'SOUND' : 'MUTED'}</span>${ic(S.beeps || S.voice ? 'sound' : 'mute')}</button>
      </div>
      <div class="run-center">
        <div class="ring-wrap ${R.timer.yoga ? 'has-fig' : ''}">
          <svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><circle class="trk" cx="50" cy="50" r="47"/><circle class="bar" id="rring" cx="50" cy="50" r="47" stroke-dasharray="${RING_C}" stroke-dashoffset="${RING_C}"/></svg>
          ${R.timer.yoga ? '<div class="run-fig" id="rfig"></div><div class="breath" id="rbreath"></div>' : ''}
          <div class="run-label" id="rlabel"></div>
          <div class="run-digits" id="rdig">00:00</div>
          <div class="run-sub" id="rsub"></div>
        </div>
        ${sw ? '<div class="laps" id="rlaps"></div>' : ''}
        <div class="run-hint" id="rhint">Tap anywhere to start</div>
      </div>
      <div class="run-foot">
        ${sw ? '<span></span>' : `<button data-a="prev" aria-label="Previous interval">${ic('prev')}</button><button data-a="inspect"><span>INSPECT INTERVALS</span>${ic('list')}</button><button data-a="next" aria-label="Next interval">${ic('next')}</button>`}
      </div>
    </div>
    <div class="run-next" id="rnext"><span class="k" id="rnk">UP NEXT</span><span class="v" id="rnv"></span></div>
    <div class="run-bottom">
      <div class="run-stat"><div class="k" id="rlk">${sw ? 'LAPS' : R.timer.yoga ? 'POSES LEFT' : 'ROUNDS LEFT'}</div><div class="v" id="rl" style="color:${S.accent}">0</div></div>
      <button class="run-play" data-a="play" id="rplay" aria-label="Play">${ic('play')}</button>
      <div class="run-stat"><div class="k" id="rck">${sw ? 'LAP' : R.timer.yoga ? 'MIN LEFT' : 'CYCLES LEFT'}</div><div class="v" id="rc" style="color:${PHASE.cyclerest}">0</div></div>
    </div>
  </section>`);
  if (sw) { $('#rnk', runEl).textContent = 'TAP'; $('#rnv', runEl).textContent = 'LAP'; $('#rnext', runEl).dataset.a = 'lap'; }
  runEl.addEventListener('click', onRunClick);
  layer.appendChild(runEl);
  unbackRun = pushBack(() => { if (Run.cur && Run.cur.locked) return showLockMsg(); askClose(); });
  Run.timerId = setInterval(Run.tick, 100);
  if (!sw) { R.idx = -1; Run.tick(); } else renderSW();
  if (S.background) BG.ensurePermission();
}

function closeRunUI() {
  clearInterval(Run.timerId); Run.timerId = null;
  clearTimeout(autoCloseT);
  if (runEl) { runEl.remove(); runEl = null; }
  if (unbackRun) { unbackRun(); unbackRun = null; }
  Awake.off(); BG.cancel();
  Run.cur = null;
}

function setPlayIcon(running) {
  const b = $('#rplay', runEl); if (!b) return;
  const want = running ? 'pause' : 'play';
  if (b.dataset.i !== want) { b.dataset.i = want; b.innerHTML = ic(want); b.setAttribute('aria-label', running ? 'Pause' : 'Play'); }
  const hint = $('#rhint', runEl);
  if (hint) hint.textContent = Run.cur && Run.cur.locked ? 'Locked' : running ? 'Tap anywhere to pause' : (Run.cur && Run.cur.elapsed() ? 'Paused · tap to resume' : 'Tap anywhere to start');
}

function togglePlay() {
  const R = Run.cur; if (!R) return;
  Snd.unlock();
  if (R.running) { R.base = R.elapsed(); R.running = false; Awake.off(); }
  else {
    R.since = Date.now(); R.running = true; Awake.on();
    if (R.mode === 'timer' && R.base === 0) onPhase(R.locate(0), true); // announce first phase
  }
  setPlayIcon(R.running);
  Run.tick();
}

let lockMsgT = null;
function showLockMsg() {
  if (!runEl) return;
  $$('.lock-msg', runEl).forEach(x => x.remove());
  const m = el(`<div class="lock-msg">${ic('lock')}Screen locked. Tap LOCK to unlock.</div>`);
  $('#rmain', runEl).appendChild(m);
  clearTimeout(lockMsgT); lockMsgT = setTimeout(() => m.remove(), 1600);
}
function setLocked(on) {
  const R = Run.cur; if (!R) return;
  R.locked = on;
  runEl.classList.toggle('locked', on);
  const b = $('[data-a="lock"]', runEl);
  b.innerHTML = `${ic(on ? 'lock' : 'unlock')}<span>${on ? 'LOCKED' : 'LOCK'}</span>`;
  setPlayIcon(R.running);
  buzz(60);
}

async function askClose() {
  const R = Run.cur; if (!R) return;
  const e = R.elapsed();
  const loggable = !R.timer.noLog && e >= 60000;
  if (!loggable) { if (e > 3000 && R.running && !R.timer.noLog) { const ok = await confirmBox('Stop timer?', '', [{ label: 'Stop', cls: 'danger', value: 1 }, { label: 'Keep going', cls: 'ghost', value: 0 }]); if (!ok) return; } closeRunUI(); return; }
  const wasRunning = R.running;
  const v = await confirmBox('End workout?', `You've done ${fmt(e / 1000)}. Save it to your calendar?`, [
    { label: 'Save & end', cls: 'primary', value: 'save' }, { label: 'End without saving', cls: 'danger', value: 'discard' }, { label: 'Keep going', cls: 'ghost', value: 'keep' }]);
  if (v === 'save') { const entry = logRun(R, e, false); showFinish(R, entry, e); }
  else if (v === 'discard') closeRunUI();
  else if (wasRunning && !R.running) togglePlay();
}

function onRunClick(ev) {
  const R = Run.cur; if (!R) return;
  const b = ev.target.closest('[data-a]');
  if (R.locked) { if (b && b.dataset.a === 'lock') return setLocked(false); if (!ev.target.closest('.finish')) showLockMsg(); return; }
  if (!b) {
    // Tap anywhere on the big coloured area toggles start/pause.
    if (ev.target.closest('#rmain') && !R.finished) togglePlay();
    return;
  }
  switch (b.dataset.a) {
    case 'x': return askClose();
    case 'play': return togglePlay();
    case 'lock': return setLocked(true);
    case 'next': { const i = R.locate(R.elapsed()); if (i < R.steps.length - 1) { R.seek(R.cum[i + 1]); Run.tick(); } return; }
    case 'prev': { const e = R.elapsed(); const i = R.locate(e); R.seek(e - R.cum[i] > 2500 || i === 0 ? R.cum[i] : R.cum[i - 1]); Run.tick(); return; }
    case 'inspect': return inspectSteps();
    case 'edit': {
      const src = timers.find(t => t.id === R.timer.id);
      if (!src) { toast('Save this timer to My Timers to edit it'); return; }
      closeRunUI(); openEditor(src); return;
    }
    case 'sound': {
      const on = !(S.beeps || S.voice);
      S.beeps = on; S.voice = on; saveSettings();
      b.innerHTML = `<span>${on ? 'SOUND' : 'MUTED'}</span>${ic(on ? 'sound' : 'mute')}`; return;
    }
    case 'lap': if (R.running) { R.laps.unshift(R.elapsed()); buzz(60); renderSW(); } return;
    case 'swreset': if (!R.running) { R.base = 0; R.laps = []; renderSW(); } else toast('Pause first to reset'); return;
  }
}

function inspectSteps() {
  const R = Run.cur;
  const e = R.elapsed(), cur = R.locate(e);
  const s = sheet(`<h2>Intervals</h2><p class="sub">${R.steps.length} intervals · ${fmt(R.total / 1000)} · tap to jump</p><div class="steps-list">${R.steps.map((st, i) => `
    <button class="srow ${i === cur ? 'cur' : i < cur ? 'done' : ''}" data-i="${i}"><span class="sw" style="background:${PHASE[st.kind]}"></span>
      <span style="flex:1;min-width:0"><div class="sn">${esc(st.label)}</div><div class="sm">${[st.sets > 1 ? `Set ${st.set}` : '', st.rounds > 1 ? `Round ${st.round}/${st.rounds}` : '', st.cycles > 1 && st.kind !== 'prepare' && st.kind !== 'cooldown' ? `Cycle ${st.cycle}/${st.cycles}` : ''].filter(Boolean).join(' · ')}</div></span>
      <span class="sd">${fmtShort(st.dur)}</span></button>`).join('')}</div>`);
  s.el.addEventListener('click', ev => { const r = ev.target.closest('[data-i]'); if (!r) return; R.seek(R.cum[+r.dataset.i]); s.close(); Run.tick(); });
  setTimeout(() => { const c = $('.srow.cur', s.el); c && c.scrollIntoView({ block: 'center' }); }, 50);
}

function onPhase(idx, cue) {
  const R = Run.cur, st = R.steps[idx];
  if (!cue || !R.running) return;
  Snd.go();
  buzz(st.kind === 'work' ? 450 : 250);
  if (S.flash) { const f = $('#rflash', runEl); if (f) { f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); } }
  let words = st.label;
  const lastWork = st.kind === 'work' && !R.steps.slice(idx + 1).some(x => x.kind === 'work');
  if (lastWork && R.steps.filter(x => x.kind === 'work').length > 2) words += '. Last one!';
  else if (st.kind === 'cyclerest') words = `Recover. ${st.cycles - st.cycle} ${st.cycles - st.cycle === 1 ? 'cycle' : 'cycles'} to go`;
  else if (st.kind === 'prepare') words = 'Get ready';
  else if (st.kind === 'flow') { words = st.label.replace(' · Left', ', left side').replace(' · Right', ', right side'); if (st.dur >= 20 && st.pose && !/right side/.test(words)) words += '. ' + Yoga.cueFor(st.pose); }
  else if (st.kind === 'ease') words = st.label.replace('Next: ', 'Next, ');
  say(words);
}

function paintRun(e, idx, rem) {
  if (!runEl) return;
  const R = Run.cur, st = R.steps[idx], nx = R.steps[idx + 1];
  const main = $('#rmain', runEl);
  if (main.dataset.k !== st.kind) { runEl.style.setProperty('--phc', PHASE[st.kind]); main.dataset.k = st.kind; }
  $('#rlabel', runEl).textContent = st.label.toUpperCase();
  const sub = [];
  if (st.kind === 'cyclerest') sub.push(st.sub);
  else if (st.kind === 'work' || st.kind === 'rest') { if (st.sets > 1) sub.push(`Set ${st.set}/${st.sets}`); if (st.rounds > 1) sub.push(`Round ${st.round}/${st.rounds}`); }
  $('#rsub', runEl).textContent = sub.join(' · ');
  const txt = fmt(Math.ceil(rem / 1000));
  const dig = $('#rdig', runEl);
  if (dig.textContent !== txt) { dig.textContent = txt; dig.classList.toggle('long', txt.length > 5); }
  const frac = clamp(1 - rem / (st.dur * 1000), 0, 1);
  $('#rring', runEl).style.strokeDashoffset = (RING_C * (1 - frac)).toFixed(2);
  $('#rtot', runEl).textContent = fmt(Math.ceil((R.total - e) / 1000));
  const next = $('#rnext', runEl);
  if (nx) { next.style.setProperty('--nxc', PHASE[nx.kind]); $('#rnv', runEl).textContent = nx.label.toUpperCase(); }
  else { next.style.setProperty('--nxc', PHASE.done); $('#rnv', runEl).textContent = 'FINISH'; }
  if (R.timer.yoga) {
    const fig = $('#rfig', runEl);
    const stepMs = st.dur * 1000 - rem;
    yogaClock = st.kind === 'flow' ? stepMs : 0;
    if (fig && fig.dataset.p !== (st.pose || '') + st.kind) {
      fig.dataset.p = (st.pose || '') + st.kind; fig.innerHTML = st.pose ? Yoga.figure(st.pose, true) : '';
      const svg = fig.querySelector('svg[data-mv]'); if (svg && typeof Moves !== 'undefined') Moves.animate(svg, { dur: 8000, clock: () => (st.kind === 'flow' ? yogaClock : null) });
      R.breathHalf = -1;
    }
    // Breathing guide: 4 s in, 4 s out, in step with the figure.
    const br = $('#rbreath', runEl);
    if (br) {
      if (st.kind === 'flow' && st.dur >= 8) {
        const half = Math.floor(stepMs / 4000), inhale = half % 2 === 0, k = (stepMs % 4000) / 4000;
        br.textContent = inhale ? 'Breathe in' : 'Breathe out'; br.style.opacity = 1;
        fig.style.transform = `scale(${(1 + 0.06 * (inhale ? k : 1 - k)).toFixed(3)})`;
        if (R.running && half !== R.breathHalf) { R.breathHalf = half; if ((half === 2 || half === 3) && st.dur >= 20) say(inhale ? 'Breathe in' : 'And breathe out'); }
      } else { br.style.opacity = 0; if (fig) fig.style.transform = ''; }
    }
    $('#rl', runEl).textContent = R.steps.slice(idx).filter(x => x.kind === 'flow').length;
    $('#rc', runEl).textContent = Math.ceil((R.total - e) / 60000);
  } else {
    const ref = st.rounds ? st : (nx && nx.rounds ? nx : null);
    $('#rl', runEl).textContent = ref ? ref.rounds - ref.round + 1 : 0;
    let cyclesLeft = 0; const cref = st.cycles ? st : nx;
    if (cref) cyclesLeft = st.kind === 'cyclerest' ? st.cycles - st.cycle : cref.cycles - cref.cycle + 1;
    $('#rc', runEl).textContent = cyclesLeft;
  }
  setPlayIcon(R.running);
}

function renderSW() {
  const R = Run.cur; if (!runEl || !R) return;
  const e = R.elapsed();
  const main = $('#rmain', runEl);
  const k = R.running ? 'stopwatch' : 'prepare';
  if (main.dataset.k !== k) { runEl.style.setProperty('--phc', PHASE[k]); main.dataset.k = k; }
  $('#rlabel', runEl).textContent = R.running ? 'STOPWATCH' : (e ? 'PAUSED' : 'READY');
  const s = Math.floor(e / 1000), tenths = Math.floor(e % 1000 / 100);
  const dig = $('#rdig', runEl);
  const txt = `${fmt(s)}<span class="ms">.${tenths}</span>`;
  if (dig.innerHTML !== txt) { dig.innerHTML = txt; dig.classList.toggle('long', fmt(s).length > 5); }
  $('#rring', runEl).style.strokeDashoffset = (RING_C * (1 - (e % 60000) / 60000)).toFixed(2);
  $('#rtot', runEl).textContent = fmt(s);
  $('#rl', runEl).textContent = R.laps.length;
  const lastLap = R.laps.length ? e - R.laps[0] : e;
  $('#rc', runEl).textContent = fmt(lastLap / 1000);
  $('#rc', runEl).style.fontSize = '40px';
  const lapsEl = $('#rlaps', runEl);
  if (lapsEl.dataset.n !== String(R.laps.length)) {
    lapsEl.innerHTML = R.laps.map((t, i) => { const prev = R.laps[i + 1] || 0; return `<div class="lap"><span>LAP ${R.laps.length - i}</span><span>+${fmt((t - prev) / 1000)}</span><span>${fmt(t / 1000)}</span></div>`; }).join('');
    lapsEl.dataset.n = R.laps.length;
  }
  $('#rsub', runEl).textContent = R.laps.length ? `Lap ${R.laps.length + 1}` : '';
  $('#rnext', runEl).style.setProperty('--nxc', PHASE.work);
  setPlayIcon(R.running);
}

let autoCloseT = null;
function finishRun() {
  const R = Run.cur; if (!R || R.finished) return;
  R.finished = true; R.running = false;
  clearInterval(Run.timerId); Run.timerId = null;
  Awake.off(); BG.cancel();
  if (appVisible) { Snd.finish(); buzz(700); say(R.timer.noLog ? 'Rest over. Back to work!' : 'Workout complete. Great job!'); }
  const entry = R.timer.noLog ? null : logRun(R, R.total, true);
  showFinish(R, entry, R.total);
  if (R.timer.noLog) autoCloseT = setTimeout(() => { if (Run.cur === R) closeRunUI(); }, 2200);
}

function logRun(R, ms, complete) {
  const now = new Date();
  const entry = { id: uid(), date: dkey(now), at: now.getTime(), title: R.timer.name, kind: R.mode === 'sw' ? 'stopwatch' : 'timer', dur: Math.round(ms / 1000), planned: R.mode === 'timer' ? Math.round(R.total / 1000) : null, partial: R.mode === 'timer' && !(complete && ms >= R.total), notes: '', feel: 0, color: R.timer.color, auto: true, cat: R.timer.cat || undefined };
  if (R.mode === 'sw' && R.laps.length) entry.notes = `${R.laps.length} laps`;
  log.push(entry); saveLog();
  return entry;
}

function showFinish(R, entry, ms) {
  clearInterval(Run.timerId); Run.timerId = null;
  if (R) { R.running = false; R.finished = true; R.locked = false; }
  if (runEl) runEl.classList.remove('locked');
  Awake.off(); BG.cancel();
  if (!runEl) return;
  const f = el(`<div class="finish"><div class="inner">
    <div class="big">${entry ? (entry.partial ? 'WORKOUT SAVED' : 'WORKOUT COMPLETE') : (R.timer.noLog ? 'REST OVER' : 'TIME’S UP')}</div>
    <div class="tt">${esc(R.timer.name)}</div>
    <div class="meta">${fmt(ms / 1000)}${entry ? ` · added to ${new Date().toLocaleDateString(undefined, { weekday: 'long' })} in your calendar` : ''}</div>
    ${entry ? finishExtras(entry) : ''}
    ${entry ? artCard('summit', QUOTES.done[Math.floor(Math.random() * QUOTES.done.length)], { small: true }) : `<p class="quote-line">${esc(R.timer.noLog ? 'Breathe. Reset. Go again.' : pickQuote('train'))}</p>`}
    ${entry ? `<div class="sect" style="justify-content:center">How did it feel?</div>
      <div class="feel">${FEEL.map((x, i) => `<button data-f="${i + 1}" aria-label="${x.t}">${x.e}</button>`).join('')}</div>
      <textarea class="field body" id="fnote" placeholder="Notes (optional): weights, PRs, how you felt…">${esc(entry.notes)}</textarea>` : ''}
    <div class="btns">${entry ? '' : `<button class="btn" data-a="again">Do it again</button>`}<button class="btn primary" data-a="done">Done</button></div>
  </div></div>`);
  f.addEventListener('click', e => {
    e.stopPropagation();
    clearTimeout(autoCloseT);
    const fb = e.target.closest('[data-f]');
    if (fb && entry) { entry.feel = +fb.dataset.f; $$('[data-f]', f).forEach(x => x.classList.toggle('on', x === fb)); saveLog(); return; }
    const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'again') { const t = R.timer; closeRunUI(); startTimer(t, { autostart: !!t.noLog }); return; }
    if (entry) { entry.notes = $('#fnote', f).value.trim(); saveLog(); }
    closeRunUI(); if (!$('#layer > .screen')) render();
  });
  runEl.appendChild(f);
}

/* ---------- gym log ---------- */
const Gym = { cur: null, clockT: null, tickClock() {} };

function gymHistory(excludeId) {
  return log.filter(x => x.kind === 'gym' && x.id !== excludeId && Array.isArray(x.exercises)).sort((a, b) => a.at - b.at);
}
const e1rm = (w, r) => r > 1 ? w * (1 + r / 30) : w;
function bestOf(sets) { // best set: heaviest weight, ties by reps; bodyweight sets by reps
  let b = null;
  sets.forEach(s => { if (!(s.r > 0)) return; if (!b || (s.w || 0) > (b.w || 0) || ((s.w || 0) === (b.w || 0) && s.r > b.r)) b = s; });
  return b;
}
function exerciseStats(name, excludeId) {
  const sessions = [];
  gymHistory(excludeId).forEach(x => x.exercises.forEach(ex => { if (ex.name === name) { const sets = ex.sets.filter(s => s.r > 0); if (sets.length) sessions.push({ at: x.at, date: x.date, sets, id: x.id }); } }));
  let maxW = 0, maxR = 0, maxE = 0, bestSet = null;
  sessions.forEach(s => s.sets.forEach(st => { const w = st.w || 0; if (w > maxW || (w === maxW && st.r > (bestSet ? bestSet.r : 0))) { maxW = w; bestSet = st; } maxR = Math.max(maxR, st.r); maxE = Math.max(maxE, e1rm(w, st.r)); }));
  return { sessions, last: sessions[sessions.length - 1] || null, maxW, maxR, maxE, bestSet };
}
/* ---------- Personal records ---------- */
// Heaviest weight (or most reps for bodyweight moves) per exercise, with the date it happened.
function prBoard() {
  const best = {};
  log.slice().sort((a, b) => a.at - b.at).forEach(x => (x.exercises || []).forEach(ex => (ex.sets || []).forEach(st => {
    if (!(st.r > 0) || st.skipped) return; const w = st.w || 0; const b = best[ex.name];
    if (!b || w > b.w || (w === b.w && st.r > b.r)) best[ex.name] = { w, r: st.r, date: x.date, e: e1rm(w, st.r) };
  })));
  return Object.entries(best).map(([name, b]) => Object.assign({ name }, b)).sort((a, b) => b.e - a.e);
}
function celebratePRs(entry) {
  if (!entry || !(entry.exercises || []).length) return;
  const before = {}; log.filter(x => x.id !== entry.id && x.at < entry.at).forEach(x => (x.exercises || []).forEach(ex => (ex.sets || []).forEach(st => { if (st.r > 0) { const b = before[ex.name] || { w: 0, r: 0 }; const w = st.w || 0; if (w > b.w || (w === b.w && st.r > b.r)) before[ex.name] = { w, r: st.r }; } })));
  const prs = [];
  entry.exercises.forEach(ex => { const b0 = before[ex.name]; if (!b0) return; const top = bestOf(ex.sets || []); if (!top) return; const w = top.w || 0; if (w > b0.w || (w === b0.w && top.r > b0.r)) prs.push(`${ex.name} ${setStr(top)}`); });
  if (!prs.length) return;
  try { if (P.Haptics) P.Haptics.notification({ type: 'SUCCESS' }); } catch (e) { /* ignore */ }
  confetti();
  confirmBox(`🏆 New personal record${prs.length > 1 ? 's' : ''}!`, prs.join('\n'), [{ label: 'Keep going', cls: 'primary', value: 1 }]);
}
const setStr = s => (s.w ? `${wOut(s.w)} ${wUnit()} × ${s.r}` : `${s.r} reps`);
function summarizeSets(sets) {
  const timed = (sets || []).filter(s => s.t > 0);
  if (timed.length && !(sets || []).some(s => s.r > 0)) return timed.map(s => fmt(s.t)).join(', ');
  const done = sets.filter(s => s.r > 0); if (!done.length) return '';
  const same = done.every(s => s.r === done[0].r && (s.w || 0) === (done[0].w || 0));
  if (same) return `${done.length}×${done[0].r}${done[0].w ? ` @ ${wOut(done[0].w)} ${wUnit()}` : ''}`;
  return done.map(s => (s.w ? `${wOut(s.w)}×${s.r}` : `${s.r}`)).join(', ') + (done.some(s => s.w) ? ` ${wUnit()}` : ' reps');
}
function allExerciseNames() {
  const seen = new Set();
  gymHistory().slice().reverse().forEach(x => x.exercises.forEach(e => seen.add(e.name)));
  return seen;
}

function openGym({ title, entry, date, progKey } = {}) {
  const editing = !!entry;
  let d, resumed = false;
  if (editing) d = clone(entry);
  else {
    const draft = DB.get('gymdraft', null);
    const pd = progKey ? Program.sessionDraft(progKey) : null;
    if (draft && (!pd || (draft.prog && draft.prog.key === progKey) || draft.exercises.some(ex => ex.sets.some(st => st.r > 0)))) {
      d = draft; resumed = true; if (title && !d.exercises.length) d.title = title;
      if (pd && !(draft.prog && draft.prog.key === progKey)) toast('Finish or discard the workout in progress first');
    } else if (pd) d = Object.assign({ id: uid(), date: dkey(new Date()), start: Date.now() }, pd);
    else d = { id: uid(), title: title || 'Gym workout', date: date || dkey(new Date()), start: Date.now(), exercises: [] };
  }
  if (!d.exercises) d.exercises = [];
  const live = !editing && d.date === dkey(new Date());
  const persist = () => { if (!editing) DB.set('gymdraft', d); };
  if (!editing) persist();

  const scr = el(`<section class="screen">
    <header class="topbar"><div class="tb-left"><button class="round-btn" data-a="close" aria-label="Close">${ic('close')}</button></div>
      <h1>${editing ? 'Edit Workout' : d.prog ? 'Program Session' : 'Gym Workout'}</h1>
      <div class="tb-right"><button class="round-btn" data-a="menu" aria-label="More">${ic('more')}</button></div></header>
    <div class="scroll"><div class="page" id="gy" style="padding-bottom:30px"></div></div>
    <div class="gym-bar"><button class="btn" data-a="rest">${ic('pausebars')}Take a rest</button><button class="btn primary" data-a="finish">${editing ? 'Save changes' : 'Finish workout'}</button></div>
  </section>`);
  const gy = $('#gy', scr);
  Gym.cur = d;

  const clock = () => { const b = $('#gclock', scr); if (b && live) b.textContent = fmt((Date.now() - d.start) / 1000); };
  Gym.tickClock = clock;
  clearInterval(Gym.clockT); if (live) Gym.clockT = setInterval(clock, 1000);

  const paint = () => {
    const stats = {}; d.exercises.forEach(ex => { stats[ex.name] = exerciseStats(ex.name, d.id); });
    gy.innerHTML = `
      <div class="gym-head"><input class="field" id="gt" maxlength="40" value="${esc(d.title)}" placeholder="WORKOUT NAME">
        ${live ? `<div class="gym-clock"><b id="gclock">${fmt((Date.now() - d.start) / 1000)}</b><span>ELAPSED</span></div>` : `<button class="gym-clock" data-a="gdur"><b>${fmtMins(d.dur || 0)}</b><span>DURATION</span></button>`}</div>
      ${d.prog ? `<div class="progchip">${ic('sliders')}<span>Week ${d.prog.week}${d.prog.deload ? ' · Deload week: lighter, fewer sets' : ''} · warm up 5 min, then 1–2 light sets of the first exercise</span></div>` : ''}
      ${editing || !live ? `<p class="sub" style="text-align:left;color:var(--muted);margin:-4px 2px 12px">${parseKey(d.date).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>` : ''}
      ${d.exercises.map((ex, xi) => {
        const st = stats[ex.name];
        const lastSets = st.last ? st.last.sets : [];
        return `<div class="ex" data-xi="${xi}">
          <div class="ex-h"><span class="n">${esc(ex.name)}</span><button data-a="guide" data-n="${esc(ex.name)}" aria-label="How to do it">${ic('info')}</button><button data-a="exmenu" data-xi="${xi}" aria-label="Exercise options">${ic('more')}</button></div>
          ${ex.t ? Program.targetHtml(ex.t) : `<div class="ex-last">${st.last ? `Last time: <b>${esc(summarizeSets(st.last.sets))}</b> · Best ${st.bestSet ? esc(setStr(st.bestSet)) : '—'}` : 'First time logging this. Nice!'}</div>`}
          <div class="sets-head"><span style="text-align:center">SET</span><span>${wUnit().toUpperCase()}</span><span>${ex.t && ex.t.timed ? 'SEC' : 'REPS'}</span><span></span><span></span></div>
          ${ex.sets.map((s, si) => {
            const ph0 = lastSets[si] || lastSets[lastSets.length - 1] || null;
            const ph = ex.t ? { w: ex.t.sw != null ? ex.t.sw : (ph0 ? ph0.w : null), r: ph0 ? ph0.r : ex.t.lo } : ph0;
            return `<div class="setrow ${s.done ? 'done' : ''}">
              <span class="sn">${si + 1}</span>
              <input inputmode="decimal" data-xi="${xi}" data-si="${si}" data-f="w" value="${s.w != null ? esc(wOut(s.w)) : ''}" placeholder="${ph && ph.w ? esc(wOut(ph.w)) : ''}" aria-label="Weight">
              <input inputmode="numeric" data-xi="${xi}" data-si="${si}" data-f="r" value="${s.r ? s.r : ''}" placeholder="${ph ? ph.r : ''}" aria-label="Reps">
              <button class="ck" data-a="ck" data-xi="${xi}" data-si="${si}" aria-label="Set done">${ic('check')}</button>
              ${ex.sets.length > 1 ? `<button class="rm" data-a="rmset" data-xi="${xi}" data-si="${si}" aria-label="Remove set">${ic('close')}</button>` : '<span></span>'}
            </div>`;
          }).join('')}
          <div class="ex-add"><button data-a="addset" data-xi="${xi}">${ic('plus')}Add set</button>${ex.t ? `<button data-a="exrest" data-s="${ex.t.rest}">${ic('pausebars')}Rest ${fmtShort(ex.t.rest)}</button>` : ''}</div>
        </div>`;
      }).join('')}
      <button class="addlink dashed" data-a="addex">${ic('plus')}<span>Add exercise</span></button>
      ${d.prog ? `<button class="nudge" data-a="cool">${ic('lotus')}<span><b>Finish with a 5-minute cooldown.</b> Gentle stretches for hips, hamstrings and chest. Tap to start after your last set.</span></button>` : ''}
      ${!d.exercises.length ? `${artCard('barbell', pickQuote('train', 5), { small: true })}<div class="empty" style="padding:10px 20px">Add your first exercise. The app remembers your last weights and reps and marks new personal records.</div>` : ''}
    `;
  };

  const close = async (force) => {
    if (!force && !editing) {
      const hasData = d.exercises.some(ex => ex.sets.some(s => s.r > 0));
      if (hasData) {
        const v = await confirmBox('Leave workout?', 'Your sets are saved. You can continue later from the Today screen.', [
          { label: 'Keep for later', cls: 'primary', value: 'keep' }, { label: 'Discard workout', cls: 'danger', value: 'discard' }, { label: 'Stay', cls: 'ghost', value: null }]);
        if (!v) return;
        if (v === 'discard') DB.del('gymdraft');
      } else DB.del('gymdraft');
    }
    clearInterval(Gym.clockT); Gym.cur = null; Gym.tickClock = () => {};
    unback(); scr.remove(); render();
  };
  const unback = pushBack(() => close());

  scr.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'gt') { d.title = t.value; persist(); return; }
    if (t.dataset.f) {
      const s = d.exercises[+t.dataset.xi].sets[+t.dataset.si];
      if (t.dataset.f === 'w') s.w = t.value === '' ? null : wIn(t.value);
      else s.r = parseInt(t.value, 10) || 0;
      persist();
    }
  });
  scr.addEventListener('click', async e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const xi = +b.dataset.xi, si = +b.dataset.si;
    const ex = d.exercises[xi];
    switch (b.dataset.a) {
      case 'close': return close();
      case 'rest': return quickRestSheet();
      case 'exrest': return startRest(+b.dataset.s);
      case 'cool': { const t = Yoga.timers.find(x => x.id === 'y-cool'); return startTimer(t); }
      case 'guide': return Program.guide(b.dataset.n);
      case 'gdur': return pickDuration('Duration', d.dur || 3600, v => { d.dur = v; paint(); }, { presets: [1800, 2700, 3600, 4500, 5400] });
      case 'menu': return menu(d.title || 'Workout', [
        ...(editing ? [{ icon: 'trash', label: 'Delete this workout', danger: true, run: async () => {
          if (await confirmBox(`Delete workout "${d.title || 'Workout'}"?`, 'It is removed from your calendar and history.', [{ label: 'Delete workout', cls: 'danger', value: 1 }, { label: 'Cancel', cls: 'ghost', value: 0 }])) { log = log.filter(x => x.id !== d.id); saveLog(); close(true); }
        } }] : [{ icon: 'trash', label: 'Discard workout', danger: true, run: async () => {
          if (await confirmBox('Discard workout?', 'All sets in this workout will be removed.', [{ label: 'Discard', cls: 'danger', value: 1 }, { label: 'Cancel', cls: 'ghost', value: 0 }])) { DB.del('gymdraft'); close(true); }
        } }]),
      ]);
      case 'addex': return pickExercise(name => {
        const st = exerciseStats(name, d.id);
        const n = st.last ? st.last.sets.length : 3;
        d.exercises.push({ name, sets: Array.from({ length: clamp(n, 1, 10) }, () => ({ w: null, r: 0, done: false })) });
        persist(); paint();
        setTimeout(() => { const sc = $('.scroll', scr); sc.scrollTop = sc.scrollHeight; }, 30);
      });
      case 'exmenu': return menu(ex.name, [
        ...(xi > 0 ? [{ icon: 'chevU', label: 'Move up', run: () => { d.exercises.splice(xi, 1); d.exercises.splice(xi - 1, 0, ex); persist(); paint(); } }] : []),
        { icon: 'edit', label: 'Swap exercise', run: () => pickExercise(name => { ex.name = name; persist(); paint(); }) },
        { icon: 'trash', label: 'Remove exercise', danger: true, run: () => { d.exercises.splice(xi, 1); persist(); paint(); } },
      ]);
      case 'addset': { const last = ex.sets[ex.sets.length - 1]; ex.sets.push({ w: last ? last.w : null, r: last ? last.r : 0, done: false }); persist(); paint(); return; }
      case 'rmset': ex.sets.splice(si, 1); persist(); paint(); return;
      case 'ck': {
        const s = ex.sets[si];
        if (!s.done) {
          // Fill empty boxes from the grey hints (last session) when ticking.
          const row = b.closest('.setrow'); const [wi, ri] = $$('input', row);
          if (s.w == null && wi.placeholder) s.w = wIn(wi.placeholder);
          if (!s.r && ri.placeholder) s.r = parseInt(ri.placeholder, 10) || 0;
          if (!s.r) { toast('Enter reps for this set'); ri.focus(); return; }
        }
        s.done = !s.done; buzz(40); persist(); paint(); return;
      }
      case 'finish': return finishGym(d, { editing, live, close });
    }
  });
  paint();
  layer.appendChild(scr);
  if (!editing && resumed && d.exercises.length) toast('Continuing your workout');
}

function pickExercise(cb) {
  const recent = [...allExerciseNames()].slice(0, 8);
  const groups = Object.assign({}, customEx.length ? { 'My exercises': customEx } : {}, EXERCISES);
  const s = sheet(`<h2>Add exercise</h2>
    <input class="search" id="exq" placeholder="Search or type a new exercise" autocomplete="off">
    <div class="exlist" id="exl"></div>`);
  const q = $('#exq', s.el), list = $('#exl', s.el);
  const paint = () => {
    const t = q.value.trim().toLowerCase();
    let html = '';
    if (t) {
      const all = [...new Set([...recent, ...customEx, ...Object.values(EXERCISES).flat()])];
      const hits = all.filter(n => n.toLowerCase().includes(t));
      html += hits.map(n => `<button data-n="${esc(n)}"><span>${esc(n)}</span></button>`).join('');
      if (!all.some(n => n.toLowerCase() === t)) html += `<button data-new="1"><span>+ Add "${esc(q.value.trim())}"</span><small>New exercise</small></button>`;
    } else {
      if (recent.length) html += `<div class="grp">RECENT</div>` + recent.map(n => `<button data-n="${esc(n)}"><span>${esc(n)}</span>${ic('chevR', 'chev')}</button>`).join('');
      Object.entries(groups).forEach(([g, arr]) => { html += `<div class="grp">${esc(g.toUpperCase())}</div>` + arr.map(n => `<button data-n="${esc(n)}"><span>${esc(n)}</span></button>`).join(''); });
    }
    list.innerHTML = html;
  };
  q.addEventListener('input', paint);
  list.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    let name = b.dataset.n;
    if (b.dataset.new) {
      name = q.value.trim().replace(/\s+/g, ' ');
      name = name.charAt(0).toUpperCase() + name.slice(1);
      if (!customEx.includes(name)) { customEx.push(name); DB.set('customEx', customEx); }
    }
    s.close(); cb(name);
  });
  paint();
}

async function finishGym(d, { editing, live, close }) {
  // Same record shape as guided workouts: weight + reps, or seconds for timed sets, plus effort and skipped counts.
  const exercises = d.exercises.map(ex => Object.assign({ name: ex.name, sets: ex.sets.filter(s => s.r > 0 || s.t > 0).map(s => Object.assign(s.r > 0 ? { w: s.w || 0, r: s.r } : { t: s.t }, s.e != null ? { e: s.e } : {})) }, ex.timed ? { timed: true } : {}, ex.skipped ? { skipped: ex.skipped } : {})).filter(ex => ex.sets.length || ex.skipped);
  if (!exercises.some(ex => ex.sets.length)) { toast('Log at least one set first'); return; }
  // Personal records compared with every earlier workout.
  const prs = [];
  exercises.forEach(ex => {
    const st = exerciseStats(ex.name, d.id);
    if (!st.sessions.length) return;
    const b = bestOf(ex.sets);
    if (!b) return;
    if ((b.w || 0) > st.maxW && b.w > 0) prs.push(`${ex.name}: ${setStr(b)} (heaviest)`);
    else if (!(b.w > 0) && st.maxW === 0 && b.r > st.maxR) prs.push(`${ex.name}: ${b.r} reps (most reps)`);
    else { const e = Math.max(0, ...ex.sets.map(s => (s.r > 0 ? e1rm(s.w || 0, s.r) : 0))); if (e > st.maxE + 0.01 && b.w > 0) prs.push(`${ex.name}: est. 1RM ${wOut(e)} ${wUnit()}`); }
  });
  let dur = live ? Math.round((Date.now() - d.start) / 1000) : (d.dur || 3600);
  const existing = log.find(x => x.id === d.id);
  const entry = { id: d.id, date: d.date, at: existing ? existing.at : (live ? d.start : parseKey(d.date).getTime() + 12 * 3600e3), title: (d.title || '').trim() || 'Gym workout', kind: 'gym', cat: 'Strength', dur, exercises, notes: existing ? existing.notes : (d.notes || ''), feel: existing ? existing.feel : 0, color: S.accent, auto: false, prs, prog: d.prog || (existing && existing.prog) || undefined };
  const totalSets = exercises.reduce((a, x) => a + x.sets.length, 0);
  const volume = exercises.reduce((a, x) => a + x.sets.reduce((b, s) => b + (s.w || 0) * s.r, 0), 0);
  const s = sheet(`<h2>${editing ? 'Save workout' : 'Workout done 💪'}</h2>
    <p class="sub">${exercises.length} exercises · ${totalSets} sets${volume ? ` · ${Math.round(S.unit === 'lb' ? volume * KG_LB : volume).toLocaleString()} ${wUnit()} lifted` : ''}</p>
    <p class="quote-line" style="margin-top:-8px">${esc(QUOTES.done[Math.floor(Math.random() * QUOTES.done.length)])}</p>
    ${prs.length ? `<div class="prs">🏆 <b>New personal record${prs.length > 1 ? 's' : ''}</b><br>${prs.map(esc).join('<br>')}</div>` : ''}
    <div class="block"><button class="row tap" data-a="dur"><span class="ri" style="color:var(--accent-text)">${ic('stopwatch')}</span><span class="rt"><div class="t">Duration</div></span><span class="rv" id="fdur" style="font-size:34px">${fmtMins(dur)}</span>${ic('chevR', 'chev')}</button></div>
    <div class="sect" style="justify-content:center;margin-top:8px">How did it feel?</div>
    <div class="feel">${FEEL.map((f, i) => `<button data-f="${i + 1}" class="${entry.feel === i + 1 ? 'on' : ''}" aria-label="${f.t}">${f.e}</button>`).join('')}</div>
    <textarea class="field body" id="fn" placeholder="Notes (optional)">${esc(entry.notes)}</textarea>
    <div class="btns ${d.prog ? '' : 'two'}">${d.prog ? '<button class="btn primary" data-a="save" data-cool="1">' + ic('lotus') + 'Save &amp; start 5-min cooldown</button>' : ''}<button class="btn ${d.prog ? '' : 'primary'}" data-a="save">Save workout</button>${d.prog ? '' : '<button class="btn" data-a="back">Back</button>'}</div>`);
  s.el.addEventListener('click', e => {
    const f = e.target.closest('[data-f]');
    if (f) { entry.feel = entry.feel === +f.dataset.f ? 0 : +f.dataset.f; $$('[data-f]', s.el).forEach(x => x.classList.toggle('on', +x.dataset.f === entry.feel)); return; }
    const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'back') return s.close();
    if (b.dataset.a === 'dur') return pickDuration('Duration', dur, v => { dur = v; $('#fdur', s.el).textContent = fmtMins(v); }, { presets: [1800, 2700, 3600, 4500, 5400] });
    if (b.dataset.a === 'save') {
      entry.dur = dur; entry.notes = $('#fn', s.el).value.trim();
      const i = log.findIndex(x => x.id === entry.id);
      if (i >= 0) log[i] = entry; else log.push(entry);
      if (i < 0) setTimeout(() => celebratePRs(entry), 900);
      saveLog(); if (!editing) DB.del('gymdraft');
      s.close(); close(true);
      if (!editing) setTimeout(() => finishSheet(entry), 250); else toast('Workout saved');
      if (b.dataset.cool) setTimeout(() => startTimer(Yoga.timers.find(x => x.id === 'y-cool')), 400);
    }
  });
}

/* ---------- calendar ---------- */
const FEEL = [{ e: '😫', t: 'Rough' }, { e: '😕', t: 'Meh' }, { e: '😐', t: 'OK' }, { e: '🙂', t: 'Good' }, { e: '💪', t: 'Strong' }];
const CATS = ['Strength', 'HIIT', 'Cardio', 'Running', 'Yoga', 'Sports', 'Mobility', 'Other'];
let calMonth = (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); })();
let calSel = dkey(new Date());

function viewCalendar() {
  const st = computeStats();
  const maxBar = Math.max(30, ...st.bars.map(b => b.mins));
  const y = calMonth.getFullYear(), m = calMonth.getMonth();
  const first = new Date(y, m, 1);
  const lead = (first.getDay() - S.weekStart + 7) % 7;
  const start = addDays(first, -lead);
  const byDay = {}; log.forEach(x => { (byDay[x.date] = byDay[x.date] || []).push(x); });
  const todayK = dkey(new Date());
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const dt = addDays(start, i); const k = dkey(dt); const n = (byDay[k] || []).length;
    if (i >= 35 && dt.getMonth() !== m) break;
    cells.push(`<button class="d ${dt.getMonth() !== m ? 'out' : ''} ${k === todayK ? 'today' : ''} ${n || isStepWorkout(k) ? 'has' : ''} ${n >= 3 ? 'lv3' : n === 2 ? 'lv2' : !n && isStepWorkout(k) ? 'lvs' : ''} ${k === calSel ? 'sel' : ''} ${stepsOn(k) >= S.stepGoal ? 'goal' : ''}" data-k="${k}">${dt.getDate()}<span class="dots">${'<i></i>'.repeat(Math.min(Math.max(n, isStepWorkout(k) ? 1 : 0), 3))}</span></button>`);
  }
  const dayEntries = (byDay[calSel] || []).slice().sort((a, b) => a.at - b.at);
  const selDate = parseKey(calSel);
  const selLabel = calSel === todayK ? 'Today' : selDate.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' });

  view.innerHTML = topbar('Calendar') + `<div class="page">
    <div class="stats">
      <div class="stat hero"><span class="flame ${fireTier(st.cur)}">🔥</span><div><div class="k">Current streak</div><div class="v">${st.cur}<small>${st.cur === 1 ? 'day' : 'days'}</small></div><div class="s">${st.doneToday ? 'Today is done. Keep it going tomorrow!' : st.cur ? 'Work out today to keep your streak alive.' : 'Finish a workout today to start a streak.'}</div>${streakRecordHtml(st)}</div></div>
      <div class="stat"><div class="k">This week</div><div class="v">${st.wkCount}<small>days</small></div><div class="s">${st.wkSessions} sessions · ${fmtMins(st.wkMin)}</div></div>
      <div class="stat"><div class="k">This month</div><div class="v">${st.moDays}<small>days</small></div><div class="s">${st.moCount} sessions · ${fmtMins(st.moMin)}</div></div>
      <div class="stat" style="grid-column:span 2;padding:14px 0 12px"><div class="k" style="padding:0 16px">Minutes this week</div>
        <div class="bars">${st.bars.map(b => `<div class="b" data-tip="${esc(b.dt.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' }))}: ${b.mins ? b.mins + ' min' : 'no workout'}"><em>${b.mins || ''}</em><i class="${b.mins ? 'on' : ''}" style="height:${Math.max(4, b.mins / maxBar * 70)}px"></i><span style="${b.today ? 'color:var(--accent-text)' : ''}">${b.label}</span></div>`).join('')}</div>
        <div class="s" style="padding:6px 16px 0">Best streak: <b style="color:var(--text)">${st.best} ${st.best === 1 ? 'day' : 'days'}</b></div></div>
    </div>
    <div class="sect">Workout calendar</div>
    <div class="cal">
      <div class="cal-head"><button data-a="pm" aria-label="Previous month">${ic('chevL')}</button><span class="m">${MONTHS[m]} ${y}</span><button data-a="nm" aria-label="Next month">${ic('chevR')}</button></div>
      <div class="cal-grid">${[0, 1, 2, 3, 4, 5, 6].map(i => `<div class="wd">${WD[(i + S.weekStart) % 7]}</div>`).join('')}${cells.join('')}</div>
      <div class="cal-key"><span><i class="k1"></i>1 workout</span><span><i class="kl2"></i>2</span><span><i class="kl3"></i>3+</span>${S.stepWorkout !== false ? '<span><i class="kls"></i>Step workout</span>' : ''}${Object.keys(STP.days).length ? '<span><i class="k2"></i>Step goal</span>' : ''}</div>
    </div>
    <div class="sect"><span>${esc(selLabel)}</span><span style="text-transform:none;letter-spacing:0">${dayEntries.length ? `${dayEntries.length} · ${fmtMins(dayEntries.reduce((s, x) => s + x.dur, 0))}` : ''}</span></div>
    ${stepsOn(calSel) ? `<div class="daysteps">${ic('feet')}<b>${fmtN(stepsOn(calSel))} steps</b><span>${distStr(stepsOn(calSel))} · ${fmtN(stepsKcal(stepsOn(calSel)))} kcal${stepsOn(calSel) >= S.stepGoal ? ' · goal reached ✓' : ` · ${Math.round(stepsOn(calSel) / S.stepGoal * 100)}% of goal`}${isStepWorkout(calSel) ? ' · counted as a workout 🔥' : ''}</span></div>` : ''}
    <div id="entries">${dayEntries.map(entryCard).join('') || (calSel === todayK ? `<div style="margin-bottom:12px">${artCard('runner', pickQuote('train', 7), { small: true })}</div>` : `<div class="empty" style="padding:16px 20px 20px">No workouts on this day.</div>`)}</div>
    <button class="addday" data-a="add">${ic('plus')}Add workout for ${calSel === todayK ? 'today' : esc(selDate.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }))}</button>
  </div>`;
  view.querySelector('.page').addEventListener('click', e => {
    const b = e.target.closest('[data-a],[data-k],[data-eid]'); if (!b) return;
    if (b.dataset.k) { calSel = b.dataset.k; const dt = parseKey(calSel); if (dt.getMonth() !== m) calMonth = new Date(dt.getFullYear(), dt.getMonth(), 1); return rerenderKeepScroll(); }
    if (b.dataset.eid) return openEntry(log.find(x => x.id === b.dataset.eid));
    if (b.dataset.a === 'pm') { calMonth = new Date(y, m - 1, 1); return rerenderKeepScroll(); }
    if (b.dataset.a === 'nm') { calMonth = new Date(y, m + 1, 1); return rerenderKeepScroll(); }
    if (b.dataset.a === 'add') return menu('Add workout', [
      { icon: 'dumbbell', label: 'Gym workout (sets, reps & weight)', run: () => openGym({ entry: { id: uid(), title: 'Gym workout', date: calSel, dur: 3600, exercises: [] } }) },
      { icon: 'run', label: 'Other workout (run, yoga, sports…)', run: () => openEntry(null) },
    ]);
  });
}

function entryCard(x) {
  const icon = x.cat === 'Yoga' || x.cat === 'Mobility' ? 'lotus' : x.kind === 'stopwatch' ? 'stopwatch' : x.kind === 'timer' ? 'bolt' : 'dumbbell';
  const time = new Date(x.at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const label = x.kind === 'gym' ? 'Gym' : x.cat || (x.kind === 'stopwatch' ? 'Stopwatch' : 'Timer');
  const meta = [x.kind === 'timer' || x.kind === 'stopwatch' ? fmt(x.dur) : fmtMins(x.dur), label, x.partial ? 'Stopped early' : '', x.dist ? `${trim1(S.unit === 'lb' ? x.dist / 1.609 : x.dist)} ${S.unit === 'lb' ? 'mi' : 'km'} · ${fmt(Math.round(x.dur / (S.unit === 'lb' ? x.dist / 1.609 : x.dist)))}/${S.unit === 'lb' ? 'mi' : 'km'}` : '', x.hr ? `${x.hr} bpm` : '', x.auto || x.kind === 'gym' ? time : ''].filter(Boolean).join(' · ');
  let extra = '';
  if (x.kind === 'gym' && x.exercises) extra = x.exercises.map(e => `${e.name} ${summarizeSets(e.sets)}${e.skipped ? ` (${e.skipped} skipped)` : ''}`).join('\n');
  const notes = [extra, x.notes].filter(Boolean).join('\n');
  return `<button class="entry" data-eid="${x.id}"><span class="ei" style="color:${x.color || 'var(--accent-text)'}">${ic(icon)}</span>
    <span class="eb"><div class="et">${esc(x.title)}${x.prs && x.prs.length ? ' 🏆' : ''}</div><div class="em">${esc(meta)}</div>${notes ? `<div class="en">${esc(notes)}</div>` : ''}</span>
    ${x.feel ? `<span class="ef">${FEEL[x.feel - 1].e}</span>` : ''}</button>`;
}

function openEntry(x, preset = {}) {
  if (x && x.kind === 'gym') return openGym({ entry: x });
  const isNew = !x;
  const d = x ? clone(x) : Object.assign({ id: uid(), date: calSel, at: Date.now(), title: '', kind: 'manual', cat: 'Strength', dur: 45 * 60, notes: '', feel: 0, color: S.accent, auto: false }, preset);
  const s = sheet(`<h2>${isNew ? 'Add workout' : (d.auto ? 'Workout' : 'Edit workout')}</h2>
    <p class="sub">${parseKey(d.date).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
    ${d.auto ? `<div class="field" style="margin-bottom:12px">${esc(d.title)}</div>` : `<input class="field" id="et" placeholder="WHAT DID YOU DO?" maxlength="40" value="${esc(d.title)}" style="margin-bottom:12px">
    <div class="chips" id="ecat" style="flex-wrap:wrap;margin-bottom:12px">${CATS.map(c => `<button class="chip small ${c === d.cat ? 'on' : ''}" data-c="${c}">${c}</button>`).join('')}</div>
    <div class="block"><button class="row tap" data-a="dur"><span class="ri" style="color:var(--accent-text)">${ic('stopwatch')}</span><span class="rt"><div class="t">Duration</div></span><span class="rv" id="edur" style="font-size:36px">${fmtMins(d.dur)}</span>${ic('chevR', 'chev')}</button></div>`}
    ${d.auto ? '' : `<div class="cardio" id="ecardio" ${/run|walk|cycl|swim|cardio|hiit/i.test(d.cat + ' ' + d.title) ? '' : 'hidden'}><div class="sect">Cardio details (optional)</div>
      <div class="mrow2 eq"><label class="tlab"><span>Distance (${S.unit === 'lb' ? 'mi' : 'km'})</span><input class="field body" id="edist" inputmode="decimal" value="${d.dist ? trim1(S.unit === 'lb' ? d.dist / 1.609 : d.dist) : ''}"></label><label class="tlab"><span>Avg heart rate</span><input class="field body" id="ehr" inputmode="numeric" value="${d.hr || ''}" placeholder="bpm"></label></div>
      <p class="hint" id="epace"></p></div>`}
    <div class="sect" style="justify-content:center;margin-top:8px">How did it feel?</div>
    <div class="feel" id="efeel">${FEEL.map((f, i) => `<button data-f="${i + 1}" class="${d.feel === i + 1 ? 'on' : ''}" aria-label="${f.t}">${f.e}</button>`).join('')}</div>
    <textarea class="field body" id="en" placeholder="Notes: distance, pace, how it went…">${esc(d.notes)}</textarea>
    <div class="btns ${isNew ? '' : 'two'}">${isNew ? '' : '<button class="btn danger" data-a="del">Delete</button>'}<button class="btn primary" data-a="save">Save</button></div>`);
  const paintPace = () => { const di = $('#edist', s.el), pe = $('#epace', s.el); if (!di || !pe) return; const v = parseFloat(di.value); pe.textContent = v > 0 && d.dur ? `Pace ${fmt(Math.round(d.dur / v))} per ${S.unit === 'lb' ? 'mile' : 'km'} · counted as conditioning, separate from lifting volume` : ''; };
  paintPace(); s.el.addEventListener('input', paintPace);
  s.el.addEventListener('click', async e => {
    const c = e.target.closest('[data-c]');
    if (c) { d.cat = c.dataset.c; $$('[data-c]', s.el).forEach(b => b.classList.toggle('on', b === c)); const cd = $('#ecardio', s.el); if (cd) cd.hidden = !/run|walk|cycl|swim|cardio|hiit/i.test(d.cat); return; }
    const f = e.target.closest('[data-f]');
    if (f) { d.feel = d.feel === +f.dataset.f ? 0 : +f.dataset.f; $$('[data-f]', s.el).forEach(b => b.classList.toggle('on', +b.dataset.f === d.feel)); return; }
    const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'dur') return pickDuration('Duration', d.dur, v => { d.dur = v; $('#edur', s.el).textContent = fmtMins(v); }, { presets: [900, 1200, 1800, 2700, 3600, 5400] });
    if (b.dataset.a === 'del') {
      const ok = await confirmBox(`Delete "${d.title || d.cat || 'Workout'}" from ${new Date(d.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}?`, 'It is removed from your calendar and history.', [{ label: 'Delete workout', cls: 'danger', value: 1 }, { label: 'Cancel', cls: 'ghost', value: 0 }]);
      if (ok) { log = log.filter(y => y.id !== d.id); saveLog(); s.close(); rerenderKeepScroll(); }
      return;
    }
    if (b.dataset.a === 'save') {
      if (!d.auto) { d.title = ($('#et', s.el).value || '').trim() || d.cat; }
      d.notes = $('#en', s.el).value.trim();
      const di = $('#edist', s.el); if (di) { const v = parseFloat(di.value); d.dist = v > 0 ? (S.unit === 'lb' ? v * 1.609 : v) : undefined; const hr = parseInt($('#ehr', s.el).value, 10); d.hr = hr > 30 && hr < 230 ? hr : undefined; }
      if (isNew) {
        const now = new Date(); const base = parseKey(d.date); base.setHours(now.getHours(), now.getMinutes()); d.at = base.getTime();
        log.push(d);
      } else { const i = log.findIndex(y => y.id === d.id); if (i >= 0) log[i] = d; }
      saveLog(); s.close(); rerenderKeepScroll(); toast('Workout saved');
    }
  });
}

/* ---------- progress: heatmap, body weight, records ---------- */
function lineChart(pts, { fmtY = v => trim1(v), h = 150 } = {}) {
  const W = 320, H = h, L = 34, R = 8, T = 12, B = 20;
  if (!pts.length) return '';
  const xs = pts.map(p => p.t), ys = pts.map(p => p.v);
  let x0 = Math.min(...xs), x1 = Math.max(...xs); if (x0 === x1) { x0 -= 864e5; x1 += 864e5; }
  let y0 = Math.min(...ys), y1 = Math.max(...ys); const padY = (y1 - y0) * 0.15 || Math.max(1, y1 * 0.05); y0 -= padY; y1 += padY;
  const X = t => L + (t - x0) / (x1 - x0) * (W - L - R), Y = v => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
  const ticks = [y0 + padY, (y0 + y1) / 2, y1 - padY];
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.t).toFixed(1)},${Y(p.v).toFixed(1)}`).join(' ');
  const area = `${line} L${X(pts[pts.length - 1].t).toFixed(1)},${H - B} L${X(pts[0].t).toFixed(1)},${H - B} Z`;
  const lp = pts[pts.length - 1];
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">
    ${ticks.map(v => `<line class="grid" x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text class="lbl" x="${L - 6}" y="${(Y(v) + 3).toFixed(1)}" text-anchor="end">${esc(fmtY(v))}</text>`).join('')}
    <text class="lbl" x="${L}" y="${H - 4}">${esc(shortDate(pts[0].t))}</text>
    ${pts.length > 1 ? `<text class="lbl" x="${W - R}" y="${H - 4}" text-anchor="end">${esc(shortDate(lp.t))}</text>` : ''}
    ${pts.length > 1 ? `<path class="area" d="${area}"/><path class="line" d="${line}"/>` : ''}
    ${pts.length <= 20 ? pts.map(p => `<circle class="pt" cx="${X(p.t).toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="3.2"/>`).join('') : `<circle class="pt" cx="${X(lp.t).toFixed(1)}" cy="${Y(lp.v).toFixed(1)}" r="4"/>`}
  </svg>`;
}

const latestBody = () => body.slice().sort((a, b) => a.at - b.at).filter(x => x.kg != null).pop();

/* ---------- 7.6: muscle map (volume, recovering, untrained) ---------- */
let bmMode = 'vol';
function muscleData() {
  const now = Date.now(); const last = {}; const vol = {};
  log.forEach(x => (x.exercises || []).forEach(ex => {
    const sets = (ex.sets || []).filter(st => st.r > 0 && !st.skipped).length; if (!sets) return;
    const mus = (Moves.get(ex.name).muscles || []).filter(m => Moves.MNAME[m] && m !== 'full' && m !== 'cardio');
    mus.forEach((m, i) => {
      const at = x.at || parseKey(x.date).getTime(); if (!last[m] || at > last[m]) last[m] = at;
      if (now - at <= 7 * 864e5) vol[m] = (vol[m] || 0) + sets * (i === 0 ? 1 : 0.5);
    });
  }));
  return { last, vol, now };
}
function muscleMapHtml() {
  if (typeof BodyMap === 'undefined') return '';
  const { last, vol, now } = muscleData(); const ALL = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms', 'core', 'lowback', 'glutes', 'quads', 'hams', 'calves'];
  const vals = {}; let tone = 'acc'; let list = '';
  if (bmMode === 'vol') {
    ALL.forEach(m => { vals[m] = Math.min(1, (vol[m] || 0) / 12); });
    const top = ALL.filter(m => vol[m]).sort((a, b) => vol[b] - vol[a]);
    list = top.length ? top.slice(0, 6).map(m => `<span class="bmchip">${Moves.MNAME[m]} <b>${Math.round(vol[m])}</b> sets</span>`).join('') : '<p class="hint">Log a gym workout to see where your sets went this week.</p>';
  } else if (bmMode === 'rec') {
    tone = 'warm';
    const rec = ALL.filter(m => last[m] && now - last[m] < 48 * 36e5);
    rec.forEach(m => { vals[m] = 1 - (now - last[m]) / (48 * 36e5); });
    list = rec.length ? rec.map(m => `<span class="bmchip warm">${Moves.MNAME[m]} · ready in ${Math.max(1, Math.round(48 - (now - last[m]) / 36e5))} h</span>`).join('') : '<p class="hint">Nothing is recovering. Every muscle is ready to train.</p>';
  } else {
    tone = 'cool';
    const un = ALL.filter(m => !last[m] || now - last[m] >= 7 * 864e5);
    un.forEach(m => { vals[m] = last[m] ? Math.min(1, (now - last[m]) / (21 * 864e5)) : 1; });
    list = un.length ? un.map(m => `<span class="bmchip cool">${Moves.MNAME[m]} · ${last[m] ? Math.round((now - last[m]) / 864e5) + ' days' : 'never'}</span>`).join('') : '<p class="hint">You trained every muscle group in the last 7 days.</p>';
  }
  return `<div class="sect"><span>Muscle map</span></div>
    <div class="block bmcard"><div class="seg bmseg" role="tablist">${[['vol', 'This week'], ['rec', 'Recovering'], ['un', 'Untrained']].map(([k, n]) => `<button data-bm="${k}" role="tab" aria-selected="${bmMode === k}" class="${bmMode === k ? 'on' : ''}">${n}</button>`).join('')}</div>
    ${BodyMap.svg(vals, { tone, label: bmMode === 'vol' ? 'Sets per muscle this week' : bmMode === 'rec' ? 'Muscles still recovering' : 'Muscles not trained for 7 days or more' })}
    <div class="bmlist">${list}</div></div>`;
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-bm]'); if (!b) return; bmMode = b.dataset.bm; tap(); rerenderKeepScroll(); });

function viewProgress() {
  const today = today0();
  // Year heatmap: 53 weeks ending this week.
  const mins = {}; log.forEach(x => { mins[x.date] = (mins[x.date] || 0) + (x.dur || 0) / 60; });
  const offset = (today.getDay() - S.weekStart + 7) % 7;
  const start = addDays(today, -offset - 52 * 7);
  let heat = ''; let lastMonth = -1;
  for (let w = 0; w < 53; w++) {
    const wk0 = addDays(start, w * 7);
    const mo = wk0.getMonth();
    heat += `<span class="ml">${mo !== lastMonth && wk0.getDate() <= 7 ? MONTHS[mo].slice(0, 3) : ''}</span>`;
    if (mo !== lastMonth && wk0.getDate() <= 7) lastMonth = mo;
    for (let d = 0; d < 7; d++) {
      const dt = addDays(wk0, d); const k = dkey(dt); const m = mins[k] || 0;
      const lv = dt > today ? 'fut' : !m ? '' : m < 20 ? 'l1' : m < 40 ? 'l2' : m < 60 ? 'l3' : 'l4';
      heat += `<i class="${lv} ${k === dkey(today) ? 'td' : ''}" title="${k}${m ? ` · ${Math.round(m)} min` : ''}"></i>`;
    }
  }
  const yStart = new Date(today.getFullYear(), 0, 1);
  const yr = log.filter(x => parseKey(x.date) >= yStart);
  const yrDays = new Set(yr.map(x => x.date)).size;
  const yrHours = yr.reduce((a, x) => a + (x.dur || 0), 0) / 3600;

  // Body weight
  const bw = body.filter(x => x.kg != null).sort((a, b) => a.at - b.at);
  const lb = bw[bw.length - 1];
  let chg = '';
  if (lb) {
    const ref = bw.filter(x => x.at <= lb.at - 25 * 864e5).pop() || bw[0];
    if (ref && ref !== lb) { const dlt = lb.kg - ref.kg; const dd = Math.round((lb.at - ref.at) / 864e5); chg = `<b class="${dlt > 0 ? 'up' : 'down'}">${dlt > 0 ? '▲' : dlt < 0 ? '▼' : ''} ${wOut(Math.abs(dlt))} ${wUnit()}</b> in ${dd} days`; }
  }
  const bwPts = bw.filter(x => x.at >= Date.now() - 180 * 864e5).map(x => ({ t: x.at, v: S.unit === 'lb' ? x.kg * KG_LB : x.kg }));

  // Records
  const names = [...allExerciseNames()];
  const recs = names.map(n => ({ n, st: exerciseStats(n) })).filter(r => r.st.sessions.length);

  view.innerHTML = topbar('Progress') + `<div class="page">
    ${artCard('stairs', pickQuote('progress'), { small: true })}
    <div class="sect"><span>Steps</span>${STP.enabled ? `<span style="text-transform:none;letter-spacing:0">Goal ${fmtN(S.stepGoal)}</span>` : ''}</div>
    ${(() => {
      if (!STP.enabled && !Object.keys(STP.days).length) return stepsCardHtml();
      const st = stepStats(stepsRange === 'week' ? 7 : 30);
      return `<div class="chart-card">
        <div class="seg" style="background:var(--surface-2);margin:0 0 6px"><button class="${stepsRange === 'week' ? 'on' : ''}" data-srange="week">7 days</button><button class="${stepsRange === 'month' ? 'on' : ''}" data-srange="month">30 days</button></div>
        ${stepBars(st.arr)}
        <div class="sstats"><div><b>${fmtN(st.avg)}</b><span>Daily average</span></div><div><b>${fmtN(st.best.v)}</b><span>Best${st.best.d ? ' · ' + esc(shortDate(st.best.d)) : ''}</span></div><div><b>${st.goalDays}/${st.arr.length}</b><span>Goal days</span></div><div><b>${st.streak}</b><span>Goal streak</span></div></div>
        <div class="s" style="color:var(--muted);font-size:13px;margin-top:10px">${fmtN(st.total)} steps · ${distStr(st.total)} · ${fmtN(stepsKcal(st.total))} kcal in ${st.arr.length} days</div>
        ${STP.enabled ? '' : `<div style="margin-top:10px">${stepsCardHtml()}</div>`}
      </div>`;
    })()}
    ${muscleMapHtml()}
    <button class="nudge" data-h="score" style="margin-top:12px">${ic('chart')}<span><b>Weekly scorecard.</b> Workouts, steps, protein, water, sleep and money, day by day.</span></button>
    ${(() => { const prs = prBoard().slice(0, prShowAll ? 60 : 6); return prs.length ? `<div class="sect"><span>Personal records</span>${prBoard().length > 6 ? `<button class="linkbtn" data-a="prall">${prShowAll ? 'Show less' : 'See all'}</button>` : ''}</div>
      <div class="block" style="padding:0">${prs.map(x => `<div class="mini-row"><span>🏆 ${esc(x.name)}<small>${esc(shortDate(parseKey(x.date).getTime()))}</small></span><b>${x.w ? `${wOut(x.w)} ${wUnit()} × ${x.r}` : `${x.r} reps`}</b></div>`).join('')}</div>` : ''; })()}
    ${routesHtml()}
    <div class="sect"><span>Progress photos</span></div>
    ${Health.photosHtml()}
    <div class="sect">${today.getFullYear()} so far</div>
    <div class="yr">
      <div class="stat"><div class="k">Workouts</div><div class="v">${yr.length}</div></div>
      <div class="stat"><div class="k">Active days</div><div class="v">${yrDays}</div></div>
      <div class="stat"><div class="k">Hours</div><div class="v">${trim1(yrHours)}</div></div>
    </div>
    <div class="sect">Last 12 months</div>
    <div class="heat-wrap"><div class="heat-scroll" id="heatsc"><div class="heat">${heat}</div></div>
      <div class="heat-legend"><span>Each square is a day</span><span class="lv">Less <i style="background:var(--surface-2)"></i><i style="background:var(--accent);opacity:.3"></i><i style="background:var(--accent);opacity:.55"></i><i style="background:var(--accent);opacity:.8"></i><i style="background:var(--accent)"></i> More</span></div></div>
    <div class="sect"><span>Body weight</span><button class="btn sm" data-a="bw" style="background:var(--accent);color:var(--accent-ink)">${ic('plus')}Log weight</button></div>
    <div class="chart-card">
      ${lb ? `<div class="top"><div><div class="k">Latest · ${esc(shortDate(lb.at))}</div><div class="big">${wOut(lb.kg)}<small>${wUnit()}</small></div>${chg ? `<div class="chg">${chg}</div>` : ''}</div>
</div>
        ${bwPts.length > 1 ? lineChart(bwPts) : '<div class="s" style="color:var(--muted);font-size:13px;margin-top:10px">Log your weight again on another day to see the trend line.</div>'}
        <button class="btn ghost" data-a="bwhist" style="height:40px;margin-top:6px">Full body log (${body.length})</button>`
        : `<div class="empty" style="padding:10px 6px"><b>No weigh-ins yet</b>Log your weight once a week, same time of day, for a clean trend.</div>`}
    </div>
    <div class="sect"><span>Measurements</span><span style="text-transform:none;letter-spacing:0">${lUnit()} · tap for chart</span></div>
    <div class="meas-grid">${MEAS.map(([k, n]) => {
      const rows = body.filter(x => x[k]).sort((a, b) => a.at - b.at);
      const last = rows[rows.length - 1], first = rows[0];
      const dl = last && first && last !== first ? last[k] - first[k] : null;
      return `<button class="meas" data-meas="${k}" data-n="${n}"><span class="k">${n}</span><b>${last ? lOut(last[k]) : '—'}</b><span class="dl">${dl == null ? (last ? esc(shortDate(last.at)) : 'Not measured yet') : `${dl > 0 ? '▲' : dl < 0 ? '▼' : ''} ${lOut(Math.abs(dl))} since ${esc(shortDate(first.at))}`}</span></button>`;
    }).join('')}</div>
    <div class="sect">Personal records</div>
    <div class="block" style="padding:0">${recs.length ? recs.map(r => `<button class="pr-row" data-ex="${esc(r.n)}"><span class="pn"><b>${esc(r.n)}</b><span>${r.st.sessions.length} session${r.st.sessions.length > 1 ? 's' : ''} · last ${esc(shortDate(r.st.last.at))}</span></span>
      <span class="pv"><b>${r.st.maxW ? `${wOut(r.st.maxW)}` : r.st.maxR}</b><span>${r.st.maxW ? `${wUnit()} × ${r.st.bestSet.r}` : 'reps'}</span></span></button>`).join('')
      : `<div class="empty" style="padding:22px 20px"><b>No records yet</b>Log a gym workout and your best lifts show up here.</div>`}</div>
  </div>`;
  const hs = $('#heatsc'); if (hs) hs.scrollLeft = hs.scrollWidth;
  Health.hydrate(view);
  view.querySelector('.page').addEventListener('click', e => {
    const hh = e.target.closest('[data-h]'); if (hh) return Health.handle(hh);
    const ex = e.target.closest('[data-ex]'); if (ex) return showExercise(ex.dataset.ex);
    const sr = e.target.closest('[data-srange]'); if (sr) { stepsRange = sr.dataset.srange; return rerenderKeepScroll(); }
    const so = e.target.closest('[data-a="steps-on"]'); if (so) return enableSteps();
    if (e.target.closest('[data-a="stepbat"]')) return stepsBattery();
    const ms = e.target.closest('[data-meas]'); if (ms) { const has = body.some(x => x[ms.dataset.meas]); return has ? showMeasure(ms.dataset.meas, ms.dataset.n) : openBodyEntry(null); }
    const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'bw') return openBodyEntry(null);
    if (b.dataset.a === 'bwhist') return bodyHistory();
    if (b.dataset.a === 'prall') { prShowAll = !prShowAll; return rerenderKeepScroll(); }
    if (b.dataset.route) return Route.view(b.dataset.route);
  });
}

function showExercise(name) {
  const st = exerciseStats(name);
  const pts = st.sessions.map(s => { const b = bestOf(s.sets); return { t: s.at, v: b.w ? (S.unit === 'lb' ? b.w * KG_LB : b.w) : b.r }; });
  const useW = st.maxW > 0;
  sheet(`<h2>${esc(name)}</h2>
    <p class="sub">Best: ${st.bestSet ? esc(setStr(st.bestSet)) : '—'}${useW ? ` · est. 1RM ${wOut(st.maxE)} ${wUnit()}` : ''}</p>
    <div class="chart-card" style="padding:12px 10px 8px;background:var(--surface-2)"><div class="k" style="padding-left:6px">${useW ? `Heaviest set per session (${wUnit()})` : 'Most reps per session'}</div>${pts.length > 1 ? lineChart(pts, { h: 140 }) : '<div style="color:var(--muted);font-size:13px;padding:10px 6px">Do this exercise again to see a progress chart.</div>'}</div>
    <div class="sect">Sessions</div>
    <div class="mini-list">${st.sessions.slice().reverse().slice(0, 15).map(s => `<div class="mrow"><span>${esc(parseKey(s.date).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }))}</span><b>${esc(summarizeSets(s.sets))}</b></div>`).join('')}</div>`);
}

const MEAS = [['chest', 'Chest'], ['arms', 'Arms'], ['waist', 'Waist'], ['thigh', 'Thigh']];
const latestMeas = k => body.slice().sort((a, b) => a.at - b.at).filter(x => x[k]).pop();

function openBodyEntry(x) {
  const isNew = !x;
  const d = x ? clone(x) : { id: uid(), date: dkey(new Date()), at: Date.now(), kg: latestBody() ? latestBody().kg : null };
  const s = sheet(`<h2>${isNew ? 'Log weight' : 'Edit weigh-in'}</h2>
    <p class="sub">${esc(parseKey(d.date).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }))}</p>
    <div class="unit-in" style="margin-bottom:10px"><input class="field" id="bkg" inputmode="decimal" placeholder="WEIGHT" value="${d.kg != null ? esc(wOut(d.kg)) : ''}" style="font-size:40px;text-align:center"><span>${wUnit()}</span></div>
    <div class="sect" style="margin-top:6px"><span>Measurements (optional)</span><span style="text-transform:none;letter-spacing:0">${lUnit()}</span></div>
    <div class="meas-in">${MEAS.map(([k, n]) => { const last = latestMeas(k); return `<label><span>${n}</span><input class="field body" data-m="${k}" inputmode="decimal" placeholder="${last && isNew ? esc(lOut(last[k])) : '—'}" value="${d[k] ? esc(lOut(d[k])) : ''}"></label>`; }).join('')}</div>
    <p class="hint">Grey numbers are your last measurements. Measure arms and thigh at the widest point, waist at the belly button.</p>
    <div class="btns ${isNew ? '' : 'two'}">${isNew ? '' : '<button class="btn danger" data-a="del">Delete</button>'}<button class="btn primary" data-a="save">Save</button></div>`);
  setTimeout(() => { const i = $('#bkg', s.el); i && i.select(); }, 250);
  s.el.addEventListener('click', async e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'del') { body = body.filter(y => y.id !== d.id); saveBody(); s.close(); rerenderKeepScroll(); return; }
    d.kg = wIn($('#bkg', s.el).value);
    MEAS.forEach(([k]) => { d[k] = lIn($(`[data-m="${k}"]`, s.el).value); });
    if (d.kg == null && !MEAS.some(([k]) => d[k])) { toast('Enter your weight or a measurement'); return; }
    if (d.kg != null && (d.kg < 20 || d.kg > 400)) { toast(`That weight looks off. Check the unit (${wUnit()}).`); return; }
    if (MEAS.some(([k]) => d[k] != null && (d[k] < 10 || d[k] > 250))) { toast(`A measurement looks off. Check the unit (${lUnit()}).`); return; }
    if (isNew) { d.at = Date.now(); body.push(d); } else { const i = body.findIndex(y => y.id === d.id); if (i >= 0) body[i] = d; }
    saveBody(); s.close(); rerenderKeepScroll(); toast('Saved');
  });
}

function bodyHistory() {
  const rows = body.slice().sort((a, b) => b.at - a.at);
  const s = sheet(`<h2>Body log</h2><div class="mini-list">${rows.map(x => {
    const m = MEAS.filter(([k]) => x[k]).map(([k, n]) => `${n.toLowerCase()} ${lOut(x[k])}`).join(' · ');
    return `<button class="mrow" data-id="${x.id}"><span>${esc(parseKey(x.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }))}${m ? `<br><small style="color:var(--muted)">${esc(m)} ${lUnit()}</small>` : ''}</span><b>${x.kg != null ? `${wOut(x.kg)} ${wUnit()}` : '—'}</b></button>`;
  }).join('')}</div>`);
  s.el.addEventListener('click', e => { const r = e.target.closest('[data-id]'); if (!r) return; s.close(); openBodyEntry(body.find(x => x.id === r.dataset.id)); });
}

function showMeasure(k, name) {
  const rows = body.filter(x => x[k]).sort((a, b) => a.at - b.at);
  const pts = rows.map(x => ({ t: x.at, v: S.unit === 'lb' ? x[k] / 2.54 : x[k] }));
  sheet(`<h2>${esc(name)}</h2><p class="sub">${rows.length} measurement${rows.length === 1 ? '' : 's'} · ${lUnit()}</p>
    <div class="chart-card" style="padding:12px 10px 8px;background:var(--surface-2)">${pts.length > 1 ? lineChart(pts, { h: 140 }) : '<div style="color:var(--muted);font-size:13px;padding:10px 6px">Measure again on another day to see the trend.</div>'}</div>
    <div class="sect">History</div>
    <div class="mini-list">${rows.slice().reverse().map(x => `<div class="mrow"><span>${esc(parseKey(x.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }))}</span><b>${lOut(x[k])} ${lUnit()}</b></div>`).join('')}</div>`);
}

/* ---------- weekly plan editor ---------- */
function openPlanEditor() {
  const p = plan ? clone(plan) : emptyPlan();
  const scr = el(`<section class="screen">
    <header class="topbar"><div class="tb-left"><button class="round-btn" data-a="close" aria-label="Close">${ic('close')}</button></div>
      <h1>Weekly Plan</h1>
      <div class="tb-right"><button class="round-btn accent" data-a="save" aria-label="Save">${ic('check')}</button></div></header>
    <div class="scroll"><div class="page" id="pl"></div></div></section>`);
  const pl = $('#pl', scr);
  const order = [0, 1, 2, 3, 4, 5, 6].map(i => (i + S.weekStart) % 7);
  const paint = () => {
    pl.innerHTML = artCard('rings', 'Plan the week. Then just follow the plan.', { small: true }) + `<p style="color:var(--muted);font-size:14px;line-height:1.5;margin:0 4px 14px">Add what you train each day. Turn on the bell to get a reminder at that time. ${isNative ? '' : '<br><b style="color:var(--text)">Reminders work in the installed app.</b>'}</p>` + order.map(dw => {
      const day = p[dw];
      return `<div class="dayblock">
        <div class="dayhead"><span class="d">${WDL[dw].toUpperCase()}</span><button class="restlbl" data-a="rest" data-d="${dw}">Rest day <span class="toggle sm ${day.rest ? 'on' : ''}"></span></button></div>
        ${day.rest ? '' : day.items.map((it, i) => `<div class="dayitem"><span class="ii">${ic(itemIcon(it.type))}</span><span>${esc(it.name)}</span><button data-a="rm" data-d="${dw}" data-i="${i}" aria-label="Remove">${ic('close')}</button></div>`).join('')}
        ${day.rest ? '' : `<div class="dayfoot"><button class="addit" data-a="add" data-d="${dw}">${ic('plus')}Add</button>
          <span class="remind">${ic('bell')}<input type="time" data-d="${dw}" value="${esc(day.time || '06:00')}" ${day.remind ? '' : 'disabled'}><button data-a="remind" data-d="${dw}" aria-label="Reminder"><span class="toggle sm ${day.remind ? 'on' : ''}"></span></button></span></div>`}
      </div>`;
    }).join('');
  };
  let dirty = false;
  const close = async force => {
    if (!force && dirty && !(await confirmBox('Discard plan changes?', '', [{ label: 'Discard', cls: 'danger', value: 1 }, { label: 'Keep editing', cls: 'ghost', value: 0 }]))) return;
    unback(); scr.remove(); render();
  };
  const unback = pushBack(() => close());
  scr.addEventListener('change', e => { const t = e.target; if (t.type === 'time') { p[t.dataset.d].time = t.value || '06:00'; dirty = true; } });
  scr.addEventListener('click', async e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const dw = +b.dataset.d; const day = p[dw];
    switch (b.dataset.a) {
      case 'close': return close();
      case 'save': plan = p; savePlan(); await scheduleReminders(); close(true); toast('Plan saved'); return;
      case 'rest': day.rest = !day.rest; dirty = true; return paint();
      case 'remind': day.remind = !day.remind; dirty = true; return paint();
      case 'rm': day.items.splice(+b.dataset.i, 1); dirty = true; return paint();
      case 'add': return menu(`Add to ${WDL[dw]}`, [
        { icon: 'timer', label: 'Timer workout', run: () => pickTimerFor(t => { day.items.push({ type: 'timer', ref: t.id, name: t.name }); dirty = true; paint(); }) },
        { icon: 'dumbbell', label: 'Gym session', run: async () => { const n = await promptText('Gym session', { placeholder: 'E.G. LEG DAY', suggestions: ['Push', 'Pull', 'Legs', 'Upper body', 'Lower body', 'Full body', 'Chest & triceps', 'Back & biceps', 'Shoulders & arms'] }); if (n) { day.items.push({ type: 'gym', name: n }); dirty = true; paint(); } } },
        { icon: 'run', label: 'Other activity', run: async () => { const n = await promptText('Activity', { placeholder: 'E.G. 5 KM RUN', suggestions: ['Running', 'Walk', 'Cycling', 'Swimming', 'Yoga', 'Stretching', 'Badminton', 'Football', 'Cricket'] }); if (n) { day.items.push({ type: 'note', name: n }); dirty = true; paint(); } } },
      ]);
    }
  });
  paint();
  layer.appendChild(scr);
}

function pickTimerFor(cb) {
  const s = sheet(`<h2>Choose a timer</h2>
    <div class="sect" style="margin-top:6px">My timers</div>${timers.map(t => timerCard(t, { menuBtn: false })).join('') || '<div class="empty" style="padding:10px">No timers yet.</div>'}
    <div class="sect">Templates</div>${allTemplates().filter(t => !t.noLog).map(t => timerCard(t, { menuBtn: false })).join('')}`);
  s.el.addEventListener('click', e => { const c = e.target.closest('.tcard'); if (!c) return; const t = findTimer(c.dataset.id); s.close(); cb(t); });
}

/* ---------- phone features check ---------- */
// Shows, for this phone and build, which native features are connected and working, with a fix for each one that isn't.
async function featureCheck() {
  const row = (ok, name, okTxt, fix) => !isNative ? `<div class="fcrow na"><span class="fci">–</span><span class="fct"><b>${esc(name)}</b><small>Works in the installed app</small></span></div>` : `<div class="fcrow ${ok ? 'ok' : ok === null ? 'na' : 'bad'}"><span class="fci">${ok ? '✓' : ok === null ? '–' : '!'}</span><span class="fct"><b>${esc(name)}</b><small>${esc(ok ? okTxt : fix)}</small></span></div>`;
  const s = sheet(`<h2>Phone features</h2><p class="sub">${isNative ? 'Checked just now on this phone.' : 'This is a web preview: phone features only work in the installed app.'}</p><div class="block" style="padding:0" id="fcl"><div class="empty" style="padding:16px">Checking…</div></div>
    <div class="btns"><button class="btn" data-a="ntest">${ic('bell')}Send a test notification</button></div>`);
  const out = [];
  const safe = async f => { try { return await f(); } catch (e) { return false; } };
  const notif = P.LocalNotifications ? await safe(async () => (await P.LocalNotifications.checkPermissions()).display === 'granted') : null;
  out.push(row(notif, 'Notifications', 'Allowed', P.LocalNotifications ? `Off. Allow notifications for ${APP_NAME} in phone Settings → Apps → ${APP_NAME}.` : 'Not available here.'));
  const lock = P.AppLock ? await safe(async () => !!(await P.AppLock.available()).available) : null;
  out.push(row(lock, 'Fingerprint / screen lock', 'Ready for Money, Journal and Documents', P.AppLock ? 'Your phone has no screen lock. Set one in phone Settings → Security.' : 'Missing from this build.'));
  const vault = P.Vault ? await safe(async () => !!(await P.Vault.available()).available) : null;
  out.push(row(vault, 'Secure storage (encryption)', 'Money, journal and document details are encrypted', P.Vault ? 'The phone\'s secure keystore isn\'t working.' : 'Missing from this build.'));
  let alarm = null, alarmFix = 'Missing from this build.';
  if (P.Alarm) { const p = await safe(() => P.Alarm.permissions()); alarm = !!(p && p.exact && p.fullScreen); alarmFix = !p ? 'Alarm part didn\'t respond.' : !p.exact ? `Allow "Alarms & reminders" for ${APP_NAME} (Clock tab shows a button).` : 'Allow full-screen alerts so alarms show over the lock screen.'; }
  out.push(row(alarm, 'Alarm clock', 'Can ring on time over the lock screen', alarmFix));
  out.push(row(P.Ocr ? true : null, 'Screenshot reader', 'Connected. The first scan may wait while Google Play services downloads it', 'Missing from this build.'));
  out.push(row(P.Steps ? !!STP.avail : null, 'Step counter', STP.enabled ? 'Counting' : 'Available. Turn it on from Today', 'No step sensor or the step part is missing.'));
  out.push(row(P.Speech ? true : null, 'Voice add', 'Uses your phone\'s speech-to-text', 'Missing from this build.'));
  out.push(row(P.TextToSpeech ? true : null, 'Voice coaching', 'Counts reps and reads your briefing', 'Missing from this build.'));
  out.push(row(P.Widget ? true : null, 'Home-screen widgets', `Long-press the home screen → Widgets → ${APP_NAME}`, 'Missing from this build.'));
  out.push(row(P.Filesystem ? true : null, 'Photo storage', 'Progress, journal and document photos are saved on the phone', 'Missing from this build.'));
  const box = $('#fcl', s.el); if (box) box.innerHTML = out.join('');
  s.el.addEventListener('click', async e => {
    if (!e.target.closest('[data-a="ntest"]')) return;
    if (!P.LocalNotifications) { toast('Notifications work in the installed app'); return; }
    try { await BG.ensurePermission(true); await P.LocalNotifications.schedule({ notifications: [{ id: 9991, title: `✅ ${APP_NAME} test`, body: 'Notifications are working.', channelId: 'kw_remind', schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true }, smallIcon: 'ic_stat_kw', iconColor: S.accent }] }); toast('A test notification will appear in 5 seconds'); } catch (err) { toast('Could not send a test notification'); }
  });
}

/* ---------- backup & restore ---------- */
// One file with everything (optionally photos, optionally password-protected), a clear list of what's in it,
// and a restore that shows a preview, checks the file and reports exactly what was restored.
const BACKUP_VERSION = 6;
const b64e = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
const b64d = str => Uint8Array.from(atob(str), c => c.charCodeAt(0));
async function passKey(pass, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 210000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function encryptText(text, pass) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await passKey(pass, salt), new TextEncoder().encode(text));
  return { app: 'vyora', enc: 'aes-gcm-pbkdf2', salt: b64e(salt), iv: b64e(iv), data: b64e(ct) };
}
async function decryptText(o, pass) {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(o.iv) }, await passKey(pass, b64d(o.salt)), b64d(o.data));
  return new TextDecoder().decode(pt);
}
function backupInventory(withMoney) {
  const H = Health.data, Ld = Life.data, M = withMoney ? Money.data : null;
  return [
    ['Workouts & calendar', `${log.length} workouts`], ['Timers', `${timers.length} timers`], ['Weekly plan & program', hasPlan() || Program.current ? 'Yes' : 'None yet'],
    ['My workouts', `${Coach.mine.length} saved`], ['Body weight', `${body.length} weigh-ins`], ['Steps', `${Object.keys(STP.days).length} days`],
    ['Health (food, sleep, check-ins)', `${Object.keys(H.nut || {}).length + Object.keys(H.sleep || {}).length} days`],
    ['Money', withMoney ? `${M.txns.length} entr${M.txns.length === 1 ? 'y' : 'ies'} · ${M.bills.length} bill${M.bills.length === 1 ? '' : 's'}` : 'Not included (locked)'],
    ['Life', Life.isSealed() ? 'Journal and document details can\'t be read on this phone' : `${Ld.notes.length} notes · ${Ld.tasks.length} tasks · ${Ld.reminders.length} reminders · ${Ld.alarms.length} alarms · ${Ld.journal.length} journal · ${(Ld.docs || []).length} documents`],
    ['Settings', 'Yes'],
  ];
}
function photoCounts() {
  const H = Health.data, Lr = Life.rawData;
  const prog = (H.photos || []).length, jr = Lr.journal.reduce((a, j) => a + (j.photos || []).length, 0), dc = (Lr.docs || []).reduce((a, d) => a + (d.photos || []).length, 0);
  return { total: prog + jr + dc, desc: [prog ? `${prog} progress` : '', jr ? `${jr} journal` : '', dc ? `${dc} document` : ''].filter(Boolean).join(', ') };
}
async function collectPhotos() {
  const files = {}; const H = Health.data; const Lr = Life.rawData;
  for (const path of [...new Set((H.photos || []).map(p => p.path).filter(Boolean))]) { try { const r = await P.Filesystem.readFile({ path, directory: 'DATA' }); files[path] = r.data; } catch (e) { /* missing file */ } }
  // Journal and document photos may be encrypted on the phone; the backup stores them readable (protect it with a password).
  for (const p of [...Lr.journal.flatMap(j => j.photos || []), ...(Lr.docs || []).flatMap(d => d.photos || [])]) { if (!p || !p.path || files[p.path]) continue; const b = await Life.photoB64(p); if (b) files[p.path] = b; }
  (H.photos || []).filter(p => !p.path).forEach(p => { const d = DB.get('ph_' + p.id, null); if (d) files['ph:' + p.id] = d; });
  return files;
}
async function backupData(opts = {}) {
  const withMoney = opts.money !== false;
  const out = { app: 'vyora', version: BACKUP_VERSION, exportedAt: new Date().toISOString(), timers, log, body, plan, customEx, steps: STP.days, program: Program.current,
    money: withMoney ? Money.data : null, health: opts.photos ? Health.data : Object.assign(Health.data, { photos: [] }), workouts: Coach.mine,
    life: opts.photos ? Life.rawData : Life.data, settings: Object.assign({}, S, { lastBackup: undefined }), includes: { photos: !!opts.photos, money: withMoney } };
  if (opts.photos) out.files = await collectPhotos();
  return out;
}
async function exportBackup() {
  let withMoney = true;
  if (Money.isLocked() || Money.isSealed()) {
    const v = await confirmBox('Include Money?', 'Money is locked. Unlock it to include your money data in the backup.', [{ label: 'Unlock & include', cls: 'primary', value: 'unlock' }, { label: 'Back up without Money', cls: 'ghost', value: 'skip' }]);
    if (!v) return;
    withMoney = v === 'unlock' ? await Money.ensureOpen() : false;
    if (v === 'unlock' && !withMoney) return;
  }
  const inv = backupInventory(withMoney);
  let photos = false, pass = true;
  const pc = photoCounts();
  const exclText = () => photos ? 'Not included: custom ringtones. Exercise photos come with the app.' : `Not included: ${pc.total ? `${pc.total} photo${pc.total === 1 ? '' : 's'} (${pc.desc}), ` : ''}custom ringtones. Choose Full backup to include photos.`;
  const s = sheet(`<h2>Back up</h2><p class="sub">Everything below goes into one file you can save to Google Drive, WhatsApp or Files.</p>
    <div class="seg" style="background:var(--surface-2)"><button class="on" data-bk="data">Data backup</button><button data-bk="full">Full backup${pc.total ? ` · ${pc.total} photos` : ''}</button></div>
    <div class="block" style="padding:0">${inv.map(([k, v]) => `<div class="mini-row"><span>${esc(k)}</span><b class="${/Not included/.test(v) ? 'badt' : ''}">${esc(v)}</b></div>`).join('')}<div class="mini-row"><span>Photos</span><b id="bphv" class="${pc.total ? 'badt' : ''}">${pc.total ? 'Not included' : 'None'}</b></div></div>
    <div class="block" style="margin-top:12px">
      <button class="set-row" data-a="pass"><span class="st"><div class="t">Protect with a password</div><div class="s">Recommended: the file has your money, journal and documents. You'll need the password to restore.</div></span><span class="toggle on" id="bpw"></span></button>
    </div>
    <p class="hint" id="bexcl">${esc(exclText())}</p>
    <div class="btns"><button class="btn primary" data-a="go">${ic('upload')}Create backup</button></div>`);
  s.el.addEventListener('click', async e => {
    const bk = e.target.closest('[data-bk]');
    if (bk) { photos = bk.dataset.bk === 'full'; $$('[data-bk]', s.el).forEach(x => x.classList.toggle('on', x === bk)); const pv = $('#bphv', s.el); pv.textContent = photos ? `${pc.total} included` : pc.total ? 'Not included' : 'None'; pv.classList.toggle('badt', !photos && pc.total > 0); $('#bexcl', s.el).textContent = exclText(); return; }
    const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'photos') return;
    if (b.dataset.a === 'pass') { pass = !pass; $('#bpw', s.el).classList.toggle('on', pass); return; }
    if (b.dataset.a !== 'go') return;
    let pw = null;
    if (!pass && !(await confirmBox('Save without a password?', 'Anyone who gets this file could read your workouts, money, journal and document details. Keep it somewhere private.', [{ label: 'Save without password', cls: 'danger', value: 1 }, { label: 'Go back', cls: 'ghost', value: 0 }]))) return;
    if (pass) {
      pw = await promptText('Backup password', { placeholder: 'At least 6 characters', ok: 'Next', type: 'password' }); if (!pw) return;
      if (pw.length < 6) { toast('Use at least 6 characters'); return; }
      const pw2 = await promptText('Type it again', { placeholder: 'Same password', ok: 'Create backup', type: 'password' }); if (pw2 !== pw) { toast('Passwords did not match'); return; }
    }
    s.close();
    await writeBackup({ photos, money: withMoney }, pw);
  });
}
async function writeBackup(opts, pw) {
  const fname = `${GYM ? 'reprise' : 'vyora'}-backup-${dkey(new Date())}${pw ? '-locked' : ''}.json`;
  try {
    toast('Preparing backup…');
    const data = await backupData(opts);
    let json = JSON.stringify(data);
    if (pw) json = JSON.stringify(await encryptText(json, pw));
    if (P.Filesystem && P.Share) {
      const r = await P.Filesystem.writeFile({ path: fname, data: json, directory: 'CACHE', encoding: 'utf8' });
      await P.Share.share({ title: `${APP_NAME} backup`, text: `${APP_NAME} backup · ${log.length} workouts${opts.money ? ` · ${Money.data.txns.length} money entries` : ''}`, files: [r.uri], dialogTitle: 'Save backup to Drive, WhatsApp, Files…' });
    } else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      a.download = fname; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }
    S.lastBackup = Date.now(); S.lastBackupInfo = { at: Date.now(), kb: Math.round(json.length / 1024), photos: !!opts.photos, money: !!opts.money, locked: !!pw }; S.lastBackupError = null; saveSettings();
    toast('Backup ready. Keep it somewhere safe like Google Drive.');
    if (currentTab === 'settings' || currentTab === 'today') rerenderKeepScroll();
  } catch (e) {
    if (String(e && e.message || e).toLowerCase().includes('cancel')) return;
    S.lastBackupError = { at: Date.now(), msg: String(e && e.message || 'unknown error') }; saveSettings();
    toast('Backup failed: ' + (e && e.message ? e.message : 'unknown error'));
  }
}
function importBackup() {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = '*/*';
  inp.onchange = () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    const rd = new FileReader();
    rd.onload = () => restoreFromText(String(rd.result));
    rd.onerror = () => toast('That file couldn\'t be read. Pick the backup file again.');
    rd.readAsText(f);
  };
  document.body.appendChild(inp); inp.click(); setTimeout(() => inp.remove(), 60000);
}
const APP_IDS = ['vyora', 'muscle-money', 'kranthi-workouts'];
async function restoreFromText(text) {
  if (!text || text.length > 400e6) { toast(`That file is too big or empty to be a ${APP_NAME} backup`); return; }
  let data;
  try { data = JSON.parse(text); } catch (e) { toast(`That file is not a ${APP_NAME} backup`); return; }
  if (data && data.enc) {
    const pw = await promptText('This backup is password-protected', { placeholder: 'Backup password', ok: 'Open', type: 'password' }); if (!pw) return;
    try { data = JSON.parse(await decryptText(data, pw)); } catch (e) { toast('That password didn\'t open this backup. Check the password, or pick another backup file.'); return; }
  }
  if (!data || !APP_IDS.includes(data.app)) { toast(`That file is not a ${APP_NAME} backup`); return; }
  if ((data.version || 1) > BACKUP_VERSION) { toast(`This backup is from a newer version of ${APP_NAME}. Update the app first.`); return; }
  // RepRise takes only the gym side of a Vyora backup: Money and Life stay in Vyora (no double reminders or alarms).
  if (GYM) { delete data.money; delete data.life; }
  const isArr = x => x == null || Array.isArray(x);
  const objOk = x => x == null || (typeof x === 'object' && !Array.isArray(x));
  if (!isArr(data.timers) || !isArr(data.log) || !isArr(data.body) || !objOk(data.money) || !objOk(data.life) || !objOk(data.health) || !objOk(data.steps)
    || (data.money && !isArr(data.money.txns)) || (data.life && !isArr(data.life.notes))) { toast('This backup looks damaged, so nothing was changed'); return; }
  const when = data.exportedAt ? new Date(data.exportedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : 'unknown date';
  const lines = [`${(data.log || []).length} workouts · ${(data.timers || []).length} timers · ${(data.body || []).length} weigh-ins`,
    ...(GYM ? [`Plan, programs, my workouts, body weight, steps and health logs`, 'Money and Life stay in Vyora'] : [
    data.money ? `Money: ${(data.money.txns || []).length} entries · ${(data.money.bills || []).length} bills` : 'Money: not in this backup',
    data.life ? `Life: ${(data.life.notes || []).length} notes · ${(data.life.tasks || []).length} tasks · ${(data.life.reminders || []).length} reminders` : 'Life: not in this backup']),
    data.files ? `${Object.keys(data.files).length} photos` : 'No photos in this backup (photos already on this phone are kept)'];
  const v = await confirmBox(`Restore backup from ${when}?`, lines.join('\n') + '\n\nMerge keeps what is on this phone and adds what is missing. Replace wipes this phone first.', [
    { label: 'Merge with this phone', cls: 'primary', value: 'merge' }, { label: 'Replace everything', cls: 'danger', value: 'replace' }, { label: 'Cancel', cls: 'ghost', value: null }]);
  if (!v) return;
  if (v === 'replace' && !(await confirmBox('Replace everything?', 'All workouts, money and Life data on this phone will be replaced by the backup. This can\'t be undone.', [{ label: 'Yes, replace', cls: 'danger', value: 1 }, { label: 'Cancel', cls: 'ghost', value: 0 }]))) return;
  if (data.money && (Money.isLocked() || Money.isSealed()) && !(await Money.ensureOpen())) { toast('Unlock Money to restore it'); return; }
  const done = [], failed = [];
  const step = (name, fn) => { try { fn(); done.push(name); } catch (e) { failed.push(name); console.warn('restore', name, e); } };
  const byId = (a, b) => { const m = new Map(); (a || []).forEach(x => m.set(x.id, x)); (b || []).forEach(x => { if (!m.has(x.id)) m.set(x.id, x); }); return [...m.values()]; };
  if (v === 'replace') {
    step('Workouts', () => { timers = data.timers || []; log = data.log || []; body = data.body || []; plan = data.plan || null; customEx = data.customEx || []; });
    step('Program', () => { Program.current = data.program || null; if (data.program) DB.set('program', data.program); else DB.del('program'); });
    if (data.money) step('Money', () => { Money.data = data.money; });
    if (data.health) step('Health', () => { Health.data = data.health; if (data.files) Health.replacePhotos(data.health.photos || []); });
    if (data.workouts) step('My workouts', () => { Coach.mine = data.workouts; });
    if (data.life) step('Life', () => { Life.data = data.life; });
    if (data.settings) step('Settings', () => { const keep = { notifAsked: S.notifAsked, lastBackup: S.lastBackup, lastBackupInfo: S.lastBackupInfo, ...(VY ? { vy9: 1 } : {}), ...(GYM ? { gymInit: 1, gymOnboard: S.gymOnboard, hx: S.hx, hxStart: S.hxStart, theme: S.theme, accent: S.accent, onboarded: true } : {}) }; Object.assign(S, DEFAULTS, data.settings, keep, { v55: 1, v6: 1 }); });
  } else {
    step('Workouts', () => { timers = byId(timers, data.timers); log = byId(log, data.log); body = byId(body, data.body); customEx = [...new Set([...customEx, ...(data.customEx || [])])]; if (!hasPlan() && data.plan) plan = data.plan; });
    if (!Program.current && data.program) step('Program', () => { Program.current = data.program; DB.set('program', data.program); });
    if (data.money) step('Money', () => { const cur = Money.data; const inc = data.money; Money.data = Object.assign({}, inc, cur, { setup: cur.setup || inc.setup, txns: byId(cur.txns, inc.txns), bills: byId(cur.bills, inc.bills), rules: Object.assign({}, inc.rules, cur.rules), cats: byId(cur.cats, inc.cats), accounts: byId(cur.accounts, inc.accounts), goals: byId(cur.goals, inc.goals), people: byId(cur.people, inc.people), transfers: byId(cur.transfers, inc.transfers), settles: byId(cur.settles, inc.settles), limits: Object.assign({}, inc.limits, cur.limits) }); });
    if (data.health) step('Health', () => { Health.merge(data.health); if (data.health.photos && data.health.photos.length) Health.addPhotos(data.health.photos); });
    if (data.workouts) step('My workouts', () => { Coach.mine = byId(Coach.mine, data.workouts); });
    if (data.life) step('Life', () => { Life.merge(data.life); });
  }
  // Replace: steps become exactly the backup's. Merge: keep the higher count for each day.
  step('Steps', () => { if (v === 'replace') { Object.keys(STP.days).forEach(k => delete STP.days[k]); Object.assign(STP.days, data.steps || {}); } else Object.entries(data.steps || {}).forEach(([d, n]) => { STP.days[d] = Math.max(STP.days[d] || 0, n || 0); }); DB.set('steps', STP.days); });
  if (data.files) {
    let n = 0;
    for (const [path, b64] of Object.entries(data.files)) {
      try { if (path.startsWith('ph:')) DB.set('ph_' + path.slice(3), b64); else if (P.Filesystem) { await P.Filesystem.writeFile({ path, data: b64, directory: 'DATA', recursive: true }); } n++; } catch (e) { /* skip */ }
    }
    (n ? done : failed).push(`${n} photos`);
    // Photos the records point to that weren't in the file.
    const want = [...((data.health || {}).photos || []).map(p => p.path || ('ph:' + p.id)), ...((data.life || {}).journal || []).flatMap(j => (j.photos || []).map(p => p.path)), ...((data.life || {}).docs || []).flatMap(d => (d.photos || []).map(p => p.path))].filter(Boolean);
    const missing = want.filter(p => !(p in data.files)).length; if (missing) failed.push(`${missing} photo file${missing === 1 ? '' : 's'} missing from the backup`);
  }
  const okWrites = [saveTimers(), saveLog(), saveBody(), savePlan(), DB.set('customEx', customEx), saveSettings()];
  if (okWrites.some(x => x === false)) failed.push('saving to this phone (storage may be full)');
  applyTheme(); scheduleReminders(true); render();
  await confirmBox(failed.length ? 'Restored with some problems' : (v === 'replace' ? 'Backup restored' : 'Backup merged'), `Restored: ${done.join(', ') || 'nothing'}${failed.length ? `\nCould not restore: ${failed.join(', ')}` : ''}`, [{ label: 'OK', cls: 'primary', value: 1 }]);
}

/* ---------- settings ---------- */
function viewSettings() {
  const row = (k, t, sub) => `<button class="set-row" data-k="${k}"><span class="st"><div class="t">${t}</div>${sub ? `<div class="s">${sub}</div>` : ''}</span><span class="toggle ${S[k] ? 'on' : ''}"></span></button>`;
  const since = S.lastBackup ? Math.floor((Date.now() - S.lastBackup) / 864e5) : null;
  view.innerHTML = topbar(GYM || VY ? 'Profile' : 'Settings') + `<div class="page">
    <div class="sect">Appearance</div>
    <div class="block">
      <div class="set-row" style="padding-bottom:10px"><span class="st"><div class="t">Theme</div></span></div>
      <div style="padding:0 16px 12px"><div class="seg" style="background:var(--surface-2);margin:0">${[...(VY || GYM ? [] : [['glow', 'Glow']]), ['light', 'Light'], ['dark', 'Dark'], ['system', 'Phone']].map(([k, n]) => `<button class="${(S.theme || 'light') === k ? 'on' : ''}" data-theme="${k}">${n}</button>`).join('')}</div></div>
      <div class="set-row" style="padding:6px 16px 10px;border-top:1px solid var(--line)"><span class="st"><div class="t">Motion</div><div class="s">${matchMedia('(prefers-reduced-motion: reduce)').matches ? 'Your phone asks for less motion, so animations are kept to a minimum.' : 'Reduce turns off sliding, zooming and moving figures.'}</div></span></div>
      <div style="padding:0 16px 12px"><div class="seg" style="background:var(--surface-2);margin:0">${[['system', 'Follow phone'], ['reduce', 'Reduce']].map(([k, n]) => `<button class="${(S.motion || 'system') === k ? 'on' : ''}" data-motion="${k}">${n}</button>`).join('')}</div></div>
      <div class="set-row" style="padding:6px 16px 10px;border-top:1px solid var(--line)"><span class="st"><div class="t">Action colour</div><div class="s">Buttons and highlights across the app. ${VY ? 'Vyora violet' : 'Prism cobalt'} is the standard.</div></span></div>
      <div class="swatches">${(VY ? [['Vyora violet', PRISM], ['Cobalt', '#2F55D4'], ...ACCENTS.slice(1, 3)] : ACCENTS).map(([n, c]) => `<button data-acc="${c}" class="${c.toLowerCase() === S.accent.toLowerCase() ? 'on' : ''}" style="background:${VY && c === PRISM ? '#5B4CF0' : c}" aria-label="${n}" aria-pressed="${c.toLowerCase() === S.accent.toLowerCase()}"></button>`).join('')}</div>
    </div>
    <div class="block">
${GYM ? '' : `<div class="set-row" style="padding-bottom:10px"><span class="st"><div class="t">Open the app on</div><div class="s">Where ${APP_NAME} starts each time</div></span></div>
      <div style="padding:0 16px 12px"><div class="seg" style="background:var(--surface-2);margin:0">${(VY ? [['last', 'Last used'], ['home', 'Home'], ['money', 'Money'], ['life', 'Life']] : [['last', 'Last used'], ['home', 'Today'], ['muscle', 'Fitness'], ['money', 'Money'], ['life', 'Life']]).map(([k, n]) => `<button class="${(S.landing || 'last') === k ? 'on' : ''}" data-landing="${k}">${n}</button>`).join('')}</div></div>`}
    </div>
    ${GYM ? '' : `<div class="sect">Modules</div>
    <div class="block">
      <div class="set-row"><span class="st"><div class="t">Show only what you use</div><div class="s">Switch off a whole section. Nothing is deleted, and it comes back when you switch it on.</div></span></div>
      ${[...(VY ? [] : [['mod_muscle', 'Fitness', 'Workouts, timers, steps, health']]), ['mod_money', 'Money', 'Budget, expenses, bills, Scan & pay'], ['mod_life', 'Life', 'Notes, tasks, reminders, journal']].map(([k, t, sub]) => `<button class="set-row" data-mod="${k}"><span class="st"><div class="t">${t}</div><div class="s">${sub}</div></span><span class="toggle ${S[k] !== false ? 'on' : ''}"></span></button>`).join('')}
    </div>`}
    <div class="sect">Notifications</div>
    <div class="block">
      ${NF_TYPES.filter(([k]) => !VY || !['workout', 'rest'].includes(k)).map(([k, t, sub]) => `<button class="set-row" data-nf="${k}"><span class="st"><div class="t">${t}</div><div class="s">${sub}</div></span><span class="toggle ${(S.nf || {})[k] !== false ? 'on' : ''}"></span></button>`).join('')}
${VY ? '' : `      <button class="set-row" data-nf="fourpm"><span class="st"><div class="t">No-workout nudge</div><div class="s">If you haven't trained by ${S.fourPmAt || '16:00'}, ${APP_NAME} reminds you, and mentions your streak.</div></span><span class="toggle ${S.fourPm !== false ? 'on' : ''}"></span></button>
      ${S.fourPm !== false ? `<div class="set-row qhrow"><label class="qh"><span>Remind me at</span><input type="time" id="fourat" value="${S.fourPmAt || '16:00'}"></label></div>` : ''}`}
      <button class="set-row" data-nf="quiet"><span class="st"><div class="t">Quiet hours</div><div class="s">Automatic reminders wait until quiet hours end. Your own reminders, alarms and medicines still ring.</div></span><span class="toggle ${S.quietOn ? 'on' : ''}"></span></button>
      ${S.quietOn ? `<div class="set-row qhrow"><label class="qh"><span>From</span><input type="time" id="qfrom" value="${S.quietFrom || '22:00'}"></label><label class="qh"><span>To</span><input type="time" id="qto" value="${S.quietTo || '07:00'}"></label></div>` : ''}
    </div>
${VY ? '' : `    <div class="sect">Training safety</div>
    <div class="block">
      ${row('suggest', 'Weight suggestions', 'Goes up by 2.5 kg (or 2 reps) after you hit every set twice in a row. Turn off to only see your last numbers.')}
      ${row('streakFreeze', 'Streak freeze', 'One missed day a week does not break your workout streak.')}
      <div class="set-row" style="padding-bottom:8px"><span class="st"><div class="t">How weights go up</div><div class="s">${{ steady: 'Steady: +2.5 kg after you hit every set twice in a row.', double: 'Double progression: add reps up to the top of a range (e.g. 8–12), then add weight and start again.', triple: 'Triple progression: add reps, then add a set, then add weight.' }[S.progRule || 'steady']} Stalls for 3 sessions suggest a lighter week.</div></span></div>
      <div style="padding:0 16px 12px"><div class="seg" style="background:var(--surface-2);margin:0">${[['steady', 'Steady'], ['double', 'Double'], ['triple', 'Triple']].map(([k, n]) => `<button data-prog="${k}" class="${(S.progRule || 'steady') === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>
      ${row('restNotify', 'Rest timer in notifications', 'Shows the rest countdown in the notification shade and alerts you when rest ends, even with the screen off.')}
      ${row('restFlash', 'Flash the screen when rest ends', 'For loud gyms where you might miss the sound.')}
      ${row('restTips', 'Easy-day suggestions', 'After short sleep or a very hard day, Today suggests a lighter session.')}
      ${row('nightReview', 'Night review', 'At 9:30 pm: mood, energy and one line about your day, saved to your private journal.')}
      ${row('backSafe', 'Back-friendly mode', 'Swaps heavy hinges (deadlifts, bent-over rows, swings) and twisting core work for options that load the lower back less')}
      <div class="set-row"><span class="st"><div class="t">Moves that hurt</div><div class="s">${(S.painMoves || []).length ? esc(S.painMoves.join(', ')) : 'None. Mark a move from its how-to or tap "This hurts" during a workout.'}</div></span>${(S.painMoves || []).length ? '<button class="btn sm" data-a="painclear">Clear</button>' : ''}</div>
      <p class="hint" style="padding:0 16px 14px;margin:0">This is a cautious default, not medical advice. If back pain lasts, gets worse, or comes with weakness, numbness, bladder or bowel changes, or numbness around the groin, see a doctor or physiotherapist.</p>
    </div>
`}    ${VY ? `<div class="sect">Daily life</div><div class="block">${row('nightReview', 'Night review', 'At 9:30 pm: mood, energy and one line about your day, saved to your private journal.')}</div>` : ''}
    <div class="sect">Privacy</div>
    <div class="block">
      ${row('notifDetails', 'Show details in private reminders', 'Off: medicine, bill and document reminders just say "Medicine reminder" or "A bill is due". On: they show the name and amount (still hidden on the lock screen).')}
      <div class="set-row" style="padding-bottom:4px"><span class="st"><div class="t">Locks</div><div class="s">App lock protects all of ${APP_NAME}. Money lock adds a second lock (and encryption) on Money only. Use one or both.</div></span></div>
      <button class="set-row" data-a="applock"><span class="st"><div class="t">App lock</div><div class="s">Ask for fingerprint or phone screen lock every time ${APP_NAME} opens. Locks again ${(S.lockAfter ?? 60) === 0 ? 'as soon as you leave' : (S.lockAfter ?? 60) === 300 ? '5 min after you leave' : '1 min after you leave'}.</div></span><span class="toggle ${S.appLock ? 'on' : ''}"></span></button>
      <button class="set-row" data-a="mlock"><span class="st"><div class="t">Money lock</div><div class="s">PIN or fingerprint for Money, with your money data encrypted. Set it in Money settings.</div></span>${ic('chevR', 'chev')}</button>
      <button class="set-row" data-a="locperm"><span class="st"><div class="t">Location</div><div class="s" id="locst">Weather for where you are, place reminders, where expenses were made, and walk/run routes. Only used on this phone.</div></span>${ic('chevR', 'chev')}</button>
      ${row('artPhotos', 'Photos on quote cards', 'Free photos from Unsplash, downloaded when you are online and kept for offline. Off: the animated figure shows instead and nothing is downloaded.')}
      <button class="set-row" data-a="features"><span class="st"><div class="t">Phone features check</div><div class="s">See which features work on this phone, with fixes</div></span>${ic('chevR', 'chev')}</button>
      <button class="set-row" data-a="mlock"><span class="st"><div class="t">Money lock & auto-lock</div><div class="s">${Money.lockOn() ? 'On' : 'Off'} · set in Money → Settings</div></span>${ic('chevR', 'chev')}</button>
    </div>
${VY ? '' : `    <div class="sect">Sound & alerts</div>
    <div class="block">
      ${row('beeps', 'Beeps', 'Sound at the start of every interval')}
      <div class="opt-row">${Object.entries(SOUNDS).map(([k, v]) => `<button class="chip small ${S.sound === k ? 'on' : ''}" data-snd="${k}">${v.name}</button>`).join('')}</div>
      ${row('countdown', 'Countdown', '3 · 2 · 1 before each interval ends')}
      ${row('voiceCount', 'Spoken countdown', 'Says "3, 2, 1" out loud instead of beeping')}
      ${row('voice', 'Voice cues', 'Speaks "Work", "Rest", exercise names and "Last one"')}
      ${row('halfway', 'Halfway call', 'Says "Halfway" in work intervals of 20s or longer')}
      ${isNative ? row('duck', 'Lower music while speaking', 'Spotify or YouTube Music dips briefly for each cue') : ''}
      ${row('vibrate', 'Vibration', 'Buzz when the interval changes')}
      <button class="set-row" data-a="test"><span class="st"><div class="t">Test sound</div><div class="s">Check your volume before a workout</div></span>${ic('sound')}</button>
    </div>
    <div class="sect">Screen</div>
    <div class="block">
      ${row('flash', 'Screen flash', 'Flash the screen on every interval change')}
      ${row('keepAwake', 'Keep screen on', 'Screen stays awake while a timer is running')}
    </div>
`}${VY ? '' : `    <div class="sect">Background & reminders</div>
    <div class="block">
      ${row('background', 'Alerts in background', 'Notification sound for each interval when you switch apps or lock the phone')}
      ${isNative ? `<button class="set-row" data-a="exact"><span class="st"><div class="t">On-time alerts</div><div class="s">Allow "Alarms & reminders" so background alerts fire to the second</div></span><span class="val" id="exv">${BG.exact === true ? 'ON' : BG.exact === false ? 'ALLOW' : '—'}</span></button>` : ''}
      <button class="set-row" data-a="plan"><span class="st"><div class="t">Weekly plan</div><div class="s">${hasPlan() ? 'Edit your days and reminder times' : 'Plan your week and get reminders'}</div></span>${ic('chevR', 'chev')}</button>
    </div>
    <div class="sect">Steps</div>
    <div class="block">
      <button class="set-row" data-a="steps"><span class="st"><div class="t">Step counting</div><div class="s">${isNative ? (STP.enabled ? 'On. Saves your steps about every 15 minutes and at 23:59, even when the app is closed.' : 'Off. Uses the phone\'s step sensor with almost no battery.') : 'Works in the installed app'}</div></span><span class="toggle ${STP.enabled ? 'on' : ''}"></span></button>
      <button class="set-row" data-a="goal"><span class="st"><div class="t">Daily step goal</div><div class="s">You get a notification when you reach it</div></span><span class="val">${fmtN(S.stepGoal)}</span>${ic('chevR', 'chev')}</button>
      ${row('stepWorkout', 'Big step days count as a workout', `Walk ${fmtN(S.stepWorkoutGoal || 10000)} steps or more and the day counts as a workout, so your streak continues.`)}
      ${S.stepWorkout !== false ? `<button class="set-row" data-a="swgoal"><span class="st"><div class="t">Steps needed for a workout</div><div class="s">Usually more than your daily goal of ${fmtN(S.stepGoal)}</div></span><span class="val">${fmtN(S.stepWorkoutGoal || 10000)}</span>${ic('chevR', 'chev')}</button>` : ''}
      ${STP.enabled ? `<button class="set-row" data-a="stepreset"><span class="st"><div class="t">Reset today's steps</div><div class="s">Use this if today's number looks wrong. Counting restarts from now.</div></span>${ic('reset')}</button>` : ''}
      ${STP.enabled && isNative ? `<button class="set-row" data-a="steplive"><span class="st"><div class="t">Always-on counting</div><div class="s">${STP.live ? 'On. Counts all day and saves every 30 seconds, so steps land on the right day. Shows a small "steps today" notification.' : 'Off. Steps are saved about every 15 minutes, so some may land on the wrong day.'}</div></span><span class="toggle ${STP.live ? 'on' : ''}"></span></button>` : ''}
      <button class="set-row" data-a="height"><span class="st"><div class="t">Height</div><div class="s">For distance and calories</div></span><span class="val">${S.height ? `${lOut(S.height)} ${lUnit().toUpperCase()}` : 'SET'}</span>${ic('chevR', 'chev')}</button>
    </div>
`}    <div class="sect">${VY ? 'Calendar' : 'Units & calendar'}</div>
    <div class="block">
${VY ? '' : `      <div class="set-row"><span class="st"><div class="t">Units</div><div class="s">Weight and measurements</div></span>
        <div class="seg" style="background:var(--surface-2);margin:0;width:150px"><button class="${S.unit !== 'lb' ? 'on' : ''}" data-unit="kg">kg · cm</button><button class="${S.unit === 'lb' ? 'on' : ''}" data-unit="lb">lb · in</button></div></div>`}
      <button class="set-row" data-a="week"><span class="st"><div class="t">Week starts on</div></span><span class="val">${S.weekStart === 1 ? 'MONDAY' : 'SUNDAY'}</span>${ic('chevR', 'chev')}</button>
    </div>
    <div class="sect">Your data</div>
    <div class="block">
      <button class="set-row" data-a="autobk"><span class="st"><div class="t">Automatic weekly backup</div><div class="s">${S.autoBackup ? `On · password protected · saved to Documents/${APP_NAME}${S.autoBackupAt ? ` · last ${esc(shortDate(S.autoBackupAt))}` : ''}` : `Off. Saves an encrypted backup to Documents/${APP_NAME} every week; keeps the last 4.`}</div></span><span class="toggle ${S.autoBackup ? 'on' : ''}"></span></button>
      ${S.autoBackup ? `<button class="set-row" data-a="autobkshare"><span class="st"><div class="t">Save latest backup to Google Drive</div><div class="s">Opens the share sheet; pick Drive</div></span>${ic('chevR', 'chev')}</button>` : ''}
      <button class="set-row" data-a="backup"><span class="st"><div class="t">Back up now</div><div class="s">${since === null ? 'No backup yet. Save one to Google Drive or WhatsApp.' : `Last backup ${since === 0 ? 'today' : since === 1 ? 'yesterday' : since + ' days ago'}${S.lastBackupInfo ? ` · ${S.lastBackupInfo.kb} KB${S.lastBackupInfo.photos ? ' · with photos' : ''}${S.lastBackupInfo.locked ? ' · password' : ''}${S.lastBackupInfo.money ? '' : ' · without Money'}` : ''}`}${S.lastBackupError ? `<br><span class="badt">Last attempt failed: ${esc(S.lastBackupError.msg)}</span>` : ''}</div></span>${ic('upload')}</button>
      ${DB.get('errlog', []).length ? `<button class="set-row" data-a="errlog"><span class="st"><div class="t">Problem log</div><div class="s">${DB.get('errlog', []).length} problem${DB.get('errlog', []).length === 1 ? '' : 's'} recorded. Tap to view or copy for support.</div></span>${ic('info')}</button>` : ''}
      <button class="set-row" data-a="restore"><span class="st"><div class="t">Restore from backup</div><div class="s">Pick a backup file. You can merge or replace.</div></span>${ic('download')}</button>
    </div>
    <div class="about">${GYM ? '<img class="brandlogo rr" alt="RepRise" src="brand/reprise-mark.png"><br><b class="rrname">RepRise</b>' : '<img class="brandlogo" alt="Vyora" src="brand/vyora-logo-dark.png">'}<br><span id="appver">Version ${APP_VERSION}</span> · Personal edition<br>${timers.length} timers · ${log.length} workouts · ${body.length} weigh-ins</div>
    ${VY ? '' : `<div class="about credits"><b>3D exercises</b>: TalktoFit 3D Exercises by Mustafa Cihat Aykaş (MIT). Gym machines: gym3d by devteamdrew (MIT). <button class="linkbtn" data-a="lic3d">Licences</button> · <button class="linkbtn" data-a="clr3d">Clear 3D downloads</button></div>`}
  </div>`;
  (async () => { try { if (!appBuild && P.App && P.App.getInfo) appBuild = await P.App.getInfo(); const v = $('#appver'); if (v && appBuild) v.textContent = `Version ${appBuild.version} (build ${appBuild.build})`; } catch (e) { /* web preview */ } })();
  view.querySelector('.page').addEventListener('click', async e => {
    const b = e.target.closest('[data-k],[data-a],[data-acc],[data-theme],[data-snd],[data-unit],[data-motion],[data-landing]'); if (!b) return;
    if (b.dataset.k) {
      const k = b.dataset.k; S[k] = !S[k]; saveSettings(); $('.toggle', b).classList.toggle('on', S[k]);
      if (k === 'background' && S[k]) BG.ensurePermission(true);
      if (k === 'notifDetails') { Life.refresh && Life.reschedule && Life.reschedule(); Money.rescheduleBills && Money.rescheduleBills(); }
      return;
    }
    if (b.dataset.a === 'lic3d') {
      const [a, g] = await Promise.all(['vendor/ex3d/TALKTOFIT-LICENSE.txt', 'vendor/ex3d/gym3d-LICENSE.txt'].map(u => fetch(u).then(r => r.text()).catch(() => '')));
      sheet(`<h2>3D exercise licences</h2><p class="hint">TalktoFit 3D Exercises · github.com/cihataykas/talktofit-3d-exercises</p><pre class="lictext">${esc(a)}</pre><p class="hint">gym3d · github.com/devteamdrew/gym3d</p><pre class="lictext">${esc(g)}</pre>`); return;
    }
    if (b.dataset.a === 'clr3d') { const u = await Ex3D.usage(); await Ex3D.clear(); toast(u.n ? `Removed ${u.n} downloaded 3D moves` : 'No 3D downloads to remove'); return; }
    if (b.dataset.motion) { S.motion = b.dataset.motion; saveSettings(); applyTheme(); return rerenderKeepScroll(); }
    if (b.dataset.landing) { S.landing = b.dataset.landing; saveSettings(); return rerenderKeepScroll(); }
    if (b.dataset.acc) { S.accent = b.dataset.acc; saveSettings(); applyTheme(); return rerenderKeepScroll(); }
    if (b.dataset.theme) { S.theme = b.dataset.theme; saveSettings(); applyTheme(); return rerenderKeepScroll(); }
    if (b.dataset.unit) { S.unit = b.dataset.unit; saveSettings(); return rerenderKeepScroll(); }
    if (b.dataset.snd) { S.sound = b.dataset.snd; saveSettings(); Snd.unlock(); Snd.play('tick', true); setTimeout(() => Snd.play('go', true), 600); $$('[data-snd]').forEach(x => x.classList.toggle('on', x === b)); return; }
    switch (b.dataset.a) {
      case 'painclear': S.painMoves = []; saveSettings(); return rerenderKeepScroll();
      case 'mlock': return Money.openMoney('settings');
      case 'features': return featureCheck();
      case 'errlog': { const l = DB.get('errlog', []); const text = l.map(x => `${new Date(x.at).toLocaleString()} · ${x.msg} · ${x.where}`).join('\n');
        const v = await confirmBox('Problem log', text || 'Nothing recorded.', [{ label: 'Copy', cls: 'primary', value: 'copy' }, { label: 'Clear', cls: 'ghost', value: 'clear' }]);
        if (v === 'copy') { try { await navigator.clipboard.writeText(text); toast('Copied'); } catch (e) { /* ignore */ } } if (v === 'clear') { DB.set('errlog', []); rerenderKeepScroll(); } return; }
      case 'test': {
        Snd.unlock();
        const cnt = n => (S.voiceCount ? say(String(n), true) : Snd.play('tick', true));
        cnt(3); setTimeout(() => cnt(2), 1000); setTimeout(() => cnt(1), 2000);
        setTimeout(() => { Snd.play('go', true); say('Work', true); buzz(300); }, 3000);
        return;
      }
      case 'week': S.weekStart = S.weekStart === 1 ? 0 : 1; saveSettings(); return rerenderKeepScroll();
      case 'plan': return openPlanEditor();
      case 'backup': return exportBackup();
      case 'restore': return importBackup();
      case 'steps': return STP.enabled ? (await confirmBox('Turn off step counting?', 'Steps already saved stay in your history.', [{ label: 'Turn off', cls: 'danger', value: 1 }, { label: 'Cancel', cls: 'ghost', value: 0 }])) && disableSteps() : enableSteps();
      case 'goal': return pickStepGoal();
      case 'swgoal': return pickStepWorkoutGoal();
      case 'locperm': return askLocationOnce(true);
      case 'applock': return AppGate.toggle();
      case 'mlock': return modOn('money') ? Money.openMoney('settings') : toast('Turn Money on in Modules first');
      case 'autobk': if (S.autoBackup) { S.autoBackup = false; saveSettings(); toast('Automatic backup is off'); return rerenderKeepScroll(); } await autoBackupSetup(); return rerenderKeepScroll();
      case 'autobkshare': return shareAutoBackup();
      case 'steplive': { const on = !STP.live; try { if (P.Steps.setLive) { const r = await P.Steps.setLive({ on }); STP.live = r.live !== false; } } catch (e) { /* ignore */ } toast(STP.live ? 'Always-on counting is on' : 'Always-on counting is off. Steps are saved every 15 minutes.'); return rerenderKeepScroll(); }
      case 'stepreset': if (await confirmBox('Reset today\'s steps?', `Today shows ${fmtN(STP.today)} steps. This sets today to 0 and counts from now.`, [{ label: 'Reset', cls: 'danger', value: 1 }, { label: 'Cancel', cls: 'ghost', value: 0 }])) await resetTodaySteps(); return;
      case 'height': await askHeight(); return rerenderKeepScroll();
      case 'exact':
        if (P.LocalNotifications) {
          try { const r = await P.LocalNotifications.changeExactNotificationSetting(); BG.exact = r.exact_alarm === 'granted'; } catch (err) { /* ignore */ }
          const v = $('#exv'); if (v) v.textContent = BG.exact ? 'ON' : 'ALLOW';
        }
    }
  });
}

/* ---------- 7.4: Get started checklist on Today ---------- */
const fmtINRk = n => (n >= 100000 ? '₹' + (n / 100000).toFixed(1).replace(/\.0$/, '') + 'L' : n >= 1000 ? '₹' + (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : '₹' + Math.round(n || 0));
function getStartedItems() {
  let wx = false; try { wx = !!(Life.rawData && Life.rawData.weather); } catch (e) { /* ignore */ }
  return [
    ['name', 'Add your name', !!S.name],
    ...(modOn('money') ? [['money', 'Set up Money (salary day and budget)', M_SETUP()]] : []),
    ['steps', 'Turn on step counting', !!STP.enabled],
    ['weather', 'Add your area for weather', wx],
    ['plan', 'Plan your workout week', !!(plan && Object.values(plan).some(d => d && d.items && d.items.length))],
    ...(modOn('life') ? [['habit', 'Add one daily habit', !!(Life.habitsInfo && Life.habitsInfo().total)]] : []),
  ];
}
function getStartedHtml() {
  if (S.gsHide) return '';
  const it = getStartedItems(); const done = it.filter(x => x[2]).length;
  if (done === it.length) return '';
  return `<section class="gstart" aria-label="Get started"><div class="gshead"><b>Get started</b><span>${done} of ${it.length}</span><button class="linkbtn" data-a="gshide">Hide</button></div>
    <div class="gsbar"><i style="width:${Math.round(done / it.length * 100)}%"></i></div>
    ${it.map(([k, t, d]) => `<button class="gsrow ${d ? 'd' : ''}" data-a="gs" data-k="${k}" ${d ? 'disabled' : ''}><i aria-hidden="true">${d ? ic('check') : ''}</i><span>${esc(t)}</span>${d ? '' : ic('chevR', 'chev')}</button>`).join('')}</section>`;
}
async function getStartedDo(k) {
  if (k === 'name') { go('settings'); return; }
  if (k === 'money') return Money.openMoney('home');
  if (k === 'steps') return enableSteps();
  if (k === 'weather') { setMode('life'); setTimeout(() => { const b = document.querySelector('[data-tool="weather"]'); if (b) b.click(); }, 200); return; }
  if (k === 'plan') return go('calendar');
  if (k === 'habit') return Life.openTasks ? Life.openTasks('habits') : go('l-tasks');
}

document.addEventListener('click', e => {
  const nf = e.target.closest && e.target.closest('[data-nf]'); if (!nf) return;
  const k = nf.dataset.nf; tap();
  if (k === 'fourpm') { S.fourPm = S.fourPm === false; toast(S.fourPm ? `Nudge at ${S.fourPmAt || '16:00'} if no workout` : 'No-workout nudge off'); }
  else if (k === 'quiet') { S.quietOn = !S.quietOn; toast(S.quietOn ? `Quiet ${S.quietFrom || '22:00'}–${S.quietTo || '07:00'}` : 'Quiet hours off'); }
  else { S.nf = Object.assign({}, S.nf); S.nf[k] = S.nf[k] === false; toast(S.nf[k] ? 'Notifications on' : 'Notifications off'); }
  saveSettings(); rescheduleAll(); rerenderKeepScroll();
});
document.addEventListener('change', e => {
  if (e.target && e.target.id === 'fourat') { S.fourPmAt = e.target.value || '16:00'; saveSettings(); scheduleFourPm(); toast(`Nudge at ${S.fourPmAt} if no workout`); return; }
  if (!e.target || (e.target.id !== 'qfrom' && e.target.id !== 'qto')) return;
  if (e.target.id === 'qfrom') S.quietFrom = e.target.value || '22:00'; else S.quietTo = e.target.value || '07:00';
  saveSettings(); rescheduleAll(); toast(`Quiet ${S.quietFrom || '22:00'}–${S.quietTo || '07:00'}`);
});
document.addEventListener('click', e => {
  const pr = e.target.closest && e.target.closest('[data-prog]');
  if (pr) { S.progRule = pr.dataset.prog; saveSettings(); tap(); return rerenderKeepScroll(); }
  const md = e.target.closest && e.target.closest('[data-mod]'); if (!md) return;
  const k = md.dataset.mod; const on = S[k] === false;
  if (!on && ['mod_muscle', 'mod_money', 'mod_life'].filter(x => S[x] !== false).length <= 1) { toast('Keep at least one section on'); return; }
  S[k] = on; saveSettings(); tap(); toast(on ? 'Section switched on' : 'Section hidden. Your data is kept.'); renderTabs(); rerenderKeepScroll();
});
/* ---------- 7.4: Settings fold into groups ---------- */
const setOpen = new Set(['Appearance']);
function foldSettings() {
  const pg = view.querySelector('.page'); if (!pg) return;
  [...pg.children].forEach(h => {
    if (!h.classList.contains('sect') || h.dataset.fold) return;
    const name = h.textContent.trim(); const body = [];
    let n = h.nextElementSibling; while (n && !n.classList.contains('sect')) { body.push(n); n = n.nextElementSibling; }
    if (!body.length) return;
    h.dataset.fold = '1'; h.classList.add('fold'); h.setAttribute('role', 'button'); h.tabIndex = 0;
    const set = o => { h.classList.toggle('open', o); h.setAttribute('aria-expanded', o); body.forEach(b => { b.hidden = !o; }); };
    set(setOpen.has(name));
    const tgl = () => { const o = !h.classList.contains('open'); if (o) setOpen.add(name); else setOpen.delete(name); set(o); };
    h.addEventListener('click', tgl); h.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tgl(); } });
  });
}
{ const _vs = viewSettings; viewSettings = function () { _vs.apply(this, arguments); if (currentTab === 'settings') foldSettings(); }; }

/* ---------- 7.4: one + button adds anything ---------- */
const PLUS = [
  ['workout', 'dumbbell', 'Workout'], ['upipay', 'scan', 'Scan & pay'], ['expense', 'wallet', 'Expense'],
  ['note', 'note', 'Note'], ['task', 'check', 'Task'], ['reminder', 'bell', 'Reminder'],
  ['water', 'drop', 'Water'], ['voice', 'mic', 'Speak'], ['alarm', 'clock', 'Alarm'],
  ['journal', 'book', 'Journal'], ['list', 'list', 'Checklist'], ['event', 'calendar', 'Event'],
];
function plusSheet() {
  const MOD = { workout: 'muscle', run: 'muscle', water: 'muscle', upipay: 'money', expense: 'money', note: 'life', task: 'life', reminder: 'life', voice: 'life', alarm: 'life', journal: 'life', list: 'life', event: 'life' };
  const s = sheet(`<h2>Add</h2><div class="plusgrid">${PLUS.filter(([k]) => modOn(MOD[k] || 'home')).map(([k, icn, n]) => `<button data-p="${k}"><span>${ic(icn)}</span><b>${n}</b></button>`).join('')}</div>`);
  s.el.addEventListener('click', e => {
    const b = e.target.closest('[data-p]'); if (!b) return; const k = b.dataset.p; s.close();
    setTimeout(() => {
      if (k === 'workout') return openStartSheet();
      if (k === 'run') return Route.start('walk');
      if (k === 'upipay') return Money.scanPay();
      if (k === 'water') { try { Health.addWater(250); } catch (e2) { /* ignore */ } toast('+250 ml water'); if (currentTab === 'home') rerenderKeepScroll(); return; }
      if (k === 'expense') return Money.quickAdd();
      return Life.openAdd(k);
    }, 130);
  });
}

/* ---------- 7.1: outdoor buttons + whole-app lock ---------- */
document.addEventListener('click', e => { const b = e.target.closest('[data-rgo]'); if (b) { e.stopPropagation(); Route.start(b.dataset.rgo); } }, true);
const AppGate = {
  hiddenAt: 0, authing: false,
  on: () => !!S.appLock && isNative && !!P.AppLock,
  show() {
    if (!AppGate.on() || $('#applock')) return;
    const g = el(`<div id="applock" class="applock" role="dialog" aria-modal="true" aria-label="${APP_NAME} is locked"><div class="al-in"><div class="al-logo">${GYM ? '<img src="brand/reprise-mark.png" alt="" width="40" height="40">' : 'V'}</div><b>${APP_NAME} is locked</b><span>Use your fingerprint or phone screen lock</span><button class="btn primary" data-a="alunlock">Unlock</button></div></div>`);
    document.body.appendChild(g);
    try { P.AppLock.setSecure({ on: true }); } catch (e) { /* ignore */ }
    g.querySelector('[data-a=alunlock]').onclick = () => AppGate.ask();
    setTimeout(() => AppGate.ask(), 250);
  },
  async ask() {
    if (AppGate.authing) return; AppGate.authing = true;
    let ok = false;
    try { ok = !!(await P.AppLock.authenticate({ title: `Unlock ${APP_NAME}` })).ok; } catch (e) { ok = false; }
    setTimeout(() => { AppGate.authing = false; }, 800);
    if (ok) { const g = $('#applock'); if (g) g.remove(); AppGate.hiddenAt = 0; updateSecure(); }
  },
  hide() { if (!AppGate.authing) AppGate.hiddenAt = Date.now(); },
  resume() { if (AppGate.on() && !AppGate.authing && AppGate.hiddenAt && Date.now() - AppGate.hiddenAt > (S.lockAfter ?? 60) * 1000) AppGate.show(); },
  async toggle() {
    if (!P.AppLock || !isNative) return toast('App lock works in the installed app');
    if (!S.appLock) {
      const a = await P.AppLock.available().catch(() => ({}));
      if (!a.available) return toast('Set a screen lock or fingerprint in phone Settings → Security first');
      AppGate.authing = true;
      const r = await P.AppLock.authenticate({ title: 'Turn on app lock' }).catch(() => ({ ok: false }));
      setTimeout(() => { AppGate.authing = false; }, 800);
      if (!r.ok) return;
    }
    S.appLock = !S.appLock; saveSettings(); toast(S.appLock ? `${APP_NAME} will ask for your fingerprint when you open it` : 'App lock is off'); render();
  },
};

/* ---------- boot ---------- */
document.addEventListener('visibilitychange', () => { if (!document.hidden && Awake.want) Awake.on(); });
// program.js loads after this file, so draw the first screen once every script has run.
/* ---------- 7.9: feel and flow ---------- */
const fireTier = n => (n >= 30 ? 'f30' : n >= 7 ? 'f7' : n >= 3 ? 'f3' : 'f1');
// Confetti: a short burst for a new PR or a new best streak.
function confetti() {
  if (reduceMotion()) return;
  const box = document.createElement('div'); box.className = 'confetti'; box.setAttribute('aria-hidden', 'true');
  const cols = [S.accent || '#3F51D9', '#F59F00', '#16A34A', '#E8590C', '#7C5CD6', '#0891B2'];
  for (let i = 0; i < 46; i++) { const p = document.createElement('i'); p.style.cssText = `left:${Math.random() * 100}%;background:${cols[i % cols.length]};animation-delay:${Math.random() * 0.25}s;--dx:${(Math.random() - 0.5) * 160}px;--rot:${Math.random() * 720 - 360}deg;width:${6 + Math.random() * 6}px;height:${8 + Math.random() * 8}px`; box.appendChild(p); }
  document.body.appendChild(box); setTimeout(() => box.remove(), 2200);
}
// A new best streak (3 days or more) gets one celebration.
function checkStreakRecord() {
  try {
    const st = computeStats(); if (st.cur < 3 || !st.bestRun || st.cur < st.bestRun.len) return;
    if ((S.bestCelebrated || 0) >= st.cur) return;
    const first = !S.bestCelebrated; S.bestCelebrated = st.cur; saveSettings();
    if (first && st.runs.length <= 1) return; // nothing to beat yet
    confetti(); try { if (P.Haptics) P.Haptics.notification({ type: 'SUCCESS' }); } catch (e) { /* ignore */ }
    toast(`🏆 New best streak: ${st.cur} days!`);
  } catch (e) { /* ignore */ }
}
// What a finished workout did: streak, sets, volume, muscles, and a Share button.
function finishExtras(entry) {
  const st = computeStats(); const sets = (entry.exercises || []).reduce((a, x) => a + (x.sets || []).length, 0);
  const vol = (entry.exercises || []).reduce((a, x) => a + (x.sets || []).reduce((b, s) => b + (s.w || 0) * (s.r || 0), 0), 0);
  const mus = {}; (entry.exercises || []).forEach(ex => (Moves.get(ex.name).muscles || []).forEach((m, i) => { mus[m] = Math.min(1, (mus[m] || 0) + (i === 0 ? 0.5 : 0.25) * Math.max(1, (ex.sets || []).length)); }));
  const hasMus = Object.keys(mus).some(m => Moves.MNAME[m] && m !== 'full');
  return `<div class="fx">
    <div class="fxs"><span class="${fireTier(st.cur)}">🔥 <b>${st.cur}</b> day streak</span>${sets ? `<span><b>${sets}</b> sets</span>` : ''}${vol ? `<span><b>${fmtN(Math.round(wOut(vol)))}</b> ${wUnit()} lifted</span>` : ''}</div>
    ${hasMus && typeof BodyMap !== 'undefined' ? `<div class="fxmap">${BodyMap.svg(mus, { label: 'Muscles you trained' })}</div>` : ''}
    <div class="fxrpe" role="group" aria-label="How hard was this workout?"><span>How hard was it?</span><div>${[1, 2, 3, 4, 5].map(n => `<button data-rpe="${n}" data-rid="${entry.id}" class="${entry.rpe === n ? 'on' : ''}" aria-label="${n} of 5${n === 1 ? ', very easy' : n === 5 ? ', all-out' : ''}">${n}</button>`).join('')}</div><small>1 very easy · 5 all-out</small></div>
    <button class="btn" data-share="${entry.id}">${ic('share')}Share</button>
  </div>`;
}
function finishSheet(entry) {
  try { if (P.Haptics) P.Haptics.notification({ type: 'SUCCESS' }); } catch (e) { /* ignore */ }
  const s = sheet(`<div class="cdone"><div class="cdbig">💪</div><h2>Workout saved</h2><p class="sub">${esc(entry.title || 'Workout')} · ${fmtMins(entry.dur || 0)}</p>${finishExtras(entry)}<button class="btn primary" data-a="ok" style="margin-top:14px;width:100%">Done</button></div>`);
  s.el.addEventListener('click', e => { if (e.target.closest('[data-a="ok"]')) s.close(); });
}
async function shareWorkout(id) {
  const x = log.find(e => e.id === id); if (!x) return;
  const st = computeStats(); const sets = (x.exercises || []).reduce((a, e) => a + (e.sets || []).length, 0);
  const text = `${x.title || 'Workout'} done: ${fmtMins(x.dur || 0)}${sets ? `, ${sets} sets` : ''}. ${st.cur}-day streak 🔥 #${APP_NAME}`;
  try { if (P.Share) await P.Share.share({ title: 'My workout', text }); else if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast('Copied to share'); } } catch (e) { /* cancelled */ }
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-share]'); if (b) { tap(); shareWorkout(b.dataset.share); } });
// 8.3: rate the whole workout 1–5 on the finish card (kept on the log entry as rpe).
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-rpe]'); if (!b) return; tap();
  const x = log.find(z => z.id === b.dataset.rid); if (!x) return;
  x.rpe = +b.dataset.rpe; saveLog(); $$('[data-rpe]', b.parentNode).forEach(z => z.classList.toggle('on', z === b));
});

// Charts: tap a bar to see its exact value.
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-tip]'); $$('.tipb').forEach(x => x.remove()); if (!t) return;
  const r = t.getBoundingClientRect(); const b = document.createElement('div'); b.className = 'tipb'; b.textContent = t.dataset.tip; b.setAttribute('role', 'status');
  document.body.appendChild(b); const w = b.offsetWidth; b.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; b.style.top = Math.max(8, r.top - b.offsetHeight - 8) + 'px';
  tap(); setTimeout(() => b.remove(), 2200);
});

// Haptic tick on toggles, steppers and segmented choices.
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.toggle, .set-row:has(.toggle), .pbtn, .seg button, .chip, .stepbtn')) tap('LIGHT'); }, true);

// Check-mark pop when you tick a task, habit or list item.
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-tdone], [data-hab], [data-li]'); if (!b) return;
  const attr = ['data-tdone', 'data-hab', 'data-li'].find(a => b.hasAttribute(a)); const sel = `[${attr}="${CSS.escape(b.getAttribute(attr))}"]`;
  setTimeout(() => { const n = document.querySelector(sel); if (n) { n.classList.remove('pop'); void n.offsetWidth; n.classList.add('pop'); } }, 40);
}, true);

// Count-up numbers and filling rings when you open a screen (not on every small update).
let animTab = null;
function countUp(root) {
  if (reduceMotion()) return;
  root.querySelectorAll('.stat .v, .sumr b, .mhero .safe b, .mhero .left b, .rbig b, .rstats b').forEach(n => {
    const tn = [...n.childNodes].find(c => c.nodeType === 3 && /\d/.test(c.textContent)); if (!tn) return;
    const m = tn.textContent.match(/^(\D*)([\d,]+(?:\.\d+)?)(.*)$/s); if (!m) return;
    const target = parseFloat(m[2].replace(/,/g, '')); if (!(target > 0) || target > 1e8) return;
    const dec = (m[2].split('.')[1] || '').length, comma = m[2].includes(','); const t0 = performance.now(), D = 650;
    const fmtv = v => { const x = dec ? v.toFixed(dec) : String(Math.round(v)); return comma ? Number(x).toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : x; };
    const stepf = now => { const p = Math.min(1, (now - t0) / D); const v = target * (1 - Math.pow(1 - p, 3)); tn.textContent = m[1] + fmtv(p >= 1 ? target : v) + m[3]; if (p < 1) requestAnimationFrame(stepf); };
    requestAnimationFrame(stepf);
  });
}
new MutationObserver(() => {
  if (animTab === currentTab) return; animTab = currentTab;
  view.classList.add('anim-in'); countUp(view); setTimeout(() => view.classList.remove('anim-in'), 900);
}).observe(view, { childList: true });

// Swipe a list row: left to delete (with Undo), right to edit or tick it off. Buttons still work as before.
(() => {
  let row = null, x0 = 0, y0 = 0, dx = 0, lock = null;
  const rowOf = t => t.closest && t.closest('.txrow, .trow');
  document.addEventListener('touchstart', e => { row = rowOf(e.target); if (!row || row.closest('.sheet')) { row = null; return; } x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; lock = null; }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!row) return; const mx = e.touches[0].clientX - x0, my = e.touches[0].clientY - y0;
    if (lock === null && (Math.abs(mx) > 10 || Math.abs(my) > 10)) lock = Math.abs(mx) > Math.abs(my) * 1.4 ? 'x' : 'y';
    if (lock !== 'x') return; dx = Math.max(-140, Math.min(140, mx));
    row.style.transition = 'none'; row.style.transform = `translateX(${dx}px)`; row.classList.toggle('swl', dx < -70); row.classList.toggle('swr', dx > 70);
  }, { passive: true });
  document.addEventListener('touchend', () => {
    if (!row) return; const r = row; row = null; r.style.transition = 'transform .22s ease'; r.style.transform = ''; r.classList.remove('swl', 'swr');
    if (lock !== 'x' || Math.abs(dx) < 90) return; tap('MEDIUM');
    if (r.classList.contains('txrow')) { const id = r.dataset.tx; if (dx < 0) Money.deleteTx(id); else Money.editTx(id); return; }
    const td = r.querySelector('[data-tdone]'); if (!td) return; const id = td.dataset.tdone;
    if (dx < 0) Life.deleteTask(id); else Life.toggleTask(id);
  }, { passive: true });
})();

// Long-press the + button: add your last expense again.
(() => {
  let t = null, fired = false;
  document.addEventListener('pointerdown', e => { const p = e.target.closest && e.target.closest('[data-plus]'); if (!p) return; fired = false; t = setTimeout(() => {
    fired = true; tap('HEAVY'); const lt = modOn('money') && M_SETUP() ? Money.lastTx() : null;
    if (!lt) { toast('Long-press repeats your last expense. Add one first.'); return; }
    const s = sheet(`<h2>Repeat last expense?</h2><p class="sub">${inrS(lt.amount)}${lt.payee ? ' · ' + esc(lt.payee) : ''}, dated today.</p><div class="btns two"><button class="btn" data-a="no">Cancel</button><button class="btn primary" data-a="yes">Add ${inrS(lt.amount)}</button></div>`);
    s.el.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (!b) return; s.close(); if (b.dataset.a === 'yes') Money.repeatLast(); });
  }, 550); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => document.addEventListener(n, () => clearTimeout(t)));
  document.addEventListener('click', e => { if (fired && e.target.closest && e.target.closest('[data-plus]')) { e.stopPropagation(); e.preventDefault(); fired = false; } }, true);
})();
const inrS = n => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });

// Pull down on Today to refresh weather, steps and the copied-SMS check.
(() => {
  let y0 = null, d = 0; let ind = null;
  view.addEventListener('touchstart', e => { if (currentTab !== 'home' || view.scrollTop > 0 || $('#layer > .screen, .backdrop')) { y0 = null; return; } y0 = e.touches[0].clientY; d = 0; }, { passive: true });
  view.addEventListener('touchmove', e => {
    if (y0 == null) return; d = e.touches[0].clientY - y0; if (d <= 0) return;
    if (!ind) { ind = document.createElement('div'); ind.className = 'ptr'; ind.innerHTML = ic('refresh') || '↻'; document.body.appendChild(ind); }
    const k = Math.min(1, d / 110); ind.style.opacity = k; ind.style.transform = `translate(-50%, ${Math.min(90, d * 0.6)}px) rotate(${d * 2}deg)`;
  }, { passive: true });
  view.addEventListener('touchend', async () => {
    if (y0 == null) return; y0 = null; const go2 = d > 110 && ind; const i = ind; ind = null;
    if (!go2) { if (i) i.remove(); return; }
    i.classList.add('spin'); tap('MEDIUM');
    try { if (P.Steps && STP.enabled) mergeSteps(await P.Steps.refresh()); } catch (e) { /* ignore */ }
    try { if (Life.weatherHere) await Life.weatherHere(true); } catch (e) { /* ignore */ }
    try { Money.clipCheck(); } catch (e) { /* ignore */ }
    rerenderKeepScroll(); setTimeout(() => i.remove(), 300); toast('Updated');
  }, { passive: true });
})();

// 7.7: big, rarely-needed files load after the first screen is drawn, so the app opens faster.
function loadScript(src) { return new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = src; sc.onload = () => res(); sc.onerror = rej; document.head.appendChild(sc); }); }
window.exdbReady = new Promise(res => { window._exdbDone = res; });
function loadExdb() {
  if (typeof EXDB !== 'undefined') return window._exdbDone();
  loadScript('exdb.js').then(() => { Moves._reset(); window._exdbDone(); if (/^(today|timers|calendar|progress|home)$/.test(currentTab) || $('#layer > .screen')) rerenderKeepScroll(); }).catch(() => window._exdbDone());
}
let leafP = null;
function loadLeaflet() {
  if (window.Leaf) return Promise.resolve(window.Leaf);
  if (!leafP) {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'vendor/leaflet/leaflet.css'; document.head.appendChild(l);
    leafP = loadScript('vendor/leaflet/leaflet.js').then(() => { window.Leaf = window.L ? window.L.noConflict() : null; return window.Leaf; }).catch(() => null);
  }
  return leafP;
}
window.addEventListener('DOMContentLoaded', () => {
  setTimeout(loadExdb, 60);
  setTimeout(scheduleFourPm, 2500);
  const start = GYM ? 'muscle' : S.landing && S.landing !== 'last' ? S.landing : (S.mode || 'home');
  const wantMoney = start === 'money';
  S.mode = start === 'life' ? 'life' : start === 'muscle' ? 'muscle' : 'home';
  currentTab = GYM ? 'g-home' : S.mode === 'life' ? 'l-home' : S.mode === 'muscle' ? 'today' : 'home';
  renderTabs(); paintModebar(); render();
  if (wantMoney) Money.openMoney();
  Money.boot();
  Life.boot();
  AppGate.show();
  setTimeout(() => { if (!$('#applock')) Money.clipCheck(); }, 1800);
  if (!VY) Health.scheduleScorecard(); else vyCleanup();
  setTimeout(GYM ? () => Rep.onboard() : maybeOnboard, 300);
  setTimeout(() => { if (S.onboarded && !$('#layer > .screen')) Coach.offerResume(); }, 900);
  // 7.1: ask for location once (after setup), weekly automatic backup, Today widget, walk/run in progress.
  setTimeout(() => { if (S.onboarded && !$('#layer > .screen') && !$('.backdrop')) askLocationOnce(); }, 2600);
  setTimeout(() => runAutoBackup(false), 8000);
  setTimeout(() => Route.resumeIfRunning(), 1500);
  pushWidget();
});
BG.init().then(() => { if (hasPlan()) scheduleReminders(true); });
stepsInit();
if (!isNative && 'serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
