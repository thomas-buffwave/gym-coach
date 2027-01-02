// Mọi thay đổi trạng thái của app đi qua đây. Không đụng tới giao diện hay bộ nhớ máy.
import { warmOf, warmPlan, PROBE_REST } from './warm.js';
import { EX } from './exercises.js';
import { buildPlan, startPosition, alternatives, fits, pickExercise, phaseAt, PLACES } from './plan.js';
import { nextTarget, makeItem, adjustNextSet, exposures, dayKey, DAY, hasKg, stepFor, capKg } from './progress.js';
import { rulesFor, checkNext, latestSession, restDays } from './safety.js';
import { where, isRound, roundNo, comeback } from './round.js';
import { SLOTS, EXERCISES, customs, cleanCustom } from './exercises.js';
import { startTimer, restAfter, realRest } from './timer.js';
import { COACH } from './name.js';

export const VERSION = 2; // 1: bản 1.0.0. 2: thêm checkin, prep, checks, gone
export const freshState = now => ({
  v: VERSION, createdAt: now, profile: null, plan: null, position: 0, sessions: [], active: null,
  hold: null, easeLeft: 0, swaps: {}, weights: [], days: {},
  checkin: null, prep: null, checks: [], gone: [], custom: [],
  settings: { steps: { db: 2, one: 2, mach: 5, bar: 5 }, theme: 'auto', sound: true, coach: { ...COACH } }, lastBackup: null,
});

export { dayKey };
// Sổ của bản cũ: thêm phần còn thiếu, viết lại lời giải thích giáo án theo cách đặt tên mới
export function upgrade(state, now) {
  if (state.plan?.kind === 'ppl' && !state.plan.first && state.profile) state = { ...state, plan: buildPlan(state.profile) }; // bản trước chưa có buổi làm quen
  const f = freshState(now), old = (state.v || 1) < VERSION;
  return { ...f, ...state, settings: { ...f.settings, ...state.settings }, v: VERSION, plan: old && state.plan && state.profile ? { ...state.plan, why: buildPlan(state.profile).why } : state.plan ?? null };
}

export function applyProfile(st, profile, now) {
  const plan = buildPlan(profile);
  const old = st.plan && !st.plan.blocked ? st.plan : null;
  let position = st.position;
  if (!plan.blocked) {
    if (!old && !st.sessions.length) position = startPosition(profile, plan);
    else if (old && old.days.length !== plan.days.length) position = Math.floor(st.position / old.days.length) * plan.days.length;
  }
  const weights = profile.weight && !st.weights.length ? [{ d: dayKey(now), kg: profile.weight }] : st.weights;
  return { ...st, profile, plan, position, weights, swaps: {} };
}

// Câu hỏi thăm chỉ có giá trị trong ngày. Chỗ đau hôm nay được cộng vào chỗ đau trong hồ sơ.
export const checkinToday = (st, now) => st.checkin?.day === dayKey(now) ? st.checkin : null;
export const setCheckin = (st, now, c) => ({ ...st, checkin: { day: dayKey(now), ...c } });
const isTired = c => !!c && (c.feel === 'tired' || c.sleep === 'short');
const ctxOf = (st, phase, now) => {
  const c = checkinToday(st, now);
  return {
    phase, sessions: st.sessions, profile: { ...st.profile, weight: currentWeight(st), pains: [...new Set([...st.profile.pains, ...(c?.pains || [])])] }, guard: st.plan.guard, ...(isRound(st) ? { back: comeback(st, now) } : {}),
    steps: st.settings.steps, now, ease: st.easeLeft > 0, tired: isTired(c),
  };
};
export const currentWeight = st => st.weights.length ? st.weights[st.weights.length - 1].kg : st.profile?.weight || null;
const easier = it => ({ ...it, target: { ...it.target, sets: Math.max(1, it.target.sets - (it.target.less ? 0 : 1)), rir: Math.max(it.target.rir, Math.min(4, it.target.rir + 1)), tired: true } });

