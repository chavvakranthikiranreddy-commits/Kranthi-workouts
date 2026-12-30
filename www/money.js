/* Vyora: money tracker.
   Salary-day budget cycles, needs / wants / savings, safe-to-spend, 50/30/20 targets, income,
   recurring bills with reminders, and payment screenshots read on the phone.
   Uses helpers from app.js ($, $$, el, esc, ic, sheet, menu, toast, confirmBox, DB, S, P, isNative ...). */
'use strict';

const Money = (() => {
  const GROUPS = {
    needs: { name: 'Needs', color: '#4F86F7', d: 'Rent, groceries, bills, travel, EMIs' },
    wants: { name: 'Wants', color: '#D9781C', d: 'Eating out, shopping, fun' },
    savings: { name: 'Savings', color: '#C04BD6', d: 'SIPs, FDs, emergency fund' },
  };
  const GKEYS = ['needs', 'wants', 'savings'];
  const DEFAULT_CATS = [
    ['rent', 'Rent & housing', 'needs', '🏠'], ['groceries', 'Groceries', 'needs', '🛒'], ['bills', 'Bills & recharge', 'needs', '💡'],
    ['transport', 'Transport & fuel', 'needs', '⛽'], ['health', 'Health & medicine', 'needs', '💊'], ['emi', 'EMI & loans', 'needs', '🏦'],
    ['insurance', 'Insurance', 'needs', '🛡️'], ['education', 'Education', 'needs', '📚'],
    ['food', 'Food & dining', 'wants', '🍔'], ['shopping', 'Shopping', 'wants', '🛍️'], ['fun', 'Entertainment', 'wants', '🎬'],
    ['travel', 'Travel', 'wants', '✈️'], ['fitness', 'Fitness', 'wants', '🏋️'], ['personal', 'Personal care', 'wants', '💇'],
    ['gifts', 'Gifts & family', 'wants', '🎁'], ['other', 'Other', 'wants', '📦'],
    ['invest', 'Investments & SIP', 'savings', '📈'], ['save', 'Savings & FD', 'savings', '💰'], ['emergency', 'Emergency fund', 'savings', '🛟'],
  ].map(([id, name, group, icon]) => ({ id, name, group, icon }));
  // 7.7: line icons for the built-in categories (same style as the rest of the app). Your own categories keep their emoji.
  const CAT_ICON = {"rent":"M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6","groceries":"M3 4h2l2.4 11h11L21 8H6.2M9 20.5h.01M18 20.5h.01","bills":"M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z","transport":"M5 16v-5l2-5h10l2 5v5M3 16h18M5 11h14M7 19.5h.01M17 19.5h.01","health":"M10.5 3.5a5 5 0 0 1 7 7l-7 7a5 5 0 0 1-7-7zM7 7l10 10","emi":"M3 10l9-6 9 6M5 10v8M9.7 10v8M14.3 10v8M19 10v8M3 20h18","insurance":"M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4","education":"M4 19V5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2 2 2 0 0 0 2 2h14","food":"M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 0-3 2-3 5s1 4 3 4v9","shopping":"M6 7h12l1 14H5zM9 7a3 3 0 0 1 6 0","fun":"M4 9h16v11H4zM4 9l2.5-5h13L17 9M9 4l-2.5 5M14.5 4L12 9","travel":"M22 2L11 13M22 2l-7 20-4-9-9-4z","fitness":"M6 6v12M18 6v12M3 9v6M21 9v6M6 12h12","personal":"M6 4.5h.01M6 19.5h.01M8 6l12 12M8 18L20 6M6 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6 17a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z","gifts":"M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7c-1.5-3-5-3.5-5-1s3 1 5 1zM12 7c1.5-3 5-3.5 5-1s-3 1-5 1z","other":"M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10","invest":"M3 17l6-6 4 4 8-8M15 7h6v6","save":"M7 5h10M7 9.5h10M7 5h3.5a4.5 4.5 0 0 1 0 9H7l8 6","emergency":"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6","salary":"M3 8h18v12H3zM8 8V5h8v3M3 13h18","business":"M4 5h16v11H4zM2 19h20","refund":"M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3","oincome":"M12 5v14M5 12h14"};
  const cIcon = c => c && CAT_ICON[c.id] ? `<svg class="cico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${CAT_ICON[c.id]}"/></svg>` : `<span class="cemo">${(c && c.icon) || '•'}</span>`;
  const INCOME_CATS = [
    { id: 'salary', name: 'Salary', icon: '💼' }, { id: 'business', name: 'Business & freelance', icon: '💻' },
    { id: 'refund', name: 'Refund & cashback', icon: '↩️' }, { id: 'oincome', name: 'Other income', icon: '➕' },
  ];
  // Payee words that point to a category. Your own choices always win over these.
  const KEYWORDS = {
    groceries: ['innovative retail', 'super market', 'supermart', 'chicken', 'mutton', 'meat', 'fish', 'egg', 'coconut', 'provision', 'general store', 'zepto', 'blinkit', 'bigbasket', 'instamart', 'dmart', 'jiomart', 'grocer', 'kirana', 'supermarket', 'more retail', 'ratnadeep', 'milk', 'dairy', 'vegetable', 'fruits', 'country delight', 'swiggy instamart'],
    food: ['swiggy', 'zomato', 'eatsure', 'eatclub', 'domino', 'pizza', 'mcdonald', 'kfc', 'burger', 'starbucks', 'cafe', 'coffee', 'restaurant', 'hotel', 'bakery', 'chai', 'biryani', 'magicpin', 'leankafe', 'swish', 'jilebi', 'tiffin', 'tea', 'bake', 'juice', 'sweets', 'dhaba', 'canteen', 'mess', 'tiffin', 'darshini'],
    transport: ['uber', 'ola', 'rapido', 'metro', 'bmtc', 'irctc', 'redbus', 'petrol', 'fuel', 'hpcl', 'iocl', 'indianoil', 'bharat petroleum', 'bpcl', 'shell', 'fastag', 'parking', 'namma yatri'],
    bills: ['airtel', 'jio', 'vodafone', 'vi ', 'bsnl', 'bescom', 'electricity', 'power', 'water', 'gas', 'broadband', 'act fibernet', 'hathway', 'tata play', 'dth', 'recharge', 'postpaid', 'prepaid', 'bill', 'apspdcl', 'tsspdcl', 'apepdcl', 'tgspdcl', 'hostinger', 'godaddy', 'adobe', 'canva', 'google workspace', 'icloud', 'google one', 'chatgpt', 'openai'],
    shopping: ['amazon', 'flipkart', 'myntra', 'ajio', 'meesho', 'nykaa', 'tata cliq', 'croma', 'reliance digital', 'decathlon', 'ikea', 'lenskart', 'zara', 'h&m', 'westside', 'mall'],
    fun: ['netflix', 'spotify', 'hotstar', 'jiohotstar', 'prime video', 'youtube', 'bookmyshow', 'pvr', 'inox', 'sony liv', 'zee5', 'gaming', 'steam', 'playstation'],
    health: ['apollo', 'pharmeasy', '1mg', 'netmeds', 'medplus', 'pharmacy', 'chemist', 'medical', 'hospital', 'clinic', 'diagnostic', 'lab', 'physio', 'dental', 'fixyoufit'],
    rent: ['rent', 'landlord', 'society', 'maintenance', 'nobroker', 'pg ', 'hostel'],
    emi: ['emi', 'loan', 'bajaj finance', 'home credit', 'credit card', 'cred', 'repayment', 'lending'],
    insurance: ['insurance', 'lic', 'policybazaar', 'acko', 'digit', 'star health', 'hdfc ergo', 'icici lombard'],
    invest: ['icici securities', 'hdfc securities', 'zerodha', 'groww', 'upstox', 'coin', 'kuvera', 'mutual fund', 'sip', 'nps', 'ppf', 'smallcase', 'angel one', 'indmoney', 'stocks'],
    save: ['fixed deposit', 'recurring deposit', ' fd', ' rd', 'savings'],
    fitness: ['gym', 'cult', 'fitness', 'kaizen', 'protein', 'muscleblaze', 'healthkart', 'yoga'],
    education: ['school', 'college', 'course', 'udemy', 'coursera', 'tuition', 'fees', 'books'],
    travel: ['makemytrip', 'goibibo', 'cleartrip', 'indigo', 'air india', 'vistara', 'akasa', 'oyo', 'airbnb', 'booking.com', 'agoda', 'yatra'],
    gifts: ['ketto', 'donation', 'temple', 'charity', 'milaap'],
    personal: ['salon', 'spa', 'barber', 'urban company', 'grooming', 'parlour', 'hair', 'beauty', 'unisex'],
  };
  const SPLITS = [[50, 30, 20], [60, 25, 15], [60, 20, 20], [70, 20, 10]];

  const fresh = () => ({ setup: false, cycleDay: 1, budget: 40000, budgets: {}, split: { needs: 50, wants: 30, savings: 20 }, cats: DEFAULT_CATS.map(c => ({ ...c })), txns: [], rules: {}, bills: [], lockOn: false, pin: null, remindTime: '09:00',
    accounts: [], transfers: [], goals: [], limits: {}, alerted: {}, people: [], settles: [], lastReport: null, lastAcc: null, alertsOn: true });
  /* Money can be stored encrypted (Android Keystore key, see VaultPlugin). While it is sealed, only the lock
     settings are readable and nothing is ever written over the encrypted copy. */
  const RAW = DB.get('money', {});
  let LK = Object.assign({ fails: 0, until: 0 }, DB.get('moneylock', {}));
  let sealed = !!(RAW && RAW.enc && RAW.blob);
  let M = sealed ? Object.assign(fresh(), { setup: true, lockOn: true, pin: LK.pin || null, enc: true }) : Object.assign(fresh(), RAW);
  if (!M.period) M.period = 'month'; // 6.2: every month starts from ₹0 on the 1st
  // 7.0: salary can change every month (leaves, bonus). The salary you enter for a month becomes that month's money.
  if (M.salaryMode == null) M.salaryMode = true;
  if (!M.salaries) M.salaries = {};
  const saveLock = () => DB.set('moneylock', LK);
  let saving = Promise.resolve();
  // Keep each month's salary in step with its income entries (edited or deleted from Transactions).
  function syncSalaries() {
    if (!M.salaries) return;
    const byId = new Map(M.txns.map(t => [t.id, t]));
    Object.keys(M.salaries).forEach(k => {
      const x = M.salaries[k];
      if (x.tx) { const t = byId.get(x.tx); if (!t) { delete x.tx; delete x.amount; } else x.amount = t.amount; }
      x.extra = (x.extra || []).filter(e => byId.has(e.tx)).map(e => ({ amount: byId.get(e.tx).amount, tx: e.tx }));
      if (x.amount == null && !x.extra.length) delete M.salaries[k];
      else if (x.amount == null) x.amount = M.budgets[k] != null ? M.budgets[k] : M.budget;
    });
  }
  const save = () => {
    if (!sealed) syncSalaries();
    if (sealed) return saving; // never overwrite encrypted data with the empty placeholder
    LK.lockOn = M.lockOn; LK.pin = M.pin; LK.enc = !!M.enc; saveLock();
    if (M.enc && P.Vault) {
      const snap = JSON.stringify(M);
      saving = saving.then(async () => { try { const r = await P.Vault.encrypt({ text: snap }); DB.set('money', { enc: 1, blob: r.data, at: Date.now() }); } catch (e) { toast('Could not save Money securely. Try again.'); } });
      return saving;
    }
    DB.set('money', M); return saving;
  };
  async function unseal() {
    if (!sealed) return true;
    try {
      const r = await P.Vault.decrypt({ data: DB.get('money', {}).blob });
      M = Object.assign(fresh(), JSON.parse(r.text)); sealed = false; return true;
    } catch (e) {
      await confirmBox('Money data can\'t be opened', 'The encrypted Money data on this phone can\'t be read (this can happen after moving to a new phone). Restore it from a Vyora backup in Settings. Your workouts and Life data are not affected.', [{ label: 'OK', cls: 'primary', value: 1 }]);
      return false;
    }
  }
  // Locking again wipes the decrypted copy from memory once pending saves finish.
  async function reseal() { if (!M.enc || !P.Vault || sealed) return; await saving; sealed = true; M = Object.assign(fresh(), { setup: true, lockOn: true, pin: M.pin, enc: true }); }
  let unlocked = false;
  let lastHidden = 0;
  let mTab = 'home';
  let txFilter = 'all', txQuery = '', mOff = 0; // mOff: which month you're looking at (0 = this month, -1 = last month…)

  /* ---------- formatting ---------- */
  const inr = (n, { sign = false, dec = false, raw = false } = {}) => {
    if (M.hide && !raw) return '₹••••'; // amounts hidden (eye button on the Money overview)
    const v = Math.abs(Math.round((n || 0) * (dec ? 100 : 1)) / (dec ? 100 : 1));
    const s = v.toLocaleString('en-IN', { maximumFractionDigits: dec ? 2 : 0 });
    return (n < 0 ? '−' : sign ? '+' : '') + '₹' + s;
  };
  const num = v => { const n = parseFloat(String(v || '').replace(/[,₹\s]/g, '')); return isNaN(n) ? null : n; };
  const cat = id => M.cats.find(c => c.id === id) || INCOME_CATS.find(c => c.id === id) || { id, name: 'Other', icon: '📦', group: 'wants' };
  const isIncome = t => t.type === 'income';
  // Your share of an expense. A split bill only counts your part against the budget.
  const own = t => (t.split ? t.split.mine : t.amount);
  const dlabel = k => { const d = parseKey(k); const t = today0(); const diff = Math.round((t - d) / 864e5); return diff === 0 ? 'Today' : diff === 1 ? 'Yesterday' : d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }); };
  const short = d => d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

  /* ---------- cycles (salary day to the day before the next one) ---------- */
  const dim = (y, m) => new Date(y, m + 1, 0).getDate();
  // Calendar months (1st to last day) unless you chose salary-day cycles in Money settings.
  const pDay = () => (M.period === 'salary' ? M.cycleDay : 1);
  const isMonthly = () => M.period !== 'salary';
  const periodName = s0 => (isMonthly() ? s0.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : `${short(s0)} – ${short(cycleEnd(s0))}`);
  const pWord = () => (isMonthly() ? 'month' : 'cycle');
  function monthBar(st0) {
    return `<div class="monthbar"><button data-mo="-1" aria-label="Previous ${pWord()}">${ic('chevL')}</button><div class="mbt"><b>${esc(periodName(st0))}</b>${mOff < 0 ? `<button class="linkbtn" data-mo="0">Back to this ${pWord()}</button>` : `<small>This ${pWord()}</small>`}</div><button data-mo="1" aria-label="Next ${pWord()}" ${mOff >= 0 ? 'disabled' : ''}>${ic('chevR')}</button></div>`;
  }
  function cycleStart(date, offset = 0) {
    const d = new Date(date); d.setHours(0, 0, 0, 0);
    let y = d.getFullYear(), m = d.getMonth();
    let s = new Date(y, m, Math.min(pDay(), dim(y, m)));
    if (d < s) { m -= 1; s = new Date(y, m, Math.min(pDay(), dim(y, m))); }
    if (offset) { const yy = s.getFullYear(), mm = s.getMonth() + offset; s = new Date(yy, mm, Math.min(pDay(), dim(yy + Math.floor(mm / 12), ((mm % 12) + 12) % 12))); }
    return s;
  }
  function cycleEnd(start) {
    const y = start.getFullYear(), m = start.getMonth() + 1;
    const n = new Date(y, m, Math.min(pDay(), dim(y + Math.floor(m / 12), m % 12)));
    return addDays(n, -1);
  }
  // A month's money: the salary entered for it (plus extra money added), else a one-off budget, else the usual amount.
  const salaryFor = start => { const x = M.salaries && M.salaries[dkey(start)]; return x ? (x.amount || 0) + (x.extra || []).reduce((a, e) => a + (e.amount || 0), 0) : null; };
  const budgetFor = start => (M.salaryMode && salaryFor(start) != null ? salaryFor(start) : M.budgets[dkey(start)] != null ? M.budgets[dkey(start)] : M.budget);
  const lastSalary = () => { const ks = Object.keys(M.salaries || {}).sort(); return ks.length ? M.salaries[ks[ks.length - 1]].amount : M.budget; };
  // Enter this month's salary. It is also saved as an income entry so reports stay right.
  function salarySheet(off = mOff) {
    const st0 = cycleStart(new Date(), off), key = dkey(st0), cur = M.salaries[key];
    const s = sheet(`<h2>Salary for ${esc(periodName(st0))}</h2><p class="sub">Enter what you actually received this ${pWord()} (after leave deductions). Every expense this ${pWord()} is taken from it.</p>
      <label class="flabel" for="salv">Salary received</label><div class="amt"><span>₹</span><input id="salv" inputmode="decimal" placeholder="${Math.round(expectedSalary(st0) || lastSalary() || 0)}" value="${cur ? cur.amount : (expectedSalary(st0) || '')}" aria-describedby="salerr"></div><span class="ferr" id="salerr" hidden></span>
      <p class="hint">${expectedSalary(st0) ? `Expected after leaves: ${inr(expectedSalary(st0))}. ` : ''}Last ${pWord()}: ${inr(lastSalary() || 0)}. Got a bonus or other money? Use "Add more money" after saving.</p>
      <div class="btns ${cur ? 'two' : ''}">${cur ? '<button class="btn" data-a="clear">Use usual amount</button>' : ''}<button class="btn primary" data-a="ok">Save salary</button></div>`);
    const inp = $('#salv', s.el), err = $('#salerr', s.el);
    const bad = m => { err.textContent = m; err.hidden = !m; inp.closest('.amt').classList.toggle('invalid', !!m); };
    inp.addEventListener('blur', () => { const v = num(inp.value); bad(inp.value.trim() && !(v > 0) ? 'Enter an amount above ₹0, like 42000.' : ''); });
    inp.addEventListener('input', () => bad(''));
    setTimeout(() => inp.focus(), 250);
    s.el.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'clear') { if (cur && cur.tx) M.txns = M.txns.filter(t => t.id !== cur.tx); delete M.salaries[key]; save(); s.close(); refresh(); toast(`${periodName(st0)} uses your usual ${inr(M.budget)}`); return; }
      const v = Math.round(num(inp.value) * 100) / 100; if (!(v > 0)) { bad('Enter the salary you received, like 42000.'); inp.focus(); return; }
      const end = cycleEnd(st0), today = new Date(); const dt = today >= st0 && today <= addDays(end, 1) ? today : st0;
      let t = cur && cur.tx ? M.txns.find(x => x.id === cur.tx) : null;
      if (!t) { t = { id: uid(), type: 'income', catId: 'salary', payee: 'Salary', note: `Salary for ${periodName(st0)}`, date: dkey(dt), at: Date.now(), src: 'salary', acc: pickAcc({}) }; M.txns.push(t); }
      t.amount = v; t.salaryFor = key;
      M.salaries[key] = Object.assign({}, cur || {}, { amount: v, tx: t.id });
      save(); s.close(); refresh(); toast(`${periodName(st0)}: ${inr(budgetFor(st0))} to spend from`);
    });
  }
  // Extra money for the month (bonus, refund of leave, side income) that should also be spendable.
  function extraMoneySheet(off = mOff) {
    const st0 = cycleStart(new Date(), off), key = dkey(st0);
    amountSheet(`Add money to ${periodName(st0)}`, null, v => {
      const t = { id: uid(), type: 'income', catId: 'oincome', payee: 'Extra money', note: `Added to ${periodName(st0)}`, date: dkey(new Date() >= st0 && new Date() <= cycleEnd(st0) ? new Date() : st0), at: Date.now(), src: 'salary', acc: pickAcc({}), amount: v, salaryFor: key };
      M.txns.push(t);
      const cur = M.salaries[key] || { amount: M.budgets[key] != null ? M.budgets[key] : M.budget };
      cur.extra = (cur.extra || []).concat({ amount: v, tx: t.id }); M.salaries[key] = cur;
      save(); refresh(); toast(`Added ${inr(v)}. ${periodName(st0)} now has ${inr(budgetFor(st0))}.`);
    }, 'Bonus, leave encashment, gift… it is added to this month\'s money.');
  }
  const inCycle = (t, s, e) => { const d = parseKey(t.date); return d >= s && d <= e; };

  function stats(offset = 0) {
    const s = cycleStart(new Date(), offset), e = cycleEnd(s);
    const tx = M.txns.filter(t => inCycle(t, s, e));
    const spent = { needs: 0, wants: 0, savings: 0 };
    let income = 0;
    tx.forEach(t => { if (isIncome(t)) income += t.amount; else spent[cat(t.catId).group || 'wants'] += own(t); });
    const total = spent.needs + spent.wants + spent.savings;
    const budget = budgetFor(s);
    const left = budget - total;
    const t0 = today0();
    const totalDays = Math.round((e - s) / 864e5) + 1;
    const current = offset === 0;
    const daysLeft = current ? Math.max(1, Math.round((e - t0) / 864e5) + 1) : 0;
    const elapsed = current ? totalDays - daysLeft + 1 : totalDays;
    const target = g => budget * (M.split[g] || 0) / 100;
    const savingsLeft = Math.max(0, target('savings') - spent.savings);
    // Money still promised this cycle: unpaid bills due from today to the cycle end, plus the savings goal.
    const upcoming = current ? upcomingBills(t0, e).filter(b => !b.paid) : [];
    const billNW = upcoming.filter(b => cat(b.bill.catId).group !== 'savings').reduce((a, b) => a + b.bill.amount, 0);
    const billSav = upcoming.filter(b => cat(b.bill.catId).group === 'savings').reduce((a, b) => a + b.bill.amount, 0);
    const reserve = billNW + Math.max(savingsLeft, billSav);
    const safe = current ? Math.max(0, left - reserve) / daysLeft : 0;
    const pace = budget * elapsed / totalDays;
    const todayKey = dkey(t0);
    const spentToday = tx.filter(t => !isIncome(t) && t.date === todayKey && cat(t.catId).group !== 'savings').reduce((a, t) => a + own(t), 0);
    return { s, e, tx, spent, total, income, budget, left, totalDays, daysLeft, elapsed, target, savingsLeft, reserve, billNW, safe, pace, spentToday, current };
  }

  /* ---------- bills ---------- */
  function dueIn(bill, y, m) { return new Date(y, m, Math.min(bill.day, dim(y, m))); }
  const periodKey = (bill, due) => bill.freq === 'yearly' ? String(due.getFullYear()) : `${due.getFullYear()}-${pad(due.getMonth() + 1)}`;
  function occurrences(bill, from, to) {
    const out = [];
    let y = from.getFullYear(), m = from.getMonth();
    for (let i = 0; i < 26; i++) {
      const mm = m + i; const yy = y + Math.floor(mm / 12); const mo = mm % 12;
      if (bill.freq === 'yearly' && mo !== (bill.month || 0)) continue;
      const due = dueIn(bill, yy, mo);
      if (due > to) break;
      if (due >= from) out.push(due);
    }
    return out;
  }
  function upcomingBills(from, to) {
    const out = [];
    M.bills.forEach(bill => occurrences(bill, from, to).forEach(due => out.push({ bill, due, paid: !!(bill.paid || {})[periodKey(bill, due)] })));
    return out.sort((a, b) => a.due - b.due);
  }
  function nextDue(bill) {
    const t0 = today0();
    // Overdue and unpaid from the last 40 days first, then the next one.
    // Dates before the bill was added never count as overdue.
    const since = bill.created ? new Date(new Date(bill.created).setHours(0, 0, 0, 0)) : t0;
    const past = occurrences(bill, addDays(t0, -40) < since ? since : addDays(t0, -40), addDays(t0, -1)).filter(d => !(bill.paid || {})[periodKey(bill, d)]);
    if (past.length) return { due: past[past.length - 1], overdue: true };
    const fut = occurrences(bill, t0, addDays(t0, 400)).find(d => !(bill.paid || {})[periodKey(bill, d)]);
    return fut ? { due: fut, overdue: false } : null;
  }
  function markPaid(bill, due, txnId) {
    bill.paid = bill.paid || {};
    let id = txnId;
    if (!id) {
      const t = { id: uid(), type: 'expense', amount: bill.amount, catId: bill.catId, payee: bill.name, note: 'Bill', date: dkey(new Date()), at: Date.now(), src: 'bill', acc: pickAcc({}) };
      M.txns.push(t); id = t.id;
    }
    bill.paid[periodKey(bill, due)] = id;
    save(); scheduleBillReminders(); if (!txnId) checkAlerts();
  }
  async function scheduleBillReminders() {
    if (!P.LocalNotifications || sealed) return;
    const ids = [{ id: 700 }]; for (let i = 0; i < 60; i++) ids.push({ id: 600 + i });
    try { await P.LocalNotifications.cancel({ notifications: ids }); } catch (e) { /* ignore */ }
    const [hh, mi] = (M.remindTime || '09:00').split(':').map(Number);
    const list = [];
    M.bills.forEach((bill, i) => {
      if (bill.remind === false || i >= 60) return;
      const nd = nextDue(bill); if (!nd || nd.overdue) return;
      let at = addDays(nd.due, -1); at.setHours(hh, mi, 0, 0);
      let when = 'tomorrow';
      if (at <= new Date()) { at = new Date(nd.due); at.setHours(hh, mi, 0, 0); when = 'today'; }
      if (at <= new Date()) return;
      list.push({ id: 600 + i, title: S.notifDetails ? `${bill.name} due ${when}` : `A bill is due ${when}`, body: S.notifDetails ? `${inr(bill.amount)} · open Vyora to mark it paid` : 'Open Vyora to see the details', channelId: 'kw_private', schedule: { at, allowWhileIdle: true }, isExactNotification: false, smallIcon: 'ic_stat_kw', iconColor: S.accent });
    });
    if (M.setup) {
      const ns = cycleStart(new Date(), 1); const at = new Date(ns); at.setHours(hh, mi, 0, 0);
      list.push({ id: 700, title: isMonthly() ? 'New month, fresh budget 💼' : 'New budget cycle 💼', body: `Starts from ₹0 today. Your ${periodName(cycleStart(new Date()))} report is ready`, channelId: 'kw_remind', schedule: { at, allowWhileIdle: true }, isExactNotification: false, smallIcon: 'ic_stat_kw', iconColor: S.accent });
    }
    if (!list.length) return;
    try {
      const p = await P.LocalNotifications.checkPermissions();
      if (p.display === 'granted') await P.LocalNotifications.schedule({ notifications: list });
    } catch (e) { /* ignore */ }
  }

  /* ---------- screenshot reading ---------- */
  const MONTHS3 = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  function parseReceipt(r) {
    let lines = (r && r.lines ? r.lines : []).map(l => ({ t: String(l.t || '').trim(), y: l.y || 0, h: l.h || 0, x: l.x || 0 })).filter(l => l.t);
    if (!lines.length && r && r.text) lines = r.text.split('\n').map((t, i) => ({ t: t.trim(), y: i * 20, h: 16, x: 0 })).filter(l => l.t);
    lines.sort((a, b) => (a.y - b.y) || (a.x - b.x));
    const all = lines.map(l => l.t).join('\n');
    const low = all.toLowerCase();
    const out = { amount: null, payee: '', upi: '', date: null, ref: '', type: 'expense', status: 'ok', app: '' };
    if (/phonepe/.test(low)) out.app = 'PhonePe'; else if (/google pay|gpay|g pay/.test(low)) out.app = 'Google Pay'; else if (/paytm/.test(low)) out.app = 'Paytm'; else if (/bhim/.test(low)) out.app = 'BHIM'; else if (/amazon pay/.test(low)) out.app = 'Amazon Pay'; else if (/\bcred\b/.test(low)) out.app = 'CRED';
    if (/\b(failed|declined|unsuccessful|cancelled)\b/.test(low)) out.status = 'failed';
    else if (/\b(pending|processing|in progress)\b/.test(low)) out.status = 'pending';
    if (/received from|money received|you received|credited to your|received successfully|got paid/.test(low) && !/paid to|sent to|debited from/.test(low)) out.type = 'income';

    // Amount: prefer numbers with a currency mark, in big text, that repeat on the screen.
    const maxH = Math.max(1, ...lines.map(l => l.h));
    const cands = [];
    const push = (v, score, l, alt) => { if (v > 0 && v < 2e7) cands.push({ v, score: score + (l.h / maxH) * 3, alt }); };
    const val = s => parseFloat(s.replace(/,/g, ''));
    lines.forEach(l => {
      const t = l.t.replace(/\s+/g, ' ');
      if (/\d{9,}/.test(t.replace(/[,\s]/g, '')) && !/[₹,]/.test(t)) return; // reference numbers, phone numbers
      for (const m of t.matchAll(/(?:₹|rs\.?|inr|rupees?)\s?([0-9][0-9,]*(?:\.[0-9]{1,2})?)/gi)) push(val(m[1]), 4, l);
      let m = t.match(/^[%zZF?<₹€]\s?([0-9][0-9,]*(?:\.[0-9]{1,2})?)$/); // a misread rupee sign
      if (m) push(val(m[1]), 3, l);
      m = t.match(/^([0-9][0-9,]*(?:\.[0-9]{1,2})?)$/);
      if (m && !/^(19|20)\d\d$/.test(m[1])) {
        push(val(m[1]), 1, l);
        if (m[1].startsWith('2') && m[1].replace(/,/g, '').length >= 2) push(val(m[1].slice(1).replace(/^,/, '')), 0.5, l, true); // '₹' read as '2'
      }
    });
    const counts = {}; cands.forEach(c => { counts[c.v] = (counts[c.v] || 0) + 1; });
    cands.forEach(c => { if (counts[c.v] > 1) c.score += 2 * (counts[c.v] - 1); });
    cands.sort((a, b) => b.score - a.score);
    if (cands.length) out.amount = cands[0].v;

    // Payee
    const exp = [/^(?:paid to|sent to|payment to|paid successfully to|transferred to|money sent to|to)\b\s*:?\s*(.*)$/i];
    const inc = [/^(?:received from|money received from|from)\b\s*:?\s*(.*)$/i];
    const pats = out.type === 'income' ? inc.concat(exp) : exp.concat(inc);
    const okName = s => s && s.length >= 2 && !/@/.test(s) && !/^[+\d\s-]{6,}$/.test(s) && !/^(upi|bank|a\/c|xx|\*|your|banking name)/i.test(s) && !/(debited|credited|transaction|successful|completed)/i.test(s);
    outer: for (const re of pats) {
      for (let i = 0; i < lines.length; i++) {
        const m = lines[i].t.match(re);
        if (!m) continue;
        let name = m[1].trim();
        let j = i + 1;
        while (!okName(name) && j < Math.min(lines.length, i + 4)) { name = lines[j].t.trim(); j++; }
        if (okName(name)) { out.payee = name.replace(/\s*[>›»]+\s*$/, '').replace(/\s{2,}/g, ' ').slice(0, 40); break outer; }
      }
    }
    const upi = all.match(/[a-z0-9._-]{2,}@[a-z]{2,}/i); if (upi) out.upi = upi[0];
    if (!out.payee && out.upi) out.payee = out.upi.split('@')[0];

    // Date
    const now = new Date();
    const mk = (y, mo, d) => { if (y < 100) y += 2000; const dt = new Date(y, mo, d); return (dt.getMonth() === mo && Math.abs(y - now.getFullYear()) <= 1 && dt <= addDays(now, 1)) ? dt : null; };
    let dm = low.match(/(\d{1,2})(?:st|nd|rd|th)?[\s\-/]*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s,\-/']*(\d{2,4})/);
    if (dm) out.date = mk(+dm[3], MONTHS3.indexOf(dm[2]), +dm[1]);
    if (!out.date) { dm = low.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{1,2}),?\s*(\d{4})/); if (dm) out.date = mk(+dm[3], MONTHS3.indexOf(dm[1]), +dm[2]); }
    if (!out.date) { dm = low.match(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})\b/); if (dm) out.date = mk(+dm[3], +dm[2] - 1, +dm[1]); }

    // Which bank account it came from (used to pick the account)
    const bk = BANKS.find(b => low.includes(b)); if (bk) out.bank = bk;
    const l4 = all.match(/(?:x{2,}|\*{2,}|•{2,}|ending\s*(?:in|with)?)\s?(\d{4})\b/i); if (l4) out.last4 = l4[1];
    // Reference number (used to warn about duplicates)
    const ref = all.match(/\b(T\d{15,25})\b/) || all.replace(/(\d)\s(?=\d)/g, '$1').match(/(?:upi|utr|ref|transaction)[^\n\d]{0,30}(\d{12})\b/i) || all.match(/\b(\d{12})\b/);
    if (ref) out.ref = ref[1];
    return out;
  }
  const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  function guessCat(payee, upi, type) {
    if (type === 'income') return /salary|payroll/i.test(payee) ? 'salary' : /refund|cashback/i.test(payee) ? 'refund' : 'oincome';
    const k = norm(payee);
    if (k && M.rules[k]) return M.rules[k];
    const hay = ' ' + norm(payee) + ' ' + norm(upi) + ' ';
    // Short words must match a whole word (so "ola" does not match "cola"); longer ones can start a word.
    const hit = w => { const x = norm(w); if (!x) return false; return x.length <= 3 ? hay.includes(' ' + x + ' ') : hay.includes(' ' + x); };
    for (const [id, words] of Object.entries(KEYWORDS)) if (words.some(hit) && M.cats.some(c => c.id === id)) return id;
    return null;
  }


  /* ---------- history screens (several payments in one screenshot) ---------- */
  // e.g. PhonePe / Google Pay "History": rows of "Paid to" + name + amount + "1 hour ago".
  function relDate(t) {
    const now = new Date(); const low = t.toLowerCase();
    let m = low.match(/(\d+)\s*(min|minute|hour|hr|day)s?\s*ago/);
    if (m) { const n = +m[1]; const ms = /day/.test(m[2]) ? n * 864e5 : /hour|hr/.test(m[2]) ? n * 36e5 : n * 6e4; return new Date(now - ms); }
    if (/just now|few seconds|moments? ago/.test(low)) return now;
    if (/yesterday/.test(low)) return addDays(now, -1);
    if (/\btoday\b/.test(low)) return now;
    const d = parseReceipt({ lines: [{ t, y: 0, h: 10 }] }).date;
    return d || null;
  }
  function parseHistory(r) {
    const lines = (r && r.lines ? r.lines : []).map(l => ({ t: String(l.t || '').trim(), y: l.y || 0, h: l.h || 14, x: l.x || 0, w: l.w || 0 })).filter(l => l.t);
    if (lines.length < 4) return [];
    lines.sort((a, b) => (a.y - b.y) || (a.x - b.x));
    const head = /^(paid to|received from|sent to|money sent to|paid by|transfer to|refund from)\b\s*:?\s*(.*)$/i;
    const rows = [];
    lines.forEach((l, i) => { const m = l.t.match(head); if (m) rows.push({ i, l, kind: /received|refund|paid by/i.test(m[1]) ? 'income' : 'expense', rest: m[2] }); });
    if (rows.length < 2) return [];
    const amtRe = /(?:₹|rs\.?|inr|^[%zZF?<])\s?([0-9][0-9,]*(?:\.[0-9]{1,2})?)\s*$/i;
    const used = new Set();
    const out = [];
    rows.forEach((row, k) => {
      const end = k + 1 < rows.length ? rows[k + 1].l.y : Infinity;
      const block = lines.filter(l => l.y >= row.l.y - row.l.h * 0.6 && l.y < end - 2);
      // Name: rest of the header line, or the next line that is not an amount or time.
      let name = row.rest, nameLine = row.l;
      if (!name || amtRe.test(name)) {
        nameLine = block.find(l => l !== row.l && l.y > row.l.y && /[a-z]{2}/i.test(l.t) && !/ago|yesterday|today|just now|debited|credited|^\d/i.test(l.t)) || row.l;
        name = nameLine !== row.l ? nameLine.t : '';
      }
      // Amount: a rupee value in this row, preferring the one level with the name.
      let best = null;
      block.forEach(l => {
        if (used.has(l)) return;
        const m = l.t.match(amtRe) || (l.t.match(/([0-9][0-9,]*\.[0-9]{1,2})\s*$/) && l !== nameLine ? l.t.match(/([0-9][0-9,]*\.[0-9]{1,2})\s*$/) : null);
        if (!m || (l === nameLine && /[a-z]{2}/i.test(l.t.replace(m[0], '')))) return; // the name line's own amount is handled below
        const dy = Math.abs((l.y + l.h / 2) - (nameLine.y + nameLine.h / 2));
        if (!best || dy < best.dy) best = { l, v: parseFloat(m[1].replace(/,/g, '')), dy };
      });
      // Name and amount read as one line, e.g. "FRIENDS BAKE ₹30".
      const inline = name.match(/^(.*?)\s+(?:₹|rs\.?)\s?([0-9][0-9,]*(?:\.[0-9]{1,2})?)$/i);
      if (inline) { name = inline[1]; if (!best) best = { v: parseFloat(inline[2].replace(/,/g, '')) }; }
      if (!best || !(best.v > 0)) return;
      if (best.l) used.add(best.l);
      const timeLine = block.find(l => /ago|yesterday|today|just now|\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b|\d{1,2}[/-]\d{1,2}[/-]\d{2,4}/i.test(l.t));
      const date = (timeLine && relDate(timeLine.t)) || new Date();
      name = name.replace(/\s*(\.{2,}|…)\s*$/, '').replace(/\s{2,}/g, ' ').trim();
      out.push({ payee: name.slice(0, 40), amount: best.v, type: row.kind, date });
    });
    return out;
  }
  function handleOcr(r, image) {
    const list = parseHistory(r);
    if (list.length >= 2) enqueue({ batch: list, image });
    else { const pr = parseReceipt(r); enqueue(Object.assign(pr, { image, src: 'screenshot' }, pr.amount ? { ocrOk: true } : { error: (r && r.text ? 'Could not find the amount in this screenshot' : 'No text found in this image') })); }
  }
  function isDupe(it) {
    const k = norm(it.payee).slice(0, 10); const dk = dkey(it.date);
    return M.txns.some(t => t.date === dk && Math.abs(t.amount - it.amount) < 0.01 && norm(t.payee).slice(0, 10) === k);
  }
  function catPicker(type, current, cb) {
    let group = type === 'income' ? 'income' : (current ? cat(current).group : 'needs');
    const s = sheet(`<h2>Category</h2><div id="cp"></div>`);
    const paint = () => {
      $('#cp', s.el).innerHTML = type === 'income'
        ? `<div class="catgrid">${INCOME_CATS.map(c => `<button class="catchip ${current === c.id ? 'on' : ''}" data-cat="${c.id}"><span>${cIcon(c)}</span>${esc(c.name)}</button>`).join('')}</div>`
        : `<div class="gtabs">${GKEYS.map(g => `<button class="${group === g ? 'on' : ''}" data-g="${g}" style="--gc:${GROUPS[g].color}">${GROUPS[g].name}</button>`).join('')}</div>
           <div class="catgrid">${M.cats.filter(c => c.group === group).map(c => `<button class="catchip ${current === c.id ? 'on' : ''}" data-cat="${c.id}"><span>${cIcon(c)}</span>${esc(c.name)}</button>`).join('')}</div>`;
    };
    paint();
    s.el.addEventListener('click', e => {
      const g = e.target.closest('[data-g]'); if (g) { group = g.dataset.g; return paint(); }
      const c = e.target.closest('[data-cat]'); if (c) { s.close(); cb(c.dataset.cat); }
    });
  }
  function batchSheet(item, onDone) {
    const rows = item.batch.map(r => ({ ...r, catId: guessCat(r.payee, '', r.type), dupe: isDupe(r) }));
    rows.forEach(r => { r.on = !r.dupe; });
    let bAcc = pickAcc(item.batch[0] || {});
    const s = sheet(`<h2>${rows.length} payments found</h2>
      ${item.image ? `<button class="shot" data-a="img"><img src="${item.image}" alt="Payment history screenshot"><span>Tap a category to change it. Untick anything you don't want to add.</span></button>` : ''}
      ${M.accounts.length ? `<div class="sect" style="margin-top:4px">Account</div><div id="bacc"></div>` : ''}
      <div class="block" style="padding:0" id="brows"></div>
      <div class="btns"><button class="btn primary" data-a="saveall" id="bsave"></button></div>`, { onClose: () => { if (onDone) setTimeout(onDone, 80); } });
    const paint = () => {
      if ($('#bacc', s.el)) $('#bacc', s.el).innerHTML = accChips(bAcc);
      $('#brows', s.el).innerHTML = rows.map((r, i) => `<div class="brow ${r.on ? '' : 'off'}">
        <button class="bck ${r.on ? 'on' : ''}" data-tog="${i}" aria-label="${r.on ? 'Skip' : 'Add'} this payment">${ic('check')}</button>
        <span class="bm"><b>${esc(r.payee || 'Unknown')}</b><span>${esc(dlabel(dkey(r.date)))}${r.dupe ? ' · already added' : ''}${r.type === 'income' ? ' · income' : ''}</span>
          <button class="bcat ${r.catId ? '' : 'need'}" data-cp="${i}">${r.catId ? `${cIcon(cat(r.catId))} ${esc(cat(r.catId).name)}` : 'Pick category'}</button></span>
        <span class="txa ${r.type === 'income' ? 'in' : ''}">${r.type === 'income' ? '+' : '−'}${inr(r.amount, { dec: true })}</span></div>`).join('');
      const n = rows.filter(r => r.on).length;
      const b = $('#bsave', s.el); b.textContent = n ? `Add ${n} payment${n > 1 ? 's' : ''}` : 'Nothing selected'; b.disabled = !n;
    };
    paint();
    s.el.addEventListener('click', e => {
      const t = e.target;
      if (t.closest('[data-a="img"]')) return viewImage(item.image);
      const ac = t.closest('[data-acc]'); if (ac) { bAcc = ac.dataset.acc; return paint(); }
      const tg = t.closest('[data-tog]'); if (tg) { const r = rows[+tg.dataset.tog]; r.on = !r.on; return paint(); }
      const cp = t.closest('[data-cp]'); if (cp) { const r = rows[+cp.dataset.cp]; return catPicker(r.type, r.catId, id => { r.catId = id; r.on = true; rows.forEach(o => { if (o !== r && !o.catId && norm(o.payee) === norm(r.payee)) o.catId = id; }); paint(); }); }
      if (t.closest('[data-a="saveall"]')) {
        const sel = rows.filter(r => r.on);
        const missing = sel.find(r => !r.catId);
        if (missing) { toast(`Pick a category for ${missing.payee || 'each payment'}`); return; }
        sel.forEach(r => {
          const tx = { id: uid(), type: r.type, amount: r.amount, catId: r.catId, payee: r.payee, note: '', date: dkey(r.date), at: Date.now(), src: 'screenshot', acc: bAcc };
          M.txns.push(tx);
          if (r.type === 'expense' && r.payee) M.rules[norm(r.payee)] = r.catId;
          if (r.type === 'expense') autoLinkBill(tx);
        });
        if (bAcc) M.lastAcc = bAcc;
        save(); s.close(); refresh(); checkAlerts();
        const st = stats();
        toast(`${sel.length} added · ${inr(sel.filter(r => r.type === 'expense').reduce((a, r) => a + r.amount, 0))} spent. ${st.left >= 0 ? inr(st.left) + ' left' : inr(-st.left) + ' over budget'}`);
      }
    });
  }

  /* ---------- add / edit sheet ---------- */
  let queue = [], busy = false;
  function enqueue(item) { queue.push(item); if (!busy) nextInQueue(); }
  function nextInQueue() {
    const it = queue.shift();
    if (!it) { busy = false; return; }
    busy = true;
    if (it.batch) batchSheet(it, () => nextInQueue());
    else entrySheet(it, () => nextInQueue());
  }

  let entryDraft = null;
  function entrySheet(pre = {}, onDone) {
    const existing = pre.id ? M.txns.find(t => t.id === pre.id) : null;
    const d = existing ? clone(existing) : {
      id: uid(), type: pre.type || 'expense', amount: pre.amount || null, payee: pre.payee || '', upi: pre.upi || '', note: '',
      date: pre.date ? dkey(pre.date) : dkey(S.mode === 'money' && mOff < 0 ? cycleEnd(cycleStart(new Date(), mOff)) : new Date()), catId: pre.catId || null, src: pre.src || 'manual', ref: pre.ref || '', app: pre.app || '',
      acc: pickAcc(pre), goal: pre.goal || null,
    };
    let splitCfg = d.split ? { by: d.split.by, with: d.split.with, incMe: d.split.incMe } : null;
    if (!existing && !d.catId) d.catId = guessCat(d.payee, d.upi, d.type);
    // Remember the last category you picked when nothing better is known.
    if (!existing && !pre.catId && d.type === 'expense' && (!d.payee || d.catId === 'other') && M.lastCat && cat(M.lastCat).id === M.lastCat) d.catId = M.lastCat;
    const suggested = d.catId;
    let group = d.type === 'income' ? 'income' : (d.catId ? cat(d.catId).group : 'needs');
    let remember = !existing;
    const dup = !existing && d.ref ? M.txns.find(t => t.ref && t.ref === d.ref) : null;
    const left = queue.length;
    // A new entry you closed by accident comes back (kept in memory only, never saved to storage).
    const blankPre = !existing && !pre.amount && !pre.payee && !pre.image && !pre.goal && !pre.catId && !pre.type;
    let draftNote = '';
    if (blankPre && entryDraft && Date.now() - entryDraft.at < 30 * 60000) { Object.assign(d, entryDraft.d); draftNote = `<div class="draftbar"><span>Restored your unsaved entry</span><button class="linkbtn" data-a="dropdraft">Discard draft</button></div>`; }
    let saved = false;
    const s = sheet(`<h2>${existing ? 'Edit' : pre.src === 'screenshot' ? 'From screenshot' : 'Add'} ${d.type === 'income' ? 'income' : 'expense'}</h2>
      ${pre.image ? `<button class="shot" data-a="img"><img src="${pre.image}" alt="Payment screenshot"><span>${pre.app ? esc(pre.app) + ' · ' : ''}tap to view</span></button>` : ''}
      ${pre.ocrOk ? `<div class="mwarn ok">${ic('scan')}<span>Read from your screenshot. <b>Check the amount, payee and date</b> before saving.</span></div>` : ''}
      ${pre.error ? `<div class="mwarn">${ic('info')}<span>${esc(pre.error)}. Fill in the details below.</span></div>` : ''}
      ${pre.noOcr ? `<div class="mwarn">${ic('info')}<span>${isNative ? 'This build of the app is missing the screenshot reader. Upload the <b>android</b> folder from the update and install the new build.' : 'Reading screenshots works in the installed app.'} Fill in the details below for now.</span></div>` : ''}
      ${pre.status === 'failed' ? `<div class="mwarn bad">${ic('info')}<span>This payment looks <b>failed</b>. Only save it if money actually left your account.</span></div>` : ''}
      ${pre.status === 'pending' ? `<div class="mwarn">${ic('info')}<span>This payment looks <b>pending</b>.</span></div>` : ''}
      ${dup ? `<div class="mwarn bad">${ic('info')}<span>You already saved this payment on ${esc(dlabel(dup.date))} (${inr(dup.amount)}, ${esc(dup.payee || cat(dup.catId).name)}).</span></div>` : ''}
      <div class="seg" style="background:var(--surface-2)"><button class="${d.type === 'expense' ? 'on' : ''}" data-type="expense">Expense</button><button class="${d.type === 'income' ? 'on' : ''}" data-type="income">Income</button></div>
      ${draftNote}
      <label class="flabel" for="mamt">Amount</label>
      <div class="amt"><span>₹</span><input id="mamt" inputmode="decimal" placeholder="0" value="${d.amount != null ? esc(String(d.amount)) : ''}" aria-describedby="mamterr"></div>
      <span class="ferr" id="mamterr" hidden></span>
      <div class="mrow2"><div><label class="flabel" for="mpayee" id="mpayeel">${d.type === 'income' ? 'From' : 'Paid to'}</label><input class="field body" id="mpayee" placeholder="${d.type === 'income' ? 'e.g. Employer' : 'e.g. Swiggy'}" value="${esc(d.payee)}" maxlength="40"></div><div><label class="flabel" for="mdate">Date</label><input class="field body" id="mdate" type="date" value="${esc(d.date)}" max="${dkey(addDays(new Date(), 1))}"></div></div>
      <div id="mcats"></div>
      <div id="mextra"></div>
      <label class="flabel" for="mnote">Note (optional)</label>
      <input class="field body" id="mnote" placeholder="e.g. Dinner with Ravi" value="${esc(d.note || '')}" maxlength="80">
      <label class="mremember" id="mrem"><span class="toggle sm ${remember ? 'on' : ''}"></span><span id="mremt"></span></label>
      <div class="btns ${existing ? 'two' : ''}">${existing ? '<button class="btn danger" data-a="del">Delete</button>' : ''}<button class="btn primary" data-a="save">${left ? `Save · ${left} more` : 'Save'}</button></div>`,
      { onClose: () => {
        if (blankPre && !saved) { const a = num($('#mamt', s.el).value), py = $('#mpayee', s.el).value.trim(), nt = $('#mnote', s.el).value.trim(); entryDraft = a || py || nt ? { at: Date.now(), d: { amount: a || null, payee: py, note: nt, date: $('#mdate', s.el).value || d.date, type: d.type, catId: d.catId } } : null; }
        if (onDone) setTimeout(onDone, 80); } });
    // Amount check: runs when you leave the field, clears as soon as you type.
    const amtEl = $('#mamt', s.el), amtErr = $('#mamterr', s.el), amtBox = amtEl.closest('.amt');
    const showAmtErr = msg => { amtErr.textContent = msg; amtErr.hidden = !msg; amtBox.classList.toggle('invalid', !!msg); amtEl.setAttribute('aria-invalid', msg ? 'true' : 'false'); };
    amtEl.addEventListener('blur', () => { const v = num(amtEl.value); showAmtErr(!amtEl.value.trim() ? 'Enter the amount, like 250.' : (!v || v <= 0) ? 'Enter an amount above ₹0, like 250.' : ''); });
    amtEl.addEventListener('input', () => { if (!amtErr.hidden) showAmtErr(''); });
    const paintCats = () => {
      const box = $('#mcats', s.el);
      if (d.type === 'income') {
        box.innerHTML = `<div class="catgrid">${INCOME_CATS.map(c => `<button class="catchip ${d.catId === c.id ? 'on' : ''}" data-cat="${c.id}"><span>${cIcon(c)}</span>${esc(c.name)}</button>`).join('')}</div>`;
      } else {
        box.innerHTML = `<div class="gtabs">${GKEYS.map(g => `<button class="${group === g ? 'on' : ''}" data-g="${g}" style="--gc:${GROUPS[g].color}">${GROUPS[g].name}</button>`).join('')}</div>
          <div class="catgrid">${M.cats.filter(c => c.group === group).map(c => `<button class="catchip ${d.catId === c.id ? 'on' : ''}" data-cat="${c.id}"><span>${cIcon(c)}</span>${esc(c.name)}${c.id === suggested && !existing ? '<em>Suggested</em>' : ''}</button>`).join('')}</div>`;
      }
      const p = $('#mpayee', s.el).value.trim();
      $('#mrem', s.el).style.display = p && d.catId && d.type === 'expense' ? '' : 'none';
      $('#mremt', s.el).textContent = `Always put "${p}" in ${d.catId ? cat(d.catId).name : ''}`;
      paintExtra();
    };
    const paintExtra = () => {
      const box = $('#mextra', s.el); if (!box) return;
      const amt = num($('#mamt', s.el).value) || 0;
      const exp = d.type === 'expense';
      const friendPaid = exp && splitCfg && splitCfg.by !== 'me';
      const sp = exp && splitCfg && amt ? calcSplit(amt, splitCfg) : null;
      const showGoal = exp && M.goals.length && d.catId && cat(d.catId).group === 'savings';
      box.innerHTML = (exp ? `<button class="msplit ${splitCfg ? 'on' : ''}" data-a="split">👥 <span>${splitCfg ? (friendPaid ? `${esc(personName(splitCfg.by))} paid · you owe ${sp ? inr(sp.mine, { dec: true }) : 'your share'}` : `Split with ${esc(splitCfg.with.map(personName).join(', '))}${sp ? ` · your share ${inr(sp.mine, { dec: true })}` : ''}`) : 'Split with friends'}</span>${ic('chevR', 'chev')}</button>` : '')
        + (showGoal ? `<div class="sect" style="margin-top:12px">Towards goal</div><div class="accchips"><button class="catchip ${!d.goal ? 'on' : ''}" data-goal-pick="">None</button>${M.goals.map(g => `<button class="catchip ${d.goal === g.id ? 'on' : ''}" data-goal-pick="${g.id}"><span>${g.icon}</span>${esc(g.name)}</button>`).join('')}</div>` : '')
        + (M.accounts.length && !friendPaid ? `<div class="sect" style="margin-top:12px">${exp ? 'Paid from' : 'Received in'}</div>${accChips(d.acc)}` : '');
    };
    paintCats();
    if (!pre.image) setTimeout(() => { const a = $('#mamt', s.el); if (a && !a.value) a.focus(); }, 250);
    s.el.addEventListener('input', e => { if (e.target.id === 'mamt' && splitCfg) paintExtra(); if (e.target.id === 'mpayee') { if (!existing && !d.catId) { const g = guessCat(e.target.value, '', d.type); if (g) { d.catId = g; group = cat(g).group; } } paintCats(); } });
    s.el.addEventListener('click', async e => {
      const ty = e.target.closest('[data-type]');
      if (ty) { d.type = ty.dataset.type; d.catId = d.type === 'income' ? guessCat($('#mpayee', s.el).value, '', 'income') : guessCat($('#mpayee', s.el).value, d.upi, 'expense'); group = d.type === 'income' ? 'income' : (d.catId ? cat(d.catId).group : 'needs'); $$('[data-type]', s.el).forEach(b => b.classList.toggle('on', b === ty)); $('#mpayee', s.el).placeholder = d.type === 'income' ? 'e.g. Employer' : 'e.g. Swiggy'; $('#mpayeel', s.el).textContent = d.type === 'income' ? 'From' : 'Paid to'; return paintCats(); }
      const g = e.target.closest('[data-g]'); if (g) { group = g.dataset.g; return paintCats(); }
      const c = e.target.closest('[data-cat]'); if (c) { d.catId = c.dataset.cat; return paintCats(); }
      const ac = e.target.closest('[data-acc]'); if (ac) { d.acc = ac.dataset.acc; return paintExtra(); }
      const gp = e.target.closest('[data-goal-pick]'); if (gp) { d.goal = gp.dataset.goalPick || null; return paintExtra(); }
      if (e.target.closest('#mrem')) { remember = !remember; $('#mrem .toggle', s.el).classList.toggle('on', remember); return; }
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'img') return viewImage(pre.image);
      if (b.dataset.a === 'split') return splitSheet(num($('#mamt', s.el).value), splitCfg && calcSplit(num($('#mamt', s.el).value) || 1, splitCfg), cfg => { splitCfg = cfg; paintExtra(); });
      if (b.dataset.a === 'del') {
        {
          // Delete straight away with Undo (Android style) instead of an "are you sure" box.
          const snapT = M.txns.slice(), snapB = JSON.parse(JSON.stringify(M.bills));
          M.txns = M.txns.filter(t => t.id !== d.id);
          M.bills.forEach(bl => Object.keys(bl.paid || {}).forEach(k => { if (bl.paid[k] === d.id) delete bl.paid[k]; }));
          save(); s.close(); refresh();
          toast(`Deleted ${inr(d.amount || 0)}${d.payee ? ' · ' + d.payee : ''}`, { undo: () => { M.txns = snapT; M.bills = snapB; save(); refresh(); toast('Restored'); } });
        }
        return;
      }
      if (b.dataset.a === 'dropdraft') { entryDraft = null; b.closest('.draftbar').remove(); amtEl.value = ''; $('#mpayee', s.el).value = ''; $('#mnote', s.el).value = ''; return; }
      if (b.dataset.a === 'save') {
        const amt = num($('#mamt', s.el).value);
        if (!amt || amt <= 0) { showAmtErr('Enter the amount, like 250.'); amtEl.focus(); amtEl.scrollIntoView({ block: 'center' }); return; }
        if (!d.catId) { toast('Pick a category below the date to save this.'); $('#mcats', s.el).scrollIntoView({ block: 'center' }); return; }
        saved = true; entryDraft = null;
        d.amount = Math.round(amt * 100) / 100;
        d.payee = $('#mpayee', s.el).value.trim();
        d.note = $('#mnote', s.el).value.trim();
        d.date = $('#mdate', s.el).value || dkey(new Date());
        if (!existing) d.at = Date.now();
        d.split = d.type === 'expense' && splitCfg ? calcSplit(d.amount, splitCfg) : null;
        if (!d.split) delete d.split;
        if (d.split && d.split.by !== 'me') d.acc = null; else if (d.acc) M.lastAcc = d.acc;
        if (!existing && d.type === 'expense' && d.catId) { M.lastCat = d.catId; M.lastTx = { amount: d.amount, payee: d.payee, catId: d.catId, note: d.note, acc: d.acc }; }
        if (d.type !== 'expense' || cat(d.catId).group !== 'savings') d.goal = null;
        const goalBefore = d.goal ? M.goals.find(g => g.id === d.goal) : null;
        const wasDone = goalBefore ? goalSaved(goalBefore) >= goalBefore.target : false;
        if (remember && d.payee && d.type === 'expense') M.rules[norm(d.payee)] = d.catId;
        const i = M.txns.findIndex(t => t.id === d.id);
        if (i >= 0) M.txns[i] = d; else M.txns.push(d);
        if (!existing && d.type === 'expense') tagPlace(d.id);
        const linked = !existing && d.type === 'expense' ? autoLinkBill(d) : null;
        save(); s.close(); refresh();
        const st = stats();
        const undo = existing ? null : () => { M.txns = M.txns.filter(t => t.id !== d.id); if (linked) M.bills.forEach(bl => Object.keys(bl.paid || {}).forEach(k => { if (bl.paid[k] === d.id) delete bl.paid[k]; })); save(); refresh(); toast('Removed'); };
        if (goalBefore && !wasDone && goalSaved(goalBefore) >= goalBefore.target) { toast(`🎉 Goal reached: ${goalBefore.name}!`); try { buzz(400); } catch (err) { /* ignore */ } return; }
        toast(d.type === 'income' ? `Income saved: ${inr(d.amount)}` : `${inr(own(d))} · ${cat(d.catId).name}${linked ? ` · ${linked} marked paid` : ''}. ${st.left >= 0 ? inr(st.left) + ' left' : inr(-st.left) + ' over budget'}`, { undo });
        if (d.type === 'expense') checkAlerts();
      }
    });
  }
  function autoLinkBill(t) {
    const d = parseKey(t.date);
    for (const bill of M.bills) {
      const nd = nextDue(bill); if (!nd) continue;
      const near = Math.abs((nd.due - d) / 864e5) <= 7;
      const amtOk = Math.abs(bill.amount - t.amount) <= Math.max(1, bill.amount * 0.02);
      const nameOk = bill.catId === t.catId || norm(t.payee).includes(norm(bill.name)) || norm(bill.name).includes(norm(t.payee) || '§');
      if (near && amtOk && nameOk) { markPaid(bill, nd.due, t.id); return bill.name; }
    }
    return null;
  }
  function viewImage(src) {
    const s = sheet(`<img src="${src}" alt="Payment screenshot" style="width:100%;border-radius:14px;display:block">`, { center: true });
    s.el.addEventListener('click', () => s.close());
  }

  /* ---------- screenshots in ---------- */
  function pickScreenshots(pdfOnly) {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = pdfOnly ? 'application/pdf' : 'image/*,application/pdf'; inp.multiple = !pdfOnly;
    inp.onchange = async () => {
      const all = [...(inp.files || [])];
      const pdf = all.find(f => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
      if (pdf) { const buf = await pdf.arrayBuffer().catch(() => null); if (buf) importPdf(new Uint8Array(buf)); else toast('That PDF couldn\'t be opened. Download it again and retry.'); return; }
      const files = all.slice(0, 10);
      if (!files.length) return;
      if (files.length > 1) toast(`Reading ${files.length} screenshots…`);
      for (const f of files) {
        const dataUrl = await new Promise(res => { const rd = new FileReader(); rd.onload = () => res(rd.result); rd.onerror = () => res(null); rd.readAsDataURL(f); });
        if (!dataUrl) continue;
        await readOne(dataUrl);
      }
    };
    document.body.appendChild(inp); inp.click(); setTimeout(() => inp.remove(), 60000);
  }
  async function readOne(dataUrl) {
    if (!P.Ocr) { enqueue({ image: dataUrl, src: 'screenshot', noOcr: true }); return; }
    try {
      const r = await P.Ocr.recognize({ data: dataUrl });
      handleOcr(r, dataUrl);
    } catch (e) { enqueue({ image: dataUrl, src: 'screenshot', error: 'Could not read this screenshot' }); }
  }
  async function checkShared() {
    if (!P.Ocr) return;
    let items = [];
    try { items = (await P.Ocr.getPending()).items || []; } catch (e) { return; }
    if (!items.length) return;
    const ok = await openMoney();
    if (!ok) return;
    const texts = items.filter(r => r.text).map(r => r.text);
    if (texts.length) {
      const l = parsePasted(texts.join('\n\n'));
      if (l.length) smsSheet(l); else toast('No payment found in that message. Share the full bank or UPI SMS.');
    }
    items.filter(r => r.pdf).forEach(r => importPdf(b64bytes(r.pdf)));
    items.filter(r => !r.pdf && !r.text).forEach(r => (r.error ? enqueue({ image: r.image, src: 'screenshot', error: r.error }) : handleOcr(r, r.image)));
  }

  /* ---------- lock ---------- */
  async function sha(s) {
    try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('mm:' + s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); } catch (e) { let h = 0; for (const c of 'mm:' + s) h = (h * 31 + c.charCodeAt(0)) | 0; return 'h' + h; }
  }
  async function deviceLockAvailable() { if (!P.AppLock) return false; try { return !!(await P.AppLock.available()).available; } catch (e) { return false; } }
  function pinPad(title, sub) {
    return new Promise(res => {
      let v = ''; let done = false;
      const s = sheet(`<h2>${esc(title)}</h2><p class="sub">${esc(sub)}</p><div class="pindots">${'<i></i>'.repeat(4)}</div>
        <div class="pinpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(k => k === '' ? '<span></span>' : `<button data-k="${k}">${k}</button>`).join('')}</div>`, { center: true, onClose: () => { if (!done) res(null); } });
      const paint = () => $$('.pindots i', s.el).forEach((d, i) => d.classList.toggle('on', i < v.length));
      s.el.addEventListener('click', e => {
        const b = e.target.closest('[data-k]'); if (!b) return;
        if (b.dataset.k === '⌫') v = v.slice(0, -1); else if (v.length < 4) v += b.dataset.k;
        paint();
        if (v.length === 4) { done = true; setTimeout(() => { s.close(); res(v); }, 120); }
      });
    });
  }
  async function unlock() {
    if (!M.lockOn || unlocked) return sealed ? unseal() : true;
    if (M.pin) {
      if (LK.until > Date.now()) { toast(`PIN entry is paused after several tries. Try again in ${Math.ceil((LK.until - Date.now()) / 1000)} s`); return false; }
      const v = await pinPad('Unlock Money', LK.fails ? `Enter your 4-digit PIN · ${Math.max(0, 5 - LK.fails)} tries before a short wait` : 'Enter your 4-digit PIN');
      if (v && (await sha(v)) === M.pin) { LK.fails = 0; LK.until = 0; saveLock(); if (!(await unseal())) return false; unlocked = true; await upgradeEnc(); return true; }
      if (v) {
        LK.fails = (LK.fails || 0) + 1;
        // After 5 wrong tries: wait 30 s, doubling each time, up to 15 minutes.
        if (LK.fails >= 5) LK.until = Date.now() + Math.min(15 * 60000, 30000 * Math.pow(2, LK.fails - 5));
        saveLock(); toast(LK.until > Date.now() ? `That PIN didn't match. PIN entry is paused for ${Math.round((LK.until - Date.now()) / 1000)} s.` : 'That PIN didn\'t match. Try again.');
      }
      return false;
    }
    if (P.AppLock && !(await deviceLockAvailable())) {
      // Fail closed: without a screen lock there's no way to confirm it's you, so Money stays locked.
      await confirmBox('Money stays locked', 'Your phone\'s screen lock (PIN, pattern or fingerprint) is turned off, so Vyora can\'t confirm it\'s you. Turn the screen lock back on in phone Settings → Security, then open Money again.', [{ label: 'OK', cls: 'primary', value: 1 }]);
      return false;
    }
    if (P.AppLock) {
      try { const r = await P.AppLock.authenticate({ title: 'Unlock Money' }); if (r.ok) { if (!(await unseal())) return false; unlocked = true; await upgradeEnc(); return true; } } catch (e) { /* ignore */ }
      return false;
    }
    // No way to check who you are on this build: keep Money closed rather than opening it.
    if (isNative) { toast('Money can\'t be unlocked: phone lock isn\'t available'); return false; }
    if (!(await unseal())) return false;
    unlocked = true; return true;
  }
  // Lock on + the phone supports the secure keystore: keep Money encrypted at rest.
  async function upgradeEnc() {
    if (!M.lockOn || M.enc || !P.Vault) return;
    try { const a = await P.Vault.available(); if (!a.available) return; } catch (e) { return; }
    M.enc = true; await save();
  }
  async function toggleLock() {
    if (M.lockOn) {
      if (!(await unlock())) return;
      M.lockOn = false; M.pin = null; M.enc = false; save(); unlocked = true; toast('Money lock is off. Money data is no longer encrypted.'); return refresh();
    }
    if (await deviceLockAvailable()) {
      const r = await P.AppLock.authenticate({ title: 'Turn on Money lock' }).catch(() => ({ ok: false }));
      if (!r.ok) return;
      M.lockOn = true; M.pin = null; save(); unlocked = true; await upgradeEnc(); toast(M.enc ? 'Money is locked and encrypted on this phone' : 'Money is locked with your fingerprint or phone lock');
      return refresh();
    }
    const a = await pinPad('Create a PIN', 'Pick 4 digits to lock the Money side'); if (!a) return;
    const b = await pinPad('Confirm PIN', 'Enter the same 4 digits again'); if (!b) return;
    if (a !== b) { toast('PINs did not match. Try again.'); return; }
    M.lockOn = true; M.pin = await sha(a); save(); unlocked = true; await upgradeEnc(); toast(M.enc ? 'Money lock is on and data is encrypted' : 'Money lock is on');
    refresh();
  }

  /* ---------- mode switching ---------- */
  async function openMoney(tab) {
    if (!(await unlock())) return false;
    if (S.mode !== 'money') { S.mode = 'money'; saveSettings(); }
    if (tab) mTab = tab;
    currentTab = 'm-' + mTab;
    renderTabs(); paintModebar(); render(); view.scrollTop = 0;
    if (!openMoney._x) { openMoney._x = 1; setTimeout(() => { scheduleSalaryReminder(); scheduleDebtReminders(); checkSms().then(f => { if (f && f.length && S.mode === "money") refresh(); }); }, 800); }
    return true;
  }
  function onHide() { lastHidden = Date.now(); }
  function onShow() {
    if (M.lockOn && lastHidden && Date.now() - lastHidden > (S.lockAfter ?? 60) * 1000) {
      unlocked = false; reseal();
      if (S.mode === 'money') { setMode('muscle', true); openMoney(); }
    }
    checkShared();
  }

  /* ---------- views ---------- */
  function setupView() {
    const s = sheet(`<h2>Set up Money</h2><p class="sub">Each calendar month starts fresh from ₹0 on the 1st, and you can look back at any earlier month. Everything stays on this phone.</p>
      <div class="seg" id="pseg" style="margin-top:6px"><button data-per="month" class="${isMonthly() ? 'on' : ''}">Calendar month</button><button data-per="salary" class="${isMonthly() ? '' : 'on'}">From salary day</button></div>
      <div id="dgw" ${isMonthly() ? 'hidden' : ''}><div class="sect" style="margin-top:4px">Salary day</div>
      <div class="daygrid">${Array.from({ length: 31 }, (_, i) => `<button class="${M.cycleDay === i + 1 ? 'on' : ''}" data-day="${i + 1}">${i + 1}</button>`).join('')}</div></div>
      <p class="hint" id="cyc"></p>
      <div class="sect">Monthly budget</div>
      <div class="amt"><span>₹</span><input id="sbud" inputmode="numeric" value="${M.budget}" aria-label="Monthly budget"></div>
      <div class="sect">Split</div>
      <div class="presets" style="justify-content:flex-start">${SPLITS.map(([a, b, c]) => `<button class="chip small ${M.split.needs === a && M.split.wants === b ? 'on' : ''}" data-sp="${a},${b},${c}">${a}/${b}/${c}</button>`).join('')}</div>
      <p class="hint">Needs / wants / savings. 50/30/20 is a popular starting rule. You can change it any time.</p>
      <div class="btns"><button class="btn primary" data-a="go">Start tracking</button></div>`);
    const paintCyc = () => { const st = cycleStart(new Date()); $('#cyc', s.el).textContent = `This ${pWord()}: ${short(st)} – ${short(cycleEnd(st))}`; };
    paintCyc();
    s.el.addEventListener('click', e => {
      const pe = e.target.closest('[data-per]'); if (pe) { M.period = pe.dataset.per; $$('[data-per]', s.el).forEach(x => x.classList.toggle('on', x === pe)); $('#dgw', s.el).hidden = isMonthly(); return paintCyc(); }
      const dd = e.target.closest('[data-day]'); if (dd) { M.cycleDay = +dd.dataset.day; $$('[data-day]', s.el).forEach(x => x.classList.toggle('on', x === dd)); return paintCyc(); }
      const sp = e.target.closest('[data-sp]'); if (sp) { const [a, b, c] = sp.dataset.sp.split(',').map(Number); M.split = { needs: a, wants: b, savings: c }; $$('[data-sp]', s.el).forEach(x => x.classList.toggle('on', x === sp)); return; }
      if (e.target.closest('[data-a="go"]')) {
        const v = num($('#sbud', s.el).value); if (!v || v < 100) { toast('Enter your monthly budget'); return; }
        M.budget = Math.round(v); M.setup = true; save(); s.close(); refresh();
      }
    });
  }

  function topbarM(title, right = '') { return topbar(title, right); }
  function lockView() {
    view.innerHTML = topbarM('Money') + `<div class="page"><div class="empty" style="padding-top:60px"><span class="lockico">${ic('lock')}</span><b>Money is locked</b>Unlock with ${M.pin ? 'your PIN' : 'your fingerprint or phone lock'} to see your spending.</div><button class="btn primary" data-a="unlock">Unlock</button></div>`;
    $('[data-a="unlock"]', view).onclick = async () => { if (await unlock()) refresh(); };
  }

  function stackBar(st) {
    const parts = GKEYS.map(g => ({ g, v: st.spent[g] })).filter(p => p.v > 0);
    const denom = Math.max(st.budget, st.total) || 1;
    return `<div class="sbar">${parts.map(p => `<i style="width:${(p.v / denom * 100).toFixed(2)}%;background:${GROUPS[p.g].color}" title="${GROUPS[p.g].name}: ${inr(p.v)}"></i>`).join('')}</div>`;
  }
  function paceChip(st) {
    if (!st.current) return '';
    const diff = st.total - st.pace;
    if (st.left < 0) return `<span class="pchip bad">${ic('info')}Over budget by ${inr(-st.left)}</span>`;
    if (diff > st.budget * 0.05) return `<span class="pchip warn">${ic('chevU')}${inr(diff)} ahead of pace</span>`;
    return `<span class="pchip ok">${ic('check')}On track</span>`;
  }
  function txRow(t) {
    const c = cat(t.catId);
    return `<button class="txrow" data-tx="${t.id}"><span class="txi" style="--gc:${isIncome(t) ? 'var(--accent)' : GROUPS[c.group || 'wants'].color}">${cIcon(c)}</span>
      <span class="txm"><b>${esc(t.payee || c.name)}</b><span>${esc(c.name)}${t.split ? ` · 👥 of ${inr(t.amount)}${t.split.by !== 'me' ? ' · ' + esc(personName(t.split.by)) + ' paid' : ''}` : ''}${t.goal && M.goals.find(g => g.id === t.goal) ? ' · ' + M.goals.find(g => g.id === t.goal).icon : ''}${t.acc && accOf(t.acc) ? ' · ' + esc(accOf(t.acc).name) : ''}${t.note ? ' · ' + esc(t.note) : ''}${t.src === 'screenshot' ? ' · 📷' : ''}</span></span>
      <span class="txa ${isIncome(t) ? 'in' : ''}">${isIncome(t) ? inr(t.amount, { sign: true, dec: true }) : '−' + inr(own(t), { dec: true })}</span></button>`;
  }

  function spendTrend(st) {
    if (!st.current) return '';
    const days = [...Array(14)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 13 + i); return dkey(d); });
    const sum = {}; (M.txns || []).forEach(t => { if (!isIncome(t) && days.includes(t.date)) sum[t.date] = (sum[t.date] || 0) + own(t); });
    const v = days.map(d => sum[d] || 0); const mx = Math.max(1, ...v); const tot = v.reduce((a, b) => a + b, 0);
    if (!tot) return '';
    return `<div class="sect"><span>Last 14 days</span><span class="sub2">${inr(Math.round(tot / 14))}/day avg</span></div>
      <div class="block trend14" role="img" aria-label="Daily spending for the last 14 days">${v.map((x, i) => `<div data-tip="${new Date(days[i]).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}: ${x ? inr(Math.round(x)) : 'nothing spent'}"><i style="height:${Math.max(3, Math.round(x / mx * 100))}%" class="${i === 13 ? 'today' : ''}"></i><small>${i % 2 === 1 ? new Date(days[i]).getDate() : ''}</small></div>`).join('')}</div>`;
  }
  function homeView() {
    if (!M.setup) {
      view.innerHTML = topbarM('Money') + `<div class="page">${artCard('rings', 'Know where every rupee goes.', { small: true })}
        <div class="empty" style="padding:16px 8px"><b>Track your money</b>Set your salary day and monthly budget. Add expenses by hand or share a PhonePe / Google Pay screenshot, and see what's left instantly.</div>
        <button class="btn primary" data-a="setup">Set up Money</button></div>`;
      $('[data-a="setup"]', view).onclick = setupView;
      return;
    }
    const st = stats(mOff);
    const recent = st.tx.slice().sort((a, b) => (b.date.localeCompare(a.date)) || (b.at - a.at)).slice(0, 8);
    const bills = M.bills.map(b => ({ b, nd: nextDue(b) })).filter(x => x.nd).sort((x, y) => x.nd.due - y.nd.due).slice(0, 3);
    const pct = st.budget ? Math.min(100, st.total / st.budget * 100) : 0;
    view.innerHTML = topbarM('Money, made clear.', `<button class="round-btn" data-a="hideamt" aria-label="${M.hide ? 'Show amounts' : 'Hide amounts'}">${ic(M.hide ? 'lock' : 'unlock')}</button>`) + `<div class="page">
      ${monthBar(st.s)}
      ${st.current ? monthEndCard() : ''}
      ${M.salaryMode && st.current && salaryFor(st.s) == null ? `<button class="nudge salnudge" data-a="salary">${ic('wallet')}<span><b>Add your ${esc(periodName(st.s))} salary.</b> It changes with leaves, so enter what you actually got. Until then the usual ${inr(M.budget)} is used.</span></button>` : ''}
      <div class="mhero">
        <div class="k">${st.current ? `${st.daysLeft} day${st.daysLeft === 1 ? '' : 's'} left · starts from ₹0 each ${pWord()}` : `Finished · ${st.tx.length} entr${st.tx.length === 1 ? 'y' : 'ies'}`}</div>
        <div class="mlabel">${st.current ? 'Budget left' : st.left >= 0 ? 'You stayed under budget by' : 'You went over budget by'}${st.current && M.accounts && M.accounts.length ? ' (not your bank balance)' : ''}</div>
        <div class="big ${st.left < 0 ? 'neg' : ''}">${inr(st.left)}</div>
        <div class="sub2">${st.left >= 0 ? 'left' : 'over'} of ${inr(st.budget)} ${M.salaryMode && salaryFor(st.s) != null ? `this ${pWord()}'s money` : 'budget'} · ${Math.round(pct)}% used</div>
        ${stackBar(st)}
        <div class="mlegend">${GKEYS.map(g => `<span><i style="background:${GROUPS[g].color}"></i>${GROUPS[g].name} ${inr(st.spent[g])}</span>`).join('')}</div>
        ${st.current ? `<div class="mhero-row">
          <div class="safe" data-a="safewhy" role="button" tabindex="0"><span>Safe to spend today ⓘ</span><b>${inr(Math.max(0, st.safe - st.spentToday))}</b><small>${st.spentToday ? `${inr(st.safe)}/day · ${inr(st.spentToday)} spent today` : `${inr(st.safe)} per day for ${st.daysLeft} days`}</small></div>
          ${paceChip(st)}
        </div>` : `<div class="mhero-row"><div class="safe"><span>Spent</span><b>${inr(st.total)}</b><small>${st.income ? `Income ${inr(st.income)}` : 'No income recorded'}</small></div></div>`}
        ${st.current && st.reserve > 0 ? `<p class="hint" style="margin:8px 0 0">Keeps ${inr(st.reserve)} aside for ${[st.billNW ? 'upcoming bills' : '', st.savingsLeft ? 'your savings goal' : ''].filter(Boolean).join(' and ')}.</p>` : ''}
      </div>
      <div class="mactions"><button class="btn primary" data-a="upipay">${ic('scan')}Scan & pay</button><button class="btn" data-a="bankhub">${ic('download')}Add from bank</button></div>
      ${st.current ? reportCardHtml() : `<button class="nudge" data-a="report">${ic('pie')}<span><b>${esc(periodName(st.s))} report.</b> Plan vs actual and top categories.</span></button>`}
      ${st.current ? alertsHtml(st) : ''}
      ${st.current && bills.length ? `<div class="sect"><span>Upcoming bills</span><button class="linkbtn" data-go="budget">All</button></div><div class="block" style="padding:0">${bills.map(({ b, nd }) => billRow(b, nd)).join('')}</div>` : ''}
      ${spendTrend(st)}
      <details class="more"><summary>Plan, goals, accounts and friends</summary>
      ${accountsHtml()}
      <div class="sect"><span>${M.split.needs}/${M.split.wants}/${M.split.savings} plan</span><button class="linkbtn" data-go="budget">Edit</button></div>
      <div class="block" style="padding:4px 0">${GKEYS.map(g => { const tg = st.target(g); const v = st.spent[g]; const over = g !== 'savings' && v > tg; return `
        <div class="grow"><div class="gl"><span><i style="background:${GROUPS[g].color}"></i>${GROUPS[g].name}</span><span><b>${inr(v)}</b> / ${inr(tg)}${over ? ' <em class="bad">over</em>' : g === 'savings' && v >= tg && tg > 0 ? ' <em class="ok">done</em>' : ''}</span></div>
        <div class="gbar"><i style="width:${Math.min(100, tg ? v / tg * 100 : 0).toFixed(1)}%;background:${GROUPS[g].color}"></i></div></div>`; }).join('')}</div>
      ${goalsHtml() || `<button class="nudge" data-a="addgoal">${ic('plus')}<span><b>Save for something.</b> Set a goal like an emergency fund or a bike and watch it fill up.</span></button>`}
      ${friendsHtml()}
      ${st.income ? `<div class="sect">Income this ${pWord()}</div><div class="block inc"><div><span>Income</span><b>${inr(st.income)}</b></div><div><span>Spent</span><b>${inr(st.spent.needs + st.spent.wants)}</b></div><div><span>Saved</span><b>${st.income ? Math.round((st.income - st.spent.needs - st.spent.wants) / st.income * 100) : 0}%</b></div></div>` : ''}
      </details>
      <div class="sect"><span>${st.current ? `This ${pWord()}` : esc(periodName(st.s))}</span>${st.tx.length ? `<button class="linkbtn" data-go="txns">See all ${st.tx.length}</button>` : ''}</div>
      <div class="block" style="padding:0">${recent.map(txRow).join('') || `<div class="empty" style="padding:18px">${st.current ? `Nothing yet this ${pWord()}. It starts from ₹0. Tap <b style="display:inline;font-family:var(--body);font-size:14px">Add expense</b> or share a payment screenshot.` : `No entries in ${esc(periodName(st.s))}.`}</div>`}</div>
      <p class="hint" style="margin-top:14px">Tip: in PhonePe or Google Pay, open a payment and tap <b>Share</b> → <b>Vyora</b>. You can also share a whole <b>PhonePe statement PDF</b> (History → Download statement) to add a month in one go.</p>
    </div>`;
  }
  function billRow(b, nd) {
    const c = cat(b.catId);
    const days = Math.round((nd.due - today0()) / 864e5);
    const when = nd.overdue ? `Overdue · was due ${short(nd.due)}` : days === 0 ? 'Due today' : days === 1 ? 'Due tomorrow' : `Due ${short(nd.due)} · in ${days} days`;
    return `<div class="billrow"><span class="txi" style="--gc:${GROUPS[c.group || 'needs'].color}">${cIcon(c)}</span><button class="txm" data-bill="${b.id}"><b>${esc(b.name)}</b><span class="${nd.overdue ? 'badt' : ''}">${when}</span></button>
      <span class="ba">${inr(b.amount)}</span><button class="paybtn" data-pay="${b.id}" data-due="${dkey(nd.due)}">Paid</button></div>`;
  }

  function txnsView() {
    const s = cycleStart(new Date(), mOff), e = cycleEnd(s);
    let tx = M.txns.filter(t => inCycle(t, s, e));
    if (txFilter === 'income') tx = tx.filter(isIncome);
    else if (txFilter !== 'all') tx = tx.filter(t => !isIncome(t) && cat(t.catId).group === txFilter);
    if (txQuery) { const q = txQuery.toLowerCase(); tx = tx.filter(t => (t.payee + ' ' + cat(t.catId).name + ' ' + (t.note || '')).toLowerCase().includes(q)); }
    tx.sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at);
    const byDay = {}; tx.forEach(t => { (byDay[t.date] = byDay[t.date] || []).push(t); });
    const total = tx.filter(t => !isIncome(t)).reduce((a, t) => a + own(t), 0);
    view.innerHTML = topbarM('Spends') + `<div class="page">
      ${smsNudge()}${monthBar(s)}
      <input class="search" id="txq" type="search" aria-label="Search transactions" placeholder="Search payee, category or note" value="${esc(txQuery)}">
      <div class="chips" style="margin-bottom:12px">${[['all', 'All'], ['needs', 'Needs'], ['wants', 'Wants'], ['savings', 'Savings'], ['income', 'Income']].map(([k, n]) => `<button class="chip small ${txFilter === k ? 'on' : ''}" data-f="${k}">${n}</button>`).join('')}</div>
      <p class="hint" style="margin:0 2px 10px">${tx.length} entr${tx.length === 1 ? 'y' : 'ies'}${total ? ` · ${inr(total)} spent` : ''}</p>
      ${Object.entries(byDay).map(([k, list]) => `<div class="sect"><span>${esc(dlabel(k))}</span><span style="text-transform:none;letter-spacing:0">${inr(list.filter(t => !isIncome(t)).reduce((a, t) => a + own(t), 0))}</span></div><div class="block" style="padding:0">${list.map(txRow).join('')}</div>`).join('') || (txFilter !== 'all' || txQuery ? `<div class="empty"><b>No matching entries</b>Nothing in ${esc(periodName(s))} matches this search or filter.<div class="btns"><button class="btn" data-a="txclear">Clear search and filters</button></div></div>` : `<div class="empty"><b>No entries in ${esc(periodName(s))}</b>Add what you spend or earn to see where your money goes. Paying at a shop? Use Scan & pay and it's saved for you.<div class="btns two"><button class="btn primary" data-a="add">${ic('plus')}Add expense</button><button class="btn" data-a="upipay">${ic('scan')}Scan & pay</button></div></div>`)}
    </div>`;
    const q = $('#txq', view);
    q.addEventListener('input', () => { txQuery = q.value; const pos = q.selectionStart; txnsView(); const n = $('#txq', view); n.focus(); n.setSelectionRange(pos, pos); });
  }

  function budgetView() {
    const st = stats(mOff);
    view.innerHTML = topbarM('Budget & bills') + `<div class="page">${monthBar(st.s)}
      <div class="block">
        ${M.salaryMode ? `<button class="set-row" data-a="salary"><span class="st"><div class="t">Salary for ${esc(periodName(st.s))}</div><div class="s">${salaryFor(st.s) != null ? `What you received${(M.salaries[dkey(st.s)].extra || []).length ? ' plus money you added' : ''}. Expenses are taken from this.` : 'Not entered yet. Tap to add what you received.'}</div></span><span class="val">${salaryFor(st.s) != null ? inr(salaryFor(st.s)) : 'Add'}</span>${ic('chevR', 'chev')}</button>
        <button class="set-row" data-a="extramoney"><span class="st"><div class="t">Add more money</div><div class="s">Bonus, leave encashment or other money for this ${pWord()}</div></span>${ic('plus', 'chev')}</button>` : ''}
        <button class="set-row" data-a="salmode"><span class="st"><div class="t">Budget comes from salary</div><div class="s">${M.salaryMode ? 'On. Each month\'s salary is that month\'s money.' : 'Off. Every month uses the fixed budget below.'}</div></span><span class="toggle ${M.salaryMode ? 'on' : ''}"></span></button>
        ${M.salaryMode && salaryFor(st.s) != null ? '' : `<button class="set-row" data-a="cbud"><span class="st"><div class="t">Budget for ${esc(periodName(st.s))}</div><div class="s">${isMonthly() ? 'Only this month' : `${short(st.s)} – ${short(st.e)}`}</div></span><span class="val">${inr(st.budget)}</span>${ic('chevR', 'chev')}</button>`}
        <button class="set-row" data-a="dbud"><span class="st"><div class="t">${M.salaryMode ? 'Usual salary' : 'Default monthly budget'}</div><div class="s">${M.salaryMode ? `Used until you enter a ${pWord()}'s salary` : `Used for every new ${pWord()}`}</div></span><span class="val">${inr(M.budget)}</span>${ic('chevR', 'chev')}</button>
        <button class="set-row" data-a="day"><span class="st"><div class="t">Budget period</div><div class="s">${isMonthly() ? 'Calendar month (1st to last day)' : `Salary cycle from day ${M.cycleDay}`}</div></span><span class="val">${isMonthly() ? 'Month' : M.cycleDay}</span>${ic('chevR', 'chev')}</button>
      </div>
      <div class="sect">Split</div>
      <div class="block" style="padding:12px 16px">
        <div class="presets" style="justify-content:flex-start;margin:0">${SPLITS.map(([a, b, c]) => `<button class="chip small ${M.split.needs === a && M.split.wants === b && M.split.savings === c ? 'on' : ''}" data-sp="${a},${b},${c}">${a}/${b}/${c}</button>`).join('')}<button class="chip small" data-a="custom">Custom</button></div>
        <p class="hint">Needs ${inr(st.target('needs'))} · Wants ${inr(st.target('wants'))} · Savings ${inr(st.target('savings'))} this ${pWord()}.</p>
      </div>
      ${GKEYS.map(g => { const list = M.cats.filter(c => c.group === g).map(c => ({ c, v: st.tx.filter(t => !isIncome(t) && t.catId === c.id).reduce((a, t) => a + own(t), 0) })).sort((a, b) => b.v - a.v); const max = Math.max(1, ...list.map(x => x.v)); return `
        <div class="sect"><span><i class="gdot" style="background:${GROUPS[g].color}"></i>${GROUPS[g].name}</span><span style="text-transform:none;letter-spacing:0">${inr(st.spent[g])} of ${inr(st.target(g))}</span></div>
        <div class="block" style="padding:4px 0">${list.map(({ c, v }) => { const lim = (M.limits || {})[c.id]; const w = lim ? Math.min(100, v / lim * 100) : v / max * 100; return `<button class="catrow tap" data-lim="${c.id}"><span class="ce">${cIcon(c)}</span><span class="cn">${esc(c.name)}<i style="width:${w.toFixed(1)}%;background:${lim && v > lim ? 'var(--danger)' : GROUPS[g].color};opacity:${v ? 1 : 0}"></i></span><span class="cv">${v ? inr(v) : '—'}${lim ? `<small>of ${inr(lim)}</small>` : ''}</span></button>`; }).join('')}</div>`; }).join('')}
      <p class="hint" style="margin:8px 2px 0">Tap a category to set a spending limit. You get a warning at 80% and when you go over.</p>
      ${extrasBudgetTop(st)}
      <div class="sect"><span>Recurring bills</span><button class="linkbtn" data-a="addbill">+ Add</button></div>
      <div class="block" style="padding:0">${M.bills.map(b => ({ b, nd: nextDue(b) })).sort((x, y) => (x.nd ? x.nd.due : 9e15) - (y.nd ? y.nd.due : 9e15)).map(({ b, nd }) => nd ? billRow(b, nd) : '').join('') || `<div class="empty" style="padding:18px">Add rent, EMIs, SIPs or subscriptions. You get a reminder the day before, and paying them keeps your budget right.</div>`}</div>
      ${extrasBudget(st)}
    </div>`;
  }

  function lineCum(st) {
    const W = 320, H = 150, L = 40, R = 10, T = 14, B = 20;
    const days = st.totalDays, upto = st.current ? st.elapsed : days;
    const daily = new Array(days).fill(0);
    st.tx.forEach(t => { if (isIncome(t)) return; const i = Math.round((parseKey(t.date) - st.s) / 864e5); if (i >= 0 && i < days) daily[i] += own(t); });
    const cum = []; daily.reduce((a, v, i) => { cum[i] = a + v; return cum[i]; }, 0);
    const max = Math.max(st.budget, ...cum.slice(0, upto), 1) * 1.08;
    const X = i => L + (i / Math.max(1, days - 1)) * (W - L - R), Y = v => T + (1 - v / max) * (H - T - B);
    const pts = cum.slice(0, upto).map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
    const ticks = [0, st.budget / 2, st.budget];
    const lastI = upto - 1;
    return `<div class="chartwrap" data-chart="cum"><svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Spending so far this period compared with an even pace">
      ${ticks.map(v => `<line class="grid" x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text class="lbl" x="${L - 6}" y="${(Y(v) + 3).toFixed(1)}" text-anchor="end">${v >= 1000 ? Math.round(v / 1000) + 'k' : Math.round(v)}</text>`).join('')}
      <line x1="${X(0)}" y1="${Y(0)}" x2="${X(days - 1)}" y2="${Y(st.budget)}" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="4 4"/>
      <text class="lbl" x="${L}" y="${H - 4}">${esc(short(st.s))}</text><text class="lbl" x="${W - R}" y="${H - 4}" text-anchor="end">${esc(short(st.e))}</text>
      ${upto > 1 ? `<path class="line" d="${pts}"/>` : ''}${lastI >= 0 ? `<circle class="pt" cx="${X(lastI).toFixed(1)}" cy="${Y(cum[lastI]).toFixed(1)}" r="4.5"/>` : ''}
      <line class="xhair" id="xh" x1="0" x2="0" y1="${T}" y2="${H - B}" style="display:none"/>
    </svg><div class="tip" id="ctip" hidden></div></div>
    <div class="mlegend" style="margin-top:6px"><span><i style="background:var(--accent)"></i>Spent so far</span><span><i class="dash"></i>Even pace to ${inr(st.budget)}</span></div>`;
  }
  function insightsView() {
    if (!M.setup) return homeView();
    if (insMode === 'month') return monthView();
    if (insMode === 'year') return yearView();
    const st = stats(mOff);
    const byCat = {}; st.tx.filter(t => !isIncome(t)).forEach(t => { byCat[t.catId] = (byCat[t.catId] || 0) + own(t); });
    const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
    const top = cats.slice(0, 7); const otherV = cats.slice(7).reduce((a, x) => a + x[1], 0);
    const maxC = Math.max(1, ...top.map(x => x[1]), otherV);
    const payees = {}; st.tx.filter(t => !isIncome(t) && t.payee).forEach(t => { const k = t.payee.trim(); payees[k] = payees[k] || { v: 0, n: 0 }; payees[k].v += own(t); payees[k].n++; });
    const topP = Object.entries(payees).sort((a, b) => b[1].v - a[1].v).slice(0, 5);
    // Only periods since your first entry, up to six.
    const first = M.txns.reduce((m, t) => (t.date < m ? t.date : m), dkey(new Date()));
    const firstStart = cycleStart(parseKey(first));
    const hist = []; for (let o = mOff - 5; o <= mOff; o++) { const h = stats(o); if (h.s >= firstStart || o === mOff) hist.push(h); }
    const maxH = Math.max(1, ...hist.map(h => Math.max(h.total, h.budget)));
    view.innerHTML = topbarM('Insights') + `<div class="page">${insSeg()}
      ${monthBar(st.s)}
      <div class="stats">
        <div class="stat"><div class="k">Spent</div><div class="v">${inr(st.total)}</div><div class="s">of ${inr(st.budget)} budget</div></div>
        <div class="stat"><div class="k">Income</div><div class="v">${inr(st.income)}</div><div class="s">${st.income ? `${Math.round((st.income - st.spent.needs - st.spent.wants) / st.income * 100)}% kept after needs & wants` : 'Log salary to see your savings rate'}</div></div>
      </div>
      <button class="nudge" data-a="report" style="margin:12px 0 0">${ic('pie')}<span><b>${st.current ? `This ${pWord()} so far` : `${esc(periodName(st.s))} report`}.</b> Plan vs actual, top categories, goals and a tip.</span></button>
      <div class="sect">Spending pace</div>
      <div class="chart-card">${lineCum(st)}</div>
      <div class="sect">Where it went</div>
      <div class="block" style="padding:6px 0">${top.map(([id, v]) => { const c = cat(id); return `<div class="catrow"><span class="ce">${cIcon(c)}</span><span class="cn">${esc(c.name)}<i style="width:${(v / maxC * 100).toFixed(1)}%;background:${GROUPS[c.group || 'wants'].color}"></i></span><span class="cv">${inr(v)}<small>${st.total ? Math.round(v / st.total * 100) : 0}%</small></span></div>`; }).join('')}
        ${otherV ? `<div class="catrow"><span class="ce">…</span><span class="cn">Everything else<i style="width:${(otherV / maxC * 100).toFixed(1)}%;background:var(--faint)"></i></span><span class="cv">${inr(otherV)}</span></div>` : ''}
        ${top.length ? '' : `<div class="empty" style="padding:16px">No spending in this ${pWord()}.</div>`}</div>
      <div class="mlegend">${GKEYS.map(g => `<span><i style="background:${GROUPS[g].color}"></i>${GROUPS[g].name}</span>`).join('')}</div>
      <div class="sect">Last 6 ${pWord()}s</div>
      <div class="chart-card"><div class="hbars" style="grid-template-columns:repeat(${hist.length}, 1fr)">${hist.map(h => `<div class="hb" title="${short(h.s)}: ${inr(h.total)} of ${inr(h.budget)}"><em>${h.total >= 1000 ? Math.round(h.total / 1000) + 'k' : Math.round(h.total)}</em><span class="col"><i style="height:${(h.total / maxH * 100).toFixed(1)}%;${h.total > h.budget ? 'background:var(--danger)' : ''}"></i><b style="bottom:${(h.budget / maxH * 100).toFixed(1)}%"></b></span><span class="hl">${esc(short(h.s))}</span></div>`).join('')}</div>
        <div class="mlegend" style="margin-top:8px"><span><i style="background:var(--accent)"></i>Spent</span><span><i style="background:var(--danger)"></i>Over budget</span><span><i class="tick"></i>Budget</span></div></div>
      ${topP.length ? `<div class="sect">Top payees</div><div class="block" style="padding:0">${topP.map(([n, x]) => `<div class="mini-row"><span>${esc(n)}<small>${x.n} payment${x.n > 1 ? 's' : ''}</small></span><b>${inr(x.v)}</b></div>`).join('')}</div>` : ''}
      ${extrasInsights(st)}
    </div>`;
    wireChart();
  }
  function wireChart() {
    const wrap = $('[data-chart="cum"]', view); if (!wrap) return;
    const svg = $('svg', wrap), tip = $('#ctip', wrap), xh = $('#xh', wrap);
    const st = stats(mOff);
    const days = st.totalDays, upto = st.current ? st.elapsed : days;
    const daily = new Array(days).fill(0);
    st.tx.forEach(t => { if (isIncome(t)) return; const i = Math.round((parseKey(t.date) - st.s) / 864e5); if (i >= 0 && i < days) daily[i] += own(t); });
    let run = 0; const cum = daily.map(v => (run += v));
    const show = ev => {
      const r = svg.getBoundingClientRect(); const px = ((ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left) / r.width * 320;
      const i = clamp(Math.round((px - 40) / (270) * (days - 1)), 0, upto - 1); if (i < 0) return;
      const x = 40 + i / Math.max(1, days - 1) * 270;
      xh.setAttribute('x1', x); xh.setAttribute('x2', x); xh.style.display = '';
      const d = addDays(st.s, i);
      tip.hidden = false; tip.innerHTML = `<b>${esc(short(d))}</b><span>${inr(daily[i])} that day</span><span>${inr(cum[i])} so far · pace ${inr(st.budget * (i + 1) / days)}</span>`;
      tip.style.left = Math.min(r.width - 170, Math.max(0, x / 320 * r.width - 80)) + 'px';
    };
    const hide = () => { tip.hidden = true; xh.style.display = 'none'; };
    svg.addEventListener('pointermove', show); svg.addEventListener('pointerdown', show); svg.addEventListener('pointerleave', hide);
  }

  function settingsView() {
    view.innerHTML = topbarM('Money Settings') + `<div class="page">
      <div class="sect">Budget</div>
      <div class="block">
        <button class="set-row" data-a="day"><span class="st"><div class="t">Budget period</div><div class="s">${isMonthly() ? 'Calendar month: everything starts from ₹0 on the 1st' : `Salary cycle: starts on day ${M.cycleDay} each month`}</div></span><span class="val">${isMonthly() ? 'Month' : M.cycleDay}</span>${ic('chevR', 'chev')}</button>
        <button class="set-row" data-a="dbud"><span class="st"><div class="t">Monthly budget</div></span><span class="val">${inr(M.budget)}</span>${ic('chevR', 'chev')}</button>
        <button class="set-row" data-go="budget"><span class="st"><div class="t">Split & bills</div><div class="s">${M.split.needs}/${M.split.wants}/${M.split.savings} · ${M.bills.length} recurring bill${M.bills.length === 1 ? '' : 's'}</div></span>${ic('chevR', 'chev')}</button>
      </div>
      <div class="sect">Accounts, goals & friends</div>
      <div class="block">
        <button class="set-row" data-a="addacc"><span class="st"><div class="t">Accounts</div><div class="s">${M.accounts.length ? M.accounts.map(a => a.name).join(' · ') : 'Bank, cash and cards with live balances'}</div></span>${ic('plus')}</button>
        <button class="set-row" data-a="addgoal"><span class="st"><div class="t">Savings goals</div><div class="s">${M.goals.length ? M.goals.length + ' goal' + (M.goals.length > 1 ? 's' : '') : 'Emergency fund, bike, trip…'}</div></span>${ic('plus')}</button>
        <button class="set-row" data-a="friends"><span class="st"><div class="t">Friends & splits</div><div class="s">${M.people.length ? M.people.length + ' friend' + (M.people.length > 1 ? 's' : '') : 'Who owes what from shared bills'}</div></span>${ic('chevR', 'chev')}</button>
        <button class="set-row" data-a="tagplaces"><span class="st"><div class="t">Save where you spend</div><div class="s">Adds the area (e.g. HSR Layout) to new expenses when location is allowed. Shown in Insights → Top places.</div></span><span class="toggle ${M.tagPlaces !== false ? 'on' : ''}"></span></button>
        <button class="set-row" data-a="smsimport"><span class="st"><div class="t">Bank SMS</div><div class="s">Paste bank or UPI messages to add expenses</div></span>${ic('chevR', 'chev')}</button>
        <button class="set-row" data-a="alerts"><span class="st"><div class="t">Spending alerts</div><div class="s">Warn at 80% and 100% of your budget, needs, wants and category limits</div></span><span class="toggle ${M.alertsOn !== false ? 'on' : ''}"></span></button>
      </div>
      <div class="sect">Categories</div>
      <div class="block" style="padding:0">${GKEYS.map(g => `<div class="catgroup"><div class="cg"><i class="gdot" style="background:${GROUPS[g].color}"></i>${GROUPS[g].name}</div><div class="catgrid">${M.cats.filter(c => c.group === g).map(c => `<button class="catchip" data-ecat="${c.id}"><span>${cIcon(c)}</span>${esc(c.name)}</button>`).join('')}<button class="catchip add" data-acat="${g}">+ Add</button></div></div>`).join('')}</div>
      <p class="hint" style="margin:8px 2px 0">${Object.keys(M.rules).length} payee${Object.keys(M.rules).length === 1 ? '' : 's'} remembered for automatic categories.${Object.keys(M.rules).length ? ' <button class="linkbtn" data-a="rules">Manage</button>' : ''}</p>
      <div class="sect">Privacy & reminders</div>
      <div class="block">
        ${M.lockOn ? `<div class="set-row"><span class="st"><div class="t">Lock again</div><div class="s">After you leave the app</div></span><select id="lockafter" class="timein">${[[0, 'Right away'], [60, 'After 1 min'], [300, 'After 5 min']].map(([v, n]) => `<option value="${v}" ${(S.lockAfter ?? 60) === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>` : ''}
        <button class="set-row" data-a="lock"><span class="st"><div class="t">Money lock</div><div class="s">${M.lockOn ? (M.pin ? 'On · 4-digit PIN' : 'On · fingerprint or phone lock') + (M.enc ? ' · encrypted on this phone' : '') + ` · locks again ${(S.lockAfter ?? 60) === 0 ? 'as soon as you leave the app' : (S.lockAfter ?? 60) === 300 ? '5 minutes after you leave the app' : '1 minute after you leave the app'}` : 'Ask for fingerprint, phone lock or PIN before showing Money, and encrypt your money data on this phone'}</div></span><span class="toggle ${M.lockOn ? 'on' : ''}"></span></button>
        <div class="set-row"><span class="st"><div class="t">Bill reminder time</div><div class="s">The day before a bill is due</div></span><input type="time" id="rtime" value="${esc(M.remindTime)}" class="timein"></div>
      </div>
      <div class="sect">Your data</div>
      <div class="block">
        <button class="set-row" data-a="pdf"><span class="st"><div class="t">Import PhonePe statement</div><div class="s">PDF from PhonePe → History → Download statement. Already-added payments are skipped.</div></span>${ic('upload')}</button>
        <button class="set-row" data-a="csv"><span class="st"><div class="t">Export to spreadsheet</div><div class="s">CSV file of all ${M.txns.length} entries, opens in Excel or Google Sheets</div></span>${ic('upload')}</button>
        <button class="set-row" data-a="backup"><span class="st"><div class="t">Back up everything</div><div class="s">Workouts and money in one file</div></span>${ic('upload')}</button>
        <button class="set-row" data-a="wipe"><span class="st"><div class="t" style="color:var(--danger)">Delete all money data</div><div class="s">Entries, bills and categories. Workouts are not touched.</div></span></button>
      </div>
      <p class="hint" style="margin-top:14px">Everything stays on this phone. Screenshots are read on the phone and never uploaded.</p>
    </div>`;
    const la = $('#lockafter', view); if (la) la.addEventListener('change', () => { S.lockAfter = +la.value; saveSettings(); toast('Saved'); refresh(); });
    const rt = $('#rtime', view); rt.addEventListener('change', () => { M.remindTime = rt.value || '09:00'; save(); scheduleBillReminders(); toast('Reminder time saved'); });
  }

  /* ---------- small editors ---------- */
  function amountSheet(title, value, cb, sub = '') {
    const s = sheet(`<h2>${esc(title)}</h2>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}<div class="amt"><span>₹</span><input id="av" inputmode="numeric" value="${Math.round(value || 0)}"></div>
      <div class="presets">${[20000, 30000, 40000, 50000, 75000, 100000].map(v => `<button class="chip small" data-v="${v}">${inr(v)}</button>`).join('')}</div>
      <div class="btns two"><button class="btn" data-a="c">Cancel</button><button class="btn primary" data-a="ok">Save</button></div>`);
    setTimeout(() => { const i = $('#av', s.el); i.focus(); i.select(); }, 250);
    s.el.addEventListener('click', e => {
      const v = e.target.closest('[data-v]'); if (v) { $('#av', s.el).value = v.dataset.v; return; }
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'c') return s.close();
      const n = num($('#av', s.el).value); if (!n || n < 1) { toast('Enter an amount'); return; }
      s.close(); cb(Math.round(n));
    });
  }
  function dayPicker() {
    const s = sheet(`<h2>Budget period</h2><p class="sub">Calendar month starts everything at ₹0 on the 1st. Salary cycle runs from your pay day to the day before the next one.</p>
      <div class="seg"><button data-per="month" class="${isMonthly() ? 'on' : ''}">Calendar month</button><button data-per="salary" class="${isMonthly() ? '' : 'on'}">From salary day</button></div>
      <div id="dgw" ${isMonthly() ? 'hidden' : ''}><div class="sect">Salary day</div><p class="hint" style="margin-top:0">If a month is shorter, the cycle starts on its last day.</p><div class="daygrid">${Array.from({ length: 31 }, (_, i) => `<button class="${M.cycleDay === i + 1 ? 'on' : ''}" data-day="${i + 1}">${i + 1}</button>`).join('')}</div></div>`);
    const done = () => { save(); mOff = 0; refresh(); scheduleBillReminders(); toast(`This ${pWord()}: ${short(cycleStart(new Date()))} – ${short(cycleEnd(cycleStart(new Date())))}`); };
    s.el.addEventListener('click', e => {
      const pe = e.target.closest('[data-per]');
      if (pe) { M.period = pe.dataset.per; $$('[data-per]', s.el).forEach(x => x.classList.toggle('on', x === pe)); $('#dgw', s.el).hidden = isMonthly(); if (isMonthly()) { s.close(); done(); } return; }
      const d = e.target.closest('[data-day]'); if (!d) return; M.cycleDay = +d.dataset.day; M.period = 'salary'; s.close(); done(); });
  }
  function customSplit() {
    const s = sheet(`<h2>Custom split</h2><p class="sub">Percent of your budget. Must add up to 100.</p>
      ${GKEYS.map(g => `<div class="unit-in" style="margin-bottom:8px"><span style="width:80px;color:var(--text)"><i class="gdot" style="background:${GROUPS[g].color}"></i>${GROUPS[g].name}</span><input class="field body" data-sp="${g}" inputmode="numeric" value="${M.split[g]}" style="text-align:center"><span>%</span></div>`).join('')}
      <p class="hint" id="sum"></p><div class="btns two"><button class="btn" data-a="c">Cancel</button><button class="btn primary" data-a="ok">Save</button></div>`);
    const total = () => GKEYS.reduce((a, g) => a + (parseInt($(`[data-sp="${g}"]`, s.el).value, 10) || 0), 0);
    const paint = () => { $('#sum', s.el).textContent = `Total: ${total()}%`; };
    paint(); s.el.addEventListener('input', paint);
    s.el.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'c') return s.close();
      if (total() !== 100) { toast('The three numbers must add up to 100'); return; }
      GKEYS.forEach(g => { M.split[g] = parseInt($(`[data-sp="${g}"]`, s.el).value, 10) || 0; }); save(); s.close(); refresh();
    });
  }
  function billSheet(bill) {
    const isNew = !bill;
    const b = bill ? clone(bill) : { id: uid(), name: '', amount: null, catId: 'rent', freq: 'monthly', day: M.cycleDay, month: new Date().getMonth(), remind: true, paid: {}, created: Date.now() };
    const s = sheet(`<h2>${isNew ? 'Add recurring bill' : 'Edit bill'}</h2>
      <input class="field body" id="bn" placeholder="Name (e.g. Rent, Car EMI, Netflix)" value="${esc(b.name)}" maxlength="30" style="margin-bottom:10px">
      <div class="amt"><span>₹</span><input id="ba" inputmode="numeric" placeholder="0" value="${b.amount || ''}"></div>
      <div class="seg" style="background:var(--surface-2)"><button class="${b.freq === 'monthly' ? 'on' : ''}" data-fq="monthly">Every month</button><button class="${b.freq === 'yearly' ? 'on' : ''}" data-fq="yearly">Every year</button></div>
      <div id="bwhen"></div>
      <div class="sect">Category</div>
      <div class="catgrid">${M.cats.map(c => `<button class="catchip ${b.catId === c.id ? 'on' : ''}" data-bc="${c.id}"><span>${cIcon(c)}</span>${esc(c.name)}</button>`).join('')}</div>
      <label class="mremember" data-a="rem"><span class="toggle sm ${b.remind !== false ? 'on' : ''}"></span><span>Remind me the day before</span></label>
      <div class="btns ${isNew ? '' : 'two'}">${isNew ? '' : '<button class="btn danger" data-a="del">Delete</button>'}<button class="btn primary" data-a="ok">Save</button></div>`);
    const paintWhen = () => {
      $('#bwhen', s.el).innerHTML = `<div class="sect" style="margin-top:12px">Due ${b.freq === 'yearly' ? 'on' : 'every month on day'}</div>
        ${b.freq === 'yearly' ? `<div class="presets" style="justify-content:flex-start">${MONTHS.map((m, i) => `<button class="chip small ${b.month === i ? 'on' : ''}" data-bm="${i}">${m.slice(0, 3)}</button>`).join('')}</div>` : ''}
        <div class="daygrid">${Array.from({ length: 31 }, (_, i) => `<button class="${b.day === i + 1 ? 'on' : ''}" data-bd="${i + 1}">${i + 1}</button>`).join('')}</div>`;
    };
    paintWhen();
    s.el.addEventListener('click', async e => {
      const t = e.target;
      const fq = t.closest('[data-fq]'); if (fq) { b.freq = fq.dataset.fq; $$('[data-fq]', s.el).forEach(x => x.classList.toggle('on', x === fq)); return paintWhen(); }
      const bm = t.closest('[data-bm]'); if (bm) { b.month = +bm.dataset.bm; return paintWhen(); }
      const bd = t.closest('[data-bd]'); if (bd) { b.day = +bd.dataset.bd; return paintWhen(); }
      const bc = t.closest('[data-bc]'); if (bc) { b.catId = bc.dataset.bc; $$('[data-bc]', s.el).forEach(x => x.classList.toggle('on', x === bc)); return; }
      const a = t.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'rem') { b.remind = b.remind === false; $('.toggle', a).classList.toggle('on', b.remind !== false); return; }
      if (a.dataset.a === 'del') { if (await confirmBox(`Delete bill "${b.name || 'Bill'}"?`, 'Its reminders stop. Past payments stay in your transactions.', [{ label: 'Delete bill', cls: 'danger', value: 1 }, { label: 'Cancel', cls: 'ghost', value: 0 }])) { M.bills = M.bills.filter(x => x.id !== b.id); save(); s.close(); scheduleBillReminders(); refresh(); } return; }
      if (a.dataset.a === 'ok') {
        b.name = $('#bn', s.el).value.trim(); b.amount = num($('#ba', s.el).value);
        if (!b.name) { toast('Give the bill a name'); return; }
        if (!b.amount) { toast('Enter the amount'); return; }
        const i = M.bills.findIndex(x => x.id === b.id); if (i >= 0) M.bills[i] = b; else M.bills.push(b);
        save(); s.close(); refresh();
        if (b.remind !== false) await BG.ensurePermission(true);
        scheduleBillReminders();
      }
    });
  }
  function catSheet(c, group) {
    const isNew = !c;
    const d = c ? clone(c) : { id: 'c' + uid(), name: '', group, icon: '📦' };
    const EM = ['📦', '🏠', '🛒', '💡', '⛽', '💊', '🏦', '🛡️', '📚', '🍔', '☕', '🛍️', '🎬', '✈️', '🏋️', '💇', '🎁', '🐶', '👶', '🚗', '📱', '🧾', '📈', '💰', '🛟', '🎓', '🍺', '🎮'];
    const used = M.txns.some(t => t.catId === d.id) || M.bills.some(b => b.catId === d.id);
    const s = sheet(`<h2>${isNew ? 'New category' : 'Edit category'}</h2>
      <input class="field body" id="cn" placeholder="Name" value="${esc(d.name)}" maxlength="24" style="margin-bottom:10px">
      <div class="gtabs">${GKEYS.map(g => `<button class="${d.group === g ? 'on' : ''}" data-g="${g}" style="--gc:${GROUPS[g].color}">${GROUPS[g].name}</button>`).join('')}</div>
      <div class="emojis">${EM.map(x => `<button class="${d.icon === x ? 'on' : ''}" data-em="${x}">${x}</button>`).join('')}</div>
      <div class="btns ${isNew ? '' : 'two'}">${isNew ? '' : `<button class="btn danger" data-a="del">${used ? 'Merge into Other' : 'Delete'}</button>`}<button class="btn primary" data-a="ok">Save</button></div>`);
    s.el.addEventListener('click', e => {
      const g = e.target.closest('[data-g]'); if (g) { d.group = g.dataset.g; $$('[data-g]', s.el).forEach(x => x.classList.toggle('on', x === g)); return; }
      const em = e.target.closest('[data-em]'); if (em) { d.icon = em.dataset.em; $$('[data-em]', s.el).forEach(x => x.classList.toggle('on', x === em)); return; }
      const a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'del') {
        if (d.id === 'other') { toast('"Other" is needed as a fallback'); return; }
        M.txns.forEach(t => { if (t.catId === d.id) t.catId = 'other'; }); M.bills.forEach(b => { if (b.catId === d.id) b.catId = 'other'; });
        Object.keys(M.rules).forEach(k => { if (M.rules[k] === d.id) delete M.rules[k]; });
        M.cats = M.cats.filter(x => x.id !== d.id); save(); s.close(); refresh(); return;
      }
      d.name = $('#cn', s.el).value.trim(); if (!d.name) { toast('Give it a name'); return; }
      const i = M.cats.findIndex(x => x.id === d.id); if (i >= 0) M.cats[i] = d; else M.cats.push(d);
      save(); s.close(); refresh();
    });
  }
  function rulesSheet() {
    const s = sheet(`<h2>Remembered payees</h2><p class="sub">New payments from these payees get this category automatically.</p>
      <div class="mini-list">${Object.entries(M.rules).sort().map(([k, id]) => `<div class="mrow"><span>${esc(k)}</span><span style="display:flex;gap:10px;align-items:center"><b style="font-family:var(--body);font-size:14px">${cIcon(cat(id))} ${esc(cat(id).name)}</b><button class="rm" data-rk="${esc(k)}" aria-label="Forget">${ic('close')}</button></span></div>`).join('')}</div>`);
    s.el.addEventListener('click', e => { const r = e.target.closest('[data-rk]'); if (!r) return; delete M.rules[r.dataset.rk]; save(); r.closest('.mrow').remove(); });
  }
  async function exportCsv() {
    const rows = [['Date', 'Type', 'Amount', 'Your share', 'Group', 'Category', 'Payee', 'Account', 'Note', 'Source']];
    M.txns.slice().sort((a, b) => a.date.localeCompare(b.date)).forEach(t => { const c = cat(t.catId); rows.push([t.date, t.type, t.amount, isIncome(t) ? t.amount : own(t), isIncome(t) ? 'Income' : GROUPS[c.group || 'wants'].name, c.name, t.payee || '', t.acc && accOf(t.acc) ? accOf(t.acc).name : '', t.note || '', t.src || '']); });
    const csv = rows.map(r => r.map(v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v).join(',')).join('\n');
    const fname = `vyora-${dkey(new Date())}.csv`;
    try {
      if (P.Filesystem && P.Share) { const r = await P.Filesystem.writeFile({ path: fname, data: csv, directory: 'CACHE', encoding: 'utf8' }); await P.Share.share({ title: 'Money export', files: [r.uri], dialogTitle: 'Save or send the spreadsheet' }); }
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = fname; document.body.appendChild(a); a.click(); a.remove(); }
    } catch (e) { if (!String(e && e.message || e).toLowerCase().includes('cancel')) toast('Export failed'); }
  }

  /* ---------- accounts & balances ---------- */
  const ACC_TYPES = [['bank', '🏦', 'Bank'], ['cash', '💵', 'Cash'], ['card', '💳', 'Credit card'], ['wallet', '👛', 'Wallet']];
  const accIcon = a => (ACC_TYPES.find(x => x[0] === a.type) || ACC_TYPES[0])[1];
  const accOf = id => M.accounts.find(a => a.id === id);
  const r2 = n => Math.round(n * 100) / 100;
  // Only entries saved after the starting balance was set move it, so older history does not count twice.
  const afterStart = (acc, x) => (x.at || 0) >= acc.since && (!x.date || x.date >= acc.sinceDay);
  function balance(acc) {
    let b = acc.start || 0;
    M.txns.forEach(t => { if (t.acc === acc.id && afterStart(acc, t)) b += isIncome(t) ? t.amount : -t.amount; });
    M.transfers.forEach(x => { if (!afterStart(acc, x)) return; if (x.from === acc.id) b -= x.amount; if (x.to === acc.id) b += x.amount; });
    M.settles.forEach(x => { if (x.acc === acc.id && afterStart(acc, x)) b += x.dir === 'in' ? x.amount : -x.amount; });
    return r2(b);
  }
  const BANKS = ['hdfc', 'axis', 'icici', 'kotak', 'sbi', 'state bank', 'yes bank', 'idfc', 'indusind', 'canara', 'union bank', 'baroda', 'pnb', 'punjab national', 'federal', 'au small', 'bandhan', 'rbl', 'paytm payments', 'airtel payments', 'jupiter', 'fi money', 'slice', 'onecard'];
  // Pick the account a payment most likely came from: matching last 4 digits, then bank name, then the last one you used.
  function pickAcc(pre) {
    if (!M.accounts.length) return null;
    if (pre.last4) { const a = M.accounts.find(x => x.last4 && x.last4 === pre.last4); if (a) return a.id; }
    if (pre.bank) { const a = M.accounts.find(x => norm(x.name).includes(pre.bank.split(' ')[0])); if (a) return a.id; }
    if (M.lastAcc && accOf(M.lastAcc)) return M.lastAcc;
    return (M.accounts.find(a => a.type === 'bank') || M.accounts[0]).id;
  }
  const accChips = (sel, attr = 'data-acc') => `<div class="accchips">${M.accounts.map(a => `<button class="catchip ${sel === a.id ? 'on' : ''}" ${attr}="${a.id}"><span>${accIcon(a)}</span>${esc(a.name)}</button>`).join('')}</div>`;

  function accountSheet(acc, pre = {}, onSaved) {
    const isNew = !acc;
    const a = acc ? clone(acc) : Object.assign({ id: 'a' + uid(), name: '', type: pre.last4 ? 'bank' : M.accounts.some(x => x.type === 'cash') ? 'bank' : (M.accounts.length ? 'cash' : 'bank'), start: 0, last4: '' }, pre);
    const cur = acc ? balance(acc) : null;
    const moves = acc ? accMoves(acc).slice(0, 8) : [];
    const s = sheet(`<h2>${isNew ? 'Add account' : esc(a.name)}</h2>
      ${isNew ? '<p class="sub">Enter what is in it right now. Every expense, income and transfer you save after this moves the balance.</p>' : ''}
      <div class="accchips">${ACC_TYPES.map(([k, ico, n]) => `<button class="catchip ${a.type === k ? 'on' : ''}" data-at="${k}"><span>${ico}</span>${n}</button>`).join('')}</div>
      <input class="field body" id="an" placeholder="Name (e.g. HDFC Savings, Cash)" value="${esc(a.name)}" maxlength="24" style="margin:10px 0">
      <div class="sect" style="margin-top:4px" id="alab">${a.type === 'card' ? 'Amount you owe right now' : 'Balance right now'}</div>
      <div class="amt"><span>₹</span><input id="ab" inputmode="decimal" value="${cur != null ? (a.type === 'card' ? -cur : cur) : ''}" placeholder="0"></div>
      <input class="field body" id="a4" placeholder="Last 4 digits (optional, helps match screenshots)" value="${esc(a.last4 || '')}" inputmode="numeric" maxlength="4">
      ${moves.length ? `<div class="sect">Recent</div><div class="block" style="padding:0">${moves.map(m => `<div class="mini-row"><span>${esc(m.label)}<small>${esc(dlabel(m.date))}</small></span><b class="${m.v > 0 ? 'okt' : ''}">${m.v > 0 ? '+' : '−'}${inr(Math.abs(m.v), { dec: true })}</b></div>`).join('')}</div>` : ''}
      <div class="btns ${isNew ? '' : 'two'}">${isNew ? '' : '<button class="btn danger" data-a="del">Delete</button>'}<button class="btn primary" data-a="ok">Save</button></div>`);
    if (isNew) setTimeout(() => $('#an', s.el).focus(), 250);
    s.el.addEventListener('click', async e => {
      const at = e.target.closest('[data-at]');
      if (at) { a.type = at.dataset.at; $$('[data-at]', s.el).forEach(x => x.classList.toggle('on', x === at)); $('#alab', s.el).textContent = a.type === 'card' ? 'Amount you owe right now' : 'Balance right now'; if (!$('#an', s.el).value && a.type === 'cash') $('#an', s.el).value = 'Cash'; return; }
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'del') {
        if (await confirmBox(`Delete ${a.name}?`, 'Your entries stay. They just stop moving a balance.', [{ label: 'Delete account', cls: 'danger', value: 1 }, { label: 'Cancel', cls: 'ghost', value: 0 }])) {
          M.accounts = M.accounts.filter(x => x.id !== a.id); if (M.lastAcc === a.id) M.lastAcc = null; save(); s.close(); refresh();
        }
        return;
      }
      a.name = $('#an', s.el).value.trim(); if (!a.name) { toast('Give the account a name'); return; }
      let v = num($('#ab', s.el).value) || 0; if (a.type === 'card') v = -v;
      a.last4 = ($('#a4', s.el).value.match(/\d{4}/) || [''])[0];
      if (isNew) { a.start = r2(v); a.since = Date.now(); a.sinceDay = dkey(new Date()); M.accounts.push(a); M.lastAcc = M.lastAcc || a.id; }
      else { a.start = r2((acc.start || 0) + (v - cur)); Object.assign(acc, a); }
      save(); s.close(); refresh(); toast(isNew ? `${a.name} added` : 'Saved');
      if (onSaved) onSaved(a);
    });
  }
  function accMoves(acc) {
    const out = [];
    M.txns.forEach(t => { if (t.acc === acc.id && afterStart(acc, t)) out.push({ date: t.date, at: t.at, label: t.payee || cat(t.catId).name, v: isIncome(t) ? t.amount : -t.amount }); });
    M.transfers.forEach(x => { if (!afterStart(acc, x)) return; if (x.from === acc.id) out.push({ date: x.date, at: x.at, label: `To ${(accOf(x.to) || { name: 'account' }).name}`, v: -x.amount }); if (x.to === acc.id) out.push({ date: x.date, at: x.at, label: `From ${(accOf(x.from) || { name: 'account' }).name}`, v: x.amount }); });
    M.settles.forEach(x => { if (x.acc === acc.id && afterStart(acc, x)) out.push({ date: x.date, at: x.at, label: `${x.dir === 'in' ? 'From' : 'To'} ${personName(x.pid)}`, v: x.dir === 'in' ? x.amount : -x.amount }); });
    return out.sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at);
  }
  function transferSheet() {
    if (M.accounts.length < 2) {
      // Moving money needs a "from" and a "to" account. Explain that first instead of a passing toast.
      const need = 2 - M.accounts.length;
      const s0 = sheet(`<h2>Move money between accounts</h2><p class="sub">Moving money needs two accounts, like your bank and your cash wallet. You have ${M.accounts.length ? 'one' : 'none'} yet.</p>
        <div class="block" style="padding:0">${M.accounts.map(a => `<div class="mini-row"><span>${esc(a.name)}</span><b>${inr(balance(a))}</b></div>`).join('') || '<div class="empty" style="padding:16px">No accounts yet.</div>'}</div>
        <div class="btns"><button class="btn primary" data-a="addacc">${ic('plus')}Add ${need === 2 ? 'your first' : 'another'} account</button></div>`);
      s0.el.addEventListener('click', e => { if (e.target.closest('[data-a="addacc"]')) { s0.close(); setTimeout(() => accountSheet(null), 120); } });
      return;
    }
    const x = { from: (M.accounts.find(a => a.type === 'bank') || M.accounts[0]).id, to: (M.accounts.find(a => a.type === 'cash') || M.accounts[1]).id };
    const s = sheet(`<h2>Move money</h2><p class="sub">ATM cash, paying a card bill or moving between banks. This does not count as spending.</p>
      <div class="amt"><span>₹</span><input id="tamt" inputmode="decimal" placeholder="0"></div>
      <div class="sect" style="margin-top:4px">From</div><div id="tf"></div><div class="sect">To</div><div id="tt"></div>
      <input class="field body" id="tdate" type="date" value="${dkey(new Date())}" max="${dkey(new Date())}" style="margin-top:12px">
      <div class="btns"><button class="btn primary" data-a="ok">Move</button></div>`);
    const paint = () => { $('#tf', s.el).innerHTML = accChips(x.from, 'data-tf'); $('#tt', s.el).innerHTML = accChips(x.to, 'data-tt'); };
    paint(); setTimeout(() => $('#tamt', s.el).focus(), 250);
    s.el.addEventListener('click', e => {
      const f = e.target.closest('[data-tf]'); if (f) { x.from = f.dataset.tf; if (x.to === x.from) x.to = (M.accounts.find(a => a.id !== x.from) || {}).id; return paint(); }
      const t = e.target.closest('[data-tt]'); if (t) { x.to = t.dataset.tt; if (x.to === x.from) x.from = (M.accounts.find(a => a.id !== x.to) || {}).id; return paint(); }
      if (!e.target.closest('[data-a="ok"]')) return;
      const amt = num($('#tamt', s.el).value); if (!amt || amt <= 0) { toast('Enter the amount'); return; }
      M.transfers.push({ id: uid(), from: x.from, to: x.to, amount: r2(amt), date: $('#tdate', s.el).value || dkey(new Date()), at: Date.now() });
      save(); s.close(); refresh(); toast(`${inr(amt)} moved to ${accOf(x.to).name}`);
    });
  }
  function accountsHtml() {
    if (!M.accounts.length) return `<button class="nudge" data-a="addacc" style="margin-top:12px">${ic('plus')}<span><b>Track your balances.</b> Add your bank accounts, cash and cards with what's in them now. Every payment then moves the right balance.</span></button>`;
    const total = M.accounts.reduce((a, x) => a + balance(x), 0);
    return `<div class="sect"><span>Accounts · ${inr(total)}</span><button class="linkbtn" data-a="transfer">Move money</button></div>
      <div class="accstrip">${M.accounts.map(a => { const b = balance(a); return `<button class="acc" data-acct="${a.id}"><span class="ai">${accIcon(a)}</span><span class="an">${esc(a.name)}</span><b class="${b < 0 ? 'neg' : ''}">${a.type === 'card' && b <= 0 ? (b ? inr(-b) + ' due' : 'Nothing due') : inr(b)}</b></button>`; }).join('')}<button class="acc add" data-a="addacc">${ic('plus')}<span class="an">Add</span></button></div>`;
  }

  /* ---------- savings goals ---------- */
  const GOAL_ICONS = ['🎯', '🛟', '🏍️', '🚗', '🏠', '✈️', '💍', '📱', '💻', '🎓', '🏖️', '👶', '🎁', '📈'];
  const goalSaved = g => r2((g.start || 0) + M.txns.filter(t => t.goal === g.id && !isIncome(t)).reduce((a, t) => a + own(t), 0));
  function goalLine(g) {
    const sv = goalSaved(g); const rest = g.target - sv;
    if (rest <= 0) return 'Reached 🎉';
    if (g.by) {
      const [y, m] = g.by.split('-').map(Number); const now = new Date();
      const months = (y - now.getFullYear()) * 12 + (m - 1 - now.getMonth()) + 1;
      if (months <= 0) return `${inr(rest)} to go · target date passed`;
      return `${inr(Math.ceil(rest / months))} a month to reach it by ${MONTHS[m - 1].slice(0, 3)} ${y}`;
    }
    return `${inr(rest)} to go`;
  }
  function goalsHtml() {
    if (!M.goals.length) return '';
    return `<div class="sect"><span>Savings goals</span><button class="linkbtn" data-a="addgoal">+ Add</button></div>
      <div class="block" style="padding:0">${M.goals.map(g => { const sv = goalSaved(g); const p = Math.min(100, g.target ? sv / g.target * 100 : 0); return `
        <div class="goalrow"><button class="gm" data-goal="${g.id}"><span class="gi">${g.icon}</span><span class="gt"><b>${esc(g.name)}</b><span>${inr(sv)} of ${inr(g.target)} · ${goalLine(g)}</span>
          <span class="gbar"><i style="width:${p.toFixed(1)}%;background:${GROUPS.savings.color}"></i></span></span></button>
          ${sv < g.target ? `<button class="paybtn" data-gadd="${g.id}">+ Add</button>` : ''}</div>`; }).join('')}</div>`;
  }
  function goalSheet(goal) {
    const isNew = !goal;
    const g = goal ? clone(goal) : { id: 'g' + uid(), name: '', icon: '🎯', target: null, start: 0, by: '' };
    const s = sheet(`<h2>${isNew ? 'New savings goal' : 'Edit goal'}</h2>
      <input class="field body" id="gn" placeholder="What for? (e.g. Emergency fund, Bike)" value="${esc(g.name)}" maxlength="28" style="margin-bottom:10px">
      <div class="emojis">${GOAL_ICONS.map(x => `<button class="${g.icon === x ? 'on' : ''}" data-em="${x}">${x}</button>`).join('')}</div>
      <div class="sect">Target</div><div class="amt"><span>₹</span><input id="gtg" inputmode="numeric" placeholder="0" value="${g.target || ''}"></div>
      <div class="sect">Already saved</div><div class="amt"><span>₹</span><input id="gst" inputmode="numeric" placeholder="0" value="${g.start || ''}"></div>
      <div class="sect">Reach it by (optional)</div><input class="field body" id="gby" type="month" value="${esc(g.by || '')}" min="${dkey(new Date()).slice(0, 7)}">
      <p class="hint">Add money to a goal with the <b>+ Add</b> button, or pick the goal when you save a Savings expense like an SIP or FD.</p>
      <div class="btns ${isNew ? '' : 'two'}">${isNew ? '' : '<button class="btn danger" data-a="del">Delete</button>'}<button class="btn primary" data-a="ok">Save</button></div>`);
    s.el.addEventListener('click', async e => {
      const em = e.target.closest('[data-em]'); if (em) { g.icon = em.dataset.em; $$('[data-em]', s.el).forEach(x => x.classList.toggle('on', x === em)); return; }
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'del') {
        if (await confirmBox(`Delete goal "${g.name || 'Goal'}"?`, 'Payments made towards it stay in your transactions.', [{ label: 'Delete goal', cls: 'danger', value: 1 }, { label: 'Cancel', cls: 'ghost', value: 0 }])) {
          M.goals = M.goals.filter(x => x.id !== g.id); M.txns.forEach(t => { if (t.goal === g.id) delete t.goal; }); save(); s.close(); refresh();
        }
        return;
      }
      g.name = $('#gn', s.el).value.trim(); g.target = num($('#gtg', s.el).value); g.start = num($('#gst', s.el).value) || 0; g.by = $('#gby', s.el).value || '';
      if (!g.name) { toast('Give the goal a name'); return; }
      if (!g.target) { toast('Enter the target amount'); return; }
      const i = M.goals.findIndex(x => x.id === g.id); if (i >= 0) M.goals[i] = g; else M.goals.push(g);
      save(); s.close(); refresh();
    });
  }

  /* ---------- spending alerts (80% and 100%) ---------- */
  function limitList(st) {
    const out = [{ key: 'all', name: 'Total budget', icon: '₹', v: st.total, lim: st.budget }];
    ['needs', 'wants'].forEach(g => out.push({ key: 'g:' + g, name: GROUPS[g].name, icon: '', color: GROUPS[g].color, v: st.spent[g], lim: st.target(g) }));
    Object.entries(M.limits || {}).forEach(([id, lim]) => { const c = cat(id); out.push({ key: 'c:' + id, name: c.name, icon: c.icon, color: GROUPS[c.group || 'wants'].color, v: st.tx.filter(t => !isIncome(t) && t.catId === id).reduce((a, t) => a + own(t), 0), lim }); });
    return out.filter(x => x.lim > 0).map(x => ({ ...x, pct: x.v / x.lim }));
  }
  const alertText = x => x.pct >= 1 ? `⚠️ ${x.name} is over its ${inr(x.lim)} limit (${inr(x.v)} spent)` : `${x.name} has used ${Math.round(x.pct * 100)}% of ${inr(x.lim)}`;
  function checkAlerts() {
    if (M.alertsOn === false || !M.setup) return;
    const st = stats(); const ck = dkey(st.s);
    if (!M.alerted || !M.alerted[ck]) M.alerted = { [ck]: {} };
    const done = M.alerted[ck]; const hits = [];
    limitList(st).forEach(x => { const lv = x.pct >= 1 ? 100 : x.pct >= 0.8 ? 80 : 0; if (lv > (done[x.key] || 0)) { done[x.key] = lv; hits.push(x); } else if (!lv && done[x.key]) delete done[x.key]; });
    save();
    if (!hits.length) return;
    hits.sort((a, b) => b.pct - a.pct);
    setTimeout(() => {
      $$('.toast').forEach(t => t.remove());
      const t = el(`<div class="toast warn">${esc(alertText(hits[0]))}${hits.length > 1 ? ` <small>+${hits.length - 1} more</small>` : ''}</div>`);
      document.body.appendChild(t); try { buzz(120); } catch (e) { /* ignore */ } setTimeout(() => t.remove(), 4200);
    }, 2500);
  }
  function alertsHtml(st) {
    const list = limitList(st).filter(x => x.pct >= 0.8).sort((a, b) => b.pct - a.pct).slice(0, 3);
    if (!list.length || M.alertsOn === false) return '';
    return `<div class="alerts">${list.map(x => `<button class="alertrow ${x.pct >= 1 ? 'bad' : ''}" data-go="budget"><span class="ai">${x.icon || `<i class="gdot" style="background:${x.color}"></i>`}</span><span class="at"><b>${esc(x.name)}</b> ${x.pct >= 1 ? `over by ${inr(x.v - x.lim)}` : `${Math.round(x.pct * 100)}% used`}<span class="gbar"><i style="width:${Math.min(100, x.pct * 100).toFixed(1)}%"></i></span></span><span class="av">${inr(x.v)}<small>of ${inr(x.lim)}</small></span></button>`).join('')}</div>`;
  }
  function limitSheet(id) {
    const c = cat(id); const cur = (M.limits || {})[id];
    const s = sheet(`<h2>${cIcon(c)} ${esc(c.name)} limit</h2><p class="sub">Per ${pWord()}. You get a warning at 80% and when you go over.</p>
      <div class="amt"><span>₹</span><input id="lv" inputmode="numeric" placeholder="0" value="${cur || ''}"></div>
      <div class="presets">${[1000, 2000, 3000, 5000, 8000, 10000].map(v => `<button class="chip small" data-v="${v}">${inr(v)}</button>`).join('')}</div>
      <div class="btns ${cur ? 'two' : ''}">${cur ? '<button class="btn" data-a="rm">Remove limit</button>' : ''}<button class="btn primary" data-a="ok">Save</button></div>`);
    setTimeout(() => $('#lv', s.el).focus(), 250);
    s.el.addEventListener('click', e => {
      const v = e.target.closest('[data-v]'); if (v) { $('#lv', s.el).value = v.dataset.v; return; }
      const b = e.target.closest('[data-a]'); if (!b) return;
      M.limits = M.limits || {};
      if (b.dataset.a === 'rm') delete M.limits[id];
      else { const n = num($('#lv', s.el).value); if (!n) { toast('Enter a limit'); return; } M.limits[id] = Math.round(n); }
      save(); s.close(); refresh(); checkAlerts();
    });
  }

  /* ---------- salary-day report ---------- */
  function hasData(st) { return st.tx.length > 0; }
  function reportSheet(offset = -1) {
    const st = stats(offset); const prev = stats(offset - 1);
    if (offset < 0) { M.lastReport = dkey(st.s); save(); refresh(); }
    const byCat = {}; st.tx.filter(t => !isIncome(t)).forEach(t => { byCat[t.catId] = (byCat[t.catId] || 0) + own(t); });
    const pbyCat = {}; prev.tx.filter(t => !isIncome(t)).forEach(t => { pbyCat[t.catId] = (pbyCat[t.catId] || 0) + own(t); });
    const top = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const biggest = st.tx.filter(t => !isIncome(t)).sort((a, b) => own(b) - own(a))[0];
    let noWant = 0; for (let i = 0; i < st.elapsed; i++) { const k = dkey(addDays(st.s, i)); if (!st.tx.some(t => t.date === k && !isIncome(t) && cat(t.catId).group === 'wants')) noWant++; }
    const under = st.budget - st.total;
    const rate = st.income ? Math.round((st.income - st.spent.needs - st.spent.wants) / st.income * 100) : null;
    const wantsOver = st.spent.wants - st.target('wants');
    const topWant = Object.entries(byCat).filter(([id]) => cat(id).group === 'wants').sort((a, b) => b[1] - a[1])[0];
    const tip = under < 0 ? `You went ${inr(-under)} over. ${topWant ? `${cat(topWant[0]).name} was your biggest want at ${inr(topWant[1])}. A limit on it would warn you at 80% next time.` : ''}`
      : wantsOver > 0 ? `Wants went ${inr(wantsOver)} over plan, but the total stayed inside budget.`
      : st.spent.savings < st.target('savings') ? `You saved ${inr(st.spent.savings)} against a ${inr(st.target('savings'))} plan. Moving savings on salary day makes it automatic.`
      : 'Every part of your plan stayed on target. Nice work!';
    const s = sheet(`<h2>${st.current ? `This ${pWord()} so far` : `${esc(periodName(st.s))} report`}</h2><p class="sub">${short(st.s)} – ${short(st.e)}${st.current ? ` · ${st.daysLeft} days left` : ''}</p>
      <div class="rephero ${under < 0 ? 'bad' : ''}"><b>${inr(st.total)}</b><span>spent of ${inr(st.budget)}</span><em>${Math.abs(under) < 1 ? 'Right on budget' : under > 0 ? `${inr(under)} under budget` : `${inr(-under)} over budget`}</em></div>
      <div class="stats" style="margin-top:10px">
        <div class="stat"><div class="k">Saved</div><div class="v">${rate != null ? rate + '%' : inr(st.spent.savings)}</div><div class="s">${rate != null ? 'of income kept' : 'put into savings'}</div></div>
        <div class="stat"><div class="k">No-wants days</div><div class="v">${noWant}</div><div class="s">of ${st.elapsed} days</div></div>
      </div>
      <div class="sect">Plan vs actual</div>
      <div class="block" style="padding:4px 0">${GKEYS.map(g => { const tg = st.target(g); const v = st.spent[g]; return `<div class="grow"><div class="gl"><span><i style="background:${GROUPS[g].color}"></i>${GROUPS[g].name}</span><span><b>${inr(v)}</b> / ${inr(tg)}</span></div><div class="gbar"><i style="width:${Math.min(100, tg ? v / tg * 100 : 0).toFixed(1)}%;background:${GROUPS[g].color}"></i></div></div>`; }).join('')}</div>
      ${top.length ? `<div class="sect">Top categories</div><div class="block" style="padding:0">${top.map(([id, v]) => { const c = cat(id); const p = pbyCat[id]; const ch = hasData(prev) && p ? Math.round((v - p) / p * 100) : null; return `<div class="mini-row"><span>${cIcon(c)} ${esc(c.name)}${ch != null ? `<small class="${ch > 0 ? 'badt' : 'okt'}">${ch > 0 ? '▲' : '▼'} ${Math.abs(ch)}% vs last ${pWord()}</small>` : ''}</span><b>${inr(v)}</b></div>`; }).join('')}</div>` : ''}
      ${biggest ? `<p class="hint">Biggest single payment: <b>${inr(own(biggest))}</b> to ${esc(biggest.payee || cat(biggest.catId).name)} on ${esc(short(parseKey(biggest.date)))}.</p>` : ''}
      ${M.goals.length ? `<div class="sect">Goals</div><div class="block" style="padding:0">${M.goals.map(g => `<div class="mini-row"><span>${g.icon} ${esc(g.name)}<small>${goalLine(g)}</small></span><b>${Math.min(100, Math.round(goalSaved(g) / g.target * 100))}%</b></div>`).join('')}</div>` : ''}
      <div class="mwarn" style="margin-top:12px">${ic('info')}<span>${esc(tip)}</span></div>
      <div class="btns"><button class="btn primary" data-a="ok">Done</button></div>`);
    s.el.addEventListener('click', e => { if (e.target.closest('[data-a="ok"]')) s.close(); });
  }
  function reportCardHtml() {
    const prev = stats(-1);
    if (!hasData(prev) || M.lastReport === dkey(prev.s)) return '';
    return `<button class="nudge" data-a="report" style="border-color:${GROUPS.savings.color}">${ic('pie')}<span><b>Your ${short(prev.s)} – ${short(prev.e)} report is ready.</b> ${Math.abs(prev.budget - prev.total) < 1 ? 'Right on budget.' : prev.total < prev.budget ? `${inr(prev.budget - prev.total)} under budget.` : `${inr(prev.total - prev.budget)} over budget.`} Tap to see where it went.</span></button>`;
  }

  /* ---------- split with friends ---------- */
  const personName = id => (M.people.find(p => p.id === id) || { name: 'Friend' }).name;
  function calcSplit(amount, cfg) {
    const withP = (cfg.with || []).filter(id => M.people.some(p => p.id === id));
    const incMe = cfg.by !== 'me' ? true : cfg.incMe !== false;
    const n = withP.length + (incMe ? 1 : 0);
    if (!withP.length || !n) return null;
    const share = r2(amount / n);
    const each = {}; withP.forEach(id => { each[id] = share; });
    const mine = incMe ? r2(amount - share * withP.length) : 0;
    return { by: cfg.by || 'me', with: withP, incMe, mine, each };
  }
  function owes(pid) {
    let v = 0;
    M.txns.forEach(t => { const s = t.split; if (!s) return; if (s.by === 'me') v += (s.each && s.each[pid]) || 0; else if (s.by === pid) v -= s.mine; });
    M.settles.forEach(x => { if (x.pid === pid) v += x.dir === 'in' ? -x.amount : x.amount; });
    return r2(v);
  }
  async function addPerson() {
    const name = await promptText('Add a friend', { placeholder: 'Name' });
    if (!name) return null;
    const p = { id: 'p' + uid(), name: name.slice(0, 20) }; M.people.push(p); save(); return p.id;
  }
  function splitSheet(amount, cur, cb) {
    const cfg = cur ? { by: cur.by, with: cur.with.slice(), incMe: cur.incMe } : { by: 'me', with: [], incMe: true };
    const s = sheet(`<h2>Split ${amount ? inr(amount, { dec: true }) : 'this'}</h2><p class="sub">Split equally. Only your share counts against your budget.</p>
      <div class="sect" style="margin-top:4px">With</div><div id="sp1"></div>
      <div class="sect">Who paid?</div><div id="sp2"></div>
      <label class="mremember" id="spme"><span class="toggle sm"></span><span>Include my share</span></label>
      <p class="hint" id="sp3"></p>
      <div class="btns ${cur ? 'two' : ''}">${cur ? '<button class="btn" data-a="rm">Remove split</button>' : ''}<button class="btn primary" data-a="ok">Done</button></div>`);
    const paint = () => {
      $('#sp1', s.el).innerHTML = `<div class="accchips">${M.people.map(p => `<button class="catchip ${cfg.with.includes(p.id) ? 'on' : ''}" data-pp="${p.id}"><span>👤</span>${esc(p.name)}</button>`).join('')}<button class="catchip add" data-a="addp">+ Friend</button></div>`;
      $('#sp2', s.el).innerHTML = `<div class="accchips"><button class="catchip ${cfg.by === 'me' ? 'on' : ''}" data-by="me"><span>🙋</span>Me</button>${cfg.with.map(id => `<button class="catchip ${cfg.by === id ? 'on' : ''}" data-by="${id}"><span>👤</span>${esc(personName(id))}</button>`).join('')}</div>`;
      $('#spme', s.el).style.display = cfg.by === 'me' ? '' : 'none';
      $('#spme .toggle', s.el).classList.toggle('on', cfg.incMe !== false);
      const r = amount ? calcSplit(amount, cfg) : null;
      $('#sp3', s.el).textContent = !cfg.with.length ? 'Pick at least one friend.' : !r ? '' : cfg.by === 'me' ? `Each owes you ${inr(r.each[cfg.with[0]], { dec: true })} · your share ${inr(r.mine, { dec: true })}` : `You owe ${personName(cfg.by)} ${inr(r.mine, { dec: true })}. Nothing leaves your account now.`;
    };
    paint();
    s.el.addEventListener('click', async e => {
      const pp = e.target.closest('[data-pp]'); if (pp) { const id = pp.dataset.pp; cfg.with = cfg.with.includes(id) ? cfg.with.filter(x => x !== id) : cfg.with.concat(id); if (!cfg.with.includes(cfg.by)) cfg.by = 'me'; return paint(); }
      const by = e.target.closest('[data-by]'); if (by) { cfg.by = by.dataset.by; return paint(); }
      if (e.target.closest('#spme')) { cfg.incMe = cfg.incMe === false; return paint(); }
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'addp') { const id = await addPerson(); if (id) cfg.with.push(id); return paint(); }
      if (b.dataset.a === 'rm') { s.close(); return cb(null); }
      if (b.dataset.a === 'ok') { if (!cfg.with.length) { toast('Pick a friend'); return; } s.close(); cb(cfg); }
    });
  }
  function friendsHtml() {
    if (!M.people.length) return '';
    const list = M.people.map(p => ({ p, v: owes(p.id) })).filter(x => Math.abs(x.v) >= 1);
    const inV = list.filter(x => x.v > 0).reduce((a, x) => a + x.v, 0), outV = list.filter(x => x.v < 0).reduce((a, x) => a - x.v, 0);
    return `<div class="sect"><span>Friends</span><button class="linkbtn" data-a="friends">Open</button></div>
      <button class="block friendsum" data-a="friends"><span><small>Owed to you</small><b class="okt">${inr(inV)}</b></span><span><small>You owe</small><b class="${outV ? 'badt' : ''}">${inr(outV)}</b></span><span class="fn">${list.slice(0, 3).map(x => `${esc(x.p.name)} ${x.v > 0 ? 'owes you' : 'gets'} ${inr(Math.abs(x.v))}`).join(' · ') || 'All settled up'}</span></button>`;
  }
  function friendsSheet() {
    const s = sheet(`<h2>Friends</h2><p class="sub">From split bills. Settling up moves the money in or out of an account.</p><div id="fl"></div>
      <div class="btns"><button class="btn" data-a="addp">${ic('plus')}Add friend</button></div>`);
    const paint = () => {
      $('#fl', s.el).innerHTML = `<div class="block" style="padding:0">${M.people.map(p => { const v = owes(p.id); return `<div class="billrow"><span class="txi" style="--gc:var(--accent)">👤</span><button class="txm" data-person="${p.id}"><b>${esc(p.name)}</b><span class="${v < 0 ? 'badt' : v > 0 ? 'okt' : ''}">${Math.abs(v) < 1 ? 'Settled up' : v > 0 ? `Owes you ${inr(v, { dec: true })}` : `You owe ${inr(-v, { dec: true })}`}</span></button>${Math.abs(v) >= 1 ? `<button class="paybtn" data-settle="${p.id}">Settle</button>` : ''}</div>`; }).join('') || '<div class="empty" style="padding:18px">No friends yet. Split an expense to add one.</div>'}</div>`;
    };
    paint();
    s.el.addEventListener('click', async e => {
      const st = e.target.closest('[data-settle]'); if (st) return settleSheet(st.dataset.settle, paint);
      const pe = e.target.closest('[data-person]'); if (pe) return personSheet(pe.dataset.person, paint);
      if (e.target.closest('[data-a="addp"]')) { await addPerson(); paint(); refresh(); }
    });
  }
  function personSheet(pid, after) {
    const p = M.people.find(x => x.id === pid); if (!p) return;
    const v = owes(pid);
    const items = [];
    M.txns.forEach(t => { const s = t.split; if (!s) return; if (s.by === 'me' && s.each[pid]) items.push({ date: t.date, label: t.payee || cat(t.catId).name, txt: `You paid ${inr(t.amount)}`, v: s.each[pid] }); else if (s.by === pid) items.push({ date: t.date, label: t.payee || cat(t.catId).name, txt: `${p.name} paid ${inr(t.amount)}`, v: -s.mine }); });
    M.settles.forEach(x => { if (x.pid === pid) items.push({ date: x.date, label: x.dir === 'in' ? 'They paid you' : 'You paid them', txt: 'Settled', v: x.dir === 'in' ? -x.amount : x.amount }); });
    items.sort((a, b) => b.date.localeCompare(a.date));
    const s = sheet(`<h2>${esc(p.name)}</h2><p class="sub ${v < 0 ? 'badt' : ''}">${Math.abs(v) < 1 ? 'All settled up' : v > 0 ? `Owes you ${inr(v, { dec: true })}` : `You owe ${inr(-v, { dec: true })}`}</p>
      <div class="block" style="padding:0">${items.slice(0, 20).map(i => `<div class="mini-row"><span>${esc(i.label)}<small>${esc(dlabel(i.date))} · ${esc(i.txt)}</small></span><b class="${i.v > 0 ? 'okt' : 'badt'}">${i.v > 0 ? '+' : '−'}${inr(Math.abs(i.v), { dec: true })}</b></div>`).join('') || '<div class="empty" style="padding:16px">Nothing yet.</div>'}</div>
      <div class="btns ${Math.abs(v) >= 1 ? 'two' : 'two'}">${Math.abs(v) >= 1 ? `<button class="btn" data-a="remind">${v > 0 ? 'Send reminder' : 'Share'}</button><button class="btn primary" data-a="settle">Settle up</button>` : '<button class="btn danger" data-a="del">Remove</button><button class="btn" data-a="close">Close</button>'}</div>`);
    s.el.addEventListener('click', async e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'close') return s.close();
      if (b.dataset.a === 'settle') { s.close(); return settleSheet(pid, after); }
      if (b.dataset.a === 'del') { M.people = M.people.filter(x => x.id !== pid); save(); s.close(); if (after) after(); refresh(); return; }
      if (b.dataset.a === 'remind') {
        const text = v > 0 ? `Hi ${p.name}, quick reminder: you owe me ${inr(v, { dec: true })} for ${items.filter(i => i.v > 0).slice(0, 3).map(i => i.label).join(', ')}. Thanks!` : `Hi ${p.name}, I owe you ${inr(-v, { dec: true })}. Sending it now.`;
        try { if (P.Share) await P.Share.share({ text, dialogTitle: 'Send to ' + p.name }); else if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast('Message copied'); } } catch (err) { /* cancelled */ }
      }
    });
  }
  function settleSheet(pid, after) {
    const v = owes(pid); const dir = v > 0 ? 'in' : 'out';
    let acc = pickAcc({});
    const s = sheet(`<h2>Settle with ${esc(personName(pid))}</h2><p class="sub">${dir === 'in' ? 'They paid you back' : 'You paid them back'}.</p>
      <div class="amt"><span>₹</span><input id="sv" inputmode="decimal" value="${Math.abs(v)}"></div>
      ${M.accounts.length ? `<div class="sect" style="margin-top:4px">${dir === 'in' ? 'Into' : 'From'}</div><div id="sa"></div>` : ''}
      <div class="btns"><button class="btn primary" data-a="ok">Save</button></div>`);
    const paint = () => { const box = $('#sa', s.el); if (box) box.innerHTML = accChips(acc); };
    paint();
    s.el.addEventListener('click', e => {
      const a = e.target.closest('[data-acc]'); if (a) { acc = a.dataset.acc; return paint(); }
      if (!e.target.closest('[data-a="ok"]')) return;
      const amt = num($('#sv', s.el).value); if (!amt || amt <= 0) { toast('Enter the amount'); return; }
      M.settles.push({ id: uid(), pid, dir, amount: r2(amt), acc, date: dkey(new Date()), at: Date.now() });
      save(); s.close(); if (after) after(); refresh(); toast(`Settled ${inr(amt)} with ${personName(pid)}`);
    });
  }

  /* ---------- for the daily check-in and weekly scorecard ---------- */
  function dayOnPace(k) {
    if (!M.setup || !M.txns.length) return null;
    const first = M.txns.reduce((m, t) => (t.date < m ? t.date : m), k);
    if (k < first || k > dkey(new Date())) return null;
    const s = cycleStart(parseKey(k)), e = cycleEnd(s);
    const sk = dkey(s);
    const spent = M.txns.filter(t => !isIncome(t) && t.date >= sk && t.date <= k).reduce((a, t) => a + own(t), 0);
    const total = Math.round((e - s) / 864e5) + 1, el = Math.round((parseKey(k) - s) / 864e5) + 1;
    return spent <= budgetFor(s) * el / total;
  }
  function weekSpend(start) {
    if (!M.setup) return null;
    const a = dkey(start), b = dkey(addDays(start, 6));
    const spent = M.txns.filter(t => !isIncome(t) && t.date >= a && t.date <= b).reduce((x, t) => x + own(t), 0);
    const s = cycleStart(start), e = cycleEnd(s);
    return { spent, pace: budgetFor(s) / (Math.round((e - s) / 864e5) + 1) * 7, locked: M.lockOn && !unlocked };
  }

  /* ---------- home-screen widget ---------- */
  function widgetData() {
    if (sealed) return { money: true, locked: true, left: 0, safe: 0 };
    if (!M.setup) return { money: false };
    const st = stats();
    return { money: true, locked: !!M.lockOn, left: Math.round(st.left), safe: Math.round(Math.max(0, st.safe - st.spentToday)) };
  }

  /* ---------- statement PDFs (PhonePe → Statement → share or import) ---------- */
  let pdfjsP = null;
  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (!pdfjsP) pdfjsP = new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = 'lib/pdf.min.js';
      s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js'; res(window.pdfjsLib); };
      s.onerror = () => { pdfjsP = null; rej(new Error('pdf reader missing')); };
      document.head.appendChild(s);
    });
    return pdfjsP;
  }
  // Turns every PDF page into text lines. Cells far apart on a line are joined with " | ".
  async function pdfLines(bytes, password) {
    const lib = await loadPdfJs();
    const doc = await lib.getDocument({ data: bytes, password, isEvalSupported: false }).promise;
    const lines = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const tc = await (await doc.getPage(p)).getTextContent();
      const rows = [];
      tc.items.forEach(i => {
        const s = String(i.str || '').trim(); if (!s) return;
        const it = { s, x: i.transform[4], y: i.transform[5], w: i.width || 0 };
        let r = rows.find(z => Math.abs(z.y - it.y) <= 3);
        if (!r) { r = { y: it.y, items: [] }; rows.push(r); }
        r.items.push(it);
      });
      rows.sort((a, b) => b.y - a.y).forEach(r => {
        r.items.sort((a, b) => a.x - b.x);
        let out = '', end = null;
        r.items.forEach(it => { if (end != null) { const gap = it.x - end; out += gap > 8 ? ' | ' : gap > 1.5 ? ' ' : ''; } out += it.s; end = it.x + it.w; });
        lines.push(out);
      });
    }
    return lines;
  }
  async function readPdf(bytes) {
    let password;
    for (let tries = 0; tries < 4; tries++) {
      try { return await pdfLines(bytes.slice(), password); } catch (e) {
        if (!e || e.name !== 'PasswordException') throw e;
        password = await promptText(tries ? 'That password didn\'t open the PDF. Try again' : 'This PDF has a password', { placeholder: 'PDF password', ok: 'Open' });
        if (!password) return null;
      }
    }
    return null;
  }
  const DATE_RE = /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? (\d{1,2}),? (\d{4})$/i;
  function parseStatement(lines) {
    const out = []; let cur = null;
    for (const line of lines) {
      const cells = line.split(' | ').map(c => c.trim()).filter(Boolean);
      if (!cells.length) continue;
      const m = cells[0].match(DATE_RE);
      if (m) {
        const ti = cells.findIndex(c => /^(debit|credit)$/i.test(c));
        if (ti < 1) { cur = null; continue; }
        const am = cells.slice(ti + 1).join(' ').match(/([\d,]+(?:\.\d{1,2})?)/);
        cur = { date: new Date(+m[3], MONTHS3.indexOf(m[1].slice(0, 3).toLowerCase()), +m[2]), details: cells.slice(1, ti).join(' '), dir: cells[ti].toLowerCase(), amount: am ? parseFloat(am[1].replace(/,/g, '')) : 0 };
        if (cur.amount > 0) out.push(cur); else cur = null;
        continue;
      }
      if (!cur) continue;
      const l = cells.join(' ');
      let x;
      if (/^page \d+ of \d+|system generated|^date\b.*amount$/i.test(l)) continue;
      let known = false;
      if ((x = cells[0].match(/^(\d{1,2}):(\d{2})\s*([ap]m)$/i))) {
        cur.time = `${pad((+x[1] % 12) + (/p/i.test(x[3]) ? 12 : 0))}:${x[2]}`; known = true;
        const rest = cells.slice(1).join(' ');
        if (rest && !cur.ref && !/transaction id|utr no/i.test(rest)) cur.details += ' ' + rest; // the payee name wrapped onto the time line
      }
      if ((x = l.match(/transaction id\s*:?\s*(\S+)/i))) { cur.ref = x[1]; known = true; }
      if ((x = l.match(/utr no\.?\s*:?\s*(\S+)/i))) { cur.utr = x[1]; known = true; }
      if ((x = l.match(/^(?:paid by|credited to|debited from)\s+(\S+)/i))) { cur.acct = x[1]; known = true; }
      if (!known && !cur.ref && cells.length === 1) cur.details += ' ' + l; // a long name that wrapped
    }
    return out;
  }
  const last4 = s => (String(s || '').match(/(\d{4})\D*$/) || [])[1] || '';
  const tidy = s => {
    let n = String(s || '').replace(/\s+/g, ' ').replace(/\b(private limited|pvt\.? ltd\.?|limited|ltd\.?)\b/ig, '').replace(/[\s\-–,]+$/, '').trim();
    if (n.length > 3 && n === n.toUpperCase() && /[A-Z]{3}/.test(n)) n = n.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase());
    return n.slice(0, 40);
  };
  function classify(r, ownAccts) {
    const d = r.details.replace(/\s+/g, ' ').trim(); let m;
    const has = id => (M.cats.some(c => c.id === id) ? id : null);
    if (r.dir === 'credit') {
      m = d.match(/^(?:received from|refund from|cashback from|credited by|money received from)\s+(.*)$/i);
      const payee = tidy(m ? m[1] : d);
      return { type: 'income', payee, catId: /refund|cashback/i.test(d) ? 'refund' : guessCat(payee, '', 'income') };
    }
    if ((m = d.match(/^(?:transfer(?:red)? to|self transfer to)\s+(.*)$/i))) {
      const to = last4(m[1]);
      if (to && ownAccts.has(to)) return { kind: 'transfer', to, payee: `To ••${to}` };
      return { type: 'expense', payee: tidy(m[1]), catId: null };
    }
    if ((m = d.match(/^invested in\s+(.*)$/i))) return { type: 'expense', payee: tidy(m[1]), catId: has('invest') || guessCat(m[1], '', 'expense') };
    if ((m = d.match(/^mobile recharged?\s*(.*)$/i))) return { type: 'expense', payee: tidy('Mobile recharge ' + m[1]), catId: has('bills') };
    if ((m = d.match(/^(?:bill paid|paid bill|bill payment)\s*(?:to|for)?\s*(.*)$/i))) return { type: 'expense', payee: tidy(m[1] || 'Bill'), catId: guessCat(m[1], '', 'expense') || has('bills') };
    m = d.match(/^(?:paid to|payment to|sent to|money sent to|paid)\s+(.*)$/i);
    const payee = tidy(m ? m[1] : d);
    return { type: 'expense', payee, catId: guessCat(payee, '', 'expense') };
  }
  function isDupeStmt(it) {
    if (it.ref && M.txns.some(t => t.ref && (t.ref === it.ref || t.ref === it.utr) || (t.utr && t.utr === it.utr))) return true;
    if (it.utr && M.txns.some(t => t.ref === it.utr)) return true;
    const k = norm(it.payee).slice(0, 6); const dk = dkey(it.date);
    return M.txns.some(t => t.date === dk && Math.abs(t.amount - it.amount) < 0.01 && (norm(t.payee).slice(0, 6) === k || !t.ref && t.src === 'screenshot' && norm(t.payee).split(' ')[0] === norm(it.payee).split(' ')[0]));
  }
  async function importPdf(bytes) {
    if (!M.setup) { toast('Set up Money first, then import the statement'); return setupView(); }
    toast('Reading statement…');
    let lines;
    try { lines = await readPdf(bytes); } catch (e) { toast(String(e && e.message || '').includes('missing') ? 'PDF reading is missing from this build. Install the latest Vyora APK.' : 'This PDF couldn\'t be read. Try a screenshot of the statement instead.'); return; }
    if (!lines) return;
    const rows = parseStatement(lines);
    if (!rows.length) { toast("Couldn't find payments in this PDF. PhonePe statements work best."); return; }
    statementSheet(rows);
  }

  function statementSheet(rows) {
    const ownAccts = new Set(rows.map(r => last4(r.acct)).filter(Boolean));
    const items = rows.map(r => {
      const c = classify(r, ownAccts);
      const it = Object.assign({}, r, c, { from: last4(r.acct) });
      it.dupe = it.kind === 'transfer' ? M.transfers.some(x => x.ref && x.ref === it.ref) : isDupeStmt(it);
      it.on = !it.dupe; it.auto = !!it.catId;
      return it;
    });
    const fresh = items.filter(i => !i.dupe);
    const transfers = fresh.filter(i => i.kind === 'transfer');
    const pays = fresh.filter(i => i.kind !== 'transfer');
    // Payees the app could not place, grouped so one tap sorts all payments to the same person or shop.
    const groups = {};
    pays.filter(i => !i.catId && i.type === 'expense').forEach(i => { const k = norm(i.payee) || i.payee; (groups[k] = groups[k] || { k, payee: i.payee, items: [], catId: null, on: true }).items.push(i); });
    const gList = Object.values(groups).sort((a, b) => b.items.length - a.items.length || b.items.reduce((s, i) => s + i.amount, 0) - a.items.reduce((s, i) => s + i.amount, 0));
    const amap = {};
    [...ownAccts].forEach(l4 => { const a = M.accounts.find(x => x.last4 === l4); amap[l4] = a ? a.id : null; });
    const dates = rows.map(r => r.date).sort((a, b) => a - b);
    const outV = rows.filter(r => r.dir === 'debit' && !(classify(r, ownAccts).kind === 'transfer')).reduce((s, r) => s + r.amount, 0);
    const inV = rows.filter(r => r.dir === 'credit').reduce((s, r) => s + r.amount, 0);
    let showAuto = false;
    const s = sheet(`<h2>Statement</h2><p class="sub">${esc(short(dates[0]))} – ${esc(short(dates[dates.length - 1]))}${dates[0].getFullYear() !== new Date().getFullYear() ? ' ' + dates[0].getFullYear() : ''} · ${rows.length} payments</p>
      <div class="stats"><div class="stat"><div class="k">Money out</div><div class="v sm">${inr(outV)}</div></div><div class="stat"><div class="k">Money in</div><div class="v sm">${inr(inV)}</div></div></div>
      ${items.length - fresh.length ? `<p class="hint">${items.length - fresh.length} already in the app, so they're skipped.</p>` : ''}
      <div id="stbody"></div>
      <div class="btns"><button class="btn primary" data-a="saveall" id="stsave"></button></div>`);
    const row = (i, idx) => `<div class="brow ${i.on ? '' : 'off'}"><button class="bck ${i.on ? 'on' : ''}" data-tog="${idx}" aria-label="Include">${ic('check')}</button>
      <span class="bm"><b>${esc(i.payee || 'Unknown')}</b><span>${esc(dlabel(dkey(i.date)))}${i.time ? ' · ' + i.time : ''}${i.type === 'income' ? ' · income' : ''}</span>
      <button class="bcat" data-icp="${idx}">${i.catId ? `${cIcon(cat(i.catId))} ${esc(cat(i.catId).name)}` : 'Pick category'}</button></span>
      <span class="txa ${i.type === 'income' ? 'in' : ''}">${i.type === 'income' ? '+' : '−'}${inr(i.amount, { dec: true })}</span></div>`;
    const paint = () => {
      const autoList = pays.filter(i => i.auto);
      const left = gList.filter(g => g.on && !g.catId).length;
      $('#stbody', s.el).innerHTML = `
        ${ownAccts.size ? `<div class="sect">Accounts in this statement</div><div class="block" style="padding:4px 14px 10px">${[...ownAccts].map(l4 => `<div class="stacc"><span><b>••${l4}</b><small>${(n => `${n} payment${n === 1 ? '' : 's'}`)(rows.filter(r => last4(r.acct) === l4).length)}</small></span><div class="accchips">${M.accounts.map(a => `<button class="catchip ${amap[l4] === a.id ? 'on' : ''}" data-am="${l4}" data-acc-id="${a.id}"><span>${accIcon(a)}</span>${esc(a.name)}</button>`).join('')}<button class="catchip ${amap[l4] ? '' : 'on'}" data-am="${l4}" data-acc-id="">Don't track</button><button class="catchip add" data-newacc="${l4}">+ New</button></div></div>`).join('')}</div>
          <p class="hint" style="margin-top:6px">Old payments don't change today's balances. Only ones after you set a balance do.</p>` : ''}
        ${gList.length ? `<div class="sect"><span>Pick a category · ${left} left</span>${left ? '<button class="linkbtn" data-a="restother">Rest to Other</button>' : ''}</div>
          <div class="block" style="padding:0">${gList.map((g, gi) => `<div class="brow ${g.on ? '' : 'off'}"><button class="bck ${g.on ? 'on' : ''}" data-gtog="${gi}" aria-label="Include">${ic('check')}</button>
            <span class="bm"><b>${esc(g.payee || 'Unknown')}</b><span>${g.items.length > 1 ? `${g.items.length} payments` : esc(dlabel(dkey(g.items[0].date)))}</span>
            <button class="bcat ${g.catId ? '' : 'need'}" data-gcp="${gi}">${g.catId ? `${cIcon(cat(g.catId))} ${esc(cat(g.catId).name)}` : 'Pick category'}</button></span>
            <span class="txa">−${inr(g.items.reduce((a, i) => a + i.amount, 0), { dec: true })}</span></div>`).join('')}</div>` : ''}
        <button class="sttoggle" data-a="auto">${ic(showAuto ? 'chevU' : 'chevD')}<span>Sorted automatically · ${autoList.length}</span></button>
        ${showAuto ? `<div class="block" style="padding:0">${autoList.map(i => row(i, items.indexOf(i))).join('')}</div>` : ''}
        ${transfers.length ? `<div class="sect">Between your own accounts · not spending</div><div class="block" style="padding:0">${transfers.map(i => `<div class="mini-row"><span>••${i.from} → ••${i.to}<small>${esc(dlabel(dkey(i.date)))}</small></span><b>${inr(i.amount)}</b></div>`).join('')}</div>` : ''}`;
      const n = pays.filter(i => i.auto ? i.on : (groups[norm(i.payee) || i.payee] || {}).on).length;
      const b = $('#stsave', s.el); b.textContent = n ? `Add ${n} payment${n > 1 ? 's' : ''}` : 'Nothing to add'; b.disabled = !n && !transfers.length;
    };
    paint();
    s.el.addEventListener('click', async e => {
      const t = e.target;
      const am = t.closest('[data-am]'); if (am) { amap[am.dataset.am] = am.dataset.accId || null; return paint(); }
      const na = t.closest('[data-newacc]'); if (na) { const l4 = na.dataset.newacc; return accountSheet(null, { last4: l4, name: `Bank ••${l4}` }, a => { amap[l4] = a.id; paint(); }); }
      const tg = t.closest('[data-tog]'); if (tg) { const i = items[+tg.dataset.tog]; i.on = !i.on; return paint(); }
      const gt = t.closest('[data-gtog]'); if (gt) { const g = gList[+gt.dataset.gtog]; g.on = !g.on; return paint(); }
      const gc = t.closest('[data-gcp]'); if (gc) { const g = gList[+gc.dataset.gcp]; return catPicker('expense', g.catId, id => { g.catId = id; g.on = true; paint(); }); }
      const icp = t.closest('[data-icp]'); if (icp) { const i = items[+icp.dataset.icp]; return catPicker(i.type, i.catId, id => { pays.filter(x => x.auto && x.type === i.type && norm(x.payee) === norm(i.payee)).forEach(x => { x.catId = id; x.changed = true; }); paint(); }); }
      const a = t.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'auto') { showAuto = !showAuto; return paint(); }
      if (a.dataset.a === 'restother') { gList.forEach(g => { if (g.on && !g.catId) g.catId = 'other'; }); return paint(); }
      if (a.dataset.a === 'saveall') {
        const missing = gList.filter(g => g.on && !g.catId).length;
        if (missing) { toast(`Pick a category for ${missing} payee${missing > 1 ? 's' : ''}, or tap "Rest to Other"`); return; }
        let added = 0, spent = 0;
        gList.forEach(g => { g.items.forEach(i => { i.catId = g.catId; i.on = g.on; }); if (g.on && g.catId !== 'other') M.rules[norm(g.payee)] = g.catId; });
        pays.forEach(i => { if (i.changed && i.type === 'expense') M.rules[norm(i.payee)] = i.catId; });
        pays.filter(i => i.on).forEach(i => {
          const tx = { id: uid(), type: i.type, amount: i.amount, catId: i.catId, payee: i.payee, note: '', date: dkey(i.date), at: Date.now(), src: 'statement', ref: i.ref || '', utr: i.utr || '', acc: amap[i.from] || null, time: i.time || '' };
          M.txns.push(tx); added++;
          if (i.type === 'expense') { spent += i.amount; autoLinkBill(tx); }
        });
        transfers.forEach(i => { if (amap[i.from] && amap[i.to]) M.transfers.push({ id: uid(), from: amap[i.from], to: amap[i.to], amount: i.amount, date: dkey(i.date), at: Date.now(), ref: i.ref || '' }); });
        save(); s.close();
        insMode = 'month'; insMonth = new Date(dates[dates.length - 1].getFullYear(), dates[dates.length - 1].getMonth(), 1);
        openMoney('insights'); checkAlerts();
        toast(`Added ${added} payments · ${inr(spent)} spent`);
      }
    });
  }
  const b64bytes = b64 => { const bin = atob(String(b64).replace(/^data:[^,]*,/, '')); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };

  /* ---------- history: month calendar and year ---------- */
  let insMode = 'cycle', insMonth = null, insYear = null;
  function rangeStats(a, b) {
    const tx = M.txns.filter(t => t.date >= a && t.date <= b);
    const spent = { needs: 0, wants: 0, savings: 0 }; let income = 0; const byDay = {}, byCat = {}, payees = {};
    tx.forEach(t => {
      if (isIncome(t)) { income += t.amount; return; }
      const v = own(t); spent[cat(t.catId).group || 'wants'] += v;
      byDay[t.date] = (byDay[t.date] || 0) + v; byCat[t.catId] = (byCat[t.catId] || 0) + v;
      if (t.payee) { const k = t.payee.trim(); payees[k] = payees[k] || { v: 0, n: 0 }; payees[k].v += v; payees[k].n++; }
    });
    return { tx, spent, total: spent.needs + spent.wants + spent.savings, income, byDay, byCat, payees };
  }
  const kfmt = v => v >= 100000 ? (v / 100000).toFixed(v >= 1e6 ? 0 : 1).replace(/\.0$/, '') + 'L' : v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'k' : String(Math.round(v));
  function breakdownHtml(r) {
    const cats = Object.entries(r.byCat).sort((a, b) => b[1] - a[1]);
    const top = cats.slice(0, 7); const otherV = cats.slice(7).reduce((a, x) => a + x[1], 0);
    const maxC = Math.max(1, ...top.map(x => x[1]), otherV);
    const topP = Object.entries(r.payees).sort((a, b) => b[1].v - a[1].v).slice(0, 5);
    const denom = r.total || 1;
    return `<div class="sect">Needs, wants &amp; savings</div>
      <div class="block" style="padding:14px 16px"><div class="sbar">${GKEYS.filter(g => r.spent[g] > 0).map(g => `<i style="width:${(r.spent[g] / denom * 100).toFixed(2)}%;background:${GROUPS[g].color}"></i>`).join('')}</div>
        <div class="mlegend">${GKEYS.map(g => `<span><i style="background:${GROUPS[g].color}"></i>${GROUPS[g].name} ${inr(r.spent[g])} · ${Math.round(r.spent[g] / denom * 100)}%</span>`).join('')}</div></div>
      <div class="sect">Where it went</div>
      <div class="block" style="padding:6px 0">${top.map(([id, v]) => { const c = cat(id); return `<div class="catrow"><span class="ce">${cIcon(c)}</span><span class="cn">${esc(c.name)}<i style="width:${(v / maxC * 100).toFixed(1)}%;background:${GROUPS[c.group || 'wants'].color}"></i></span><span class="cv">${inr(v)}<small>${Math.round(v / denom * 100)}%</small></span></div>`; }).join('')}
        ${otherV ? `<div class="catrow"><span class="ce">…</span><span class="cn">Everything else<i style="width:${(otherV / maxC * 100).toFixed(1)}%;background:var(--faint)"></i></span><span class="cv">${inr(otherV)}</span></div>` : ''}
        ${top.length ? '' : '<div class="empty" style="padding:16px">No spending in this period.</div>'}</div>
      ${topP.length ? `<div class="sect">Top payees</div><div class="block" style="padding:0">${topP.map(([n, x]) => `<div class="mini-row"><span>${esc(n)}<small>${x.n} payment${x.n > 1 ? 's' : ''}</small></span><b>${inr(x.v)}</b></div>`).join('')}</div>` : ''}`;
  }
  const insSeg = () => `<div class="seg">${(isMonthly() ? [['cycle', 'Month'], ['year', 'Year']] : [['cycle', 'Cycle'], ['month', 'Month'], ['year', 'Year']]).map(([k, n]) => `<button class="${insMode === k ? 'on' : ''}" data-im="${k}">${n}</button>`).join('')}</div>`;
  function monthView() {
    const m0 = insMonth || new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const y = m0.getFullYear(), mo = m0.getMonth(), days = dim(y, mo);
    const a = dkey(m0), b = dkey(new Date(y, mo, days));
    const r = rangeStats(a, b);
    const t0 = today0(); const isCur = y === t0.getFullYear() && mo === t0.getMonth();
    const elapsed = isCur ? t0.getDate() : days;
    const vals = Object.values(r.byDay); const max = Math.max(1, ...vals);
    const lead = (new Date(y, mo, 1).getDay() - S.weekStart + 7) % 7;
    const wd = []; for (let i = 0; i < 7; i++) wd.push(WD[(S.weekStart + i) % 7][0]);
    const noSpend = Array.from({ length: elapsed }, (_, i) => dkey(new Date(y, mo, i + 1))).filter(k => !r.byDay[k]).length;
    const cells = [];
    for (let i = 0; i < lead; i++) cells.push('<span></span>');
    for (let d = 1; d <= days; d++) {
      const k = dkey(new Date(y, mo, d)); const v = r.byDay[k] || 0; const fut = new Date(y, mo, d) > t0;
      const op = v ? (0.18 + 0.82 * Math.sqrt(v / max)).toFixed(2) : 0;
      cells.push(`<button class="cd ${fut ? 'fut' : ''} ${k === dkey(t0) ? 'td' : ''} ${op >= 0.5 ? 'dk' : ''}" data-cday="${k}" ${fut ? 'disabled' : ''} aria-label="${d} ${MONTHS[mo]}: ${v ? inr(v) : 'no spending'}"><i style="opacity:${op}"></i><b>${d}</b><em>${v ? kfmt(v) : ''}</em></button>`);
    }
    view.innerHTML = topbarM('Insights') + `<div class="page">${insSeg()}
      <div class="cal-head" style="padding:4px 0 10px"><button data-mm="-1" aria-label="Previous month">${ic('chevL')}</button><span class="m" style="font-size:24px">${MONTHS[mo]} ${y}</span><button data-mm="1" aria-label="Next month" ${isCur ? 'disabled style="opacity:.3"' : ''}>${ic('chevR')}</button></div>
      <div class="stats">
        <div class="stat"><div class="k">Spent</div><div class="v sm">${inr(r.total)}</div><div class="s">${inr(r.total / Math.max(1, elapsed))} a day on average</div></div>
        <div class="stat"><div class="k">Income</div><div class="v sm">${inr(r.income)}</div><div class="s">${r.income ? `${r.income - r.total >= 0 ? 'kept' : 'short by'} ${inr(Math.abs(r.income - r.total))}` : 'no income logged'}</div></div>
      </div>
      <div class="chart-card" style="margin-top:12px"><div class="calm">${wd.map(x => `<span class="wh">${x}</span>`).join('')}${cells.join('')}</div>
        <div class="heat-legend" style="margin-top:8px"><span>${noSpend} no-spend day${noSpend === 1 ? '' : 's'} · tap a day</span><span class="lv">Less <i style="background:var(--accent);opacity:.2"></i><i style="background:var(--accent);opacity:.55"></i><i style="background:var(--accent)"></i> More</span></div></div>
      ${breakdownHtml(r)}
    </div>`;
  }
  function yearView() {
    const y = insYear || new Date().getFullYear();
    const r = rangeStats(`${y}-01-01`, `${y}-12-31`);
    const t0 = today0();
    const months = Array.from({ length: 12 }, (_, i) => { const mr = rangeStats(dkey(new Date(y, i, 1)), dkey(new Date(y, i, dim(y, i)))); return { i, v: mr.total, inc: mr.income, fut: new Date(y, i, 1) > t0 }; });
    const withData = months.filter(m => m.v > 0);
    const max = Math.max(1, ...months.map(m => m.v));
    const hi = withData.slice().sort((a, b) => b.v - a.v)[0], lo = withData.slice().sort((a, b) => a.v - b.v)[0];
    const firstYear = M.txns.reduce((m, t) => Math.min(m, +t.date.slice(0, 4)), t0.getFullYear());
    view.innerHTML = topbarM('Insights') + `<div class="page">${insSeg()}
      <div class="cal-head" style="padding:4px 0 10px"><button data-yy="-1" aria-label="Previous year" ${y <= firstYear ? 'disabled style="opacity:.3"' : ''}>${ic('chevL')}</button><span class="m" style="font-size:24px">${y}</span><button data-yy="1" aria-label="Next year" ${y >= t0.getFullYear() ? 'disabled style="opacity:.3"' : ''}>${ic('chevR')}</button></div>
      <div class="stats">
        <div class="stat"><div class="k">Spent</div><div class="v sm">${inr(r.total)}</div><div class="s">${withData.length ? `${inr(r.total / withData.length)} a month on average` : 'nothing yet'}</div></div>
        <div class="stat"><div class="k">Income</div><div class="v sm">${inr(r.income)}</div><div class="s">${r.income ? `${Math.round((r.income - r.spent.needs - r.spent.wants) / r.income * 100)}% kept after needs & wants` : 'no income logged'}</div></div>
      </div>
      <div class="sect">Each month · tap to open</div>
      <div class="chart-card"><div class="ybars">${months.map(m => `<button class="yb ${m.fut ? 'fut' : ''}" data-mon="${m.i}" ${m.fut ? 'disabled' : ''} aria-label="${MONTHS[m.i]}: ${inr(m.v)}"><em>${m.v ? kfmt(m.v) : ''}</em><span class="col"><i style="height:${(m.v / max * 100).toFixed(1)}%"></i></span><span class="hl">${MONTHS[m.i][0]}</span></button>`).join('')}</div>
        ${hi && withData.length > 1 ? `<p class="hint" style="margin:10px 0 0">Highest: <b>${MONTHS[hi.i]}</b> ${inr(hi.v)} · Lowest: <b>${MONTHS[lo.i]}</b> ${inr(lo.v)}</p>` : ''}</div>
      ${breakdownHtml(r)}
    </div>`;
  }
  function daySheet(k) {
    const list = M.txns.filter(t => t.date === k).sort((a, b) => (a.time || '').localeCompare(b.time || '') || a.at - b.at);
    const out = list.filter(t => !isIncome(t)).reduce((a, t) => a + own(t), 0), inc = list.filter(isIncome).reduce((a, t) => a + t.amount, 0);
    const s = sheet(`<h2>${esc(parseKey(k).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }))}</h2>
      <p class="sub">${out ? `${inr(out)} spent` : 'No spending'}${inc ? ` · ${inr(inc)} received` : ''}</p>
      <div class="block" style="padding:0">${list.map(txRow).join('') || '<div class="empty" style="padding:18px">A no-spend day 🎉</div>'}</div>`);
    s.el.addEventListener('click', e => { const tx = e.target.closest('[data-tx]'); if (tx) { s.close(); setTimeout(() => entrySheet({ id: tx.dataset.tx }), 120); } });
  }

  /* ---------- routing ---------- */
  function renderTab(tab) {
    mTab = tab;
    if (M.lockOn && !unlocked) return lockView();
    ({ home: homeView, txns: txnsView, budget: budgetView, insights: insightsView, settings: settingsView })[tab]();
  }
  function refresh() { if ($('#layer > .screen')) return; if (S.mode === 'money' && currentTab.startsWith('m-')) { const t = view.scrollTop; renderTab(mTab); view.scrollTop = t; } else if (currentTab === 'home') rerenderKeepScroll(); try { paintCtxAct(); } catch (e) { /* shell not ready */ } }
  async function handleClick(e) {
    const t = e.target;
    const xb = t.closest('[data-a],[data-loan],[data-debt],[data-subbill]'); if (xb && await extrasClick(xb)) return;
    if (t.closest('[data-a="hideamt"]')) { M.hide = !M.hide; save(); refresh(); toast(M.hide ? 'Amounts hidden' : 'Amounts shown'); return; }
    if (t.closest('[data-a="safewhy"]')) {
      const st = stats(); const sp = Math.max(0, st.safe - st.spentToday);
      return confirmBox('How "safe to spend" works', M.hide ? 'Show amounts (eye button) to see the numbers.' : `Budget left this period: ${inr(st.left)}\nKept aside for upcoming bills and savings: ${inr(st.reserve || 0)}\nDays left including today: ${st.daysLeft}\n\n(${inr(st.left)} − ${inr(st.reserve || 0)}) ÷ ${st.daysLeft} days = ${inr(st.safe)} per day\nSpent today: ${inr(st.spentToday)} → ${inr(sp)} left today.\n\nThis is a guide from your budget, not your bank balance.`, [{ label: 'Got it', cls: 'primary', value: 1 }]);
    }
    const tx = t.closest('[data-tx]'); if (tx) return entrySheet({ id: tx.dataset.tx });
    const pay = t.closest('[data-pay]'); if (pay) { const bill = M.bills.find(b => b.id === pay.dataset.pay); markPaid(bill, parseKey(pay.dataset.due)); refresh(); const st = stats(); toast(`${bill.name} paid · ${inr(st.left)} left`); return; }
    const bl = t.closest('[data-bill]'); if (bl) return billSheet(M.bills.find(b => b.id === bl.dataset.bill));
    const gotab = t.closest('[data-go]'); if (gotab) { currentTab = 'm-' + gotab.dataset.go; renderTabs(); render(); view.scrollTop = 0; return; }
    const f = t.closest('[data-f]'); if (f && mTab === 'txns') { txFilter = f.dataset.f; return refresh(); }
    const mo = t.closest('[data-mo]'); if (mo) { mOff = +mo.dataset.mo === 0 ? 0 : Math.min(0, mOff + +mo.dataset.mo); tap(); const sc = view.scrollTop; refresh(); view.scrollTop = Math.min(sc, 0); return; }
    const im = t.closest('[data-im]'); if (im) { insMode = im.dataset.im; view.scrollTop = 0; return refresh(); }
    const mm = t.closest('[data-mm]'); if (mm) { const b0 = insMonth || new Date(new Date().getFullYear(), new Date().getMonth(), 1); insMonth = new Date(b0.getFullYear(), b0.getMonth() + +mm.dataset.mm, 1); return refresh(); }
    const yy = t.closest('[data-yy]'); if (yy) { insYear = (insYear || new Date().getFullYear()) + +yy.dataset.yy; return refresh(); }
    const mon = t.closest('[data-mon]'); if (mon) { insMonth = new Date(insYear || new Date().getFullYear(), +mon.dataset.mon, 1); insMode = 'month'; view.scrollTop = 0; return refresh(); }
    const cday = t.closest('[data-cday]'); if (cday) return daySheet(cday.dataset.cday);

    const sp = t.closest('[data-sp]'); if (sp && mTab === 'budget') { const [a, b, c] = sp.dataset.sp.split(',').map(Number); M.split = { needs: a, wants: b, savings: c }; save(); return refresh(); }
    const acct = t.closest('[data-acct]'); if (acct) return accountSheet(accOf(acct.dataset.acct));
    const gl = t.closest('[data-goal]'); if (gl) return goalSheet(M.goals.find(g => g.id === gl.dataset.goal));
    const ga = t.closest('[data-gadd]'); if (ga) { const g = M.goals.find(x => x.id === ga.dataset.gadd); return entrySheet({ catId: M.cats.some(c => c.id === 'save') ? 'save' : (M.cats.find(c => c.group === 'savings') || {}).id, goal: g.id, payee: g.name }); }
    const lim = t.closest('[data-lim]'); if (lim) return limitSheet(lim.dataset.lim);
    const ec = t.closest('[data-ecat]'); if (ec) return catSheet(M.cats.find(c => c.id === ec.dataset.ecat));
    const ac = t.closest('[data-acat]'); if (ac) return catSheet(null, ac.dataset.acat);
    const b = t.closest('[data-a]'); if (!b) return;
    switch (b.dataset.a) {
      case 'add': return M.setup ? entrySheet({}) : setupView();
      case 'scan': return M.setup ? pickScreenshots() : setupView();
      case 'upipay': return scanPay();
      case 'bankhub': return bankHub();
      case 'smspaste': return smsSheet();
      case 'pdf': return M.setup ? pickScreenshots(true) : setupView();
      case 'txclear': txFilter = 'all'; txQuery = ''; return refresh();
      case 'salary': return salarySheet(mOff);
      case 'tagplaces': M.tagPlaces = M.tagPlaces === false; save(); refresh(); return toast(M.tagPlaces ? 'New expenses will save the area' : 'Places are not saved');
      case 'extramoney': return extraMoneySheet(mOff);
      case 'salmode': M.salaryMode = !M.salaryMode; save(); refresh(); return toast(M.salaryMode ? 'Each month\'s salary is now that month\'s money' : 'Every month uses the fixed budget');
      case 'cbud': { const st = stats(mOff); return amountSheet(`Budget for ${periodName(st.s)}`, st.budget, v => { M.budgets[dkey(st.s)] = v; save(); refresh(); }, `${short(st.s)} – ${short(st.e)} only`); }
      case 'dbud': return amountSheet('Monthly budget', M.budget, v => { M.budget = v; save(); refresh(); }, `Used for each new ${pWord()}`);
      case 'day': return dayPicker();
      case 'custom': return customSplit();
      case 'addbill': return billSheet(null);
      case 'lock': return toggleLock();
      case 'csv': return exportCsv();
      case 'backup': return exportBackup();
      case 'rules': return rulesSheet();
      case 'addacc': return accountSheet(null);
      case 'transfer': return transferSheet();
      case 'addgoal': return goalSheet(null);
      case 'friends': return friendsSheet();
      case 'report': return reportSheet(mTab === 'home' || mTab === 'insights' ? mOff : -1);
      case 'alerts': M.alertsOn = M.alertsOn === false; save(); return refresh();
      case 'wipe':
        if (await confirmBox('Delete all money data?', `${M.txns.length} entries and ${M.bills.length} bills will be removed from this phone. Make a backup first if you might need them.`, [{ label: 'Delete everything', cls: 'danger', value: 1 }, { label: 'Cancel', cls: 'ghost', value: 0 }])) { M = fresh(); save(); scheduleBillReminders(); refresh(); toast('Money data deleted'); }
    }
  }

  /* ---------- muscle-side summary ---------- */
  function todayChip() {
    if (!M.setup) return '';
    if (M.lockOn) return `<button class="moneychip" data-a="money">${ic('lock')}<span><b>Money</b> · tap to unlock</span>${ic('chevR', 'chev')}</button>`;
    const st = stats();
    return `<button class="moneychip" data-a="money"><span class="rs">₹</span><span><b>${inr(st.left)}</b> left · safe today ${inr(Math.max(0, st.safe - st.spentToday))}</span>${ic('chevR', 'chev')}</button>`;
  }

  function boot() {
    if (P.Ocr) { try { P.Ocr.addListener('shared', () => checkShared()); } catch (e) { /* ignore */ } }
    setTimeout(checkShared, 600);
    scheduleBillReminders();
  }

  /* ======================= 7.1 Money additions ======================= */
  ['loans', 'debts', 'smsSeen'].forEach(k => { if (!Array.isArray(M[k])) M[k] = []; });
  ['tax', 'leaves'].forEach(k => { if (!M[k] || typeof M[k] !== 'object') M[k] = {}; });
  const nowK = () => dkey(new Date());
  const monthsBetween = (a, b) => (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());

  /* ---- Place of an expense (only when location is allowed) ---- */
  async function tagPlace(id) {
    if (M.tagPlaces === false || !P.Place) return;
    try {
      const st0 = await P.Place.status(); if (!st0.granted) return;
      const loc = await P.Place.current(); const nm = await P.Place.name({ lat: loc.lat, lng: loc.lng }).catch(() => ({}));
      const t = M.txns.find(x => x.id === id); if (!t) return;
      t.place = { lat: Math.round(loc.lat * 1e4) / 1e4, lng: Math.round(loc.lng * 1e4) / 1e4, area: nm.area || '', city: nm.city || '' };
      save();
    } catch (e) { /* no fix: leave untagged */ }
  }
  const placeName = p => p ? [p.area, p.city].filter(Boolean).join(', ') || 'Pinned place' : '';

  /* ---- Bank SMS → expense suggestions ---- */
  const BANK_RX = /(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)/i;
  function parseSms(m) {
    const b = String(m.body || ''); const lb = b.toLowerCase();
    const am = b.match(BANK_RX); if (!am) return null;
    const amount = parseFloat(am[1].replace(/,/g, '')); if (!(amount > 0)) return null;
    const income = /credited|received|deposited|refund/.test(lb) && !/debited/.test(lb);
    if (/otp|one time password|will be debited|due on|statement|minimum due|e-mandate.*registered/.test(lb) && !/debited from|has been debited/.test(lb)) return null;
    let payee = '';
    const end = "(?:\\s+(?:on|ref|upi|via|txn|avl|a\\/c|bal|info)\\b|\\s*[.,;]\\s|\\s*[.,;]?$)";
    const pm = b.match(new RegExp("(?:\\bto|\\bat|towards|\\bfor)\\s+(?:vpa\\s+)?([A-Za-z0-9@._ &'-]{3,40}?)" + end, 'i')) || b.match(new RegExp("\\bfrom\\s+([A-Za-z0-9@._ &'-]{3,40}?)" + end, 'i'));
    if (pm) payee = pm[1].replace(/@.*$/, '').replace(/[.\s]+$/, '').replace(/\s+/g, ' ').trim();
    if (/^(a\/c|ac|acct|your)\b/i.test(payee)) { const fm = b.match(new RegExp("\\bfrom\\s+([A-Za-z0-9@._ &'-]{3,40}?)" + end, 'i')); payee = fm && !/^(a\/c|ac|acct|your)\b/i.test(fm[1]) ? fm[1].replace(/@.*$/, '').trim() : ''; }
    const bank = String(m.from || '').replace(/^[A-Z]{2}-/, '').replace(/[^A-Za-z]/g, '').slice(0, 6);
    return { id: 'sms' + m.id, amount, income, payee: payee.slice(0, 40) || (income ? 'Money received' : 'Bank payment'), bank, at: m.at, date: dkey(new Date(m.at)) };
  }
  let smsFound = null;
  async function checkSms(force) {
    if (!P.Sms || sealed) return [];
    try {
      const st0 = await P.Sms.status(); if (!st0.granted) return [];
      const since = Math.max(Date.now() - 40 * 864e5, M.smsSince || 0);
      const r = await P.Sms.bankMessages({ since });
      const seen = new Set(M.smsSeen);
      const have = new Set(M.txns.map(t => `${t.date}|${Math.round(t.amount)}`));
      smsFound = (r.messages || []).map(parseSms).filter(x => x && !seen.has(x.id) && !have.has(`${x.date}|${Math.round(x.amount)}`));
      return smsFound;
    } catch (e) { return []; }
  }
  const smsNudge = () => (smsFound && smsFound.length ? `<button class="nudge" data-a="smsimport">${ic('scan')}<span><b>${smsFound.length} bank payment${smsFound.length > 1 ? 's' : ''} found in your messages.</b> Review and add them in one tap.</span></button>` : (P.Sms && !M.smsAsked ? `<button class="nudge" data-a="smsimport">${ic('scan')}<span><b>Add expenses from bank SMS.</b> Copy a bank or UPI message and paste it here. Vyora fills in the amount and payee.</span></button>` : ''));
  function hashStr(t) { let h = 5381; const x = String(t || '').replace(/\s+/g, ' ').trim(); for (let i = 0; i < x.length; i++) h = ((h << 5) + h + x.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  function parsePasted(txt) {
    const parts = String(txt || '').split(/\n\s*\n|(?=\b(?:Dear Customer|Your A\/c|A\/c\s|Acct\s|INR\s|Rs\.?\s?\d|Sent Rs)[^\n]*(?:debited|credited|sent|paid))/i).map(x => x.trim()).filter(x => x.length > 12);
    const now = Date.now();
    return parts.map((body, i) => {
      const dm = body.match(/\b(\d{1,2})[-\/ ](\d{1,2}|[A-Za-z]{3})[-\/ ](\d{4}|\d{2})\b/);
      let at = now;
      if (dm) { const MO = 'janfebmaraprmayjunjulaugsepoctnovdec'; const mo = /\d/.test(dm[2]) ? +dm[2] - 1 : MO.indexOf(dm[2].toLowerCase()) / 3; const y = +dm[3] < 100 ? 2000 + +dm[3] : +dm[3]; const t = new Date(y, mo, +dm[1], 12).getTime(); if (mo >= 0 && mo < 12 && t && Math.abs(t - now) < 400 * 864e5) at = t; }
      return parseSms({ id: 'p' + hashStr(body), body, from: '', at });
    }).filter(Boolean);
  }
  async function smsSheet(ready) {
    M.smsAsked = true; save();
    if (Array.isArray(ready) && ready.length) return smsPick(ready);
    const s0 = sheet(`<h2>Add from bank SMS</h2><p class="sub">In your Messages app, long-press a bank or UPI message, tap Copy, then paste it here. You can paste several at once. Nothing leaves your phone.</p>
      <label class="fld"><span>Bank messages</span><textarea id="smsPaste" rows="6" placeholder="Rs.450.00 debited from A/c XX1234 to SWIGGY on 08-11-26…"></textarea></label>
      <div class="btns two"><button class="btn" data-a="clip">Paste from clipboard</button><button class="btn primary" data-a="read">Find payments</button></div>`);
    const ta = s0.el.querySelector('#smsPaste');
    const list = await new Promise(res => s0.el.addEventListener('click', async e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'clip') { try { const c = P.Ocr && P.Ocr.readClipboard ? ((await P.Ocr.readClipboard()) || {}).text : await navigator.clipboard.readText(); if (!c) throw new Error('empty'); ta.value = (ta.value ? ta.value + '\n\n' : '') + c; } catch (_) { toast('Long-press the box and tap Paste'); } return; }
      const l = parsePasted(ta.value); if (!l.length) { toast('No payment found. Paste the full bank message.'); return; }
      s0.close(); res(l);
    }));
    return smsPick(list);
  }
  function smsPick(list) {
    const seen = new Set(M.smsSeen || []);
    const pick = new Set(list.filter(x => !seen.has(x.id)).map(x => x.id));
    const s = sheet(`<h2>From your bank messages</h2><p class="sub">Tick the ones to add. Categories are guessed from the payee; you can change them later.</p>
      <div class="block" style="padding:0">${list.map(x => `<label class="smsrow"><input type="checkbox" data-sid="${x.id}" ${pick.has(x.id) ? 'checked' : ''}><span><b>${esc(x.payee)}</b><small>${esc(short(parseKey(x.date)))} · ${esc(x.bank || 'Bank')}${x.income ? ' · received' : ''}</small></span><em class="${x.income ? 'pos' : ''}">${x.income ? '+' : ''}${inr(x.amount)}</em></label>`).join('')}</div>
      <div class="btns two"><button class="btn" data-a="skip">Skip all</button><button class="btn primary" data-a="add">Add selected</button></div>`);
    s.el.addEventListener('change', e => { const c = e.target.closest('[data-sid]'); if (c) { if (c.checked) pick.add(c.dataset.sid); else pick.delete(c.dataset.sid); } });
    s.el.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      let n = 0;
      if (b.dataset.a === 'add') list.forEach(x => {
        if (!pick.has(x.id)) return;
        const type = x.income ? 'income' : 'expense';
        M.txns.push({ id: uid(), type, amount: x.amount, catId: x.income ? 'oincome' : guessCat(x.payee, '', type), payee: x.payee, note: 'From bank SMS', date: x.date, at: x.at, src: 'sms', acc: pickAcc({}) });
        n++;
      });
      list.forEach(x => M.smsSeen.push(x.id)); M.smsSeen = M.smsSeen.slice(-600); M.smsSince = Date.now() - 3 * 864e5;
      smsFound = []; save(); s.close(); refresh(); if (n) toast(`${n} entr${n === 1 ? 'y' : 'ies'} added from bank SMS`);
    });
  }

  /* ---- Copied a bank SMS? Offer it when Vyora opens ---- */
  let clipBusy = false;
  async function clipCheck() {
    if (window.APP_MODE === 'gym') return; // Vyora Gym has no money
    if (clipBusy || !M.setup || !P.Ocr || !P.Ocr.readClipboard || document.hidden) return;
    clipBusy = true;
    try {
      const t = ((await P.Ocr.readClipboard()) || {}).text || '';
      if (t.length < 20 || !/(rs\.?|inr|₹)\s?[\d,]/i.test(t) || !/(debit|credit|sent|paid|received|spent|withdrawn|transferred)/i.test(t)) return;
      const h = hashStr(t); M.clipSeen = M.clipSeen || []; if (M.clipSeen.includes(h)) return;
      M.clipSeen.push(h); M.clipSeen = M.clipSeen.slice(-100); save();
      const l = parsePasted(t).filter(x => !(M.smsSeen || []).includes(x.id)); if (!l.length) return;
      const x = l[0];
      const v = await confirmBox('Add the payment you copied?', `${x.income ? 'Received' : 'Paid'} ${inr(x.amount)} ${x.income ? 'from' : 'to'} ${x.payee}${l.length > 1 ? ` and ${l.length - 1} more` : ''}`, [{ label: 'Review and add', cls: 'primary', value: 1 }, { label: 'Not now', cls: 'ghost', value: 0 }]);
      if (v && await openMoney()) smsSheet(l);
    } catch (e) { /* nothing copied */ } finally { clipBusy = false; }
  }

  /* ---- One place for every way to bring bank payments in ---- */
  function bankHub() {
    const s = sheet(`<h2>Add from bank</h2><p class="sub">Pick the one that matches what you have.</p>
      <div class="hub">
        <button data-h="upipay"><span>${ic('scan')}</span><b>Scan & pay</b><small>Paying a shop now. Scan its QR, pay in your UPI app, saved automatically.</small></button>
        <button data-h="sms"><span>${ic('note')}</span><b>Bank SMS</b><small>Paid already. Copy or share the bank SMS. Tip: copying it and opening Vyora also works.</small></button>
        <button data-h="shot"><span>${ic('upload')}</span><b>Payment screenshot</b><small>GPay, PhonePe or Paytm receipt screenshots. Several at once.</small></button>
        <button data-h="pdf"><span>${ic('file')}</span><b>Statement PDF</b><small>Once a month: catches anything you missed. Duplicates are skipped.</small></button>
      </div>`);
    s.el.addEventListener('click', e => {
      const b = e.target.closest('[data-h]'); if (!b) return; s.close();
      setTimeout(() => { const k = b.dataset.h; if (k === 'upipay') scanPay(); else if (k === 'sms') smsSheet(); else pickScreenshots(k === 'pdf'); }, 130);
    });
  }

  /* ---- Scan & pay: scan a UPI QR, pay in GPay / PhonePe / Paytm, and the expense is saved ---- */
  const loadQR = () => window.jsQR ? Promise.resolve(window.jsQR) : new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'vendor/jsqr/jsQR.js'; sc.onload = () => res(window.jsQR); sc.onerror = rej; document.head.appendChild(sc); });
  async function readQR(file) {
    const jsQR = await loadQR();
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      for (const max of [1400, 900, 2200, 600]) {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        const g = c.getContext('2d'); g.drawImage(img, 0, 0, c.width, c.height);
        const d = g.getImageData(0, 0, c.width, c.height);
        const r = jsQR(d.data, c.width, c.height, { inversionAttempts: 'attemptBoth' });
        if (r && r.data) return r.data;
      }
      return null;
    } finally { URL.revokeObjectURL(url); }
  }
  function parseUpi(t) {
    if (!/^upi:\/\/pay\?/i.test(t || '')) return null;
    const q = new URLSearchParams(t.slice(t.indexOf('?') + 1));
    const pa = q.get('pa'); if (!pa) return null;
    return { pa, pn: q.get('pn') || pa.split('@')[0], am: +q.get('am') || 0, tn: q.get('tn') || '', mc: q.get('mc') || '', raw: q };
  }
  async function scanPay() {
    if (!M.setup) return setupView();
    if (!(await openMoney())) return;
    const s0 = sheet(`<h2>Scan & pay</h2><p class="sub">Scan the shop's UPI QR. You pay in your usual UPI app, and Vyora saves the expense when you come back.</p>
      <div class="btns two"><button class="btn primary" data-a="cam">${ic('camera')}Take photo of QR</button><button class="btn" data-a="pic">${ic('upload')}Choose screenshot</button></div>
      <input type="file" accept="image/*" capture="environment" id="qrcam" hidden><input type="file" accept="image/*" id="qrpic" hidden>`);
    const file = await new Promise(res => {
      s0.el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; s0.el.querySelector(b.dataset.a === 'cam' ? '#qrcam' : '#qrpic').click(); });
      s0.el.querySelectorAll('input[type=file]').forEach(i => i.addEventListener('change', () => res(i.files && i.files[0])));
    });
    if (!file) return;
    toast('Reading QR…');
    let data = null; try { data = await readQR(file); } catch (e) { data = null; }
    s0.close();
    const u = parseUpi(data);
    if (!u) { toast(data ? 'That QR is not a UPI payment code' : 'No QR found. Hold the phone steady, fill the frame with the QR and try again.'); return; }
    paySheet(u);
  }
  function paySheet(u) {
    const catId = guessCat(u.pn, u.pa, 'expense');
    const s = sheet(`<h2>Pay ${esc(u.pn)}</h2><p class="sub">${esc(u.pa)}</p>
      <label class="fld"><span>Amount (₹)</span><input class="field" id="upam" inputmode="decimal" value="${u.am || ''}" ${u.am ? 'readonly' : ''} placeholder="0"></label>
      <label class="fld"><span>Note (optional)</span><input class="field" id="upnote" value="${esc(u.tn)}" maxlength="60"></label>
      <p class="hint">Saved as <b>${esc(cat(catId).name)}</b>. You can change it later.</p>
      <button class="btn primary" data-a="go">${ic('wallet')}Pay with UPI app</button>`);
    setTimeout(() => { const a = s.el.querySelector('#upam'); if (a && !u.am) a.focus(); }, 200);
    s.el.addEventListener('click', async e => {
      if (!e.target.closest('[data-a="go"]')) return;
      const am = Math.round(parseFloat(String(s.el.querySelector('#upam').value).replace(/,/g, '')) * 100) / 100;
      if (!(am > 0)) { toast('Enter the amount'); return; }
      const note = s.el.querySelector('#upnote').value.trim();
      const q = new URLSearchParams(u.raw); q.set('am', am.toFixed(2)); q.set('cu', 'INR'); if (note) q.set('tn', note);
      const url = 'upi://pay?' + [...q.entries()].map(([k, v]) => `${k}=${encodeURIComponent(v).replace(/%40/g, '@')}`).join('&');
      s.close();
      let res = null;
      try { res = P.Ocr && P.Ocr.upiPay ? await P.Ocr.upiPay({ url }) : (window.open(url, '_system'), null); } catch (err) { toast(String(err.message || err)); return; }
      const r = String((res && res.response) || '');
      const status = (r.match(/status=([a-z]+)/i) || [])[1] || '';
      const ref = (r.match(/(?:txnRef|txnId|ApprovalRefNo)=([^&\s]+)/i) || [])[1] || '';
      let paid = /success/i.test(status);
      if (/fail/i.test(status)) { toast('Payment failed. Nothing was saved.'); return; }
      if (!paid) paid = !!(await confirmBox('Did the payment go through?', `${inr(am)} to ${u.pn}`, [{ label: 'Yes, save expense', cls: 'primary', value: 1 }, { label: 'No, it failed', cls: 'ghost', value: 0 }]));
      if (!paid) return;
      const t = { id: uid(), type: 'expense', amount: am, catId, payee: u.pn, upi: u.pa, note: note || 'Paid by UPI scan', date: dkey(new Date()), at: Date.now(), src: 'upi', acc: pickAcc({}), ref };
      M.txns.push(t); save(); refresh();
      try { tagPlace(t.id); } catch (e2) { /* optional */ }
      toast(`${inr(am)} to ${u.pn} saved`);
    });
  }

  /* ---- Subscriptions finder: payments that repeat every month or year ---- */
  function findSubscriptions() {
    const by = {};
    M.txns.filter(t => t.type === 'expense' && t.payee).forEach(t => { const k = norm(t.payee); (by[k] = by[k] || []).push(t); });
    const out = [];
    Object.values(by).forEach(arr => {
      if (arr.length < 2) return;
      arr.sort((a, b) => a.date.localeCompare(b.date));
      const gaps = []; for (let i = 1; i < arr.length; i++) gaps.push(Math.round((parseKey(arr[i].date) - parseKey(arr[i - 1].date)) / 864e5));
      const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length;
      const amts = arr.map(t => t.amount); const mean = amts.reduce((a, b) => a + b, 0) / amts.length;
      const steady = amts.every(a => Math.abs(a - mean) <= Math.max(20, mean * 0.12));
      let every = null;
      if (avg >= 25 && avg <= 35 && gaps.every(g => g >= 20 && g <= 40)) every = 'month';
      else if (avg >= 350 && avg <= 380) every = 'year';
      else if (avg >= 6 && avg <= 8 && arr.length >= 3) every = 'week';
      if (!every || !steady) return;
      const last = arr[arr.length - 1];
      const next = addDays(parseKey(last.date), every === 'month' ? 30 : every === 'year' ? 365 : 7);
      const yearly = every === 'month' ? mean * 12 : every === 'year' ? mean : mean * 52;
      const isBill = M.bills.some(bl => norm(bl.name) === norm(last.payee));
      out.push({ name: last.payee, amount: Math.round(mean), every, next, yearly: Math.round(yearly), catId: last.catId, isBill, count: arr.length });
    });
    return out.sort((a, b) => b.yearly - a.yearly);
  }

  /* ---- Loans & EMIs ---- */
  const emiOf = (P0, rate, n) => { const r = rate / 1200; return r ? P0 * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1) : P0 / n; };
  function loanState(l) {
    const r = l.rate / 1200, emi = l.emi || emiOf(l.principal, l.rate, l.months);
    const paid = Math.max(0, Math.min(l.months, monthsBetween(parseKey(l.start), new Date()) + (new Date().getDate() >= parseKey(l.start).getDate() ? 1 : 0)));
    let bal = l.principal, interest = 0;
    for (let i = 0; i < paid; i++) { const it = bal * r; interest += it; bal = Math.max(0, bal - (emi - it)); }
    const end = new Date(parseKey(l.start)); end.setMonth(end.getMonth() + l.months - 1);
    const totalInt = emi * l.months - l.principal;
    return { emi: Math.round(emi), paid, left: l.months - paid, bal: Math.round(bal), interest: Math.round(interest), totalInt: Math.round(totalInt), end, pct: l.months ? paid / l.months : 0 };
  }
  function loanSheet(l0) {
    const l = l0 ? clone(l0) : { id: uid(), name: '', principal: '', rate: '', months: '', start: nowK() };
    const s = sheet(`<h2>${l0 ? 'Edit loan' : 'Add a loan or EMI'}</h2>
      <label class="flabel" for="ln">Name</label><input class="field" id="ln" placeholder="e.g. Bike loan" value="${esc(l.name)}" maxlength="30">
      <div class="mrow2"><div><label class="flabel" for="lp">Loan amount (₹)</label><input class="field" id="lp" inputmode="numeric" value="${l.principal}"></div><div><label class="flabel" for="lr">Interest % a year</label><input class="field" id="lr" inputmode="decimal" value="${l.rate}"></div></div>
      <div class="mrow2"><div><label class="flabel" for="lm">Months</label><input class="field" id="lm" inputmode="numeric" value="${l.months}"></div><div><label class="flabel" for="ls">First EMI date</label><input class="field" id="ls" type="date" value="${l.start}"></div></div>
      <p class="hint" id="lemi"></p>
      <div class="btns ${l0 ? 'two' : ''}">${l0 ? '<button class="btn danger" data-a="del">Delete loan</button>' : ''}<button class="btn primary" data-a="ok">Save loan</button></div>`);
    const calc = () => { const p0 = num($('#lp', s.el).value), r = num($('#lr', s.el).value), n = Math.round(num($('#lm', s.el).value)); $('#lemi', s.el).textContent = p0 > 0 && n > 0 ? `EMI about ${inr(Math.round(emiOf(p0, r || 0, n)))} a month · total interest ${inr(Math.round(emiOf(p0, r || 0, n) * n - p0))}` : 'Enter amount, interest and months to see the EMI.'; };
    s.el.addEventListener('input', calc); calc();
    s.el.addEventListener('click', async e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'del') { if (await confirmBox(`Delete loan "${l.name}"?`, '', [{ label: 'Delete loan', cls: 'danger', value: 1 }, { label: 'Cancel', cls: 'ghost', value: 0 }])) { M.loans = M.loans.filter(x => x.id !== l.id); save(); s.close(); refresh(); } return; }
      l.name = $('#ln', s.el).value.trim() || 'Loan'; l.principal = num($('#lp', s.el).value); l.rate = num($('#lr', s.el).value) || 0; l.months = Math.round(num($('#lm', s.el).value)); l.start = $('#ls', s.el).value || nowK();
      if (!(l.principal > 0) || !(l.months > 0)) { toast('Enter the loan amount and number of months'); return; }
      l.emi = Math.round(emiOf(l.principal, l.rate, l.months));
      const i = M.loans.findIndex(x => x.id === l.id); if (i >= 0) M.loans[i] = l; else M.loans.push(l);
      // Also keep the EMI as a monthly bill so it gets reminders and counts in the budget.
      if (!M.bills.some(bl => bl.loan === l.id)) M.bills.push({ id: uid(), name: `${l.name} EMI`, amount: l.emi, catId: 'emi', freq: 'monthly', day: parseKey(l.start).getDate(), remind: true, loan: l.id, paid: {}, created: Date.now() });
      else M.bills.forEach(bl => { if (bl.loan === l.id) { bl.amount = l.emi; bl.name = `${l.name} EMI`; } });
      save(); s.close(); refresh(); scheduleBillReminders(); toast(`${l.name}: EMI ${inr(l.emi)} added to your bills`);
    });
  }

  /* ---- Lend & borrow ---- */
  function debtSheet(d0) {
    const d = d0 ? clone(d0) : { id: uid(), person: '', amount: '', dir: 'lent', date: nowK(), due: '', note: '', settled: false };
    const s = sheet(`<h2>${d0 ? 'Edit' : 'Lent or borrowed'}</h2>
      <div class="seg"><button data-dir="lent" class="${d.dir === 'lent' ? 'on' : ''}">I lent</button><button data-dir="borrowed" class="${d.dir === 'borrowed' ? 'on' : ''}">I borrowed</button></div>
      <label class="flabel" for="dp">Person</label><input class="field" id="dp" value="${esc(d.person)}" placeholder="e.g. Ravi" maxlength="30">
      <div class="mrow2"><div><label class="flabel" for="da">Amount (₹)</label><input class="field" id="da" inputmode="numeric" value="${d.amount}"></div><div><label class="flabel" for="dd">Remind me on</label><input class="field" id="dd" type="date" value="${d.due}"></div></div>
      <label class="flabel" for="dn">Note (optional)</label><input class="field" id="dn" value="${esc(d.note)}" maxlength="60" placeholder="e.g. Movie tickets">
      <div class="btns ${d0 ? 'two' : ''}">${d0 ? `<button class="btn" data-a="settle">${d.settled ? 'Mark as open' : 'Mark settled'}</button>` : ''}<button class="btn primary" data-a="ok">Save</button></div>
      ${d0 ? '<button class="btn danger" data-a="del" style="margin-top:8px">Delete</button>' : ''}`);
    s.el.addEventListener('click', async e => {
      const dir = e.target.closest('[data-dir]'); if (dir) { d.dir = dir.dataset.dir; $$('[data-dir]', s.el).forEach(x => x.classList.toggle('on', x === dir)); return; }
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'del') { if (await confirmBox(`Delete ${inr(d.amount)} ${d.dir === 'lent' ? 'lent to' : 'borrowed from'} ${d.person}?`, '', [{ label: 'Delete', cls: 'danger', value: 1 }, { label: 'Cancel', cls: 'ghost', value: 0 }])) { M.debts = M.debts.filter(x => x.id !== d.id); save(); s.close(); refresh(); scheduleDebtReminders(); } return; }
      if (b.dataset.a === 'settle') d.settled = !d.settled;
      d.person = $('#dp', s.el).value.trim(); d.amount = num($('#da', s.el).value); d.due = $('#dd', s.el).value; d.note = $('#dn', s.el).value.trim();
      if (!d.person || !(d.amount > 0)) { toast('Enter the person and the amount'); return; }
      const i = M.debts.findIndex(x => x.id === d.id); if (i >= 0) M.debts[i] = d; else M.debts.push(d);
      save(); s.close(); refresh(); scheduleDebtReminders(); toast(d.settled ? 'Marked settled' : 'Saved');
    });
  }
  async function scheduleDebtReminders() {
    if (!P.LocalNotifications) return;
    const ids = []; for (let i = 0; i < 30; i++) ids.push({ id: 760 + i });
    try { await P.LocalNotifications.cancel({ notifications: ids }); } catch (e) { /* ignore */ }
    const list = M.debts.filter(d => !d.settled && d.due).slice(0, 30).map((d, i) => { const at = parseKey(d.due); at.setHours(10, 0, 0, 0); return at > new Date() ? { id: 760 + i, title: d.dir === 'lent' ? `${d.person} owes you` : `You owe ${d.person}`, body: S.notifDetails ? `${inr(d.amount)}${d.note ? ' · ' + d.note : ''}` : 'Open Vyora to see the details', channelId: 'kw_remind', schedule: { at, allowWhileIdle: true } } : null; }).filter(Boolean);
    try { if (list.length) await P.LocalNotifications.schedule({ notifications: list }); } catch (e) { /* ignore */ }
  }

  /* ---- Tax helper (Indian old regime deductions) ---- */
  const fyOf = d => { const y = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1; return `${y}-${String(y + 1).slice(2)}`; };
  const TAX_SECS = [['80C', 'PF, PPF, ELSS, LIC, tuition, home loan principal', 150000], ['80D', 'Health insurance (self & family; +₹25,000–50,000 for parents)', 25000], ['80CCD(1B)', 'Extra NPS contribution', 50000], ['24(b)', 'Home loan interest', 200000], ['HRA', 'Rent paid (keep receipts)', 0]];
  function taxState() {
    const fy = fyOf(new Date()); const t = M.tax[fy] = M.tax[fy] || { items: [] };
    const sums = {}; t.items.forEach(x => { sums[x.sec] = (sums[x.sec] || 0) + x.amount; });
    return { fy, t, sums };
  }
  function taxSheet() {
    const { fy, t, sums } = taxState();
    const s = sheet(`<h2>Tax savings · FY ${fy}</h2><p class="sub">Note investments and rent through the year so March isn't a rush. Limits are the usual old-regime caps; check with your CA before filing.</p>
      <div class="block" style="padding:0">${TAX_SECS.map(([k, d, cap]) => `<div class="taxrow"><span><b>${k}</b><small>${d}</small>${cap ? `<span class="sbar"><i style="width:${Math.min(100, (sums[k] || 0) / cap * 100).toFixed(1)}%"></i></span>` : ''}</span><em>${inr(sums[k] || 0)}${cap ? `<small>of ${inr(cap)}</small>` : ''}</em></div>`).join('')}</div>
      <div class="sect">Add</div>
      <div class="mrow2"><div><label class="flabel" for="tsec">Section</label><select class="field" id="tsec">${TAX_SECS.map(([k]) => `<option>${k}</option>`).join('')}</select></div><div><label class="flabel" for="tamt">Amount (₹)</label><input class="field" id="tamt" inputmode="numeric"></div></div>
      <label class="flabel" for="tnm">What</label><input class="field" id="tnm" placeholder="e.g. PPF deposit, March rent" maxlength="40">
      <button class="btn primary" data-a="add" style="margin-top:12px">Add to FY ${fy}</button>
      ${t.items.length ? `<div class="sect">This year</div><div class="block" style="padding:0">${t.items.slice().reverse().map(x => `<div class="mini-row"><span>${esc(x.name || x.sec)}<small>${esc(x.sec)} · ${esc(short(parseKey(x.date)))}</small></span><b>${inr(x.amount)}</b><button class="round-btn sm" data-rm="${x.id}" aria-label="Remove ${esc(x.name || x.sec)}">${ic('x')}</button></div>`).join('')}</div>` : ''}`);
    s.el.addEventListener('click', async e => {
      const rm = e.target.closest('[data-rm]'); if (rm) { if (await confirmBox('Remove this tax entry?', '', [{ label: 'Remove entry', cls: 'danger', value: 1 }, { label: 'Cancel', cls: 'ghost', value: 0 }])) { t.items = t.items.filter(x => x.id !== rm.dataset.rm); save(); s.close(); taxSheet(); } return; }
      if (!e.target.closest('[data-a="add"]')) return;
      const a = num($('#tamt', s.el).value); if (!(a > 0)) { toast('Enter the amount'); return; }
      t.items.push({ id: uid(), sec: $('#tsec', s.el).value, amount: a, name: $('#tnm', s.el).value.trim(), date: nowK() }); save(); s.close(); taxSheet();
    });
  }

  /* ---- "Can I afford it?" ---- */
  function affordSheet() {
    const st = stats();
    const s = sheet(`<h2>Can I afford it?</h2><p class="sub">See what a purchase does to this ${pWord()} before you buy.</p>
      <label class="flabel" for="afv">Price</label><div class="amt"><span>₹</span><input id="afv" inputmode="numeric" placeholder="0"></div>
      <div id="afout" class="afout"></div>`);
    const out = $('#afout', s.el);
    const paint = () => {
      const v = num($('#afv', s.el).value); if (!(v > 0)) { out.innerHTML = `<p class="hint">You have ${inr(st.left)} left with ${st.daysLeft} day${st.daysLeft === 1 ? '' : 's'} to go.</p>`; return; }
      const left = st.left - v, daily = st.daysLeft ? left / st.daysLeft : left;
      const goal = M.goals.find(g => goalSaved(g) < g.target);
      const verdict = left < 0 ? ['bad', `It would put you ${inr(-left)} over this ${pWord()}'s money.`] : daily < (st.budget / st.totalDays) * 0.5 ? ['warn', `Possible, but only ${inr(daily)} a day would be left for the rest of the ${pWord()}.`] : ['ok', `Yes. You'd still have ${inr(left)} (${inr(daily)} a day).`];
      out.innerHTML = `<div class="mwarn ${verdict[0]}">${verdict[1]}</div>
        <div class="mini-row"><span>Left after buying</span><b>${inr(left)}</b></div>
        <div class="mini-row"><span>Share of this ${pWord()}'s money</span><b>${Math.round(v / Math.max(1, st.budget) * 100)}%</b></div>
        ${goal ? `<div class="mini-row"><span>Or towards "${esc(goal.name)}"</span><b>${Math.round(v / goal.target * 100)}% of the goal</b></div>` : ''}
        <div class="mini-row"><span>Hours of work (at your salary)</span><b>${Math.max(0.1, Math.round(v / (Math.max(1, budgetFor(st.s)) / 176) * 10) / 10)} h</b></div>`;
    };
    s.el.addEventListener('input', paint); paint(); setTimeout(() => $('#afv', s.el).focus(), 250);
  }

  /* ---- Leaves and expected salary ---- */
  function leaveSheet(off = mOff) {
    const st0 = cycleStart(new Date(), off), key = dkey(st0); const lv = M.leaves[key] = M.leaves[key] || { unpaid: [], paid: [] };
    const gross = M.grossSalary || M.budget, wd = M.workDays || 30;
    const s = sheet(`<h2>Leaves · ${esc(periodName(st0))}</h2><p class="sub">Unpaid leaves reduce your salary. Vyora estimates the deduction so you know what to expect.</p>
      <div class="mrow2"><div><label class="flabel" for="lg">Full monthly salary (₹)</label><input class="field" id="lg" inputmode="numeric" value="${Math.round(gross)}"></div><div><label class="flabel" for="lw">Days used to calculate</label><select class="field" id="lw">${[30, 26, 22].map(n => `<option ${n === wd ? 'selected' : ''} value="${n}">${n} days</option>`).join('')}</select></div></div>
      <div class="mrow2"><div><label class="flabel" for="lu">Unpaid leave days</label><input class="field" id="lu" inputmode="decimal" value="${lv.unpaid.length || lv.n || 0}"></div><div><label class="flabel" for="lpd">Paid leave days</label><input class="field" id="lpd" inputmode="decimal" value="${lv.paidN || 0}"></div></div>
      <div class="mwarn ok" id="lout"></div>
      <div class="btns two"><button class="btn" data-a="cancel">Close</button><button class="btn primary" data-a="ok">Save</button></div>`);
    const calc = () => { const g = num($('#lg', s.el).value), d = +$('#lw', s.el).value, u = num($('#lu', s.el).value); const ded = Math.round(g / d * u); $('#lout', s.el).innerHTML = `Expected salary: <b>${inr(g - ded)}</b>${u ? ` (${inr(ded)} less for ${u} unpaid day${u === 1 ? '' : 's'})` : ''}`; return g - ded; };
    s.el.addEventListener('input', calc); s.el.addEventListener('change', calc); calc();
    s.el.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'cancel') return s.close();
      M.grossSalary = num($('#lg', s.el).value); M.workDays = +$('#lw', s.el).value; lv.n = num($('#lu', s.el).value); lv.paidN = num($('#lpd', s.el).value); lv.expected = calc();
      save(); s.close(); refresh(); toast(`Expected salary for ${periodName(st0)}: ${inr(lv.expected)}`);
    });
  }
  const expectedSalary = st0 => { const lv = M.leaves[dkey(st0)]; return lv && lv.expected ? lv.expected : null; };

  /* ---- Salary-day reminder ---- */
  async function scheduleSalaryReminder() {
    if (!P.LocalNotifications || sealed || !M.salaryMode) return;
    try { await P.LocalNotifications.cancel({ notifications: [{ id: 701 }, { id: 702 }] }); } catch (e) { /* ignore */ }
    const day = M.payday || 1; const now = new Date();
    let at = new Date(now.getFullYear(), now.getMonth(), Math.min(day, dim(now.getFullYear(), now.getMonth())), 10, 0, 0);
    if (at <= now) at = new Date(now.getFullYear(), now.getMonth() + 1, Math.min(day, dim(now.getFullYear(), now.getMonth() + 1)), 10, 0, 0);
    try { await P.LocalNotifications.schedule({ notifications: [{ id: 701, title: 'Salary received? 💼', body: 'Enter this month\'s amount so your budget is right (it changes with leaves).', channelId: 'kw_remind', schedule: { at, allowWhileIdle: true }, extra: { go: 'm-home' } }] }); } catch (e) { /* ignore */ }
  }

  /* ---- Month-end summary (shown in the first days of a new month) ---- */
  function monthEndCard() {
    const prev = cycleStart(new Date(), -1), key = dkey(prev);
    if (new Date().getDate() > 7 || M.summarySeen === key || !M.txns.some(t => t.date >= key && t.date < dkey(cycleStart(new Date())))) return '';
    return `<button class="nudge" data-a="monthsum">${ic('pie')}<span><b>${esc(periodName(prev))} in review.</b> What you spent and saved, top categories, steps and workouts.</span></button>`;
  }
  function monthSummarySheet() {
    const st = stats(-1); const key = dkey(st.s); M.summarySeen = key; save();
    const byCat = {}; st.tx.forEach(t => { if (!isIncome(t)) byCat[t.catId] = (byCat[t.catId] || 0) + own(t); });
    const top = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const e = cycleEnd(st.s); const days = []; for (let d = new Date(st.s); d <= e; d = addDays(d, 1)) days.push(dkey(d));
    const stepAvg = (() => { const v = days.map(k => (typeof stepsOn === 'function' ? stepsOn(k) : 0)).filter(x => x > 0); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : 0; })();
    const wk = (typeof log !== 'undefined' ? log : []).filter(x => x.date >= days[0] && x.date <= days[days.length - 1]);
    const saved = (st.income || budgetFor(st.s)) - st.total;
    sheet(`<h2>${esc(periodName(st.s))} in review</h2>
      <div class="stats"><div class="stat"><div class="k">Spent</div><div class="v">${inr(st.total)}</div><div class="s">of ${inr(st.budget)}</div></div><div class="stat"><div class="k">${saved >= 0 ? 'Saved' : 'Overspent'}</div><div class="v">${inr(Math.abs(saved))}</div><div class="s">${st.income ? 'from income' : 'from budget'}</div></div></div>
      <div class="sect">Top spending</div><div class="block" style="padding:0">${top.map(([id, v]) => `<div class="mini-row"><span>${cIcon(cat(id))} ${esc(cat(id).name)}</span><b>${inr(v)}</b></div>`).join('') || '<div class="empty" style="padding:16px">No spending</div>'}</div>
      <div class="sect">Health</div><div class="block" style="padding:0"><div class="mini-row"><span>Workouts</span><b>${wk.length} on ${new Set(wk.map(x => x.date)).size} days</b></div><div class="mini-row"><span>Average steps</span><b>${stepAvg ? fmtN(stepAvg) : '—'}</b></div></div>
      <p class="hint">${saved >= 0 ? 'Nice work. Consider moving what you saved into a goal.' : 'Next month: set a category limit for your top spend.'}</p>`);
    refresh();
  }

  /* ---- Budget & bills: loans, lend/borrow, leaves ---- */
  function extrasBudgetTop(st) {
    if (!M.salaryMode) return '';
    const lv = M.leaves[dkey(st.s)];
    return `<button class="set-row" data-a="leaves"><span class="st"><div class="t">Leaves this ${pWord()}</div><div class="s">${lv && lv.n ? `${lv.n} unpaid day${lv.n === 1 ? '' : 's'} · expected salary ${inr(lv.expected)}` : 'Track unpaid leave and see the expected salary'}</div></span>${ic('chevR', 'chev')}</button>
      <button class="set-row" data-a="payday"><span class="st"><div class="t">Salary-day reminder</div><div class="s">Day ${M.payday || 1} each month at 10 am</div></span><span class="val">${M.payday || 1}</span>${ic('chevR', 'chev')}</button>`;
  }
  function extrasBudget(st) {
    const open = M.debts.filter(d => !d.settled);
    const owed = open.filter(d => d.dir === 'lent').reduce((a, d) => a + d.amount, 0), owe = open.filter(d => d.dir === 'borrowed').reduce((a, d) => a + d.amount, 0);
    return `<div class="sect"><span>Loans & EMIs</span><button class="linkbtn" data-a="addloan">+ Add</button></div>
      <div class="block" style="padding:0">${M.loans.map(l => { const x = loanState(l); return `<button class="loanrow" data-loan="${l.id}"><span><b>${esc(l.name)}</b><small>EMI ${inr(x.emi)} · ${x.left} of ${l.months} left · ends ${x.end.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</small><span class="sbar"><i style="width:${(x.pct * 100).toFixed(1)}%"></i></span></span><em>${inr(x.bal)}<small>to pay · interest paid ${inr(x.interest)}</small></em></button>`; }).join('') || '<div class="empty" style="padding:16px"><b>No loans</b>Add a loan to see the balance left, interest and payoff date. Its EMI is added to your bills.</div>'}</div>
      <div class="sect"><span>Lent & borrowed</span><button class="linkbtn" data-a="adddebt">+ Add</button></div>
      ${open.length ? `<div class="mini-row" style="padding:0 4px 8px"><span>Others owe you <b>${inr(owed)}</b></span><span>You owe <b>${inr(owe)}</b></span></div>` : ''}
      <div class="block" style="padding:0">${M.debts.slice().sort((a, b) => a.settled - b.settled).map(d => `<button class="loanrow ${d.settled ? 'done' : ''}" data-debt="${d.id}"><span><b>${esc(d.person)}</b><small>${d.dir === 'lent' ? 'Owes you' : 'You owe'}${d.note ? ' · ' + esc(d.note) : ''}${d.due ? ' · remind ' + esc(short(parseKey(d.due))) : ''}${d.settled ? ' · settled' : ''}</small></span><em class="${d.dir === 'lent' ? 'pos' : ''}">${inr(d.amount)}</em></button>`).join('') || '<div class="empty" style="padding:16px"><b>Nothing owed</b>Keep track of money you lend or borrow, with a reminder.</div>'}</div>`;
  }
  function extrasInsights(st) {
    const subs = findSubscriptions(); const subYear = subs.reduce((a, x) => a + x.yearly, 0);
    const places = {}; st.tx.forEach(t => { if (t.place && !isIncome(t)) { const n = placeName(t.place); places[n] = (places[n] || 0) + own(t); } });
    const topPl = Object.entries(places).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const { fy, sums } = taxState(); const c80 = sums['80C'] || 0;
    return `<div class="mactions"><button class="btn" data-a="afford">${ic('wallet')}Can I afford it?</button><button class="btn" data-a="tax">${ic('file')}Tax savings</button></div>
      <div class="sect"><span>Subscriptions & repeats</span>${subs.length ? `<span>${inr(subYear)} a year</span>` : ''}</div>
      <div class="block" style="padding:0">${subs.map(x => `<div class="mini-row"><span>${esc(x.name)}<small>${inr(x.amount)} every ${x.every} · next about ${esc(short(x.next))}</small></span><b>${inr(x.yearly)}/yr</b>${x.isBill ? '' : `<button class="btn sm" data-subbill="${esc(x.name)}|${x.amount}|${x.catId}|${x.next.getDate()}" style="width:auto;padding:0 12px">Remind me</button>`}</div>`).join('') || '<div class="empty" style="padding:16px"><b>No repeating payments yet</b>Payments to the same place for about the same amount every month show up here.</div>'}</div>
      ${topPl.length ? `<div class="sect">Top places this ${pWord()}</div><div class="block" style="padding:0">${topPl.map(([n, v]) => `<div class="mini-row"><span>📍 ${esc(n)}</span><b>${inr(v)}</b></div>`).join('')}</div>` : ''}
      <button class="nudge" data-a="tax" style="margin-top:12px">${ic('file')}<span><b>Tax FY ${fy}:</b> 80C ${inr(c80)} of ${inr(150000)} used. Tap to add PF, PPF, insurance or rent.</span></button>`;
  }
  async function extrasClick(b) {
    const a = b.dataset.a;
    if (b.dataset.loan) { loanSheet(M.loans.find(x => x.id === b.dataset.loan)); return true; }
    if (b.dataset.debt) { debtSheet(M.debts.find(x => x.id === b.dataset.debt)); return true; }
    if (b.dataset.subbill) { const [name, amount, catId, day] = b.dataset.subbill.split('|'); M.bills.push({ id: uid(), name, amount: +amount, catId, freq: 'monthly', day: +day, remind: true, paid: {}, created: Date.now() }); save(); refresh(); scheduleBillReminders(); toast(`${name} added to bills with a reminder`); return true; }
    switch (a) {
      case 'smsimport': smsSheet(); return true;
      case 'addloan': loanSheet(null); return true;
      case 'adddebt': debtSheet(null); return true;
      case 'tax': taxSheet(); return true;
      case 'afford': affordSheet(); return true;
      case 'leaves': leaveSheet(mOff); return true;
      case 'monthsum': monthSummarySheet(); return true;
      case 'payday': { const s = sheet(`<h2>Salary day</h2><p class="sub">Vyora reminds you at 10 am to enter what you received.</p><div class="daygrid">${Array.from({ length: 31 }, (_, i) => `<button class="${(M.payday || 1) === i + 1 ? 'on' : ''}" data-day="${i + 1}">${i + 1}</button>`).join('')}</div>`); s.el.addEventListener('click', e => { const d = e.target.closest('[data-day]'); if (!d) return; M.payday = +d.dataset.day; save(); s.close(); refresh(); scheduleSalaryReminder(); toast(`Reminder on day ${M.payday}`); }); return true; }
    }
    return false;
  }

  return {
    get data() { return M; },
    set data(v) { const keep = { lockOn: M.lockOn, pin: M.pin, enc: M.enc }; M = Object.assign(fresh(), v || {}, keep); sealed = false; save(); },
    // Backups and restores need the real data, so they ask to unlock first.
    async ensureOpen() { if (!M.lockOn && !sealed) return true; return unlock(); },
    isSealed: () => sealed,
    rescheduleBills: () => scheduleBillReminders(),
    checkSms, smsSheet, scanPay, clipCheck, checkShared, bankHub, affordSheet, findSubscriptions, debts: () => M.debts, loans: () => M.loans.map(l => Object.assign({ name: l.name }, loanState(l))),
    afterUnlock: () => { scheduleSalaryReminder(); scheduleDebtReminders(); checkSms().then(f => { if (f && f.length && mTab === 'txns') refresh(); }); },
    renderTab, handleClick, openMoney, onHide, onShow, todayChip, boot, refresh, parseReceipt, parseHistory, stats, inr, widgetData, own, dayOnPace, weekSpend,
    // For Vyora's Home: the latest spends. Empty when Money is locked.
    recent(n = 4) {
      if (!M.setup || (M.lockOn && !unlocked) || sealed) return [];
      return M.txns.slice().sort((a, b) => (b.date + (b.at || 0)).localeCompare(a.date + (a.at || 0)) || (b.at || 0) - (a.at || 0)).slice(0, n)
        .map(t => ({ id: t.id, title: t.payee || cat(t.catId).name, cat: cat(t.catId).name, amount: isIncome(t) ? t.amount : own(t), income: isIncome(t), date: t.date }));
    },
    isSetup: () => !!M.setup,
    isLocked: () => M.lockOn && !unlocked, lockOn: () => M.lockOn,
    async quickAdd() { if (!(await openMoney())) return; return M.setup ? entrySheet({}) : setupView(); },
    searchTx(q) { if (M.lockOn && !unlocked) return null; const k = q.toLowerCase(); return M.txns.filter(t => ((t.payee || '') + ' ' + cat(t.catId).name + ' ' + (t.note || '')).toLowerCase().includes(k)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8).map(t => ({ id: t.id, title: t.payee || cat(t.catId).name, sub: `${dlabel(t.date)} · ${cat(t.catId).name}`, amt: (isIncome(t) ? '+' : '−') + inr(own(t), { dec: true }) })); },
    editTx(id) { return entrySheet({ id }); },
    // Swipe left on an entry: delete with Undo.
    deleteTx(id) {
      const d = M.txns.find(t => t.id === id); if (!d) return;
      const snapT = M.txns.slice(), snapB = JSON.parse(JSON.stringify(M.bills));
      M.txns = M.txns.filter(t => t.id !== id); M.bills.forEach(bl => Object.keys(bl.paid || {}).forEach(k => { if (bl.paid[k] === id) delete bl.paid[k]; }));
      save(); refresh(); toast(`Deleted ${inr(d.amount || 0)}${d.payee ? ' · ' + d.payee : ''}`, { undo: () => { M.txns = snapT; M.bills = snapB; save(); refresh(); toast('Restored'); } });
    },
    // Long-press +: add the last expense again for today.
    lastTx() { return M.lastTx || null; },
    repeatLast() {
      const x = M.lastTx; if (!x) return false;
      const t = { id: uid(), type: 'expense', amount: x.amount, payee: x.payee || '', catId: x.catId, note: x.note || '', date: dkey(new Date()), at: Date.now(), src: 'manual', acc: x.acc || pickAcc({}) };
      M.txns.push(t); save(); refresh(); toast(`Added ${inr(x.amount)}${x.payee ? ' · ' + x.payee : ''} again`, { undo: () => { M.txns = M.txns.filter(y => y.id !== t.id); save(); refresh(); } }); return true;
    },
    // For the Life side and the morning briefing: unpaid bills due within `days` (overdue first). Null while Money is locked.
    billsDue(days = 7) {
      if (M.lockOn && !unlocked) return null;
      const lim = addDays(today0(), days);
      return M.bills.map(b => ({ b, nd: nextDue(b) })).filter(x => x.nd && x.nd.due <= lim).sort((x, y) => x.nd.due - y.nd.due)
        .map(({ b, nd }) => ({ id: b.id, name: b.name, amount: b.amount, due: nd.due, overdue: nd.overdue }));
    },
    payBill(id, dueKey) { const b = M.bills.find(x => x.id === id); if (!b) return null; markPaid(b, parseKey(dueKey)); const st = stats(); return { name: b.name, left: st.left }; },
    async addDebt(pre) { if (!(await openMoney('budget'))) return; debtSheet(null); setTimeout(() => { const b = document.querySelector('.backdrop:last-child'); if (!b) return; $('#dp', b).value = pre.person || ''; $('#da', b).value = pre.amount || ''; const dir = b.querySelector(`[data-dir="${pre.dir}"]`); if (dir) dir.click(); }, 80); },
    async quickAddPre(pre) { if (!(await openMoney())) return; return M.setup ? entrySheet(pre || {}) : setupView(); },
    _cycleStart: cycleStart, _cycleEnd: cycleEnd, _guess: guessCat, _handleOcr: handleOcr,
  };
})();
