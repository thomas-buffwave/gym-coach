// Vòng 5 buổi Push, Pull, Leg. Không gắn với thứ trong tuần và không lưu riêng: luôn tính lại từ sổ, nên xoá hay khôi phục buổi vẫn đúng.
import { locate, phaseAt, WEEKS } from './plan.js';
import { vnDay, daysBetween } from './progress.js';

export const isRound = st => st.plan?.kind === 'ppl';
// Ngày đá bóng (0 là chủ nhật) nằm trong hồ sơ. Hôm trước, hôm đó và hôm sau không tập chân
export const noLeg = p => p?.ball === null || p?.ball === undefined ? [] : [6, 0, 1].map(k => (p.ball + k) % 7);
export const DOW = ['chủ nhật', 'thứ hai', 'thứ ba', 'thứ tư', 'thứ năm', 'thứ sáu', 'thứ bảy'];
export const vnDow = ms => new Date(vnDay(ms) + 'T00:00Z').getUTCDay();
const mine = st => st.sessions.filter(s => s.counted && (s.dayKey === 'F0' || st.plan.days.some(d => d.key === s.dayKey))).sort((a, b) => a.startedAt - b.startedAt);

const counted = st => mine(st).filter(s => s.dayKey !== 'F0');
// Những buổi còn lại của vòng đang tập
export function roundLeft(st) {
  const all = st.plan.days.map(d => d.key); let left = all;
  for (const s of counted(st)) { left = left.filter(k => k !== s.dayKey); if (!left.length) left = all; }
  return left;
}
// Tuần tập: chỉ tuần có tập mới được tính, nên nghỉ dài không làm mất hai tuần đầu lấy số nền
export function trainWeek(st, now) {
  const all = mine(st); if (!all.length) return { week: 0, into: 0 };
  const w = ms => Math.floor(daysBetween(vnDay(all[0].startedAt), vnDay(ms)) / 7), cur = w(now);
  return { week: new Set(all.map(s => w(s.startedAt)).filter(x => x < cur)).size, into: all.filter(s => w(s.startedAt) === cur).length };
}
export function where(st, now) {
  if (!isRound(st)) return { ...locate(st.plan, st.position), into: st.position % st.plan.days.length };
  if (st.plan.first && !mine(st).length) return { week: 0, into: 0, dayIndex: -1, day: st.plan.first, phase: phaseAt(0), left: roundLeft(st), moved: false, wait: false, first: true };
  const left = roundLeft(st), leg = left[0] === 'L' && noLeg(st.profile).includes(vnDow(now)), key = leg && left[1] ? left[1] : left[0];
  const dayIndex = st.plan.days.findIndex(d => d.key === key), { week, into } = trainWeek(st, now);
  return { week, into, dayIndex, day: st.plan.days[dayIndex], phase: phaseAt(week), left, moved: leg && !!left[1], wait: leg && !left[1] };
}
// Trần số buổi tạ trong 7 ngày
export const CAPS = [3, 4, 5];
export function perWeek(st, now) {
  if (!isRound(st)) return st.plan.days.length;
  return trainWeek(st, now).week < WEEKS.filter(w => w.kind === 'intro').length ? 3 : CAPS.includes(st.settings.cap) ? st.settings.cap : 3;
}
