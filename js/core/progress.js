import { EX, SLOTS } from './exercises.js';
import { prescribe } from './plan.js';

export const DAY = 86400000;
export const dayKey = ms => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
// Ngày nghỉ luôn đếm theo lịch Việt Nam (GMT+7), để app và Buu đếm ra cùng một số dù máy để múi giờ nào
export const vnDay = ms => new Date(ms + 7 * 3600e3).toISOString().slice(0, 10);
export const vnTime = ms => new Date(ms + 7 * 3600e3).toISOString().slice(11, 16);
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
const STEP_DEFAULT = { db: 2, one: 2, mach: 5, bar: 5 };
export const hasKg = ex => !['body', 'band'].includes(ex.load);
export const stepFor = (ex, steps = {}) => hasKg(ex) ? (steps[ex.load] || STEP_DEFAULT[ex.load]) : 0;
export const round1 = n => Math.round(n * 100) / 100;
export const floorTo = (kg, step) => step ? Math.max(step, round1(Math.floor(kg / step + 1e-6) * step)) : 0;
const avg = a => a.reduce((s, x) => s + x, 0) / a.length;

// Mức tạ tối đa bác sĩ dặn, tính trên tổng tạ nâng (tạ đơn hai tay thì chia đôi)
export function capKg(ex, profile, step) {
  if (!profile?.maxKg || !hasKg(ex)) return Infinity;
  return round1(Math.floor(profile.maxKg / (ex.load === 'db' ? 2 : 1) / step + 1e-6) * step);
}

// Tạ buổi đầu: ước lượng thấp từ cân nặng, làm tròn xuống. Không có cân nặng thì lấy bậc nhỏ nhất.
export function startKg(ex, profile, steps) {
  if (!hasKg(ex)) return 0;
  const step = stepFor(ex, steps);
  if (!profile.weight) return step;
  const k = profile.exp === 'regular' ? 1.3 : profile.exp === 'new' ? 0.8 : 1;
  return floorTo(profile.weight * ex.start * k, step);
}

// Những lần tập trước của một bài, mới nhất trước, bỏ bài bị bỏ qua.
export function exposures(sessions, exId) {
  const out = [];
  for (const s of sessions) for (const it of s.items) {
    if (it.ex === exId && it.sets.length) out.push({ at: s.startedAt, kind: s.phase, eased: !!s.eased, first: s.dayKey === 'F0', target: it.target, sets: it.sets, pain: !!it.pain });
  }
  return out.sort((a, b) => b.at - a.at);
}

export function repStep(ex) { return ex.unit === 'sec' ? 5 : 1; }
export function repCap(ex, kg, step) {
  if (ex.unit === 'sec') return ex.reps + 40;
  if (!hasKg(ex)) return ex.reps + 5;
  return ex.reps + (step / kg > 0.1 ? 4 : 2); // bậc tạ nhảy hơn 10% thì phải dư rep nhiều hơn mới lên
}

