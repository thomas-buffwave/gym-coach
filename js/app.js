import * as E from './core/engine.js';
import { EX, setCustom } from './core/exercises.js';
import { stepFor, round1, capKg } from './core/progress.js';
import { readTimer, extendTimer, clock } from './core/timer.js';
import { makeBackup, readFile, fileName, BackupError } from './core/backup.js';
import { makeStore, idbAdapter } from './core/store.js';
import { afterSet, fmt, big } from './core/coach.js';
import * as X from './core/exchange.js';
import { setCoach, coach, named, cleanName, cleanBot, botOk, COACH } from './core/name.js';
import { latestSession } from './core/safety.js';
import { WHERE } from './core/insight.js';
import { isRound, rounds } from './core/round.js';
import { parseLink, ping, flush, fetchNext } from './core/sheet.js';
import { html, $, parseNum, openSheet, closeSheet, toast, dateLong } from './ui/dom.js';
import { blank, STEPS, applyAnswer, onboardingView, toProfile } from './ui/onboarding.js';
import * as V from './ui/views.js';
import { sessionView, noKg, swapSheet, skipSheet, pickSheet, moreSheet, listSheet, leaveSheet, segsOn, dialStep, ruleX, PX } from './ui/session.js';
import * as B from './ui/buu.js';
import { goiBuu } from './ui/goibuu.js';
import * as F from './ui/fx.js';
import { fit } from './ui/art.js';

export const APP_VERSION = '2.14.0';
let safe = null; try { safe = idbAdapter(indexedDB); } catch { /* chế độ riêng tư có thể cấm */ }
const store = makeStore(localStorage, safe);
const loaded = await store.load();
let st = loaded.state ? E.upgrade(loaded.state, Date.now()) : E.freshState(Date.now());
setCustom(st.custom);
const ui = { tab: 'today', view: null, ob: null, draft: null, edit: null, extra: false, say: null, fresh: null, signs: [], ex: null, pt: undefined, wk: undefined, all: false, planDay: null, done: null, pending: null, hasOld: !!store.old(), version: APP_VERSION,
  link: await store.loadLink(), sync: { busy: false, err: null, offline: false }, syncText: '', ck: null, ckMode: 'local', today: null, prepText: '', allEx: false, exOpen: null };
const app = $('#app');
const now = () => Date.now();

function commit(next) {
  st = { ...next, rev: Math.max(st.rev || 0, next.rev || 0) + 1 };
  setCustom(st.custom); syncLine(); queueSync(4000);
  store.save(st).catch(() => toast('Máy hết chỗ lưu. Sếp sao lưu ra tệp ngay nhé.', { act: 'export', label: 'Sao lưu' }));
}
function theme() {
  const t = st.settings.theme, dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  $('meta[name=theme-color]').content = dark ? '#0d0c0b' : '#f1ede4';
}
let lastKey = '';
function render() {
  theme(); F.setFx(st.settings.fx !== false); setCoach(st.settings.coach); syncLine();
  let key, view;
  if (loaded.broken && !st.profile && !ui.ob) { key = 'broken'; view = html`<main class="page"><div class="head"><h1>Sổ bị lỗi</h1></div><section class="lcd"><p>Dữ liệu trong máy không đọc được. {HLV} chưa xoá gì cả.</p></section><div class="stack" style="margin-top:14px"><button class="key hot" data-act="pick-file">Khôi phục từ tệp</button><button class="key" data-act="save-broken">Lưu phần bị lỗi ra tệp</button><button class="link mid red" data-act="ask-wipe">Xoá và bắt đầu lại</button></div></main>`; }
  else if (ui.ob || !st.profile) { ui.ob ||= { step: -1, d: blank(), pre: [], editing: false }; key = 'ob' + ui.ob.step; view = onboardingView(ui.ob, ui.ob.editing); }
  else if (st.hold) { key = 'hold'; view = V.holdView(st); }
  else if (ui.view === 'session' && st.active) { view = sessionView(st, now(), ui); key = String(view).startsWith('<main class="sess over') ? 'over' : (String(view).startsWith('<main class="sess resting') ? 'rest' : 'sess') + st.active.cur; }
  else if (ui.view === 'done' && ui.done) { key = 'done'; view = V.doneView(st, ui.done.session, ui.done.looks, now(), ui, ui.done.records); }
  else if (ui.view === 'offer' && !st.active && (ui.today = X.prepare(st, now()))) { key = 'offer'; view = B.offerView(ui.today, E.preview(st, now()).day.name, ui); }
  else if (ui.view === 'kho') { key = 'kho'; view = html`${V.khoView(ui.mus)}${V.tabs('plan')}`; }
  else {
    key = ui.tab;
    const body = ui.tab === 'plan' ? V.planView(st, now(), ui.planDay) : ui.tab === 'progress' ? V.progressView(st, now(), ui) : ui.tab === 'book' ? V.bookView(st, now(), ui)
      : st.active ? V.resumeView(st) : V.todayView(st, now(), ui);
    view = html`${body}${V.tabs(ui.tab)}`;
  }
  const keep = key === lastKey ? [scrollY, $('.sess .lcd')?.scrollTop || 0, $('.sets')?.scrollLeft || 0] : [0, 0, 0];
  const from = lastKey, play = ui.play; ui.play = null;
  app.innerHTML = String(view); fit();
  scrollTo(0, keep[0]); const l = $('.sess .lcd'); if (l) l.scrollTop = keep[1]; const c = $('.sets .cur'); if (c) c.parentNode.scrollLeft = Math.max(0, c.offsetLeft - 120);
  if (from !== key) { F.arrive(from, key); if (key === 'today') { F.today(ui.weekUp); ui.weekUp = false; } if (key === 'progress') F.progress(); }
  if (play) play();
  lastKey = key; ui.fresh = null;
}