// Buổi kế theo giáo án trong máy, chưa tính buổi Buu gửi
export function basePreview(st, now) {
  if (!st.plan || st.plan.blocked) return null;
  const w = where(st, now), { day, phase } = w;
  const ctx = ctxOf(st, phase, now), pains = ctx.profile.pains, gear = PLACES[st.profile.place].gear, used = [];
  const short = checkinToday(st, now)?.short, slots = short ? day.slots.filter(s => SLOTS[s.slot].main) : day.slots; // ít giờ thì chỉ tập bài chính
  const items = (slots.length ? slots : day.slots).flatMap(s => {
    let ex = st.swaps[`${day.key}:${s.slot}`] || s.ex;
    if (!fits(EX[ex], gear, pains)) ex = pickExercise(s.slot, gear, pains, st.profile.avoid, [...used, ...day.slots.map(x => x.ex)]);
    if (!ex || used.includes(ex)) return [];
    used.push(ex);
    const it = makeItem({ slot: s.slot, ex, ctx });
    return [ctx.tired ? easier(it) : it];
  });
  return { ...w, items };
}
export function nextRules(st, now) {
  const base = basePreview(st, now);
  return base && rulesFor({ st, base, ctx: ctxOf(st, base.phase, now), now });
}
export const preview = basePreview;

// Buổi huấn luyện viên soạn vẫn nhớ bài nào đang bớt set vì nghỉ dài, bài nào đã thêm giờ nghỉ
const mark = (base, ex) => base ? { ...(base.target.less ? { less: 1 } : {}), ...(base.ex === ex && base.target.plus ? { plus: base.target.plus } : {}) } : {};
// plan: kết quả của prepare() trong exchange.js. Không có thì tập theo giáo án trong máy.
export function startSession(st, now, { tired = false, plan = null } = {}) {
  if (st.hold) throw new Error('hold');
  if (st.active) return st;
  const p = basePreview(st, now), c = checkinToday(st, now), by = plan?.src === 'buu' ? 'buu' : 'app';
  let items = p.items;
  if (by === 'buu') {
    const bad = checkNext(nextRules(st, now), { items: plan.items }); if (bad.length) throw new Error(bad[0]); // xét lại lần cuối ngay lúc vào tập
    items = plan.items.map(({ slot, ex, why, ...t }) => ({ slot, ex, name: EX[ex].name, side: EX[ex].side, target: { ...t, code: 'coach', why, ...mark(p.items.find(x => x.slot === slot), ex) }, sets: [], note: '', pain: false, skipped: false }));
  } else if (tired && !isTired(c)) items = items.map(easier);
  const check = c && { id: `r${now}`, at: now, after: latestSession(st.sessions)?.id || '', rest: restDays(st.sessions, now), feel: c.feel, sleep: c.sleep, pains: c.pains || [], short: !!c.short, ...(c.heavy === undefined ? {} : { heavy: !!c.heavy }), by, line: plan?.line || '' };
  return { ...st, checks: check ? [...(st.checks || []), check].slice(-40) : st.checks, active: {
    id: `s${now}`, startedAt: now, week: p.week, phase: p.phase.kind, dayKey: p.day.key, ...(isRound(st) ? { round: roundNo(st, p.day) } : {}), name: p.day.name, position: st.position, by,
    eased: st.easeLeft > 0, tired: tired || isTired(c), items, cur: 0, timer: null, note: '',
  } };
}
// Chưa ghi set nào thì còn đổi về giáo án trong máy được
export const canUndo = st => !!st.active && st.active.by === 'buu' && !st.active.items.some(i => i.sets.length);
export const undoPrepared = (st, now) => canUndo(st) ? startSession({ ...st, active: null, checks: (st.checks || []).slice(0, -1) }, now) : st;

const editItem = (st, i, f) => ({ ...st, active: { ...st.active, items: st.active.items.map((it, k) => k === i ? f(it) : it) } });

// Set bút chì kế tiếp: số Buu gợi ý, đã tính phản ứng của set vừa xong
export function pencil(st, i) {
  const it = st.active.items[i];
  if (!it.sets.length) return { kg: it.target.kg, reps: it.target.reps, code: 'same' };
  const first = !exposures(st.sessions, it.ex).length, s0 = it.sets[0];
  if (!it.target.kg && hasKg(EX[it.ex]) && it.sets.length === 1 && s0.rir) { // vừa dò tạ xong: chỉ gợi ý, sếp tự bấm đổi
    const step = stepFor(EX[it.ex], st.settings.steps), roomy = s0.kg + step <= capKg(EX[it.ex], st.profile, step);
    return { kg: s0.kg, reps: it.target.reps, code: s0.rir === 5 && roomy ? 'askUp' : s0.rir <= 2 && s0.kg > step ? 'askDown' : 'same' };
  }
  return adjustNextSet({ ex: EX[it.ex], target: it.target, set: it.sets[it.sets.length - 1], steps: st.settings.steps, first, profile: st.profile });
}