// Sau quãng nghỉ, lần đầu gặp lại từng bài thì giảm: 8–14 ngày còn 90%, 15–28 ngày còn 80%, trên 28 ngày còn 70%.
// Đi lại từ đầu sổ để biết mỗi lần tập là lần giảm, lần bắc cầu 90% hay lần thường. all: các lần tập bài này, mới nhất đứng đầu
const weak = (e, ex) => e.sets.some(s => s.rir < 2 || s.reps < e.target.reps - repStep(ex));
function comeTags(all, back, ex) {
  const worst = (a, b) => Math.max(0, ...back.breaks.filter(x => x.before >= a && x.before < b).map(x => x.g)), pct = g => g > 28 ? .7 : g > 14 ? .8 : g >= 8 ? .9 : 0;
  const tags = []; let old = 0;
  for (let k = all.length - 1; k >= 0; k--) {
    const g = k + 1 < all.length ? worst(all[k + 1].at, all[k].at) : 0, cut = pct(g), ramp = !cut && tags[k + 1]?.cut === .8 && !weak(all[k], ex);
    if (cut === .7) old = Math.max(...all[k + 1].sets.map(s => s.kg));
    tags[k] = { cut, ramp, temp: (cut > .7 || ramp) && !weak(all[k], ex) }; // temp: số tạm, không dùng để xét lên tạ
  }
  const g = worst(all[0].at, Infinity); return { tags, old, g, pct: pct(g) };
}
// Giờ nghỉ có đủ không: ba lần liền, set sau tụt từ 25% số rep ở cùng mức tạ. Trả về '' khi không có gì lạ.
// short: nghỉ chưa đủ giờ. blind: không đo được. plus: đã nghỉ đủ nên thêm 30 giây. drop: đã thêm mà vẫn tụt nên hạ một nấc
export function restState(all, ex) {
  const l = all.slice(0, 3); if (l.length < 3 || ex.unit === 'sec') return '';
  const bad = l.map(e => e.sets.filter((s, k) => k && s.kg === e.sets[k - 1].kg && s.reps <= e.sets[k - 1].reps * .75)); if (bad.some(b => !b.length)) return '';
  const seen = bad.flat().filter(s => s.want && s.rest); if (seen.length < 3) return 'blind';
  if (seen.some(s => s.rest < s.want - 10)) return 'short';
  return l.every(e => e.target.plus) ? 'drop' : l.some(e => e.target.plus) ? '' : 'plus';
}
// Trái tim của app: mục tiêu buổi tới cho một bài.
export function nextTarget({ ex, slot, phase, sessions, profile, guard, steps, now, ease = false, back = null }) { // back: kết quả của comeback(), chỉ giáo án xoay vòng mới có
  const base = prescribe(slot, phase, guard);
  if (SLOTS[slot].lo && base.sets > 2 && !okSets(sessions, ex.id, base.sets)) { base.sets = 2; delete base.rests; } // lên ba set phải chờ huấn luyện viên duyệt
  const step = stepFor(ex, steps), { lo, hi } = SLOTS[slot], r0 = lo || ex.reps; // có lo thì chỗ này tập theo khoảng rep lo–hi
  const range = hi ? { hi } : {}; const pace = { ...(base.rests ? { rests: base.rests } : {}), ...(base.move ? { move: base.move } : {}) };
  const light = phase.kind === 'easy' || ease;
  const all = exposures(sessions, ex.id), B = back && all.length ? comeTags(all, back, ex) : null, fewer = !!back && !B?.pct && back.g >= 5 && back.g < 15; // bài chưa có số cũng bớt set như các bài khác
  const sets = Math.max(1, (ease || (light && !phase.less) || (B?.pct && B.pct < .9) ? Math.min(2, base.sets) : base.sets) - (phase.less || fewer || B?.pct === .9 ? 1 : 0)), cutSet = phase.less || fewer || B?.pct ? { less: 1 } : {};
  const rir = light || B?.pct === .7 ? Math.max(4, base.rir) : B?.pct === .8 ? Math.max(3, base.rir) : base.rir;
  const cap = capKg(ex, profile, step);
  const done = (kg, reps, code, extra = {}) => kg > cap
    ? { kg: cap, reps: r0, sets, rir, rest: base.rest, ...pace, ...range, ...cutSet, ...extra, code: 'limit' }
    : { kg, reps, sets, rir, rest: base.rest, ...pace, ...range, ...cutSet, code, ...extra };

  if (!all.length) return done(lo ? 0 : startKg(ex, profile, steps), r0, 'first', { rir: Math.max(rir, 3) }); // bài mới thì luôn chừa ít nhất 3 rep

  const pause = lo ? restState(all, ex) : ''; // giờ nghỉ đã thêm thì giữ luôn cho bài này
  if (pause === 'plus' || all[0].target.plus) { const up = x => Math.min(300, x + 30); base.rest = up(base.rest); if (pace.rests) pace.rests = pace.rests.map(up); pace.plus = 30; }
  const full = all.filter((e, k) => e.kind !== 'easy' && !B?.tags[k].temp); // đợt nhẹ và lần tập tạm sau nghỉ dài không dùng để xét lên tạ
  const last = full[0] || all[0];
  const kg = last.sets[last.sets.length - 1].kg;
  const at = last.sets.filter(s => s.kg === kg);
  const reps = lo ? Math.min(hi, Math.max(lo, last.target.reps)) : last.target.reps;
  const low = f => step ? Math.min(floorTo(kg * f, step), Math.max(step, round1(kg - step))) : 0;

  if (all[0].pain) return done(low(Math.min(.8, B?.pct || 1)), r0, 'pain', { from: kg });

  const gap = Math.floor((now - all[0].at) / DAY);
  if (ease) return done(low(Math.min(.8, B?.pct || 1)), r0, 'ease', { from: kg });
  if (B?.pct === .9 && step && step / kg > .15) return done(kg, Math.max(5, reps - 2), 'gap', { from: kg, gap: B.g, pct: .9, rir: Math.min(5, rir + 1) }); // một nấc đã hơn 15% mức tạ: giữ tạ, bớt rep và chừa thêm
  if (B?.pct) return done(low(phase.kind === 'easy' ? Math.min(.9, B.pct) : B.pct), r0, 'gap', { from: kg, gap: B.g, pct: B.pct });
  if (!back && gap >= 28) return done(low(0.8), r0, 'gap', { from: kg, gap, sets: 2, rir: 4 });
  if (!back && gap >= 14) return done(low(0.9), r0, 'gap', { from: kg, gap });
  if (phase.kind === 'easy') return done(low(0.9), r0, 'easy', { from: kg });

  if (all[0].kind === 'easy' && all[0].sets.some(s => s.rir === 0)) return done(low(0.9), r0, 'hard', { from: kg });

  const spare = avg(at.map(s => s.rir));
  const hardest = Math.min(...at.map(s => s.rir));
  const wanted = last.target.rir;
  const missed = e => {
    const w = e.sets[e.sets.length - 1].kg;
    return e.sets.some(s => s.kg === w && s.reps < e.target.reps - repStep(ex));
  };

  if (hardest === 0 || spare <= wanted - 2) return done(low(0.9), Math.min(reps, r0), 'hard', { from: kg });
  if (pause === 'drop' && step && phase.kind !== 'intro') return done(Math.max(step, round1(kg - step)), r0, 'drop', { from: kg });
  const was = B?.tags[0];
  if (was?.temp && was.cut === .8) return done(Math.max(low(.9), all[0].sets[all[0].sets.length - 1].kg), r0, 'back', { pct: .9, from: kg }); // 80% rồi 90% rồi mới về mức cũ
  if (lo && (phase.kind === 'intro' || last.first)) return done(kg, reps, 'base'); // hai tuần đầu và buổi làm quen chỉ lấy số nền
  if (missed(last)) {
    if (lo && full[1] && missed(full[1])) return done(kg, reps, 'flag'); // giữ tạ, báo huấn luyện viên
    return full[1] && missed(full[1])
      ? done(low(0.9), r0, 'stuck', { from: kg }) : done(kg, reps, 'missed');
  }
  if (fewer) return done(kg, reps, 'gap', { gap: back.g, pct: 1 }); // nghỉ 5–7 ngày: giữ tạ, bớt một set
  if (B && (was.temp || gap > 21)) return done(kg, reps, 'back', was.temp ? {} : { gap }); // về mức trước khi nghỉ, hoặc riêng bài này lâu chưa gặp: chưa tăng
  if (at.length < Math.min(2, last.target.sets, sets)) return done(kg, reps, 'settle');
  if (pause === 'plus') return done(kg, reps, 'rest'); // thêm giờ nghỉ rồi thì chưa lên tạ, mỗi lần chỉ đổi một thứ
  const met = at.every(s => s.reps >= reps) && spare >= wanted - 0.5;
  if (!met) return done(kg, reps, 'hold');
  if (guard && sets > last.target.sets) return done(kg, reps, 'moresets');

  if (lo) {
    const least = Math.min(...at.map(s => s.reps)), up = Math.min(hi, Math.max(reps, least) + 1);
    if (B?.old > kg && step && least >= hi && hardest >= 4) return done(Math.min(B.old, Math.max(round1(kg + step), floorTo(kg * 1.1, step))), lo, 'load', { from: kg }); // làm quen lại xong, lấy lại mức cũ: tối đa 10% mỗi lần
    if (least >= hi && hardest >= wanted) return step ? done(round1(kg + step), lo, 'load', { from: kg }) : done(0, hi, 'cap');
    return up > reps ? done(kg, up, 'rep', { fromReps: reps }) : done(kg, reps, 'hold');
  }
  if (step && spare >= wanted + 1) return done(round1(kg + step), r0, 'light', { from: kg });
  if (reps < repCap(ex, kg, step)) return done(kg, reps + repStep(ex), 'rep', { fromReps: reps });
  if (step) return done(round1(kg + step), r0, 'load', { from: kg });
  return done(0, reps, 'cap');
}

