import { EX, MUSCLES } from './exercises.js';
import { LONG } from './timer.js';
import { dayKey } from './engine.js';
import { DAY } from './progress.js';

export function weekStart(ms) { // thứ hai 0 giờ, giờ địa phương
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}
const kgOf = (ex, s) => s.kg * s.reps * (ex.load === 'db' || ex.side ? 2 : 1);
export const sessionVolume = s => s.items.reduce((t, i) => EX[i.ex].unit === 'sec' ? t : t + i.sets.reduce((a, x) => a + kgOf(EX[i.ex], x), 0), 0);
export const sessionSets = s => s.items.reduce((t, i) => t + i.sets.length, 0);

export function weekly(sessions, now, count = 8) {
  const out = [];
  let start = weekStart(now);
  for (let i = 0; i < count; i++) {
    const end = weekStart(start + 8 * DAY);
    const ss = sessions.filter(s => s.startedAt >= start && s.startedAt < end);
    out.unshift({ start, sessions: ss.length, volume: ss.reduce((t, s) => t + sessionVolume(s), 0), sets: ss.reduce((t, s) => t + sessionSets(s), 0) });
    start = weekStart(start - DAY);
  }
  return out;
}
// Sức mạnh ước tính của một bài trong buổi: set tốt nhất, kg × (1 + (rep + còn dư) / 30). Chỉ so trong cùng một bài
export function e1rm(i) {
  const ex = EX[i.ex]; if (['body', 'band'].includes(ex.load) || ex.unit === 'sec' || !i.sets.length) return 0;
  return Math.round(Math.max(...i.sets.map(s => s.kg * (1 + (s.reps + s.rir) / 30))) * 10) / 10;
}
// Nghỉ trung bình giữa các set trong một bài, thật so với đề ra. Bỏ lúc chuyển bài, set quên bấm và quãng gián đoạn
export function restAvg(s) {
  const l = s.items.flatMap(i => i.sets).filter(x => x.rest && !x.move && x.rest <= LONG), m = f => Math.round(l.reduce((t, x) => t + x[f], 0) / l.length);
  return l.length ? { real: m('rest'), plan: m('want') } : null;
}
// Set theo nhóm cơ: nhóm chính tính 1, nhóm phụ tính nửa
export function muscleSets(sessions) {
  const m = Object.fromEntries(Object.keys(MUSCLES).map(k => [k, 0]));
  for (const s of sessions) for (const i of s.items) {
    const ex = EX[i.ex];
    m[ex.muscle] += i.sets.length;
    for (const a of ex.also) m[a] += i.sets.length / 2;
  }
  return m;
}
export function trend(sessions, exId) {
  const ex = EX[exId], useKg = !['body', 'band'].includes(ex.load);
  return sessions.flatMap(s => s.items.filter(i => i.ex === exId && i.sets.length).map(i => {
    const best = i.sets.reduce((a, b) => (b.kg > a.kg || (b.kg === a.kg && b.reps > a.reps)) ? b : a);
    return { at: s.startedAt, kg: best.kg, reps: best.reps, rir: best.rir, e1: e1rm(i), value: useKg ? best.kg : best.reps, sets: i.sets.length };
  })).sort((a, b) => a.at - b.at);
}
export const trendUnit = exId => ['body', 'band'].includes(EX[exId].load) ? (EX[exId].unit === 'sec' ? 'giây' : 'rep') : 'kg';

// Tốc độ đổi cân theo % mỗi tuần, cần ít nhất 10 ngày dữ liệu trong 4 tuần gần nhất
export function weightRate(weights) {
  if (weights.length < 2) return null;
  const t = w => new Date(w.d + 'T12:00:00').getTime();
  const last = weights[weights.length - 1];
  const from = weights.find(w => t(last) - t(w) <= 28 * DAY);
  const days = (t(last) - t(from)) / DAY;
  if (days < 10) return null;
  return ((last.kg - from.kg) / from.kg) * 100 / (days / 7);
}
export const waterToday = (st, now) => st.days[dayKey(now)]?.water || 0;
// Bước chân trung bình 7 ngày gần nhất, chỉ tính ngày có ghi
export const stepsAvg = (st, now) => {
  const all = Array.from({ length: 7 }, (_, i) => st.days[dayKey(now - i * DAY)]?.steps || 0).filter(Boolean);
  return all.length ? Math.round(all.reduce((a, b) => a + b) / all.length) : 0;
};
// Nhịp uống: chia đều từ 7 giờ tới 21 giờ
export function waterPace(goalMl, now) {
  const d = new Date(now), h = d.getHours() + d.getMinutes() / 60;
  return Math.round(goalMl * Math.min(1, Math.max(0, (h - 7) / 14)));
}

// Các bài tập trong tuần đang xét: so lần mới nhất với lần gần nhất TRƯỚC tuần này, chưa có thì so với lần đầu trong tuần. Chỉ mới tập một lần thì was = null, lấy làm mốc
export function weekMoves(sessions, now) {
  const from = weekStart(now), ids = [...new Set(sessions.filter(s => s.startedAt >= from).flatMap(s => s.items.filter(i => i.sets.length).map(i => i.ex)))];
  return ids.map(id => {
    const pts = trend(sessions, id), last = pts[pts.length - 1], old = pts.filter(p => p.at < from).pop() || (pts.length > 1 ? pts[0] : null);
    const dv = old ? last.value - old.value : 0, dr = old && !dv && trendUnit(id) === 'kg' ? last.reps - old.reps : 0;
    return { id, last, was: old, up: dv > 0 || dr > 0, dv, dr };
  }).sort((a, b) => b.up - a.up);
}
// Bước chân trung bình từ thứ hai tới giờ, chỉ tính ngày có ghi
export const weekSteps = (st, now) => {
  const all = []; for (let t = weekStart(now) + DAY / 2; t < now + DAY / 2; t += DAY) { const n = st.days[dayKey(Math.min(t, now))]?.steps; if (n) all.push(n); }
  return all.length ? Math.round(all.reduce((a, b) => a + b) / all.length) : 0;
};