// Mốc tạ mới của một bài: nặng hơn mọi buổi trước, đúng mức app giao, còn dư từ 2 rep và không đau. Tự ý chất thêm tạ thì không tính, để khỏi xúi tập quá sức
export function newRecord(st, i, k) {
  const it = st.active.items[i], s = it.sets[k], ex = EX[it.ex]; if (!s || it.pain || ['body', 'band'].includes(ex.load)) return null;
  const was = Math.max(0, ...st.sessions.flatMap(x => x.items.filter(y => y.ex === it.ex).flatMap(y => y.sets.map(z => z.kg))));
  const given = pencil({ ...st, active: { ...st.active, items: st.active.items.map((x, j) => j === i ? { ...x, sets: x.sets.slice(0, k) } : x) } }, i).kg;
  return was && s.kg > Math.max(was, ...it.sets.slice(0, k).map(x => x.kg)) && s.kg <= given && s.rir >= 2 ? { ex: it.ex, from: was, to: s.kg } : null;
}
export function sessionRecords(st, session) {
  const was = { ...st, sessions: st.sessions.filter(s => s.startedAt < session.startedAt), active: session };
  return session.items.map((it, i) => it.sets.map((_, k) => newRecord(was, i, k)).filter(Boolean).pop()).filter(Boolean);
}

export function logSet(st, i, set, now, at = null) {
  const clean = { kg: Math.max(0, +set.kg || 0), reps: Math.max(0, Math.round(+set.reps || 0)), rir: Math.min(5, Math.max(0, set.rir)), at: now };
  const a = st.active, log = a.items.flatMap(x => x.sets.map(s => s.at)), before = log.length ? Math.max(...log) : 0;
  if (at === null && before && a.planned) Object.assign(clean, { rest: realRest(before, a.readyAt || 0), want: a.planned.sec, move: a.planned.move });
  let next = editItem(st, i, it => ({ ...it, skipped: false, sets: at === null ? [...it.sets, clean] : it.sets.map((s, k) => k === at ? { ...s, ...clean, at: s.at } : s) }));
  if (at === null) {
    const l = next.active.items, done = itemDone(l[i]), to = done ? l.find((x, k) => k > i && !itemDone(x)) || l.find(x => !itemDone(x)) : l[i];
    const planned = to ? { sec: done ? to.target.move || to.target.rest : restAfter(l[i].target, l[i].sets.length - 1), move: done } : null; // hết bài thì nghỉ theo bài sắp tập
    next = { ...next, active: { ...next.active, planned, readyAt: 0, timer: planned ? startTimer(now, planned.sec) : null } };
  }
  return next;
}
export const removeSet = (st, i, k) => editItem(st, i, it => ({ ...it, sets: it.sets.filter((_, n) => n !== k) }));
export const setNote = (st, i, note) => editItem(st, i, it => ({ ...it, note }));
export const setPain = (st, i, pain, at = '') => editItem(st, i, ({ painAt: _, ...it }) => ({ ...it, pain, ...(pain && at ? { painAt: at } : {}) }));
// Khởi động: xong một lượt thì đếm thêm và nghỉ, bỏ qua thì tắt hẳn cho bài này
export function warmDone(st, i, now) {
  const w = warmOf(st, i); if (!w) return st;
  return setActive(editItem(st, i, it => ({ ...it, warm: w.k + 1 })), { timer: startTimer(now, w.now.rest) });
}
// Dò thấy vừa sức: thôi các lượt còn lại, nghỉ đủ 2 phút tính từ lượt vừa xong
export const probeStop = (st, i, now) => { const t = st.active.timer, from = t ? t.startedAt : now; return setActive(editItem(st, i, it => ({ ...it, probed: it.warm || 0, warm: warmPlan(st, i).length })), { timer: { startedAt: from, endAt: from + PROBE_REST * 1000 } }); };
export const warmOff = (st, i) => setActive(editItem(st, i, it => ({ ...it, warm: 'off' })), { timer: null });
export const skipItem = (st, i, skipped, why = '') => editItem(st, i, ({ why: _, ...it }) => ({ ...it, skipped, ...(skipped && why ? { why } : {}) }));
export const setActive = (st, patch) => ({ ...st, active: { ...st.active, ...patch } });