// Chỉnh ngay trong buổi cho set kế tiếp
export function adjustNextSet({ ex, target, set, steps, first, profile }) {
  const step = stepFor(ex, steps);
  if (set.rir === 0) return { kg: step ? Math.max(step, round1(set.kg - step)) : 0, reps: target.reps, code: 'down' };
  if (first && step && set.rir >= target.rir + 1 && set.reps >= target.reps && round1(set.kg + step) <= capKg(ex, profile, step)) return { kg: round1(set.kg + step), reps: target.reps, code: 'up' };
  return { kg: set.kg, reps: target.reps, code: set.rir < target.rir - 1 ? 'near' : 'same' };
}

// Huấn luyện viên đã cho bài này lên ba set chưa: nhìn buổi gần nhất của bài, bỏ đợt nhẹ, hôm mệt và lúc mới nghỉ dài về
const okSets = (sessions, id, n) => exposures(sessions, id).find(e => e.kind !== 'easy' && !e.target.tired && !e.target.less)?.target.sets >= n;

export function makeItem({ slot, ex: exId, ctx }) {
  const ex = EX[exId];
  return { slot, ex: exId, name: ex.name, side: ex.side, target: nextTarget({ ...ctx, ex, slot }), sets: [], note: '', pain: false, skipped: false };
}
export const isMain = slot => SLOTS[slot].main;
