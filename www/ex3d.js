/* Vyora: 3D exercise demos.
   Uses TalktoFit 3D Exercises (MIT, Mustafa Cihat Aykaş) — github.com/cihataykas/talktofit-3d-exercises, pinned to v2.0.0.
   Gym machines in the clips come from gym3d (MIT, devteamdrew). Licences: vendor/ex3d/*-LICENSE.txt.
   The player and the name index ship with the app; each exercise's motion file (~170 KB) is downloaded the first time
   it is opened and kept, so it plays offline after that. Uses helpers from app.js ($, $$, el, esc, ic, sheet, S, toast). */
'use strict';

const Ex3D = (() => {
  const TAG = 'v2.0.0';
  const DATA = `https://raw.githubusercontent.com/cihataykas/talktofit-3d-exercises/${TAG}/data`;
  const CACHE = 'vyora-3d-' + TAG;
  let IDX = null, idxP = null, modP = null;

  /* ---------- index: app names → 3D ids, plus muscles and mistakes of all 680 ---------- */
  const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  // App names are known at once (vendor/ex3d/ex3d-map.js); the full 680-move index loads in the background.
  let byName = new Map(Object.entries(window.EX3D_MAP || {}).map(([n, id]) => [norm(n), id]));
  function ready() {
    if (!idxP) idxP = fetch('vendor/ex3d/ex3d-index.json').then(r => r.json()).then(j => {
      IDX = j;
      Object.entries(j.ex).forEach(([id, e]) => { const k = norm(e.n); if (!byName.has(k)) byName.set(k, id); });
      Object.entries(j.map).forEach(([n, id]) => byName.set(norm(n), id));
      return j;
    }).catch(() => { idxP = null; return null; });
    return idxP;
  }
  const idFor = name => byName.get(norm(name)) || null;
  // A still picture of the 3D model, rendered ahead of time, for lists and thumbnails.
  // Stills live in one picture sheet (vendor/ex3d/posters.webp); this returns the tile for one move.
  const POS = window.EX3D_POS || { cols: 16, rows: 1, at: {} };
  const posterHtml = id => { const i = POS.at[id]; if (i == null) return ''; const c = i % POS.cols, r = Math.floor(i / POS.cols);
    return `<i class="x3dsp" aria-hidden="true" style="background-size:${POS.cols * 100}% ${POS.rows * 100}%;background-position:${POS.cols > 1 ? c / (POS.cols - 1) * 100 : 0}% ${POS.rows > 1 ? r / (POS.rows - 1) * 100 : 0}%"></i>`; };
  const info = id => (IDX && IDX.ex[id]) || null;

  /* ---------- downloads: kept in Cache Storage so a move works offline after its first view ---------- */
  let patched = false;
  function patchFetch() {
    if (patched || !('caches' in window)) return; patched = true;
    const raw = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input && input.url;
      if (!url || !url.startsWith(DATA)) return raw(input, init);
      try {
        const c = await caches.open(CACHE);
        const hit = await c.match(url); if (hit) return hit;
        const res = await raw(input, init);
        if (res.ok) c.put(url, res.clone()).catch(() => {});
        return res;
      } catch (e) { return raw(input, init); }
    };
  }
  async function usage() {
    if (!('caches' in window)) return { n: 0, bytes: 0 };
    try {
      const c = await caches.open(CACHE); const keys = await c.keys(); let bytes = 0;
      for (const k of keys) { const r = await c.match(k); const len = +r.headers.get('content-length'); bytes += len || 0; }
      return { n: keys.filter(k => k.url.includes('/clips/')).length, bytes };
    } catch (e) { return { n: 0, bytes: 0 }; }
  }
  const clearAll = () => ('caches' in window ? caches.delete(CACHE) : Promise.resolve());

  function player() {
    if (!modP) { patchFetch(); modP = import('./vendor/ex3d/ex3d.js').catch(e => { modP = null; throw e; }); }
    return modP;
  }

  /* ---------- the viewer ---------- */
  const pref = () => (typeof S !== 'undefined' && S.ex3dSex === 'female' ? 'female' : 'male');
  const MUS = '#FF6A3D';

  // Fills `box` with a 3D viewer for `nameOrId`. Disposes itself when the box is emptied or removed.
  async function mount(box, nameOrId, { compact = false } = {}) {
    await ready();
    const id = (IDX && IDX.ex[nameOrId]) ? nameOrId : idFor(nameOrId);
    const e = info(id);
    if (!e) { box.innerHTML = '<div class="x3d-msg">No 3D demo for this move yet.</div>'; return null; }
    let sex = pref(), speed = 1, muscle = 0, mis = null, wrong = true;
    box.innerHTML = `<div class="x3d ${compact ? 'compact' : ''}">
      <div class="x3d-stage"><canvas aria-label="3D demo of ${esc(e.n)}. Drag to turn, pinch to zoom."></canvas>
        <div class="x3d-load"><span class="x3d-spin"></span><span>Loading 3D…</span></div>
        <div class="x3d-bar">
          <button class="x3d-b" data-x="play" aria-label="Pause">${ic('pause')}</button>
          ${compact ? '' : '<span class="x3d-seg"><button data-sp="0.5" class="">0.5×</button><button data-sp="1" class="on">1×</button></span>'}
          <span class="x3d-seg"><button data-sx="male" class="${sex === 'male' ? 'on' : ''}">Man</button><button data-sx="female" class="${sex === 'female' ? 'on' : ''}">Woman</button></span>
        </div>
      </div>
      ${compact ? '' : `<div class="x3d-hint">Drag to turn · pinch to zoom · tap a muscle chip to see it alone</div>
      <div class="x3d-chips">${e.m.map(([n], i) => `<button class="mvchip x3d-mc" data-mu="${i + 1}">${esc(n)}</button>`).join('')}</div>
      ${e.x.length ? `<div class="x3d-mist"><div class="x3d-mh">Common mistakes</div><div class="x3d-chips">${e.x.map((x, i) => `<button class="catchip" data-mi="${i}">${esc(x[2])}</button>`).join('')}</div>
        <div class="x3d-cmp" hidden><button class="btn sm" data-x="wrong">Show mistake</button><button class="btn sm" data-x="right">Show correct form</button></div></div>` : ''}`}
    </div>`;
    const cv = $('canvas', box), load = $('.x3d-load', box);
    let p = null, alive = true;
    const shares = () => e.m.map(x => x[1]);
    const fail = msg => { load.hidden = false; load.innerHTML = `<span>${msg}</span><button class="btn sm" data-x="retry">Try again</button>`; };
    async function go() {
      load.hidden = false; load.innerHTML = '<span class="x3d-spin"></span><span>Loading 3D…</span>';
      try {
        if (!p) { const mod = await player(); if (!alive) return; p = new mod.ExercisePlayer(cv, { data: DATA, accent: MUS, background: null }); }
        await p.load(id, sex, shares()); if (!alive) return;
        p.speed = speed; if (muscle) p.select(muscle); if (mis) p.compare({ id: mis[0], region: mis[1] }, wrong);
        load.hidden = true;
      } catch (err) {
        if (!alive || (err && err.name === 'AbortError')) return;
        fail(navigator.onLine === false ? 'You are offline. This move needs internet the first time; after that it plays offline.' : 'Could not load the 3D demo.');
      }
    }
    box.addEventListener('click', ev => {
      const t = ev.target.closest('button'); if (!t || !box.contains(t)) return;
      if (t.dataset.x === 'retry') return go();
      if (!p) return;
      if (t.dataset.x === 'play') { if (p.playing) p.pause(); else p.play(); t.innerHTML = ic(p.playing ? 'pause' : 'play'); t.setAttribute('aria-label', p.playing ? 'Pause' : 'Play'); return; }
      if (t.dataset.sp) { speed = +t.dataset.sp; p.speed = speed; $$('[data-sp]', box).forEach(b => b.classList.toggle('on', b === t)); return; }
      if (t.dataset.sx) { if (sex === t.dataset.sx) return; sex = t.dataset.sx; if (typeof S !== 'undefined') { S.ex3dSex = sex; saveSettings(); } $$('[data-sx]', box).forEach(b => b.classList.toggle('on', b === t)); return go(); }
      if (t.dataset.mu) { const n = +t.dataset.mu; muscle = muscle === n ? 0 : n; p.select(muscle); $$('[data-mu]', box).forEach(b => b.classList.toggle('on', +b.dataset.mu === muscle)); return; }
      if (t.dataset.mi != null) {
        const x = e.x[+t.dataset.mi]; const same = mis && mis[0] === x[0];
        mis = same ? null : x; wrong = true; p.compare(mis ? { id: mis[0], region: mis[1] } : null, true);
        $$('[data-mi]', box).forEach(b => b.classList.toggle('on', !same && b === t));
        const cmp = $('.x3d-cmp', box); cmp.hidden = !mis; $$('[data-x="wrong"],[data-x="right"]', cmp).forEach(b => b.classList.toggle('primary', b.dataset.x === 'wrong'));
        return;
      }
      if ((t.dataset.x === 'wrong' || t.dataset.x === 'right') && mis) {
        wrong = t.dataset.x === 'wrong'; p.compare({ id: mis[0], region: mis[1] }, wrong);
        $$('[data-x="wrong"],[data-x="right"]', box).forEach(b => b.classList.toggle('primary', b === t));
      }
    });
    // Free the graphics memory as soon as the viewer leaves the screen.
    const watch = setInterval(() => { if (!cv.isConnected) { alive = false; clearInterval(watch); if (p) p.dispose(); p = null; } }, 800);
    go();
    return { dispose: () => { alive = false; clearInterval(watch); if (p) p.dispose(); p = null; } };
  }

  /* ---------- a full 3D library: all 680 moves ---------- */
  async function open(nameOrId) {
    await ready();
    const id = (IDX && IDX.ex[nameOrId]) ? nameOrId : idFor(nameOrId); const e = info(id);
    const s = sheet(`<h2>${esc(e ? e.n : nameOrId)}</h2><div id="x3dbox"></div>`);
    mount($('#x3dbox', s.el), id || nameOrId);
  }
  async function browse() {
    const j = await ready(); if (!j) { toast('Could not open the 3D library'); return; }
    const all = Object.entries(j.ex).map(([id, e]) => ({ id, n: e.n, m: e.m.map(x => x[0]).slice(0, 2).join(' · ') })).sort((a, b) => a.n.localeCompare(b.n));
    const s = sheet(`<h2>3D exercise library</h2><p class="hint" style="margin:-4px 0 10px">${all.length} moves in 3D. Each one downloads the first time you open it (about 0.2 MB), then works offline.</p>
      <input class="field search" id="x3dq" placeholder="Search, e.g. squat, curl, plank" autocomplete="off"><div class="x3d-list" id="x3dl"></div>`);
    const list = $('#x3dl', s.el), q = $('#x3dq', s.el);
    const draw = () => {
      const t = norm(q.value).split(' ').filter(Boolean);
      const hits = all.filter(x => t.every(w => norm(x.n + ' ' + x.m).includes(w)));
      list.innerHTML = hits.slice(0, 120).map(x => `<button class="x3d-row" data-id="${x.id}"><b>${esc(x.n)}</b><small>${esc(x.m)}</small>${ic('chevR', 'chev')}</button>`).join('')
        + (hits.length > 120 ? `<p class="hint">Showing 120 of ${hits.length}. Type more to narrow it down.</p>` : '') + (hits.length ? '' : '<div class="empty"><b>No match</b>Try another word.</div>');
    };
    q.addEventListener('input', draw); draw();
    list.addEventListener('click', ev => { const r = ev.target.closest('[data-id]'); if (r) open(r.dataset.id); });
  }

  // Load the small name index early so how-to sheets know straight away which moves have 3D.
  setTimeout(() => ready(), 1500);
  return { ready, idFor, info, posterHtml, mount, open, browse, usage, clear: clearAll, _DATA: DATA };
})();