const plainAt = (st, id) => st.profile.place === 'gym' && ['band', 'body'].includes(EX[id].load); // ở phòng gym thì bài dây và tay không đứng cuối
export function swapOptions(st, i) {
  const it = st.active.items[i];
  const used = st.active.items.map(x => x.ex);
  const pains = [...new Set([...st.profile.pains, ...(st.checkin?.day === dayKey(st.active.startedAt) ? st.checkin.pains || [] : [])])], plain = id => plainAt(st, id);
  return alternatives(it.slot, it.ex, { ...st.profile, pains }, st.profile.avoid).filter(id => !used.includes(id))
    .sort((a, b) => plain(a) - plain(b) || (EX[a].load === EX[it.ex].load) - (EX[b].load === EX[it.ex].load)).reduce((l, id) => EX[id].custom || l.filter(x => !EX[x].custom).length < 5 ? [...l, id] : l, []) // máy bận thì bài khác dụng cụ lên trước, bài sếp tự thêm thì luôn hiện
    .sort((a, b) => !!EX[b].custom - !!EX[a].custom);
}
export function swapItem(st, i, exId, now, forever, why = '') {
  const a = st.active;
  const { phase } = where(st, a.startedAt);
  const it = a.items[i];
  const fresh = makeItem({ slot: it.slot, ex: exId, ctx: ctxOf(st, phase, now) });
  fresh.from = it.from || it.ex; // nhớ bài gốc để sổ ghi cả hai
  if (why || it.pain) fresh.why = why || 'kho';
  if (a.tired) fresh.target = easier(fresh).target;
  // Set đã tập của bài cũ vẫn giữ thành một dòng riêng để không mất nhật ký
  const items = it.sets.length ? [...a.items.slice(0, i), { ...it, closed: true }, fresh, ...a.items.slice(i + 1)] : a.items.map((x, k) => k === i ? fresh : x);
  const cur = it.sets.length ? i + 1 : i;
  const swaps = forever ? { ...st.swaps, [`${a.dayKey}:${it.slot}`]: exId } : st.swaps;
  return { ...st, swaps, active: { ...a, items, cur } };
}

// Đổi hẳn một bài khi đang không tập: dùng cho lời khuyên sau buổi
export function replaceOptions(st, dayKey, slot, exId) {
  const used = st.plan.days.find(d => d.key === dayKey)?.slots.map(s => st.swaps[`${dayKey}:${s.slot}`] || s.ex) || [];
  return alternatives(slot, exId, st.profile, st.profile.avoid).filter(id => !used.includes(id)).sort((a, b) => plainAt(st, a) - plainAt(st, b)).slice(0, 5);
}
export const replaceEx = (st, dayKey, slot, to) => ({ ...st, swaps: { ...st.swaps, [`${dayKey}:${slot}`]: to } });

// Thêm một bài ngoài giáo án vào buổi đang tập, đứng ngay sau bài hiện tại
export function addOptions(st) {
  const used = st.active.items.map(x => x.ex), gear = PLACES[st.profile.place].gear, pains = [...new Set([...st.profile.pains, ...(st.checkin?.day === dayKey(st.active.startedAt) ? st.checkin.pains || [] : [])])], avoid = st.profile.avoid || [];
  return [...customs(), ...EXERCISES].filter(e => !e.ask && !used.includes(e.id) && !avoid.includes(e.id) && fits(e, gear, pains)).map(e => e.id);
}
export function addItem(st, exId, now) {
  const a = st.active, { phase } = where(st, a.startedAt), ex = EX[exId];
  const fresh = { ...makeItem({ slot: ex.unit === 'sec' || ex.muscle === 'bung' && !ex.custom ? 'add_core' : 'add', ex: exId, ctx: ctxOf(st, phase, now) }), added: true };
  if (a.tired) fresh.target = easier(fresh).target;
  return { ...st, active: { ...a, items: [...a.items.slice(0, a.cur + 1), fresh, ...a.items.slice(a.cur + 1)], cur: a.cur + 1 } };
}
// Bài sếp tự thêm. Đã có set thì giữ nguyên dụng cụ và kiểu tính, không thì số cũ đổi nghĩa
export const usedEx = (st, id) => [...st.sessions, ...(st.active ? [st.active] : [])].some(s => s.items.some(i => i.ex === id && i.sets.length));
export function saveCustom(st, c, now) {
  const old = (st.custom || []).find(x => x.id === c.id), x = cleanCustom({ ...c, id: old?.id || `x${now}`, ...(old && usedEx(st, old.id) ? { load: old.load, side: old.side } : {}) });
  if (!x) throw new Error('Bài này còn thiếu tên, nhóm cơ hoặc dụng cụ.');
  return { st: { ...st, custom: old ? st.custom.map(y => y.id === x.id ? x : y) : [...(st.custom || []), x] }, id: x.id };
}
// Xoá: chưa tập lần nào thì bỏ hẳn, tập rồi thì chỉ giấu khỏi kho để sổ cũ còn tên
export function dropCustom(st, id) {
  const keep = [...st.sessions, ...(st.active ? [st.active] : [])].some(s => s.items.some(i => i.ex === id || i.from === id)) || JSON.stringify(st.prep || '').includes(id);
  return { ...st, swaps: Object.fromEntries(Object.entries(st.swaps).filter(([, v]) => v !== id)), custom: keep ? st.custom.map(x => x.id === id ? { ...x, off: true } : x) : st.custom.filter(x => x.id !== id) };
}

