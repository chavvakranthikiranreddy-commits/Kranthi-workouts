/* Vyora 9 · Money + Life home.
   One screen with what matters today: safe to spend, how the month is going, today's agenda,
   habits, bills due this week, recent spends and quick add. Everything comes from Money and Life;
   nothing here stores data of its own. */
'use strict';
const Vy = (() => {
  const rupee = n => '₹' + Math.round(Math.abs(n || 0)).toLocaleString('en-IN');
  const greet = h => h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const dayName = d => d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' });
  // Start of this week, following Profile → Calendar → Week starts on.
  const weekStart = () => { const d = new Date(); d.setHours(0, 0, 0, 0); const ws = S.weekStart === 1 ? 1 : 0; d.setDate(d.getDate() - ((d.getDay() - ws + 7) % 7)); return d; };
  const rel = k => { const t = dkey(new Date()), y = dkey(addDays(new Date(), -1)); return k === t ? 'Today' : k === y ? 'Yesterday' : parseKey(k).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); };

  function moneyHero() {
    if (!modOn('money')) return '';
    if (!Money.isSetup()) return `<section class="vhero setup" aria-label="Money">
        <span class="vhlab">Money</span><h2>Know what you can spend each day</h2>
        <p>Set your salary day and monthly budget. Takes a minute.</p>
        <div class="vhbtns"><button class="vhgo" data-v="msetup">${ic('wallet')}Set up Money</button></div></section>`;
    if (Money.isLocked() || Money.isSealed()) return `<section class="vhero" aria-label="Money is locked">
        <span class="vhlab">Money</span><h2>Money is locked</h2><p>Unlock to see today's safe-to-spend and your month.</p>
        <div class="vhbtns"><button class="vhgo" data-v="munlock">${ic('lock')}Unlock</button></div></section>`;
    const st = Money.stats();
    const safe = Math.max(0, st.safe - st.spentToday);
    const usedPct = st.budget > 0 ? Math.min(100, Math.round(st.total / st.budget * 100)) : 0;
    const pacePct = st.totalDays ? Math.round(st.elapsed / st.totalDays * 100) : 0;
    const over = st.total > st.pace;
    return `<section class="vhero" aria-label="Money today">
        <span class="vhlab">Safe to spend today</span>
        <b class="vhbig">${rupee(safe)}</b>
        <p>${st.left >= 0 ? `${rupee(st.left)} left of ${rupee(st.budget)}` : `${rupee(-st.left)} over your ${rupee(st.budget)} budget`} · ${st.daysLeft} day${st.daysLeft === 1 ? '' : 's'} to payday</p>
        <div class="vbar" role="img" aria-label="Spent ${usedPct}% of the month's budget; ${pacePct}% of the month has passed">
          <i style="width:${usedPct}%"></i><em style="left:${pacePct}%" aria-hidden="true"></em></div>
        <small class="vbarlab">${usedPct}% spent · ${over ? `ahead of pace by ${rupee(st.total - st.pace)}` : 'on pace'}</small>
        <div class="vhbtns"><button class="vhgo" data-v="expense">${ic('plus')}Add expense</button><button class="vhgh" data-v="scan">${ic('scan') || ic('camera')}Scan &amp; pay</button></div>
      </section>`;
  }

  function statsRow() {
    const m = modOn('money') && Money.isSetup() && !Money.isLocked() && !Money.isSealed();
    const st = m ? Money.stats() : null;
    const wk = m ? Money.weekSpend(weekStart()) : null;
    const bills = m ? (Money.billsDue(7) || []) : [];
    const hab = modOn('life') && Life.habitsInfo ? Life.habitsInfo() : { done: 0, total: 0 };
    const tasks = modOn('life') ? Life.rawData.tasks.filter(t => !t.done && t.due && t.due <= dkey(new Date())).length : 0;
    const cell = (icn, v, lab, a) => `<button class="vstat" data-v="${a}">${ic(icn)}<b>${v}</b><small>${lab}</small></button>`;
    return `<div class="vstats">
      ${m ? cell('wallet', rupee(st.spentToday), 'Spent today', 'txns') : ''}
      ${m ? cell('chart', rupee(wk ? wk.spent : 0), 'This week', 'insights') : ''}
      ${m ? cell('bell', bills.length, `Bill${bills.length === 1 ? '' : 's'} due`, 'bills') : ''}
      ${modOn('life') ? cell('check', tasks, `Task${tasks === 1 ? '' : 's'} today`, 'tasks') : ''}
      ${modOn('life') && hab.total && !m ? cell('leaf', `${hab.done}/${hab.total}`, 'Habits today', 'habits') : ''}
    </div>`;
  }

  function billsCard() {
    if (!modOn('money') || !Money.isSetup()) return '';
    const bills = Money.billsDue(7) || []; if (!bills.length) return '';
    const t0 = new Date(); t0.setHours(0, 0, 0, 0);
    return `<div class="vsect"><h2>Bills this week</h2><button class="linkbtn" data-v="billsall">All bills</button></div>
      <div class="vlist">${bills.slice(0, 4).map(b => { const d = Math.round((b.due - t0) / 864e5);
        return `<div class="vrow"><span class="vic bill" aria-hidden="true">${ic('bell')}</span><span class="vtx"><b>${esc(b.name)}</b><small class="${b.overdue ? 'neg' : ''}">${b.overdue ? 'Overdue' : d === 0 ? 'Due today' : d === 1 ? 'Due tomorrow' : `Due in ${d} days`}</small></span>
          <span class="vamt">${rupee(b.amount)}</span><button class="btn sm" data-paybill="${b.id}|${dkey(b.due)}">Mark paid</button></div>`; }).join('')}</div>`;
  }

  function recentCard() {
    if (!modOn('money') || !Money.isSetup()) return '';
    const r = Money.recent(4); if (!r.length) return '';
    return `<div class="vsect"><h2>Recent spends</h2><button class="linkbtn" data-v="txns">See all</button></div>
      <div class="vlist">${r.map(t => `<button class="vrow" data-vtx="${t.id}"><span class="vic ${t.income ? 'in' : ''}" aria-hidden="true">${esc((t.title || '?').trim().charAt(0).toUpperCase())}</span>
        <span class="vtx"><b>${esc(t.title)}</b><small>${esc(t.cat)} · ${rel(t.date)}</small></span><span class="vamt ${t.income ? 'pos' : ''}">${t.income ? '+' : '−'}${rupee(t.amount)}</span></button>`).join('')}</div>`;
  }

  function home() {
    const now = new Date();
    const agenda = modOn('life') && Life.agendaHtml ? Life.agendaHtml(6) : '';
    const ds = S.lastBackup ? Math.floor((Date.now() - S.lastBackup) / 864e5) : null;
    const needBackup = ds === null ? (Life.rawData.notes.length >= 3 || (Money.isSetup() && !Money.isLocked() && Money.recent(5).length >= 5)) : ds >= 7;
    view.innerHTML = `<div class="page vhome">
      <div class="vhead"><span>${greet(now.getHours())}${S.name ? ', ' + esc(S.name) : ''}</span><h1>${esc(dayName(now))}</h1></div>
      ${moneyHero()}
      ${statsRow()}
      ${modOn('life') ? `<div class="vsect"><h2>Today</h2><button class="linkbtn" data-v="addrem">+ Reminder</button></div>
      <div class="vcard vagenda">${agenda || `<div class="vempty"><b>Nothing scheduled today</b><span>Reminders, tasks, medicines and bills due today show up here.</span><button class="btn sm" data-v="addtask">${ic('plus')}Add a task</button></div>`}</div>
      <div class="vhab">${Life.habitsHtml ? Life.habitsHtml() : ''}</div>` : ''}
      ${billsCard()}
      ${recentCard()}
      <div class="vsect"><h2>Quick add</h2></div>
      <div class="vquick">
        ${modOn('money') ? `<button data-v="expense"><span>${ic('wallet')}</span><b>Expense</b></button>` : ''}
        ${modOn('life') ? `<button data-v="addtask"><span>${ic('check')}</span><b>Task</b></button>
        <button data-v="addnote"><span>${ic('edit')}</span><b>Note</b></button>
        <button data-v="addrem"><span>${ic('bell')}</span><b>Reminder</b></button>` : ''}
      </div>
      ${needBackup ? `<button class="nudge" data-v="backup">${ic('download')}<span><b>${ds === null ? 'Back up your data' : `Last backup ${ds} days ago`}</b> Save a copy to Google Drive or WhatsApp in one tap.</span></button>` : ''}
      ${modOn('life') && Life.nightReviewHtml ? Life.nightReviewHtml() : ''}
    </div>`;
    try { pushTodayWidget(); } catch (e) { /* ignore */ }
  }

  // One click handler for Home (added once).
  view.addEventListener('click', async e => {
    if (currentTab !== 'home' || !VY) return;
    if (Life.nightReviewClick && Life.nightReviewClick(e)) return;
    const pb = e.target.closest('[data-paybill]');
    const life = e.target.closest('.vagenda, .vhab');
    if (life || pb) { await Life.handleClick(e); setTimeout(() => { if (currentTab === 'home' && !$('#layer > .screen')) rerenderKeepScroll(); }, 200); return; }
    const tx = e.target.closest('[data-vtx]'); if (tx) { if (await Money.openMoney('txns')) Money.editTx(tx.dataset.vtx); return; }
    const b = e.target.closest('[data-v]'); if (!b) return;
    switch (b.dataset.v) {
      case 'msetup': case 'munlock': return Money.openMoney('home');
      case 'expense': return Money.quickAdd();
      case 'scan': return Money.scanPay();
      case 'txns': return Money.openMoney('txns');
      case 'insights': return Money.openMoney('insights');
      case 'bills': case 'billsall': return Money.openMoney('budget');
      case 'tasks': return Life.openTasks ? Life.openTasks('todo') : go('l-tasks');
      case 'habits': return Life.openTasks ? Life.openTasks('habits') : go('l-tasks');
      case 'addrem': return Life.openAdd('reminder');
      case 'addtask': return Life.openAdd('task');
      case 'addnote': return Life.openAdd('note');
      case 'backup': return exportBackup();
    }
  });

  return { home };
})();
