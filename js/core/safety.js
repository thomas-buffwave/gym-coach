// Luật an toàn cho buổi tập tới từ bên ngoài (Buu gửi). App và công cụ dòng lệnh của Buu dùng chung đúng tệp này.
// rulesFor: từ sổ thật, tính ra trần cho từng bài. checkNext: so một buổi với các trần đó.
import { EX, SLOTS, poolOf } from './exercises.js';
import { PLACES, fits, prescribe } from './plan.js';
import { perWeek, roundNo } from './round.js';
import { nextTarget, exposures, stepFor, capKg, round1, repStep, repCap, hasKg, vnDay, daysBetween } from './progress.js';

// Những lý do khiến giáo án giữ hoặc giảm: lúc đó không ai được đẩy tạ cao hơn mức app tính
const HELD = ['pain', 'ease', 'gap', 'easy', 'hard', 'stuck', 'limit', 'missed', 'settle', 'hold', 'moresets', 'cap', 'base', 'flag', 'back', 'rest', 'drop'];
const LOWER = ['drop', 'pain', 'ease', 'gap', 'easy', 'hard', 'stuck'];
export const known = id => typeof id === 'string' && Object.hasOwn(EX, id);

export const latestSession = sessions => sessions.reduce((m, s) => !m || s.startedAt > m.startedAt ? s : m, null);
// Số ngày nghỉ theo lịch Việt Nam: tập thứ hai, thứ tư tập lại là 2 ngày
export const restDays = (sessions, now) => { const l = latestSession(sessions); return l ? Math.max(0, daysBetween(vnDay(l.startedAt), vnDay(now))) : null; };

export function limitFor(ex, slot, ctx) {
  const t = nextTarget({ ...ctx, ex, slot }), last = exposures(ctx.sessions, ex.id)[0], step = stepFor(ex, ctx.steps), cap = capKg(ex, ctx.profile, step);
  const lastKg = last ? last.sets[last.sets.length - 1].kg : t.kg;
  const { lo, hi } = SLOTS[slot];
  const top = lo && !last ? 0 : HELD.includes(t.code) ? t.kg : Math.max(t.kg, Math.min(cap, round1(lastKg + step)));
  const reps = LOWER.includes(t.code) || !last ? (lo && !last ? hi : t.reps) : lo ? hi : Math.max(t.reps, Math.min(repCap(ex, t.kg || 1, step), t.reps + 2 * repStep(ex)));
  return { ex: ex.id, name: ex.name, load: ex.load, unit: ex.unit, side: ex.side, now: t.kg, kg: hasKg(ex) ? top : 0, reps, rir: LOWER.includes(t.code) ? t.rir : !last ? Math.max(3, t.rir - 1) : Math.max(2, t.rir - 1), sets: lo && last && !LOWER.includes(t.code) ? Math.max(t.sets, prescribe(slot, ctx.phase, ctx.guard).sets - (t.less || 0)) : t.sets, had: t.sets, step, base: lo || ex.reps, code: t.code, ...(t.less ? { less: 1 } : {}) };
}

export function rulesFor({ st, base, ctx, now }) {
  const today = vnDay(now), lifts = [...new Set(st.sessions.filter(s => s.counted).map(s => vnDay(s.startedAt)))];
  const week = lifts.filter(d => d <= today && daysBetween(d, today) < 7).length, n = perWeek(st, now);
  const stop = st.hold ? 'App đang khoá tập, phải bác sĩ cho phép mới mở.'
    : lifts.includes(today) ? 'Hôm nay đã tập một buổi rồi.'
      : week >= n ? `Bảy ngày qua đã đủ ${n} buổi tạ, hôm nay phải nghỉ.` : null;
  const gear = PLACES[st.profile.place].gear, avoid = st.profile.avoid || [];
  return {
    pos: st.position, day: base.day.key, name: base.day.name, week: base.week + 1, ...(base.route ? { round: roundNo(st, base.day) } : {}), kind: base.phase.kind, phase: base.phase.name, today, lifts7: week, perWeek: n, stop,
    slots: base.items.map(it => ({
      slot: it.slot, label: SLOTS[it.slot].label, ex: it.ex, target: it.target,
      can: [...new Set([it.ex, ...poolOf(it.slot)])].filter(id => fits(EX[id], gear, ctx.profile.pains) && !avoid.includes(id)).map(id => {
        const l = limitFor(EX[id], it.slot, ctx); // hôm nay báo mệt thì trần set và phần chừa lại cũng theo mức đã bớt
        return ctx.tired ? { ...l, kg: Math.min(l.kg, l.now), sets: Math.max(1, l.sets - (l.less ? 0 : 1)), rir: Math.max(l.rir, Math.min(4, l.rir + 1)) } : l;
      }),
    })),
  };
}