// ---- đồng hồ nghỉ, chuông, giữ sáng màn hình
let audio, beeped = 0, lock;
function unlockAudio() { if (!st.settings.sound) return; try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== 'running') audio.resume(); } catch { /* không có âm thanh thì thôi */ } }
function beep() {
  if (!st.settings.sound || !audio || audio.state !== 'running') return;
  [0, .22, .44].forEach((d, i) => { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + d; o.frequency.value = i === 2 ? 1175 : 880; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.3, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .18); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .2); });
}
async function awake(on) {
  try { if (on && !lock && document.visibilityState === 'visible' && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } if (!on && lock) { await lock.release(); lock = null; } } catch { lock = null; }
}
function tick() {
  const n = $('#rest-n'), t = st.active?.timer; if (!n || !t) return;
  const r = readTimer(t, now()); F.countdown(r); if (r.done && beeped !== t.endAt) { beeped = t.endAt; if (r.over < 2) beep(); } const on = segsOn(r), sess = $('.sess');
  if (r.done === sess.classList.contains('resting')) { if (!$('#sheet').open) render(); return; } // hết giờ thì lật sang trang "Vào set"
  n.textContent = r.done ? '+' + clock(r.over) : clock(r.left);
  if (!r.done) [...$('#rest-s').children].forEach((i, k) => i.classList.toggle('on', k < on));
}
setInterval(tick, 250);

// ---- Sheet: đẩy lên lặng lẽ, rồi tải buổi Buu xếp sẵn về cất trong máy
let syncT = 0, retryT = 0, tries = 0, flushing = null;
const setLink = l => { ui.link = l; store.saveLink(l); };
function syncLine() {
  ui.syncText = ui.link?.ready ? B.syncText(ui.link, B.countText(X.pending(st, ui.link, now())), ui.sync, now()) : '';
  const el = $('#sync'); if (el && el.textContent !== named(ui.syncText)) el.textContent = named(ui.syncText);
}
function queueSync(ms) { if (!ui.link?.ready) return; clearTimeout(syncT); syncT = setTimeout(syncNow, ms); }
function syncNow() {
  if (!ui.link?.ready) return Promise.resolve(false);
  return flushing ||= (async () => {
    clearTimeout(retryT); ui.sync = { busy: true, err: null, offline: false }; syncLine();
    try { await flush({ getState: () => st, getLink: () => ui.link?.ready ? ui.link : null, setLink, now }); ui.sync = { busy: false, err: null, offline: false }; tries = 0; pullPrep(); return true; }
    catch (e) { ui.sync = { busy: false, err: e.kind || 'loi', offline: navigator.onLine === false }; if (!['khoa', 'diachi'].includes(e.kind)) retryT = setTimeout(syncNow, Math.min(300e3, 15e3 * 2 ** tries++)); return false; }
    finally { flushing = null; syncLine(); }
  })();
}
addEventListener('online', () => { tries = 0; syncNow(); });
let pulled = 0, pulling = false;
async function pullPrep(force) { // không có mạng hay chưa có buổi mới cũng không sao: bản đã tải vẫn dùng được
  const last = latestSession(st.sessions); if (pulling || !last || !ui.link?.ready || (!force && now() - pulled < 60e3)) return;
  pulling = true; let text = '';
  try {
    const raw = await fetchNext(ui.link, last.id); pulled = now();
    if (!raw) text = X.hasPrep(st) ? '' : '{HLV} chưa xếp buổi sau. 22 giờ mỗi ngày {HLV} đọc số mới.';
    else { const had = st.prep?.id, next = X.store(st, raw); if (next !== st) { commit(next); text = had && force ? 'Đã tải bản mới.' : ''; } else if (force) text = 'Đang là bản mới nhất.'; }
  } catch (e) { text = force || e.kind !== 'mang' ? e.message : ''; } finally { pulling = false; }
  ui.prepText = text; if (!$('#sheet').open && !ui.ob && !knob && !st.active && ui.view !== 'done') render();
}

