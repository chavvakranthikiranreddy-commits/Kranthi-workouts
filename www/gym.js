/* RepRise (8.3): the gym-only app built from the same code as Vyora (window.APP_MODE === 'gym').
   New screens: Home (week strip with lift/run/rest key, today's session, this week, plan card), Exercises (3D library),
   HYROX plan (12 weeks), first-run setup with "Restore my Vyora backup". Every older gym screen is reused as it is:
   Workouts, Calendar, Health, Progress and Settings. Uses app.js helpers ($, el, esc, ic, view, go, sheet, S, log, plan…). */
'use strict';

const Rep = (() => {
  if (GYM) document.title = 'RepRise';
  if (!GYM) return { on: false, render() {}, after() {}, start() {}, onboard() {} };
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const RUNS = new Set(['hx-r1', 'hx-r2']);
  const mondayOf = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

  /* ---------- the HYROX plan: which week and phase you are in ---------- */
  const PHASES = [
    [1, 3, 'Base', 'Learn the lifts; 2–3 good reps left in every set', 'Tue run-walk up to 45 min · Sat 4 × 500 m + station'],
    [4, 4, 'Lighter week', 'Same lifts, 2 sets instead of 3–4', 'Cut run time by about a third'],
    [5, 7, 'Build', 'Add 2.5 kg when every set hits the top of its range', 'Tue up to 55 min · Sat 5 × 800 m + station'],
    [8, 8, 'Lighter week', 'As week 4', 'As week 4'],
    [9, 11, 'HYROX-specific', 'Sled to race weight; longer unbroken lunges and wall balls', 'Tue 60 min · Sat 6–8 × 1 km at goal pace'],
    [12, 12, 'Test week', 'Two light lift days only', 'Saturday: half-race test, 4 × 1 km + 4 stations'],
  ];
  const hxStart = () => { if (!S.hxStart) { S.hxStart = dkey(mondayOf(new Date())); saveSettings(); } return new Date(S.hxStart + 'T00:00:00'); };
  const weekNo = () => Math.max(1, Math.floor((mondayOf(new Date()) - mondayOf(hxStart())) / (7 * 864e5)) + 1);
  const phaseOf = w => PHASES.find(p => w >= p[0] && w <= p[1]) || PHASES[PHASES.length - 1];
  const hasHyrox = () => plan && Object.values(plan).some(d => d && (d.items || []).some(i => /^hx-/.test(i.ref || '')));

  /* ---------- plan days ---------- */
  const itemOf = d => { const day = plan && plan[d.getDay()]; return day && !day.rest && day.items && day.items[0] ? day.items[0] : null; };
  const kindOf = it => !it ? 'rest' : (RUNS.has(it.ref) || /run/i.test(it.name || '')) ? 'run' : 'lift';
  const doneOn = (it, k) => log.some(x => x.date === k && (it ? (x.wk === it.ref || x.title === it.name) : true));
  const anyOn = k => log.some(x => x.date === k);
  const wkOf = it => it && it.type === 'wk' ? Coach.byId(it.ref) : null;
  const minsOf = it => { const w = wkOf(it); return w ? Math.round(Coach.estSec(w) / 60) : null; };
  const movesOf = it => { const w = wkOf(it); return w ? w.blocks.reduce((n, b) => n + b.items.length, 0) : 0; };
  const firstMove = it => { const w = wkOf(it); if (!w) return null; for (const b of w.blocks) for (const x of b.items) if (Ex3D.idFor(x.name)) return x.name; return null; };
  const shortName = it => String(it ? it.name : '').replace(/^HYROX\s*(A|B|C|Run \d)\s*·\s*/i, '');
  const art = it => { const n = firstMove(it); const id = n && Ex3D.idFor(n); return id ? Ex3D.posterHtml(id) : ''; };
  let pick = null; // the day shown in Home's session card (null = today)

  /* ---------- Home ---------- */
  function home() {
    const now = new Date(), today = dkey(now), mon = mondayOf(now);
    const days = [...Array(7)].map((_, i) => addDays(mon, i));
    const sel = pick ? new Date(pick + 'T00:00:00') : now; const selK = dkey(sel);
    const it = itemOf(sel), kind = kindOf(it), st = computeStats();
    const planned = days.filter(d => itemOf(d)), doneN = planned.filter(d => doneOn(itemOf(d), dkey(d))).length;
    const h = now.getHours();
    const dayBtn = d => {
      const k = dkey(d), i = itemOf(d), kd = kindOf(i), past = k < today, dn = i ? doneOn(i, k) : anyOn(k);
      const state = dn ? 'done' : past && i ? 'missed' : '';
      return `<button class="gday ${k === selK ? 'sel' : ''} ${k === today ? 'today' : ''} ${state}" data-gday="${k}" aria-pressed="${k === selK}" aria-label="${DAYS[d.getDay()]} ${d.getDate()}: ${kd === 'rest' ? 'rest day' : kd + (dn ? ', done' : state === 'missed' ? ', missed' : '')}">
        <span class="gdw">${DAYS[d.getDay()]}</span><b>${d.getDate()}</b><i class="gdot ${kd}">${dn ? ic('check') : ''}</i></button>`;
    };
    const card = d => {
      const i = itemOf(d); if (!i) return '';
      const k = dkey(d), dn = doneOn(i, k), mins = minsOf(i);
      return `<button class="gwk ${dn ? 'done' : ''} ${kindOf(i)}" data-gopen="${k}">
        <span class="gwart" aria-hidden="true">${art(i)}</span>
        <span class="gchip">${DAYS[d.getDay()]}, ${d.toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
        <span class="gwtx"><small>${dn ? 'Done' : mins ? mins + ' min' : ''}</small><b>${esc(shortName(i))}</b></span>
        <span class="garr" aria-hidden="true">${dn ? ic('check') : '<svg viewBox="0 0 24 24"><path d="M7 17L17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>'}</span></button>`;
    };
    const wn = weekNo(), ph = phaseOf(wn);
    view.innerHTML = `<div class="page ghome">
      <div class="ghead"><div><span class="gsub">${now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'short' })}</span>
        <h1>${h < 12 ? 'Morning' : h < 17 ? 'Hi' : 'Evening'}${S.name ? ', ' + esc(S.name) : ''}</h1></div>
        <span class="gstreak" aria-label="${st.cur} day streak">${ic('flame')}${st.cur}</span></div>
      <section class="gweek" aria-label="This week">
        <div class="gdays">${days.map(dayBtn).join('')}</div>
        <div class="gkey" aria-hidden="true"><span><i class="gdot lift"></i>Lift</span><span><i class="gdot run"></i>Run</span><span><i class="gdot rest"></i>Rest</span><span><i class="gdot missed"></i>Missed</span></div>
        ${it ? `<div class="gtoday">
          <span class="gti ${kind}">${ic(kind === 'run' ? 'run' : 'dumbbell')}</span>
          <span class="gtt"><b>${esc(shortName(it))}</b><small>${minsOf(it) ? minsOf(it) + ' min · ' : ''}${movesOf(it) ? movesOf(it) + ' exercises · ' : ''}<em>${selK === today ? 'Today' : DAYS[sel.getDay()]}${doneOn(it, selK) ? ' · done' : ''}</em></small></span>
          <button class="gplay" data-gstartday="${selK}" aria-label="Open ${esc(shortName(it))}">${ic('play')}</button></div>
          ${kind === 'run' ? `<button class="ggps" data-grun="${it.ref === 'hx-r2' ? 'hyrox' : 'run'}">${ic('run')}Run outside with GPS${it.ref === 'hx-r2' ? ' · laps and station prompts' : ''}</button>` : ''}`
        : `<div class="gtoday rest"><span class="gti rest">${ic('leaf')}</span><span class="gtt"><b>Rest day</b><small>A 20–30 min walk and 15 min of mobility</small></span>
          <button class="gplay ghost" data-gyoga aria-label="Open yoga and mobility">${ic('play')}</button></div>`}
      </section>
      ${planned.length ? `<div class="gsect"><h2>This week <small>${doneN} of ${planned.length} done</small></h2><button class="linkbtn" data-tab="calendar">Calendar</button></div>
        <div class="gscroll">${days.map(card).join('')}</div>` : `<button class="nudge" data-geditplan><b>Plan your week</b><span>Pick a workout for each training day.</span></button>`}
      ${hasHyrox() ? `<div class="gsect"><h2>Your plan</h2></div>
      <section class="gplan">
        <span class="gplanart" aria-hidden="true">${(() => { const i3 = Ex3D.idFor('Squat'); return i3 ? Ex3D.posterHtml(i3) : ''; })()}</span>
        <div class="gglass"><div class="gpt"><span><b>HYROX 5-day plan</b><small>Week ${Math.min(wn, 12)} of 12 · ${esc(ph[2])}</small></span><span class="gpill">${doneN} / ${planned.length} done</span></div>
          <div class="gpb"><button class="gbtn" data-gplan>View plan</button><button class="gbtn soft" data-tab="progress">${ic('chart')}Progress</button></div></div>
      </section>` : ''}
      <div class="gsect"><h2>Train</h2></div>
      <div class="gtiles">
        <button data-grun="run">${ic('run')}<b>Outdoor run</b><small>GPS, pace, laps</small></button>
        <button data-gyoga>${ic('leaf')}<b>Yoga &amp; mobility</b><small>Guided routines</small></button>
        <button data-tab="timers">${ic('dumbbell')}<b>All workouts</b><small>Templates, builder, programs</small></button>
        <button data-tab="g-lib">${ic('cube')}<b>3D exercises</b><small>680 moves</small></button>
      </div>
    </div>`;
  }

  /* ---------- Exercises: the 3D library as a page ---------- */
  const GROUPS = [['all', 'All'], ['legs', 'Legs'], ['back', 'Back'], ['chest', 'Chest'], ['shoulders', 'Shoulders'], ['arms', 'Arms'], ['core', 'Core'], ['hyrox', 'HYROX']];
  const GRX = { legs: /quad|hamstring|glute|calf|calves|adductor|abductor|hip|soleus|tibialis/i, back: /lat|trap|rhomboid|erector|lower back|upper back|teres/i, chest: /pec|chest/i,
    shoulders: /delt|shoulder|rotator/i, arms: /bicep|tricep|forearm|brachi/i, core: /ab|oblique|core|transverse|serratus/i };
  const HYROX_IDS = new Set(['sled-push-pull', 'sled-pull', 'wall-ball', 'walking-lunge', 'long-run', 'treadmill-run', 'running-intervals', 'farmers-walk', 'kettlebell-swing', 'burpee', 'box-jump', 'broad-jump']);
  let lib = { q: '', g: 'all', n: 40 };
  async function library() {
    view.innerHTML = `<div class="page glib"><div class="gtitle"><h1>Exercises</h1><small>680 in 3D</small></div>
      <label class="gsearch">${ic('search')}<input id="gq" type="search" placeholder="Search exercises" aria-label="Search exercises" value="${esc(lib.q)}" autocomplete="off"></label>
      <div class="gfil" role="group" aria-label="Filter by muscle">${GROUPS.map(([k, n]) => `<button data-gg="${k}" class="${lib.g === k ? 'on' : ''}" aria-pressed="${lib.g === k}">${n}</button>`).join('')}</div>
      <div class="ggrid" id="ggrid"><div class="empty" style="grid-column:1/-1">Loading…</div></div></div>`;
    const j = await Ex3D.ready(); if (currentTab !== 'g-lib') return;
    if (!j) { $('#ggrid').innerHTML = '<div class="empty" style="grid-column:1/-1"><b>Couldn\'t open the library</b>Try again in a moment.</div>'; return; }
    drawLib(j);
    $('#gq').addEventListener('input', e => { lib.q = e.target.value; lib.n = 40; drawLib(j); });
  }
  function drawLib(j) {
    const t = lib.q.toLowerCase().split(/\s+/).filter(Boolean);
    const all = Object.entries(j.ex).filter(([id, e]) => {
      const txt = (e.n + ' ' + e.m.map(m => m[0]).join(' ')).toLowerCase();
      if (!t.every(w => txt.includes(w))) return false;
      if (lib.g === 'hyrox') return HYROX_IDS.has(id) || /sled|wall ball|burpee|farmer|lunge|run/i.test(e.n);
      if (lib.g !== 'all') return e.m.slice(0, 2).some(m => GRX[lib.g].test(m[0]));
      return true;
    }).map(([id, e]) => ({ id, n: e.n, m: e.m.slice(0, 2).map(m => m[0]).join(' · '), p: Ex3D.posterHtml(id) }))
      .sort((a, b) => (b.p ? 1 : 0) - (a.p ? 1 : 0) || a.n.localeCompare(b.n));
    const box = $('#ggrid'); if (!box) return;
    box.innerHTML = all.slice(0, lib.n).map(x => `<button class="gtile" data-gex="${x.id}"><span class="gtart" aria-hidden="true">${x.p || ic('cube')}</span><span class="gtx"><b>${esc(x.n)}</b><small>${esc(x.m)}</small></span></button>`).join('')
      + (all.length > lib.n ? `<button class="btn gmore" data-gmore style="grid-column:1/-1">Show more (${all.length - lib.n} left)</button>` : '')
      + (all.length ? '' : '<div class="empty" style="grid-column:1/-1"><b>No match</b>Try another word or filter.</div>');
  }

  /* ---------- HYROX plan screen ---------- */
  function openPlan() {
    const wn = weekNo();
    const rows = [...Array(12)].map((_, i) => { const w = i + 1, p = phaseOf(w); return `<div class="gpw ${w === wn ? 'now' : ''} ${w < wn ? 'past' : ''} ${/Lighter|Test/.test(p[2]) ? 'light' : ''}">
      <span class="gpn">${w}</span><span class="gpx"><b>${esc(p[2])}${w === wn ? ' · this week' : ''}</b><small>${esc(p[3])}</small><small>${esc(p[4])}</small></span>
      <span class="gpd">${addDays(mondayOf(hxStart()), i * 7).toLocaleDateString([], { day: 'numeric', month: 'short' })}</span></div>`; }).join('');
    const race = S.hx && S.hx.race ? Math.ceil((new Date(S.hx.race + 'T00:00:00') - new Date()) / 864e5) : null;
    const wk = [1, 2, 3, 4, 5, 6, 0].map(d => { const day = plan && plan[d]; const i = day && !day.rest && day.items && day.items[0];
      return `<div class="gpday"><span>${DAYS[d]}</span><b>${i ? esc(shortName(i)) : 'Rest'}</b>${i ? `<button class="linkbtn" data-gwk="${esc(i.ref || '')}">Open</button>` : ''}</div>`; }).join('');
    const scr = el(`<section class="screen gplanscr"><div class="topbar"><button class="round-btn" data-a="close" aria-label="Back">${ic('chevL')}</button><h1>HYROX 5-day plan</h1></div>
      <div class="page">
        <p class="sub" style="margin:0 0 12px">Week ${Math.min(wn, 12)} of 12 · ${esc(phaseOf(wn)[2])}${race != null ? ` · ${race >= 0 ? race + ' days to your race' : 'race day passed'}` : ''}</p>
        <div class="sect">Your week</div><div class="block gpweek">${wk}</div>
        <div class="sect">12 weeks</div><div class="block gpweeks">${rows}</div>
        <div class="btns two"><button class="btn" data-a="start">Change start week</button><button class="btn" data-a="edit">Edit weekly plan</button></div>
        <p class="hint">Weeks 4 and 8 are lighter on purpose: most HYROX injuries come from doing too much, too soon.</p>
      </div></section>`);
    layer.appendChild(scr);
    const unback = pushBack(() => close()); const close = () => { unback(); scr.remove(); };
    scr.addEventListener('click', async e => {
      const b = e.target.closest('[data-a],[data-gwk]'); if (!b) return; tap();
      if (b.dataset.gwk) { const w = Coach.byId(b.dataset.gwk); if (w) Coach.openDetail(w); return; }
      if (b.dataset.a === 'close') return close();
      if (b.dataset.a === 'edit') { close(); return openPlanEditor(); }
      if (b.dataset.a === 'start') {
        const v = await promptText('Which week are you in now?', { placeholder: '1 to 12', ok: 'Save', type: 'number' }); const n = parseInt(v, 10);
        if (!(n >= 1 && n <= 12)) return;
        S.hxStart = dkey(addDays(mondayOf(new Date()), -(n - 1) * 7)); saveSettings(); close(); openPlan(); if (currentTab === 'g-home') render();
      }
    });
  }

  /* ---------- the dock's Start button: today's session, or a choice ---------- */
  function start() {
    const it = itemOf(new Date());
    if (it && !doneOn(it, dkey(new Date()))) return startPlanItem(it);
    if (typeof openStartSheet === 'function') return openStartSheet();
    go('timers');
  }

  /* ---------- first run: restore a Vyora backup or set up fresh ---------- */
  function onboard(force) {
    if (S.gymOnboard && !force) { if (S.onboarded && !$('#layer > .screen')) Coach.offerResume(); return; }
    let eq = new Set((S.hx && S.hx.eq) || []), five = (S.hx && S.hx.five) || '', race = (S.hx && S.hx.race) || '';
    const scr = el(`<section class="screen gonb" role="dialog" aria-label="Set up RepRise"><div class="page">
      <div class="gonbhero" aria-hidden="true"><img class="gonbmark" src="brand/reprise-mark.png" alt=""><span class="gonbart">${(() => { const i3 = Ex3D.idFor('Squat'); return i3 ? Ex3D.posterHtml(i3) : ''; })()}</span></div>
      <div id="o1" ${force ? 'hidden' : ''}><h1>Welcome to RepRise</h1><p class="sub">Your workouts, plan and progress in one place, with 3D exercise demos.</p>
        <button class="gbig" data-o="restore">${ic('download')}<span><b>Restore my Vyora backup</b><small>Brings your plan, workouts, history, body weight and steps. Money and Life stay in Vyora.</small></span></button>
        <button class="gbig ghost" data-o="fresh">${ic('plus')}<span><b>Start fresh</b><small>Your HYROX 5-day plan is ready to go.</small></span></button></div>
      <div id="o2" ${force ? '' : 'hidden'}><h1>About your training</h1><p class="sub">This tunes your plan. You can change it any time in Profile.</p>
        <label class="gfld"><span>Race date (optional)</span><input type="date" id="orace" value="${esc(race)}"></label>
        <div class="gfld"><span>Your 5 km time now</span><div class="gchips" data-grp="five">${['Under 25 min', '25–30 min', 'Over 30 min', 'Don\'t know'].map(x => `<button data-v="${esc(x)}" class="${five === x ? 'on' : ''}" aria-pressed="${five === x}">${esc(x)}</button>`).join('')}</div></div>
        <div class="gfld"><span>What your gym has</span><div class="gchips" data-grp="eq">${['Sled', 'Wall ball', 'Sandbag', 'SkiErg', 'Rower', 'Air bike'].map(x => `<button data-v="${x}" class="${eq.has(x) ? 'on' : ''}" aria-pressed="${eq.has(x)}">${x}</button>`).join('')}</div></div>
        <p class="hint" id="oswap"></p>
        <button class="btn primary big" data-o="done">${ic('check')}Done</button></div>
    </div></section>`);
    layer.appendChild(scr);
    const swapHint = () => { const miss = ['SkiErg', 'Rower'].filter(x => !eq.has(x)); $('#oswap', scr).textContent = miss.length ? `No ${miss.join(' or ')}? Your plan uses gym swaps for ${miss.length > 1 ? 'those stations' : 'that station'}. Try the real machine 2–3 times before a race.` : ''; };
    swapHint();
    const finish = () => {
      S.hx = { race: $('#orace', scr).value || '', five, eq: [...eq] }; S.gymOnboard = 1; S.onboarded = true; hxStart(); saveSettings();
      scr.remove(); if (currentTab === 'g-home') render();
    };
    scr.addEventListener('click', async e => {
      const c = e.target.closest('[data-grp] button');
      if (c) { tap(); const g = c.parentNode.dataset.grp, v = c.dataset.v;
        if (g === 'five') { five = v; $$('button', c.parentNode).forEach(x => { x.classList.toggle('on', x === c); x.setAttribute('aria-pressed', String(x === c)); }); }
        else { eq.has(v) ? eq.delete(v) : eq.add(v); c.classList.toggle('on', eq.has(v)); c.setAttribute('aria-pressed', String(eq.has(v))); swapHint(); }
        return; }
      const b = e.target.closest('[data-o]'); if (!b) return; tap();
      if (b.dataset.o === 'restore') { S.gymOnboard = 1; S.onboarded = true; saveSettings(); importBackup(); $('#o1', scr).hidden = true; $('#o2', scr).hidden = false; return; }
      if (b.dataset.o === 'fresh') { $('#o1', scr).hidden = true; $('#o2', scr).hidden = false; return; }
      if (b.dataset.o === 'done') finish();
    });
  }

  /* ---------- Profile: gym extras on top of Settings ---------- */
  function after(tab) {
    if (tab !== 'settings') return;
    const pg = $('#view .page'); if (!pg || $('.gprof', pg)) return;
    const st = computeStats();
    pg.insertAdjacentHTML('afterbegin', `<div class="gprof">
      <div class="gpf"><span class="gav">${esc((S.name || 'Me').slice(0, 1).toUpperCase())}</span><span><b>${esc(S.name || 'Your profile')}</b><small>${log.length} workouts · best streak ${(st.bestRun && st.bestRun.len) || st.cur || 0} days</small></span></div>
      <div class="block">
        <button class="set-row" data-gp="restore"><span class="st"><div class="t">Restore my Vyora backup</div><div class="s">Bring in workouts, plan and history from Vyora. Money and Life stay in Vyora.</div></span>${ic('download')}</button>
        <button class="set-row" data-gp="hx"><span class="st"><div class="t">About your training</div><div class="s">${S.hx && S.hx.race ? 'Race ' + esc(S.hx.race) + ' · ' : ''}${esc((S.hx && S.hx.five) || '5 km time not set')}${S.hx && S.hx.eq && S.hx.eq.length ? ' · ' + esc(S.hx.eq.join(', ')) : ''}</div></span>${ic('chevR')}</button>
        <button class="set-row" data-gp="plan"><span class="st"><div class="t">HYROX plan</div><div class="s">Week ${Math.min(weekNo(), 12)} of 12 · ${esc(phaseOf(weekNo())[2])}</div></span>${ic('chevR')}</button>
      </div></div>`);
    pg.querySelector('.gprof').addEventListener('click', e => { const b = e.target.closest('[data-gp]'); if (!b) return; tap();
      if (b.dataset.gp === 'restore') return importBackup(); if (b.dataset.gp === 'hx') return onboard(true); if (b.dataset.gp === 'plan') return openPlan(); });
  }

  function render(tab) {
    if (tab === 'g-lib') return library();
    return home();
  }

  // Clicks on the gym screens.
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('[data-gday],[data-gopen],[data-gstartday],[data-grun],[data-gyoga],[data-gplan],[data-geditplan],[data-gg],[data-gex],[data-gmore],.ghome [data-tab]'); if (!t) return;
    tap(); const d = t.dataset;
    if (d.tab) return go(d.tab);
    if (d.gday) { pick = d.gday === dkey(new Date()) ? null : d.gday; return rerenderKeepScroll(); }
    if (d.gopen || d.gstartday) { const it = itemOf(new Date((d.gopen || d.gstartday) + 'T00:00:00')); return startPlanItem(it); }
    if (d.grun) return Route.start('run', { hyrox: d.grun === 'hyrox' });
    if (t.hasAttribute('data-gyoga')) return Yoga.openPicker();
    if (t.hasAttribute('data-gplan')) return openPlan();
    if (t.hasAttribute('data-geditplan')) return openPlanEditor();
    if (d.gg) { lib.g = d.gg; lib.n = 40; $$('[data-gg]').forEach(b => { b.classList.toggle('on', b === t); b.setAttribute('aria-pressed', String(b === t)); }); return Ex3D.ready().then(drawLib); }
    if (d.gex) return Ex3D.open(d.gex);
    if (t.hasAttribute('data-gmore')) { lib.n += 40; return Ex3D.ready().then(drawLib); }
  });

  return { on: true, render, after, start, onboard, openPlan };
})();
