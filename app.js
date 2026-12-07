(function () {
  'use strict';
  var P = 'hisabi:';
  var CATS = ['سيارة', 'أكل', 'كافية', 'ملابس', 'تليفون', 'شحن رصيد', 'غير ذلك'];
  var BUCKETS = [['cash', 'كاش'], ['hand', 'نقدي'], ['insta', 'انستا']];
  var root = document.getElementById('root');
  var state = { user: null, tab: 'out', cat: '', amount: '', note: '', bucketOut: 'cash', bucketIn: 'cash', incAmount: '', incNote: '', day: today(), view: 'day', msg: '', err: '', delId: '', screen: 'auto', setupName: '', setupPhone: '', setupPass: '', setupPass2: '', remember: true, loginPhone: '', loginPass: '' };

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
  function getData() { var d = read(dataKey(state.user.id), null); if (!d || typeof d !== 'object') d = { items: [], tomb: {} }; if (!Array.isArray(d.items)) d.items = []; if (!d.tomb || typeof d.tomb !== 'object') d.tomb = {}; return d; }
  function setData(d) { write(dataKey(state.user.id), d); if (typeof syncPush === 'function') syncPush(); }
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
  function mergeState(a, b) {
    var out = { items: [], tomb: {} }, seen = {};
    [b, a].forEach(function (st) {
      if (!st || typeof st !== 'object') return;
      (Array.isArray(st.items) ? st.items : []).forEach(function (x) {
        if (!x || !x.id || seen[x.id]) return;
        seen[x.id] = 1; out.items.push(x);
      });
      Object.keys(st.tomb || {}).forEach(function (k) { out.tomb[k] = Math.max(out.tomb[k] || 0, st.tomb[k] || 0); });
    });
    out.items = out.items.filter(function (x) { return !(out.tomb[x.id] && out.tomb[x.id] >= (x.upd || 0)); });
    out.items.sort(function (x, y) { return (y.ts || 0) - (x.ts || 0); });
    return out;
  }
  var pushTimer = null;
  function syncPush() {
    if (!state.user || !state.user.remote) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(function () {
      rpc('hs_push', { p_user_id: state.user.remote, p_hash: state.user.hash, p_data: getData() });
    }, 1200);
  }
  function syncPull() {
    if (!state.user || !state.user.remote) return Promise.resolve(0);
    return rpc('hs_pull', { p_user_id: state.user.remote, p_hash: state.user.hash }).then(function (res) {
      if (!res || !res.ok) return 0;
      var merged = mergeState(getData(), res.data);
      setData(merged);
      return merged.items.length;
    });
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
    var setup = us.length === 0 && state.mode !== 'login';
    if (setup) {
      return '<div class="wrap"><h1>حسابي</h1><div class="card"><h2>أول مرة — اعمل حسابك</h2>' +
        field('رقم التليفون', 'user', state.setupPhone, '01xxxxxxxxx', 'tel', 'tel') +
        field('الاسم (اختياري)', 'name', state.setupName, 'اسمك') +
        field('الباسورد (4 أو 6 أرقام)', 'pass', state.setupPass, '4 أو 6', 'tel', 'numeric') +
        field('تأكيد الباسورد', 'pass2', state.setupPass2, 'اكتب الباسورد تاني', 'password', 'numeric') +
        (state.err ? '<p class="err">' + esc(state.err) + '</p>' : '') +
        rememberBox() +
        '<button class="btn" id="do-setup">اعمل الحساب</button>' +
        '<p class="fine">كل حساب بيشوف بياناته هو بس — مفيش حد بيشوف بيانات حد.</p>' +
        '<button class="tiny" id="to-login" style="width:100%;margin-top:8px">عندي حساب بالفعل</button></div></div>';
    }
    return '<div class="wrap"><h1>حسابي</h1><div class="card"><h2>تسجيل الدخول</h2>' +
      field('رقم التليفون', 'luser', state.loginPhone, '01xxxxxxxxx', 'tel', 'tel') +
      field('الباسورد', 'lpass', state.loginPass, '4 أو 6', 'password', 'numeric') +
      (state.err ? '<p class="err">' + esc(state.err) + '</p>' : '') +
      rememberBox() +
      '<button class="btn" id="do-login">دخول</button>' +
      '<button class="tiny" id="to-setup" style="width:100%;margin-top:8px">مستخدم جديد</button>' + '</div></div>';
  }

  function rememberBox() {
    return '<label class="rem"><input id="f-rem" type="checkbox"' + (state.remember ? ' checked' : '') + '><span>افتكرني على التليفون ده</span></label>';
  }

  function field(label, id, val, ph, type, mode) {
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
    if ((el = document.getElementById('f-user'))) el.oninput = function (e) { state.setupPhone = e.target.value; };
    if ((el = document.getElementById('f-pass'))) el.oninput = function (e) { state.setupPass = e.target.value; };
    if ((el = document.getElementById('f-pass2'))) el.oninput = function (e) { state.setupPass2 = e.target.value; };
    if ((el = document.getElementById('f-rem'))) el.onchange = function (e) { state.remember = !!e.target.checked; };
    if ((el = document.getElementById('f-luser'))) el.oninput = function (e) { state.loginPhone = e.target.value; };
    if ((el = document.getElementById('f-lpass'))) el.oninput = function (e) { state.loginPass = e.target.value; };
    var s = document.getElementById('do-setup');
    if (s) s.onclick = function () {
      var name = state.setupName.trim(), u = phone(state.setupPhone), p = state.setupPass;
      if (!u) return fail('اكتب رقم تليفون مصري صح (01xxxxxxxxx)');
      if (users().some(function (x) { return x.phone === u; })) return fail('الرقم ده عليه حساب — ادخل بيه');
      if (!passOk(p)) return fail('الباسورد لازم يكون 4 أو 6 أرقام');
      if (p !== state.setupPass2) return fail('الباسورد مش زي بعضه');
      var salt = uid();
      var h = hash(p, salt);
      var user = { id: 'u' + Date.now().toString(36), name: name || u, phone: u, salt: salt, hash: h, role: 'owner', createdAt: Date.now() };
      var btn = document.getElementById('do-setup');
      if (btn) { btn.disabled = true; btn.textContent = 'بيتسجل...'; }
      rpc('hs_signup', { p_phone: u, p_name: name, p_salt: salt, p_hash: h }).then(function (res) {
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
      var u = phone(state.loginPhone), p = state.loginPass;
      if (!u) return fail('اكتب رقم تليفون مصري صح (01xxxxxxxxx)');
      var user = users().filter(function (x) { return x.phone === u; })[0];
      if (user && hash(p, user.salt) === user.hash) {
        setSession({ userId: user.id }, state.remember);
        state.user = user; state.err = ''; render();
        if (user.remote) syncPull().then(function () { render(); });
        return;
      }
      var btn = document.getElementById('do-login');
      if (btn) { btn.disabled = true; btn.textContent = 'بيدخل...'; }
      rpc('hs_salt', { p_phone: u }).then(function (res) {
        if (!res || !res.ok) { state.err = 'الرقم أو الباسورد غلط'; render(); return; }
        var h = hash(p, res.salt);
        return rpc('hs_login', { p_phone: u, p_hash: h }).then(function (r2) {
          if (!r2 || !r2.ok) { state.err = 'الرقم أو الباسورد غلط'; render(); return; }
          var nu = { id: 'u' + Date.now().toString(36), name: r2.name || u, phone: u, salt: res.salt, hash: h, role: 'owner', remote: r2.user_id, createdAt: Date.now() };
          saveUsers(users().concat([nu]));
          setSession({ userId: nu.id }, state.remember);
          state.user = nu; state.err = ''; render();
          syncPull().then(function () { render(); });
        });
      });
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
    if ((el = document.getElementById('logout'))) el.onclick = function () { try { localStorage.removeItem(P + 'session'); sessionStorage.removeItem(P + 'session'); } catch (e) {} state.user = null; state.loginPhone = ''; state.loginPass = ''; state.err = ''; render(); };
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
    state.remember = read('remember', true);
    var s = session();
    var us = users();
    if (s && s.userId) {
      var u = us.filter(function (x) { return x.id === s.userId; })[0];
      if (u) state.user = u;
    }
    render();
    if (state.user && state.user.remote) syncPull().then(function () { render(); });
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
  }
  boot();
})();
