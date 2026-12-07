(function () {
  'use strict';
  var P = 'hisabi:';
  var CATS = ['سيارة', 'أكل', 'كافية', 'ملابس', 'تليفون', 'شحن رصيد', 'غير ذلك'];
  var BUCKETS = [['cash', 'كاش'], ['hand', 'نقدي'], ['insta', 'انستا']];
  var root = document.getElementById('root');
  var state = { user: null, tab: 'out', cat: '', amount: '', note: '', bucketOut: 'cash', bucketIn: 'cash', incAmount: '', incNote: '', day: today(), view: 'day', msg: '', err: '', delId: '', screen: 'auto', setupName: '', setupUser: '', setupPass: '', loginUser: '', loginPass: '' };

  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function read(k, d) { try { var v = localStorage.getItem(P + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) {} }
  function num(v) { var x = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(x) ? x : 0; }
  function money(n) { return num(n).toFixed(2); }
  function dn(ts) { var d = new Date(ts); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function uid() { return 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  // ---- accounts (own, separate from مشاويري) ----
  function users() { return read('users', []); }
  function saveUsers(u) { write('users', u); }
  function hash(pass, salt) { return btoa(unescape(encodeURIComponent(salt + '::' + pass + '::hisabi'))).replace(/=+$/, ''); }
  function session() { return read('session', null); }
  function setSession(v) { write('session', v); }
  function passOk(p) { var s = String(p || ''); return s.length === 4 || s.length === 6; }

  // ---- data ----
  function dataKey(id) { return 'u:' + id + ':money'; }
  function getData() { var d = read(dataKey(state.user.id), null); if (!d || typeof d !== 'object') d = { items: [], tomb: {} }; if (!Array.isArray(d.items)) d.items = []; if (!d.tomb || typeof d.tomb !== 'object') d.tomb = {}; return d; }
  function setData(d) { write(dataKey(state.user.id), d); }
  function items() { return getData().items; }
  function typ(x) { return x && x.type === 'in' ? 'in' : 'out'; }
  function bkey(x) { return x && (x.bucket === 'hand' || x.bucket === 'insta') ? x.bucket : 'cash'; }
  function bLabel(k) { return k === 'hand' ? 'نقدي' : k === 'insta' ? 'انستا' : 'كاش'; }
  function tot(a) { return a.reduce(function (t, x) { return t + num(x.amount); }, 0); }
  function ins() { return items().filter(function (x) { return typ(x) === 'in'; }); }
  function outs() { return items().filter(function (x) { return typ(x) === 'out'; }); }
  function balOf(k) { return tot(ins().filter(function (x) { return bkey(x) === k; })) - tot(outs().filter(function (x) { return bkey(x) === k; })); }
  function balTotal() { return balOf('cash') + balOf('hand') + balOf('insta'); }
  function push(row) {
    var d = getData();
    d.items.unshift(Object.assign({ id: uid(), ts: Date.now(), upd: Date.now() }, row));
    setData(d);
  }
  function del(id) {
    var d = getData();
    d.items = d.items.filter(function (x) { return x.id !== id; });
    d.tomb[id] = Date.now();
    setData(d);
  }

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
      if (typ(x) === 'in') row.bucket = x.bucket || 'cash';
      else row.bucket = x.bucket || 'cash';
      d.items.push(row); have[x.id] = 1; added++;
    });
    d.items.sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    setData(d);
    write('migrated', { at: Date.now(), from: 'mashaweeri', added: added });
    return added;
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }

  // ---- rendering ----
  function render() {
    if (!state.user) { root.innerHTML = authView(); bindAuth(); return; }
    root.innerHTML = appView(); bindApp();
  }

  function authView() {
    var us = users();
    var setup = us.length === 0;
    if (setup) {
      return '<div class="wrap"><h1>حسابي</h1><div class="card"><h2>أول مرة — اعمل حسابك</h2>' +
        field('الاسم', 'name', state.setupName, 'اسمك') +
        field('اليوزر (إنجليزي أو أرقام)', 'user', state.setupUser, 'مثال: osama') +
        field('الباسورد (4 أو 6 حروف/أرقام)', 'pass', state.setupPass, '4 أو 6') +
        (state.err ? '<p class="err">' + esc(state.err) + '</p>' : '') +
        '<button class="btn" id="do-setup">اعمل الحساب</button>' +
        '<p class="fine">بعد كده مفيش حد يعمل حساب غيرك.</p></div></div>';
    }
    return '<div class="wrap"><h1>حسابي</h1><div class="card"><h2>تسجيل الدخول</h2>' +
      field('اليوزر', 'luser', state.loginUser, 'اليوزر') +
      field('الباسورد', 'lpass', state.loginPass, 'الباسورد', 'password') +
      (state.err ? '<p class="err">' + esc(state.err) + '</p>' : '') +
      '<button class="btn" id="do-login">دخول</button></div></div>';
  }

  function field(label, id, val, ph, type) {
    return '<label class="field"><span>' + esc(label) + '</span><input id="f-' + id + '" type="' + (type || 'text') + '" value="' + esc(val) + '" placeholder="' + esc(ph || '') + '"></label>';
  }

  function appView() {
    var tabs = [['out', 'الخارج'], ['bal', 'الرصيد'], ['in', 'الوارد'], ['log', 'السجل']];
    var head = '<div class="wrap"><div class="top"><h1>حسابي</h1><button class="out" id="logout">خروج</button></div>' +
      '<div class="tabs">' + tabs.map(function (t) { return '<button class="tab' + (state.tab === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>';
    return head + body() + '</div>';
  }

  function body() {
    if (state.tab === 'out') return outView();
    if (state.tab === 'bal') return balView();
    if (state.tab === 'in') return inView();
    return logView();
  }

  function bucketPick(id, val) {
    return '<p class="ttl" style="font-size:14px;margin:10px 0 0;color:#0f6b3d">' + (id === 'out' ? 'مصروفة من' : 'داخلة في') + '</p><div class="buckets">' +
      BUCKETS.map(function (b) { return '<button class="tab' + (val === b[0] ? ' on' : '') + '" data-bucket="' + id + ':' + b[0] + '">' + b[1] + '</button>'; }).join('') + '</div>';
  }

  function outView() {
    var daySum = tot(items().filter(function (x) { return dn(x.ts) === state.day && typ(x) === 'out'; }));
    var html = '<div class="card"><h2>الخارج</h2><div class="cats">' +
      CATS.map(function (c) { return '<button class="cat' + (state.cat === c ? ' on' : '') + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div>';
    if (state.cat) {
      html += '<div class="box"><p class="ttl">' + esc(state.cat) + '</p>' +
        field('المبلغ', 'amount', state.amount, '0') + bucketPick('out', state.bucketOut) +
        field(state.cat === 'غير ذلك' ? 'صرفت في إيه' : 'ملاحظة (اختياري)', 'note', state.note, state.cat === 'غير ذلك' ? 'مثال: حاجة للبيت' : 'اختياري') +
        (state.err ? '<p class="err">' + esc(state.err) + '</p>' : '') +
        '<button class="btn" id="add-out">سجل الصرف</button></div>';
    }
    html += '<p class="fine">صرفت في ' + esc(state.day) + ': ' + money(daySum) + ' ج.م</p></div>';
    return html;
  }

  function balView() {
    var rows = [['insta', 'انستا'], ['cash', 'كاش'], ['hand', 'نقدي']];
    return '<div class="card"><h2>الرصيد</h2><p class="intro">انت معاك</p>' +
      rows.map(function (r) { return '<div class="balrow"><span>' + r[1] + '</span><b>' + money(balOf(r[0])) + ' ج.م</b></div>'; }).join('') +
      '<p class="total">الإجمالي: ' + money(balTotal()) + ' ج.م</p></div>';
  }

  function inView() {
    var list = ins();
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
      '<p class="fine">' + esc(key) + '</p>' +
      '<p class="fine">الوارد: ' + money(si) + ' ج.م · الخارج: ' + money(so) + ' ج.م · الفرق: ' + money(si - so) + ' ج.م</p>' +
      (shown.length ? shown.map(rowHtml).join('') : '<p class="fine">مفيش حركة في الفترة دي</p>') + '</div>';
  }

  function rowHtml(x) {
    var isIn = typ(x) === 'in';
    var label = (isIn ? 'وارد' : (x.cat || 'خارج')) + (x.note ? ' — ' + x.note : '') + ' · ' + dn(x.ts).slice(5) + ' · ' + bLabel(bkey(x));
    var ctrl = state.delId === x.id
      ? '<button class="tiny rowdel" data-del-confirm="' + esc(x.id) + '">تأكيد الحذف</button>'
      : '<button class="tiny" data-del="' + esc(x.id) + '" aria-label="حذف">🗑️</button>';
    return '<div class="row"><span class="rl' + (isIn ? ' in' : '') + '">' + esc(label) + '</span><b class="amt' + (isIn ? ' in' : '') + '">' + (isIn ? '+' : '-') + money(x.amount) + ' ج.م</b>' + ctrl + '</div>';
  }

  // ---- events ----
  function bindAuth() {
    var el;
    if ((el = document.getElementById('f-name'))) el.oninput = function (e) { state.setupName = e.target.value; };
    if ((el = document.getElementById('f-user'))) el.oninput = function (e) { state.setupUser = e.target.value; };
    if ((el = document.getElementById('f-pass'))) el.oninput = function (e) { state.setupPass = e.target.value; };
    if ((el = document.getElementById('f-luser'))) el.oninput = function (e) { state.loginUser = e.target.value; };
    if ((el = document.getElementById('f-lpass'))) el.oninput = function (e) { state.loginPass = e.target.value; };
    var s = document.getElementById('do-setup');
    if (s) s.onclick = function () {
      var name = state.setupName.trim(), u = state.setupUser.trim().toLowerCase().replace(/[^a-z0-9_.]/g, ''), p = state.setupPass;
      if (!name) return fail('اكتب اسمك');
      if (u.length < 3) return fail('اليوزر 3 حروف إنجليزي أو أرقام على الأقل');
      if (users().some(function (x) { return x.username === u; })) return fail('اليوزر ده مستخدم');
      if (!passOk(p)) return fail('الباسورد لازم يكون 4 أو 6 (حروف أو أرقام)');
      var salt = uid();
      var user = { id: 'u' + Date.now().toString(36), name: name, username: u, salt: salt, hash: hash(p, salt), role: 'owner', createdAt: Date.now() };
      saveUsers([user]);
      setSession({ userId: user.id });
      state.user = user; state.err = '';
      var moved = migrate();
      render();
      if (moved) setTimeout(function () { alert('اتنقل ' + moved + ' حركة من مصاري'); }, 300);
    };
    var l = document.getElementById('do-login');
    if (l) l.onclick = function () {
      var u = state.loginUser.trim().toLowerCase(), p = state.loginPass;
      var user = users().filter(function (x) { return x.username === u; })[0];
      if (!user || hash(p, user.salt) !== user.hash) return fail('اليوزر أو الباسورد غلط');
      setSession({ userId: user.id });
      state.user = user; state.err = ''; render();
    };
  }

  function fail(m) { state.err = m; render(); }

  function bindApp() {
    var el;
    document.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { state.tab = b.getAttribute('data-tab'); state.err = ''; render(); }; });
    document.querySelectorAll('[data-cat]').forEach(function (b) { b.onclick = function () { var c = b.getAttribute('data-cat'); state.cat = state.cat === c ? '' : c; state.err = ''; render(); }; });
    document.querySelectorAll('[data-bucket]').forEach(function (b) {
      b.onclick = function () {
        var parts = b.getAttribute('data-bucket').split(':');
        if (parts[0] === 'out') state.bucketOut = parts[1]; else state.bucketIn = parts[1];
        render();
      };
    });
    document.querySelectorAll('[data-view]').forEach(function (b) { b.onclick = function () { state.view = b.getAttribute('data-view'); render(); }; });
    document.querySelectorAll('[data-del]').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-del');
        state.delId = id;
        render();
        setTimeout(function () { if (state.delId === id) { state.delId = ''; render(); } }, 5000);
      };
    });
    document.querySelectorAll('[data-del-confirm]').forEach(function (b) {
      b.onclick = function () { del(b.getAttribute('data-del-confirm')); state.delId = ''; render(); };
    });
    if ((el = document.getElementById('logout'))) el.onclick = function () { setSession(null); state.user = null; state.loginUser = ''; state.loginPass = ''; state.err = ''; render(); };
    if ((el = document.getElementById('f-amount'))) el.oninput = function (e) { state.amount = e.target.value; };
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
  }

  function boot() {
    var s = session();
    var us = users();
    if (s && s.userId) {
      var u = us.filter(function (x) { return x.id === s.userId; })[0];
      if (u) state.user = u;
    }
    render();
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
  }
  boot();
})();
