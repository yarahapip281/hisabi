import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const webpush = require('web-push');

const SB = process.env.SUPABASE_URL || 'https://fmamnoxechwaefacbzjr.supabase.co';
const ANON = 'sb_publishable_96j6eB6tf8nUp5TJMBTuMg_5xdCWPzR';
const TOKEN = process.env.PUSH_TOKEN || '';
const VPUB = process.env.VAPID_PUBLIC_KEY || '';
const VPRIV = process.env.VAPID_PRIVATE_KEY || '';
const SUBJ = process.env.VAPID_SUBJECT || 'mailto:hisabi@users.noreply.github.com';
const DRY = process.argv.includes('--dry');
const DAY = 86400000;

if (!TOKEN || !VPUB || !VPRIV) {
  console.error('missing env: PUSH_TOKEN / VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY');
  process.exit(1);
}
webpush.setVapidDetails(SUBJ, VPUB, VPRIV);

async function rpc(name, body) {
  const r = await fetch(SB + '/rest/v1/rpc/' + name, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: ANON, Authorization: 'Bearer ' + ANON },
    body: JSON.stringify(body || {})
  });
  if (!r.ok) throw new Error('rpc ' + name + ' http ' + r.status);
  return r.json();
}

function todayISO() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
function parseISO(s) { const p = String(s).split('-').map(Number); return Date.UTC(p[0], p[1] - 1, p[2]); }
function isoOf(ms) { return new Date(ms).toISOString().slice(0, 10); }
function addMonths(ms, n, dom) {
  const d = new Date(ms), y = d.getUTCFullYear(), m = d.getUTCMonth() + n;
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const day = Math.min(dom || d.getUTCDate(), last);
  return Date.UTC(y, m, day);
}
function domOf(x) { const n = Number(x.dom); return n >= 1 && n <= 28 ? n : 0; }
function nextDue(x, todayISOStr) {
  const dom = domOf(x), t = parseISO(todayISOStr);
  let base = x.due ? parseISO(x.due) : NaN;
  if (!isFinite(base)) {
    if (!dom) return null;
    const td = new Date(t);
    base = Date.UTC(td.getUTCFullYear(), td.getUTCMonth(), dom);
  }
  let guard = 0;
  while (base < t && guard++ < 400) base = addMonths(base, 1, dom);
  return base;
}
function fmt(n) { const x = Number(n) || 0; return Number.isInteger(x) ? String(x) : x.toFixed(2); }

const res = await rpc('hs_due', { p_token: TOKEN });
if (!res || !res.ok) { console.error('hs_due refused'); process.exit(1); }

const today = todayISO();
const subsByUser = new Map();
for (const s of res.subs || []) {
  if (!subsByUser.has(s.user_id)) subsByUser.set(s.user_id, []);
  subsByUser.get(s.user_id).push(s);
}

let sent = 0, skipped = 0, dead = 0, candidates = 0;
for (const st of res.states || []) {
  const subs = subsByUser.get(st.user_id) || [];
  if (!subs.length) continue;
  const debts = (st.data && st.data.debts) || [];
  for (const d of debts) {
    const rem = Math.max(0, (Number(d.total) || 0) - (Number(d.paid) || 0));
    const monthly = Number(d.monthly) || 0;
    if (!(rem > 0) || !(monthly > 0)) continue;
    const dueMs = nextDue(d, today);
    if (dueMs === null) continue;
    const days = Math.round((dueMs - parseISO(today)) / DAY);
    if (days !== 5 && days !== 0) continue;
    const dueISO = isoOf(dueMs);
    const dom = domOf(d) || new Date(dueMs).getUTCDate();
    const amount = Math.min(monthly, rem);
    const body = d.side === 'them'
      ? 'ليك قسط عند ' + d.name + ' — ' + fmt(amount) + ' ج.م — يوم ' + dom
      : 'عليك قسط ' + d.name + ' — ' + fmt(amount) + ' ج.م — يوم ' + dom;
    candidates++;
    if (DRY) { console.log('WOULD SEND', st.user_id, d.id, dueISO, '|', body); continue; }
    const fresh = await rpc('hs_sent', { p_token: TOKEN, p_user_id: st.user_id, p_debt_id: d.id, p_due_date: dueISO });
    if (!fresh || !fresh.ok || !fresh.fresh) { skipped++; continue; }
    for (const sub of subs) {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify({ title: 'حسابي', body, tag: 'due-' + d.id, url: './' })
        );
        sent++;
      } catch (e) {
        const code = e && e.statusCode;
        if (code === 404 || code === 410) { dead++; await rpc('hs_drop', { p_token: TOKEN, p_endpoint: sub.endpoint }); }
        else console.error('send failed', code, e && e.body ? String(e.body).slice(0, 140) : '');
      }
    }
  }
}
console.log(JSON.stringify({ today, candidates, sent, skipped, dead }));