const int = x => Number.isInteger(x), fmt = n => String(n).replace('.', ',');
// Trả về danh sách lý do không an toàn. Rỗng nghĩa là nhận được.
export function checkNext(rules, next) {
  const bad = [];
  if (!rules) return ['App chưa có giáo án nên chưa nhận buổi nào.'];
  if (rules.stop) return [rules.stop];
  if (!next.items.length) bad.push('Buổi này không có bài nào.');
  const slots = new Set(), exs = new Set();
  for (const i of next.items) {
    const name = known(i.ex) ? EX[i.ex].name : 'Bài lạ', s = rules.slots.find(x => x.slot === i.slot), c = s?.can.find(x => x.ex === i.ex);
    const no = m => bad.push(`${name}: ${m}`);
    if (!s) { no('không thuộc buổi hôm nay.'); continue; }
    if (slots.has(i.slot)) no('bị trùng chỗ trong buổi.');
    if (exs.has(i.ex)) no('bị lặp hai lần.');
    slots.add(i.slot); exs.add(i.ex);
    if (!c) { no('không hợp dụng cụ hoặc chỗ đang đau.'); continue; }
    if (!int(i.sets) || i.sets < 1 || i.sets > c.sets) no(`${i.sets} set, tối đa ${c.sets}.`);
    if (c.had && i.sets > c.had && i.kg > c.now) no('vừa thêm set vừa lên tạ. Mỗi lần chỉ đổi một thứ.');
    if (!int(i.rir) || i.rir < c.rir || i.rir > 5) no(`chừa ${i.rir} rep, phải chừa ít nhất ${c.rir}.`);
    if (!int(i.reps) || i.reps < 5 || i.reps > c.reps) no(`${i.reps} ${c.unit === 'sec' ? 'giây' : 'rep'}, phải từ 5 đến ${c.reps}.`);
    if (!int(i.rest) || i.rest < 60 || i.rest > 300) no(`nghỉ ${i.rest} giây, phải từ 60 đến 300.`);
    for (const r of [...(i.rests || []), ...(i.move === undefined ? [] : [i.move])]) if (!int(r) || r < 60 || r > 300) no(`nghỉ ${r} giây, phải từ 60 đến 300.`);
    if (!c.step) { if (i.kg !== 0) no('bài này không dùng tạ.'); continue; }
    if (!c.kg) { if (i.kg !== 0) no('chưa có số lần nào nên để trống tạ cho sếp tự dò.'); continue; }
    if (!(i.kg > 0) || i.kg > c.kg) no(`${fmt(i.kg)} kg, tối đa ${fmt(c.kg)} kg.`);
    else if (i.kg !== c.now && Math.abs(i.kg / c.step - Math.round(i.kg / c.step)) > 1e-6) no(`${fmt(i.kg)} kg không khớp bậc tạ ${fmt(c.step)} kg.`);
    else if (i.kg > c.now && i.reps > c.base) no(`vừa lên tạ vừa ${i.reps} rep. Lên tạ thì tối đa ${c.base} rep, mỗi lần chỉ đổi một thứ.`);
  }
  return bad;
}
