/* Vyora: workouts you build by typing exercise names, ready-made full-body templates,
   and a guided player that counts down, counts every rep out loud and runs your rests.
   Uses helpers from app.js and Moves (moves.js). */
'use strict';

const Coach = (() => {
  let mine = DB.get('workouts', []);
  const saveMine = () => DB.set('workouts', mine);
  const COLORS = ['#00E5FF', '#22D46A', '#FF9F1C', '#B26BFF', '#FF4057', '#4D8DFF', '#FFD43B'];

  /* ---------- workout model ----------
     { id, name, color, warm, cool, blocks: [{ id, kind: 'single'|'superset'|'circuit', rounds, rest, gap, items: [{ name, reps, time, w }] }] } */
  const item = (name, reps, time, w) => ({ name, reps: reps || null, time: time || null, w: w || null });
  function single(name, o = {}) {
    const m = Moves.get(name); const d = m.def;
    const it = item(m.custom ? name : m.name, o.time ? null : (o.reps || (d.time ? null : d.reps)), o.time || (o.reps ? null : d.time), o.w);
    return { id: uid(), kind: 'single', rounds: o.sets || d.sets, rest: o.rest != null ? o.rest : d.rest, gap: 0, items: [it] };
  }
  const parseAmt = v => (typeof v === 'string' && /s$/.test(v) ? { time: parseInt(v, 10) } : { reps: v });
  function circuit(kind, rounds, rest, gap, list) {
    return { id: uid(), kind, rounds, rest, gap, items: list.map(([n, a]) => { const m = Moves.get(n); const x = parseAmt(a); return item(m.name, x.reps, x.time); }) };
  }

  /* ---------- templates (always editable as your own copy) ---------- */
  const T = (id, group, name, level, desc, blocks, warm = true, cool = true) => ({ id, group, name, level, desc, blocks, warm, cool, tpl: true });
  function templates() {
    // 8.2: Kiran's HYROX 5-day plan (3 lifting days, 2 run + conditioning days with core and lower-back work).
    // Sled moves: reps = 12.5 m lengths. Runs and carries are timed. Weights to start: see the plan doc.
    const HX = 'HYROX · 5-day plan';
    const core1 = circuit('circuit', 3, 60, 15, [['Dead Bug', 10], ['Bird Dog', 16], ['Side Plank', '30s'], ['Glute Bridge', 15], ['Superman', 12]]);
    const core2 = circuit('circuit', 2, 60, 15, [['Pallof Press', 10], ['Suitcase Carry', '40s'], ['Superman', 10], ['Side Plank', '30s'], ['Bird Dog', 16]]);
    const hx = [
      T('hx-a', HX, 'HYROX A · Lower strength', 'Mon', 'Heavy legs and a heavy sled. Stop each set with 2–3 good reps left. Sled reps = 12.5 m lengths.', [
        single('Squat', { sets: 4, reps: 5, rest: 180 }), single('Romanian Deadlift', { sets: 3, reps: 8, rest: 90 }), single('Bulgarian Split Squat', { sets: 3, reps: 8, rest: 90 }),
        single('Sled Push', { sets: 4, reps: 1, rest: 120 }), circuit('superset', 3, 45, 10, [['Dead Bug', 10], ['Side Plank', '30s']])]),
      T('hx-r1', HX, 'HYROX Run 1 · Easy run + core', 'Tue', 'Easy run you can talk through (weeks 1–2: run 4 min, walk 1 min), 4 strides, then 12 minutes for a weak core and lower back.', [
        single('Easy Run', { sets: 1, time: 2400, rest: 60 }), single('Run Strides', { sets: 4, time: 20, rest: 40 }), core1], false, true),
      T('hx-b', HX, 'HYROX B · Upper + pulls', 'Wed', 'Weighted pull-ups and dips: start with body weight and add a plate once 3 clean sets are easy. Sled reps = 12.5 m lengths.', [
        single('Bench Press', { sets: 4, reps: 6, rest: 120 }), single('Weighted Pull Ups', { sets: 4, reps: 6, rest: 120 }), single('Weighted Dips', { sets: 3, reps: 8, rest: 120 }),
        single('Single-Arm Dumbbell Row', { sets: 3, reps: 10, rest: 60 }), single('Sled Pull', { sets: 4, reps: 1, rest: 120 }),
        single('Farmer Carry', { sets: 4, time: 40, rest: 90 }), single('Straight-Arm Pulldown', { sets: 3, reps: 15, rest: 45 })]),
      T('hx-c', HX, 'HYROX C · Stations', 'Thu', 'Jumps first while fresh, then the race stations: lunges (20 kg), wall balls (6 kg), burpee broad jumps, sled.', [
        single('Broad Jump', { sets: 4, reps: 4, rest: 90 }), single('Sandbag Walking Lunge', { sets: 4, reps: 20, rest: 90 }), single('Wall Ball', { sets: 5, reps: 15, rest: 60 }),
        single('Burpee Broad Jump', { sets: 4, reps: 6, rest: 90 }), single('Sled Push', { sets: 4, reps: 1, rest: 90 }), single('Kettlebell Swing', { sets: 3, reps: 15, rest: 60 })]),
      T('hx-r2', HX, 'HYROX Run 2 · Compromised run + core', 'Sat', 'Run straight off each station so your legs learn to run tired. Weeks 1–4: 500 m runs; then 800 m; then 1 km. Finish with core.', [
        single('Easy Run', { sets: 1, time: 600, rest: 60 }),
        circuit('circuit', 1, 0, 120, [['Run 500 m', '180s'], ['Sled Push', 2], ['Run 500 m', '180s'], ['Wall Ball', 20], ['Run 500 m', '180s'], ['Sandbag Walking Lunge', 20], ['Run 500 m', '180s'], ['Farmer Carry', '60s']]),
        core2, single('Easy Run', { sets: 1, time: 600, rest: 0 })], false, true),
    ];
    return [...hx,
      T('db-beg', 'Full body · Dumbbells', 'Dumbbell Full Body', 'Beginner', 'Six basics, 3 sets each. A great first gym or home routine.', [
        single('Goblet Squat', { sets: 3, reps: 10, rest: 75 }), single('Dumbbell Floor Press', { sets: 3, reps: 10, rest: 75 }), single('Single-Arm Dumbbell Row', { sets: 3, reps: 10, rest: 60 }),
        single('Dumbbell Romanian Deadlift', { sets: 3, reps: 10, rest: 75 }), single('Dumbbell Shoulder Press', { sets: 3, reps: 10, rest: 60 }), single('Plank', { sets: 3, time: 30, rest: 30 })]),
      T('db-adv', 'Full body · Dumbbells', 'Dumbbell Full Body', 'Advanced', 'Heavier work, split squats and an arm superset to finish.', [
        single('Bulgarian Split Squat', { sets: 4, reps: 8, rest: 90 }), single('Dumbbell Bench Press', { sets: 4, reps: 8, rest: 90 }), single('Dumbbell Row', { sets: 4, reps: 10, rest: 75 }),
        single('Dumbbell Romanian Deadlift', { sets: 3, reps: 8, rest: 90 }), single('Dumbbell Push Press', { sets: 3, reps: 6, rest: 90 }),
        circuit('superset', 3, 60, 10, [['Hammer Curl', 12], ['Overhead Tricep Extension', 12]])]),
      T('db-cond', 'Full body · Dumbbells', 'Dumbbell Conditioning', 'All levels', '6 moves, 40 s on and 20 s off, 4 rounds. Light dumbbells, big sweat.', [
        circuit('circuit', 4, 90, 20, [['Dumbbell Thruster', '40s'], ['Renegade Row', '40s'], ['Kettlebell Swing', '40s'], ['Reverse Lunge', '40s'], ['Push-ups', '40s'], ['Dumbbell Snatch', '40s']])]),
      T('bb-str', 'Full body · Barbell', 'Barbell Full Body Strength', 'Intermediate', 'The big lifts with long rests. Add a little weight each week.', [
        single('Squat', { sets: 3, reps: 5, rest: 180 }), single('Bench Press', { sets: 3, reps: 5, rest: 180 }), single('Barbell Row', { sets: 3, reps: 8, rest: 120 }),
        single('Romanian Deadlift', { sets: 3, reps: 8, rest: 120 }), single('Overhead Press', { sets: 3, reps: 6, rest: 120 }), single('Barbell Curl', { sets: 2, reps: 10, rest: 60 })]),
      T('bb-cx', 'Full body · Barbell', 'Barbell Complex', 'Intermediate', '6 reps of each move without putting the bar down, 5 rounds. Use a light bar.', [
        circuit('circuit', 5, 120, 0, [['Romanian Deadlift', 6], ['Barbell Row', 6], ['Hang Power Clean', 6], ['Front Squat', 6], ['Overhead Press', 6], ['Barbell Reverse Lunge', 6]])]),
      T('mx-gym', 'Dumbbell + barbell', 'Gym Full Body', 'Intermediate', 'Barbell for the big lifts, dumbbells for the rest.', [
        single('Squat', { sets: 4, reps: 6, rest: 150 }), single('Dumbbell Bench Press', { sets: 3, reps: 10, rest: 90 }), single('Barbell Row', { sets: 3, reps: 8, rest: 90 }),
        single('Dumbbell Romanian Deadlift', { sets: 3, reps: 10, rest: 90 }), single('Lateral Raise', { sets: 3, reps: 12, rest: 60 }),
        circuit('superset', 3, 60, 10, [['Barbell Curl', 10], ['Skull Crusher', 10]]), single('Plank', { sets: 2, time: 40, rest: 30 })]),
      T('mx-cond', 'Dumbbell + barbell', 'Mixed Conditioning', 'All levels', '45 s on, 15 s off, 4 rounds of barbell and dumbbell moves.', [
        circuit('circuit', 4, 90, 15, [['Barbell Thruster', '45s'], ['Renegade Row', '45s'], ['Deadlift', '45s'], ['Kettlebell Swing', '45s'], ['Burpee', '45s'], ['Mountain Climbers', '45s']])]),
      T('bw-full', 'Bodyweight & home', 'Bodyweight Full Body', 'Beginner', 'No equipment. Squat, push, pull, lunge, bridge and plank.', [
        single('Bodyweight Squat', { sets: 3, reps: 15, rest: 60 }), single('Push-ups', { sets: 3, reps: 10, rest: 60 }), single('Towel Door Row', { sets: 3, reps: 10, rest: 60 }),
        single('Reverse Lunge', { sets: 3, reps: 10, rest: 60 }), single('Glute Bridge', { sets: 3, reps: 15, rest: 45 }), single('Plank', { sets: 3, time: 30, rest: 30 })]),
      T('bw-hiit', 'Bodyweight & home', 'HIIT 20', 'All levels', '40 s on, 20 s off, 5 rounds. Go at your own pace.', [
        circuit('circuit', 5, 60, 20, [['Jumping Jacks', '40s'], ['Squat Jumps', '40s'], ['Mountain Climbers', '40s'], ['Push-ups', '40s'], ['High Knees', '40s'], ['Burpee', '40s']])], true, true),
      T('bw-core', 'Bodyweight & home', 'Core 10', 'All levels', 'Seven core moves, 2 rounds, about 10 minutes.', [
        circuit('circuit', 2, 45, 15, [['Crunches', '40s'], ['Russian Twist', '40s'], ['Lying Leg Raise', '40s'], ['Bicycle Crunch', '40s'], ['Plank', '40s'], ['Side Plank', '30s'], ['Dead Bug', '40s']])], false, false),
    ];
  }
  let TPL = null;
  const tpls = () => (TPL = TPL || templates());
  const findW = id => mine.find(w => w.id === id) || tpls().find(w => w.id === id);

  /* ---------- helpers ---------- */
  const speed = () => ({ slow: 1.3, normal: 1, fast: 0.8 })[S.repSpeed || 'normal'] || 1;
  const repMs = name => { const m = Moves.get(name); return Moves.tempo(name) * speed() / (m.per || 1); };
  const allItems = w => w.blocks.flatMap(b => b.items);
  const uniqNames = w => [...new Set(allItems(w).map(i => i.name))];
  function warmList(w) {
    const mus = new Set(allItems(w).flatMap(i => Moves.get(i.name).muscles));
    const legs = ['quads', 'hams', 'glutes', 'calves'].some(x => mus.has(x)), upper = ['chest', 'back', 'shoulders', 'biceps', 'triceps'].some(x => mus.has(x));
    return ['Jumping Jacks', upper ? 'Arm Circles' : 'Inchworm', legs ? 'Leg Swings' : 'Inchworm', legs ? 'Bodyweight Squat' : 'Push-ups'].filter((v, i, a) => a.indexOf(v) === i);
  }
  function coolList(w) {
    const mus = new Set(allItems(w).flatMap(i => Moves.get(i.name).muscles));
    const legs = ['quads', 'hams', 'glutes'].some(x => mus.has(x)), upper = ['chest', 'back', 'shoulders'].some(x => mus.has(x));
    return [legs ? 'Quad Stretch' : 'Side Bend Stretch', 'Hamstring Stretch', upper ? 'Chest Opener' : 'Hip Flexor Stretch', "Child's Pose"];
  }
  function estSec(w) {
    let s = 0;
    w.blocks.forEach(b => { for (let r = 0; r < b.rounds; r++) { b.items.forEach((it, i) => { s += it.time || Math.round((it.reps || 10) * repMs(it.name) / 1000); if (i < b.items.length - 1) s += b.gap || 0; }); s += b.rest; } s -= b.rest; s += 15; });
    if (w.warm) s += 4 * 35; if (w.cool) s += 4 * 35;
    return Math.max(60, s);
  }
  const amtTxt = it => (it.time ? `${it.time} s` : `${it.reps} reps`) + (it.w ? ` · ${wOut(it.w)} ${wUnit()}` : '');
  const blockTxt = b => b.kind === 'single' ? `${b.rounds} × ${b.items[0].time ? b.items[0].time + ' s' : b.items[0].reps}${b.items[0].w ? ` · ${wOut(b.items[0].w)} ${wUnit()}` : ''} · rest ${fmtShort(b.rest)}`
    : `${b.kind === 'superset' ? 'Superset' : 'Circuit'} · ${b.rounds} round${b.rounds > 1 ? 's' : ''} · rest ${fmtShort(b.rest)}`;
  const eqOf = w => { const e = new Set(allItems(w).map(i => Moves.get(i.name).eq)); return ['B', 'D', 'D1'].filter(x => e.has(x)).length ? [e.has('B') ? 'Barbell' : '', e.has('D') || e.has('D1') ? 'Dumbbells' : ''].filter(Boolean).join(' + ') : 'No equipment'; };

  // Weight suggestion from your last session of this exercise.
  function suggest(name, reps) {
    const st = exerciseStats(name); if (!st.last) return null;
    if (S.suggest === false) { const sets0 = st.last.sets; return { text: `Last: ${sets0.map(x => (x.w ? `${wOut(x.w)}×${x.r}` : `${x.r}`)).join(', ')}${sets0.some(x => x.w) ? ' ' + wUnit() : ' reps'}`, tip: '', w: null, up: false }; }
    st.lastPain = (() => { const x = log.slice().reverse().find(e => (e.exercises || []).some(q => q.name === name) || (e.pain || []).includes(name)); return !!(x && (x.pain || []).includes(name)); })();
    const sets = st.last.sets; const top = sets.reduce((m, s) => Math.max(m, s.w || 0), 0);
    const prev = st.sessions.length > 1 ? st.sessions[st.sessions.length - 2].sets : null;
    if (!top) {
      // Bodyweight: after hitting every set twice in a row, add 2 reps.
      const all = ss => ss && ss.length && ss.every(x => x.r >= (reps || 0));
      const twice = all(sets) && all(prev);
      return { text: `Last: ${sets.map(s => s.r).join(', ')} reps`, tip: twice && reps ? `Try ${reps + 2} reps a set` : '', w: null, up: twice };
    }
    // Go heavier only after hitting every set at this weight in two sessions in a row.
    const hitAt = (ss, w) => ss && ss.filter(x => (x.w || 0) === w).length && ss.filter(x => (x.w || 0) === w).every(x => x.r >= (reps || 0));
    const hitAll = hitAt(sets, top) && hitAt(prev, top);
    const hitOnce = hitAt(sets, top) && !hitAll;
    const m = Moves.get(name);
    const step = m.eq === 'B' ? 2.5 : 2;
    // Only go heavier when every set hit the target, the last set wasn't an all-out effort, and the move doesn't hurt.
    const maxed = sets.some(s => s.e === 0), hurt = Moves.isPainful(name) || (st.lastPain);
    // Stalled: same top weight for 3 sessions without beating the reps → suggest a lighter week.
    const last3 = st.sessions.slice(-3);
    const topOf = ss => ss.sets.reduce((m, x) => Math.max(m, x.w || 0), 0), repsAt = (ss, w) => ss.sets.filter(x => (x.w || 0) === w).reduce((a, x) => a + x.r, 0);
    const stalled = last3.length === 3 && last3.every(x => topOf(x) === top) && repsAt(last3[2], top) <= repsAt(last3[0], top) && !hitAt(sets, top);
    if (stalled && !hurt) { const dl = Math.round(top * 0.9 * 2) / 2; return { text: `Last: ${wOut(top)} ${wUnit()} × ${sets.filter(s => (s.w || 0) === top).map(s => s.r).join(', ')}`, tip: `Deload to ${wOut(dl)} ${wUnit()} this time: 3 sessions with no progress`, w: dl, up: false }; }
    const rule = S.progRule || 'steady';
    if ((rule === 'double' || rule === 'triple') && reps && !hurt) {
      const hi = reps + 4; const atTop = sets.filter(x => (x.w || 0) === top); const minR = Math.min(...atTop.map(x => x.r));
      const last = `Last: ${wOut(top)} ${wUnit()} × ${atTop.map(x => x.r).join(', ')}`;
      if (minR >= hi && !maxed) {
        if (rule === 'triple' && atTop.length < 5) return { text: last, tip: `Add a set: ${atTop.length + 1} × ${reps} at ${wOut(top)} ${wUnit()} (every set reached ${hi})`, w: top, up: true };
        const nx = Math.round((top + step) * 2) / 2;
        return { text: last, tip: `Go to ${wOut(nx)} ${wUnit()} and start again at ${reps} reps: every set reached ${hi}`, w: nx, up: true };
      }
      return { text: last, tip: `Stay at ${wOut(top)} ${wUnit()}, aim for ${Math.min(hi, Math.max(reps, minR + 1))} reps a set (range ${reps}–${hi})`, w: top, up: false };
    }
    const up = hitAll && !maxed && !hurt;
    const next = up ? Math.round((top + step) * 2) / 2 : top;
    const tip = hurt ? `Stay light at ${wOut(top)} ${wUnit()} or lighter. It hurt before` : up ? `Try ${wOut(next)} ${wUnit()}: you hit every set twice` : hitOnce ? `Hit all reps once more at ${wOut(top)} ${wUnit()}, then go up` : maxed && hitAll ? `Stay at ${wOut(top)} ${wUnit()}. Last set was all-out` : `Stay at ${wOut(top)} ${wUnit()}`;
    return { text: `Last: ${wOut(top)} ${wUnit()} × ${sets.filter(s => (s.w || 0) === top).map(s => s.r).join(', ')}`, tip, w: next, up };
  }

  /* ---------- Train tab: workouts list ---------- */
  const thumbs = w => uniqNames(w).slice(0, 3).map(n => `<span class="wkth">${Moves.thumb(n)}</span>`).join('');
  function card(w) {
    return `<button class="wkcard" data-wk="${w.id}" style="--wc:${w.color || 'var(--accent)'}"><span class="wkfigs">${thumbs(w)}</span>
      <span class="wkt"><b>${esc(w.name)}</b><span>${allItems(w).length} moves · ~${Math.round(estSec(w) / 60)} min${w.level ? ' · ' + esc(w.level) : ''}</span><small>${esc(eqOf(w))}</small></span>${ic('chevR', 'chev')}</button>`;
  }
  function listHtml() {
    const groups = {}; tpls().forEach(t => { (groups[t.group] = groups[t.group] || []).push(t); });
    return `<div class="wkactions"><button class="btn primary" data-wa="new">${ic('plus')}Create workout</button><button class="btn" data-wa="import">${ic('download')}Import</button></div>
      <button class="scanplan" data-wa="scan"><span>${ic('camera')}</span><span class="wkt"><b>Scan a workout plan</b><span>Photo, screenshot or PDF. ${APP_NAME} reads the exercises, sets and reps.</span></span>${ic('chevR', 'chev')}</button>
      <button class="scanplan" data-wa="lib3d"><span>${ic('cube')}</span><span class="wkt"><b>3D exercise library</b><span>680 moves in 3D. Turn the body, see the muscles and common mistakes.</span></span>${ic('chevR', 'chev')}</button>
      <div class="sect">My workouts</div>
      ${mine.length ? mine.map(card).join('') : `<div class="empty" style="padding:18px 10px"><b>Build your own</b>Type exercise names like "squat, push-ups, curl" and the app fills in sets, reps and rest. Or open a template below and tap Customise.</div>`}
      ${Object.entries(groups).map(([g, list]) => `<div class="sect">${esc(g)}</div>${list.map(card).join('')}`).join('')}
      <div class="sect">Yoga &amp; mobility</div>
      <button class="wkcard" data-wa="yoga"><span class="wkfigs"><span class="wkth">${Moves.svgFor('Cobra Stretch', { cls: 'th' })}</span><span class="wkth">${Moves.svgFor("Child's Pose", { cls: 'th' })}</span></span><span class="wkt"><b>Yoga &amp; mobility routines</b><span>Follow-along flows with poses</span></span>${ic('chevR', 'chev')}</button>`;
  }
  async function handleList(e) {
    const wk = e.target.closest('[data-wk]'); if (wk) return openDetail(findW(wk.dataset.wk));
    const a = e.target.closest('[data-wa]'); if (!a) return false;
    if (a.dataset.wa === 'new') return openBuilder(null);
    if (a.dataset.wa === 'import') return importSheet();
    if (a.dataset.wa === 'scan') return PlanScan.open();
    if (a.dataset.wa === 'lib3d') return Ex3D.browse();
    if (a.dataset.wa === 'yoga') return Yoga.openPicker();
    return true;
  }

  /* ---------- detail screen ---------- */
  function openDetail(w) {
    if (!w) return;
    const scr = el(`<section class="screen wkdetail"><header class="topbar"><div class="tb-left"><button class="round-btn" data-a="close" aria-label="Back">${ic('chevL')}</button></div><h1>${esc(w.name)}</h1><div class="tb-right"><button class="round-btn" data-a="more" aria-label="More">${ic('more')}</button></div></header><div class="scroll"><div class="page" id="wkd"></div></div>
      <div class="gym-bar"><button class="btn" data-a="${w.tpl ? 'custom' : 'edit'}">${ic('edit')}${w.tpl ? 'Customise' : 'Edit'}</button><button class="btn primary" data-a="start">${ic('play')}Start</button></div></section>`);
    const paint = () => {
      const blocks = w.blocks.map(b => {
        const rows = b.items.map(it => { const sg = it.reps ? suggest(it.name, it.reps) : null; return `<button class="wkrow" data-how="${esc(it.name)}"><span class="wkfig">${Moves.thumb(it.name, '')}</span><span class="wkt"><b>${esc(it.name)}</b><span>${b.kind === 'single' ? esc(blockTxt(b)) : esc(amtTxt(it))}</span>${sg ? `<small class="${sg.up ? 'okt' : ''}">${esc(sg.text)}${sg.tip ? ' · ' + esc(sg.tip) : ''}</small>` : ''}</span>${ic('info', 'chev')}</button>`; }).join('');
        return b.kind === 'single' ? rows : `<div class="wkgroup"><div class="wkgh">${ic('repeat')}${esc(blockTxt(b))}${b.gap ? ` · ${b.gap} s between moves` : ''}</div>${rows}</div>`;
      }).join('');
      $('#wkd', scr).innerHTML = `${w.desc ? `<p class="sub" style="text-align:left;margin:0 0 10px">${esc(w.desc)}</p>` : ''}
        <div class="wkmeta"><span>${ic('stopwatch')}~${Math.round(estSec(w) / 60)} min</span><span>${ic('dumbbell')}${esc(eqOf(w))}</span><span>${ic('list')}${allItems(w).length} moves</span></div>
        ${w.warm ? `<div class="wkwarm">${ic('flame')}<span><b>Warm-up · 2 min</b> ${esc(warmList(w).join(', '))}</span></div>` : ''}
        <div class="block" style="padding:0">${blocks}</div>
        ${w.cool ? `<div class="wkwarm">${ic('lotus')}<span><b>Cool-down · 2 min</b> ${esc(coolList(w).join(', '))}</span></div>` : ''}
        <div class="wkpace"><span>Rep speed</span><div class="seg sm">${['slow', 'normal', 'fast'].map(k => `<button class="${(S.repSpeed || 'normal') === k ? 'on' : ''}" data-sp="${k}">${k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div></div>
        <p class="hint">Tap an exercise to see how to do it. The voice counts every rep at this speed.</p>`;
      Moves.mount(scr);
    };
    paint();
    layer.appendChild(scr);
    const close = () => { unback(); scr.remove(); if (currentTab === 'timers') rerenderKeepScroll(); };
    const unback = pushBack(close);
    scr.addEventListener('click', async e => {
      const how = e.target.closest('[data-how]'); if (how) return Moves.howTo(how.dataset.how);
      const sp = e.target.closest('[data-sp]'); if (sp) { S.repSpeed = sp.dataset.sp; saveSettings(); return paint(); }
      const b = e.target.closest('[data-a]'); if (!b) return;
      switch (b.dataset.a) {
        case 'close': return close();
        case 'start': return play(w);
        case 'custom': { const c = copyOf(w); close(); return openBuilder(c, true); }
        case 'edit': close(); return openBuilder(w);
        case 'more': return menu(w.name, [
          { icon: 'share', label: 'Share with a friend', run: () => share(w) },
          { icon: 'copy', label: w.tpl ? 'Save to My workouts' : 'Duplicate', run: () => { const c = copyOf(w); if (!w.tpl) c.name = w.name + ' copy'; mine.unshift(c); saveMine(); toast('Saved to My workouts'); } },
          ...(w.tpl ? [] : [{ icon: 'trash', label: 'Delete', danger: true, run: async () => { if (await confirmBox(`Delete workout "${w.name}"?`, 'Workouts you already did with it stay in your history.', [{ label: 'Delete workout', cls: 'danger', value: 1 }, { label: 'Cancel', cls: 'ghost', value: 0 }])) { mine = mine.filter(x => x.id !== w.id); saveMine(); close(); } } }]),
        ]);
      }
    });
  }
  function copyOf(w) {
    const c = clone(w); c.id = uid(); delete c.tpl; delete c.group; c.color = c.color || COLORS[mine.length % COLORS.length];
    c.blocks.forEach(b => { b.id = uid(); }); return c;
  }

  /* ---------- builder ---------- */
  function openBuilder(w0, isNewCopy) {
    const isNew = !w0 || isNewCopy;
    const w = w0 ? clone(w0) : { id: uid(), name: '', color: COLORS[mine.length % COLORS.length], warm: true, cool: true, blocks: [] };
    let query = '';
    const scr = el(`<section class="screen wkbuild"><header class="topbar"><div class="tb-left"><button class="round-btn" data-a="close" aria-label="Close">${ic('close')}</button></div><h1>${isNew ? 'New workout' : 'Edit workout'}</h1></header>
      <div class="scroll"><div class="page">
        <input class="field" id="wn" placeholder="Workout name (e.g. Monday Full Body)" maxlength="40" value="${esc(w.name)}">
        <div class="wkadd"><input class="field body" id="wq" placeholder="Type an exercise: squat, curl, plank…" autocomplete="off" enterkeyhint="done"><button class="btn sm" data-a="paste">Paste list</button></div>
        <div id="wsug"></div>
        <div id="wrows"></div>
        <div class="block" style="margin-top:14px">
          <button class="set-row" data-a="warm"><span class="st"><div class="t">Warm-up first</div><div class="s">2 minutes matched to your moves</div></span><span class="toggle" id="tw"></span></button>
          <button class="set-row" data-a="cool"><span class="st"><div class="t">Cool-down after</div><div class="s">2 minutes of stretches</div></span><span class="toggle" id="tc"></span></button>
        </div>
        <p class="hint" id="west"></p>
      </div></div>
      <div class="gym-bar"><button class="btn" data-a="close">Cancel</button><button class="btn primary" data-a="save">Save</button></div></section>`);
    const sug = () => {
      const box = $('#wsug', scr);
      if (!query) { box.innerHTML = ''; return; }
      const list = Moves.search(query, 6);
      box.innerHTML = `<div class="block wksug">${list.map(n => `<button class="wksrow" data-add="${esc(n)}"><span class="wkth">${Moves.thumb(n)}</span><span class="wkt"><b>${esc(n)}</b><span>${esc(Moves.EQN[Moves.get(n).eq] || '')}${Moves.photoId(n) ? ' · 📷' : ''}</span></span>${ic('plus')}</button>`).join('')}
        ${list.some(n => n.toLowerCase() === query.toLowerCase()) ? '' : `<button class="wksrow" data-add="${esc(query)}" data-custom="1"><span class="wkth custom">${ic('plus')}</span><span class="wkt"><b>Add "${esc(query)}"</b><span>As your own exercise</span></span></button>`}</div>`;
    };
    const rowHtml = (b, bi) => {
      const head = b.kind === 'single' ? '' : `<button class="wkgh" data-grp="${bi}">${ic('repeat')}<span>${esc(blockTxt(b))}${b.gap ? ` · ${b.gap} s between` : ''}</span>${ic('edit')}</button>`;
      const rows = b.items.map((it, ii) => `<div class="wkbrow"><button class="wkrow" data-ed="${bi}:${ii}"><span class="wkth">${Moves.thumb(it.name)}</span><span class="wkt"><b>${esc(it.name)}</b><span>${b.kind === 'single' ? esc(blockTxt(b)) : esc(amtTxt(it))}</span></span></button><button class="round-btn sm" data-mn="${bi}:${ii}" aria-label="Options">${ic('more')}</button></div>`).join('');
      return b.kind === 'single' ? rows : `<div class="wkgroup">${head}${rows}</div>`;
    };
    const paint = () => {
      $('#wrows', scr).innerHTML = w.blocks.length ? `<div class="block" style="padding:0;margin-top:12px">${w.blocks.map(rowHtml).join('')}</div>` : `<div class="empty" style="padding:22px 10px"><b>Add exercises</b>Type a name above. Sets, reps and rest are filled in for you, and you can change anything.</div>`;
      $('#tw', scr).classList.toggle('on', !!w.warm); $('#tc', scr).classList.toggle('on', !!w.cool);
      $('#west', scr).textContent = w.blocks.length ? `About ${Math.round(estSec(w) / 60)} minutes · ${allItems(w).length} moves` : '';
    };
    const addName = (name, custom) => {
      const n = String(name || '').trim(); if (!n) return;
      const m = custom ? null : Moves.get(n);
      const b = single(m ? m.name : n);
      if (b.items[0].reps) { const sg = suggest(b.items[0].name, b.items[0].reps); if (sg && sg.w) b.items[0].w = sg.w; }
      w.blocks.push(b); query = ''; $('#wq', scr).value = ''; sug(); paint();
      try { if (P.Haptics) P.Haptics.impact({ style: 'LIGHT' }); } catch (e) { /* ignore */ }
    };
    const bestMatch = s => { const r = Moves.search(s, 1); return r.length && (Moves.isKnown(s) || r[0].toLowerCase().includes(s.toLowerCase().split(' ')[0])) ? r[0] : null; };
    paint();
    layer.appendChild(scr);
    const close = () => { unback(); scr.remove(); if (currentTab === 'timers') rerenderKeepScroll(); };
    const unback = pushBack(close);
    const q = $('#wq', scr);
    q.addEventListener('input', () => { query = q.value.trim(); sug(); });
    q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const s = q.value.trim(); if (s) addName(bestMatch(s) || s, !bestMatch(s)); } });
    scr.addEventListener('click', async e => {
      const t = e.target;
      const ad = t.closest('[data-add]'); if (ad) return addName(ad.dataset.add, !!ad.dataset.custom);
      const ed = t.closest('[data-ed]'); if (ed) { const [bi, ii] = ed.dataset.ed.split(':').map(Number); return itemSheet(w, bi, ii, paint); }
      const gp = t.closest('[data-grp]'); if (gp) return groupSheet(w, +gp.dataset.grp, paint);
      const mn = t.closest('[data-mn]'); if (mn) { const [bi, ii] = mn.dataset.mn.split(':').map(Number); return rowMenu(w, bi, ii, paint); }
      const b = t.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'close') { if (w.blocks.length && !(await confirmBox('Leave without saving?', '', [{ label: 'Leave', cls: 'danger', value: 1 }, { label: 'Keep editing', cls: 'ghost', value: 0 }]))) return; return close(); }
      if (b.dataset.a === 'warm') { w.warm = !w.warm; return paint(); }
      if (b.dataset.a === 'cool') { w.cool = !w.cool; return paint(); }
      if (b.dataset.a === 'paste') return pasteSheet(lines => { lines.forEach(l => { const bm = bestMatch(l); addName(bm || l, !bm); }); });
      if (b.dataset.a === 'save') {
        w.name = $('#wn', scr).value.trim() || (w.blocks[0] ? `${w.blocks[0].items[0].name.split(' ')[0]} workout` : 'My workout');
        if (!w.blocks.length) { toast('Add at least one exercise'); return; }
        const i = mine.findIndex(x => x.id === w.id); if (i >= 0) mine[i] = w; else mine.unshift(w);
        saveMine(); close(); toast('Workout saved'); setTimeout(() => openDetail(w), 150);
      }
    });
  }
  function pasteSheet(cb) {
    const s = sheet(`<h2>Paste a list</h2><p class="sub">One exercise per line, or separated by commas. You can copy it from WhatsApp or notes.</p>
      <textarea class="field body" id="pl" rows="7" placeholder="Squat&#10;Bench press&#10;Lat pulldown&#10;Plank"></textarea>
      <div class="btns"><button class="btn primary" data-a="ok">Add all</button></div>`);
    setTimeout(() => $('#pl', s.el).focus(), 250);
    s.el.addEventListener('click', e => {
      if (!e.target.closest('[data-a="ok"]')) return;
      const lines = $('#pl', s.el).value.split(/[\n,;]+/).map(x => x.replace(/^\s*[\d.)\-•*]+\s*/, '').replace(/\s*[-–:]?\s*\d+\s*[x×]\s*\d+.*$/i, '').trim()).filter(Boolean);
      if (!lines.length) { toast('Type at least one exercise'); return; }
      s.close(); cb(lines);
    });
  }
  function stepper(id, label, val, unit, step, min, max) {
    return `<div class="stp"><span>${label}</span><div class="stpc"><button data-st="${id}" data-d="${-step}" aria-label="Less">−</button><b id="${id}" data-v="${val}" data-min="${min}" data-max="${max}">${val}${unit}</b><button data-st="${id}" data-d="${step}" aria-label="More">+</button></div></div>`;
  }
  function wireSteppers(root, unitOf) {
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-st]'); if (!b) return;
      const o = $('#' + b.dataset.st, root); let v = parseFloat(o.dataset.v) + parseFloat(b.dataset.d);
      v = Math.max(parseFloat(o.dataset.min), Math.min(parseFloat(o.dataset.max), Math.round(v * 10) / 10));
      o.dataset.v = v; o.textContent = (unitOf ? unitOf(b.dataset.st, v) : v);
    });
  }
  const val = (root, id) => parseFloat($('#' + id, root).dataset.v);
  function itemSheet(w, bi, ii, after) {
    const b = w.blocks[bi], it = b.items[ii], single1 = b.kind === 'single';
    let mode = it.time ? 'time' : 'reps';
    const sg = suggest(it.name, it.reps);
    const wkg = it.w != null ? it.w : 0;
    const s = sheet(`<h2>${esc(it.name)}</h2>
      <div class="mvstage sm">${Moves.demo(it.name)}</div>
      <div class="seg" style="background:var(--surface-2)"><button class="${mode === 'reps' ? 'on' : ''}" data-md="reps">Reps</button><button class="${mode === 'time' ? 'on' : ''}" data-md="time">Time</button></div>
      <div class="block" style="padding:4px 14px">
        ${single1 ? stepper('xs', 'Sets', b.rounds, '', 1, 1, 10) : ''}
        <div id="rp" ${mode === 'time' ? 'hidden' : ''}>${stepper('xr', 'Reps', it.reps || 10, '', 1, 1, 50)}</div>
        <div id="tm" ${mode === 'reps' ? 'hidden' : ''}>${stepper('xt', 'Seconds', it.time || 30, ' s', 5, 5, 300)}</div>
        ${stepper('xw', `Weight (${wUnit()})`, S.unit === 'lb' ? Math.round(wkg * KG_LB) : wkg, '', S.unit === 'lb' ? 5 : (Moves.get(it.name).eq === 'B' ? 2.5 : 1), 0, 500)}
        ${single1 ? stepper('xrest', 'Rest after each set', b.rest, ' s', 15, 0, 600) : ''}
        ${single1 ? `<div id="dp" ${mode === 'time' ? 'hidden' : ''}>${stepper('xdrop', 'Drop sets after the last set', it.drops || 0, '', 1, 0, 3)}</div>` : ''}
      </div>
      <button class="srow bkrow" data-a="backup"><span class="wkt"><b>Backup move</b><span id="bkn">${it.backup ? esc(it.backup) + ' · used when the machine is busy' : 'None. Pick one for when the machine is busy'}</span></span>${ic('swap')}</button>
      ${sg ? `<p class="hint">${esc(sg.text)}${sg.tip ? ' · <b>' + esc(sg.tip) + '</b>' : ''}</p>` : '<p class="hint">Leave weight at 0 for bodyweight moves.</p>'}
      <div class="btns two"><button class="btn" data-a="how">Show how-to</button><button class="btn primary" data-a="ok">Done</button></div>`);
    Moves.mount(s.el); wireSteppers(s.el, (id, v) => v + (id === 'xt' || id === 'xrest' ? ' s' : ''));
    s.el.addEventListener('click', e => {
      const md = e.target.closest('[data-md]'); if (md) { mode = md.dataset.md; $$('[data-md]', s.el).forEach(x => x.classList.toggle('on', x === md)); $('#rp', s.el).hidden = mode !== 'reps'; $('#tm', s.el).hidden = mode !== 'time'; const dp = $('#dp', s.el); if (dp) dp.hidden = mode !== 'reps'; return; }
      const a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'how') return Moves.howTo(it.name);
      if (a.dataset.a === 'backup') return swapSheet(it.name, n => { it.backup = n; const bk = $('#bkn', s.el); if (bk) bk.textContent = n + ' · used when the machine is busy'; });
      if (single1) { b.rounds = val(s.el, 'xs'); b.rest = val(s.el, 'xrest'); if ($('#xdrop', s.el)) it.drops = val(s.el, 'xdrop'); }
      if (mode === 'reps') { it.reps = val(s.el, 'xr'); it.time = null; } else { it.time = val(s.el, 'xt'); it.reps = null; }
      const wv = val(s.el, 'xw'); it.w = wv > 0 ? (S.unit === 'lb' ? Math.round(wv / KG_LB * 10) / 10 : wv) : null;
      s.close(); after();
    });
  }
  function groupSheet(w, bi, after) {
    const b = w.blocks[bi];
    const s = sheet(`<h2>${b.kind === 'superset' ? 'Superset' : 'Circuit'}</h2><p class="sub">${esc(b.items.map(i => i.name).join(' → '))}</p>
      <div class="block" style="padding:4px 14px">${stepper('gr', 'Rounds', b.rounds, '', 1, 1, 10)}${stepper('gg', 'Rest between moves', b.gap || 0, ' s', 5, 0, 120)}${stepper('gx', 'Rest after each round', b.rest, ' s', 15, 0, 600)}</div>
      <div class="btns two"><button class="btn" data-a="split">Ungroup</button><button class="btn primary" data-a="ok">Done</button></div>`);
    wireSteppers(s.el, (id, v) => v + (id === 'gr' ? '' : ' s'));
    s.el.addEventListener('click', e => {
      const a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'split') { const parts = b.items.map(it => { const nb = single(it.name, { sets: b.rounds, rest: Moves.get(it.name).def.rest }); nb.items[0] = it; return nb; }); w.blocks.splice(bi, 1, ...parts); }
      else { b.rounds = val(s.el, 'gr'); b.gap = val(s.el, 'gg'); b.rest = val(s.el, 'gx'); }
      s.close(); after();
    });
  }
  function rowMenu(w, bi, ii, after) {
    const b = w.blocks[bi], it = b.items[ii];
    const moveItem = d => {
      if (b.kind === 'single') { const j = bi + d; if (j < 0 || j >= w.blocks.length) return; [w.blocks[bi], w.blocks[j]] = [w.blocks[j], w.blocks[bi]]; }
      else { const j = ii + d; if (j < 0 || j >= b.items.length) return; [b.items[ii], b.items[j]] = [b.items[j], b.items[ii]]; }
      after();
    };
    const next = w.blocks[bi + 1];
    menu(it.name, [
      { icon: 'swap', label: 'Swap for a similar move', run: () => swapSheet(it.name, n => { it.name = n; const sg = it.reps ? suggest(n, it.reps) : null; it.w = sg && sg.w ? sg.w : null; after(); }) },
      ...(next ? [{ icon: 'repeat', label: b.kind === 'single' && next.kind === 'single' ? `Superset with ${next.items[0].name}` : 'Group with the next move', run: () => { const items = b.items.concat(next.items); const kind = items.length > 2 ? 'circuit' : 'superset'; w.blocks.splice(bi, 2, { id: uid(), kind, rounds: Math.max(b.rounds, next.rounds), rest: Math.max(60, b.rest), gap: kind === 'superset' ? 10 : 15, items }); after(); } }] : []),
      { icon: 'chevU', label: 'Move up', run: () => moveItem(-1) },
      { icon: 'chevD', label: 'Move down', run: () => moveItem(1) },
      { icon: 'info', label: 'How to do it', run: () => Moves.howTo(it.name) },
      { icon: 'trash', label: 'Remove', danger: true, run: () => { b.items.splice(ii, 1); if (!b.items.length) w.blocks.splice(bi, 1); else if (b.items.length === 1) { b.kind = 'single'; } after(); } },
    ]);
  }
  function swapSheet(name, cb) {
    const list = Moves.alts(name);
    if (!list.length) { toast('No similar moves found'); return; }
    const s = sheet(`<h2>Swap ${esc(name)}</h2><p class="sub">Same muscles, different equipment.</p><div class="block" style="padding:0">${list.map(n => `<button class="wksrow" data-sw="${esc(n)}"><span class="wkth">${Moves.thumb(n)}</span><span class="wkt"><b>${esc(n)}</b><span>${esc(Moves.EQN[Moves.get(n).eq] || '')}</span></span>${ic('swap')}</button>`).join('')}</div>`);
    s.el.addEventListener('click', e => { const b = e.target.closest('[data-sw]'); if (b) { s.close(); cb(b.dataset.sw); } });
  }

  /* ---------- share & import ---------- */
  const b64u = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64u = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
  const KIND = ['single', 'superset', 'circuit'];
  function encode(w) {
    return 'MM1.' + b64u(JSON.stringify({ n: w.name, w: w.warm ? 1 : 0, c: w.cool ? 1 : 0, b: w.blocks.map(b => [KIND.indexOf(b.kind), b.rounds, b.rest, b.gap || 0, b.items.map(i => [i.name, i.reps || 0, i.time || 0, i.w || 0])]) }));
  }
  function decode(code) {
    const m = String(code || '').match(/MM1\.([A-Za-z0-9_-]+)/); if (!m) return null;
    try {
      const o = JSON.parse(unb64u(m[1]));
      return { id: uid(), name: String(o.n || 'Shared workout').slice(0, 40), color: COLORS[mine.length % COLORS.length], warm: !!o.w, cool: !!o.c,
        blocks: (o.b || []).map(b => ({ id: uid(), kind: KIND[b[0]] || 'single', rounds: Math.max(1, Math.min(20, +b[1] || 3)), rest: Math.max(0, Math.min(900, +b[2] || 60)), gap: Math.max(0, +b[3] || 0), items: (b[4] || []).map(i => item(String(i[0]).slice(0, 50), +i[1] || null, +i[2] || null, +i[3] || null)) })).filter(b => b.items.length) };
    } catch (e) { return null; }
  }
  async function share(w) {
    const lines = w.blocks.map(b => b.kind === 'single' ? `• ${b.items[0].name} – ${blockTxt(b)}` : `• ${b.kind === 'superset' ? 'Superset' : 'Circuit'} ×${b.rounds}: ${b.items.map(i => `${i.name} (${i.time ? i.time + 's' : i.reps})`).join(', ')}`);
    const text = `💪 ${w.name}\n${lines.join('\n')}\n\nOpen ${APP_NAME} → Timers → Workouts → Import, and paste this code:\n${encode(w)}`;
    try { if (P.Share) await P.Share.share({ title: w.name, text, dialogTitle: 'Share workout' }); else if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast('Copied. Paste it in a chat.'); } } catch (e) { /* cancelled */ }
  }
  function importSheet() {
    const s = sheet(`<h2>Import a workout</h2><p class="sub">Paste the whole message your friend sent. The app finds the code in it.</p>
      <textarea class="field body" id="ic" rows="6" placeholder="Paste here…"></textarea><p class="hint" id="ip"></p>
      <div class="btns"><button class="btn primary" data-a="ok">Import</button></div>`);
    const inp = $('#ic', s.el);
    setTimeout(async () => { inp.focus(); try { const t = await navigator.clipboard.readText(); if (/MM1\./.test(t)) { inp.value = t; preview(); } } catch (e) { /* no clipboard access */ } }, 250);
    const preview = () => { const w = decode(inp.value); $('#ip', s.el).textContent = w ? `${w.name} · ${allItems(w).length} moves` : inp.value.trim() ? 'No workout code found yet.' : ''; };
    inp.addEventListener('input', preview);
    s.el.addEventListener('click', e => {
      if (!e.target.closest('[data-a="ok"]')) return;
      const w = decode(inp.value); if (!w) { toast('No workout code found in that text'); return; }
      mine.unshift(w); saveMine(); s.close(); if (currentTab === 'timers') rerenderKeepScroll(); toast(`${w.name} added`); setTimeout(() => openDetail(w), 150);
    });
  }

  /* ---------- scan a plan from a photo or PDF ---------- */
  const PlanScan = (() => {
    const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const DAY_RX = /^(?:day\s*\d+|week\s*\d+\s*[-–:,]?\s*day\s*\d+|(?:mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun)(?:day|nesday|sday|urday|rsday)?)\b/i;
    const NUM_WORD = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15, twenty: 20 };
    // Join OCR / PDF pieces that sit on the same printed row (tables put sets and reps in separate columns).
    function rowsFrom(pieces) {
      const ps = pieces.filter(p => p.t && p.t.trim()).sort((a, b) => a.y - b.y || a.x - b.x);
      const rows = [];
      ps.forEach(p => {
        const r = rows.find(r0 => Math.abs(r0.y - p.y) < Math.max(6, (p.h || 12) * 0.55));
        if (r) r.parts.push(p); else rows.push({ y: p.y, parts: [p] });
      });
      return rows.sort((a, b) => a.y - b.y).map(r => r.parts.sort((a, b) => a.x - b.x).map(p => p.t.trim()).join('  '));
    }
    const secs = (n, u) => (/^m/i.test(u || '') ? n * 60 : n);
    function parseLine(raw) {
      let t = ' ' + raw.replace(/[|•▪●◦·]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
      t = t.replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty)\b/gi, m => NUM_WORD[m.toLowerCase()]);
      const o = {};
      let m;
      if ((m = t.match(/(\d+(?:\.\d+)?)\s*(kg|kgs|lb|lbs)\b/i))) { o.w = Math.round((+m[1]) * (/lb/i.test(m[2]) ? 0.4536 : 1) * 2) / 2; t = t.replace(m[0], ' '); }
      if ((m = t.match(/rest\s*[:\-]?\s*(\d+)\s*(s|sec|secs|seconds|m|min|mins|minutes)?\b/i)) || (m = t.match(/(\d+)\s*(s|sec|secs|seconds|min|mins)\s*rest/i))) { o.rest = secs(+m[1], m[2]); t = t.replace(m[0], ' '); }
      if ((m = t.match(/sets?\s*[:\-]?\s*(\d+)/i)) && /reps?\s*[:\-]?\s*\d+/i.test(t)) { o.sets = +m[1]; const r = t.match(/reps?\s*[:\-]?\s*(\d+)/i); o.reps = +r[1]; t = t.replace(m[0], ' ').replace(r[0], ' '); }
      else if ((m = t.match(/(\d+)\s*(?:sets?|rounds?)?\s*[x×*]\s*(\d+)(?:\s*[-–to]+\s*\d+)?\s*(reps?|s|sec|secs|seconds|min|mins)?\b/i))) { o.sets = +m[1]; if (/^(s|sec|secs|seconds|min|mins)$/i.test(m[3] || '')) o.time = secs(+m[2], m[3]); else o.reps = +m[2]; t = t.replace(m[0], ' '); }
      else if ((m = t.match(/(\d+)\s*(?:sets?|rounds?)\s*(?:of|x|×|,)?\s*(\d+)(?:\s*[-–to]+\s*\d+)?\s*(reps?|s|sec|secs|seconds|min|mins)?/i))) { o.sets = +m[1]; if (/^(s|sec|secs|seconds|min|mins)$/i.test(m[3] || '')) o.time = secs(+m[2], m[3]); else o.reps = +m[2]; t = t.replace(m[0], ' '); }
      else if ((m = t.match(/(\d+)\s*(s|sec|secs|seconds|min|mins|minutes)\b/i))) { o.time = secs(+m[1], m[2]); t = t.replace(m[0], ' '); }
      else if ((m = t.match(/(\d+)\s*reps?\b/i))) { o.reps = +m[1]; t = t.replace(m[0], ' '); }
      else {
        // Table row: "Squat 3 12" or "Squat 3 10-12 60"
        const nums = (t.match(/\s\d+(?:\s*[-–]\s*\d+)?(?=\s)/g) || []).map(x => parseInt(x, 10));
        if (nums.length >= 2 && nums[0] <= 10) { o.sets = nums[0]; o.reps = nums[1]; if (nums[2] && nums[2] >= 15 && o.rest == null) o.rest = nums[2]; t = t.replace(/\s\d+(?:\s*[-–]\s*\d+)?(?=\s)/g, ' '); }
      }
      const name = t.replace(/^\s*(?:\d+\s*[.)\-:]|[a-z]\)|[-*–])\s*/i, '').replace(/\b(sets?|reps?|rounds?|each( side| leg| arm)?|per side|x)\b/gi, ' ').replace(/[\d:–\-()\[\],.;@#]+/g, ' ').replace(/\s+/g, ' ').trim();
      return { name, ...o, hasNums: Object.keys(o).some(k => ['sets', 'reps', 'time'].includes(k)) };
    }
    // Exercise name matching: your past corrections first, then exact names, then the closest plain version.
    // If the plan didn't say "machine", "cable", "smith"… those variants lose to the plain dumbbell/barbell/bodyweight one.
    const EQW = /\b(machine|cable|smith|lever|band|kettlebell|sled|ez|trap bar|landmine|suspension|bosu|ball)\b/i;
    const fixes = () => (S.exFix || {});
    const known = n0 => {
      try {
        const fx = fixes()[String(n0).trim().toLowerCase()]; if (fx) return fx;
        const cands = [n0, n0.replace(/es\b/i, ''), n0.replace(/s\b/i, '')];
        for (const n of cands) if (Moves.isKnown(n)) return Moves.get(n).name;
        const n = n0.toLowerCase(); const first = n.split(' ')[0].replace(/s$/, '');
        const r = Moves.search(n0, 20).filter(x => x.toLowerCase().includes(first) || x.toLowerCase().includes(n.split(' ').slice(-1)[0]));
        if (!r.length) return null;
        const words = n.replace(/s\b/g, '').split(' ');
        const score = x => { const xl = x.toLowerCase().replace(/s\b/g, ''); const hit = words.filter(w => xl.includes(w)).length; return hit * 10 - (xl.split(/[\s-]+/).length - words.length) * 3 - (/ - /.test(x) ? 5 : 0) + (xl.startsWith(words[0]) ? 4 : 0); };
        const sayEq = EQW.test(n0);
        const score2 = x => score(x) - (!sayEq && EQW.test(x) ? 12 : 0) + (!sayEq && /\b(dumbbell|barbell)\b/i.test(x) && !/\b(dumbbell|barbell)\b/i.test(n0) ? 1 : 0);
        const best = r.slice().sort((a, b) => score2(b) - score2(a))[0];
        return words.every(w => best.toLowerCase().includes(w)) ? best : null;
      } catch (e) { return null; }
    };
    function parse(lines) {
      const out = []; let cur = null;
      const start = (title, day) => { cur = { name: title, day, items: [] }; out.push(cur); };
      lines.forEach(l0 => {
        const l = String(l0 || '').trim(); if (!l || l.length > 90) return;
        const dm = l.match(DAY_RX);
        if (dm && !/\d+\s*[x×]\s*\d+/.test(l)) {
          const wd = DAYS.findIndex(d => d.startsWith(dm[0].toLowerCase().slice(0, 3)));
          const rest = l.slice(dm[0].length).replace(/^[\s:\-–—]+/, '').trim();
          start(rest ? `${dm[0].replace(/\b\w/g, c => c.toUpperCase())} · ${rest}` : dm[0].replace(/\b\w/g, c => c.toUpperCase()), wd >= 0 && /[a-z]{3}/i.test(dm[0]) && !/^day/i.test(dm[0]) ? wd : null);
          if (/\b(rest|off)\b/i.test(rest)) cur.rest = true;
          return;
        }
        const p = parseLine(l);
        if (!p.name || p.name.replace(/[^a-z]/gi, '').length < 3) return;
        const k = known(p.name);
        if (!p.hasNums && !k) {
          // A short heading without numbers starts a new workout ("Push day", "Chest & triceps").
          if (/^(?:[A-Z][\w&/ ]{2,30})$/.test(l) && /(day|workout|session|routine|push|pull|legs?|upper|lower|chest|back|shoulders?|arms?|core|cardio|full body)\b/i.test(l)) start(l.replace(/\s+/g, ' '), null);
          return;
        }
        if (!cur) start('Scanned workout', null);
        cur.items.push({ raw: p.name, name: k || p.name.replace(/\b\w/g, c => c.toUpperCase()), custom: !k, sets: p.sets, reps: p.reps, time: p.time, rest: p.rest, w: p.w });
      });
      return out.filter(w => w.items.length || w.rest);
    }
    function loadPdfJs() {
      if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
      return new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'vendor/pdfjs/pdf.min.js'; sc.onload = () => { try { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdfjs/pdf.worker.min.js'; res(window.pdfjsLib); } catch (e) { rej(e); } }; sc.onerror = () => rej(new Error('PDF reader missing')); document.head.appendChild(sc); });
    }
    async function ocrDataUrl(dataUrl) {
      if (!P.Ocr) throw new Error('Reading photos works in the installed app. You can paste the text instead.');
      const r = await P.Ocr.recognize({ data: dataUrl });
      return rowsFrom((r.lines || []).map(x => ({ t: x.t, x: x.x || 0, y: x.y || 0, h: x.h || 12 })));
    }
    async function readPdf(file, status) {
      const lib = await loadPdfJs();
      const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
      const lines = [];
      for (let i = 1; i <= Math.min(doc.numPages, 12); i++) {
        status(`Reading page ${i} of ${doc.numPages}…`);
        const page = await doc.getPage(i); const tc = await page.getTextContent();
        const items = tc.items.filter(x => x.str && x.str.trim());
        if (items.reduce((a, x) => a + x.str.length, 0) > 20) {
          lines.push(...rowsFrom(items.map(x => ({ t: x.str, x: x.transform[4], y: -x.transform[5], h: Math.abs(x.transform[3]) || 10 }))));
        } else {
          // Scanned PDF: draw the page and read it like a photo.
          const vp = page.getViewport({ scale: 2 }); const cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height;
          await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
          lines.push(...await ocrDataUrl(cv.toDataURL('image/jpeg', 0.9)));
        }
      }
      return lines;
    }
    const fileToDataUrl = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
    function open() {
      const s = sheet(`<h2>Scan a workout plan</h2><p class="sub">Pick a photo, screenshot or PDF of a plan from your trainer, a website or a book. ${APP_NAME} reads each exercise with its sets, reps, time, weight and rest. Nothing leaves your phone.</p>
        <div class="btns two"><button class="btn primary" data-a="img">${ic('camera')}Photo or screenshot</button><button class="btn" data-a="pdf">${ic('file')}PDF</button></div>
        <button class="btn ghost" data-a="txt" style="width:100%;margin-top:8px">Paste the plan as text</button>
        <p class="hint" id="psst" aria-live="polite"></p>
        <input type="file" id="psimg" accept="image/*" hidden><input type="file" id="pspdf" accept="application/pdf" hidden>`);
      const st = t => { const e = $('#psst', s.el); if (e) e.textContent = t; };
      const run = async getLines => {
        try { st('Reading…'); const lines = await getLines(); const ws = parse(lines); if (!ws.length) { st('No exercises found. Try a clearer photo, or paste the text.'); return; } s.close(); review(ws); }
        catch (e) { st(String(e.message || e)); }
      };
      $('#psimg', s.el).addEventListener('change', e => { const f = e.target.files[0]; if (f) run(async () => ocrDataUrl(await fileToDataUrl(f))); });
      $('#pspdf', s.el).addEventListener('change', e => { const f = e.target.files[0]; if (f) run(() => readPdf(f, st)); });
      s.el.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        if (b.dataset.a === 'img') $('#psimg', s.el).click();
        if (b.dataset.a === 'pdf') $('#pspdf', s.el).click();
        if (b.dataset.a === 'txt') { s.close(); setTimeout(() => textSheet(), 150); }
      });
    }
    function textSheet() {
      const s = sheet(`<h2>Paste a plan</h2><p class="sub">Copy it from WhatsApp, a website or notes. Lines like "Bench press 4x10 @ 40 kg" or "Day 1 – Push".</p>
        <textarea class="field body" id="pst" rows="9" placeholder="Day 1 – Push&#10;Bench press 4x10&#10;Shoulder press 3 sets of 12&#10;Plank 3 x 45 sec&#10;&#10;Day 2 – Legs&#10;Squat 5x5 @ 60kg, rest 90s"></textarea>
        <div class="btns"><button class="btn primary" data-a="ok">Read plan</button></div>`);
      s.el.addEventListener('click', e => {
        if (!e.target.closest('[data-a="ok"]')) return;
        const ws = parse($('#pst', s.el).value.split(/\n/)); if (!ws.length) { toast('No exercises found. Put one exercise per line.'); return; }
        s.close(); review(ws);
      });
    }
    const amt = it => [it.sets ? `${it.sets} ×` : '', it.time ? `${it.time >= 60 && it.time % 60 === 0 ? it.time / 60 + ' min' : it.time + ' s'}` : it.reps ? `${it.reps}` : '', it.w ? `· ${it.w} kg` : '', it.rest ? `· rest ${it.rest}s` : ''].filter(Boolean).join(' ') || 'default sets';
    function review(ws) {
      const scr = el(`<section class="screen"><header class="topbar"><div class="tb-left"><button class="round-btn" data-a="close" aria-label="Close">${ic('close')}</button></div><h1>Check your plan</h1><div class="tb-right"></div></header>
        <div class="scroll"><div class="page" id="psr"></div></div></section>`);
      const pg = $('#psr', scr);
      // "Day 1 / Day 2 …" plans have no weekdays: spread them over the week (3 days → Mon, Wed, Fri) and let the user change each one.
      const PAT = { 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] };
      const train = ws.filter(w => w.items.length);
      const DN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const toIdx = k => (k + 1) % 7; // patterns are Monday-first; the week plan is keyed like Date.getDay() (0 = Sunday)
      if (train.length && train.length <= 7 && ws.every(w => w.day == null)) {
        train.forEach((w, i) => { w.day = toIdx(PAT[train.length][i]); w.auto = true; });
      }
      const dayPick = (w, wi) => w.auto ? `<div class="psdays" role="group" aria-label="Day for ${esc(w.name)}">${DN.map((d, k) => `<button class="${w.day === toIdx(k) ? 'on' : ''}" data-pd="${wi}:${toIdx(k)}">${d}</button>`).join('')}</div>` : '';
      const paint = () => {
        const days = ws.filter(w => w.day != null).length;
        pg.innerHTML = `<p class="sub" style="margin:0 2px 12px">Found ${ws.length} workout${ws.length > 1 ? 's' : ''} and ${ws.reduce((a, w) => a + w.items.length, 0)} exercises. Tap ✕ to drop a wrong line. You can change anything later in the workout.</p>
          ${train.length > 1 && train.some(w => w.auto) ? `<p class="hint" style="margin:0 2px 10px">This is a ${train.length}-day program. Pick the weekday for each workout below.</p>` : ''}
          ${ws.map((w, wi) => `<div class="sect"><input class="field psname" data-wn="${wi}" value="${esc(w.name)}" aria-label="Workout name"></div>${dayPick(w, wi)}
            <div class="block">${w.rest ? '<p class="hint" style="padding:12px">Rest day</p>' : w.items.map((it, ii) => `<div class="psrow"><button class="wkt psname2" data-chg="${wi}:${ii}" aria-label="Change ${esc(it.name)}"><b>${esc(it.name)}${it.custom ? ' <small class="pill">new</small>' : ''}</b><span>${esc(amt(it))}${it.raw && it.raw.toLowerCase() !== it.name.toLowerCase() ? ` · read as "${esc(it.raw)}" · tap to change` : ''}</span></button><button class="round-btn" data-x="${wi}:${ii}" aria-label="Remove ${esc(it.name)}">${ic('close')}</button></div>`).join('')}</div>`).join('')}
          ${days ? `<label class="psweek"><input type="checkbox" id="psday" checked> Also put these on my Week plan (${days} day${days > 1 ? 's' : ''})</label>` : ''}
          <div class="btns" style="margin-top:14px"><button class="btn primary" data-a="save">${ic('check')}Save ${ws.filter(w => w.items.length).length} workout${ws.filter(w => w.items.length).length > 1 ? 's' : ''}</button></div>`;
      };
      paint(); layer.appendChild(scr);
      const close = () => { unback(); scr.remove(); if (currentTab === 'timers') rerenderKeepScroll(); };
      const unback = pushBack(close);
      scr.addEventListener('input', e => { const n = e.target.closest('[data-wn]'); if (n) ws[+n.dataset.wn].name = n.value; });
      scr.addEventListener('click', e => {
        if (e.target.closest('[data-a="close"]')) return close();
        const chg = e.target.closest('[data-chg]'); if (chg) {
          const [a, b] = chg.dataset.chg.split(':').map(Number); const it = ws[a].items[b]; const q = it.raw || it.name;
          const opts = [...new Set([...Moves.search(q, 12), ...Moves.search(q.split(' ').slice(-1)[0], 12)])].filter(x => x !== it.name).slice(0, 8);
          const sh = sheet(`<h2>Did you mean…</h2><p class="sub">The plan said "${esc(q)}". Your choice is remembered next time.</p><div class="block" style="padding:0">${opts.map(o => `<button class="srow" data-o="${esc(o)}"><span class="wkt"><b>${esc(o)}</b></span></button>`).join('') || '<p class="hint" style="padding:12px">No close matches.</p>'}<button class="srow" data-o="__keep"><span class="wkt"><b>Keep "${esc(q)}" as my own exercise</b></span></button></div>`);
          sh.el.addEventListener('click', ev => { const o = ev.target.closest('[data-o]'); if (!o) return; const v = o.dataset.o === '__keep' ? q.replace(/\b\w/g, c => c.toUpperCase()) : o.dataset.o; it.name = v; it.custom = o.dataset.o === '__keep'; S.exFix = Object.assign({}, S.exFix, { [q.trim().toLowerCase()]: v }); saveSettings(); sh.close(); paint(); });
          return;
        }
        const pd = e.target.closest('[data-pd]'); if (pd) { const [a, d] = pd.dataset.pd.split(':').map(Number); const other = ws.find((w, i) => i !== a && w.day === d); if (other) other.day = ws[a].day; ws[a].day = d; paint(); return; }
        const x = e.target.closest('[data-x]'); if (x) { const [a, b] = x.dataset.x.split(':').map(Number); ws[a].items.splice(b, 1); if (!ws[a].items.length && !ws[a].rest) ws.splice(a, 1); if (!ws.length) return close(); paint(); return; }
        if (e.target.closest('[data-a="save"]')) {
          const toWeek = !!($('#psday', scr) || {}).checked; const made = [];
          ws.forEach(w => {
            if (w.items.length) {
              const nw = { id: uid(), name: (w.name || 'Scanned workout').slice(0, 40), blocks: w.items.map(it => { const b = single(it.name, { sets: it.sets, reps: it.time ? null : it.reps, time: it.time, rest: it.rest, w: it.w }); if (it.w) b.items[0].w = it.w; return b; }) };
              mine.unshift(nw); made.push(nw);
            }
            if (toWeek && w.day != null) {
              if (!plan) plan = emptyPlan();
              const d = plan[w.day]; if (d) { if (w.rest) { d.rest = true; d.items = []; } else { d.rest = false; d.items = [{ type: 'gym', name: (w.name || 'Workout').replace(/^\w+day\s*·\s*/i, '').slice(0, 40) || 'Workout' }]; } }
            }
          });
          saveMine(); if (toWeek) savePlan();
          close(); toast(`${made.length} workout${made.length > 1 ? 's' : ''} saved${toWeek ? ' and added to your week' : ''}`);
          if (made.length === 1) setTimeout(() => openDetail(made[0]), 150);
        }
      });
    }
    return { open, parse, parseLine, textSheet };
  })();

  /* ---------- exercise history ---------- */
  const hasHistory = name => exerciseStats(Moves.get(name).name).sessions.length > 0;
  function history(name0) {
    const name = Moves.get(name0).name; const st = exerciseStats(name);
    const ses = st.sessions.slice().reverse();
    const pts = st.sessions.map(x => Math.max(...x.sets.map(s => e1rm(s.w || 0, s.r))));
    const W = 300, H = 90, max = Math.max(...pts, 1), min = Math.min(...pts) * 0.92;
    const xy = pts.map((v, i) => [pts.length > 1 ? i / (pts.length - 1) * W : W / 2, H - 8 - (v - min) / Math.max(1, max - min) * (H - 20)]);
    const anyW = pts.some(v => v > 0);
    const s = sheet(`<h2>${esc(name)}</h2><p class="sub">${st.sessions.length} session${st.sessions.length === 1 ? '' : 's'} logged${st.bestSet ? ` · best set ${esc(setStr(st.bestSet))}` : ''}</p>
      ${anyW && pts.length > 1 ? `<div class="hchart" role="img" aria-label="Estimated one-rep max over time, from ${wOut(pts[0])} to ${wOut(pts[pts.length - 1])} ${wUnit()}"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><polyline points="${xy.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${xy.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3" fill="var(--accent)"/>`).join('')}</svg><small>Estimated 1-rep max (${wUnit()}) per session · best ${wOut(max)} ${wUnit()}</small></div>` : ''}
      ${Moves.isPainful(name) ? '<p class="hint">⚠️ You marked this move as painful. Workouts swap it for a safer option.</p>' : ''}
      <div class="block" style="padding:0">${ses.slice(0, 20).map(x => `<div class="mini-row"><span>${esc(dlabelShort(x.date))}<small>${x.sets.length} set${x.sets.length > 1 ? 's' : ''}</small></span><b>${esc(summarizeSets(x.sets))}</b></div>`).join('') || '<div class="empty" style="padding:16px">No sets logged yet.</div>'}</div>
      ${(() => { const sg = suggest(name, 0); return sg && sg.tip ? `<p class="hint">Next time: <b>${esc(sg.tip)}</b></p>` : ''; })()}`);
    return s;
  }
  const dlabelShort = k => parseKey(k).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });

  /* ---------- guided player ---------- */
  function buildSteps(w) {
    const steps = [];
    const push = s => steps.push(s);
    if (w.warm) { push({ k: 'ready', dur: 5000, name: warmList(w)[0], label: 'Warm-up' }); warmList(w).forEach((n, i, a) => { push({ k: 'time', dur: 30000, name: n, phase: 'Warm-up', idx: `${i + 1}/${a.length}` }); if (i < a.length - 1) push({ k: 'rest', dur: 5000, next: a[i + 1], quick: true, label: 'Next' }); }); }
    w.blocks.forEach((b, bi) => {
      if (steps.length) push({ k: 'rest', dur: Math.max(10000, steps.length && w.warm && bi === 0 ? 15000 : (w.blocks[bi - 1] ? w.blocks[bi - 1].rest * 1000 : 15000)), next: b.items[0].name, nextIt: b.items[0], label: bi === 0 ? 'Get ready' : 'Rest', setLabel: `Set 1 of ${b.rounds}` });
      else push({ k: 'ready', dur: 5000, name: b.items[0].name, label: 'Get ready' });
      for (let r = 0; r < b.rounds; r++) {
        b.items.forEach((it, ii) => {
          const ref = { bi, ii, r };
          if (it.time) push({ k: 'time', dur: it.time * 1000, name: it.name, it, set: r + 1, sets: b.rounds, ref, kind: b.kind });
          else { const rm = repMs(it.name); push({ k: 'reps', dur: it.reps * rm, rep: rm, reps: it.reps, name: it.name, it, set: r + 1, sets: b.rounds, ref, kind: b.kind }); }
          const lastItem = ii === b.items.length - 1, lastRound = r === b.rounds - 1;
          if (!lastItem) { if (b.gap) push({ k: 'rest', dur: b.gap * 1000, next: b.items[ii + 1].name, nextIt: b.items[ii + 1], quick: true, label: 'Switch', setLabel: `Round ${r + 1} of ${b.rounds}` }); else steps[steps.length - 1].thenNoRest = true; }
          else if (!lastRound) push({ k: 'rest', dur: b.rest * 1000, next: b.items[0].name, nextIt: b.items[0], label: 'Rest', setLabel: `${b.kind === 'single' ? 'Set' : 'Round'} ${r + 2} of ${b.rounds}`, logRef: it.reps && b.kind === 'single' ? ref : null });
        });
      }
      // Drop sets: straight after the last set, lighter weight (about 20% less each time), short pause to change weights.
      if (b.kind === 'single') b.items.forEach((it, ii) => {
        const n = Math.min(3, it.drops || 0); if (!n || !it.reps) return;
        for (let d = 1; d <= n; d++) {
          const it2 = Object.assign({}, it, { w: it.w ? Math.round(it.w * Math.pow(0.8, d) * 2) / 2 : null });
          push({ k: 'rest', dur: 10000, next: it.name, nextIt: it2, quick: true, label: `Drop set ${d}`, setLabel: it2.w ? `Lower to ${wOut(it2.w)} ${wUnit()}` : 'Use a lighter weight' });
          const rm = repMs(it.name);
          push({ k: 'reps', dur: it.reps * rm, rep: rm, reps: it.reps, name: it.name, it: it2, set: b.rounds + d, sets: b.rounds, ref: { bi, ii, r: b.rounds + d - 1 }, kind: 'drop', drop: d });
        }
      });
    });
    if (w.cool) { push({ k: 'rest', dur: 10000, next: coolList(w)[0], label: 'Cool-down next' }); coolList(w).forEach((n, i, a) => { push({ k: 'time', dur: 30000, name: n, phase: 'Cool-down', idx: `${i + 1}/${a.length}` }); if (i < a.length - 1) push({ k: 'rest', dur: 5000, next: a[i + 1], quick: true, label: 'Next' }); }); }
    return steps;
  }
  let PL = null;
  // Rest timer in the notification shade: a "Resting" notice now, and an alert the moment rest ends (also with the screen off).
  async function restAlarm(ms, next) {
    if (!P.LocalNotifications) return;
    try { await P.LocalNotifications.cancel({ notifications: [{ id: 93010 }, { id: 93011 }] }); } catch (e) { /* ignore */ }
    if (ms == null || S.restNotify === false || ms < 8000) return;
    const end = new Date(Date.now() + ms);
    try {
      await P.LocalNotifications.schedule({ notifications: [
        { id: 93010, title: `Resting · ${Math.round(ms / 1000)} s`, body: `Ends at ${end.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })}. Next: ${next || ''}`, channelId: 'kw_status', ongoing: true, autoCancel: true, smallIcon: 'ic_stat_kw', iconColor: S.accent },
        { id: 93011, title: 'Rest over', body: `Next: ${next || 'your next set'}`, channelId: 'kw_phase', schedule: { at: end, allowWhileIdle: true }, smallIcon: 'ic_stat_kw', iconColor: S.accent },
      ] });
    } catch (e) { /* notifications off */ }
  }
  // Loud gym: flash the whole screen when rest ends.
  function restFlash() {
    if (typeof reduceMotion === 'function' && reduceMotion()) return;
    const f = document.createElement('div'); f.className = 'restflash'; f.setAttribute('aria-hidden', 'true');
    document.body.appendChild(f); setTimeout(() => f.remove(), 1300);
  }
  // Back-friendly swaps happen before the workout starts, so you see exactly what changed.
  async function play(w0, resume) {
    if (PL) return;
    let w = w0;
    if (!resume) {
      const swaps = [];
      const w2 = clone(w0);
      w2.blocks.forEach(b => b.items.forEach(it => { const sw = Moves.safeSwap(it.name); if (sw) { swaps.push([it.name, sw.name, sw.why]); it.name = sw.name; } }));
      if (swaps.length) {
        const v = await confirmBox('Safer swaps for your back', swaps.map(([a, b2, why]) => `${a} → ${b2} (${why})`).join('\n'), [{ label: 'Use safer moves', cls: 'primary', value: 'swap' }, { label: 'Keep original', cls: 'ghost', value: 'keep' }]);
        if (v === 'swap') w = w2; else if (!v) return;
      }
    }
    Snd.unlock();
    const skipped = new Set(resume ? resume.skip || [] : []);
    const ri = resume ? resume.i : 0, isSk = x => x.ref && skipped.has(x.ref.bi + ':' + x.ref.ii);
    const steps = buildSteps(w).filter((x, j) => !(j > ri && isSk(x)));
    if (resume && steps[ri] && isSk(steps[ri])) steps[ri] = Object.assign({}, steps[ri], { k: 'rest', dur: 3000, quick: true, label: 'Skipped', next: (steps[ri + 1] || {}).name || (steps[ri + 1] || {}).next || 'Finish', ref: null });
    const done = resume ? resume.done : {}; // "bi:ii" -> [{ w, r, e }]
    const pain = new Set(resume ? resume.pain || [] : []);
    // Every set is stored as completed (reps or seconds) or skipped; skipped sets never count as done.
    const logSet = (ref, wv, r, e, extra) => { const k = ref.bi + ':' + ref.ii; (done[k] = done[k] || [])[ref.r] = Object.assign({ w: wv || 0, r, e: e == null ? undefined : e }, extra || {}); if (!(extra && extra.skipped)) lastRef = ref; };
    let lastRef = resume ? resume.lastRef || null : null;
    const scr = el(`<section class="screen coach"><header class="topbar"><div class="tb-left"><button class="round-btn" data-a="x" aria-label="Stop">${ic('close')}</button></div><h1 id="cphase">${esc(w.name)}</h1><div class="tb-right"><button class="round-btn" data-a="pace" id="cpace" aria-label="Rep speed">${ic('stopwatch')}</button></div></header>
      <div class="cprog"><i id="cbar"></i></div>
      <div class="cbody" id="cbody"></div>
      <div class="cctl"><button class="round-btn big" data-a="prev" aria-label="Back">${ic('chevL')}</button><button class="cplay" data-a="pp" id="cpp" aria-label="Pause">${ic('pause')}</button><button class="round-btn big" data-a="next" aria-label="Skip set or next step">${ic('chevR')}</button></div></section>`);
    layer.appendChild(scr);
    const st = PL = { i: resume ? Math.min(resume.i, steps.length - 1) : 0, t0: Date.now(), paused: 0, pausedAt: resume ? Date.now() : 0, lastRep: 0, lastSec: -1, fig: null, start: resume ? resume.start : Date.now(), extra: 0 };
    // Save progress so a workout survives the phone killing the app.
    const persist = () => { try { DB.set('coachsession', { w, i: st.i, done, pain: [...pain], skip: [...skipped], lastRef, start: st.start, at: Date.now() }); } catch (e) { /* storage full */ } };
    const forget = () => DB.del('coachsession');
    persist();
    // Screen off or app minimised: the workout keeps running. Only Pause, Back, Next or End change it.
    const onVis = () => { if (document.hidden) persist(); else update(false); };
    document.addEventListener('visibilitychange', onVis);
    const el2 = id => $('#' + id, scr);
    const elapsed = () => (st.pausedAt ? st.pausedAt : Date.now()) - st.t0 - st.paused;
    const cur = () => steps[st.i];
    const totalMs = steps.reduce((a, s) => a + s.dur, 0);
    function render() {
      const s = cur(); if (!s) return;
      const isWork = s.k === 'reps' || s.k === 'time';
      const showName = isWork || s.k === 'ready' ? s.name : s.next;
      const it = isWork ? s.it : s.nextIt;
      const sg = it && it.reps ? suggest(showName, it.reps) : null;
      // The last completed set stays editable on the next screens until another set is logged.
      const prevLog = lastRef && !(isWork && s.ref && s.ref === lastRef) ? (done[lastRef.bi + ':' + lastRef.ii] || [])[lastRef.r] : null;
      const logIt = prevLog ? steps.find(x => x.ref && x.ref.bi === lastRef.bi && x.ref.ii === lastRef.ii && x.ref.r === lastRef.r) : null;
      el2('cphase').textContent = s.phase || (s.k === 'rest' ? s.label : s.k === 'ready' ? s.label : s.kind === 'drop' ? `Drop set ${s.drop}` : s.kind && s.kind !== 'single' ? (s.kind === 'superset' ? 'Superset' : 'Circuit') : w.name);
      el2('cbody').innerHTML = `
        <div class="cstage ${isWork ? 'work' : 'rest'} ${st.pausedAt ? 'paused' : ''} ${st.big3d ? 'z' : ''}"><span class="cpaused" aria-live="polite">${st.pausedAt ? 'Paused' : ''}</span>${Moves.demo(showName, { cls: 'big' })}${Moves.has3d && Moves.has3d(showName) ? `<button class="x3dzoom" data-a="zoom3d" aria-label="${st.big3d ? 'Smaller 3D model' : 'Bigger 3D model'}" aria-pressed="${!!st.big3d}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>` : ''}${Moves.hasBoth(showName) ? `<button class="demosw" data-a="demo">${ic(S.demo === 'anim' ? 'camera' : 'play')}${S.demo === 'anim' ? 'Photos' : 'Animated'}</button>` : ''}</div>
        <div class="cinfo">
          ${!isWork ? `<div class="clabel">${esc(s.k === 'ready' ? 'Get ready' : s.label)}${s.setLabel ? ` · ${esc(s.setLabel)}` : ''}</div><div class="cname sm">${s.k === 'rest' ? 'Next: ' : ''}${esc(showName || '')}</div>` : `<div class="cname">${esc(s.name)}</div><div class="clabel">${s.idx ? esc(s.idx) : s.kind === 'drop' ? `Drop set ${s.drop} · as many good reps as you can` : s.sets ? `${s.kind === 'single' ? 'Set' : 'Round'} ${s.set} of ${s.sets}` : ''}${it && it.w ? ` · ${wOut(it.w)} ${wUnit()}` : ''}</div>`}
          <div class="cbig" id="cbig"></div>
          <div class="csub" id="csub"></div>
          ${sg ? `<div class="csug">${esc(sg.text)}${sg.tip ? ` · <b>${esc(sg.tip)}</b>` : ''}</div>` : ''}
          ${showName && (s.k !== 'rest' || !s.quick) && (it && it.backup || ['M', 'C', 'B'].includes(Moves.get(showName).eq)) ? `<button class="linkbtn cbusy" data-a="busy">${ic('swap')}${it && it.backup ? `Machine busy? Use ${esc(it.backup)}` : 'Machine busy? Swap it'}</button>` : ''}
          ${isWork && s.ref ? `<button class="painbtn ${pain.has(s.name) ? 'on' : ''}" data-a="hurt">⚠️ ${pain.has(s.name) ? 'Marked as painful' : 'This hurts'}</button>` : ''}
          ${s.k === 'rest' && !s.quick ? `<div class="cbtns"><button class="btn sm" data-a="plus">+15 s</button><button class="btn sm" data-a="skip">Skip rest</button></div>` : ''}
          ${isWork && s.ref ? `<button class="btn primary big csetdone" data-a="done">${ic('check')}Complete set</button><button class="linkbtn cskip" data-a="skipset">Skip this set</button>` : ''}
          ${prevLog && logIt ? `<div class="clog" data-ref="${lastRef.bi}:${lastRef.ii}:${lastRef.r}"><span>${esc(logIt.name)} · set ${lastRef.r + 1}: what you did</span>${prevLog.t != null ? stepper('lt', 'sec', prevLog.t, '', 5, 0, 900) : stepper('lw', wUnit(), wOut(prevLog.w || 0), '', S.unit === 'lb' ? 5 : 2.5, 0, 500) + stepper('lr', 'reps', prevLog.r, '', 1, 0, 100)}</div>
            <div class="effort" role="group" aria-label="How hard was that set?"><span>How hard?</span>${[[3, 'Easy'], [2, 'Good'], [1, 'Hard'], [0, 'All-out']].map(([v, n]) => `<button data-eff="${v}" class="${prevLog.e === v ? 'on' : ''}">${n}</button>`).join('')}</div>` : ''}
        </div>`;
      const ph = $('.cstage .exph', scr);
      if (ph) { ph.style.setProperty('--exd', (s.k === 'reps' ? s.rep * (Moves.get(s.name).per || 1) : 2400) + 'ms'); ph.classList.toggle('paused', !!st.pausedAt); }
      // 8.2: the 3D model is the demo. Keep the same viewer while the exercise stays the same (work → rest → work).
      const host = $('.cstage [data-x3d]', scr);
      if (host) { if (st.x3d && st.x3d.dataset.x3d === host.dataset.x3d) host.replaceWith(st.x3d); else { Moves.mount(host.parentNode); st.x3d = host; } }
      if (prevLog) wireSteppers(scr.querySelector('.clog'), (id, v) => v);
      update(true);
    }
    function speak(t) { say(t); }
    function cue(s) {
      if (s.k === 'reps') { speak(`${s.name}. ${s.reps} reps${s.it && s.it.w ? `, ${wOut(s.it.w)} ${S.unit === 'lb' ? 'pounds' : 'kilos'}` : ''}. Go`); Snd.go(); }
      else if (s.k === 'time') { speak(`${s.name}. ${Math.round(s.dur / 1000)} seconds. Go`); Snd.go(); }
      else if (s.k === 'rest') { speak(s.quick ? `Next, ${s.next}` : `Rest. Next, ${s.next}`); }
      else if (s.k === 'ready') speak(`Get ready. ${s.name}`);
      buzz(150);
    }
    function update(first) {
      const s = cur(); if (!s) return;
      const e = elapsed();
      const left = Math.max(0, s.dur - e);
      const big = el2('cbig'), sub = el2('csub');
      if (s.k === 'reps') {
        const n = Math.min(s.reps, Math.floor(e / s.rep));
        if (big) big.innerHTML = `${n}<small>/${s.reps}</small>`;
        if (sub) sub.textContent = n >= s.reps ? 'Done!' : 'Move with the voice';
        if (n > st.lastRep && !first) { const late = e - n * s.rep > 1500; st.lastRep = n; if (late) { /* caught up after screen-off: stay quiet */ } else if (n < s.reps) speak(n === s.reps - 1 ? `${n}. Last one` : String(n)); else speak(String(n)); Snd.tick(); }
      } else {
        const sec = Math.ceil(left / 1000);
        if (big) big.textContent = fmt(sec);
        if (sub) sub.textContent = s.k === 'time' ? (sec <= 3 ? 'Almost done' : 'Keep going') : '';
        if (sec !== st.lastSec && !first) { st.lastSec = sec; if (sec <= 3 && sec > 0) { Snd.tick(); if (s.k !== 'time') speak(String(sec)); } if (s.k === 'time' && s.dur >= 30000 && sec === Math.round(s.dur / 2000)) speak('Halfway'); }
      }
      const doneMs = steps.slice(0, st.i).reduce((a, x) => a + x.dur, 0) + Math.min(e, s.dur);
      el2('cbar').style.width = (doneMs / totalMs * 100).toFixed(1) + '%';
      if (e >= s.dur && !st.pausedAt) {
        // Time that ran past this step (screen was off) carries into the next one, so the workout stays on time.
        advance(false, undefined, e - s.dur);
      }
    }
    function saveLogFrom() {
      // Read the "what you did" steppers for the last completed set before moving on.
      if (!lastRef) return;
      const box = scr.querySelector('.clog'); if (!box || box.dataset.ref !== `${lastRef.bi}:${lastRef.ii}:${lastRef.r}`) return;
      const k = lastRef.bi + ':' + lastRef.ii, cur0 = (done[k] || [])[lastRef.r]; if (!cur0) return;
      const eb = scr.querySelector('.effort .on');
      if (cur0.t != null) { cur0.t = val(box, 'lt'); }
      else { const wv = val(box, 'lw'); cur0.w = S.unit === 'lb' ? wv / KG_LB : wv; cur0.r = val(box, 'lr'); }
      if (eb) cur0.e = +eb.dataset.eff;
    }
    // how: 'done' (completed), 'skip' (skipped set) or nothing (timer ran out = completed as planned).
    function advance(manual, how, carry = 0) {
      const s = cur();
      saveLogFrom();
      if (s && s.ref && (s.k === 'reps' || s.k === 'time')) {
        if (how === 'skip') logSet(s.ref, 0, 0, undefined, { skipped: true });
        else if (s.k === 'reps') logSet(s.ref, s.it.w || 0, s.reps);
        else logSet(s.ref, s.it.w || 0, 0, undefined, { t: Math.round(how === 'done' ? Math.min(elapsed(), s.dur) / 1000 : s.dur / 1000) });
      }
      const was = steps[st.i];
      st.i++; st.t0 = Date.now() - Math.max(0, carry); st.paused = 0; st.lastRep = 0; st.lastSec = -1;
      restAlarm(null);
      if (st.i >= steps.length) return finish();
      persist();
      render(); if (carry < 1500) cue(cur());
      const nw = cur();
      if (nw.k === 'rest' && !nw.quick) restAlarm(nw.dur - Math.max(0, carry), nw.next);
      if (was && was.k === 'rest' && !was.quick && (nw.k === 'reps' || nw.k === 'time') && S.restFlash && carry < 1500) restFlash();
    }
    function back() { if (st.i === 0) { st.t0 = Date.now(); st.paused = 0; return render(); } st.i = Math.max(0, st.i - 1); st.t0 = Date.now(); st.paused = 0; st.lastRep = 0; render(); cue(cur()); }
    function togglePause() {
      if (st.pausedAt) { st.paused += Date.now() - st.pausedAt; st.pausedAt = 0; el2('cpp').innerHTML = ic('pause'); Awake.on(); }
      else { st.pausedAt = Date.now(); el2('cpp').innerHTML = ic('play'); persist(); }
      { const ph = $('.cstage .exph', scr); if (ph) ph.classList.toggle('paused', !!st.pausedAt); const cs = $('.cstage', scr); if (cs) { cs.classList.toggle('paused', !!st.pausedAt); const cp = $('.cpaused', cs); if (cp) cp.textContent = st.pausedAt ? 'Paused' : ''; } }
    }
    const timer = setInterval(() => update(false), 100);
    const close = () => { clearInterval(timer); unback(); scr.remove(); PL = null; Awake.off(); forget(); document.removeEventListener('visibilitychange', onVis); };
    const unback = pushBack(() => stop());
    async function stop() {
      if (!st.pausedAt) togglePause();
      saveLogFrom();
      const anyLogged = Object.values(done).some(a => a.some(x => x && !x.skipped && (x.r > 0 || x.t > 0)));
      const v = await confirmBox('End workout?', anyLogged ? 'Save what you did so far to your calendar? If you discard, the sets you logged are deleted.' : '', anyLogged ? [{ label: 'Save & finish', cls: 'primary', value: 'save' }, { label: 'Discard', cls: 'danger', value: 'drop' }, { label: 'Keep going', cls: 'ghost', value: null }] : [{ label: 'End', cls: 'danger', value: 'drop' }, { label: 'Keep going', cls: 'ghost', value: null }]);
      if (!v) return togglePause();
      if (v === 'save') return finish(true);
      restAlarm(null);
      close();
    }
    function finish(early) {
      clearInterval(timer); document.removeEventListener('visibilitychange', onVis); restAlarm(null);
      Snd.finish(); speak(early ? 'Workout saved' : 'Workout complete. Great job!');
      saveLogFrom();
      const exercises = [];
      // Strength sets keep weight and reps; timed sets keep seconds; skipped sets are counted but never as done.
      w.blocks.forEach((b, bi) => b.items.forEach((it, ii) => {
        const all = (done[bi + ':' + ii] || []).filter(Boolean);
        const sets = all.filter(x => !x.skipped && (x.r > 0 || x.t > 0)).map(x => x.t != null ? { t: x.t } : Object.assign({ w: Math.round((x.w || 0) * 10) / 10, r: x.r }, x.e != null ? { e: x.e } : {}));
        const skippedN = all.filter(x => x.skipped).length;
        if (sets.length || skippedN) exercises.push(Object.assign({ name: it.name, sets }, it.time ? { timed: true } : {}, skippedN ? { skipped: skippedN } : {}));
      }));
      const dur = Math.round((Date.now() - st.start) / 1000);
      const prs = [];
      exercises.forEach(ex => { if (!ex.sets.length) return; const s0 = exerciseStats(ex.name); const top = Math.max(...ex.sets.map(x => x.w || 0)); if (s0.sessions.length && top > s0.maxW && top > 0) prs.push(`${ex.name}: ${wOut(top)} ${wUnit()} (heaviest)`); });
      const entry = { id: uid(), date: dkey(new Date()), at: st.start, title: w.name, kind: 'gym', cat: 'Strength', dur, exercises: exercises.filter(x => x.sets.length || x.skipped), notes: '', feel: 0, color: w.color || S.accent, auto: true, prs, wk: w.id, pain: pain.size ? [...pain] : undefined };
      log.push(entry); setTimeout(() => celebratePRs(entry), 900);
      if (saveLog() === false) {
        // Storage is full: keep the session so nothing is lost, and say so instead of claiming success.
        log.pop(); persist();
        el2('cbody').innerHTML = `<div class="cdone"><div class="cdbig">⚠️</div><h2>Couldn't save yet</h2><p class="sub">Your phone storage looks full. Your sets are kept. Free some space, then tap Retry.</p><button class="btn primary" data-a="retry" style="margin-top:16px">Retry</button></div>`;
        scr.querySelector('.cctl').style.display = 'none';
        scr.addEventListener('click', e => { if (e.target.closest('[data-a="retry"]')) { scr.querySelector('.cctl').style.display = ''; finish(early); } }, { once: true });
        return;
      }
      forget();
      const sets = entry.exercises.reduce((a, x) => a + x.sets.length, 0), vol = entry.exercises.reduce((a, x) => a + x.sets.reduce((b, s) => b + (s.w || 0) * (s.r || 0), 0), 0);
      const skippedAll = entry.exercises.reduce((a, x) => a + (x.skipped || 0), 0);
      el2('cbody').innerHTML = `<div class="cdone"><div class="cdbig">💪</div><h2>${early ? 'Saved' : 'Workout complete'}</h2><p class="sub">${esc(w.name)} · ${fmtMins(dur)}</p>
        <div class="stats"><div class="stat"><div class="k">Sets done</div><div class="v">${sets}</div>${skippedAll ? `<div class="s">${skippedAll} skipped</div>` : ''}</div><div class="stat"><div class="k">Lifted</div><div class="v sm">${vol ? Math.round(S.unit === 'lb' ? vol * KG_LB : vol).toLocaleString() + ' ' + wUnit() : '—'}</div></div></div>
        ${typeof finishExtras === 'function' ? finishExtras(entry) : ''}
        ${prs.length ? `<div class="prs">🏆 <b>New personal record${prs.length > 1 ? 's' : ''}</b><br>${prs.map(esc).join('<br>')}</div>` : ''}
        <div class="sect" style="justify-content:center">How did it feel?</div><div class="feel">${FEEL.map((f, i) => `<button data-f="${i + 1}" aria-label="${f.t}">${f.e}</button>`).join('')}</div>
        <button class="btn primary" data-a="close" style="margin-top:16px">Done</button></div>`;
      scr.querySelector('.cctl').style.display = 'none'; el2('cbar').style.width = '100%';
      scr.addEventListener('click', e => { const f = e.target.closest('[data-f]'); if (f) { entry.feel = +f.dataset.f; saveLog(); $$('[data-f]', scr).forEach(x => x.classList.toggle('on', x === f)); } });
      if (typeof pushWidget === 'function') pushWidget();
    }
    // "This hurts": pause, remember it, and offer to skip the rest of this exercise.
    async function hurt() {
      const s = cur(); if (!s || !s.ref) return;
      if (!st.pausedAt) togglePause();
      pain.add(s.name); Moves.setPainful(s.name, true); persist();
      const v = await confirmBox(`Stop ${s.name}?`, 'Pain is a signal to stop, not push through. The app will swap this move out of future workouts and won\'t suggest heavier weight. If pain is sharp, spreads down the leg, or comes with numbness or weakness, stop and get it checked.', [{ label: 'Skip this exercise', cls: 'primary', value: 'skip' }, { label: 'Keep going lighter', cls: 'ghost', value: 'keep' }]);
      if (v === 'skip') {
        const key = s.ref.bi + ':' + s.ref.ii; skipped.add(key);
        for (let j = steps.length - 1; j > st.i; j--) if (steps[j].ref && steps[j].ref.bi + ':' + steps[j].ref.ii === key) steps.splice(j, 1);
        steps[st.i] = Object.assign({}, steps[st.i], { k: 'rest', dur: 3000, quick: true, label: 'Skipped', next: (steps[st.i + 1] || {}).name || (steps[st.i + 1] || {}).next || 'Finish', ref: null });
        togglePause(); render(); return;
      }
      render();
    }
    scr.addEventListener('click', e => {
      const ef = e.target.closest('[data-eff]'); if (ef) { $$('.effort [data-eff]', scr).forEach(x => x.classList.toggle('on', x === ef)); saveLogFrom(); persist(); return; }
      const b = e.target.closest('[data-a]'); if (!b) return;
      switch (b.dataset.a) {
        case 'x': return stop();
        case 'close': close(); if (currentTab === 'today' || currentTab === 'calendar') rerenderKeepScroll(); return;
        case 'pp': { togglePause(); const c = cur(); if (st.pausedAt) restAlarm(null); else if (c && c.k === 'rest' && !c.quick) restAlarm(c.dur - elapsed(), c.next); return; }
        case 'next': { const s = cur(); return advance(true, s && s.ref && (s.k === 'reps' || s.k === 'time') ? 'skip' : undefined); }
        case 'skip': return advance(true);
        case 'skipset': return advance(true, 'skip');
        case 'done': return advance(true, 'done');
        case 'prev': return back();
        case 'plus': { const s = cur(); s.dur += 15000; if (!s.quick) restAlarm(s.dur - elapsed(), s.next); return update(true); }
        case 'demo': { S.demo = S.demo === 'anim' ? 'photo' : 'anim'; saveSettings(); return render(); }
        case 'hurt': return hurt();
        case 'zoom3d': { st.big3d = !st.big3d; const cs = $('.cstage', scr); if (cs) cs.classList.toggle('z', st.big3d); b.setAttribute('aria-pressed', String(st.big3d)); b.setAttribute('aria-label', st.big3d ? 'Smaller 3D model' : 'Bigger 3D model'); break; }
        case 'busy': {
          const s = cur(); const isWork = s.k === 'reps' || s.k === 'time'; const from = isWork || s.k === 'ready' ? s.name : s.next; const it = isWork ? s.it : s.nextIt;
          const swapTo = to => {
            for (let j = st.i; j < steps.length; j++) { const x = steps[j]; if (x.name === from) x.name = to; if (x.next === from) x.next = to; if (x.it && x.it.name === from) x.it = Object.assign({}, x.it, { name: to }); if (x.nextIt && x.nextIt.name === from) x.nextIt = Object.assign({}, x.nextIt, { name: to }); }
            toast(`Switched to ${to} for the rest of this workout`); persist(); render();
          };
          if (it && it.backup) return swapTo(it.backup);
          return swapSheet(from, swapTo);
        }
        case 'pace': { const order = ['slow', 'normal', 'fast']; S.repSpeed = order[(order.indexOf(S.repSpeed || 'normal') + 1) % 3]; saveSettings(); toast(`Rep speed: ${S.repSpeed}`); return; }
      }
    });
    Awake.on();
    render();
    if (resume && resume.autoFinish) return finish(true);
    if (resume) { el2('cpp').innerHTML = ic('play'); toast('Workout restored. Tap play to continue.'); } else cue(cur());
  }
  // A guided workout that was still running when the app closed.
  const pendingSession = () => { const p = DB.get('coachsession', null); return p && p.w && Date.now() - (p.at || 0) < 12 * 3600e3 ? p : null; };
  async function offerResume() {
    const p = pendingSession(); if (!p || PL) return;
    const n = Object.values(p.done || {}).reduce((a, x) => a + (x || []).filter(y => y && y.r > 0).length, 0);
    const v = await confirmBox('Resume your workout?', `${p.w.name} · ${n} set${n === 1 ? '' : 's'} logged so far.`, [{ label: 'Resume workout', cls: 'primary', value: 'go' }, { label: 'Save what I did', cls: 'ghost', value: 'save' }, { label: 'Discard', cls: 'danger', value: 'drop' }]);
    if (v === 'go') return play(p.w, p);
    if (v === 'save') return play(p.w, Object.assign({}, p, { autoFinish: true }));
    if (v === 'drop') DB.del('coachsession');
  }

  return {
    scanPlan: () => (window.exdbReady || Promise.resolve()).then(() => PlanScan.open()), _parsePlan: l => PlanScan.parse(l),
    byId: findW, estSec, listHtml, handleList, openDetail, openBuilder, play, importSheet, templates: tpls, decode, encode, get mine() { return mine; },
    set mine(v) { mine = Array.isArray(v) ? v : []; saveMine(); }, buildSteps, _suggest: suggest, history, hasHistory, pendingSession, offerResume,
  };
})();