// ---- tệp
async function exportFile() {
  const at = now(), text = makeBackup({ ...st, lastBackup: at }, at), name = fileName(at);
  const file = new File([text], name, { type: 'application/json' });
  const saved = () => { commit({ ...st, lastBackup: at }); toast('Đã tạo tệp sao lưu.'); render(); };
  if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ files: [file] }); return saved(); } catch (e) { if (e.name === 'AbortError') return toast('Chưa lưu tệp nào.'); }
  }
  download(file, name); saved();
}
function download(file, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
const picker = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json,text/plain', id: 'file', hidden: true });
document.body.append(picker);
picker.addEventListener('change', async () => {
  const f = picker.files[0]; picker.value = ''; if (!f) return;
  try {
    const r = readFile(await f.text());
    if (r.kind === 'prefill') {
      const known = Object.fromEntries(Object.entries(r.answers).filter(([k]) => k in blank()));
      const base = st.profile ? { ...blank(), ...st.profile, painsSet: true } : blank();
      ui.ob = { step: 0, d: { ...base, ...known }, pre: Object.keys(known), editing: !!st.profile };
      closeSheet(); return render();
    }
    ui.pending = r.state;
    const n = r.state.sessions.length, here = st.sessions.length;
    openSheet(html`<h2>Khôi phục sổ này?</h2><p>Tệp ngày ${dateLong(r.exportedAt)}, có <b>${n} buổi tập</b>.</p>${here || st.active ? html`<p class="red" style="margin-top:8px;font-weight:600">Sổ đang có ${here} buổi sẽ bị thay bằng tệp này. {HLV} giữ lại một bản cũ để lấy lại được.</p>` : ''}<div class="stack"><button class="key hot" data-act="do-import">Khôi phục</button><button class="link mid" data-act="close">Thôi</button></div>`);
  } catch (e) { toast(e instanceof BackupError ? e.message : 'Không đọc được tệp này.'); }
});

const refreshDraft = () => { ui.draft = null; ui.edit = null; ui.extra = false; ui.say = null; };
function enterSession() { $('#toast').classList.remove('on'); ui.view = 'session'; refreshDraft(); awake(true); render(); }
const curDraft = () => ui.draft || { ...E.pencil(st, st.active.cur) };
function setDraft(f, v) {
  const it = st.active.items[st.active.cur], ex = EX[it.ex], d = curDraft();
  if (f === 'kg') { const cap = capKg(ex, st.profile, stepFor(ex, st.settings.steps)); if (v > cap) { v = cap; toast(`Bác sĩ dặn tối đa ${fmt(st.profile.maxKg)} kg nên {HLV} dừng ở đây.`); } d.kg = Math.min(500, Math.max(0, round1(v))); }
  else d.reps = Math.min(600, Math.max(1, Math.round(v)));
  ui.draft = d;
}

const MUSCLE_TAB = () => ui.view === 'kho' && ui.mus !== 'own' ? ui.mus || null : null;
const openCheck = mode => { ui.ckMode = mode; const c = E.checkinToday(st, now()); ui.ck = { feel: c?.feel, sleep: c?.sleep, pains: c?.pains, short: !!c?.short, heavy: c?.heavy }; openSheet(B.checkinSheet(ui.ck, mode)); };
// ---- thước trượt: vẽ lại đúng thước đó, không dựng lại cả màn để ngón tay không bị tuột
let knob = null;
function paint(f) {
  const el = $(`[data-knob="${f}"]`), ex = EX[st.active.items[st.active.cur].ex], v = curDraft()[f]; if (!el) return;
  el.style.setProperty('--x', ruleX(v, dialStep(f, ex, st.settings.steps)) + 'px'); el.firstElementChild.textContent = fmt(v); el.setAttribute('aria-valuenow', v); el.setAttribute('aria-valuetext', `${fmt(v)} ${el.lastElementChild.textContent}`);
}
function turn(f, n) { const ex = EX[st.active.items[st.active.cur].ex]; setDraft(f, curDraft()[f] + n * dialStep(f, ex, st.settings.steps)); paint(f); }
document.addEventListener('pointerdown', e => {
  const el = e.target.closest?.('[data-knob]'); if (!el || knob) return;
  knob = { el, id: e.pointerId, f: el.dataset.knob, sx: e.clientX, last: e.clientX, sum: 0, moved: false }; el.setPointerCapture(e.pointerId); el.classList.add('turn');
});
document.addEventListener('pointermove', e => { // thước chạy theo ngón tay: kéo sang trái là số lớn hơn
  const k = knob; if (!k || e.pointerId !== k.id) return;
  if (!k.moved) { if (Math.abs(e.clientX - k.sx) < 7) return; k.moved = true; k.last = e.clientX; return; }
  k.sum += k.last - e.clientX; k.last = e.clientX;
  const n = Math.trunc(k.sum / PX); if (n) { k.sum -= n * PX; turn(k.f, n); }
});
const letGo = (e, tap) => { const k = knob; if (!k || e.pointerId !== k.id) return; knob = null; k.el.classList.remove('turn'); if (tap && !k.moved) ACT.type(k.f); };
document.addEventListener('pointerup', e => letGo(e, true)); document.addEventListener('pointercancel', e => letGo(e, false));
document.addEventListener('touchmove', e => { if (knob) e.preventDefault(); }, { passive: false }); // không để trang trôi khi đang kéo
addEventListener('resize', fit); document.fonts.ready.then(fit); document.fonts.addEventListener('loadingdone', fit);
document.addEventListener('keydown', e => {
  const el = e.target.closest?.('[data-knob]'); if (!el) return; const n = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[e.key];
  if (n) { e.preventDefault(); turn(el.dataset.knob, n); } else if (e.key === 'Enter') { e.preventDefault(); ACT.type(el.dataset.knob); }
});

const ACT = {
  tab: v => { ui.tab = v; ui.view = null; ui.done = null; ui.pt = ui.wk = ui.seg = undefined; ui.allEx = false; render(); },
  seg: v => { ui.seg = v; ui.allEx = false; render(); },
  close: () => closeSheet(),
  // câu hỏi đầu
  'ob-set': (v, el) => { ui.ob.d = applyAnswer(ui.ob.d, el.dataset.f, v); render(); },
  'ob-back': () => { if (ui.ob.step === 0 && ui.ob.editing) ui.ob = null; else ui.ob.step--; render(); },
  'ob-next': () => {
    if (ui.ob.step >= 0 && !STEPS[ui.ob.step].ok(ui.ob.d)) return;
    if (ui.ob.step < STEPS.length - 1) { ui.ob.step++; return render(); }
    const editing = ui.ob.editing, p = toProfile(ui.ob.d);
    let next = E.applyProfile(st, p, now());
    if (editing && p.weight && p.weight !== E.currentWeight(st)) next = E.addWeight(next, now(), p.weight);
    commit(next); ui.ob = null; ui.tab = 'plan'; ui.view = null; ui.planDay = null; navigator.storage?.persist?.().catch(() => {}); render();
  },
  'edit-profile': () => { if (st.active) return toast('Đang có buổi tập dở. Kết thúc buổi rồi sửa nhé sếp.'); ui.ob = { step: 0, d: { ...blank(), ...st.profile, painsSet: true, weight: E.currentWeight(st) }, pre: [], editing: true }; render(); },
  // vào buổi
  checkin: () => openCheck('local'), 'checkin-make': () => openCheck('make'),
  ck: (v, el) => { const f = el.dataset.f, c = ui.ck; if (f === 'pains') c.pains = v === 'none' ? [] : c.pains?.includes(v) ? c.pains.filter(x => x !== v) : [...(c.pains || []), v]; else c[f] = ['short', 'heavy'].includes(f) ? !!v : v; const d = $('#sheet'), y = d.scrollTop; openSheet(B.checkinSheet(c, ui.ckMode)); d.scrollTop = y; },
  'ck-ok': v => { Object.assign(ui.ck, { feel: 'ok', sleep: 'ok', pains: [], short: false, heavy: false }); ACT[v === 'make' ? 'make' : 'start'](); },
  start: () => { if (!B.checkOk(ui.ck)) return; closeSheet(); commit(E.setCheckin(st, now(), ui.ck)); ACT['use-local'](); },
  make: () => { if (!B.checkOk(ui.ck)) return; closeSheet(); commit(E.setCheckin(st, now(), ui.ck)); ui.prepText = ''; ui.view = 'offer'; render(); },
  take: () => { unlockAudio(); const t = X.prepare(st, now()); if (!t) return render(); commit(E.startSession(st, now(), { plan: t })); enterSession(); },
  'use-local': () => { unlockAudio(); commit(E.startSession(st, now())); enterSession(); },
  'undo-coach': () => { closeSheet(); commit(E.undoPrepared(st, now())); enterSession(); toast('Đã đổi về giáo án sẵn.'); },
  'fetch-prep': async (_, el) => { el.disabled = true; el.textContent = 'Đang tải'; await syncNow(); if (ui.sync.err) ui.prepText = ui.sync.err === 'khoa' ? 'Sheet báo sai khoá. Ngắt rồi nối lại giúp {HLV}.' : 'Chưa tới được Sheet. Bản đã tải vẫn dùng được.'; else { pulled = 0; await pullPrep(true); } if (!$('#sheet').open) render(); },
  'call-buu': () => goiBuu(),
  'ask-coach': () => openSheet(html`<h2>Huấn luyện viên</h2><label class="f">Tên hiện trong app<input class="in" id="co-name" maxlength="24" autocomplete="off" value="${coach().name}"></label><label class="f">Tên bot trên Telegram<input class="in" id="co-bot" maxlength="60" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" value="@${coach().bot}"></label><div class="stack"><button class="key hot" data-act="save-coach">Lưu</button><button class="link mid" data-act="close">Thôi</button></div>`),
  'save-coach': () => { const name = cleanName($('#co-name').value) || COACH.name, bot = cleanBot($('#co-bot').value); if (!botOk(bot)) return toast('Tên bot chỉ có chữ, số và gạch dưới.'); closeSheet(); commit({ ...st, settings: { ...st.settings, coach: { name, bot } } }); render(); },
  // nối Sheet
  link: () => { openSheet(B.linkSheet()); fetch('./sheet.gs').then(r => r.ok ? r.text() : '').then(t => { ui.script = t; }).catch(() => {}); }, // tải sẵn: iPhone chỉ cho chép ngay trong lúc bấm
  'copy-script': async () => {
    const b = $('[data-act=copy-script]'); let ok = false;
    if (ui.script) { try { await navigator.clipboard.writeText(ui.script); ok = true; } catch { /* báo ở dưới */ } }
    if (b) b.textContent = ok ? 'Đã chép, sang Safari dán vào' : 'Chưa chép được, bấm lại';
  },
  'save-link': async (_, el) => {
    const url = $('#lk-url').value, key = $('#lk-key').value; let l;
    try { l = parseLink(url, key); } catch (e) { return openSheet(B.linkSheet(e.message, { url: url.split('#')[0] })); }
    el.disabled = true; el.textContent = 'Đang thử';
    try { await ping(l); } catch (e) { return openSheet(B.linkSheet(e.message, l)); }
    ui.link = { ...l, share: X.defaultShare(), sent: {}, ready: false }; openSheet(B.shareSheet(ui.link.share));
  },
  share: (v, el) => { const on = el.getAttribute('aria-checked') !== 'true'; el.setAttribute('aria-checked', on); const l = { ...ui.link, share: { ...ui.link.share, [v]: on } }; if (l.ready) { setLink(l); syncLine(); queueSync(1500); } else ui.link = l; },
  'link-done': () => { setLink({ ...ui.link, ready: true }); closeSheet(); render(); syncNow(); },
  'ask-unlink': () => openSheet(html`<h2>Ngắt khỏi Sheet?</h2><p>App quên địa chỉ và khoá. Dữ liệu đã lên Sheet vẫn còn ở đó, sổ trong máy không đổi.</p><div class="stack"><button class="key stop" data-act="unlink">Ngắt kết nối</button><button class="link mid" data-act="close">Thôi</button></div>`),
  unlink: async () => { closeSheet(); ui.link = null; await store.dropLink(); ui.prepText = ''; render(); },
  toggle: (_, el) => el.setAttribute('aria-checked', el.getAttribute('aria-checked') !== 'true'),
  resume: () => { unlockAudio(); enterSession(); },
  signs: () => { ui.signs = []; openSheet(V.signsSheet([])); },
  sign: v => { ui.signs = ui.signs.includes(v) ? ui.signs.filter(x => x !== v) : [...ui.signs, v]; openSheet(V.signsSheet(ui.signs)); },
  halt: () => { closeSheet(); commit(E.halt(st, ui.signs, now())); ui.view = null; awake(false); render(); },
  unhold: () => openSheet(html`<h2>Bác sĩ đã xem rồi chứ?</h2><p>Phải là bác sĩ nói cho tập lại, không phải thấy đỡ thì tập. Những buổi đầu quay lại {HLV} xếp nhẹ.</p><div class="stack"><button class="key hot" data-act="do-unhold">Đúng, bác sĩ cho tập lại</button><button class="link mid" data-act="close">Chưa</button></div>`),
  'do-unhold': () => { closeSheet(); commit(E.clearHold(st)); ui.tab = 'today'; render(); },
  // trong buổi
  leave: () => openSheet(leaveSheet(st)), more: () => openSheet(moreSheet(st)), list: () => openSheet(listSheet(st)),
  pause: () => { closeSheet(); ui.view = null; ui.tab = 'today'; awake(false); render(); },
  'ask-cancel': () => openSheet(html`<h2>Bỏ hết set đã ghi?</h2><p>Buổi này sẽ không vào sổ, không lấy lại được.</p><div class="stack"><button class="key stop" data-act="cancel">Bỏ buổi này</button><button class="link mid" data-act="close">Giữ lại</button></div>`),
  cancel: () => { closeSheet(); commit({ ...st, active: null }); ui.view = null; awake(false); render(); },
  go: v => { closeSheet(); commit(E.setActive(st, { cur: +v })); refreshDraft(); render(); },
  dial: (v, el) => turn(el.dataset.f, +v),
  type: f => { openSheet(html`<h2>${f === 'kg' ? 'Bao nhiêu kg?' : 'Bao nhiêu?'}</h2><input class="in big" id="typed" inputmode="decimal" autocomplete="off" enterkeyhint="done" aria-label="Số" value="${fmt(curDraft()[f])}"><div class="stack"><button class="key hot" data-act="typed" data-v="${f}">Xong</button></div>`); const i = $('#typed'); i.focus(); i.select(); },
  typed: f => { const n = parseNum($('#typed').value); if (n === null) return toast('Sếp nhập số giúp {HLV}.'); closeSheet(); setDraft(f, n); render(); },
  log: v => {
    unlockAudio(); awake(true);
    if (!(curDraft().kg > 0) && !noKg(EX[st.active.items[st.active.cur].ex])) return toast('Chọn tạ trước đã: kéo thước kg hoặc chạm vào số để gõ.');
    const i = st.active.cur, d = curDraft(), k = ui.edit ?? st.active.items[i].sets.length, editing = ui.edit !== null;
    commit(E.logSet(st, i, { ...d, rir: +v }, now(), editing ? ui.edit : null)); const rec = editing ? null : E.newRecord(st, i, k);
    const it = st.active.items[i], set = it.sets[k];
    ui.draft = null; ui.edit = null; ui.extra = false; ui.fresh = `${i}:${k}`;
    ui.say = editing ? null : { i, ...afterSet(EX[it.ex], it, set, E.pencil(st, i), st.plan.guard) };
    if (!editing) { const ex = EX[it.ex]; ui.play = () => { F.stamp(); if (rec) F.record(fmt(rec.from), fmt(rec.to), ex.load === 'db' ? 'kg mỗi tay' : 'kg'); }; }
    render();
  },
  'edit-set': v => { const s = st.active.items[st.active.cur].sets[+v]; if (ui.edit === +v) { ui.edit = null; ui.draft = null; } else { ui.edit = +v; ui.draft = { kg: s.kg, reps: s.reps }; } render(); },
  'del-set': () => { commit(E.removeSet(st, st.active.cur, ui.edit)); refreshDraft(); render(); },
  extra: () => { closeSheet(); ui.extra = true; render(); },
  warm: () => { unlockAudio(); awake(true); commit(E.warmDone(st, st.active.cur, now())); ui.say = { i: st.active.cur, text: E.warmNote(st, st.active.cur) }; render(); },
  'probe-stop': () => { commit(E.probeStop(st, st.active.cur, now())); ui.say = { i: st.active.cur, text: 'Mức đó ghi vào set chính nhé sếp. Nghỉ 2 phút đã.' }; render(); },
  'warm-off': () => { commit(E.warmOff(st, st.active.cur)); render(); },
  'more-rest': () => { commit(E.setActive(st, { timer: extendTimer(st.active.timer, 30, now()) })); render(); },
  'end-rest': () => { // đứng ở bài vừa xong mà bấm vào set thì sang luôn bài kế
    const l = st.active.items, i = st.active.cur, k = E.itemDone(l[i]) ? [l.findIndex((x, n) => n > i && !E.itemDone(x)), l.findIndex(x => !E.itemDone(x))].find(x => x >= 0) ?? i : i;
    commit(E.setActive(st, { timer: null, readyAt: l[i].warm > 0 && !l[i].sets.length && st.active.planned ? st.active.readyAt : now(), cur: k })); if (k !== i) refreshDraft(); render(); },
  swap: () => { ui.why = ''; openSheet(swapSheet(st)); }, why: (v, el) => { ui.why = ui.why === v ? '' : v; for (const b of el.parentElement.children) b.setAttribute('aria-pressed', b.dataset.v === ui.why); },
  repl: () => openSheet(V.replaceSheet(st, ui.done)), 'do-repl': v => { const [day, slot, to] = v.split('|'); closeSheet(); commit(E.replaceEx(st, day, slot, to)); refreshDraft(); ui.done.fixed = to; syncNow(); render(); }, pick: v => { openSheet(pickSheet(st, v || EX[st.active.items[st.active.cur].ex].muscle)); $('#sheet .chips [aria-pressed=true]')?.scrollIntoView({ inline: 'center', block: 'nearest' }); },
  'do-add': v => { closeSheet(); commit(E.addItem(st, v, now())); refreshDraft(); render(); },
  // thêm bài mới: then cho biết lưu xong thì đổi sang bài đó, thêm vào buổi, hay chỉ cất vào kho
  'new-ex': v => { const cur = v && EX[st.active.items[st.active.cur].ex]; ui.form = { name: '', muscle: cur ? cur.muscle : MUSCLE_TAB(), load: 'mach', side: false, cue: '', then: v || '', forever: $('#forever')?.getAttribute('aria-checked') === 'true' }; openSheet(V.exForm(ui.form, false)); },
  'edit-ex': v => { const c = st.custom.find(x => x.id === v); ui.form = { ...c, then: '' }; openSheet(V.exForm(ui.form, E.usedEx(st, v))); },
  form: (v, el) => { ui.form[el.dataset.f] = v; el.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === el)); },
  'form-side': (v, el) => { ui.form.side = !ui.form.side; el.setAttribute('aria-checked', ui.form.side); },
  'save-ex': () => {
    const f = ui.form, name = $('#ex-name').value.trim(), low = name.toLowerCase(); if (!name) return toast('Sếp gõ tên bài đã nhé.'); if (!f.muscle) return toast('Sếp chọn nhóm cơ chính đã nhé.');
    if (Object.values(EX).some(e => e.id !== f.id && !e.off && e.name.toLowerCase() === low)) return toast('Kho đã có bài tên này rồi.');
    const r = E.saveCustom(st, { ...f, name, cue: $('#ex-cue').value }, now()); closeSheet(); commit(r.st);
    if (f.then && st.active) { commit(f.then === 'swap' ? E.swapItem(st, st.active.cur, r.id, now(), !!f.forever, ui.why) : E.addItem(st, r.id, now())); refreshDraft(); }
    render(); if (!f.then) toast(f.id ? 'Đã sửa bài.' : `Đã thêm ${name}. Lúc tập, chọn Đổi bài hoặc Thêm để dùng.`); },
  'drop-ex': v => { const n = EX[v].name; closeSheet(); commit(E.dropCustom(st, v)); render(); toast(`Đã xoá ${n} khỏi kho.`); },
  'do-swap': v => { const forever = $('#forever').getAttribute('aria-checked') === 'true'; closeSheet(); commit(E.swapItem(st, st.active.cur, v, now(), forever, ui.why)); refreshDraft(); render(); },
  note: () => openSheet(html`<h2>Ghi chú</h2><textarea class="in" id="note" placeholder="Ví dụ: ghế nấc 4, tay phải yếu hơn">${st.active.items[st.active.cur].note}</textarea><div class="stack" style="margin-top:14px"><button class="key hot" data-act="save-note">Lưu</button></div>`),
  'save-note': () => { const t = $('#note').value.trim().slice(0, 500); closeSheet(); commit(E.setNote(st, st.active.cur, t)); render(); },
  memo: v => openSheet(html`<h2>Ghi chú cả buổi</h2><textarea class="in" id="memo" placeholder="Ví dụ: gym đông, tập vội">${st.sessions.find(s => s.id === v)?.note || ''}</textarea><div class="stack" style="margin-top:14px"><button class="key hot" data-act="save-memo" data-v="${v}">Lưu</button></div>`),
  'save-memo': v => { const t = $('#memo').value.trim().slice(0, 500); closeSheet(); commit(E.setMemo(st, v, t)); if (ui.done?.session.id === v) ui.done.session = st.sessions.find(s => s.id === v); queueSync(1500); render(); },
  pain: () => {
    const i = st.active.cur;
    if (st.active.items[i].pain) { closeSheet(); commit(E.setPain(st, i, false)); return render(); }
    commit(E.setPain(st, i, true)); render();
    openSheet(html`<h2>Đau thì dừng bài này</h2><p>Mỏi cơ là bình thường. Đau nhói ở khớp thì đừng cố. Lần sau {HLV} tự hạ tạ bài này.</p><p class="soft gap">Đau ở đâu? Không chọn cũng được.</p><div class="two whys">${Object.entries(WHERE).map(([k, t]) => html`<button class="key" data-act="pain-at" data-v="${k}" aria-pressed="false">${t}</button>`)}</div><div class="stack"><button class="key hot" data-act="swap">Đổi bài khác</button><button class="key" data-act="skip">Bỏ bài này hôm nay</button><button class="link mid red" data-act="signs">Đau ở hông lưng, hoặc thấy lạ trong người</button><button class="link mid" data-act="close">Quay lại</button></div>`);
  },
  'pain-at': (v, el) => { const i = st.active.cur, at = st.active.items[i].painAt === v ? '' : v; commit(E.setPain(st, i, true, at)); for (const b of el.parentElement.children) b.setAttribute('aria-pressed', b.dataset.v === at); },
  skip: () => { const it = st.active.items[st.active.cur]; if (it.skipped || it.pain) return ACT['do-skip'](it.pain ? 'kho' : ''); openSheet(skipSheet(st)); },
  'do-skip': why => {
    closeSheet(); const i = st.active.cur, was = st.active.items[i].skipped;
    let n = E.skipItem(st, i, !was, why);
    if (!was) { const k = n.active.items.findIndex((x, j) => j > i && !E.itemDone(x)); if (k >= 0) n = E.setActive(n, { cur: k }); }
    commit(n); refreshDraft(); render();
  },
  finish: () => {
    closeSheet(); awake(false);
    const had = st.active.items.some(i => i.sets.length);
    const turn = s => s.plan && !s.plan.blocked && isRound(s) ? rounds(s).filter(r => r.n && !r.left.length).length : E.preview(s, now())?.week, week = turn(st), n = E.finishSession(st, now()); commit(n); refreshDraft();
    if (!had) { ui.view = null; ui.tab = 'today'; render(); return toast('Chưa có set nào nên {HLV} không ghi buổi này.'); }
    const session = n.sessions[n.sessions.length - 1]; syncNow();
    ui.weekUp = session.counted && !n.hold && turn(n) > week;
    ui.done = { session, looks: E.outlook(n, session, now()), records: E.sessionRecords(n, session) }; ui.play = () => F.done(big); ui.view = 'done'; render();
  },
  // trong ngày
  water: v => { const d = E.dayKey(now()), w = st.days[d]?.water || 0; ui.play = () => F.water(w, st.days[d]?.water || 0); commit(E.addDaily(st, now(), 'water', +v)); render(); },
  'ask-steps': () => { const n = st.days[E.dayKey(now())]?.steps; openSheet(html`<h2>Hôm nay đi bao nhiêu bước?</h2><p class="soft">Mở app Sức khoẻ trên iPhone, xem mục Bước rồi chép tổng số vào đây.</p><input class="in big" id="typed" inputmode="numeric" autocomplete="off" aria-label="Tổng số bước hôm nay" value="${n || ''}"><div class="stack" style="margin-top:14px"><button class="key hot" data-act="save-steps">Ghi</button></div>`); const i = $('#typed'); i.focus(); i.select(); },
  'save-steps': () => { const t = $('#typed').value.replace(/[\s.,]/g, ''), n = +t; if (!/^\d+$/.test(t) || n > 100000) return toast('Số này lạ quá, sếp xem lại nhé.'); closeSheet(); commit(E.setSteps(st, now(), n)); render(); },
  'ask-weight': () => { const w = E.currentWeight(st); openSheet(html`<h2>Hôm nay nặng bao nhiêu?</h2><input class="in big" id="typed" inputmode="decimal" autocomplete="off" aria-label="Cân nặng, kg" value="${w ? fmt(w) : ''}"><div class="stack" style="margin-top:14px"><button class="key hot" data-act="save-weight">Ghi</button></div>`); const i = $('#typed'); i.focus(); i.select(); },
  'save-weight': () => { const n = parseNum($('#typed').value); if (n === null || n < 30 || n > 250) return toast('Số này lạ quá, sếp xem lại nhé.'); closeSheet(); commit(E.addWeight(st, now(), n)); render(); },
  kho: v => { ui.mus = v || ''; ui.view = 'kho'; render(); }, bai: v => openSheet(V.baiSheet(v)),
  'plan-day': v => { ui.planDay = v; render(); },
  ex: v => { ui.exOpen = v; openSheet(V.exSheet(st, v)); }, pt: v => { if ($('#sheet').open) openSheet(V.exSheet(st, ui.exOpen, +v)); }, 'all-ex': () => { ui.allEx = true; render(); }, wk: v => { ui.wk = +v; render(); }, 'all-sessions': () => { ui.all = true; render(); },
  'open-session': v => openSheet(V.sessionSheet(st.sessions.find(s => s.id === v))),
  'ask-del': v => openSheet(html`<h2>Xoá buổi này?</h2><p>Các mục tiêu sau sẽ tính lại mà không có buổi này.</p><div class="stack"><button class="key stop" data-act="del" data-v="${v}">Xoá</button><button class="link mid" data-act="close">Giữ lại</button></div>`),
  del: v => { closeSheet(); commit(E.removeSession(st, v)); render(); },
  // sổ
  export: exportFile,
  'pick-file': () => picker.click(),
  'do-import': () => { if (st.profile) { store.keepOld(st); ui.hasOld = true; } loaded.broken = null; ui.ob = null; commit(ui.pending); ui.pending = null; closeSheet(); ui.view = null; ui.tab = 'today'; render(); toast('Đã khôi phục sổ.'); },
  'undo-import': () => { const o = store.old(); if (!o) return; commit(o); store.dropOld(); ui.hasOld = false; render(); toast('Đã lấy lại sổ cũ.'); },
  'save-broken': () => download(new File([loaded.broken], 'so-tap-bi-loi.txt', { type: 'text/plain' }), 'so-tap-bi-loi.txt'),
  theme: v => { commit({ ...st, settings: { ...st.settings, theme: v } }); render(); },
  fx: () => { commit({ ...st, settings: { ...st.settings, fx: st.settings.fx === false } }); render(); },
  sound: () => { commit({ ...st, settings: { ...st.settings, sound: !st.settings.sound } }); unlockAudio(); render(); },
  'ask-wipe': () => openSheet(html`<h2>Xoá toàn bộ sổ?</h2><p>Mất hết ${st.sessions.length} buổi tập, cân nặng và câu trả lời trong máy này. ${V.backupLine(st, now()).text}.</p><div class="stack"><button class="key hot" data-act="export">Sao lưu trước đã</button><button class="key stop" data-act="wipe">Xoá hết</button><button class="link mid" data-act="close">Thôi</button></div>`),
  wipe: async () => { closeSheet(); await store.wipe(); loaded.broken = null; st = E.freshState(now()); setCustom([]); Object.assign(ui, { link: null, prepText: '', ob: null, tab: 'today', view: null, done: null, hasOld: false }); render(); },
  reload: () => { if (waiting) swap(); else location.reload(); },
  'check-update': async (_, el) => { el.disabled = true; el.textContent = 'Đang kiểm tra'; try { await reg0.update(); } catch { toast('Chưa kiểm tra được. Sếp xem lại mạng nhé.'); return render(); } if (reg0.installing || reg0.waiting) { shown = Date.now(); offer(); toast('Có bản mới, đang tải.'); } else toast(`Đang là bản mới nhất, ${ui.version}.`); render(); },
};
document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (el && !el.disabled) ACT[el.dataset.act]?.(el.dataset.v, el); });
document.addEventListener('input', e => {
  const f = e.target.dataset?.ob; if (!f) return;
  const raw = e.target.value;
  ui.ob.d[f] = ['limits', 'surgeryDate'].includes(f) ? raw : (parseNum(raw) || null);
});
document.addEventListener('change', e => {
  const c = e.target.dataset?.change;
  if (c === 'step') { commit({ ...st, settings: { ...st.settings, steps: { ...st.settings.steps, [e.target.dataset.k]: +e.target.value } } }); render(); }
  if (c === 'cap') { commit({ ...st, settings: { ...st.settings, cap: +e.target.value } }); render(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'typed') $('#sheet .key').click(); });
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (ui.view === 'session') awake(true); if (!$('#sheet').open && !ui.ob && !knob) render(); tick(); tries = 0; syncNow(); } });
addEventListener('storage', e => { if (e.key === store.KEY) location.reload(); }); // mở hai cửa sổ thì theo bản ghi sau cùng
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);