export const itemDone = it => it.skipped || it.closed || it.sets.length >= it.target.sets;
export function sessionProgress(a) {
  const live = a.items.filter(i => !i.closed);
  const planned = live.reduce((s, i) => s + i.target.sets, 0);
  const did = a.items.reduce((s, i) => s + (i.closed ? 0 : Math.min(i.sets.length, i.target.sets)), 0);
  return { planned, did, ratio: planned ? did / planned : 0 };
}

export function finishSession(st, now) {
  const a = st.active;
  const { ratio } = sessionProgress(a);
  const counted = ratio >= 0.5;
  const { timer, cur, readyAt, planned, ...rest } = a;
  const lastSet = Math.max(a.startedAt, ...a.items.flatMap(i => i.sets.map(s => s.at)));
  const session = { ...rest, items: a.items.map(({ warm, probed, ...x }) => x), endedAt: now - lastSet > 3 * 3600e3 ? lastSet : now, counted }; // quên bấm kết thúc thì lấy giờ set cuối
  const sessions = a.items.some(i => i.sets.length) ? [...st.sessions, session] : st.sessions;
  return {
    ...st, sessions, active: null,
    position: counted ? st.position + 1 : st.position,
    easeLeft: counted && a.eased ? Math.max(0, st.easeLeft - 1) : st.easeLeft,
  };
}

// Buổi sau của từng bài vừa tập, dùng cho lời Buu sau buổi
export function outlook(st, session, now) {
  if (st.plan.blocked) return [];
  const n = st.plan.days.length, week = Math.floor(st.position / n);
  const nextPos = st.plan.days.findIndex(d => d.key === session.dayKey);
  const nextWeek = nextPos >= 0 && st.position % st.plan.days.length > nextPos ? week + 1 : week;
  const phase = st.plan.kind === 'ppl' ? where(st, now + 7 * DAY).phase : phaseAt(nextWeek);
  return session.items.filter(i => i.sets.length && !i.closed).map(i => ({
    item: i, next: nextTarget({ ...ctxOf(st, phase, now), ease: !session.counted && st.easeLeft > 0, ex: EX[i.ex], slot: i.slot }),
  }));
}

export function halt(st, signs, now) {
  let next = st;
  if (st.active) {
    const { timer, cur, readyAt, planned, ...rest } = st.active;
    const s = { ...rest, endedAt: now, counted: false, halted: true };
    next = { ...st, active: null, sessions: s.items.some(i => i.sets.length) ? [...st.sessions, s] : st.sessions };
  }
  return { ...next, hold: { at: now, signs } };
}
export const clearHold = st => ({ ...st, hold: null, easeLeft: Math.max(st.easeLeft, st.plan?.days?.length || 0) });

export function addDaily(st, now, field, amount) {
  const k = dayKey(now);
  const d = st.days[k] || { water: 0 };
  return { ...st, days: { ...st.days, [k]: { ...d, [field]: Math.max(0, (d[field] || 0) + amount) } } };
}
// Tổng bước của cả ngày: ghi lại thì thay số cũ, không cộng dồn
export const setSteps = (st, now, steps) => { const k = dayKey(now); return { ...st, days: { ...st.days, [k]: { water: 0, ...st.days[k], steps } } }; };
export function addWeight(st, now, kg) {
  const d = dayKey(now);
  return { ...st, weights: [...st.weights.filter(w => w.d !== d), { d, kg }].sort((a, b) => a.d < b.d ? -1 : 1) };
}
export const removeSession = (st, id) => ({ ...st, sessions: st.sessions.filter(s => s.id !== id), gone: [...(st.gone || []), id].slice(-200) });
export const setMemo = (st, id, note) => ({ ...st, sessions: st.sessions.map(s => s.id === id ? { ...s, note } : s) });

export const warmNote = (st, i) => { const l = warmPlan(st, i); return !l[0]?.probe ? 'Nóng khớp rồi đó. Thở đều nhé sếp.' : warmOf(st, i) ? 'Còn nhẹ thì tăng một nấc nữa. Vừa sức thì dừng dò.' : 'Dò xong rồi. Nghỉ 2 phút, lấy mức vừa sức nhất vào set chính.'; };
