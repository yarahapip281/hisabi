(function () {
  'use strict';
  var P = 'hisabi:';
  // اسم البرنامج على الشاشة: «عدادي» جوه تطبيق الأندرويد، و«تسعيرة» على الموقع
  var APPNAME = (location.protocol === 'file:' || /androidplatform/.test(String(location.host || ''))) ? 'عدادي' : 'تسعيرة';
  var CATS = ['سيارة', 'مواصلات', 'أكل', 'كافيه', 'كارتات', 'ملابس', 'تليفون', 'شحن رصيد', 'غير ذلك'];
  var BUCKETS = [['cash', 'كاش'], ['hand', 'نقدي'], ['insta', 'انستا']];
  var VAPID = 'BLecuCnbzrWnhxPgY19dd4QqJ2VCAdCUwTLprVsWb76XPtTIOwvQ1wKDF6uLHUs6UAmMC_tY6EXEb9MxdDr_wwM';
  var SWFILE = 'sw.js';
  var root = document.getElementById('root');
  var state = { logLevel: 'day', logAt: null, user: null, tab: 'home', cat: '', catOpen: false, shareMsg: '', amount: '', note: '', bucketOut: 'cash', bucketIn: 'cash', incAmount: '', incNote: '', day: today(), view: 'day', msg: '', err: '', delId: '', debtSide: 'me', dName: '', dTotal: '', dPaid: '', dDue: '', dMonthly: '', pushOn: false, mText: '', mDate: '', mLead: '5', editId: '', debtBucket: 'cash', dDom: '', dCount: '', dLead: '5', debtEdit: '', edName: '', edTotal: '', edPaid: '', edDue: '', edMonthly: '', edCount: '', edDom: '', edLead: '5', dErr: '', trOpen: false, trFrom: 'cash', trTo: 'insta', trAmount: '', trNote: '', trDay: today(), screen: 'auto', qview: 'root', qpage: 1, adh: '', qerr: '', adhC: {}, setupName: '', setupPhone: '', setupPass: '', setupPass2: '', remember: true, loginPhone: '', loginPass: '', menu: false, profName: '', profEmail: '', profMsg: '', profErr: '', pwCur: '', pwNew: '', pwNew2: '', pwMsg: '', pwErr: '', cntcash: '', cnthand: '', cntinsta: '', countDay: '', countMsg: '' };

  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function read(k, d) { try { var v = localStorage.getItem(P + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(P + k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function num(v) { var x = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(x) ? x : 0; }
  function money(n) { return num(n).toFixed(2); }
  function moneyS(n) { var s = money(n); return s.charAt(0) === '-' ? '\u2066' + s + '\u2069' : s; }
  function netLine(net) {
    var v = num(net);
    return v < 0
      ? '<p class="total">الصافي عليّا: ' + moneyS(v) + '\u00a0ج.م</p>'
      : '<p class="total">الصافي: ' + moneyS(v) + '\u00a0ج.م</p>';
  }
  function nfmt(n) { return String(Math.round(num(n) * 100) / 100); }
  function r2(n) { return Math.round(num(n) * 100) / 100; }
  function dn(ts) { var d = new Date(ts); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dmy(s) { s = String(s || ''); return s.length >= 10 ? s.slice(8, 10) + '-' + s.slice(5, 7) + '-' + s.slice(0, 4) : s; }
  function uid() { return 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  // ---- accounts (own, separate from مشاويري) ----
  function users() { return read('users', []); }
  function saveUsers(u) { write('users', u); }
  function hash(pass, salt) { return btoa(unescape(encodeURIComponent(salt + '::' + pass + '::hisabi'))).replace(/=+$/, ''); }
  function session() {
    var a = read('session', null);
    if (a && a.userId) return a;
    try { var b = JSON.parse(sessionStorage.getItem(P + 'session') || 'null'); if (b && b.userId) return b; } catch (e) {}
    return null;
  }
  function setSession(v, remember) {
    var keep = remember === undefined ? read('remember', true) : !!remember;
    write('remember', keep);
    if (keep) { write('session', v); try { sessionStorage.removeItem(P + 'session'); } catch (e) {} }
    else { try { localStorage.removeItem(P + 'session'); sessionStorage.setItem(P + 'session', JSON.stringify(v)); } catch (e) {} }
  }
  function phone(v) {
    var d = String(v || '').replace(/[^0-9]/g, '');
    if (d.indexOf('0020') === 0) d = d.slice(4);
    else if (d.indexOf('20') === 0 && d.length === 12) d = d.slice(2);
    if (d.length === 10 && d.charAt(0) === '1') d = '0' + d;
    return /^01[0125][0-9]{8}$/.test(d) ? d : '';
  }
  function passOk(p) { var s = String(p || ''); return /^[0-9]{4}$|^[0-9]{6}$/.test(s); }

  // ---- data ----
  function dataKey(id) { return 'u:' + id + ':money'; }
  function getData() { var d = read(dataKey(state.user.id), null); if (!d || typeof d !== 'object') d = { items: [], tomb: {} }; if (!Array.isArray(d.items)) d.items = []; if (!Array.isArray(d.debts)) d.debts = []; if (!Array.isArray(d.notes)) d.notes = []; if (!Array.isArray(d.counts)) d.counts = []; if (!Array.isArray(d.quotes)) d.quotes = []; if (!Array.isArray(d.trips)) d.trips = []; if (!d.tomb || typeof d.tomb !== 'object') d.tomb = {}; if (!d.wird || typeof d.wird !== 'object') d.wird = { pos: 1, pages: 1, day: '', done: 0, last: 0 }; if (!d.fuel || typeof d.fuel !== 'object') d.fuel = { price: 23, kml: '', oilPrice: 1500, oilKm: 4000, tyrePrice: 0, tyreKm: 0, maintPrice: 1000, maintKm: 1000, cleanPrice: 0, cleanKm: 0, km: '' };
    else {
      if (d.fuel.oilPrice === undefined) d.fuel.oilPrice = 1500;
      if (d.fuel.oilKm === undefined) d.fuel.oilKm = 4000;
      if (d.fuel.tyrePrice === undefined) d.fuel.tyrePrice = 0;
      if (d.fuel.tyreKm === undefined) d.fuel.tyreKm = 0;
      if (d.fuel.maintPrice === undefined) d.fuel.maintPrice = 1000;
      if (d.fuel.maintKm === undefined) d.fuel.maintKm = 1000;
      if (d.fuel.cleanPrice === undefined) d.fuel.cleanPrice = 0;
      if (d.fuel.cleanKm === undefined) d.fuel.cleanKm = 0;
    }
    if (!d.nset || typeof d.nset !== 'object') d.nset = { wirdOn: true, wirdTime: '09:00', sabahOn: true, sabahTime: '06:30', masaOn: true, masaTime: '17:30', dayOn: false, dayEvery: 3, dayFrom: 9, dayTo: 24 };
    if (d.nset.dayTo === 21 && !d.nset.dayTo24) { d.nset.dayTo = 24; d.nset.dayTo24 = 1; } return d; }
  function setData(d) { var ok = write(dataKey(state.user.id), d); if (typeof syncPush === 'function') syncPush(); return ok; }
  // مرة واحدة: «كافية» القديمة تبقى «كافيه» (بموافقة أسامة) — من غير أي تغيير تاني في المدخل
  function fixCats() {
    var d = getData(), hit = 0;
    d.items.forEach(function (x) { if (x && x.cat === 'كافية') { x.cat = 'كافيه'; hit++; } });
    if (hit) setData(d);
    return hit;
  }
  function items() { return getData().items; }
  function typ(x) { return x && x.type === 'tr' ? 'tr' : (x && x.type === 'in' ? 'in' : 'out'); }
  function bkey(x) { return x && (x.bucket === 'hand' || x.bucket === 'insta') ? x.bucket : 'cash'; }
  function bLabel(k) { return k === 'hand' ? 'نقدي' : k === 'insta' ? 'انستا' : 'كاش'; }
  function tot(a) { return a.reduce(function (t, x) { return t + num(x.amount); }, 0); }
  function ins() { return items().filter(function (x) { return typ(x) === 'in'; }); }
  function outs() { return items().filter(function (x) { return typ(x) === 'out'; }); }
  function trs() { return items().filter(function (x) { return typ(x) === 'tr'; }); }
  function trIn(k) { return tot(trs().filter(function (x) { return x.to === k; })); }
  function trOut(k) { return tot(trs().filter(function (x) { return x.from === k; })); }
  function balOf(k) { return tot(ins().filter(function (x) { return bkey(x) === k; })) - tot(outs().filter(function (x) { return bkey(x) === k; })) + trIn(k) - trOut(k); }
  function balTotal() { return balOf('cash') + balOf('hand') + balOf('insta'); }
  function push(row) {
    var d = getData();
    d.items.unshift(Object.assign({ id: uid(), ts: Date.now(), upd: Date.now() }, row));
    setData(d);
  }
  function pushTr(from, to, amount, ts, note) {
    var d = getData();
    d.items.unshift({ id: uid(), ts: ts, upd: Date.now(), type: 'tr', from: from, to: to, amount: amount, note: note || '' });
    setData(d);
  }
  function debts() { return getData().debts; }
  function notes() { return getData().notes || []; }
  function addNote(text, date, lead) {
    var d = getData();
    d.notes = d.notes || [];
    d.notes.push({ id: 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), text: text, date: date, lead: (lead === undefined ? 5 : lead), ts: Date.now(), upd: Date.now() });
    setData(d);
  }
  function updNote(id, text, date, lead) {
    var d = getData();
    (d.notes || []).forEach(function (x) { if (x.id === id) { x.text = text; x.date = date; x.lead = (lead === undefined ? leadOf(x) : lead); x.upd = Date.now(); } });
    setData(d);
  }
  function delNote(id) {
    var d = getData();
    d.notes = (d.notes || []).filter(function (x) { return x.id !== id; });
    d.tomb[id] = Date.now();
    setData(d);
  }
  function memDays(x) {
    if (!x.date) return null;
    var t0 = new Date(); t0.setHours(0, 0, 0, 0);
    var d = new Date(x.date + 'T12:00:00'); if (!isFinite(d.getTime())) return null; d.setHours(0, 0, 0, 0);
    return Math.round((d.getTime() - t0.getTime()) / 86400000);
  }
  function memWhen(x) {
    var n = memDays(x);
    if (n === null) return '';
    if (n === 0) return 'النهارده';
    if (n === 1) return 'بكرة';
    if (n === 2) return 'بعد بكرة';
    if (n > 0) return 'باقي ' + n + ' أيام';
    if (n === -1) return 'فات من يوم';
    if (n === -2) return 'فات من يومين';
    return 'فات من ' + Math.abs(n) + ' يوم';
  }
  function rem(x) { return Math.max(0, num(x.total) - num(x.paid)); }
  function leadDefault() {
    var v = num((getData().nset || {}).lead);
    return (isFinite(v) && v >= 0 && v <= 60) ? Math.floor(v) : 5;
  }
  function leadOf(x) { var v = x.lead; if (v === undefined || v === null || v === '') return leadDefault(); var n = num(v); return (isFinite(n) && n >= 0) ? Math.floor(n) : leadDefault(); }
  function domOf(x) { var d = num(x.dom); return d >= 1 && d <= 28 ? d : 0; }
  function addMonths(d, n, dom) {
    var y = d.getFullYear(), m = d.getMonth() + n, day = dom || d.getDate();
    var t = new Date(y, m, 1);
    var last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
    t.setDate(Math.min(day, last));
    t.setHours(0, 0, 0, 0);
    return t;
  }
  function nextDue(x) {
    var t0 = new Date(); t0.setHours(0, 0, 0, 0);
    var dom = domOf(x);
    var d = null;
    if (x.due) { var t = new Date(x.due + 'T12:00:00'); if (isFinite(t.getTime())) { d = t; d.setHours(0, 0, 0, 0); } }
    if (!d) { if (!dom) return null; d = new Date(t0.getTime()); d.setDate(dom); d.setHours(0, 0, 0, 0); }
    var guard = 0;
    while (d < t0 && guard++ < 400) d = addMonths(d, 1, dom);
    return d;
  }
  function dueInfo(x) {
    var d = nextDue(x); if (!d) return null;
    var t0 = new Date(); t0.setHours(0, 0, 0, 0);
    var days = Math.round((d.getTime() - t0.getTime()) / 86400000);
    return { date: dn(d.getTime()), days: days, soon: days <= leadOf(x) };
  }
  function instLeft(x) {
    var c = num(x.count);
    if (c > 0) return Math.max(0, c - num(x.paidCount || 0));
    var m = num(x.monthly);
    return m > 0 ? Math.ceil(rem(x) / m) : 0;
  }
  function daysTxt(n) {
    if (n === 0) return 'القسط النهارده';
    if (n === 1) return 'باقي يوم واحد على القسط';
    if (n === 2) return 'باقي يومين على القسط';
    return 'باقي ' + n + ' أيام على القسط';
  }
  function sideOf(x) { return x && x.side === 'them' ? 'them' : 'me'; }
  function totalSide(side) { return debts().filter(function (x) { return sideOf(x) === side; }).reduce(function (t, x) { return t + rem(x); }, 0); }
  function addDebt(row) {
    var d = getData();
    d.debts = d.debts || [];
    d.debts.push(Object.assign({ id: 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), upd: Date.now() }, row));
    setData(d);
  }
  // تعديل بند موجود: بيغيّر خاناته بس، والحركات المسجلة قبل كده (الدفعات في الخارج/الوارد) مابتتمسحش
  function updateDebt(id, row) {
    var d = getData();
    (d.debts || []).forEach(function (y) {
      if (y.id !== id) return;
      Object.keys(row).forEach(function (k) { y[k] = row[k]; });
      y.upd = Date.now();
    });
    setData(d);
  }
  function delDebt(id) {
    var d = getData();
    d.debts = (d.debts || []).filter(function (x) { return x.id !== id; });
    d.tomb[id] = Date.now();
    // لو البند اتحذف: حركات السداد اللي عليه تفضل حركة عادية (الفلوس اتحركت فعلاً)، بس تتشال منها علامة البند
    (d.items || []).forEach(function (it) {
      if (it && it.debtId === id) { delete it.debtId; delete it.debtStep; delete it.debtPrevDue; it.upd = Date.now(); }
    });
    setData(d);
  }
  function settle(x) {
    var d = getData();
    var step = num(x.monthly) > 0 ? Math.min(num(x.monthly), rem(x)) : rem(x);
    if (!(step > 0)) return 0;
    var due = x.due || '';
    (d.debts || []).forEach(function (y) {
      if (y.id !== x.id) return;
      y.paid = num(y.paid) + step; y.upd = Date.now();
      if (num(y.count) > 0) y.paidCount = num(y.paidCount || 0) + 1;
      if (num(y.monthly) > 0 && y.paid < num(y.total)) {
        var base = nextDue(y);
        if (!base && due) { var d0 = new Date(due + 'T12:00:00'); if (isFinite(d0.getTime())) base = d0; }
        if (base) y.due = dn(addMonths(base, 1, domOf(y)).getTime());
      }
    });
    // mirror into الخارج / الوارد so the two screens agree
    d.items.unshift({ id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ts: Date.now(), upd: Date.now(), type: sideOf(x) === 'me' ? 'out' : 'in', amount: step, cat: sideOf(x) === 'me' ? 'التزامات' : 'وارد', bucket: state.debtBucket || 'cash', note: x.name, debtId: x.id, debtStep: step, debtPrevDue: due });
    setData(d);
    return step;
  }
  function del(id) {
    var d = getData();
    var it = (d.items || []).filter(function (x) { return x.id === id; })[0];
    d.items = d.items.filter(function (x) { return x.id !== id; });
    d.tomb[id] = Date.now();
    // حركة قديمة اتسجلت قبل ما نربط الدفعات بالبند؟ نحاول نلاقي بندها (نفس الاسم + نفس الناحية + المدفوع يكفي)
    if (it && !it.debtId && String(it.note || '').trim()) {
      var wantSide = it.type === 'in' ? 'them' : 'me';
      var nm = String(it.note || '').trim();
      if (it.type !== 'out' || String(it.cat || '') === 'التزامات') {
        var cands = (d.debts || []).filter(function (y) {
          return sideOf(y) === wantSide && String(y.name || '').trim() === nm && num(y.paid) >= num(it.amount);
        });
        if (cands.length === 1) { it.debtId = cands[0].id; it.debtStep = num(it.amount); it.debtPrevDue = ''; it.legacy = 1; }
      }
    }
    // حركة كانت سداد لبند؟ البند يرجع لحالته قبل السداد (المتبقي يزيد، والحالة ترجع مستحق)
    if (it && it.debtId) {
      (d.debts || []).forEach(function (y) {
        if (y.id !== it.debtId) return;
        y.paid = Math.max(0, num(y.paid) - num(it.debtStep || it.amount));
        if (num(y.count) > 0) y.paidCount = Math.max(0, num(y.paidCount || 0) - 1);
        if (it.debtPrevDue) y.due = it.debtPrevDue;
        else if (it.legacy && num(y.monthly) > 0 && y.due) {
          var dd = new Date(y.due + 'T12:00:00');
          if (isFinite(dd.getTime())) y.due = dn(addMonths(dd, -1, domOf(y)).getTime());
        }
        y.upd = Date.now();
      });
    }
    setData(d);
  }


  // ---- own sync (own tables in the مشاويري Supabase project, its own namespace) ----
  var RPC = 'https://fmamnoxechwaefacbzjr.supabase.co/rest/v1/rpc';
  var KEY = 'sb_publishable_96j6eB6tf8nUp5TJMBTuMg_5xdCWPzR';
  function rpc(name, body) {
    return fetch(RPC + '/' + name, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + KEY },
      body: JSON.stringify(body || {})
    }).then(function (r) { return r.json(); }).catch(function () { return null; });
  }

  // ---- شريط حالة المزامنة ----
  var SYNCBAR = (function () {
    var el = null, hideT = null;
    function ensure() {
      if (el && document.body) return el;
      if (!document.body) return null;
      el = document.createElement('div'); el.id = 'hsyncbar';
      el.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:99999;font:600 12px/1.7 system-ui,"Segoe UI",Arial;text-align:center;padding:2px 6px;direction:rtl;display:none;color:#fff';
      document.body.appendChild(el); return el;
    }
    function set(state, msg) {
      var e = ensure(); if (!e) return;
      clearTimeout(hideT);
      if (state === 'ok') {
        e.textContent = 'متزامن'; e.style.background = '#1a7f37'; e.style.display = 'block';
        hideT = setTimeout(function () { e.style.display = 'none'; }, 3000); return;
      }
      e.textContent = msg || (state === 'off' ? 'مستني نت' : 'فشل الرفع');
      e.style.background = state === 'off' ? '#9a6700' : '#b42318';
      var b = document.createElement('button'); b.type = 'button'; b.textContent = 'جرّب تاني';
      b.style.cssText = 'margin-inline-start:8px;font:600 11px system-ui;border:0;border-radius:6px;padding:2px 8px;background:rgba(255,255,255,.9);color:#111';
      b.onclick = function (ev) { ev.preventDefault(); ev.stopPropagation(); if (navigator.onLine) { try { syncPull(); } catch (e2) {} } else { set('off', 'مستني نت'); } };
      e.appendChild(b); e.style.display = 'block';
    }
    window.addEventListener('offline', function () { set('off', 'مستني نت'); });
    window.addEventListener('online', function () { set('off', 'بيحاول يرفع'); try { if (state.user && state.user.remote) syncPull().then(function () { render(); }); } catch (e) {} });
    document.addEventListener('DOMContentLoaded', function () { if (!navigator.onLine) set('off', 'مستني نت'); });
    if (!navigator.onLine) set('off', 'مستني نت');
    return { set: set };
  })();

  // ---- دمج الجهازين ----
  function sigOf(d) {
    function one(a) { return (a || []).map(function (x) { return String(x && x.id) + ':' + num(x && x.upd); }).sort().join(','); }
    if (!d) return '';
    return one(d.items) + '|' + one(d.debts) + '|' + one(d.notes) + '|' + one(d.counts);
  }
  // كل سجل ليه رقم لوحده، فالدمج بيضم اللي على الجهاز واللي على السيرفر.
  // لو نفس السجل اتعدل في مكانين: الأحدث بالتوقيت (upd) هو اللي يكسب.
  // المحذوف بيتسجل في tomb — وأي جهاز قديم بيسحب الأول، فمايقدرش يرجّعه.
  function mergeState(a, b) {
    var out = { items: [], debts: [], notes: [], counts: [], quotes: [], trips: [], tomb: {} };
    var idx = { items: {}, debts: {}, notes: {}, counts: {}, quotes: {}, trips: {} };
    function add(kind, x, isRemote) {
      if (!x || !x.id) return;
      var cur = idx[kind][x.id];
      if (!cur) { idx[kind][x.id] = { v: x }; return; }
      var nu = num(x.upd || x.ts || 0), cu = num(cur.v.upd || cur.v.ts || 0);
      if (nu > cu || (nu === cu && isRemote)) cur.v = x;
    }
    [a, b].forEach(function (st) {
      if (!st || typeof st !== 'object') return;
      ['items', 'debts', 'notes', 'counts', 'quotes', 'trips'].forEach(function (kind) {
        (Array.isArray(st[kind]) ? st[kind] : []).forEach(function (x) { add(kind, x, st === b); });
      });
      Object.keys(st.tomb || {}).forEach(function (k) { out.tomb[k] = Math.max(num(out.tomb[k] || 0), num(st.tomb[k] || 0)); });
    });
    ['items', 'debts', 'notes', 'counts', 'quotes', 'trips'].forEach(function (kind) {
      Object.keys(idx[kind]).forEach(function (id) {
        var x = idx[kind][id].v;
        if (out.tomb[id] && num(out.tomb[id]) >= num(x.upd || x.ts || 0)) return;
        out[kind].push(x);
      });
    });
    out.items.sort(function (x, y) { return (y.ts || 0) - (x.ts || 0); });
    out.quotes.sort(function (x, y) { return (y.ts || 0) - (x.ts || 0); });
    out.trips.sort(function (x, y) { return (y.ts || 0) - (x.ts || 0); });
    // الإعدادات (إشعارات/وِرد) بتتزامن كمان — الأحدث تعديل هو اللي يكسب
    // خلفية صورة القائمة — الأحدث تعديل هو اللي يكسب
    var ba = num(a && a.quoteBgUpd || 0), bb = num(b && b.quoteBgUpd || 0);
    if (ba || bb) {
      var src = bb > ba ? b : a;
      if (src && src.quoteBg) { out.quoteBg = src.quoteBg; out.quoteBgUpd = num(src.quoteBgUpd || 0); }
    }
    ['nset', 'wird', 'fuel'].forEach(function (k) {
      var ka = num(a && a[k + 'Upd'] || 0), kb = num(b && b[k + 'Upd'] || 0);
      var pick = kb > ka ? (b[k] || a[k]) : (a[k] || b[k]);
      if (pick && typeof pick === 'object') out[k] = JSON.parse(JSON.stringify(pick));
      out[k + 'Upd'] = Math.max(ka, kb);
    });
    return out;
  }

  // ---- مزامنة آمنة: اسحب ← ادمج ← ارفع (مفيش رفع بيستبدل من غير سحب) ----
  var pushTimer = null, syncChain = null, syncWanted = false, lastCycle = 0;

  function syncPush() {
    if (!state.user || !state.user.remote) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(function () { syncCycle(); }, 1200);
  }
  function syncPull() { return syncCycle(); }

  function syncCycle(tries) {
    if (!state.user || !state.user.remote) return Promise.resolve(0);
    if (syncChain) { syncWanted = true; return syncChain; }
    syncChain = runCycle(tries || 0).then(function (n) {
      syncChain = null;
      if (syncWanted) { syncWanted = false; return syncCycle(); }
      return n;
    }, function () { syncChain = null; return 0; });
    return syncChain;
  }

  function runCycle(tries) {
    if (!state.user || !state.user.remote) return Promise.resolve(0);
    var before = sigOf(getData());
    return rpc('hs_pull', { p_user_id: state.user.remote, p_hash: state.user.hash }).then(function (res) {
      if (!res) { SYNCBAR.set('err', 'مش قادر أوصل — جرّب تاني'); return 0; }
      if (res.ok === false) { syncAuthFail(res); return 0; }
      var revA = num(res.rev || 0);
      var merged = mergeState(getData(), res.data);
      write(dataKey(state.user.id), merged);   // على الجهاز بس — الرفع بعده
      return rpc('hs_push', { p_user_id: state.user.remote, p_hash: state.user.hash, p_data: merged }).then(function (r2) {
        if (!r2) { SYNCBAR.set('err', 'مش قادر أوصل — جرّب تاني'); return 0; }
        if (r2.ok === false) { syncAuthFail(r2); return 0; }
        // حد تاني رفع في نفس اللحظة؟ اسحب وادمج وارفع تاني
        if (num(r2.rev || 0) !== revA + 1 && tries < 3) return runCycle(tries + 1);
        lastCycle = Date.now();
        SYNCBAR.set('ok', 'متزامن');
        if (sigOf(merged) !== before) softRender();
        return merged.items.length;
      });
    });
  }
  function softRender() {
    var a = document.activeElement;
    if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName || '')) {
      try { a.addEventListener('blur', function () { render(); }, { once: true }); return; } catch (e) {}
    }
    render();
  }
  // الباسورد اتغير من جهاز تاني؟ رسالة واضحة بدل ما يفضل مش قادر يزامن
  function syncAuthFail(res) {
    if (!res || res.ok !== false) return;
    if (res.error !== 'auth') { SYNCBAR.set('err', 'فشل — ' + String(res.error || 'مردّش')); return; }
    var ph = (state.user && state.user.phone) || '';
    var us = users();
    us.forEach(function (x) { if (x.phone === ph) x.stale = 1; });
    saveUsers(us);
    try { localStorage.removeItem(P + 'session'); sessionStorage.removeItem(P + 'session'); } catch (e) {}
    state.user = null;
    state.loginPhone = ph;
    state.loginPass = '';
    state.err = 'الباسورد اتغير من جهاز تاني — ادخل بالباسورد الجديد';
    render();
  }
  // سحب تاني لما التطبيق يرجع للشاشة أو النت يرجع
  function linkRemote() {
    if (!state.user || state.user.remote || !navigator.onLine) return Promise.resolve();
    var u = state.user;
    return rpc('hs_signup', { p_phone: u.phone, p_name: u.name, p_salt: u.salt, p_hash: u.hash }).then(function (res) {
      var done = function (rid) {
        if (!rid) return;
        u.remote = rid;
        var all = users().map(function (x) { return x.id === u.id ? u : x; });
        saveUsers(all);
        state.user = u;
        syncCycle();
      };
      if (res && res.ok && res.user_id) { done(res.user_id); return; }
      if (res && res.ok === false && res.error === 'taken') {
        return rpc('hs_login', { p_phone: u.phone, p_hash: u.hash }).then(function (r2) {
          if (r2 && r2.ok && r2.user_id) done(r2.user_id);
        });
      }
    }).catch(function () {});
  }

  function autoSync(force) {
    if (!state.user) return;
    if (!navigator.onLine) return;
    if (!state.user.remote) { linkRemote(); return; }
    if (!force && Date.now() - lastCycle < 4000) return;
    syncCycle();
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) autoSync(); });
  window.addEventListener('focus', function () { autoSync(); });
  window.addEventListener('online', function () { autoSync(true); });
  setTimeout(function () { try { autoSync(true); } catch (e) {} }, 1800);

  // ---- one-time move of the مشاويري مصاري entries (same origin) ----
  function migrate() {
    if (read('migrated', false)) return 0;
    var found = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!k || k.indexOf('u:') !== 0 || !/:money$/.test(k)) continue;
        var v = null;
        try { v = JSON.parse(localStorage.getItem(k)); } catch (e) { continue; }
        if (v && Array.isArray(v.items)) found = found.concat(v.items);
      }
    } catch (e) {}
    var d = getData();
    var have = {};
    d.items.forEach(function (x) { have[x.id] = 1; });
    var added = 0;
    found.forEach(function (x) {
      if (!x || !x.id || have[x.id]) return;
      var row = { id: x.id, ts: x.ts || Date.now(), upd: x.upd || Date.now(), type: typ(x), amount: num(x.amount), cat: x.cat || (typ(x) === 'in' ? 'وارد' : 'غير ذلك'), note: x.note || '' };
      if (typ(x) === 'tr') { row.from = x.from; row.to = x.to; }
      else if (typ(x) === 'in') row.bucket = x.bucket || 'cash';
      else row.bucket = x.bucket || 'cash';
      d.items.push(row); have[x.id] = 1; added++;
    });
    d.items.sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    setData(d);
    write('migrated', { at: Date.now(), from: 'mashaweeri', added: added });
    return added;
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }

  // ---- push reminders (the app's own notifications) ----
  function urlB64(b) {
    var pad = '='.repeat((4 - b.length % 4) % 4);
    var s = (b + pad).replace(/-/g, '+').replace(/_/g, '/');
    var raw = atob(s), out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }
  function pushSupported() { return ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window); }
  function pushSave(sub) {
    if (!state.user || !state.user.remote || !sub) return Promise.resolve(null);
    var j = sub.toJSON ? sub.toJSON() : { endpoint: sub.endpoint, keys: sub.keys || {} };
    var k = j.keys || {};
    return rpc('hs_push_save', { p_user_id: state.user.remote, p_hash: state.user.hash, p_endpoint: j.endpoint, p_p256dh: k.p256dh || '', p_auth: k.auth || '' });
  }
  function pushQuiet() {
    if (!pushSupported() || Notification.permission !== 'granted') return Promise.resolve(false);
    return navigator.serviceWorker.ready.then(function (reg) {
      return reg.pushManager.getSubscription().then(function (sub) {
        if (!sub) return false;
        state.pushOn = true;
        return pushSave(sub).then(function () { return true; });
      });
    }).catch(function () { return false; });
  }

  // ---- إشعارات التطبيق (أندرويد) ----
  var NAT_HOUR = 9, NAT_MONTHS = 12, NAT_MAX = 250;
  var natLast = '';
  function nat() {
    try { return (typeof window.NativeNotify !== 'undefined' && window.NativeNotify) ? window.NativeNotify : null; } catch (e) { return null; }
  }
  function natState() {
    var b = nat(); if (!b || !b.state) return null;
    try { return JSON.parse(b.state()); } catch (e) { return null; }
  }
  function natDays(n) { return n === 1 ? 'يوم' : (n === 2 ? 'يومين' : n + ' أيام'); }
  function natAt(day, h) { var d = new Date(day.getTime()); d.setHours(h, 0, 0, 0); return d.getTime(); }
  function isoOfDay(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function fmtWhen(ms) {
    var d = new Date(ms);
    if (!isFinite(d.getTime())) return '';
    return dmy(isoOfDay(d)) + ' الساعة ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function natPayload() {
    var out = [], now = Date.now(), DAY = 86400000;
    notes().forEach(function (n) {
      if (!n.date) return;
      var p = String(n.date).split('-').map(Number);
      if (p.length < 3 || !p[0] || !p[1] || !p[2]) return;
      var day = new Date(p[0], p[1] - 1, p[2], 0, 0, 0, 0);
      if (!isFinite(day.getTime())) return;
      var txt = n.text || 'تذكار';
      var lead = leadOf(n);
      var at = natAt(day, NAT_HOUR);
      if (lead > 0) out.push({ id: 'note-' + n.id + '-' + n.date + '-l', at: at - lead * DAY, title: 'تذكار بعد ' + natDays(lead), body: txt + ' — يوم ' + dmy(n.date) });
      out.push({ id: 'note-' + n.id + '-' + n.date + '-d', at: at, title: 'تذكار النهارده', body: txt });
    });
    debts().forEach(function (x) {
      if (rem(x) <= 0) return;
      var base = nextDue(x); if (!base) return;
      var dom = domOf(x), lead = leadOf(x), left = instLeft(x);
      var recurring = num(x.monthly) > 0 || dom > 0;
      var count = recurring ? Math.min(left > 0 ? left : NAT_MONTHS, NAT_MONTHS) : 1;
      var side = sideOf(x) === 'them' ? 'ليّا' : 'عليّا';
      var amount = num(x.monthly) > 0 ? Math.min(num(x.monthly), rem(x)) : rem(x);
      for (var k = 0; k < count; k++) {
        var day = k === 0 ? new Date(base.getTime()) : addMonths(base, k, dom || base.getDate());
        var iso = isoOfDay(day);
        var at = natAt(day, NAT_HOUR);
        var line = side + ' · ' + x.name + ' · ' + money(amount) + ' ج.م — يوم ' + dmy(iso);
        if (lead > 0) out.push({ id: 'due-' + x.id + '-' + iso + '-l', at: at - lead * DAY, title: 'قسط بعد ' + natDays(lead), body: line });
        out.push({ id: 'due-' + x.id + '-' + iso + '-d', at: at, title: 'النهارده قسط', body: line });
      }
    });
    var ns = nset();
    var wd = getData().wird || { pos: 1, pages: 1 };
    function nextAt(hhmm) {
      var q = String(hhmm || '09:00').split(':').map(Number);
      var d = new Date();
      d.setHours(q[0] || 0, q[1] || 0, 0, 0);
      if (d.getTime() <= now + 60000) d.setDate(d.getDate() + 1);
      return d.getTime();
    }
    if (ns.wirdOn) {
      var pg = Math.min(604, Math.max(1, Number(wd.pos) || 1));
      out.push({ id: 'wird', at: nextAt(ns.wirdTime), title: 'وِرد النهارده', body: 'صفحة ' + pg + ' — ' + qSuraName(pg) + ' · ' + (Number(wd.pages) || 1) + ' صفحة في اليوم' });
    }
    if (ns.sabahOn) out.push({ id: 'sabah', at: nextAt(ns.sabahTime), title: 'أذكار الصباح', body: adhShort(0) });
    if (ns.masaOn) out.push({ id: 'masa', at: nextAt(ns.masaTime), title: 'أذكار المساء', body: adhShort(3) });
    if (ns.dayOn) {
      var every = Math.max(1, Number(ns.dayEvery) || 2), from = Number(ns.dayFrom) || 9, to = Number(ns.dayTo) || 21;
      for (var hh = from; hh <= to; hh += every) out.push({ id: 'dhikr-' + hh, at: nextAt(hh + ':00'), title: 'ذكر', body: adhShort(hh) });
    }
    out = out.filter(function (r) { return r.at > now; }).sort(function (a, b) { return a.at - b.at; });
    return out.slice(0, NAT_MAX);
  }
  function natSync(force) {
    var b = nat(); if (!b || !b.sync) return;
    var s;
    try { s = JSON.stringify(natPayload()); } catch (e) { return; }
    if (!force && s === natLast) return;
    natLast = s;
    try { b.sync(s); } catch (e) {}
  }
  window.__nativeRefresh = function () { natLast = ''; if (state.user) render(); };

  // ---- قرآن وأذكار ----
  var QSURA = [1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 13, 13, 13, 13, 13, 13, 13, 14, 14, 14, 14, 14, 14, 15, 15, 15, 15, 15, 15, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 17, 17, 17, 17, 17, 17, 17, 17, 17, 17, 17, 17, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 19, 19, 19, 19, 19, 19, 19, 19, 20, 20, 20, 20, 20, 20, 20, 20, 20, 21, 21, 21, 21, 21, 21, 21, 21, 21, 21, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 23, 23, 23, 23, 23, 23, 23, 23, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 25, 25, 25, 25, 25, 25, 25, 26, 26, 26, 26, 26, 26, 26, 26, 26, 26, 27, 27, 27, 27, 27, 27, 27, 27, 27, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 29, 29, 29, 29, 29, 29, 29, 29, 30, 30, 30, 30, 30, 30, 31, 31, 31, 31, 32, 32, 32, 33, 33, 33, 33, 33, 33, 33, 33, 33, 33, 34, 34, 34, 34, 34, 34, 34, 35, 35, 35, 35, 35, 35, 36, 36, 36, 36, 36, 37, 37, 37, 37, 37, 37, 37, 38, 38, 38, 38, 38, 38, 39, 39, 39, 39, 39, 39, 39, 39, 39, 40, 40, 40, 40, 40, 40, 40, 40, 40, 41, 41, 41, 41, 41, 41, 42, 42, 42, 42, 42, 42, 42, 43, 43, 43, 43, 43, 43, 44, 44, 44, 45, 45, 45, 45, 46, 46, 46, 46, 47, 47, 47, 47, 48, 48, 48, 48, 48, 49, 49, 50, 50, 50, 51, 51, 51, 52, 52, 53, 53, 53, 54, 54, 54, 55, 55, 55, 56, 56, 56, 57, 57, 57, 57, 58, 58, 58, 58, 59, 59, 59, 60, 60, 60, 61, 62, 62, 63, 64, 64, 65, 65, 66, 66, 67, 67, 67, 68, 68, 69, 69, 70, 70, 71, 72, 72, 73, 73, 74, 74, 75, 76, 76, 77, 78, 78, 79, 80, 81, 82, 83, 83, 85, 86, 87, 89, 89, 91, 92, 95, 97, 98, 100, 103, 106, 109, 112];
  var QNAMES = ["الفاتحة", "البقرة", "آل عمران", "النساء", "المائدة", "الأنعام", "الأعراف", "الأنفال", "التوبة", "يونس", "هود", "يوسف", "الرعد", "ابراهيم", "الحجر", "النحل", "الإسراء", "الكهف", "مريم", "طه", "الأنبياء", "الحج", "المؤمنون", "النور", "الفرقان", "الشعراء", "النمل", "القصص", "العنكبوت", "الروم", "لقمان", "السجدة", "الأحزاب", "سبإ", "فاطر", "يس", "الصافات", "ص", "الزمر", "غافر", "فصلت", "الشورى", "الزخرف", "الدخان", "الجاثية", "الأحقاف", "محمد", "الفتح", "الحجرات", "ق", "الذاريات", "الطور", "النجم", "القمر", "الرحمن", "الواقعة", "الحديد", "المجادلة", "الحشر", "الممتحنة", "الصف", "الجمعة", "المنافقون", "التغابن", "الطلاق", "التحريم", "الملك", "القلم", "الحاقة", "المعارج", "نوح", "الجن", "المزمل", "المدثر", "القيامة", "الانسان", "المرسلات", "النبإ", "النازعات", "عبس", "التكوير", "الإنفطار", "المطففين", "الإنشقاق", "البروج", "الطارق", "الأعلى", "الغاشية", "الفجر", "البلد", "الشمس", "الليل", "الضحى", "الشرح", "التين", "العلق", "القدر", "البينة", "الزلزلة", "العاديات", "القارعة", "التكاثر", "العصر", "الهمزة", "الفيل", "قريش", "الماعون", "الكوثر", "الكافرون", "النصر", "المسد", "الإخلاص", "الفلق", "الناس"];
  var qVerses = null, qAsked = false;

  function qSuraName(p) {
    var i = Math.min(603, Math.max(0, (Number(p) || 1) - 1));
    var s = QSURA[i] || 1;
    return QNAMES[s - 1] || '';
  }
  function arNum(n) {
    return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[Number(d)]; });
  }
  function nset() { return getData().nset; }
  function hmAt(hhmm, off) {
    var q = String(hhmm || '09:00').split(':').map(Number);
    var d = new Date();
    d.setHours(q[0] || 0, q[1] || 0, 0, 0);
    d.setDate(d.getDate() + (off || 0));
    return d.getTime();
  }
  function hrTxt(h) {
    h = Number(h) || 0;
    if (h >= 24) return '١٢ بالليل';
    if (h === 12) return '١٢ الضهر';
    if (h > 12) return arNum(h - 12) + ' بعد الضهر';
    return arNum(h) + ' الصبح';
  }
  function adhShort(i) {
    var list = (window.ADHKAR && window.ADHKAR.shorts) ? window.ADHKAR.shorts : ['سبحان الله وبحمده، سبحان الله العظيم'];
    var fit = list.filter(function (x) { return x.length <= 170; });
    if (!fit.length) fit = list;
    return fit[Math.abs(i) % fit.length];
  }
  function rememberPage(p) {
    var d = getData();
    var n = Math.min(604, Math.max(1, Number(p) || 1));
    if (Number(d.wird.last) === n) return;
    d.wird.last = n;
    d.wirdUpd = Date.now();
    setData(d);
  }
  function lastPage() {
    var w = getData().wird;
    return Math.min(604, Math.max(1, Number(w.last) || Number(w.pos) || 1));
  }
  function wirdNow() {
    var d = getData(), w = d.wird;
    if (w.day !== today()) { w.day = today(); w.done = 0; write(dataKey(state.user.id), d); }
    return w;
  }
  function qData() {
    if (!window.QURAN) return null;
    if (!qVerses) qVerses = window.QURAN.text.split('|');
    return { Q: window.QURAN, v: qVerses };
  }
  function qLoad() {
    if (qAsked || window.QURAN) return;
    qAsked = true;
    var s = document.createElement('script');
    s.src = 'quran.js?v=1';
    s.onload = function () { qAsked = false; render(); };
    s.onerror = function () { qAsked = false; state.qerr = 'مش عارف أجيب المصحف — اتأكد من النت وجرّب تاني'; render(); };
    document.head.appendChild(s);
  }
  function qRef(i) {
    var ss = window.QURAN.sstart, lo = 0, hi = ss.length - 1;
    while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (ss[mid] <= i) lo = mid; else hi = mid - 1; }
    return [lo + 1, i - ss[lo] + 1];
  }
  function pageOfVerse(i) {
    var ps = window.QURAN.pstart, lo = 0, hi = ps.length - 1;
    while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (ps[mid] <= i) lo = mid; else hi = mid - 1; }
    return lo + 1;
  }
  var qIdx = null;
  function qNorm(t) {
    return String(t == null ? '' : t)
      .replace(/[\u0610-\u061A\u064B-\u0655\u0656-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u0640]/g, '')
      .replace(/[\u0622\u0623\u0625\u0627\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A').replace(/\u0626/g, '\u064A').replace(/\u0624/g, '\u0648')
      .replace(/\u0629/g, '\u0647')
      .replace(/[\u200C-\u200F\uFEFF]/g, '')
      .replace(/\s+/g, ' ').trim();
  }
  function qWords() {
    if (qIdx) return qIdx;
    var Q = qData(); if (!Q) return null;
    qIdx = Q.v.map(function (t) { return qNorm(t); });
    return qIdx;
  }
  function qSearch(q) {
    var idx = qWords(); if (!idx) return { hits: [], mode: 'none' };
    var n = qNorm(q);
    if (n.length < 2) return { hits: [], mode: 'short' };
    var words = n.split(' '), hits = [], loose = [];
    for (var i = 0; i < idx.length; i++) {
      var w = idx[i].split(' ');
      var all = true;
      for (var k = 0; k < words.length; k++) if (w.indexOf(words[k]) < 0) { all = false; break; }
      if (all) hits.push(i);
      else if (loose.length < 400 && idx[i].indexOf(n) >= 0) loose.push(i);
    }
    if (hits.length) return { hits: hits, mode: 'word' };
    return { hits: loose, mode: loose.length ? 'part' : 'none' };
  }
  function qMapNorm(raw) {
    var out = '', map = [];
    for (var k = 0; k < raw.length; k++) {
      var c = raw.charAt(k);
      if (/\s/.test(c)) {
        if (out.charAt(out.length - 1) !== ' ') { out += ' '; map.push(k); }
        continue;
      }
      var n = qNorm(c);
      if (!n) continue;
      for (var j = 0; j < n.length; j++) { out += n.charAt(j); map.push(k); }
    }
    return { n: out, map: map };
  }
  function qSnippet(raw, words) {
    var m = qMapNorm(raw), at = -1;
    for (var k = 0; k < words.length && at < 0; k++) {
      var re = new RegExp('(^| )' + words[k].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '( |$)');
      var hit = re.exec(m.n);
      if (hit) at = hit.index + (hit[1] ? 1 : 0);
    }
    if (at < 0) return esc(raw.length > 150 ? raw.slice(0, 150) + '…' : raw);
    var s0 = m.map[at], e0 = m.map[Math.min(m.map.length - 1, at + words.join(' ').length - 1)] + 1;
    var from = Math.max(0, s0 - 60), to = Math.min(raw.length, e0 + 90);
    if (from > 0) { var sp = raw.indexOf(' ', from); if (sp >= 0 && sp < s0) from = sp + 1; }
    if (to < raw.length) { var sp2 = raw.indexOf(' ', to); if (sp2 > 0) to = sp2; }
    return (from > 0 ? '… ' : '') + esc(raw.slice(from, s0)) + '<b class="hl">' + esc(raw.slice(s0, e0)) + '</b>' + esc(raw.slice(e0, to)) + (to < raw.length ? ' …' : '');
  }
  function qSearchCard() {
    var q = state.qsearch || '';
    if (!qData()) { qLoad(); return '<div class="card"><h2>بحث في القرآن</h2><p class="fine">بجيب المصحف…</p>' + (state.qerr ? '<p class="err">' + esc(state.qerr) + '</p>' : '') + '</div>'; }
    var box = '<div class="card"><h2>بحث في القرآن</h2>' +
      '<input id="qsearch" type="search" value="' + esc(q) + '" placeholder="اكتب كلمة… مثال: قل" ' +
      'style="width:100%;font-family:inherit;font-size:16px;padding:12px;border:1px solid #cfe0d5;border-radius:12px;background:#fff">' +
      '<button class="btn" id="qsearch-go" style="width:100%;margin-top:8px">ابحث</button>';
    if (!q) return box + '<p class="fine">البحث بيتجاهل التشكيل وعلامات الوقف وفروق الهمزات.</p></div>';
    var r = qSearch(q);
    if (r.mode === 'short') return box + '<p class="fine">اكتب حرفين على الأقل.</p></div>';
    if (!r.hits.length) return box + '<p class="fine">مفيش نتائج لـ«' + esc(q) + '».</p></div>';
    var shown = r.hits.slice(0, 300), html = '';
    html += '<p class="fine">' + arNum(r.hits.length) + ' نتيجة' + (r.hits.length > shown.length ? ' — بأول ' + arNum(shown.length) : '') +
      (r.mode === 'part' ? ' (بحث بالحروف جوه الكلمة)' : '') + '، بترتيب المصحف</p>';
    var Q = qData();
    for (var k = 0; k < shown.length; k++) {
      var i = shown[k], rf = qRef(i), pg = pageOfVerse(i);
      html += '<button class="qres" data-qgo="' + i + '">' +
        '<b>سورة ' + esc(QNAMES[rf[0] - 1]) + ' · آية ' + arNum(rf[1]) + ' · صفحة ' + arNum(pg) + '</b>' +
        '<span>' + qSnippet(Q.v[i], qNorm(q).split(' ')) + '</span></button>';
    }
    return box + html + '</div>';
  }
  function natStatus() {
    var st = natState() || {};
    var cnt = Number(st.count) || 0;
    var nx = Number(st.next) || 0;
    var tryBtn = '<button class="tiny" id="nat-test" style="width:100%;margin-top:8px">جرّب الإشعار دلوقتي</button>';
    var html;
    if (st.perm === 'granted' && cnt > 0) html = '<p class="okline">التذكير شغال ✓ — ' + cnt + ' تذكير متظبط على التليفون' + (nx > 0 ? '، أقربهم ' + fmtWhen(nx) : '') + '</p>' + tryBtn;
    else if (st.perm === 'granted') html = '<p class="fine">الإشعارات مسموحة، بس مفيش حاجة متظبطة — ضيف تذكار أو التزام بتاريخ.</p>' + tryBtn;
    else if (st.perm === 'denied') html = '<p class="err">الإشعارات مقفولة للتطبيق ده — افتحها من إعدادات الموبايل.</p><button class="btn" id="nat-settings">افتح إعدادات الإشعارات</button>';
    else html = '<p class="fine">محتاج توافق على الإشعارات عشان التذكير يشتغل.</p><button class="btn" id="enable-push">فعّل التذكير</button>';
    if (st.perm === 'granted' && st.exact === false) html += '<p class="fine">كمان اسمح بـ«التذكير الدقيق» عشان الإشعار يجي في ميعاده بالظبط.</p><button class="tiny" id="nat-exact" style="width:100%;margin-top:6px">اسمح بالتذكير الدقيق</button>';
    return html;
  }
  function leadChips(fieldId, cur) {
    var v = String(cur === '' || cur === undefined || cur === null ? leadDefault() : cur);
    return '<div class="buckets leadc" style="grid-template-columns:repeat(8,1fr);margin-top:6px">' +
      [0, 1, 2, 3, 4, 5, 6, 7].map(function (n) {
        return '<button class="tab' + (String(n) === v ? ' on' : '') + '" data-lead="' + fieldId + ':' + n + '">' + arNum(n) + '</button>';
      }).join('') + '</div>';
  }
  function setRow(key, label, sub, timeKey) {
    var ns = nset();
    return '<div class="setrow"><div><b>' + esc(label) + '</b>' + (sub ? '<br><small class="fine">' + esc(sub) + '</small>' : '') + '</div>' +
      '<div class="setctl">' + (timeKey ? '<input type="time" data-ntime="' + timeKey + '" value="' + esc(ns[timeKey]) + '">' : '') +
      '<label class="switch"><input type="checkbox" data-nset="' + key + '"' + (ns[key] ? ' checked' : '') + '><span></span></label></div></div>';
  }
  function quranView() {
    if (state.qview === 'read') return qReadView();
    if (state.qview === 'sura') return qSuraView();
    if (state.qview === 'adh') return adhSectionView();
    return qRootView();
  }
  function qRootView() {
    var sec = state.qsec === 'adh' ? 'adh' : 'quran';
    if (!window.QURAN && !state.qerr) qLoad();
    var tabs = '<div class="qsec">' +
      '<button class="qtab' + (sec === 'quran' ? ' on' : '') + '" data-qsec="quran">القرآن</button>' +
      '<button class="qtab' + (sec === 'adh' ? ' on' : '') + '" data-qsec="adh">الأذكار</button></div>';
    return tabs + (sec === 'adh' ? qAdhRoot() : qQuranRoot());
  }
  function qQuranRoot() {
    var ns = nset();
    var w = wirdNow();
    var pos = Math.min(604, Math.max(1, Number(w.pos) || 1));
    var stop = lastPage();
    var pages = Math.min(20, Math.max(1, Number(w.pages) || 1));
    var pct = Math.round((pos - 1) / 604 * 100);
    return qSearchCard() + '<div class="card"><h2>وِردي</h2>' +
      '<p class="fine">إنت عند صفحة <b>' + arNum(pos) + '</b> من ٦٠٤ — سورة ' + esc(qSuraName(pos)) + '</p>' +
      '<div class="prog"><i style="width:' + pct + '%"></i></div>' +
      '<p class="fine">خلصت ' + arNum(pos - 1) + ' صفحة (' + arNum(pct) + '٪) · النهارده: ' + arNum(Number(w.done) || 0) + ' من ' + arNum(pages) + '</p>' +
      '<div class="buckets" style="grid-template-columns:repeat(2,1fr)"><button class="btn" id="wird-read">علّم صفحة مقروءة</button>' +
      '<button class="tab" id="wird-open">افتح الصفحة</button></div>' +
      '<p class="ttl" style="font-size:14px;margin:12px 0 0;color:#0f6b3d">كام صفحة في اليوم؟</p>' +
      '<div class="buckets" style="grid-template-columns:repeat(5,1fr)">' + [1, 2, 4, 5, 10].map(function (n) {
        return '<button class="tab' + (pages === n ? ' on' : '') + '" data-wpages="' + n + '">' + arNum(n) + '</button>';
      }).join('') + '</div></div>' +
      '<div class="card"><h2>المصحف</h2>' +
      '<p class="fine">نص عثماني مطابق لمصحف المدينة، ٦٠٤ صفحة.</p>' +
      '<p class="fine">آخر صفحة وقفت عندها: <b>' + arNum(stop) + '</b> — سورة ' + esc(qSuraName(stop)) + '</p>' +
      '<div class="buckets" style="grid-template-columns:repeat(2,1fr)"><button class="btn" id="wird-open2">افتح صفحة ' + arNum(stop) + '</button>' +
      '<button class="tab" data-qview="sura">فهرس السور</button></div></div>' +
      '<div class="card"><p class="fine">إشعارات الوِرد والأذكار بتتظبط من زرار «الأذكار» اللي فوق.</p></div>';
  }
  function qAdhRoot() {
    var ns = nset();
    var secs = (window.ADHKAR && window.ADHKAR.sections) || [];
    var everyTxt = ns.dayEvery === 1 ? 'كل ساعة' : (ns.dayEvery === 2 ? 'كل ساعتين' : 'كل ' + arNum(ns.dayEvery) + ' ساعات');
    return '<div class="card"><h2>الأذكار</h2>' +
      (secs.length ? secs.map(function (s) {
        return '<button class="homerow" data-adh="' + s.id + '"><span>' + esc(s.name) + '<br><small>' + esc(s.hint) + '</small></span><b>' + arNum(s.items.length) + '<br><small>ذكر</small></b></button>';
      }).join('') : '<p class="fine">بجيب الأذكار…</p>') +
      '<p class="fine">المصدر: حصن المسلم من أذكار الكتاب والسنة — د. سعيد بن علي بن وهف القحطاني.</p></div>' +
      '<div class="card"><div class="box notif"><p class="ttl">إشعارات القرآن والأذكار</p>' +
      (nat() ? natStatus() : '<p class="fine">الإشعارات بتشتغل من تطبيق «تسعيرة» على التليفون.</p>') +
      setRow('wirdOn', 'وِرد يومي', 'إشعار بصفحة النهارده', 'wirdTime') +
      setRow('sabahOn', 'أذكار الصباح', 'إشعار كل يوم', 'sabahTime') +
      setRow('masaOn', 'أذكار المساء', 'إشعار كل يوم', 'masaTime') +
      setRow('dayOn', 'ذكر على مدار اليوم', 'من ' + hrTxt(ns.dayFrom) + ' لـ ' + hrTxt(ns.dayTo) + '، ' + everyTxt, '') +
      (ns.dayOn ? '<div class="buckets" style="grid-template-columns:repeat(4,1fr)">' + [1, 2, 3, 4].map(function (h) {
        return '<button class="tab' + (Number(ns.dayEvery) === h ? ' on' : '') + '" data-nevery="' + h + '">' + (h === 1 ? 'كل ساعة' : h === 2 ? 'كل ساعتين' : arNum(h) + ' ساعات') + '</button>';
      }).join('') + '</div>' : '') +
      '</div></div>';
  }
  function qPageHtml(p) {
    var Q = qData();
    if (!Q) return '';
    var start = Q.Q.pstart[p - 1];
    var end = p < 604 ? Q.Q.pstart[p] : Q.v.length;
    var html = '', cur = 0;
    for (var i = start; i < end; i++) {
      var r = qRef(i);
      if (r[0] !== cur) {
        cur = r[0];
        html += '<div class="surahead">سورة ' + esc(QNAMES[cur - 1]) + '</div>';
        if (cur !== 1 && cur !== 9) html += '<div class="basmala">' + Q.v[0] + '</div>';
      }
      html += Q.v[i] + ' <span class="v">' + arNum(r[1]) + '</span> ';
    }
    return html;
  }
  function qReadView() {
    var p = Math.min(604, Math.max(1, Number(state.qpage) || lastPage()));
    var Q = qData();
    if (!Q) {
      qLoad();
      return '<div class="card"><h2>المصحف</h2><p class="fine">بجيب المصحف…</p>' +
        (state.qerr ? '<p class="err">' + esc(state.qerr) + '</p>' : '') +
        '<button class="tab" data-qback="1" style="width:100%">رجوع</button></div>';
    }
    var start = Q.Q.pstart[p - 1];
    var end = p < 604 ? Q.Q.pstart[p] : Q.v.length;
    var r0 = qRef(start), r1 = qRef(end - 1);
    var html = qPageHtml(p);
    return '<div class="card"><h2>صفحة ' + arNum(p) + ' من ٦٠٤</h2>' +
      '<p class="fine">' + (r0[0] === r1[0] ? 'الآيات ' + arNum(r0[1]) + '–' + arNum(r1[1]) + ' من سورة ' + esc(QNAMES[r0[0] - 1]) : 'من سورة ' + esc(QNAMES[r0[0] - 1]) + ' لسورة ' + esc(QNAMES[r1[0] - 1])) + '</p>' +
      '<div class="mus7af">' + html + '</div>' +
      '<div class="qnav"><button class="tab" data-qpage="-1"' + (p <= 1 ? ' disabled' : '') + '>السابق</button>' +
      '<button class="tab" data-qpage="1"' + (p >= 604 ? ' disabled' : '') + '>التالي</button></div>' +
      '<div class="qnav" style="margin-top:8px"><button class="btn" id="wird-read2">علّم الصفحة مقروءة</button>' +
      '<button class="tab" data-qback="1">رجوع</button></div>' +
      '<div class="qnav" style="margin-top:8px"><input type="number" id="qgoto" min="1" max="604" value="' + p + '" inputmode="numeric" style="font-family:inherit;font-size:15px;padding:10px;border:1px solid #cfe0d5;border-radius:12px;background:#fff;text-align:center">' +
      '<button class="tab" id="qgoto-go">روح للصفحة</button></div></div>';
  }
  function qSuraView() {
    var Q = qData();
    if (!Q) { qLoad(); return '<div class="card"><h2>فهرس السور</h2><p class="fine">بجيب المصحف…</p><button class="tab" data-qback="1" style="width:100%">رجوع</button></div>'; }
    var btns = QNAMES.map(function (n, i) {
      return '<button data-qsura="' + i + '">' + arNum(i + 1) + ' · ' + esc(n) + '</button>';
    }).join('');
    return '<div class="card"><h2>فهرس السور</h2><div class="suralist">' + btns + '</div>' +
      '<button class="tab" data-qback="1" style="width:100%;margin-top:10px">رجوع</button></div>';
  }
  function adhSectionView() {
    var secs = (window.ADHKAR && window.ADHKAR.sections) || [];
    var s = secs.filter(function (x) { return x.id === state.adh; })[0];
    if (!s) return qRootView();
    var items = s.items.map(function (it, i) {
      var k = s.id + ':' + i;
      var c = Number(state.adhC[k]) || 0;
      var done = it.n > 1 && c >= it.n;
      return '<div class="adhitem' + (done ? ' done' : '') + '"><p>' + esc(it.t) + '</p>' +
        '<div class="adhfoot"><span class="adhcount">' + (it.n > 1 ? '× ' + arNum(it.n) : 'مرة واحدة') + (c ? ' · عدّيت ' + arNum(c) : '') + '</span>' +
        (it.n > 1 ? '<button class="tiny" data-adhcount="' + k + '">عدّيت</button>' : '') + '</div></div>';
    }).join('');
    return '<div class="card"><h2>' + esc(s.name) + '</h2><p class="fine">' + esc(s.hint) + ' · ' + arNum(s.items.length) + ' ذكر</p>' +
      items + '<p class="fine">المصدر: حصن المسلم — د. سعيد بن علي بن وهف القحطاني.</p>' +
      '<button class="tab" data-qback="1" style="width:100%">رجوع</button></div>';
  }

  // ---- rendering ----
  var uiLoaded = false;
  function uiSave() {
    try { localStorage.setItem(P + 'ui', JSON.stringify({ tab: state.tab, qview: state.qview, qpage: state.qpage, qsec: state.qsec })); } catch (e) {}
  }
  function uiLoad() {
    if (uiLoaded) return;
    uiLoaded = true;
    try {
      var u = JSON.parse(localStorage.getItem(P + 'ui') || 'null');
      if (u && typeof u === 'object') {
        if (u.tab) state.tab = u.tab;
        if (u.qview) state.qview = u.qview;
        if (u.qpage) state.qpage = u.qpage;
        if (u.qsec) state.qsec = u.qsec;
      }
    } catch (e) {}
  }
  function render() {
    if (state.user) { uiLoad(); uiSave(); }
    if (!state.user) { root.innerHTML = authView(); bindAuth(); return; }
    fixCats();
    natSync();
    root.innerHTML = appView(); bindApp();
  }

  function authView() {
    var us = users();
    var setup = us.length === 0 && state.mode !== 'login';
    if (setup) {
      return '<div class="wrap"><h1>' + APPNAME + '</h1><div class="card"><h2>تسجيل أول مرة</h2>' +
        field('اسم المستخدم', 'uname', state.setupUser, 'مثال: osama', 'text') +
        field('الباسورد (4 أو 6 أرقام)', 'pass', state.setupPass, '4 أو 6', 'password', 'numeric') +
        field('تأكيد الباسورد', 'pass2', state.setupPass2, 'اكتب الباسورد تاني', 'password', 'numeric') +
        field('رقم التليفون', 'user', state.setupPhone, '01xxxxxxxxx', 'tel', 'tel') +
        field('الإيميل (اختياري)', 'email', state.setupEmail, 'name@mail.com', 'email') +
        '<p class="sh" style="margin-top:10px">صورتك (اختياري)</p>' +
        '<div class="avrow">' +
          '<div class="avbox">' + (state.setupPhoto ? '<img src="' + esc(state.setupPhoto) + '" alt="صورتك">' : '\u{1F642}') + '</div>' +
          '<button class="qbtn" id="photo-pick" type="button">اختار صورة</button>' +
          (state.setupPhoto ? '<button class="qbtn" id="photo-clear" type="button">امسح</button>' : '') +
        '</div>' +
        '<input id="f-photo" type="file" accept="image/*" style="display:none">' +
        (state.err ? '<p class="err">' + esc(state.err) + '</p>' : '') +
        rememberBox() +
        '<button class="btn" id="do-setup">اعمل الحساب</button>' +
        '<p class="fine">كل حساب بيشوف بياناته هو بس — مفيش حد بيشوف بيانات حد.</p>' +
        '<button class="tiny" id="to-login" style="width:100%;margin-top:8px">عندي حساب بالفعل</button></div></div>';
    }
    return '<div class="wrap"><h1>' + APPNAME + '</h1><div class="card"><h2>تسجيل الدخول</h2>' +
      field('رقم التليفون / اسم المستخدم / الإيميل', 'lid', state.loginPhone, '01xxxxxxxxx أو اسم المستخدم أو الإيميل', 'text') +
      field('الباسورد', 'lpass', state.loginPass, '4 أو 6', 'password', 'numeric') +
      (state.err ? '<p class="err">' + esc(state.err) + '</p>' : '') +
      rememberBox() +
      '<button class="btn" id="do-login">دخول</button>' +
      '<button class="tiny" id="to-setup" style="width:100%;margin-top:8px">تسجيل أول مرة</button>' + '</div></div>';
  }

  // بحث عن الحساب بالرقم أو اسم المستخدم أو الإيميل
  function findUser(idv) {
    var s = String(idv || '').trim().toLowerCase();
    var ph = phone(idv);
    var us = users();
    for (var i = 0; i < us.length; i++) {
      var x = us[i];
      if (ph && x.phone === ph) return x;
      if (s && x.username && String(x.username).toLowerCase() === s) return x;
      if (s && x.email && String(x.email).toLowerCase() === s) return x;
    }
    return null;
  }
  function unameOk(v) { return /^[A-Za-z0-9_.\u0621-\u064A]{3,20}$/.test(String(v || '').trim()); }
  function emailOk(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim()); }

  function rememberBox() {
    return '<label class="rem"><input id="f-rem" type="checkbox"' + (state.remember ? ' checked' : '') + '><span>افتكرني على التليفون ده</span></label>';
  }

  function field(label, id, val, ph, type, mode) {
    return '<label class="field"><span>' + esc(label) + '</span><input id="f-' + id + '" type="' + (type || 'text') + '" value="' + esc(val) + '" placeholder="' + esc(ph || '') + '"></label>';
  }

  function appView() {
    var ico = function (d) { return '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
    var tabs = [
      ['fuel', 'تسعيرة', ico('<path d="M6 21V5a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v16"/><path d="M4 21h13"/><path d="M15 9h2.5a2 2 0 0 1 2 2v6a1.5 1.5 0 0 0 3 0V9l-2.5-2.5"/><path d="M7 7h5"/>')],
      ['home', 'الرئيسية', ico('<path d="M4 11l8-7 8 7"/><path d="M6 10v9h12v-9"/>')],
      ['out', 'الخارج', ico('<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>')],
      ['in', 'الوارد', ico('<path d="M12 5v14"/><path d="M6 13l6 6 6-6"/>')],
      ['bal', 'الرصيد', ico('<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18"/><circle cx="17" cy="14.5" r="1"/>')],
      ['log', 'السجل', ico('<path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h10"/>')],
      ['debt', 'الالتزامات', ico('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4"/><path d="M16 3v4"/><path d="M3 11h18"/>')],
      ['mem', 'تذكار', ico('<path d="M6 4h12v16l-6-4-6 4z"/>')],
      ['qur', 'قرآن', ico('<path d="M12 6c-2-1.4-4.6-1.6-7-1.2V19c2.4-.4 5-.2 7 1.2 2-1.4 4.6-1.6 7-1.2V4.8c-2.4-.4-5-.2-7 1.2z"/><path d="M12 6v14.2"/>')],
      ['fuel', 'تسعيرة', ico('<path d="M6 21V5a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v16"/><path d="M4 21h13"/><path d="M15 9h2.5a2 2 0 0 1 2 2v6a1.5 1.5 0 0 0 3 0V9l-2.5-2.5"/><path d="M7 7h5"/>')]
    ];
    var dots = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><circle cx="12" cy="5" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="12" cy="19" r="1.9"/></svg>';
    var menu = '';
    var TOP = [], BOT = [];
    var SHORT = { fuel: 'تسعيرة' };
    var byId = {}; tabs.forEach(function (t) { byId[t[0]] = t; });
    var topnav = '<div class="topnav">' + TOP.map(function (id) {
      var t = byId[id];
      return '<button class="topbtn' + (state.tab === id ? ' on' : '') + '" data-tab="' + id + '" aria-label="' + t[1] + '">' + (SHORT[id] || t[1]) + '</button>';
    }).join('') + '</div>';
    var urow = state.user ? '<div class="userrow">' +
      (state.user.photo ? '<img class="uav" src="' + esc(state.user.photo) + '" alt="">'
        : '<span class="uav uavt">' + esc(String(state.user.username || state.user.name || '?').slice(0, 1)) + '</span>') +
      '<span class="unm">' + esc(state.user.username || state.user.name || '') + '</span></div>' : '';
    var head = '<div class="wrap">' +
      menu + urow +
      (state.shareMsg ? '<p class="sharemsg">' + esc(state.shareMsg) + '</p>' : '');
    var nav = '<nav class="bottomnav" style="display:none">' + BOT.map(function (id) {
      var t = byId[id];
      return '<button class="navbtn' + (state.tab === id ? ' on' : '') + '" data-tab="' + id + '" aria-label="' + t[1] + '">' +
        '<span class="navic">' + t[2] + '</span><span class="navtx">' + t[1] + '</span></button>';
    }).join('') + '</nav>';
    return head + body() + '</div>' + nav;
  }

  function profileView() {
    var u = state.user || {};
    return '<div class="card"><div class="profhead"><h2>بياناتي</h2>' +
        '<button type="button" class="backbtn" data-go="home">رجوع</button></div>' +
      field('الاسم', 'pname', state.profName, 'اسمك') +
      '<label class="field"><span>رقم التليفون</span><input id="f-pphone" type="tel" value="' + esc(u.phone || '') + '" readonly></label>' +
      field('الإيميل', 'pemail', state.profEmail, 'name@example.com', 'email') +
      '<p class="fine">الاسم والإيميل بيتحفظوا على حسابك ويظهروا على أي تليفون تدخل منه.</p>' +
      (state.profMsg ? '<p class="okmsg">' + esc(state.profMsg) + '</p>' : '') +
      (state.profErr ? '<p class="err">' + esc(state.profErr) + '</p>' : '') +
      '<button class="btn" id="save-profile" type="button">حفظ البيانات</button>' +
      '</div>' +
      '<div class="card"><h2>تغيير الباسورد</h2>' +
      field('الباسورد الحالي', 'pwcur', state.pwCur, '4 أو 6 أرقام', 'password', 'numeric') +
      field('الباسورد الجديد', 'pwnew', state.pwNew, '4 أو 6 أرقام', 'password', 'numeric') +
      field('تأكيد الجديد', 'pwnew2', state.pwNew2, 'اكتب الجديد تاني', 'password', 'numeric') +
      '<p class="fine">الباسورد 4 أو 6 أرقام — وبعد ما تغيّره استخدم الجديد في الدخول.</p>' +
      (state.pwMsg ? '<p class="okmsg">' + esc(state.pwMsg) + '</p>' : '') +
      (state.pwErr ? '<p class="err">' + esc(state.pwErr) + '</p>' : '') +
      '<button class="btn" id="save-pass" type="button">تغيير الباسورد</button>' +
      '</div>';
  }

  function loadProfile() {
    if (!state.user) return;
    state.profName = state.user.name || '';
    state.profEmail = state.user.email || '';
    if (!state.user.remote) return;
    rpc('hs_profile', { p_phone: state.user.phone, p_hash: state.user.hash }).then(function (res) {
      if (!res || !res.ok) return;
      state.profName = res.name || state.profName;
      state.profEmail = res.email || '';
      var us = users();
      us.forEach(function (x) { if (x.id === state.user.id) { x.name = state.profName; x.email = state.profEmail; } });
      saveUsers(us);
      state.user.name = state.profName; state.user.email = state.profEmail;
      if (state.tab === 'me') render();
    });
  }

  function saveProfile() {
    if (!state.user) return;
    var name = String(state.profName || '').trim();
    var em = String(state.profEmail || '').trim();
    if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) { state.profErr = 'اكتب إيميل صح'; state.profMsg = ''; render(); return; }
    if (!state.user.remote) { state.profErr = 'الحساب ده مش متزامن — اعمل خروج وادخل تاني'; state.profMsg = ''; render(); return; }
    state.profErr = ''; state.profMsg = 'بيتحفظ...'; render();
    rpc('hs_profile', { p_phone: state.user.phone, p_hash: state.user.hash, p_name: name, p_email: em }).then(function (res) {
      if (!res || !res.ok) { state.profErr = 'مش عارف أحفظ — ' + String((res && res.error) || 'جرب تاني'); state.profMsg = ''; render(); return; }
      state.profName = res.name || name;
      state.profEmail = res.email || em;
      var us = users();
      us.forEach(function (x) { if (x.id === state.user.id) { x.name = state.profName; x.email = state.profEmail; } });
      saveUsers(us);
      state.user.name = state.profName; state.user.email = state.profEmail;
      state.profMsg = 'اتحفظ'; state.profErr = ''; render();
      setTimeout(function () { if (state.profMsg === 'اتحفظ' && state.tab === 'me') { state.profMsg = ''; render(); } }, 2500);
    });
  }

  function savePass() {
    if (!state.user) return;
    var cur = String(state.pwCur || ''), nw = String(state.pwNew || ''), nw2 = String(state.pwNew2 || '');
    if (!cur) { state.pwErr = 'اكتب الباسورد الحالي'; state.pwMsg = ''; render(); return; }
    if (hash(cur, state.user.salt) !== state.user.hash) { state.pwErr = 'الباسورد الحالي غلط'; state.pwMsg = ''; render(); return; }
    if (!passOk(nw)) { state.pwErr = 'الباسورد الجديد لازم يكون 4 أو 6 أرقام'; state.pwMsg = ''; render(); return; }
    if (nw !== nw2) { state.pwErr = 'الجديد مش زي بعضه'; state.pwMsg = ''; render(); return; }
    if (nw === cur) { state.pwErr = 'الجديد زي القديم — اختار باسورد تاني'; state.pwMsg = ''; render(); return; }
    if (!state.user.remote) { state.pwErr = 'الحساب ده مش متزامن — اعمل خروج وادخل تاني'; state.pwMsg = ''; render(); return; }
    state.pwErr = ''; state.pwMsg = 'بيتغير...'; render();
    var salt = uid(), h = hash(nw, salt);
    rpc('hs_chpass', { p_phone: state.user.phone, p_old_hash: state.user.hash, p_new_salt: salt, p_new_hash: h }).then(function (res) {
      if (!res || !res.ok) {
        state.pwErr = (res && res.error === 'bad') ? 'الباسورد الحالي غلط' : 'مش عارف أغيّره — جرب تاني';
        state.pwMsg = ''; render(); return;
      }
      var us = users();
      us.forEach(function (x) { if (x.id === state.user.id) { x.salt = salt; x.hash = h; } });
      saveUsers(us);
      state.user.salt = salt; state.user.hash = h;
      state.pwCur = ''; state.pwNew = ''; state.pwNew2 = '';
      state.pwMsg = 'اتغير الباسورد — استخدمه من دلوقتي'; state.pwErr = ''; render();
    });
  }

  function body() {
    return fuelView();
    if (state.tab === 'me') return profileView();
    if (state.tab === 'home') return homeView();
    if (state.tab === 'out') return outView();
    if (state.tab === 'bal') return balView();
    if (state.tab === 'in') return inView();
    if (state.tab === 'debt') return debtView();
    if (state.tab === 'mem') return memView();
    if (state.tab === 'qur') return quranView();
    if (state.tab === 'fuel') return fuelView();
    return logView();
  }

  function bucketPick(id, val) {
    var lbl = id === 'out' ? 'مصروفة من' : id === 'debt' ? 'بتتسدد من' : id === 'trfrom' ? 'من' : id === 'trto' ? 'إلى' : 'داخلة في';
    return '<p class="ttl" style="font-size:14px;margin:10px 0 0;color:#0f6b3d">' + lbl + '</p><div class="buckets">' +
      BUCKETS.map(function (b) { return '<button class="tab' + (val === b[0] ? ' on' : '') + '" data-bucket="' + id + ':' + b[0] + '">' + b[1] + '</button>'; }).join('') + '</div>';
  }

  function homeView() {
    var t = today();
    var monthKey = t.slice(0, 7);
    var dayOut = tot(items().filter(function (x) { return dn(x.ts) === t && typ(x) === 'out'; }));
    var dayIn = tot(items().filter(function (x) { return dn(x.ts) === t && typ(x) === 'in'; }));
    var monthOut = tot(items().filter(function (x) { return dn(x.ts).slice(0, 7) === monthKey && typ(x) === 'out'; }));
    var monthIn = tot(items().filter(function (x) { return dn(x.ts).slice(0, 7) === monthKey && typ(x) === 'in'; }));
    // أقرب استحقاق من «عليّا» و«ليّا» مع بعض — وكل البنود اللي على نفس اليوم
    var dueList = debts().filter(function (x) { return rem(x) > 0; }).map(function (x) { return { x: x, i: dueInfo(x) }; });
    var dated = dueList.filter(function (o) { return !!o.i; }).sort(function (a, b) { return a.i.days - b.i.days; });
    var nds = [], nearDays = null;
    if (dated.length) { nearDays = dated[0].i.days; nds = dated.filter(function (o) { return o.i.days === nearDays; }).map(function (o) { return o.x; }); }
    else nds = dueList.map(function (o) { return o.x; });
    var upcoming = notes().filter(function (x) { var d = memDays(x); return d !== null && d >= 0; }).sort(function (a, b) { return memDays(a) - memDays(b); });
    var nn = upcoming[0];
    if (!nn) {
      var past = notes().filter(function (x) { var d = memDays(x); return d !== null && d < 0; }).sort(function (a, b) { return memDays(b) - memDays(a); });
      nn = past[0];
    }
    var h = '<div class="card"><h2>الرئيسية</h2>' +
      '<p class="fine" style="margin:0 0 4px">النهارده ' + esc(t) + '</p>' +
      '<button class="homerow" data-go="out"><span>صرفت النهارده</span><b>' + money(dayOut) + ' ج.م</b></button>' +
      '<button class="homerow" data-go="in"><span>اللي داخل النهارده</span><b>' + money(dayIn) + ' ج.م</b></button>' +
      '<div class="homepair">' +
        '<button class="homemini" data-go="log"><span>صرفت الشهر ده</span><b>' + money(monthOut) + ' ج.م</b></button>' +
        '<button class="homemini" data-go="in"><span>اللي دخل الشهر ده</span><b>' + money(monthIn) + ' ج.م</b></button>' +
      '</div>';
    if (nds.length) {
      var di = dueInfo(nds[0]);
      var multi = nds.length > 1;
      var lines = nds.map(function (x) {
        var amount = num(x.monthly) > 0 ? Math.min(num(x.monthly), rem(x)) : rem(x);
        return esc(sideOf(x) === 'them' ? 'ليّا' : 'عليّا') + ' · ' + esc(x.name) + ' · ' + money(amount) + '&nbsp;ج.م';
      }).join('<br>');
      h += '<button class="homerow tall" data-go="debt"><span>أقرب قسط جاي' + (multi ? ' (' + (nds.length === 2 ? 'بندين' : nds.length + ' بنود') + ')' : '') +
        '<br><small>' + lines + (di ? '<br>' + esc(daysTxt(di.days)) : '') + '</small></span><b>' + (di ? esc(dmy(di.date)) : '') + '</b></button>';
    } else {
      h += '<button class="homerow" data-go="debt"><span>أقرب قسط جاي</span><b>مفيش</b></button>';
    }
    if (nn) {
      h += '<button class="homerow tall" data-go="mem"><span>أقرب تذكار<br><small>' + esc(nn.text) + '</small></span><b>' + esc(dmy(nn.date)) + '<br><small>' + esc(memWhen(nn)) + '</small></b></button>';
    } else {
      h += '<button class="homerow" data-go="mem"><span>أقرب تذكار</span><b>مفيش</b></button>';
    }
    return h + '</div>' + wirdCard();
  }

  function outView() {
    var daySum = tot(items().filter(function (x) { return dn(x.ts) === state.day && typ(x) === 'out'; }));
    var list = outs().slice().sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    var html = '<div class="card"><h2>الخارج</h2>' +
      '<div class="box"><p class="ttl">صرفت كام؟</p>' +
      field('المبلغ', 'amount', state.amount, '0') + bucketPick('out', state.bucketOut) +
      '<div class="catsbox">' +
        '<button class="catshead" id="toggle-cats"><span>صرفت في أي؟ <small>(اختياري)</small></span><b>' + (state.cat ? esc(state.cat) : 'اختار') + ' ▾</b></button>' +
        (state.catOpen ? '<div class="cats">' +
          CATS.map(function (c) { return '<button class="cat' + (state.cat === c ? ' on' : '') + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div>' : '') +
      '</div>' +
      field(state.cat === 'غير ذلك' ? 'صرفت في إيه' : 'ملاحظة (اختياري)', 'note', state.note, state.cat === 'غير ذلك' ? 'مثال: حاجة للبيت' : 'اختياري') +
      (state.err ? '<p class="err">' + esc(state.err) + '</p>' : '') +
      '<button class="btn" id="add-out">سجل الصرف</button></div>' +
      '<p class="fine">صرفت في ' + esc(state.day) + ': ' + money(daySum) + ' ج.م</p>' +
      '<p class="fine">إجمالي الخارج: ' + money(tot(list)) + ' ج.م</p>' +
      (list.length ? list.map(rowHtml).join('') : '<p class="fine">مفيش مصاريف متسجلة</p>') + '</div>';
    return html;
  }
  function fuelMath(f, km, paidExtra) {
    f = f || {};
    km = num(km);
    var price = num(f.price), kml = num(f.kml);
    var oilPrice = num(f.oilPrice), oilKm = num(f.oilKm);
    var tyrePrice = num(f.tyrePrice), tyreKm = num(f.tyreKm);
    var maintPrice = num(f.maintPrice), maintKm = num(f.maintKm);
    var cleanPrice = num(f.cleanPrice), cleanKm = num(f.cleanKm);
    var hasFuel = kml > 0;
    var perL = hasFuel ? price / kml : 0;
    var liters = (hasFuel && km > 0) ? km / kml : 0;
    var fuelTrip = r2(liters * price);
    var oil = oilKm > 0 ? oilPrice / oilKm : 0;
    var tyre = tyreKm > 0 ? tyrePrice / tyreKm : 0;
    var maint = maintKm > 0 ? maintPrice / maintKm : 0;
    var washOn = cleanPrice > 0 && cleanKm > 0 && km > cleanKm;
    var wash = washOn ? r2(cleanPrice) : 0;
    var cost = perL + oil + tyre + maint;
    // «دفعت كام وليه»: مبلغ بيتضاف على «الفلوس كلها» (كرتة، تصليح، أي حاجة)
    var paid = r2(num(paidExtra));
    var paidFor = String((f && f.paidFor) || '').trim();
    var trip = r2(cost * km);
    // زيادة التسعيرة بشريحتين: الحد الفاصل بالكيلو بيحدده المستخدم في «ضبط»
    var xUnder = num(f.xUnder), xOver = num(f.xOver), xKm = num(f.xKm);
    var band = xKm > 0 ? (km >= xKm ? 'over' : 'under') : '';
    var xAdd = (xKm > 0 && km > 0) ? r2(band === 'over' ? xOver : xUnder) : 0;
    // الفلوس كلها = المسافة × سعر الكيلو + الزيادة
    var perKmIn = num(f.perKm);
    var perKmExact = perL + oil + tyre + maint;
    var perKm = r2(perKmExact);
    var hasRate = hasFuel && perKm > 0;
    var base = r2(perKmExact * km);
    var total = r2(base + xAdd + wash + paid);
    return { perKm: perKm, perKmIn: perKmIn, hasRate: hasRate, base: base, xAdd: xAdd, band: band, xKm: xKm, total: total, price: price, kml: kml, hasFuel: hasFuel, liters: liters, fuelTrip: fuelTrip, oilPrice: oilPrice, oilKm: oilKm, tyrePrice: tyrePrice, tyreKm: tyreKm, maintPrice: maintPrice, maintKm: maintKm, cleanPrice: cleanPrice, cleanKm: cleanKm, oil: oil, tyre: tyre, maint: maint, wash: wash, washOn: washOn, washKm: cleanKm, washPrice: cleanPrice, km: km, perL: perL, cost: cost, trip: trip, paid: paid, paidFor: paidFor, ok: price > 0 && hasFuel };
  }
  function fuelCalc() {
    var f = state.fuelDraft || getData().fuel || {};
    return fuelMath(f, f.km, num(f.paid));
  }
  // حاسبة صغيرة تحت الشاشة: بتقرأ الضبط المحفوظ بس، ومش بتحفظ الكيلومترات
  function quoteCalc() { return fuelMath(getData().fuel || {}, num(state.quoteKm), 0); }
  function quotePriceText() {
    var c = quoteCalc();
    if (!c.ok) return '';
    if (!(c.km > 0)) return '';
    return money(c.total) + ' ج.م';
  }
  function quotesHtml() {
    var list = (getData().quotes || []).slice().sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    if (!list.length) return '<p class="fine" style="margin:6px 0 0">لسه مفيش تسعيرات محفوظة. اكتب المكان والكيلومترات ودوس «حفظ».</p>';
    return list.map(function (t) {
      var id = esc(t.id), conf = state.qDel === t.id;
      return '<div class="qitem"><span class="qn">' + esc(t.place || '') + '</span>' +
        '<span class="qk">' + nfmt(t.km) + ' كم</span><b>' + money(t.cost) + ' ج.م</b>' +
        (conf ? '<button type="button" class="tiny rowdel" data-qdel-confirm="' + id + '">تأكيد</button>' :
          '<button type="button" class="tiny" data-qedit="' + id + '">تعديل</button>' +
          '<button type="button" class="tiny" data-qdel="' + id + '" aria-label="حذف">🗑️</button>') + '</div>';
    }).join('');
  }
  function quoteDraft(place, km, c, old, now) {
    return Object.assign({}, old || {}, { id: old ? old.id : uid(), place: place, km: km,
      cost: r2(c.total), perKm: r2(c.perKm), liters: r2(c.liters), price: c.price,
      kml: c.kml, ts: old ? old.ts : now, upd: Math.max(now, old ? num(old.upd) + 1 : 0) });
  }
  // Use the untouched stored object, not the normalized read used for display/calculation.
  function saveQuoteChanges(change) {
    var key = dataKey(state.user.id);
    try {
      var raw = localStorage.getItem(P + key), d = raw === null ? {} : JSON.parse(raw);
      if (!d || typeof d !== 'object' || Array.isArray(d) || (d.quotes != null && !Array.isArray(d.quotes))) return false;
      if (!change(d, (d.quotes || []).slice())) return false;
      return write(key, d);
    } catch (e) { return false; }
  }
  function quoteFeedback(err, msg) { state.qErr = err || ''; state.qMsg = msg || ''; render(); }
  function quoteReset() { state.quotePlace = ''; state.quoteKm = ''; state.qEdit = ''; state.qDel = ''; }
  function addQuote() {
    var c = quoteCalc();
    var place = String(state.quotePlace || '').trim(), km = num(state.quoteKm), editing = state.qEdit;
    if (!place) return quoteFeedback('اكتب المكان الأول.');
    if (!(km > 0)) return quoteFeedback('اكتب كام كيلو.');
    if (!c.ok) return quoteFeedback('لازم يكون سعر اللتر ومعدل الاستهلاك محفوظين في «ضبط».');
    var ok = saveQuoteChanges(function (d, rows) {
      var i = editing ? rows.findIndex(function (t) { return t.id === editing; }) : -1;
      if (editing && i < 0) return false;
      var item = quoteDraft(place, km, c, i >= 0 ? rows[i] : null, Date.now());
      if (i >= 0) rows[i] = item; else rows.push(item);
      d.quotes = rows;
      return true;
    });
    if (!ok) return quoteFeedback('التسعيرة ما اتحفظتش. مفيش بيانات اتغيرت.');
    quoteReset();
    quoteFeedback('', editing ? 'التعديل اتحفظ ✓' : 'التسعيرة اتحفظت ✓');
  }
  function delQuote(id) {
    var ok = saveQuoteChanges(function (d, rows) {
      var old = rows.find(function (t) { return t.id === id; });
      if (!old) return false;
      d.quotes = rows.filter(function (t) { return t.id !== id; });
      d.tomb = Object.assign({}, d.tomb || {});
      d.tomb[id] = Math.max(Date.now(), num(old.upd) + 1);
      return true;
    });
    if (state.qEdit === id) quoteReset();
    state.qDel = '';
    quoteFeedback(ok ? '' : 'الحذف ما اتحفظش.');
  }
  function quoteImportParse(text) {
    var digits = '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹';
    var lines = String(text || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
    if (!lines.length || lines.length > 100) return { err: 'اكتب من 1 إلى 100 مكان، كل مكان ومسافته في سطر.' };
    var rows = [], f = getData().fuel;
    for (var i = 0; i < lines.length; i++) {
      var m = lines[i].match(/^(.+?)\s*([0-9٠-٩۰-۹]+(?:[.,٫][0-9٠-٩۰-۹]+)?)\s*(?:كم|كيلو)?$/);
      var place = m && m[1].trim();
      var km = m ? Number(m[2].replace(/[٠-٩۰-۹]/g, function (v) { return String(digits.indexOf(v) % 10); }).replace(/[٫,]/g, '.')) : 0;
      if (!place || place.length > 120 || /[\d٠-٩۰-۹.,٫+−-]$/.test(place) || !Number.isFinite(km) || km <= 0) return { err: 'راجع الاسم والمسافة في السطر رقم ' + (i + 1) + '.' };
      var c = fuelMath(f, km);
      if (!c.ok || !Number.isFinite(c.total)) return { err: 'مش قادر أحسب الأسعار من الضبط الحالي. مفيش حاجة اتحفظت.' };
      rows.push({ place: place, km: km, calc: c });
    }
    return { rows: rows };
  }
  function quoteImportCommit() {
    var p = quoteImportParse(state.qBulkText);
    if (p.err) { state.qBulkRows = null; return quoteFeedback(p.err); }
    if (!state.qBulkRows || JSON.stringify(p.rows) !== JSON.stringify(state.qBulkRows)) {
      state.qBulkRows = p.rows; return quoteFeedback('راجع الأسعار الحالية قبل الحفظ.');
    }
    var added = 0, skipped = 0;
    var ok = saveQuoteChanges(function (d, rows) {
      var seen = new Set();
      function pair(place, km) { return JSON.stringify([String(place).trim().replace(/\s+/g, ' '), num(km)]); }
      rows.forEach(function (t) { seen.add(pair(t.place, t.km)); });
      var now = Date.now();
      p.rows.forEach(function (r, i) {
        var key = pair(r.place, r.km);
        if (seen.has(key)) { skipped++; return; }
        seen.add(key); rows.push(quoteDraft(r.place, r.km, r.calc, null, now - i)); added++;
      });
      d.quotes = rows;
      return true;
    });
    if (!ok) return quoteFeedback('القائمة ما اتحفظتش. مفيش بيانات اتغيرت.');
    state.qBulkText = ''; state.qBulkRows = null; state.qBulkOpen = false;
    quoteFeedback('', 'اتضاف ' + added + ' مكان' + (skipped ? '، واتساب ' + skipped + ' بند مطابق للموجود' : '') + ' ✓');
  }
  function quoteImportHtml() {
    if (!state.qBulkOpen) return '<button class="btn alt" id="quote-bulk-open" type="button">إضافة قائمة أماكن</button>';
    return '<button class="btn alt" id="quote-bulk-open" type="button">إغلاق إضافة القائمة</button>' +
      '<p class="fine">الصق اسم كل مكان والمسافة في سطر لوحده. الأسعار هتتحسب من ضبطك الحالي، والسجل والضبط مش هيتغيروا.</p>' +
      '<label class="field"><span>الأماكن والمسافات</span><textarea id="quote-bulk-text" rows="5" maxlength="15000" dir="auto">' + esc(state.qBulkText || '') + '</textarea></label>' +
      '<button class="btn alt" id="quote-bulk-preview" type="button">راجع القائمة والأسعار</button>' +
      (state.qBulkRows ? '<div id="quote-bulk-review">' + state.qBulkRows.map(function (r) {
        return '<div class="qitem"><span class="qn">' + esc(r.place) + '</span><span class="qk">' + nfmt(r.km) + ' كم</span><b>' + money(r.calc.total) + ' ج.م</b></div>';
      }).join('') + '<p class="fine">لو نفس الاسم والمسافة محفوظين، مش هيتضافوا تاني.</p>' +
        '<button class="btn" id="quote-bulk-save" type="button">حفظ الأماكن</button></div>' : '');
  }
  function quotePriceFor(t) { return num(t.cost); }
  function rrPath(x, px, py, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    x.beginPath();
    x.moveTo(px + r, py);
    x.lineTo(px + w - r, py); x.quadraticCurveTo(px + w, py, px + w, py + r);
    x.lineTo(px + w, py + h - r); x.quadraticCurveTo(px + w, py + h, px + w - r, py + h);
    x.lineTo(px + r, py + h); x.quadraticCurveTo(px, py + h, px, py + h - r);
    x.lineTo(px, py + r); x.quadraticCurveTo(px, py, px + r, py);
    x.closePath();
  }
  function drawCar(x, cx, cy) {
    x.save();
    x.strokeStyle = '#d9b44a'; x.fillStyle = '#d9b44a'; x.lineWidth = 4;
    rrPath(x, cx - 34, cy - 8, 68, 18, 6); x.fill();
    x.beginPath(); x.moveTo(cx - 20, cy - 8); x.lineTo(cx - 12, cy - 20); x.lineTo(cx + 12, cy - 20); x.lineTo(cx + 20, cy - 8); x.closePath(); x.fill();
    x.beginPath(); x.arc(cx - 20, cy + 12, 7, 0, 6.2832); x.fillStyle = '#0f1b2f'; x.fill(); x.strokeStyle = '#d9b44a'; x.stroke();
    x.beginPath(); x.arc(cx + 20, cy + 12, 7, 0, 6.2832); x.fill(); x.stroke();
    x.restore();
  }
  var QUOTE_BG = 'quote-bg.jpg';   // الخلفية الافتراضية — بدّلها من الملف ده أو من زرار «تغيير خلفية الصورة»
  function quoteBgSrc() { return String(getData().quoteBg || QUOTE_BG); }
  function loadQuoteBg(cb) {
    var img = new Image(), fin = false;
    var done = function (ok) { if (fin) return; fin = true; cb(ok ? img : null); };
    img.onload = function () { done(true); };
    img.onerror = function () { done(false); };
    try { img.src = quoteBgSrc(); } catch (e) { done(false); }
    setTimeout(function () { done(false); }, 5000);
  }
  function drawQuoteImage(bg) {
    var rows = (getData().quotes || []).slice().sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    var W = 1080, rowH = 118, gap = 26, headH = 300, footH = 150;
    var H = Math.max(900, headH + rows.length * (rowH + gap) + footH);
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var x = cv.getContext('2d');
    // ١) أرضية كحلي (تظهر لو مفيش صورة خلفية)
    var g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1d2d4d'); g.addColorStop(1, '#0b1424');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    // ٢) صورة الخلفية مقصوصة على قد الكادر
    if (bg && bg.width && bg.height) {
      var sc = Math.max(W / bg.width, H / bg.height) * 1.06;
      var dw = bg.width * sc, dh = bg.height * sc;
      try {
        x.filter = 'blur(5px)';
        x.drawImage(bg, (W - dw) / 2, (H - dh) / 2, dw, dh);
        x.filter = 'none';
      } catch (e) { try { x.drawImage(bg, (W - dw) / 2, (H - dh) / 2, dw, dh); } catch (e2) {} }
    }
    // ٣) طبقة غامقة فوق الصورة عشان النصوص تتقرا
    var ov = x.createLinearGradient(0, 0, 0, H);
    ov.addColorStop(0, 'rgba(6,11,22,0.86)');
    ov.addColorStop(0.45, 'rgba(6,11,22,0.72)');
    ov.addColorStop(1, 'rgba(4,8,16,0.90)');
    x.fillStyle = ov; x.fillRect(0, 0, W, H);
    // ٤) إطار دهبي مزدوج
    rrPath(x, 26, 26, W - 52, H - 52, 30); x.strokeStyle = '#c9a227'; x.lineWidth = 8; x.stroke();
    rrPath(x, 48, 48, W - 96, H - 96, 20); x.strokeStyle = 'rgba(201,162,39,0.5)'; x.lineWidth = 2; x.stroke();
    // ٥) العنوان
    x.textAlign = 'center'; x.direction = 'rtl';
    x.shadowColor = 'rgba(0,0,0,0.55)'; x.shadowBlur = 18; x.shadowOffsetY = 4;
    x.fillStyle = '#d9b44a';
    x.font = '800 88px "Noto Kufi Arabic","Noto Naskh Arabic",system-ui,sans-serif';
    x.fillText('قائمة الأسعار', W / 2, 160);
    x.shadowColor = 'transparent'; x.shadowBlur = 0; x.shadowOffsetY = 0;
    // فاصل + عربية
    x.strokeStyle = '#c9a227'; x.lineWidth = 3;
    x.beginPath(); x.moveTo(W / 2 - 210, 228); x.lineTo(W / 2 - 60, 228); x.stroke();
    x.beginPath(); x.moveTo(W / 2 + 60, 228); x.lineTo(W / 2 + 210, 228); x.stroke();
    drawCar(x, W / 2, 228);
    // ٦) البنود
    var y = headH;
    rows.forEach(function (t) {
      rrPath(x, 70, y, W - 140, rowH, 22);
      x.fillStyle = 'rgba(6,12,24,0.62)'; x.fill();
      x.strokeStyle = 'rgba(201,162,39,0.85)'; x.lineWidth = 3; x.stroke();
      var place = String(t.place || '');
      var fs = 46;
      x.textAlign = 'right'; x.direction = 'rtl'; x.fillStyle = '#ffffff';
      do { x.font = '700 ' + fs + 'px "Noto Kufi Arabic","Noto Naskh Arabic",system-ui,sans-serif'; fs -= 2; }
      while (x.measureText(place).width > 470 && fs > 24);
      x.fillText(place, W - 130, y + rowH / 2 + 17);
      var pw = x.measureText(place).width;
      // المسافة بالكيلومتر جنب اسم المكان
      var kmTxt = nfmt(t.km) + ' كم';
      x.font = '700 36px "Noto Kufi Arabic","Noto Naskh Arabic",system-ui,sans-serif';
      x.fillStyle = 'rgba(255,255,255,0.9)';
      x.fillText(kmTxt, W - 130 - pw - 26, y + rowH / 2 + 12);
      var kw = x.measureText(kmTxt).width;
      var price = money(quotePriceFor(t)) + ' ج.م';
      x.textAlign = 'left'; x.fillStyle = '#e5c25c';
      x.font = '700 50px "Noto Kufi Arabic","Noto Naskh Arabic",system-ui,sans-serif';
      x.fillText(price, 130, y + rowH / 2 + 18);
      var prw = x.measureText(price).width;
      var x1 = W - 150 - pw - 26 - kw - 14, x2 = 130 + prw + 14;
      if (x1 > x2) {
        x.strokeStyle = 'rgba(201,162,39,0.55)'; x.lineWidth = 4; x.setLineDash([3, 12]);
        x.beginPath(); x.moveTo(x1, y + rowH / 2); x.lineTo(x2, y + rowH / 2); x.stroke();
        x.setLineDash([]);
      }
      y += rowH + gap;
    });
    // ٧) تذييل
    x.textAlign = 'center'; x.fillStyle = 'rgba(217,180,74,0.9)';
    x.font = '600 34px "Noto Kufi Arabic","Noto Naskh Arabic",system-ui,sans-serif';
    x.fillText('الأسعار ابتدائية', W / 2, H - 72);
    return cv;
  }
  function makeQuoteImage() {
    if (!(getData().quotes || []).length) { state.qErr = 'مفيش تسعيرات محفوظة — احفظ بند الأول وبعدين اعمل الصورة.'; render(); return; }
    var done = function (blob) {
      if (!blob) { state.qErr = 'مش قادر أعمل الصورة — جرّب تاني.'; render(); return; }
      state.quoteBlob = blob;
      try {
        var url = URL.createObjectURL(blob);
        if (state.quoteImg) { try { URL.revokeObjectURL(state.quoteImg); } catch (e) {} }
        state.quoteImg = url;
      } catch (e) { state.quoteImg = ''; }
      state.qMsg = false; state.qErr = ''; state.qNote = '';
      render();
    };
    loadQuoteBg(function (bg) {
      var cv = drawQuoteImage(bg);
      if (cv.toBlob) cv.toBlob(done, 'image/png');
      else {
        var b64 = cv.toDataURL('image/png').split(',')[1];
        var bin = atob(b64), arr = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        done(new Blob([arr], { type: 'image/png' }));
      }
    });
  }
  function quoteDownload() {
    if (!state.quoteImg) { state.qErr = 'اعمل الصورة الأول — دوس «إصدار صورة».'; render(); return; }
    try {
      var a = document.createElement('a');
      a.href = state.quoteImg; a.download = 'اسعار-المشاوير.png';
      document.body.appendChild(a); a.click(); a.remove();
      state.qNote = 'الصورة نزلت في «التنزيلات» على تليفونك.';
      render();
    } catch (e) { state.qErr = 'مش قادر أنزّل الصورة — جرّب تاني.'; render(); }
  }
  function quoteSaveToGallery() {
    if (!state.quoteBlob) { state.qErr = 'اعمل الصورة الأول — دوس «إصدار صورة».'; render(); return; }
    var fname = 'اسعار-المشاوير.png', file = null, canShare = false;
    try { file = new File([state.quoteBlob], fname, { type: 'image/png' }); } catch (e) {}
    var NAT = null;
    try { NAT = (window.NativeNotify && window.NativeNotify.saveImage) ? window.NativeNotify : null; } catch (e) { NAT = null; }
    if (NAT) {
      try {
        var rd = new FileReader();
        rd.onload = function () {
          var rr = '';
          try { rr = String(NAT.saveImage(String(rd.result || ''), fname) || ''); } catch (e) { rr = 'err:' + e; }
          if (rr.indexOf('ok') === 0) {
            state.qNote = 'الصورة اتحفظت في صور تليفونك جوّه فولدر «تسعيرة».';
            state.qErr = '';
          } else {
            state.qErr = 'مش عارف أحفظها في الصور (' + rr + ') — جرّب تاني.';
          }
          render();
        };
        rd.onerror = function () { state.qErr = 'مش قادر أقرا الصورة — جرّب تاني.'; render(); };
        rd.readAsDataURL(state.quoteBlob);
        return;
      } catch (e) {}
    }
    try { canShare = !!(file && navigator.canShare && navigator.canShare({ files: [file] })); } catch (e) { canShare = false; }
    if (canShare) {
      try {
        navigator.share({ files: [file], title: 'قائمة أسعار المشاوير' }).then(function () {
          state.qNote = 'لو ظهرت لك قائمة تطبيقات، اختار «الصور» أو «الملفات» عشان الصورة تتحفظ.';
          render();
        }).catch(function () {});
        return;
      } catch (e) {}
    }
    try {
      var a = document.createElement('a');
      a.href = state.quoteImg; a.download = fname;
      document.body.appendChild(a); a.click(); a.remove();
    } catch (e) {}
    state.qNote = 'المتصفح ده مفيش فيه شيت مشاركة — الصورة نزلت في «التنزيلات» على تليفونك.';
    render();
  }
  function setQuoteBgFile(file) {
    if (!file) return;
    var fr = new FileReader();
    fr.onload = function () {
      var im = new Image();
      im.onload = function () {
        var maxW = 1000, sc = Math.min(1, maxW / im.width);
        var cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(im.width * sc)); cv.height = Math.max(1, Math.round(im.height * sc));
        try { cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); } catch (e) {}
        var url = '';
        try { url = cv.toDataURL('image/jpeg', 0.62); } catch (e) { url = String(fr.result || ''); }
        if (!url) { state.qErr = 'مش قادر أقرا الصورة دي — جرّب صورة تانية.'; render(); return; }
        var d = getData(); d.quoteBg = url; d.quoteBgUpd = Date.now(); setData(d);
        state.qErr = ''; state.qNote = 'الخلفية اتغيرت — دوس «إصدار صورة» تاني عشان تشوفها.';
        render();
      };
      im.onerror = function () { state.qErr = 'مش قادر أقرا الصورة دي — جرّب صورة تانية.'; render(); };
      im.src = String(fr.result || '');
    };
    fr.onerror = function () { state.qErr = 'مش قادر أقرا الملف ده.'; render(); };
    fr.readAsDataURL(file);
  }
  var logTimer = null;
  function dtLabel(ts) {
    var t = num(ts) || Date.now(), d = new Date(t);
    var h = d.getHours(), m = d.getMinutes();
    var ap = h < 12 ? 'ص' : 'م';
    var h12 = h % 12; if (!h12) h12 = 12;
    return dmy(dn(t)) + ' · ' + h12 + ':' + pad(m) + ' ' + ap;
  }
  function tripCost(km) {
    var c = fuelMath(getData().fuel || {}, num(km), 0);
    return c && c.ok ? r2(c.trip) : 0;
  }
  function pruneTripPhotos(d) {
    var withPhotos = d.trips.filter(function (t) { return t.img1 || t.img2; });
    if (withPhotos.length <= 40) return;
    withPhotos.slice(40).forEach(function (t) { delete t.img1; delete t.img2; });
  }
  function logTrip(a, b, km) {
    var d = getData();
    if (!Array.isArray(d.trips)) d.trips = [];
    var now = Date.now(), cost = tripCost(km);
    var fNow = getData().fuel || {};
    var cm = fuelMath(fNow, num(km), num(fNow.paid));
    var det = {
      km: r2(km), perKm: r2(cm.perKm), price: cm.price, kml: cm.kml,
      fuel: r2(cm.fuelTrip), oil: r2(cm.oil * num(km)), tyre: r2(cm.tyre * num(km)),
      maint: r2(cm.maint * num(km)), wash: cm.wash, washKm: cm.washKm, washOn: cm.washOn,
      xAdd: cm.xAdd, band: cm.band, xKm: cm.xKm, paid: cm.paid, paidFor: cm.paidFor, total: r2(cm.hasRate ? cm.total : cost + num(cm.paid))
    };
    var img1 = state.odo1Img || ((d.fuel && d.fuel.odo1Img) || '');
    var img2 = state.odo2Img || ((d.fuel && d.fuel.odo2Img) || '');
    var same = null;
    if (a && b) d.trips.forEach(function (t) { if (String(t.odo1) === String(a) && String(t.odo2) === String(b)) same = t; });
    var last = d.trips[0];
    if (same) {
      same.km = r2(km); same.cost = cost; same.det = det; same.upd = now;
      if (img1) same.img1 = img1;
      if (img2) same.img2 = img2;
    } else {
      d.trips.unshift({ id: uid(), odo1: String(a || ''), odo2: String(b || ''), km: r2(km), cost: cost, det: det, ts: now, upd: now, img1: img1, img2: img2 });
      // الصور اتحفظت مع البند في السجل — بنفضّيها من الشاشة عشان مشوار جديد يبدأ نضيف
      if (state.odo1Img || state.odo2Img) {
        state.odo1Img = ''; state.odo2Img = '';
        if (d.fuel && typeof d.fuel === 'object') { delete d.fuel.odo1Img; delete d.fuel.odo2Img; d.fuelUpd = now; }
        state.odoMsg = ''; 
      }
    }
    pruneTripPhotos(d);
    d.tripsUpd = now;
    return persistData(d);
  }
  // لو التخزين على الموبايل مليان: بنشيل صور أقدم مشاوير لحد ما الحفظ ينفع
  function persistData(d) {
    if (setData(d)) return 'ok';
    var guard = 0;
    while (guard++ < 60) {
      var withPhotos = d.trips.filter(function (t) { return t.img1 || t.img2; });
      if (!withPhotos.length) return 'fail';
      var oldest = withPhotos.reduce(function (a2, b2) { return ((a2.ts || 0) <= (b2.ts || 0)) ? a2 : b2; });
      delete oldest.img1; delete oldest.img2;
      if (setData(d)) return 'pruned';
    }
    return 'fail';
  }
  function attachTripPhoto(which, url) {
    var d = getData();
    if (!Array.isArray(d.trips) || !d.trips.length) return;
    var a = odoNum(state.odo1), b = odoNum(state.odo2);
    var t = d.trips[0];
    if (!t) return;
    if (a && b && String(t.odo1) === String(a) && String(t.odo2) === String(b)) {
      if (which === 1) t.img1 = url; else t.img2 = url;
      t.upd = Date.now(); d.tripsUpd = Date.now(); setData(d);
    }
  }
  function delTrip(id) {
    var d = getData();
    d.trips = (d.trips || []).filter(function (t) { return t.id !== id; });
    d.tomb[id] = Date.now();
    d.tripsUpd = Date.now();
    setData(d);
  }
  function tripDetHtml(t) {
    var d = t.det;
    if (!d) return '<div class="trow"><span>التفصيل مش متسجل في المشوار القديم ده — اتعمل قبل ما نضيف التفصيل.</span></div>';
    var row = function (lbl, val) { return '<div class="trow tdet"><span>' + lbl + '</span><b>' + val + '</b></div>'; };
    var h = row('المسافة', nfmt(d.km) + ' كم');
    if (d.perKm > 0) h += row('تكلفة الكيلو', money(d.perKm) + ' ج.م');
    if (d.fuel > 0) h += row('البنزين', money(d.fuel) + ' ج.م');
    if (d.oil > 0) h += row('الزيت', money(d.oil) + ' ج.م');
    if (d.tyre > 0) h += row('الكاوتش', money(d.tyre) + ' ج.م');
    if (d.maint > 0) h += row('صيانة العربية', money(d.maint) + ' ج.م');
    if (d.wash > 0) h += row('نظافة العربية (بعد ' + nfmt(d.washKm) + ' كم)', '+' + money(d.wash) + ' ج.م');
    if (d.xAdd > 0) h += row('زيادة التسعيرة (' + (d.band === 'over' ? 'فوق ' : 'أقل من ') + nfmt(d.xKm) + ' كم)', '+' + money(d.xAdd) + ' ج.م');
    if (d.paid > 0) h += row('دفعت' + (d.paidFor ? ' (' + esc(d.paidFor) + ')' : ''), '+' + money(d.paid) + ' ج.م');
    return h;
  }
  function tripItemHtml(t) {
    var conf = state.tDel === t.id;
    return '<div class="titem">' +
      '<div class="ttop"><b>' + nfmt(t.km) + ' كم</b><span class="tdate">' + esc(dtLabel(t.ts)) + '</span></div>' +
      '<div class="trow"><span>عداد البداية: <b>' + esc(String(t.odo1 || '')) + '</b></span><span>عداد النهاية: <b>' + esc(String(t.odo2 || '')) + '</b></span></div>' +
      tripDetHtml(t) +
      '<div class="trow tcost"><b>' + money(t.det && t.det.total ? t.det.total : t.cost) + ' ج.م</b>' +
        (conf ? '<button class="tiny rowdel" data-tdel-confirm="' + esc(t.id) + '">تأكيد الحذف</button>'
              : '<button class="tiny" data-tdel="' + esc(t.id) + '" aria-label="حذف">🗑️</button>') + '</div>' +
      ((t.img1 || t.img2) ? '<div class="tshots">' +
        (t.img1 ? '<img src="' + t.img1 + '" alt="عداد البداية">' : '') +
        (t.img2 ? '<img src="' + t.img2 + '" alt="عداد النهاية">' : '') + '</div>' : '') +
      '</div>';
  }
  function tripsHtml() {
    var list = (getData().trips || []).slice().sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    if (!list.length) return '<p class="fine" style="margin:8px 0 0">لسه مفيش مشاوير مسجلة — اكتب عداد البداية والنهاية في الرئيسية، وبعدها دوس «رحلة جديدة» عشان الرحلة تتحفظ هنا.</p>';
    return list.map(tripItemHtml).join('');
  }
  // ---- السجل: تصفح باليوم والشهر والسنة + ملخص التكاليف تحت كل فترة ----
  var AR_MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var AR_DAY = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  function logLevel() { return state.logLevel === 'month' || state.logLevel === 'year' ? state.logLevel : 'day'; }
  function logAnchor() {
    var a = state.logAt;
    if (!a || typeof a !== 'object' || !num(a.y)) {
      var n = new Date();
      a = { y: n.getFullYear(), m: n.getMonth(), d: n.getDate() };
      state.logAt = a;
    }
    return a;
  }
  function logNow() {
    var n = new Date();
    state.logAt = { y: n.getFullYear(), m: n.getMonth(), d: n.getDate() };
  }
  function logSetLevel(lv) {
    state.logLevel = lv;
    logNow();
    render(); window.scrollTo(0, 0);
  }
  function logShift(n) {
    var a = logAnchor(), lv = logLevel(), d = new Date(a.y, a.m, a.d, 12, 0, 0);
    if (lv === 'day') d.setDate(d.getDate() + n);
    else if (lv === 'month') { d.setDate(1); d.setMonth(d.getMonth() + n); }
    else { d.setDate(1); d.setMonth(0); d.setFullYear(d.getFullYear() + n); }
    state.logAt = { y: d.getFullYear(), m: d.getMonth(), d: d.getDate() };
    render(); window.scrollTo(0, 0);
  }
  function logToday() { logNow(); render(); window.scrollTo(0, 0); }
  function logLabel() {
    var a = logAnchor(), lv = logLevel();
    if (lv === 'year') return String(a.y);
    if (lv === 'month') return AR_MON[a.m] + ' ' + a.y;
    var d = new Date(a.y, a.m, a.d, 12, 0, 0);
    // علامات عزل عشان التاريخ يظهر يوم-شهر-سنة مش بيتقلب مع العربي
    return AR_DAY[d.getDay()] + ' \u2066' + pad(a.d) + '-' + pad(a.m + 1) + '-' + a.y + '\u2069';
  }
  function logInPeriod(t) {
    var a = logAnchor(), lv = logLevel();
    var d = new Date(num(t.ts) || 0);
    if (d.getFullYear() !== a.y) return false;
    if (lv === 'year') return true;
    if (d.getMonth() !== a.m) return false;
    if (lv === 'month') return true;
    return d.getDate() === a.d;
  }
  function logPeriodTrips() {
    return (getData().trips || []).filter(logInPeriod).sort(function (x, y) { return (y.ts || 0) - (x.ts || 0); });
  }
  // مجموع الفترة: بنجمع اللي اتسجل مع كل مشوار وقت ما اتعمل
  function logSumOf(list) {
    var s = { n: list.length, km: 0, fuel: 0, oil: 0, tyre: 0, maint: 0, wash: 0, xAdd: 0, paid: 0, total: 0, old: 0 };
    list.forEach(function (t) {
      var d = t.det;
      s.km = r2(s.km + num(t.km));
      if (!d) { s.old++; s.total = r2(s.total + num(t.cost)); return; }
      s.fuel = r2(s.fuel + num(d.fuel));
      s.oil = r2(s.oil + num(d.oil));
      s.tyre = r2(s.tyre + num(d.tyre));
      s.maint = r2(s.maint + num(d.maint));
      s.wash = r2(s.wash + num(d.wash));
      s.xAdd = r2(s.xAdd + num(d.xAdd));
      s.paid = r2(s.paid + num(d.paid));
      s.total = r2(s.total + num(d.total !== undefined ? d.total : t.cost));
    });
    return s;
  }
  function logSumHtml(list) {
    var f = getData().fuel || {}, lv = logLevel(), s = logSumOf(list);
    var row = function (lbl, val) { return '<div class="frow"><span>' + lbl + '</span><b>' + val + '</b></div>'; };
    var h = '<div class="fsum"><p class="sh" style="margin:0 0 4px">ملخص ' + (lv === 'day' ? 'اليوم' : lv === 'month' ? 'الشهر' : 'السنة') + '</p>';
    h += row('عدد المشاوير', s.n ? nfmt(s.n) + (s.n === 1 ? ' مشوار' : ' مشاوير') : 'مفيش');
    if (s.n) h += row('المسافة', nfmt(s.km) + ' كم');
    if (num(f.price) > 0 && num(f.kml) > 0) h += row('البنزين', money(s.fuel) + ' ج.م');
    if (num(f.oilPrice) > 0 && num(f.oilKm) > 0) h += row('الزيت', money(s.oil) + ' ج.م');
    if (num(f.tyrePrice) > 0 && num(f.tyreKm) > 0) h += row('الكاوتش', money(s.tyre) + ' ج.م');
    if (num(f.maintPrice) > 0 && num(f.maintKm) > 0) h += row('صيانة العربية', money(s.maint) + ' ج.م');
    if (num(f.cleanPrice) > 0 && num(f.cleanKm) > 0) h += row('غسيل العربية', money(s.wash) + ' ج.م');
    if (num(f.xKm) > 0) h += row('زيادة التسعيرة', money(s.xAdd) + ' ج.م');
    if (s.paid > 0) h += row('دفعت في الطريق', money(s.paid) + ' ج.م');
    if (s.n) h += '<div class="frow big"><span>إجمالي التكلفة</span><b>' + money(s.total) + ' ج.م</b></div>';
    if (s.old) h += '<p class="fine" style="margin:6px 0 0">' + nfmt(s.old) + (s.old === 1 ? ' مشوار قديم ' : ' مشاوير قديمة ') + 'اتسجل قبل ما نضيف التفصيل — داخل في الإجمالي بس مش متقسم على البنود.</p>';
    h += '</div>';
    return h;
  }
  function logListHtml(list) {
    var lv = logLevel();
    if (!list.length) return '<p class="fine" style="margin:10px 0 0">' + (lv === 'day' ? 'مفيش مشاوير في اليوم ده.' : 'مفيش مشاوير في ' + (lv === 'month' ? 'الشهر' : 'السنة') + ' دي.') + '</p>';
    if (lv === 'day') return list.map(tripItemHtml).join('');
    var groups = [], byKey = {};
    list.forEach(function (t) {
      var k = dn(num(t.ts) || 0);
      if (!byKey[k]) { byKey[k] = { key: k, ts: num(t.ts), list: [] }; groups.push(byKey[k]); }
      byKey[k].list.push(t);
    });
    return groups.map(function (g) {
      var s = logSumOf(g.list), d = new Date(g.ts);
      return '<div class="tgroup">' +
        '<div class="tgrouphead"><span>' + esc(AR_DAY[d.getDay()]) + ' \u2066' + esc(dmy(g.key)) + '\u2069</span><b>' + money(s.total) + ' ج.م</b></div>' +
        g.list.map(tripItemHtml).join('') + '</div>';
    }).join('');
  }
  function odoNum(v) { return String(v == null ? '' : v).replace(/[^0-9]/g, ''); }
  // الشاشة هي المصدر: لو الخانة موجودة بنقرا منها، وبعدها الذاكرة، وبعدها المحفوظ
  function odoVal(which) {
    var el = document.getElementById('f-' + which);
    if (el) return odoNum(el.value);
    var st = which === 'odo1' ? state.odo1 : state.odo2;
    if (st !== undefined && st !== null) return odoNum(st);
    return odoNum(((getData().fuel) || {})[which]);
  }
  function curKm() {
    var el = document.getElementById('f-fkm');
    if (el) return num(el.value);
    return num(((getData().fuel) || {}).km);
  }
  function odoCalc() {
    var a = odoVal('odo1'), b = odoVal('odo2');
    if (!a || !b) return { ok: false, why: 'empty' };
    var na = num(a), nb = num(b);
    if (nb <= na) return { ok: false, why: 'order' };
    return { ok: true, km: Math.round((nb - na) * 100) / 100 };
  }
  function odoNote(msg, isErr) {
    var ok = document.getElementById('odo-msg'), er = document.getElementById('odo-err');
    if (ok) { ok.textContent = isErr ? '' : (msg || ''); ok.style.display = (!isErr && msg) ? '' : 'none'; }
    if (er) { er.textContent = isErr ? (msg || '') : ''; er.style.display = (isErr && msg) ? '' : 'none'; }
  }
  function odoApply() {
    var c = odoCalc();
    if (!c.ok) {
      if (c.why === 'order' && odoNum(state.odo1) && odoNum(state.odo2)) odoNote('عداد النهاية لازم يكون أكبر من عداد البداية.', true);
      else odoNote('', false);
      return false;
    }
    var d = getData();
    if (!d.fuel || typeof d.fuel !== 'object') d.fuel = {};
    d.fuel.km = String(c.km);
    d.fuelUpd = Date.now();
    setData(d);
    var el = document.getElementById('f-fkm');
    if (el) el.value = String(c.km);
    var box = document.getElementById('fuelres');
    if (box) { box.innerHTML = fuelResHtml(); syncTripBtn(); }
    odoNote('المسافة: ' + nfmt(c.km) + ' كم — اتحسبت لوحدها.', false);
    return true;
  }
  function syncTripBtn() {}
  var tripBusy = false;
  function newTrip() {
    if (tripBusy) return;
    tripBusy = true;
    try {
      var c = odoCalc();
      var kmNow = c.ok ? c.km : curKm();
      var st = 'none';
      if (kmNow > 0) st = logTrip(odoVal('odo1'), odoVal('odo2'), kmNow);
      var dd = getData();
      if (!dd.fuel || typeof dd.fuel !== 'object') dd.fuel = {};
      delete dd.fuel.odo1; delete dd.fuel.odo2; delete dd.fuel.odo1Img; delete dd.fuel.odo2Img; dd.fuel.km = '';
      dd.fuel.paid = ''; dd.fuel.paidFor = '';
      dd.fuelUpd = Date.now();
      setData(dd);
      state.odo1 = ''; state.odo2 = ''; state.odo1Img = ''; state.odo2Img = '';
      state.odoMsg = st === 'fail'
        ? 'المشوار محصلش يتسجل — مساحة التخزين على الموبايل مليانة. امسح صور مشاوير قديمة من السجل وجرّب تاني.'
        : (st === 'pruned' ? 'المشوار اتسجل في السجل ✓ (شيلنا صور مشاوير قديمة عشان المساحة)' : '');
      render(); window.scrollTo(0, 0);
      if (state.odoMsg) odoNote(state.odoMsg, st === 'fail');
    } finally { tripBusy = false; }
  }
  function odoPhoto(which, file) {
    if (!file) return;
    var fr = new FileReader();
    fr.onload = function () {
      var im = new Image();
      im.onload = function () {
        var sc = Math.min(1, 480 / im.width);
        var cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(im.width * sc));
        cv.height = Math.max(1, Math.round(im.height * sc));
        try { cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); } catch (e) {}
        var url = '';
        try { url = cv.toDataURL('image/jpeg', 0.55); } catch (e) { url = String(fr.result || ''); }
        if (which === 1) state.odo1Img = url; else state.odo2Img = url;
        var dd = getData();
        if (!dd.fuel || typeof dd.fuel !== 'object') dd.fuel = {};
        if (which === 1) dd.fuel.odo1Img = url; else dd.fuel.odo2Img = url;
        dd.fuelUpd = Date.now();
        setData(dd);
        attachTripPhoto(which, url);
        render();
        odoNote('الصورة اتعلقت — بص على الأرقام واكتبها في الخانة. (قراءة الرقم من الصورة مش مضمونة في المتصفح)', false);
      };
      im.onerror = function () { state.odoErr = 'مش قادر أقرا الصورة دي — جرّب صورة تانية.'; render(); };
      im.src = String(fr.result || '');
    };
    fr.onerror = function () { state.odoErr = 'مش قادر أقرا الملف ده.'; render(); };
    fr.readAsDataURL(file);
  }
  // سعر الكيلو الفعلي اللي بيساوي الإجمالي: بنزوده خانات عشرية لحد ما الضرب يطابق الإجمالي بالظبط
  function fareRateText(total, km) {
    var r = num(total) / num(km);
    var trim = function (v, d) { var t = v.toFixed(d); t = t.replace(/0+$/, ''); t = t.replace(/\.$/, ''); return t; };
    for (var d = 2; d <= 4; d++) {
      var p2 = Math.pow(10, d);
      var rr = Math.round(r * p2) / p2;
      if (Math.abs(rr * num(km) - num(total)) < 0.005) return trim(rr, d);
    }
    return trim(r, 4);
  }
  function fuelResHtml() {
    var c = fuelCalc();
    var hasKm = c.km > 0;
    if (!hasKm) return '<p class="fine" style="margin:8px 0 0">اكتب «مشيت كام كيلو» فوق، ويظهر لك حساب الرحلة هنا.</p>';
    if (!c.hasRate) return '<p class="fine" style="margin:8px 0 0">اضبط <b>سعر لتر البنزين</b> و<b>اللتر بيمشي كام كيلو</b> من «ضبط» عشان يظهر الإجمالي.</p>';
    var rate = fareRateText(r2(c.total - c.paid), c.km);
    var paidTxt = c.paid > 0 ? ' + ' + money(c.paid) + ' دفعتهم' : '';
    return '<div class="fare"><span>الفلوس كلها (' + nfmt(c.km) + ' كم × ' + rate + paidTxt + ')</span><b>' + money(c.total) + '</b><small>ج.م</small></div>' +
      (c.paid > 0 ? '<p class="fine" style="margin:6px 0 0">دفعت ' + money(c.paid) + ' ج.م' +
        (c.paidFor ? ' — ' + esc(c.paidFor) : '') + '، واتضافوا على الفلوس كلها.</p>' : '');
  }
  function fuelView() {
    if (state.fuelPage === 'set') return fuelSetPage();
    if (state.fuelPage === 'quote') return fuelQuotePage();
    if (state.fuelPage === 'log') return fuelLogPage();
    return fuelMainPage();
  }
  var GEAR_ICO = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.55-1.11 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34H9a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87V9a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1z"/></svg>';
  function backBtn() { return '<button class="backbtn" id="fuel-back" type="button">رجوع</button>'; }
  function fuelMainPage() {
    var f = getData().fuel || {};
    var head = '<div class="fhead"><div class="fheadbtns">' +
      '<button class="qbtn" id="fuel-go-set" type="button">' + GEAR_ICO + ' ضبط</button>' +
      '<button class="qbtn" id="quote-btn" type="button">تسعيرة</button>' +
      '<button class="qbtn" id="fuel-go-log" type="button">السجل</button>' +
      '</div><h2>حساب البنزين</h2></div>';
    var odoA = state.odo1 === undefined ? String(f.odo1 || '') : state.odo1;
    var odoB = state.odo2 === undefined ? String(f.odo2 || '') : state.odo2;
    var odoImg1 = state.odo1Img === undefined ? String(f.odo1Img || '') : state.odo1Img;
    var odoImg2 = state.odo2Img === undefined ? String(f.odo2Img || '') : state.odo2Img;
    var odo = '<p class="sh" style="margin-top:12px">عداد العربية</p>' +
      '<div class="qrow">' +
        '<label class="field"><span>عداد البداية</span><input id="f-odo1" type="tel" inputmode="numeric" value="' + esc(odoA) + '" placeholder="مثال: 1000"></label>' +
        '<label class="field"><span>عداد النهاية</span><input id="f-odo2" type="tel" inputmode="numeric" value="' + esc(odoB) + '" placeholder="مثال: 1500"></label>' +
      '</div>' +
      '<div class="odorow">' +
        '<button class="qbtn" id="odo1-cam" type="button">📷 عداد البداية</button>' +
        '<button class="qbtn" id="odo2-cam" type="button">📷 عداد النهاية</button>' +
      '</div>' +
      '<input id="odo1-file" type="file" accept="image/*" style="display:none">' +
      '<input id="odo2-file" type="file" accept="image/*" style="display:none">' +
      (odoImg1 ? '<div class="odoshot"><img src="' + odoImg1 + '" alt="عداد البداية"><button class="qbtn" id="odo1-clear" type="button">مسح صورة البداية</button></div>' : '') +
      (odoImg2 ? '<div class="odoshot"><img src="' + odoImg2 + '" alt="عداد النهاية"><button class="qbtn" id="odo2-clear" type="button">مسح صورة النهاية</button></div>' : '') +
      '<p class="okmsg" id="odo-msg" style="display:none"></p>' +
      '<p class="err" id="odo-err" style="display:none"></p>' +
      '<p class="fine" style="margin:8px 0 0">المسافة = عداد النهاية − عداد البداية، وبتتكتب لوحدها في «مشيت كام كيلو» — وتقدر تعدّلها بإيدك في أي وقت.</p>';
    return '<div class="card">' + head +
      odo +
      '<p class="sh" style="margin-top:12px">دفعت حاجة في الطريق؟</p>' +
      field('دفعت كام؟', 'fpaid', f.paid, 'مثال: 100', 'tel', 'numeric') +
      field('دفعت ليه؟', 'fpaidfor', f.paidFor, 'مثال: كرتة') +
      field('مشيت كام كيلو؟', 'fkm', f.km, 'مثال: 15', 'tel', 'numeric') +
      '<div id="fuelres">' + fuelResHtml() + '</div>' +
      '<button class="btn" id="trip-new" type="button" style="margin-top:10px">رحلة جديدة</button>' +
      (state.fuelSaved ? '<p class="okmsg">الضبط اتحفظ ✓</p>' : '') +
      '<p class="fine" style="margin:8px 0 0">التسعيرة بتتحسب على الضبط المحفوظ — دوس «ضبط» فوق لو عايز تغيّره.</p>' +
      '</div>';
  }
  // ---- نقل السجل بين المتصفح والتطبيق: نص واحد بيتنسخ ويتلزق ----
  function b64enc(s) { return btoa(unescape(encodeURIComponent(s))); }
  function b64dec(s) { return decodeURIComponent(escape(atob(s))); }
  function bkObj(withPhotos) {
    var d = getData();
    var trips = (d.trips || []).map(function (t) {
      var c = {};
      Object.keys(t).forEach(function (k) { c[k] = t[k]; });
      if (!withPhotos) { delete c.img1; delete c.img2; }
      return c;
    });
    return { app: 'tas3ira', v: 1, at: Date.now(), fuel: d.fuel || {}, trips: trips, quotes: d.quotes || [] };
  }
  function bkText(withPhotos) { return 'TAS3IRA1:' + b64enc(JSON.stringify(bkObj(withPhotos))); }
  function bkParse(txt) {
    var s = String(txt || '').replace(/\s+/g, '');
    if (!s) return null;
    if (s.indexOf('TAS3IRA1:') === 0) { try { s = b64dec(s.slice(9)); } catch (e) { return null; } }
    var o = null;
    try { o = JSON.parse(s); } catch (e) { return null; }
    if (!o || typeof o !== 'object') return null;
    if (!Array.isArray(o.trips) && !o.fuel) return null;
    return o;
  }
  // بيدمج من غير تكرار: نفس المشوار (نفس الرقم أو نفس العدادات والوقت) مايتكررش
  function bkApply(txt) {
    var o = bkParse(txt);
    if (!o) return { ok: false, msg: 'النص مش مفهوم — اتأكد إنك نسخت النص كله من المتصفح وجرب تاني.' };
    var d = getData();
    if (!Array.isArray(d.trips)) d.trips = [];
    var now = Date.now();
    var have = {};
    d.trips.forEach(function (t) {
      if (t.id) have['i:' + t.id] = t;
      have['k:' + String(t.odo1) + '|' + String(t.odo2) + '|' + String(t.ts)] = t;
    });
    var added = 0, filled = 0;
    (o.trips || []).forEach(function (t) {
      if (!t || typeof t !== 'object') return;
      var k1 = t.id ? 'i:' + t.id : '';
      var k2 = 'k:' + String(t.odo1) + '|' + String(t.odo2) + '|' + String(t.ts);
      var cur = (k1 && have[k1]) || have[k2];
      if (cur) {
        if (!cur.img1 && t.img1) { cur.img1 = t.img1; filled++; }
        if (!cur.img2 && t.img2) { cur.img2 = t.img2; filled++; }
        if (!cur.det && t.det) { cur.det = t.det; filled++; }
        return;
      }
      var c = {};
      Object.keys(t).forEach(function (k) { c[k] = t[k]; });
      if (!c.id) c.id = 'm' + now.toString(36) + Math.random().toString(36).slice(2, 6);
      if (!c.ts) c.ts = now;
      if (!c.upd) c.upd = now;
      d.trips.push(c); added++;
      if (c.id) have['i:' + c.id] = c;
      have[k2] = c;
    });
    d.trips.sort(function (x, y) { return (y.ts || 0) - (x.ts || 0); });
    if (o.fuel && typeof o.fuel === 'object') { d.fuel = JSON.parse(JSON.stringify(o.fuel)); d.fuelUpd = now; }
    if (Array.isArray(o.quotes) && o.quotes.length) {
      if (!Array.isArray(d.quotes)) d.quotes = [];
      var q = {};
      d.quotes.forEach(function (x) { if (x && x.id) q[x.id] = x; });
      o.quotes.forEach(function (x) { if (x && x.id && !q[x.id]) { d.quotes.push(x); q[x.id] = x; } });
    }
    d.tripsUpd = now;
    var st = persistData(d);
    if (st === 'fail') return { ok: false, msg: 'مساحة التخزين مليانة — امسح صورة أو اتنين من السجل وجرب تاني.' };
    return { ok: true, msg: 'تم ✓ اتنقل ' + added + ' رحلة' + (filled ? ' وكملنا ' + filled + ' تفصيلة/صورة ناقصة' : '') +
      '، والسجل بقى فيه ' + d.trips.length + ' رحلة، والضبط بقى زي الضبط اللي في النسخة اللي نسختها.' };
  }
  function copyText(txt, cb) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () { cb(true); }, function () { cb(false); });
        return;
      }
    } catch (e) {}
    cb(false);
  }
  function bkBox() {
    return '<div class="bkbox">' +
      '<p class="sh">نقل السجل من المتصفح للموبايل</p>' +
      '<p class="fine" style="margin:0 0 8px">١) دوس «نسخ السجل» هنا. ٢) افتح «عدادي» على الموبايل وادخل السجل. ٣) دوس «استيراد السجل» والصق النص. المشاوير والضبط هيجيلوا زي ما هما.</p>' +
      '<button class="btn alt" id="bk-copy" type="button">نسخ السجل</button>' +
      '<button class="btn alt" id="bk-copy-img" type="button">نسخ السجل مع الصور</button>' +
      '<button class="btn" id="bk-open" type="button">استيراد السجل</button>' +
      (state.user && state.user.local
        ? '<button class="btn alt" id="bk-account" type="button">دخول بحسابي (عشان السجل يبان في عدادي)</button>' +
          '<p class="fine" style="margin:6px 0 0">ده اختياري: بيدخل بحسابك ويرفع السجل والضبط على حسابك عشان تلاقيهم في «عدادي» على الموبايل. مفيش حاجة هتتمسح من هنا.</p>'
        : '') +
      (fuelMovedCount() > 0 ? '<p class="okmsg">رجّعنا ' + nfmt(fuelMovedCount()) + ' مشوار من سجلك القديم ✓</p>' : '') +
      (state.bkMsg ? '<p class="okmsg">' + esc(state.bkMsg) + '</p>' : '') +
      (state.bkText ? '<label class="field"><span>النص جاهز — لو مااتنسخش لوحده دوس عليه مطوّل واعمل «تحديد الكل» بعدين «نسخ»</span><textarea id="bk-out" rows="3" readonly>' + esc(state.bkText) + '</textarea></label>' : '') +
      (state.bkOpen ? '<label class="field"><span>الصق النص هنا</span><textarea id="bk-in" rows="4" placeholder="الصق نص السجل اللي نسخته من المتصفح">' + esc(state.bkIn || '') + '</textarea></label>' +
        '<button class="btn" id="bk-import" type="button">استورد</button>' +
        (state.bkErr ? '<p class="err">' + esc(state.bkErr) + '</p>' : '') : '') +
      (state.bkOk ? '<p class="okmsg">' + esc(state.bkOk) + '</p>' : '') +
      '</div>';
  }
  // ---- ترحيل مشاوير «تسعيرة» القديمة ----
  // قبل ما «تسعيرة» يبقى برنامج مستقل (v108) كان السجل بيتحفظ على مفتاح الحساب في «حسابي»
  // (u:<id>:money)، ودلوقتي البرنامج بيقرا من u:tas3ira:money — فالترحيل بياخد المشاوير
  // القديمة من أي مفتاح تاني وينقلها هنا مرة واحدة، من غير ما يمسح حاجة من مكانها.
  function fuelMigrate() {
    if (read('fuelmoved:' + state.user.id, null)) return 0;
    var d = getData();
    var have = {};
    (d.trips || []).forEach(function (t) { if (t && t.id) have[t.id] = 1; });
    var found = [], fuelOld = null, fuelOldUpd = -1, added = 0, tookFuel = false;
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!k || k.indexOf(P) !== 0) continue;
        var rest = k.slice(P.length);
        if (!/^u:.+:money$/.test(rest)) continue;
        if (rest === dataKey(state.user.id)) continue;
        var v = null;
        try { v = JSON.parse(localStorage.getItem(k)); } catch (e) { continue; }
        if (!v || typeof v !== 'object') continue;
        if (Array.isArray(v.trips)) found = found.concat(v.trips);
        if (v.fuel && typeof v.fuel === 'object' && num(v.fuelUpd) >= fuelOldUpd) { fuelOld = v.fuel; fuelOldUpd = num(v.fuelUpd); }
      }
    } catch (e) {}
    found.forEach(function (t) {
      if (!t || typeof t !== 'object') return;
      if (t.id && have[t.id]) return;
      var c = {};
      Object.keys(t).forEach(function (kk) { c[kk] = t[kk]; });
      if (!c.id) c.id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      if (!c.upd) c.upd = num(c.ts) || Date.now();
      d.trips.push(c); have[c.id] = 1; added++;
    });
    if (added) d.trips.sort(function (x, y) { return (y.ts || 0) - (x.ts || 0); });
    // الضبط: ناخده من القديم بس لو الحالي فاضي (مفيش سعر لتر أو مفيش كيلومترات)
    if (fuelOld && (!d.fuel || !(num(d.fuel.price) > 0) || !(num(d.fuel.kml) > 0))) {
      d.fuel = JSON.parse(JSON.stringify(fuelOld));
      d.fuelUpd = Date.now();
      tookFuel = true;
    }
    if (added || tookFuel) { d.tripsUpd = Date.now(); persistData(d); }
    write('fuelmoved:' + state.user.id, { at: Date.now(), trips: added, fuel: tookFuel });
    return added;
  }
  // دمج أي مشاوير محلية قديمة (زي مفتاح «تسعيرة» اللي في المتصفح) في حساب المستخدم —
  // بيشتغل كل مرة يفتح فيها البرنامج وهو مسجل دخول، وبيعمل دمج بس: مايمسحش حاجة،
  // وبيتجاهل أي مشوار اتمسح (اللي في tomb) عشان مايرجعوش تاني.
  function adoptLocalTrips() {
    if (!state.user) return 0;
    var d = getData();
    if (!Array.isArray(d.trips)) d.trips = [];
    var have = {};
    d.trips.forEach(function (t) { if (t && t.id) have[t.id] = 1; });
    var found = [], fuelOld = null, fuelOldUpd = -1, added = 0;
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!k || k.indexOf(P) !== 0) continue;
        var rest = k.slice(P.length);
        if (!/^u:.+:money$/.test(rest)) continue;
        if (rest === dataKey(state.user.id)) continue;
        var v = null;
        try { v = JSON.parse(localStorage.getItem(k)); } catch (e) { continue; }
        if (!v || typeof v !== 'object') continue;
        if (Array.isArray(v.trips)) found = found.concat(v.trips);
        if (v.fuel && typeof v.fuel === 'object' && num(v.fuelUpd) >= fuelOldUpd) { fuelOld = v.fuel; fuelOldUpd = num(v.fuelUpd); }
      }
    } catch (e) {}
    found.forEach(function (t) {
      if (!t || typeof t !== 'object') return;
      if (t.id && have[t.id]) return;
      if (t.id && d.tomb && num(d.tomb[t.id]) >= num(t.upd || t.ts || 0)) return;
      var c = {};
      Object.keys(t).forEach(function (kk) { c[kk] = t[kk]; });
      if (!c.id) c.id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      if (!c.upd) c.upd = num(c.ts) || Date.now();
      d.trips.push(c); have[c.id] = 1; added++;
    });
    if (added) {
      d.trips.sort(function (x, y) { return (y.ts || 0) - (x.ts || 0); });
      d.tripsUpd = Date.now();
      if (fuelOld && (!d.fuel || !(num(d.fuel.price) > 0) || !(num(d.fuel.kml) > 0))) { d.fuel = JSON.parse(JSON.stringify(fuelOld)); d.fuelUpd = Date.now(); }
      persistData(d);
    }
    return added;
  }

  function fuelMovedCount() { var f = state.user ? read('fuelmoved:' + state.user.id, null) : null; return f && f.trips ? num(f.trips) : 0; }

  function fuelLogPage() {
    var lv = logLevel(), list = logPeriodTrips();
    var head = '<div class="fhead"><div class="fheadbtns">' + backBtn() + '</div><h2>سجل المشاوير</h2></div>';
    var nav = '<div class="lognav">' +
      '<div class="loglv">' +
        '<button class="qbtn' + (lv === 'day' ? ' on' : '') + '" id="log-lv-day" type="button">يوم</button>' +
        '<button class="qbtn' + (lv === 'month' ? ' on' : '') + '" id="log-lv-month" type="button">شهر</button>' +
        '<button class="qbtn' + (lv === 'year' ? ' on' : '') + '" id="log-lv-year" type="button">سنة</button>' +
      '</div>' +
      '<div class="logbar">' +
        '<button class="qbtn logstep" id="log-prev" type="button">أقدم</button>' +
        '<b class="lognow">' + esc(logLabel()) + '</b>' +
        '<button class="qbtn logstep" id="log-next" type="button">أحدث</button>' +
      '</div>' +
      '<button class="qbtn logtoday" id="log-today" type="button">' + (lv === 'day' ? 'النهارده' : lv === 'month' ? 'الشهر ده' : 'السنة دي') + '</button>' +
      '</div>';
    return '<div class="card">' + head + nav +
      logSumHtml(list) +
      '<p class="fine" style="margin:10px 0 6px">كل رحلة بتتسجل هنا لما تدوس «رحلة جديدة» في الشاشة الرئيسية — بكل تفصيلها.</p>' +
      '<div id="trips">' + logListHtml(list) + '</div>' +
      bkBox() +
      '</div>';
  }
  function fuelSetSummary() {
    var f = state.fuelDraft || getData().fuel || {};
    var miss = [];
    var oil = num(f.oilKm) > 0 ? num(f.oilPrice) / num(f.oilKm) : 0;
    var tyre = num(f.tyreKm) > 0 ? num(f.tyrePrice) / num(f.tyreKm) : 0;
    var maint = num(f.maintKm) > 0 ? num(f.maintPrice) / num(f.maintKm) : 0;
    var washPrice = num(f.cleanPrice), washKm = num(f.cleanKm);
    var perL = num(f.kml) > 0 ? num(f.price) / num(f.kml) : 0;
    var perKm = (perL + oil + tyre + maint) > 0 ? (perL + oil + tyre + maint) : 0;
    var out = '<div class="fsum">';
    if (num(f.price) > 0 && num(f.kml) > 0) out += '<div class="frow"><span>سعر لتر البنزين</span><b>' + money(f.price) + ' ج.م</b></div>' +
      '<div class="frow"><span>اللتر بيمشي</span><b>' + nfmt(f.kml) + ' كم</b></div>';
    if (perL > 0) out += '<div class="frow"><span>البنزين للكيلو</span><b>' + money(perL) + ' ج.م</b></div>';
    if (perKm > 0) out += '<div class="frow"><span>الكيلو بيوقف عليك</span><b>' + money(perKm) + ' ج.م</b></div>';
    if (washPrice > 0 && washKm > 0) out += '<div class="frow"><span>غسيل بعد ' + nfmt(washKm) + ' كم</span><b>' + money(washPrice) + ' ج.م</b></div>';
    var xk = num(f.xKm);
    if (xk > 0) out += '<div class="frow"><span>حد الزيادة</span><b>' + nfmt(xk) + ' كم</b></div>';
    if (xk > 0 && num(f.xUnder) > 0) out += '<div class="frow"><span>زيادة أقل من ' + nfmt(xk) + ' كم</span><b>' + money(f.xUnder) + ' ج.م</b></div>';
    if (xk > 0 && num(f.xOver) > 0) out += '<div class="frow"><span>زيادة ' + nfmt(xk) + ' كم أو أكتر</span><b>' + money(f.xOver) + ' ج.م</b></div>';
    if (miss.length) out += '<p class="fine" style="margin:4px 0 0">ناقص: ' + esc(miss.join(' · ')) +
      (miss.length === 1 ? ' — لحد ما تكتبه تكلفة الكيلو مش هتطلع.' : ' — لحد ما تكتبهم تكلفة الكيلو مش هتطلع.') + '</p>';
    out += '</div>';
    return out;
  }
  function fuelSetPage() {
    var f = state.fuelDraft || getData().fuel || {};
    var head = '<div class="fhead"><div class="fheadbtns">' + backBtn() + '</div><h2>ضبط البنزين</h2></div>';
    return '<div class="card">' + head +
      '<p class="sh">سعر البنزين</p>' +
      '<div class="fpair">' +
        field('سعر لتر البنزين (ج.م)', 'fprice', f.price, 'مثال: 23', 'tel', 'numeric') +
        field('اللتر بيمشي كام كيلو', 'fkml', f.kml, 'مثال: 15', 'tel', 'numeric') +
      '</div>' +
      '<p class="fine" style="margin:6px 0 0">سعر اللتر ÷ الكيلومترات اللي اللتر بيمشيها = البنزين للكيلو، وبيتضاف في «الكيلو بيوقف عليك» تحت.</p>' +
      '<p class="sh">غيار الزيت</p>' +
      '<div class="fpair">' +
        field('الغيار بكام (ج.م)', 'foilprice', f.oilPrice, '1500', 'tel', 'numeric') +
        field('بيمشي كام كيلو', 'foilkm', f.oilKm, '4000', 'tel', 'numeric') +
      '</div>' +
      '<p class="sh">الكاوتش</p>' +
      '<div class="fpair">' +
        field('الطقم بكام (ج.م)', 'ftyreprice', f.tyrePrice, '0', 'tel', 'numeric') +
        field('بيعمل كام كيلو', 'ftyrekm', f.tyreKm, '0', 'tel', 'numeric') +
      '</div>' +
      '<p class="sh">نظافة العربية</p>' +
      '<div class="fpair">' +
        field('الغسيل بكام (ج.م)', 'fcleanprice', f.cleanPrice, 'مثال: 100', 'tel', 'numeric') +
        field('بيعدي كام كيلو', 'fcleankm', f.cleanKm, 'مثال: 300', 'tel', 'numeric') +
      '</div>' +
      '<p class="sh">صيانة العربية</p>' +
      '<div class="fpair">' +
        field('الصيانة بكام (ج.م)', 'fmaintprice', f.maintPrice, '1000', 'tel', 'numeric') +
        field('كل كام كيلو', 'fmaintkm', f.maintKm, '1000', 'tel', 'numeric') +
      '</div>' +
      '<p class="sh">زيادة التسعيرة حسب المسافة</p>' +
      field('الحد الفاصل (كم)', 'fxkm', f.xKm, 'مثال: 200', 'tel', 'numeric') +
      '<div class="fpair">' +
        field('زيادة أقل من الحد (ج.م)', 'fxunder', f.xUnder, 'مثال: 50', 'tel', 'numeric') +
        field('زيادة فوق الحد (ج.م)', 'fxover', f.xOver, 'مثال: 100', 'tel', 'numeric') +
      '</div>' +
      '<p class="fine" style="margin:6px 0 0">الزيادة بتتحدد على «مشيت كام كيلو»: أقل من الحد الفاصل بتاخد زيادة «أقل من الحد»، والحد الفاصل نفسه أو أكتر بتاخد زيادة «فوق الحد». لو الحد الفاصل فاضي، مفيش زيادة بتتحسب.</p>' +
      '<p class="fine" style="margin:6px 0 0">الزيت والكاوتش والصيانة بيتحسبوا للكيلو: سعرهم ÷ الكيلومترات بتاعتهم. الغسيل بيتضاف مرة واحدة بس في «الفلوس كلها» لما «مشيت كام كيلو» تعدّي الرقم اللي بتكتبه في «بيعدي كام كيلو» — قبل كده مش بيتحسب.</p>' +
      '<p class="fine" style="margin:4px 0 0">التعديلات متتحفظش غير لما تدوس «حفظ».</p>' +
      '<button class="btn" id="fuel-save" type="button">حفظ</button>' +
      '<div id="fcostsum" style="margin-top:10px">' + fuelSetSummary() + '</div></div>';
  }
  function fuelQuotePage() {
    var head = '<div class="fhead"><div class="fheadbtns">' + backBtn() + '</div><h2>تسعيرة</h2></div>';
    return '<div class="card">' + head +
      field('المكان', 'qplace', state.quotePlace || '', 'مثال: الزقازيق', 'text') +
      field('كام كيلو', 'qkm', state.quoteKm || '', 'مثال: 30', 'tel', 'numeric') +
      '<div class="qrow">' +
        '<label class="field"><span>التسعيرة</span><input id="f-qprice" type="text" readonly value="' + esc(quotePriceText()) + '" placeholder="بتطلع لوحدها"></label>' +
        '<button class="btn qsave" id="quote-save" type="button">' + (state.qEdit ? 'حفظ التعديل' : 'حفظ') + '</button>' +
      '</div>' +
      (state.qErr ? '<p class="err">' + esc(state.qErr) + '</p>' : '') +
      (state.qMsg ? '<p class="okmsg">' + esc(state.qMsg) + '</p>' : '') +
      (state.qEdit ? '<button class="btn alt" id="quote-edit-cancel" type="button">إلغاء التعديل</button>' : '') +
      quoteImportHtml() +
      '<p class="sh" style="margin-top:10px">التسعيرات المحفوظة</p>' +
      '<div id="quotes">' + quotesHtml() + '</div>' +
      '<button class="btn" id="quote-img" type="button" style="margin-top:12px">إصدار صورة</button>' +
      (state.quoteImg ? '<img class="qimg" src="' + state.quoteImg + '" alt="قائمة أسعار المشاوير">' +
        '<button class="btn" id="quote-save-img" type="button">حفظ في الاستديو</button>' +
        '<button class="btn alt" id="quote-dl" type="button">تنزيل الملف</button>' +
        '<button class="btn alt" id="qbg-pick" type="button">تغيير خلفية الصورة</button>' +
        (getData().quoteBg ? '<button class="btn alt" id="qbg-reset" type="button">رجّع الخلفية الأصلية</button>' : '') +
        '<input id="qbg-file" type="file" accept="image/*" style="display:none">' +
        (state.qNote ? '<p class="okmsg">' + esc(state.qNote) + '</p>' : '') +
        '<p class="fine" style="margin:6px 0 0;text-align:center">لو ظهرت لك قائمة تطبيقات، اختار «الصور» أو «الملفات» عشان الصورة تتحفظ. ولو مفيش قائمة، الصورة بتنزل في «التنزيلات».</p>' : '') +
      '<p class="fine" style="margin:8px 0 0">التسعيرة بتتحسب على الضبط المحفوظ من صفحة «ضبط».</p></div>';
  }
  function wirdCard() {
    var w = getData().wird || { pos: 1, pages: 1, done: 0, day: '' };
    var pg = lastPage();
    var pages = Math.min(20, Math.max(1, Number(w.pages) || 1));
    var done = Number(w.done) || 0;
    if (!qData()) {
      qLoad();
      return '<div class="card"><h2>وِرد النهارده</h2><p class="fine">بجيب صفحة المصحف…</p>' +
        (state.qerr ? '<p class="err">' + esc(state.qerr) + '</p>' : '') + '</div>';
    }
    return '<div class="card wirdc"><h2>وِرد النهارده</h2>' +
      '<p class="fine">صفحة ' + arNum(pg) + ' من ٦٠٤ — ' + (done >= pages ? 'خلصت وِرد النهارده ✓' : 'فاضل ' + arNum(Math.max(0, pages - done)) + ' من ' + arNum(pages) + ' صفحة') + '</p>' +
      '<div class="homepage" id="home-wird-page"><div class="mus7af">' + qPageHtml(pg) + '</div></div>' +
      '<p class="fine" style="text-align:center">دوس على الصفحة تفتح المصحف</p></div>';
  }

  // ---- جرد الخزنة اليومي: كاش / نقدي / انستا ----
  var CK = [['cash', 'كاش'], ['hand', 'نقدي'], ['insta', 'انستا']];
  function bucketAsOf(day, k) {
    var t = 0;
    items().forEach(function (x) {
      if (dn(x.ts) > day) return;
      var ty = typ(x);
      if (ty === 'tr') { if (x.to === k) t += num(x.amount); if (x.from === k) t -= num(x.amount); }
      else if (bkey(x) === k) t += (ty === 'in' ? num(x.amount) : -num(x.amount));
    });
    return t;
  }
  function dayMove(day, k) {
    var inn = 0, out = 0;
    items().forEach(function (x) {
      if (dn(x.ts) !== day) return;
      var ty = typ(x);
      if (ty === 'tr') {
        if (!k) return;
        if (x.to === k) inn += num(x.amount);
        if (x.from === k) out += num(x.amount);
      } else if (!k || bkey(x) === k) {
        if (ty === 'in') inn += num(x.amount); else out += num(x.amount);
      }
    });
    return { in: inn, out: out, net: inn - out };
  }
  function moveLine(day, k) {
    var m = dayMove(day, k);
    return 'وارد ' + money(m.in) + ' · خارج ' + money(m.out) + ' · صافي ' + money(m.net) + '\u00a0ج.م';
  }
  function counts() { return getData().counts.slice().sort(function (a, b) { return a.day < b.day ? 1 : (a.day > b.day ? -1 : 0); }); }
  function countOf(day) { var l = counts().filter(function (c) { return c.day === day; }); return l[0] || null; }
  function shortDay(day) { return today().slice(0, 4) === day.slice(0, 4) ? (day.slice(5, 7) + '-' + day.slice(8, 10)) : day; }
  function dayBefore(day, n) {
    var d = new Date(day + 'T12:00:00');
    d.setDate(d.getDate() - n);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function daysToShow() {
    var seen = {}, out = [], t = today();
    counts().forEach(function (c) { if (c && c.day && !seen[c.day]) { seen[c.day] = 1; out.push(c.day); } });
    for (var i = 0; i < 7; i++) { var d = dayBefore(t, i); if (!seen[d]) { seen[d] = 1; out.push(d); } }
    return out.sort(function (a, b) { return a < b ? 1 : (a > b ? -1 : 0); });
  }
  function diffOf(counted, expected) {
    var diff = num(counted) - num(expected), a = Math.abs(diff);
    return {
      text: diff === 0 ? 'مطابق' : ((diff > 0 ? 'زيادة ' : 'عجز ') + money(a) + '\u00a0ج.م'),
      color: diff > 0 ? '#15803d' : (diff < 0 ? '#b91c1c' : '#6b7280')
    };
  }
  function countDayRow(day) {
    var rec = countOf(day);
    var head = '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px">' +
      '<b style="font-size:14px">' + esc(shortDay(day)) + '</b>';
    var ctrl = rec ? (state.delId === rec.id
      ? '<button class="tiny rowdel" data-cdel-confirm="' + esc(rec.id) + '">تأكيد</button>'
      : '<button class="tiny" data-cdel="' + esc(rec.id) + '" aria-label="حذف">🗑️</button>') : '';
    if (!rec) {
      return '<div class="row" style="display:block">' + head +
        '<span class="chip past">مستني</span>' +
        '<button class="tiny" data-cedit="' + esc(day) + '" style="font-size:12px">سجل</button>' +
        '<button class="tiny" data-cskip="' + esc(day) + '" style="font-size:12px">عدّي</button></div>' +
        '<small style="display:block;margin-top:3px;font-size:11.5px;color:#6b7280">اليوم ده لسه ما اتجردش</small></div>';
    }
    if (rec.skip) {
      return '<div class="row" style="display:block">' + head +
        '<span class="chip past">متخطي</span>' +
        '<button class="tiny" data-cedit="' + esc(day) + '" style="font-size:12px">سجل</button>' + ctrl + '</div>' +
        '<small style="display:block;margin-top:3px;font-size:11.5px;color:#6b7280">اتخطى — مش هيتحسب جرد</small></div>';
    }
    head += '<button class="tiny" data-cedit="' + esc(day) + '" style="font-size:12px">تعديل</button>' + ctrl + '</div>';
    var lines = CK.map(function (bk) {
      var k = bk[0], label = bk[1], v = rec[k];
      if (v === null || v === undefined || v === '') {
        return '<small style="display:block;margin-top:3px;font-size:11.5px;color:#6b7280">' + label + ' · مش مسجل</small>';
      }
      var exp = bucketAsOf(day, k), dl = diffOf(v, exp);
      var dtag = num(exp) < 0
        ? '<b style="color:' + dl.color + '">الفرق ' + moneyS(num(v) - num(exp)) + '\u00a0ج.م</b>'
        : '<b style="color:' + dl.color + '">' + esc(dl.text) + '</b>';
      return '<small style="display:block;margin-top:3px;font-size:11.5px;color:#4b5563">' + label + ' · معايا <b>' + money(v) + '</b> · المفروض ' + moneyS(exp) + ' · ' + dtag + '</small>';
    }).join('');
    return '<div class="row" style="display:block">' + head + lines + '</div>';
  }
  function countView() {
    var day = state.countDay || today(), rec = countOf(day);
    var html = '<div class="card"><h2>جرد الخزنة</h2><p class="intro">اكتب اللي معاك فعلاً في كل خزنة، ونقولك عجز ولا زيادة في كل واحدة لوحدها</p>' +
      '<div class="box"><p class="ttl">جرد ' + esc(day) + '</p>' +
      '<p class="fine" style="margin:0 0 2px">حركة اليوم</p>' +
      '<p class="okline" style="margin:0 0 10px">' + moveLine(day, null) + '</p>';
    CK.forEach(function (bk) {
      html += field(bk[1], 'cnt' + bk[0], state['cnt' + bk[0]], 'اكتب اللي معاك فعلاً');
    });
    html += (state.err ? '<p class="err">' + esc(state.err) + '</p>' : '') +
      '<button class="btn" id="add-count">' + (rec && !rec.skip ? 'حفظ تعديل الجرد' : 'سجل الجرد') + '</button>';
    if (rec && !rec.skip) {
      var parts = CK.map(function (bk) {
        var k = bk[0], v = rec[k];
        if (v === null || v === undefined || v === '') return '';
        var dl = diffOf(v, bucketAsOf(day, k));
        return '<span style="white-space:nowrap;color:' + dl.color + '">' + bk[1] + ' ' + esc(dl.text) + '</span>';
      }).filter(function (x) { return !!x; });
      if (parts.length) html += '<p class="fine" style="margin:10px 0 0;font-weight:700">النتيجة:<br>' + parts.join('<br>') + '</p>';
    }
    html += (day !== today() ? '<button class="tiny" id="count-today" style="width:100%;margin-top:8px">رجوع لجرد النهارده</button>' : '') +
      '</div><p class="sidehead">سجل الأيام</p>';
    var days = daysToShow();
    html += (days.length ? days.map(countDayRow).join('') : '<p class="fine">مفيش أيام لسه</p>');
    return html + '</div>';
  }
  function saveCount() {
    var day = state.countDay || today(), vals = {}, any = false, bad = '';
    CK.forEach(function (bk) {
      var k = bk[0], raw = String(state['cnt' + k] == null ? '' : state['cnt' + k]).trim();
      if (!raw) { vals[k] = null; return; }
      if (!/^[0-9]+([.,][0-9]+)?$/.test(raw)) { if (!bad) bad = 'اكتب رقم صحيح في ' + bk[1]; return; }
      vals[k] = num(raw); any = true;
    });
    if (bad) { state.err = bad; state.countMsg = ''; render(); return; }
    if (!any) { state.err = 'اكتب على الأقل رقم واحد'; state.countMsg = ''; render(); return; }
    var d = getData();
    var ex = d.counts.filter(function (c) { return c.day === day; })[0];
    if (ex) { ex.cash = vals.cash; ex.hand = vals.hand; ex.insta = vals.insta; ex.skip = false; ex.upd = Date.now(); }
    else d.counts.push({ id: uid(), day: day, cash: vals.cash, hand: vals.hand, insta: vals.insta, upd: Date.now() });
    setData(d);
    state.err = ''; state.countMsg = 'اتسجل ✓';
    CK.forEach(function (bk) { state['cnt' + bk[0]] = ''; });
    render();
  }
  function skipDay(day) {
    var d = getData();
    if (d.counts.some(function (c) { return c.day === day; })) return;
    d.counts.push({ id: uid(), day: day, skip: true, cash: null, hand: null, insta: null, upd: Date.now() });
    setData(d);
  }
  function delCount(id) {
    var d = getData();
    d.counts = d.counts.filter(function (c) { return c.id !== id; });
    d.tomb[id] = Date.now();
    setData(d);
  }

  function balView() {
    var rows = [['insta', 'انستا'], ['cash', 'كاش'], ['hand', 'نقدي']];
    return '<div class="card"><h2>الرصيد</h2><p class="intro">انت معاك</p>' +
      rows.map(function (r) { return '<div class="balrow"><span>' + r[1] + '</span><b>' + moneyS(balOf(r[0])) + '\u00a0ج.م</b></div>'; }).join('') +
      '<p class="total">الإجمالي: ' + moneyS(balTotal()) + '\u00a0ج.م</p>' +
      '<button class="btn trbtn" id="open-tr">' + (state.trOpen ? 'إلغاء التحويل' : 'تحويل بين البنود') + '</button>' +
      (state.trOpen ? trForm() : '') + '</div>' + countView();
  }

  function trForm() {
    return '<div class="box"><p class="ttl">تحويل</p>' +
      bucketPick('trfrom', state.trFrom) + bucketPick('trto', state.trTo) +
      field('المبلغ', 'tramt', state.trAmount, '0') +
      field('التاريخ', 'trday', state.trDay, '', 'date') +
      field('ملاحظة (اختياري)', 'trnote', state.trNote, 'مثال: من الكاش للانستا') +
      (state.err ? '<p class="err">' + esc(state.err) + '</p>' : '') +
      '<button class="btn" id="do-tr">حوّل</button>' +
      '<p class="fine">التحويل مش وارد ومش خارج — بيحرك فلوس من بند لبند، والإجمالي بيفضل زي ما هو.</p></div>';
  }

  function inView() {
    var list = ins().slice().sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    var html = '<div class="card"><h2>الوارد</h2>' +
      field('التاريخ', 'day', state.day, '', 'date') +
      field('المبلغ', 'inc', state.incAmount, '0') + bucketPick('in', state.bucketIn) +
      field('جاية من إيه (اختياري)', 'incnote', state.incNote, 'مثال: مشوار') +
      (state.err ? '<p class="err">' + esc(state.err) + '</p>' : '') +
      '<button class="btn" id="add-in">سجل الداخل</button>' +
      '<p class="fine">إجمالي الوارد: ' + money(tot(list)) + ' ج.م</p>' +
      (list.length ? list.map(rowHtml).join('') : '<p class="fine">مفيش وارد متسجل</p>') + '</div>';
    return html;
  }

  function logView() {
    var key = state.view === 'day' ? state.day : state.view === 'month' ? String(state.day).slice(0, 7) : String(state.day).slice(0, 4);
    var shown = items().filter(function (x) {
      var k = state.view === 'day' ? dn(x.ts) : state.view === 'month' ? dn(x.ts).slice(0, 7) : dn(x.ts).slice(0, 4);
      return k === key;
    });
    var si = tot(shown.filter(function (x) { return typ(x) === 'in'; }));
    var so = tot(shown.filter(function (x) { return typ(x) === 'out'; }));
    var seg = [['day', 'يوم'], ['month', 'شهر'], ['year', 'سنة']];
    return '<div class="card"><h2>السجل</h2>' + field('التاريخ', 'day', state.day, '', 'date') +
      '<div class="seg">' + seg.map(function (s) { return '<button class="tab' + (state.view === s[0] ? ' on' : '') + '" data-view="' + s[0] + '">' + s[1] + '</button>'; }).join('') + '</div>' +
      '<p class="fine" style="margin:2px 0 8px">' + esc(key) + '</p>' +
      '<div class="daysum">' +
        '<div class="dsum"><span>دخل</span><b class="gin">' + money(si) + '</b><small>ج.م</small></div>' +
        '<div class="dsum"><span>خرج</span><b class="gout">' + money(so) + '</b><small>ج.م</small></div>' +
      '</div>' +
      '<div class="dsumnet"><span>الصافي</span><span class="dsv"><b class="' + (si - so < 0 ? 'gout' : 'gin') + '">' + moneyS(si - so) + '</b><small>ج.م</small></span></div>' +
      (shown.length ? shown.map(rowHtml).join('') : '<p class="fine">مفيش حركة في الفترة دي</p>') + '</div>';
  }

  function notifBox(kind) {
    var mem = kind === 'mem';
    var head = mem ? 'تذكير التذكارات على التليفون' : 'تذكير الأقساط على التليفون';
    var desc = mem
      ? 'إشعار قبل ميعاد التذكار بالمدة اللي انت تحددها، ويوم الميعاد نفسه.'
      : 'إشعار قبل القسط بالمدة اللي انت تحددها (5 أيام افتراضي)، وإشعار تاني يوم القسط نفسه.';
    var body;
    if (nat()) body = natStatus();
    else if (state.pushOn) body = '<p class="okline">التذكير شغال على التليفون ده ✓</p>';
    else if (!pushSupported()) body = '<p class="fine">المتصفح ده مش بيدعم الإشعارات — افتح التطبيق من كروم على أندرويد.</p>';
    else if (('Notification' in window) && Notification.permission === 'denied') body = '<p class="err">الإشعارات مقفولة للتطبيق ده — افتحها من إعدادات الكروم.</p>';
    else body = '<p class="fine">لو سايبه مقفول، مش هيجيلك أي إشعار يوم الميعاد.</p><button class="btn" id="enable-push">فعّل التذكير</button>';
    return '<div class="box notif"><p class="ttl">' + head + '</p><p class="fine">' + desc + '</p>' + body + '</div>';
  }

  function memView() {
    var all = notes();
    var editing = state.editId ? all.filter(function (x) { return x.id === state.editId; })[0] : null;
    var t0 = new Date(); t0.setHours(0, 0, 0, 0);
    var list = all.slice().sort(function (a, b) {
      var na = memDays(a), nb = memDays(b);
      if (na === null) na = 99999; if (nb === null) nb = 99999;
      var fa = na < 0 ? 1 : 0, fb = nb < 0 ? 1 : 0;
      if (fa !== fb) return fa - fb;
      return fa ? (nb - na) : (na - nb);
    });
    var html = '<div class="card"><h2>تذكار</h2>' + notifBox('mem') +
      field('اكتب اللي عايز تفتكره', 'mtext', editing ? editing.text : state.mText, 'مثال: أروح للدكتور') +
      field('التاريخ', 'mdate', editing ? editing.date : (state.mDate || state.day), '', 'date') +
      field('فكّرني قبلها بكام يوم', 'mlead', editing ? String(leadOf(editing)) : state.mLead, String(leadDefault()), 'tel', 'numeric') + leadChips('mlead', editing ? String(leadOf(editing)) : state.mLead) +
      (state.err ? '<p class="err">' + esc(state.err) + '</p>' : '') +
      '<button class="btn" id="' + (editing ? 'save-mem' : 'add-mem') + '">' + (editing ? 'حفظ التعديل' : 'احفظ التذكار') + '</button>' +
      (editing ? '<button class="tiny" id="cancel-mem" style="width:100%;margin-top:8px">إلغاء التعديل</button>' : '') +
      '<p class="sidehead" style="margin-top:16px">التذكارات</p>' +
      (list.length ? list.map(memRow).join('') : '<p class="fine">مفيش تذكارات لسه</p>') +
      '</div>';
    return html;
  }

  function memRow(x) {
    var n = memDays(x);
    var chip = n === null ? '' : (n === 0 ? '<span class="chip today">النهارده</span>' : (n < 0 ? '<span class="chip past">فات</span>' : (n <= leadOf(x) ? '<span class="chip soon">قريب</span>' : '')));
    var ctrl = state.delId === x.id
      ? '<button class="tiny rowdel" data-mdel-confirm="' + esc(x.id) + '">تأكيد الحذف</button>'
      : '<button class="tiny" data-mdel="' + esc(x.id) + '" aria-label="حذف">🗑️</button>';
    return '<div class="row mem"><button class="memtap" data-medit="' + esc(x.id) + '">' +
      '<b>' + esc(x.text) + '</b>' +
      '<small>' + esc(x.date || 'من غير تاريخ') + ' · ' + esc(memWhen(x)) + '</small></button>' +
      chip + ctrl + '</div>';
  }

  function dsort(a, b) {
    var ia = dueInfo(a), ib = dueInfo(b);
    var sa = ia && ia.soon ? 0 : 1, sb = ib && ib.soon ? 0 : 1;
    if (sa !== sb) return sa - sb;
    var da = ia ? ia.days : 99999, db = ib ? ib.days : 99999;
    return da - db;
  }

  function debtView() {
    var me = debts().filter(function (x) { return sideOf(x) === 'me'; }).sort(dsort);
    var them = debts().filter(function (x) { return sideOf(x) === 'them'; }).sort(dsort);
    function block(side, title, list, total) {
      return '<p class="sidehead">' + title + '</p>' +
        (list.length ? list.map(function (x) { return debtRow(x); }).join('') : '<p class="fine">مفيش حاجة مسجلة</p>') +
        '<p class="sidetotal">إجمالي ' + title + ': ' + money(total) + ' ج.م</p>';
    }
    var form = '<div class="box"><p class="ttl">' + (state.debtSide === 'me' ? 'التزام عليّا' : 'فلوس ليّا') + '</p>' +
      '<div class="buckets" style="grid-template-columns:repeat(2,1fr)">' +
        '<button class="tab' + (state.debtSide === 'me' ? ' on' : '') + '" data-dside="me">عليّا</button>' +
        '<button class="tab' + (state.debtSide === 'them' ? ' on' : '') + '" data-dside="them">ليّا</button></div>' +
      field('الاسم أو الجهة', 'dname', state.dName, 'مثال: محمد / شركة') +
      field('المبلغ الكلي', 'dtotal', state.dTotal, '0') +
      field('المدفوع منه', 'dpaid', state.dPaid, '0') +
      field('تاريخ الاستحقاق', 'ddue', state.dDue, '', 'date') +
      field('القسط الشهري (اختياري)', 'dmonthly', state.dMonthly, '0') +
      field('عدد الأقساط (اختياري)', 'dcount', state.dCount, 'مثال: 10') +
      field('يوم الاستحقاق في الشهر (1-28)', 'ddom', state.dDom, 'مثال: 20', 'tel', 'numeric') +
      field('فكّرني قبلها بكام يوم', 'dlead', state.dLead, String(leadDefault()), 'tel', 'numeric') + leadChips('dlead', state.dLead) +
      bucketPick('debt', state.debtBucket) +
      (state.err ? '<p class="err">' + esc(state.err) + '</p>' : '') +
      '<button class="btn" id="add-debt">ضيف الالتزام</button></div>';
    return '<div class="card"><h2>الالتزامات والديون</h2>' + notifBox('debt') +
      block('me', 'عليّا', me, totalSide('me')) +
      block('them', 'ليّا', them, totalSide('them')) +
      netLine(totalSide('them') - totalSide('me')) +
      form + '</div>';
  }

  function debtRow(x) {
    var r = rem(x);
    var side = sideOf(x);
    var ctrl = (state.debtEdit === x.id ? '' : '<button class="tiny" data-dedit="' + esc(x.id) + '">تعديل</button>') +
      (state.delId === x.id
        ? '<button class="tiny rowdel" data-ddel-confirm="' + esc(x.id) + '">تأكيد الحذف</button>'
        : '<button class="tiny" data-ddel="' + esc(x.id) + '" aria-label="حذف">🗑️</button>');
    var dom = domOf(x), info = dueInfo(x), left = instLeft(x);
    var line2 = '';
    if (r > 0) {
      if (num(x.monthly) > 0) {
        line2 = 'القسط ' + money(x.monthly) + (dom ? ' · يوم ' + dom + ' من كل شهر' : '') + (left > 0 ? ' · فاضل ' + left + (left === 1 ? ' قسط' : ' أقساط') : '');
      } else if (dom) {
        line2 = 'يوم ' + dom + ' من كل شهر';
      }
    }
    var line3 = '';
    if (r > 0 && info && num(x.monthly) > 0) line3 = daysTxt(info.days) + ' · يوم ' + esc(info.date);
    else if (x.due) line3 = 'استحقاق ' + esc(x.due);
    return '<div class="row debt"><div class="rl"><b>' + esc(x.name) + (info && info.soon && r > 0 ? ' <span class="soon">مستحق قريب</span>' : '') + '</b>' +
      (line2 ? '<small>' + esc(line2) + '</small>' : '') +
      (line3 ? '<small>' + line3 + '</small>' : '<small>من غير تاريخ</small>') +
      '<small>الكلي ' + money(x.total) + ' · دفع ' + money(x.paid) + ' · الباقي ' + money(r) + '\u00a0ج.م</small></div>' +
      (r > 0 ? '<button class="tiny settle" data-settle="' + esc(x.id) + '">' + (side === 'me' ? 'سدّدت' : 'استلمت') + '</button>' : '') + ctrl + '</div>' +
      (state.debtEdit === x.id ? debtEditForm(x) : '');
  }

  function debtEditForm(x) {
    return '<div class="box editbox">' +
      '<p class="ttl">تعديل: ' + esc(x.name) + '</p>' +
      field('الاسم أو الجهة', 'edname', state.edName, 'مثال: محمد / شركة') +
      field('المبلغ الكلي', 'edtotal', state.edTotal, '0') +
      field('المدفوع منه', 'edpaid', state.edPaid, '0') +
      field('تاريخ الاستحقاق', 'eddue', state.edDue, '', 'date') +
      field('القسط الشهري (اختياري)', 'edmonthly', state.edMonthly, '0') +
      field('عدد الأقساط (اختياري)', 'edcount', state.edCount, 'مثال: 10') +
      field('يوم الاستحقاق في الشهر (1-28)', 'eddom', state.edDom, 'مثال: 20') +
      field('فكّرني قبلها بكام يوم', 'edlead', state.edLead, String(leadDefault())) + leadChips('edlead', state.edLead) +
      '<p class="fine">الباقي بعد التعديل: <b id="edprev">' + money(Math.max(0, num(state.edTotal) - num(state.edPaid))) + '</b> ج.م · الدفعات اللي اتسجلت قبل كده زي ما هي</p>' +
      (state.dErr ? '<p class="err">' + esc(state.dErr) + '</p>' : '') +
      '<div class="buckets" style="grid-template-columns:repeat(2,1fr)">' +
      '<button class="btn" id="save-debt">حفظ التعديل</button>' +
      '<button class="tab" id="cancel-debt">إلغاء</button></div></div>';
  }

  function rowHtml(x) {
    if (typ(x) === 'tr') {
      var tn = 'تحويل — من ' + bLabel(x.from) + ' إلى ' + bLabel(x.to) + (x.note ? ' — ' + x.note : '');
      var tm = dn(x.ts).slice(5);
      var tc = state.delId === x.id
        ? '<button class="tiny rowdel" data-del-confirm="' + esc(x.id) + '">تأكيد الحذف</button>'
        : '<button class="tiny" data-del="' + esc(x.id) + '" aria-label="حذف">🗑️</button>';
      return '<div class="row trrow"><span class="rl tr"><span class="rlname">' + esc(tn) + '</span><span class="rlmeta">' + esc(tm) + '</span></span><b class="amt tr">' + money(x.amount) + '\u00a0ج.م</b>' + tc + '</div>';
    }
    var isIn = typ(x) === 'in';
    var name = (isIn ? 'وارد' : (x.cat || 'خارج')) + (x.note ? ' — ' + x.note : '');
    var meta = dn(x.ts).slice(5) + ' · ' + bLabel(bkey(x));
    var ctrl = state.delId === x.id
      ? '<button class="tiny rowdel" data-del-confirm="' + esc(x.id) + '">تأكيد الحذف</button>'
      : '<button class="tiny" data-del="' + esc(x.id) + '" aria-label="حذف">🗑️</button>';
    return '<div class="row"><span class="rl' + (isIn ? ' in' : '') + '"><span class="rlname">' + esc(name) + '</span><span class="rlmeta">' + esc(meta) + '</span></span><b class="amt' + (isIn ? ' in' : '') + '">' + '\u2066' + (isIn ? '+' : '-') + money(x.amount) + '\u2069\u00a0ج.م</b>' + ctrl + '</div>';
  }

  // ---- events ----
  function bindAuth() {
    var el;
    if ((el = document.getElementById('f-uname'))) el.oninput = function (e) { state.setupUser = e.target.value; };
    if ((el = document.getElementById('f-email'))) el.oninput = function (e) { state.setupEmail = e.target.value; };
    if ((el = document.getElementById('photo-pick'))) el.onclick = function () { var f = document.getElementById('f-photo'); if (f) f.click(); };
    if ((el = document.getElementById('photo-clear'))) el.onclick = function () { state.setupPhoto = ''; render(); };
    if ((el = document.getElementById('f-photo'))) el.onchange = function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var fr = new FileReader();
      fr.onload = function () {
        var im = new Image();
        im.onload = function () {
          var sc = Math.min(1, 160 / Math.max(im.width || 160, im.height || 160));
          var cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round(im.width * sc)); cv.height = Math.max(1, Math.round(im.height * sc));
          try { cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); } catch (e2) {}
          try { state.setupPhoto = cv.toDataURL('image/jpeg', 0.8); } catch (e2) { state.setupPhoto = String(fr.result || ''); }
          state.err = '';
          render();
        };
        im.onerror = function () { state.err = 'مش قادر أقرا الصورة دي — جرّب صورة تانية.'; render(); };
        im.src = String(fr.result || '');
      };
      fr.onerror = function () { state.err = 'مش قادر أقرا الملف ده.'; render(); };
      fr.readAsDataURL(file);
    };
    if ((el = document.getElementById('f-user'))) el.oninput = function (e) { state.setupPhone = e.target.value; };
    if ((el = document.getElementById('f-pass'))) el.oninput = function (e) { state.setupPass = e.target.value; };
    if ((el = document.getElementById('f-pass2'))) el.oninput = function (e) { state.setupPass2 = e.target.value; };
    if ((el = document.getElementById('f-rem'))) el.onchange = function (e) { state.remember = !!e.target.checked; };
    if ((el = document.getElementById('f-lid'))) el.oninput = function (e) { state.loginPhone = e.target.value; };
    if ((el = document.getElementById('f-lpass'))) el.oninput = function (e) { state.loginPass = e.target.value; };
    var s = document.getElementById('do-setup');
    if (s) s.onclick = function () {
      var un = String(state.setupUser || '').trim();
      var u = phone(state.setupPhone), p = state.setupPass, em = String(state.setupEmail || '').trim();
      if (!unameOk(un)) return fail('اسم المستخدم لازم 3 حروف على الأقل، حروف أو أرقام أو _ . من غير مسافات');
      if (users().some(function (x) { return String(x.username || '').toLowerCase() === un.toLowerCase(); })) return fail('اسم المستخدم ده متاخد — اختار غيره');
      if (!u) return fail('اكتب رقم تليفون مصري صح (01xxxxxxxxx)');
      if (users().some(function (x) { return x.phone === u; })) return fail('الرقم ده عليه حساب — ادخل بيه');
      if (em && !emailOk(em)) return fail('الإيميل مش مظبوط — صحّحه أو سيب الخانة فاضية');
      if (!passOk(p)) return fail('الباسورد لازم يكون 4 أو 6 أرقام');
      if (p !== state.setupPass2) return fail('الباسورد مش زي بعضه');
      var salt = uid();
      var h = hash(p, salt);
      var user = { id: 'u' + Date.now().toString(36), username: un, name: un, phone: u, email: em, photo: state.setupPhoto || '', salt: salt, hash: h, role: 'owner', createdAt: Date.now() };
      var btn = document.getElementById('do-setup');
      if (btn) { btn.disabled = true; btn.textContent = 'بيتسجل...'; }
      rpc('hs_signup', { p_phone: u, p_name: un, p_salt: salt, p_hash: h }).then(function (res) {
        if (res && res.ok === false && res.error === 'taken') {
          state.err = 'الرقم ده عليه حساب — ادخل بيه';
          render();
          return;
        }
        if (res && res.ok && res.user_id) user.remote = res.user_id;
        saveUsers(users().concat([user]));
        setSession({ userId: user.id }, state.remember);
        state.user = user; state.err = '';
        var moved = migrate();
        var fmoved = fuelMigrate() + adoptLocalTrips();
        render();
        if (user.remote) syncPull().then(function () { render(); });
        if (moved) setTimeout(function () { alert('اتنقل ' + moved + ' حركة من مصاري'); }, 300);
      });
    };
    var ts = document.getElementById('to-setup');
    if (ts) ts.onclick = function () { state.mode = 'setup'; state.err = ''; render(); };
    var tl = document.getElementById('to-login');
    if (tl) tl.onclick = function () { state.mode = 'login'; state.err = ''; render(); };
    var l = document.getElementById('do-login');
    if (l) l.onclick = function () {
      var idv = String(state.loginPhone || '').trim(), p = state.loginPass;
      if (!idv) return fail('اكتب رقم التليفون أو اسم المستخدم أو الإيميل');
      var user = findUser(idv);
      var u = phone(idv);
      if (!user && !u) return fail('مفيش حساب بالاسم ده على الجهاز — لو أول مرة على الجهاز ده ادخل برقم التليفون');
      if (user && !user.stale && hash(p, user.salt) === user.hash) {
        setSession({ userId: user.id }, state.remember);
        state.user = user; state.err = ''; fuelMigrate(); adoptLocalTrips(); render();
        if (user.remote) syncPull().then(function () { render(); });
        return;
      }
      var btn = document.getElementById('do-login');
      if (btn) { btn.disabled = true; btn.textContent = 'بيدخل...'; }
      if (!u) { state.err = 'الباسورد غلط'; render(); return; }
      rpc('hs_salt', { p_phone: u }).then(function (res) {
        if (!res || !res.ok) { state.err = 'الرقم أو الباسورد غلط'; render(); return; }
        var h = hash(p, res.salt);
        return rpc('hs_login', { p_phone: u, p_hash: h }).then(function (r2) {
          if (!r2 || !r2.ok) { state.err = 'الرقم أو الباسورد غلط'; render(); return; }
          var old = users().filter(function (x) { return x.phone === u; })[0];
          var nu = { id: (old && old.id) || ('u' + Date.now().toString(36)), username: (old && old.username) || (phone(idv) ? '' : String(idv).trim().toLowerCase()), name: r2.name || (old && old.name) || u, phone: u, email: (old && old.email) || '', photo: (old && old.photo) || '', salt: res.salt, hash: h, role: 'owner', remote: r2.user_id, createdAt: (old && old.createdAt) || Date.now() };
          saveUsers(users().filter(function (x) { return x.phone !== u; }).concat([nu]));
          setSession({ userId: nu.id }, state.remember);
          state.user = nu; state.err = ''; fuelMigrate(); adoptLocalTrips(); render();
          syncPull().then(function () { render(); });
        });
      });
    };
  }

  function fail(m) { state.err = m; render(); }

  function bindApp() {
    var el;
    document.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { state.tab = b.getAttribute('data-tab'); state.err = ''; render(); }; });
    document.querySelectorAll('[data-go]').forEach(function (b) { b.onclick = function () { state.tab = b.getAttribute('data-go'); state.err = ''; render(); window.scrollTo(0, 0); }; });
    document.querySelectorAll('[data-cat]').forEach(function (b) { b.onclick = function () { var c = b.getAttribute('data-cat'); state.cat = state.cat === c ? '' : c; state.catOpen = true; state.err = ''; render(); }; });
    if ((el = document.getElementById('toggle-cats'))) el.onclick = function () { state.catOpen = !state.catOpen; render(); };
    if ((el = document.getElementById('share'))) el.onclick = function () { shareApp(); };
    if ((el = document.getElementById('menu'))) el.onclick = function (e) { e.stopPropagation(); state.menu = !state.menu; render(); };
    document.querySelectorAll('[data-act]').forEach(function (b) {
      b.onclick = function () {
        var a = b.getAttribute('data-act');
        state.menu = false;
        if (a === 'me') { state.tab = 'me'; state.err = ''; state.profMsg = ''; state.profErr = ''; state.pwMsg = ''; state.pwErr = ''; loadProfile(); render(); window.scrollTo(0, 0); return; }
        if (a === 'share') { render(); shareApp(); return; }
        if (a === 'logout') {
          try { localStorage.removeItem(P + 'session'); sessionStorage.removeItem(P + 'session'); } catch (e) {}
          state.user = null; state.loginPhone = ''; state.loginPass = ''; state.err = ''; render(); return;
        }
      };
    });
    if ((el = document.getElementById('f-pname'))) el.oninput = function (e) { state.profName = e.target.value; };
    if ((el = document.getElementById('f-pemail'))) el.oninput = function (e) { state.profEmail = e.target.value; };
    if ((el = document.getElementById('f-pwcur'))) el.oninput = function (e) { state.pwCur = e.target.value; };
    if ((el = document.getElementById('f-pwnew'))) el.oninput = function (e) { state.pwNew = e.target.value; };
    if ((el = document.getElementById('f-pwnew2'))) el.oninput = function (e) { state.pwNew2 = e.target.value; };
    if ((el = document.getElementById('save-profile'))) el.onclick = saveProfile;
    if ((el = document.getElementById('save-pass'))) el.onclick = savePass;
    document.querySelectorAll('[data-bucket]').forEach(function (b) {
      b.onclick = function () {
        var parts = b.getAttribute('data-bucket').split(':');
        if (parts[0] === 'out') state.bucketOut = parts[1];
        else if (parts[0] === 'debt') state.debtBucket = parts[1];
        else if (parts[0] === 'trfrom') state.trFrom = parts[1];
        else if (parts[0] === 'trto') state.trTo = parts[1];
        else state.bucketIn = parts[1];
        render();
      };
    });
    document.querySelectorAll('[data-dside]').forEach(function (b) { b.onclick = function () { state.debtSide = b.getAttribute('data-dside'); render(); }; });
    document.querySelectorAll('[data-settle]').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-settle');
        var x = debts().filter(function (y) { return y.id === id; })[0];
        if (x) settle(x);
        render();
      };
    });
    if ((el = document.getElementById('nat-test'))) el.onclick = function () { var b = nat(); if (b && b.test) b.test(); };
    if ((el = document.getElementById('nat-settings'))) el.onclick = function () { var b = nat(); if (b && b.settings) b.settings(); };
    if ((el = document.getElementById('nat-exact'))) el.onclick = function () { var b = nat(); if (b && b.ask) b.ask(); };
    if ((el = document.getElementById('enable-push'))) el.onclick = function () {
      var nb2 = nat();
      if (nb2 && nb2.ask) { nb2.ask(); setTimeout(function () { natLast = ''; render(); }, 900); return; }
      if (!pushSupported()) return fail('المتصفح ده مش بيدعم الإشعارات — افتح التطبيق من كروم على أندرويد');
      Notification.requestPermission().then(function (perm) {
        if (perm !== 'granted') { fail(perm === 'denied' ? 'الإشعارات مقفولة للتطبيق ده — افتحها من إعدادات الكروم' : 'لازم توافق على الإشعارات عشان التذكير يشتغل'); return; }
        return navigator.serviceWorker.ready.then(function (reg) {
          return reg.pushManager.getSubscription().then(function (sub) {
            if (sub) return sub;
            return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64(VAPID) });
          });
        }).then(function (sub) { state.pushOn = true; return pushSave(sub); }).then(function (r) {
          if (r && r.ok === false) { state.pushOn = false; fail('مش عارف أسجل التذكير — جرب تاني'); return; }
          state.err = ''; render();
        });
      }).catch(function () { state.pushOn = false; fail('مش عارف أفعل الإشعارات على الجهاز ده'); });
    };
    if ((el = document.getElementById('f-mtext'))) el.oninput = function (e) { state.mText = e.target.value; };
    if ((el = document.getElementById('f-mdate'))) el.onchange = function (e) { state.mDate = e.target.value; };
    if ((el = document.getElementById('f-mlead'))) el.oninput = function (e) { state.mLead = e.target.value; };
    document.querySelectorAll('[data-medit]').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-medit');
        var cur = notes().filter(function (x) { return x.id === id; })[0];
        state.editId = id; state.mText = cur ? cur.text : ''; state.mDate = cur ? cur.date : ''; state.mLead = cur ? String(leadOf(cur)) : '5'; state.err = '';
        render();
      };
    });
    document.querySelectorAll('[data-mdel]').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-mdel');
        state.delId = id; render();
        setTimeout(function () { if (state.delId === id) { state.delId = ''; render(); } }, 5000);
      };
    });
    document.querySelectorAll('[data-mdel-confirm]').forEach(function (b) {
      b.onclick = function () { delNote(b.getAttribute('data-mdel-confirm')); state.delId = ''; if (state.editId) state.editId = ''; render(); };
    });
    if ((el = document.getElementById('cancel-mem'))) el.onclick = function () { state.editId = ''; state.err = ''; render(); };
    if ((el = document.getElementById('add-mem'))) el.onclick = function () {
      var txt = state.mText.trim(), dt = state.mDate || state.day;
      if (!txt) return fail('اكتب اللي عايز تفتكره');
      if (!dt) return fail('اختار التاريخ');
      var lead = state.mLead.trim() === '' ? leadDefault() : num(state.mLead);
      if (!isFinite(lead) || lead < 0 || lead > 60 || Math.round(lead) !== lead) return fail('فكّرني قبلها لازم يكون رقم صحيح من 0 لـ 60 يوم');
      addNote(txt, dt, lead);
      state.mText = ''; state.mDate = ''; state.mLead = '5'; state.err = '';
      render();
    };
    if ((el = document.getElementById('save-mem'))) el.onclick = function () {
      var txt = state.mText.trim(), dt = state.mDate;
      var cur = notes().filter(function (x) { return x.id === state.editId; })[0];
      if (!cur) { state.editId = ''; return render(); }
      if (!txt) return fail('اكتب اللي عايز تفتكره');
      if (!dt) return fail('اختار التاريخ');
      var lead2 = state.mLead.trim() === '' ? leadDefault() : num(state.mLead);
      if (!isFinite(lead2) || lead2 < 0 || lead2 > 60 || Math.round(lead2) !== lead2) return fail('فكّرني قبلها لازم يكون رقم صحيح من 0 لـ 60 يوم');
      updNote(state.editId, txt, dt, lead2);
      state.editId = ''; state.mText = ''; state.mDate = ''; state.mLead = '5'; state.err = '';
      render();
    };
    if ((el = document.getElementById('f-dname'))) el.oninput = function (e) { state.dName = e.target.value; };
    if ((el = document.getElementById('f-dtotal'))) el.oninput = function (e) { state.dTotal = e.target.value; };
    if ((el = document.getElementById('f-dpaid'))) el.oninput = function (e) { state.dPaid = e.target.value; };
    if ((el = document.getElementById('f-ddue'))) el.onchange = function (e) { state.dDue = e.target.value; };
    if ((el = document.getElementById('f-dmonthly'))) el.oninput = function (e) { state.dMonthly = e.target.value; };
    if ((el = document.getElementById('f-dcount'))) el.oninput = function (e) { state.dCount = e.target.value; };
    if ((el = document.getElementById('f-ddom'))) el.oninput = function (e) { state.dDom = e.target.value; };
    if ((el = document.getElementById('f-dlead'))) el.oninput = function (e) { state.dLead = e.target.value; };
    if ((el = document.getElementById('add-debt'))) el.onclick = function () {
      var nm = state.dName.trim(), total = num(state.dTotal), paid = num(state.dPaid);
      if (!nm) return fail('اكتب الاسم أو الجهة');
      if (!(total > 0)) return fail('اكتب المبلغ الكلي');
      if (paid > total) return fail('المدفوع أكبر من الكلي');
      var dom = state.dDom.trim() === '' ? 0 : num(state.dDom);
      if (dom !== 0 && (dom < 1 || dom > 28 || Math.round(dom) !== dom)) return fail('يوم الاستحقاق لازم يكون من 1 لـ 28');
      var lead = state.dLead.trim() === '' ? leadDefault() : num(state.dLead);
      if (!isFinite(lead) || lead < 0 || lead > 60 || Math.round(lead) !== lead) return fail('فكّرني قبلها لازم يكون رقم صحيح من 0 لـ 60 يوم');
      var cnt = state.dCount.trim() === '' ? 0 : num(state.dCount);
      if (cnt !== 0 && (cnt < 1 || Math.round(cnt) !== cnt)) return fail('عدد الأقساط لازم يكون رقم صحيح 1 أو أكتر');
      addDebt({ side: state.debtSide, name: nm, total: total, paid: paid, due: state.dDue || '', monthly: num(state.dMonthly), dom: dom, count: cnt, lead: lead, paidCount: 0, note: '', ts: Date.now() });
      state.dName = ''; state.dTotal = ''; state.dPaid = ''; state.dDue = ''; state.dMonthly = ''; state.dDom = ''; state.dCount = ''; state.dLead = '5'; state.err = '';
      render();
    };
    document.querySelectorAll('[data-view]').forEach(function (b) { b.onclick = function () { state.view = b.getAttribute('data-view'); render(); }; });
    document.querySelectorAll('[data-del]').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-del');
        state.delId = id;
        render();
        setTimeout(function () { if (state.delId === id) { state.delId = ''; render(); } }, 5000);
      };
    });
    document.querySelectorAll('[data-dedit]').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-dedit');
        var x = debts().filter(function (y) { return y.id === id; })[0];
        if (!x) return;
        state.debtEdit = id; state.dErr = ''; state.delId = '';
        state.edName = x.name || '';
        state.edTotal = money(x.total);
        state.edPaid = money(x.paid);
        state.edDue = x.due || '';
        state.edMonthly = num(x.monthly) > 0 ? money(x.monthly) : '';
        state.edCount = num(x.count) > 0 ? String(num(x.count)) : '';
        state.edDom = domOf(x) ? String(domOf(x)) : '';
        state.edLead = String(leadOf(x));
        render();
      };
    });
    function updPrev() { var e2 = document.getElementById('edprev'); if (e2) e2.textContent = money(Math.max(0, num(state.edTotal) - num(state.edPaid))); }
    if ((el = document.getElementById('f-edname'))) el.oninput = function (e) { state.edName = e.target.value; };
    if ((el = document.getElementById('f-edtotal'))) el.oninput = function (e) { state.edTotal = e.target.value; updPrev(); };
    if ((el = document.getElementById('f-edpaid'))) el.oninput = function (e) { state.edPaid = e.target.value; updPrev(); };
    if ((el = document.getElementById('f-eddue'))) el.onchange = function (e) { state.edDue = e.target.value; };
    if ((el = document.getElementById('f-edmonthly'))) el.oninput = function (e) { state.edMonthly = e.target.value; };
    if ((el = document.getElementById('f-edcount'))) el.oninput = function (e) { state.edCount = e.target.value; };
    if ((el = document.getElementById('f-eddom'))) el.oninput = function (e) { state.edDom = e.target.value; };
    if ((el = document.getElementById('f-edlead'))) el.oninput = function (e) { state.edLead = e.target.value; };
    if ((el = document.getElementById('save-debt'))) el.onclick = function () {
      var id = state.debtEdit;
      if (!id) return;
      var nm = String(state.edName || '').trim();
      var total = num(state.edTotal), paid = num(state.edPaid);
      if (!nm) { state.dErr = 'اكتب اسم البند'; render(); return; }
      if (!(total > 0)) { state.dErr = 'اكتب المبلغ الكلي'; render(); return; }
      if (paid < 0) { state.dErr = 'المدفوع مش بالسالب'; render(); return; }
      if (paid > total) { state.dErr = 'المدفوع أكبر من المبلغ الكلي'; render(); return; }
      var dom = String(state.edDom || '').trim() === '' ? 0 : num(state.edDom);
      if (dom && (dom < 1 || dom > 28)) { state.dErr = 'يوم الاستحقاق من 1 لـ 28'; render(); return; }
      var cnt = String(state.edCount || '').trim() === '' ? 0 : num(state.edCount);
      var lead = String(state.edLead || '').trim() === '' ? leadDefault() : num(state.edLead);
      updateDebt(id, { name: nm, total: total, paid: paid, due: state.edDue || '', monthly: num(state.edMonthly), count: cnt, dom: dom, lead: lead });
      state.debtEdit = ''; state.dErr = '';
      render();
    };
    if ((el = document.getElementById('cancel-debt'))) el.onclick = function () { state.debtEdit = ''; state.dErr = ''; render(); };
    document.querySelectorAll('[data-ddel]').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-ddel');
        state.delId = id;
        render();
        setTimeout(function () { if (state.delId === id) { state.delId = ''; render(); } }, 5000);
      };
    });
    document.querySelectorAll('[data-ddel-confirm]').forEach(function (b) {
      b.onclick = function () { delDebt(b.getAttribute('data-ddel-confirm')); state.delId = ''; render(); };
    });
    document.querySelectorAll('[data-del-confirm]').forEach(function (b) {
      b.onclick = function () { del(b.getAttribute('data-del-confirm')); state.delId = ''; render(); };
    });
    if ((el = document.getElementById('logout'))) el.onclick = function () { try { localStorage.removeItem(P + 'session'); sessionStorage.removeItem(P + 'session'); } catch (e) {} state.user = null; state.loginPhone = ''; state.loginPass = ''; state.err = ''; render(); };
    if ((el = document.getElementById('open-tr'))) el.onclick = function () { state.trOpen = !state.trOpen; state.err = ''; render(); };
    if ((el = document.getElementById('f-tramt'))) el.oninput = function (e) { state.trAmount = e.target.value; };
    if ((el = document.getElementById('f-trnote'))) el.oninput = function (e) { state.trNote = e.target.value; };
    if ((el = document.getElementById('f-trday'))) el.onchange = function (e) { state.trDay = e.target.value || today(); render(); };
    if ((el = document.getElementById('do-tr'))) el.onclick = function () {
      var v = num(state.trAmount);
      if (!(v > 0)) return fail('اكتب المبلغ اللي عايز تحوّله');
      if (state.trFrom === state.trTo) return fail('اختار بندين مختلفين — من بند لبند تاني');
      var have = balOf(state.trFrom);
      if (v > have + 1e-9) return fail('مش كفاية في ' + bLabel(state.trFrom) + ' — اللي فيه ' + money(have) + ' ج.م بس');
      var ts = Date.parse(state.trDay + 'T12:00:00'); if (!isFinite(ts)) ts = Date.now();
      pushTr(state.trFrom, state.trTo, v, ts, state.trNote.trim());
      state.trAmount = ''; state.trNote = ''; state.err = '';
      render();
    };
    if ((el = document.getElementById('f-amount'))) el.oninput = function (e) { state.amount = e.target.value; };
    ['cash', 'hand', 'insta'].forEach(function (k) {
      var inp = document.getElementById('f-cnt' + k);
      if (inp) inp.oninput = function (e) { state['cnt' + k] = e.target.value; };
    });
    if ((el = document.getElementById('add-count'))) el.onclick = function () { saveCount(); };
    document.querySelectorAll('[data-cedit]').forEach(function (b) {
      b.onclick = function () {
        var day = b.getAttribute('data-cedit'), rec = countOf(day);
        state.countDay = day; state.err = ''; state.countMsg = '';
        ['cash', 'hand', 'insta'].forEach(function (k) {
          var v = rec ? rec[k] : null;
          state['cnt' + k] = (v === null || v === undefined) ? '' : String(v);
        });
        render();
        try { window.scrollTo(0, 0); } catch (e) {}
      };
    });
    document.querySelectorAll('[data-cskip]').forEach(function (b) {
      b.onclick = function () {
        var day = b.getAttribute('data-cskip');
        skipDay(day);
        if (state.countDay === day) state.countDay = '';
        state.err = ''; state.countMsg = '';
        render();
      };
    });
    if ((el = document.getElementById('count-today'))) el.onclick = function () {
      state.countDay = ''; state.err = ''; state.countMsg = '';
      ['cash', 'hand', 'insta'].forEach(function (k) { state['cnt' + k] = ''; });
      render();
    };
    document.querySelectorAll('[data-cdel]').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-cdel');
        state.delId = id; render();
        setTimeout(function () { if (state.delId === id) { state.delId = ''; render(); } }, 5000);
      };
    });
    document.querySelectorAll('[data-cdel-confirm]').forEach(function (b) {
      b.onclick = function () { delCount(b.getAttribute('data-cdel-confirm')); state.delId = ''; render(); };
    });
    if ((el = document.getElementById('f-note'))) el.oninput = function (e) { state.note = e.target.value; };
    if ((el = document.getElementById('f-inc'))) el.oninput = function (e) { state.incAmount = e.target.value; };
    if ((el = document.getElementById('f-incnote'))) el.oninput = function (e) { state.incNote = e.target.value; };
    if ((el = document.getElementById('f-day'))) el.onchange = function (e) { state.day = e.target.value || today(); render(); };
    if ((el = document.getElementById('add-out'))) el.onclick = function () {
      var v = num(state.amount);
      if (!(v > 0)) return fail('اكتب المبلغ الأول');
      if (state.cat === 'غير ذلك' && !state.note.trim()) return fail('اكتب صرفت في إيه');
      var ts = Date.parse(state.day + 'T12:00:00'); if (!isFinite(ts)) ts = Date.now();
      push({ type: 'out', ts: ts, amount: v, cat: state.cat, bucket: state.bucketOut, note: state.note.trim() });
      state.amount = ''; state.note = ''; state.cat = ''; state.err = '';
      render();
    };
    if ((el = document.getElementById('add-in'))) el.onclick = function () {
      var v = num(state.incAmount);
      if (!(v > 0)) return fail('اكتب مبلغ الداخل');
      var ts = Date.parse(state.day + 'T12:00:00'); if (!isFinite(ts)) ts = Date.now();
      push({ type: 'in', ts: ts, amount: v, cat: 'وارد', bucket: state.bucketIn, note: state.incNote.trim() });
      state.incAmount = ''; state.incNote = ''; state.err = '';
      render();
    };
    // ---- قرآن وأذكار ----
    document.querySelectorAll('[data-qview]').forEach(function (b) {
      b.onclick = function () { state.qview = b.getAttribute('data-qview'); state.qerr = ''; render(); };
    });
    document.querySelectorAll('[data-qback]').forEach(function (b) {
      b.onclick = function () { state.qview = 'root'; render(); };
    });
    document.querySelectorAll('[data-qpage]').forEach(function (b) {
      b.onclick = function () {
        var d = parseInt(b.getAttribute('data-qpage'), 10) || 0;
        state.qpage = Math.min(604, Math.max(1, (Number(state.qpage) || 1) + d));
        rememberPage(state.qpage);
        state.qview = 'read'; render();
      };
    });
    document.querySelectorAll('[data-qsura]').forEach(function (b) {
      b.onclick = function () {
        if (!window.QURAN) return;
        var i = parseInt(b.getAttribute('data-qsura'), 10) || 0;
        state.qpage = pageOfVerse(window.QURAN.sstart[i]);
        rememberPage(state.qpage);
        state.qview = 'read'; render();
      };
    });
    document.querySelectorAll('[data-adh]').forEach(function (b) {
      b.onclick = function () { state.adh = b.getAttribute('data-adh'); state.adhC = {}; state.qview = 'adh'; render(); };
    });
    document.querySelectorAll('[data-adhcount]').forEach(function (b) {
      b.onclick = function () { var k = b.getAttribute('data-adhcount'); state.adhC[k] = (Number(state.adhC[k]) || 0) + 1; render(); };
    });
    if ((el = document.getElementById('qsearch-go'))) {
      var doSearch = function () {
        var box = document.getElementById('qsearch');
        state.qsearch = (box && box.value || '').trim();
        render();
      };
      el.onclick = doSearch;
      var box = document.getElementById('qsearch');
      if (box) box.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); doSearch(); } };
    }
    document.querySelectorAll('[data-qgo]').forEach(function (b) {
      b.onclick = function () {
        var i = parseInt(b.getAttribute('data-qgo'), 10);
        if (!(i >= 0)) return;
        state.qpage = pageOfVerse(i);
        state.qview = 'read';
        rememberPage(state.qpage);
        render();
      };
    });
    document.querySelectorAll('[data-qsec]').forEach(function (b) {
      b.onclick = function () { state.qsec = b.getAttribute('data-qsec'); render(); };
    });
    document.querySelectorAll('[data-lead]').forEach(function (b) {
      b.onclick = function () {
        var p = String(b.getAttribute('data-lead')).split(':');
        var el = document.getElementById('f-' + p[0]);
        if (el) { el.value = p[1]; try { el.dispatchEvent(new Event('input')); } catch (e) {} }
        var box = b.parentNode;
        if (box) box.querySelectorAll('[data-lead]').forEach(function (x) { x.className = 'tab' + (x === b ? ' on' : ''); });
      };
    });
    document.querySelectorAll('[data-nset]').forEach(function (b) {
      b.onchange = function () {
        var d = getData(); d.nset[b.getAttribute('data-nset')] = !!b.checked;
        d.nsetUpd = Date.now();
        setData(d); natSync(true); render();
      };
    });
    document.querySelectorAll('[data-ntime]').forEach(function (b) {
      b.onchange = function () {
        var v = b.value || '';
        if (!/^[0-9][0-9]:[0-9][0-9]$/.test(v)) return;
        var d = getData(); d.nset[b.getAttribute('data-ntime')] = v;
        d.nsetUpd = Date.now();
        setData(d); natSync(true); render();
      };
    });
    document.querySelectorAll('[data-nevery]').forEach(function (b) {
      b.onclick = function () {
        var d = getData(); d.nset.dayEvery = Number(b.getAttribute('data-nevery')) || 2;
        d.nsetUpd = Date.now();
        setData(d); natSync(true); render();
      };
    });
    document.querySelectorAll('[data-wpages]').forEach(function (b) {
      b.onclick = function () {
        var d = getData(); d.wird.pages = Number(b.getAttribute('data-wpages')) || 1;
        d.wirdUpd = Date.now();
        setData(d); natSync(true); render();
      };
    });
    var markRead = function () {
      var d = getData(), w = d.wird;
      if (w.day !== today()) { w.day = today(); w.done = 0; }
      w.pos = Math.min(604, (Number(w.pos) || 1) + 1);
      w.done = (Number(w.done) || 0) + 1;
      d.wirdUpd = Date.now();
      setData(d); natSync(true); render();
    };
    if ((el = document.getElementById('wird-read'))) el.onclick = markRead;
    if ((el = document.getElementById('wird-read2'))) el.onclick = markRead;
    var openWird = function () {
      state.qpage = lastPage();
      state.qview = 'read'; render();
    };
    var openFromHome = function () {
      state.tab = 'qur'; state.qview = 'read'; state.qpage = lastPage(); rememberPage(state.qpage); render();
    };
    var fsave = null;
    var tripNew = document.getElementById('trip-new');
    if (tripNew) tripNew.onclick = newTrip;
    var goSet = document.getElementById('fuel-go-set');
    if (goSet) goSet.onclick = function () {
      state.fuelDraft = JSON.parse(JSON.stringify(getData().fuel || {}));
      state.fuelSaved = false;
      state.fuelPage = 'set';
      render(); window.scrollTo(0, 0);
    };
    var qBtn = document.getElementById('quote-btn');
    if (qBtn) qBtn.onclick = function () {
      state.qMsg = false; state.qErr = '';
      state.fuelPage = 'quote';
      render(); window.scrollTo(0, 0);
    };
    var logBtn = document.getElementById('fuel-go-log');
    if (logBtn) logBtn.onclick = function () {
      state.tDel = '';
      state.fuelPage = 'log';
      logToday();
    };
    [['log-lv-day', 'day'], ['log-lv-month', 'month'], ['log-lv-year', 'year']].forEach(function (p) {
      var b = document.getElementById(p[0]);
      if (b) b.onclick = function () { logSetLevel(p[1]); };
    });
    var logPrev = document.getElementById('log-prev');
    if (logPrev) logPrev.onclick = function () { logShift(-1); };
    var logNext = document.getElementById('log-next');
    if (logNext) logNext.onclick = function () { logShift(1); };
    var logNowBtn = document.getElementById('log-today');
    if (logNowBtn) logNowBtn.onclick = logToday;
    document.querySelectorAll('[data-tdel]').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-tdel');
        state.tDel = id; render();
        setTimeout(function () { if (state.tDel === id) { state.tDel = ''; render(); } }, 5000);
      };
    });
    document.querySelectorAll('[data-tdel-confirm]').forEach(function (b) {
      b.onclick = function () { delTrip(b.getAttribute('data-tdel-confirm')); state.tDel = ''; render(); };
    });
    // نسخ السجل / استيراد السجل
    function bkShow(sel) { var ta = document.getElementById(sel); if (ta) { try { ta.focus(); ta.select(); } catch (e) {} } }
    var bkC = document.getElementById('bk-copy');
    if (bkC) bkC.onclick = function () {
      state.bkText = bkText(false); state.bkMsg = ''; state.bkErr = '';
      var up = (state.user && !state.user.local && state.user.remote);
      if (up) { try { adoptLocalTrips(); } catch (e) {} }
      render(); bkShow('bk-out');
      copyText(state.bkText, function (ok) {
        state.bkMsg = (ok ? 'اتنسخ ✓' : 'النسخ التلقائي مرفوض من المتصفح — النص تحت جاهز، دوس عليه مطوّل وانسخه.')
          + (up ? ' وبيترفع على حسابك عشان تلاقيه في عدادي.' : '');
        render(); bkShow('bk-out');
        if (up) syncCycle().then(function () { render(); });
      });
    };
    var bkCI = document.getElementById('bk-copy-img');
    if (bkCI) bkCI.onclick = function () {
      state.bkText = bkText(true); state.bkMsg = ''; state.bkErr = '';
      render(); bkShow('bk-out');
      copyText(state.bkText, function (ok) {
        state.bkMsg = ok ? 'اتنسخ مع الصور ✓ — النص كبير شوية، استنى ثانية وأنت بتلزقه.' : 'النسخ التلقائي مرفوض — النص تحت جاهز، دوس عليه مطوّل وانسخه.';
        render(); bkShow('bk-out');
      });
    };
    var bkAcc = document.getElementById('bk-account');
    if (bkAcc) bkAcc.onclick = function () {
      state.user = null; state.mode = 'login'; state.err = ''; state.loginPhone = ''; state.loginPass = '';
      render(); window.scrollTo(0, 0);
    };
    var bkO = document.getElementById('bk-open');
    if (bkO) bkO.onclick = function () {
      state.bkOpen = true; state.bkErr = ''; state.bkOk = ''; state.bkMsg = '';
      render(); bkShow('bk-in');
    };
    var bkIn = document.getElementById('bk-in');
    if (bkIn) bkIn.oninput = function (e) { state.bkIn = e.target.value; };
    var bkI = document.getElementById('bk-import');
    if (bkI) bkI.onclick = function () {
      var el = document.getElementById('bk-in');
      var txt = el ? el.value : (state.bkIn || '');
      var r = bkApply(txt);
      state.bkErr = r.ok ? '' : r.msg;
      state.bkOk = r.ok ? r.msg : '';
      if (r.ok) { state.bkIn = ''; state.bkOpen = false; state.bkText = ''; }
      render();
    };
    var backEl = document.getElementById('fuel-back');
    if (backEl) backEl.onclick = function () {
      if (state.fuelPage === 'set') { state.fuelDraft = null; state.fuelSaved = false; }
      state.fuelPage = 'main';
      render(); window.scrollTo(0, 0);
    };
    var saveEl = document.getElementById('fuel-save');
    if (saveEl) saveEl.onclick = function () {
      var d = getData();
      var merged = {};
      [['price', ''], ['kml', ''], ['oilPrice', 1500], ['oilKm', 4000], ['tyrePrice', 0], ['tyreKm', 0], ['maintPrice', 1000], ['maintKm', 1000], ['cleanPrice', 0], ['cleanKm', 0], ['km', ''], ['perKm', ''], ['xKm', ''], ['xUnder', ''], ['xOver', ''], ['odo1', ''], ['odo2', ''], ['odo1Img', ''], ['odo2Img', ''], ['paid', ''], ['paidFor', '']].forEach(function (k) {
        merged[k[0]] = (state.fuelDraft && state.fuelDraft[k[0]] !== undefined) ? state.fuelDraft[k[0]] : ((d.fuel && d.fuel[k[0]] !== undefined) ? d.fuel[k[0]] : k[1]);
      });
      // اللي مكتوب في الخانات على الشاشة هو اللي بيتحفظ — حتى لو الخانة اتفضّت
      [['fprice', 'price'], ['fkml', 'kml'], ['foilprice', 'oilPrice'], ['foilkm', 'oilKm'], ['ftyreprice', 'tyrePrice'], ['ftyrekm', 'tyreKm'], ['fcleanprice', 'cleanPrice'], ['fcleankm', 'cleanKm'], ['fmaintprice', 'maintPrice'], ['fmaintkm', 'maintKm'], ['fxkm', 'xKm'], ['fxunder', 'xUnder'], ['fxover', 'xOver']].forEach(function (k2) {
        var el = document.getElementById('f-' + k2[0]);
        if (el) merged[k2[1]] = el.value;
      });
      d.fuel = merged;
      d.fuelUpd = Date.now();
      setData(d);
      state.fuelDraft = null;
      state.fuelSaved = true;
      state.fuelPage = 'main';
      render(); window.scrollTo(0, 0);
    };
    [['fprice', 'price'], ['fkml', 'kml'], ['foilprice', 'oilPrice'], ['foilkm', 'oilKm'], ['ftyreprice', 'tyrePrice'], ['ftyrekm', 'tyreKm'], ['fcleanprice', 'cleanPrice'], ['fcleankm', 'cleanKm'], ['fmaintprice', 'maintPrice'], ['fmaintkm', 'maintKm'], ['fxunder', 'xUnder'], ['fxover', 'xOver'], ['fkm', 'km'], ['fpaid', 'paid'], ['fpaidfor', 'paidFor']].forEach(function (p) {
      var fe = document.getElementById('f-' + p[0]);
      if (!fe) return;
      fe.oninput = function () {
        var key = p[1], val = fe.value;
        if (key !== 'km' && state.fuelDraft) {
          state.fuelDraft[key] = val;
          var fs = document.getElementById('fcostsum');
          if (fs) fs.innerHTML = fuelSetSummary();
        } else {
          var d = getData();
          if (!d.fuel || typeof d.fuel !== 'object') d.fuel = {};
          d.fuel[key] = val;
          d.fuelUpd = Date.now();
          write(dataKey(state.user.id), d);
          clearTimeout(fsave);
          fsave = setTimeout(function () { var dd = getData(); dd.fuelUpd = Date.now(); setData(dd); }, 900);
        }
        var box = document.getElementById('fuelres');
        if (box) box.innerHTML = fuelResHtml();
      };
    });
    [['fperkm', 'perKm'], ['fxkm', 'xKm'], ['fxunder', 'xUnder'], ['fxover', 'xOver']].forEach(function (p2) {
      var fe = document.getElementById('f-' + p2[0]);
      if (!fe) return;
      fe.oninput = function () {
        var d = getData();
        if (!d.fuel || typeof d.fuel !== 'object') d.fuel = {};
        d.fuel[p2[1]] = fe.value;
        d.fuelUpd = Date.now();
        if (state.fuelDraft) state.fuelDraft[p2[1]] = fe.value;
        write(dataKey(state.user.id), d);
        clearTimeout(fsave);
        fsave = setTimeout(function () { var dd = getData(); dd.fuelUpd = Date.now(); setData(dd); }, 900);
        var fs2 = document.getElementById('fcostsum');
        if (fs2) fs2.innerHTML = fuelSetSummary();
        var box = document.getElementById('fuelres');
        if (box) box.innerHTML = fuelResHtml();
      };
    });
    ['odo1', 'odo2'].forEach(function (id) {
      var el = document.getElementById('f-' + id);
      if (!el) return;
      el.oninput = function () {
        if (id === 'odo1') state.odo1 = el.value; else state.odo2 = el.value;
        var d = getData();
        if (!d.fuel || typeof d.fuel !== 'object') d.fuel = {};
        d.fuel[id] = odoNum(el.value);
        write(dataKey(state.user.id), d);
        clearTimeout(fsave);
        fsave = setTimeout(function () { var dd = getData(); dd.fuelUpd = Date.now(); setData(dd); }, 900);
        odoApply();
      };
    });
    [1, 2].forEach(function (n) {
      var cam = document.getElementById('odo' + n + '-cam');
      var fi = document.getElementById('odo' + n + '-file');
      if (cam && fi) cam.onclick = function () { fi.click(); };
      if (fi) fi.onchange = function () { odoPhoto(n, this.files && this.files[0]); };
      var cl = document.getElementById('odo' + n + '-clear');
      if (cl) cl.onclick = function () {
        if (n === 1) state.odo1Img = ''; else state.odo2Img = '';
        var d = getData();
        if (d.fuel && typeof d.fuel === 'object') {
          if (n === 1) delete d.fuel.odo1Img; else delete d.fuel.odo2Img;
          d.fuelUpd = Date.now();
          setData(d);
        }
        render();
      };
    });
    var qPl = document.getElementById('f-qplace');
    if (qPl) qPl.oninput = function () { state.quotePlace = qPl.value; };
    var qKmEl = document.getElementById('f-qkm');
    if (qKmEl) qKmEl.oninput = function () {
      state.quoteKm = qKmEl.value;
      var pf = document.getElementById('f-qprice');
      if (pf) pf.value = quotePriceText();
    };
    var qSave = document.getElementById('quote-save');
    if (qSave) qSave.onclick = function () { addQuote(); };
    var qImg = document.getElementById('quote-img');
    if (qImg) qImg.onclick = function () { makeQuoteImage(); };
    var qSaveImg = document.getElementById('quote-save-img');
    if (qSaveImg) qSaveImg.onclick = function () { quoteSaveToGallery(); };
    var qDl = document.getElementById('quote-dl');
    if (qDl) qDl.onclick = function () { quoteDownload(); };
    var qbgPick = document.getElementById('qbg-pick');
    if (qbgPick) qbgPick.onclick = function () { var f = document.getElementById('qbg-file'); if (f) f.click(); };
    var qbgFile = document.getElementById('qbg-file');
    if (qbgFile) qbgFile.onchange = function () { setQuoteBgFile(this.files && this.files[0]); };
    var qbgReset = document.getElementById('qbg-reset');
    if (qbgReset) qbgReset.onclick = function () {
      var d = getData(); delete d.quoteBg; d.quoteBgUpd = Date.now(); setData(d);
      state.qErr = ''; state.qNote = 'رجعت الخلفية الأصلية.'; render();
    };
    var qCancel = document.getElementById('quote-edit-cancel');
    if (qCancel) qCancel.onclick = function () { quoteReset(); quoteFeedback(); };
    var qBulkOpen = document.getElementById('quote-bulk-open');
    if (qBulkOpen) qBulkOpen.onclick = function () { state.qBulkOpen = !state.qBulkOpen; state.qBulkRows = null; quoteFeedback(); };
    var qBulkText = document.getElementById('quote-bulk-text');
    if (qBulkText) qBulkText.oninput = function () {
      state.qBulkText = qBulkText.value;
      state.qBulkRows = null;
      var review = document.getElementById('quote-bulk-review');
      if (review) review.hidden = true;
    };
    var qPreview = document.getElementById('quote-bulk-preview');
    if (qPreview) qPreview.onclick = function () { var p = quoteImportParse(state.qBulkText); state.qBulkRows = p.rows || null; quoteFeedback(p.err); };
    var qCommit = document.getElementById('quote-bulk-save');
    if (qCommit) qCommit.onclick = quoteImportCommit;
    document.querySelectorAll('[data-qedit]').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-qedit'), item = getData().quotes.find(function (t) { return t.id === id; });
        if (!item) return;
        state.qEdit = id; state.qDel = ''; state.quotePlace = item.place; state.quoteKm = String(item.km);
        quoteFeedback(); window.scrollTo(0, 0);
        var input = document.getElementById('f-qplace'); if (input) input.focus();
      };
    });
    document.querySelectorAll('[data-qdel]').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-qdel');
        state.qDel = id; render();
        setTimeout(function () { if (state.qDel === id) { state.qDel = ''; render(); } }, 5000);
      };
    });
    document.querySelectorAll('[data-qdel-confirm]').forEach(function (b) {
      b.onclick = function () { delQuote(b.getAttribute('data-qdel-confirm')); };
    });
    if ((el = document.getElementById('home-wird'))) el.onclick = openFromHome;
    if ((el = document.getElementById('home-wird-page'))) el.onclick = openFromHome;
    if ((el = document.getElementById('home-wird-open'))) el.onclick = openFromHome;
    if ((el = document.getElementById('wird-open'))) el.onclick = openWird;
    if ((el = document.getElementById('wird-open2'))) el.onclick = openWird;
    if ((el = document.getElementById('qgoto-go'))) el.onclick = function () {
      var v = parseInt((document.getElementById('qgoto') || {}).value, 10);
      if (!(v >= 1 && v <= 604)) return;
      state.qpage = v; state.qview = 'read'; render(); rememberPage(v);
    };
  }

  function appUrl() {
    if (/^https?:/.test(location.protocol)) return location.origin + location.pathname;
    return 'https://yarahapip281.github.io/hisabi/fuel/';
  }

  function shareApp() {
    var url = appUrl();
    var text = 'تسعيرة — برنامج حساب تسعيرة المشاوير. افتحه من الرابط ده:';
    if (navigator.share) {
      try {
        navigator.share({ title: 'تسعيرة', text: text, url: url }).catch(function () {});
        return;
      } catch (e) {}
    }
    copyText(url + '\n' + text);
  }

  function copyText(txt) {
    var done = function () {
      state.shareMsg = 'الرابط اتنسخ — ابعته لأي حد على واتساب أو غيره';
      render();
      setTimeout(function () { if (state.shareMsg) { state.shareMsg = ''; render(); } }, 4000);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done, function () { legacyCopy(txt, done); });
      return;
    }
    legacyCopy(txt, done);
  }

  function legacyCopy(txt, done) {
    try {
      var ta = document.createElement('textarea');
      ta.value = txt;
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      done();
    } catch (e) {
      alert(txt);
    }
  }

  function boot() {
    // حساب واحد للبرنامجين: نفس نظام حسابات «حسابي» (Supabase) — والبيانات على الجهاز كمان
    // الموقع بيفضل شغال من غير دخول زي الأول (سجلّه مايتغيّرش)، والتطبيق هو اللي بيطلب دخول.
    var isApp = (location.protocol === 'file:' || /androidplatform/.test(String(location.host || '')));
    var s = session();
    var u = null;
    if (s) u = users().filter(function (x) { return x.id === s.userId; })[0] || null;
    if (!u && !isApp) u = { id: 'tas3ira', name: APPNAME, local: true };
    state.user = u || null;
    state.tab = 'fuel';
    state.remember = true;
    if (state.user) { try { fuelMigrate(); } catch (e) {} try { adoptLocalTrips(); } catch (e) {} }
    render();
    if (state.user && !state.user.local && state.user.remote) { try { syncPush(); } catch (e) {} }
    if (state.user && state.user.remote) syncPull().then(function () { render(); });
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
  }
  boot();
})();