if (st.active && !st.hold && now() - st.active.startedAt < 6 * 3600e3) { ui.view = 'session'; ui.say = { i: st.active.cur, text: 'Đang tập dở. {HLV} giữ nguyên chỗ sếp dừng, tiếp thôi.' }; }
render(); syncNow();

// ---- bản mới: tự thay khi sếp vừa mở app và không dở việc gì; còn lại thì để dòng nhắc nằm yên tới khi bấm
let waiting, reg0, shown = Date.now();
const idle = () => !st.active && (!ui.ob || (ui.ob.step < 0 && !ui.ob.editing)) && ui.view !== 'done' && !$('#sheet').open;
const swap = () => { try { sessionStorage.setItem('moi', '1'); } catch { /* không sao */ } waiting.postMessage('skip'); };
function offer() {
  if (!reg0?.waiting || !navigator.serviceWorker.controller) return;
  waiting = reg0.waiting; if (idle() && Date.now() - shown < 15000) return swap();
  if (!ui.update) { ui.update = true; if (!ui.view && !ui.ob && !$('#sheet').open) render(); }
}
const checkUpdate = () => reg0?.update().then(offer).catch(() => {});
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    const watch = w => w?.addEventListener('statechange', offer);
    reg0 = reg; offer(); watch(reg.installing); reg.addEventListener('updatefound', () => watch(reg.installing));
  }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) location.reload(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { shown = Date.now(); checkUpdate(); } }); // iPhone giữ app ngủ nền rất lâu, nên mở lại là kiểm tra
  try { if (sessionStorage.getItem('moi')) { sessionStorage.removeItem('moi'); toast('App vừa cập nhật bản mới.'); } } catch { /* không sao */ }
}