;(function(){
  var EYE='\u{1F441}\u{FE0F}', HIDE='\u{1F648}';
  function add(inp){
    if(inp.__eye) return; inp.__eye=1;
    var par=inp.parentNode; if(!par) return;
    try{ if(getComputedStyle(par).position==='static') par.style.position='relative'; }catch(e){}
    var b=document.createElement('button');
    b.type='button'; b.textContent=EYE; b.setAttribute('aria-label','إظهار الباسورد');
    b.style.cssText='position:absolute;left:6px;top:50%;transform:translateY(-50%);background:transparent;border:0;padding:2px 4px;font-size:17px;line-height:1;cursor:pointer;z-index:3;opacity:.75';
    b.addEventListener('click',function(ev){
      ev.preventDefault(); ev.stopPropagation();
      var shown = inp.type==='text';
      inp.type = shown ? 'password' : 'text';
      b.textContent = shown ? EYE : HIDE;
      b.setAttribute('aria-label', shown ? 'إظهار الباسورد' : 'إخفاء الباسورد');
      if(!shown){ clearTimeout(inp.__t); inp.__t=setTimeout(function(){ try{ inp.type='password'; b.textContent=EYE; }catch(e){} }, 15000); }
    });
    par.appendChild(b);
  }
  function scan(){ var l=document.querySelectorAll('input[type=password]'); for(var i=0;i<l.length;i++){ if(!l[i].__eye) add(l[i]); } }
  var iv=setInterval(scan,600);
  document.addEventListener('DOMContentLoaded',scan);
  document.addEventListener('click',function(){setTimeout(scan,50);},true);
  scan();
  setTimeout(function(){clearInterval(iv);},600000);
})();
