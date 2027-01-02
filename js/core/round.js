// Vòng 5 buổi Push, Pull, Leg. Không gắn với thứ trong tuần và không lưu riêng: luôn tính lại từ sổ, nên xoá hay khôi phục buổi vẫn đúng.
import { locate, stageAt, ROUTE } from './plan.js';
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
const gapOf = (a, b) => daysBetween(vnDay(a), vnDay(b));
// Đang ở đợt nào của lộ trình 12 vòng. Đi lại từ đầu sổ nên xoá hay khôi phục buổi vẫn đúng. Nghỉ trên 28 ngày thì làm quen lại từ đầu
export function route(st, now) {
  const all = mine(st), size = st.plan.days.length; let r = { i: 0, did: 0, extra: 0, start: now }, gaps = [], prev = 0;
  const step = at => { // gọi ngay trước mỗi buổi, và cho hôm nay
    const g = prev ? gapOf(prev, at) : 0; gaps = [...gaps, g].slice(-(size + 1));
    if (g > 28) { r = { i: 0, did: 0, extra: 0, start: at, again: true }; gaps = []; return; }
    if (r.did < stageAt(r.i).n * size + r.extra || gapOf(r.start, at) < stageAt(r.i).min) return;
    let i = r.i + 1; if (stageAt(i).phase.kind === 'easy' && gaps.some(x => x >= 8)) i++; // vừa nghỉ dài rồi thì bỏ đợt nhẹ
    r = { i, did: 0, extra: 0, start: at, again: r.again };
  };
  for (const s of all) { step(s.startedAt); if (!prev) r.start = s.startedAt; if (s.dayKey === 'F0') r.extra++; r.did++; prev = s.startedAt; }
  if (prev) step(now);
  const s = stageAt(r.i), before = Array.from({ length: r.i }, (_, k) => stageAt(k).n).reduce((a, b) => a + b, 0);
  return { ...r, stage: s, over: r.i >= ROUTE.length, need: s.n * size + (all.length ? r.extra : st.plan.first ? 1 : 0), days: prev ? gapOf(r.start, now) : 0, week: before + Math.min(s.n - 1, Math.floor(Math.max(0, r.did - r.extra) / size)) };
}
// Các quãng nghỉ từ 8 ngày giữa hai buổi tạ, kể cả quãng đang nghỉ. g: số ngày kể từ buổi tạ gần nhất
export function comeback(st, now) {
  const t = st.sessions.filter(s => s.items.some(i => i.sets.length)).map(s => s.startedAt).sort((a, b) => a - b);
  return { g: t.length ? gapOf(t[t.length - 1], now) : 0, breaks: t.map((a, k) => ({ before: a, g: gapOf(a, t[k + 1] ?? now) })).filter(b => b.g >= 8) };
}
export function where(st, now) {
  if (!isRound(st)) return { ...locate(st.plan, st.position), into: st.position % st.plan.days.length };
  if (st.plan.first && !mine(st).length) return { week: 0, into: 0, dayIndex: -1, day: st.plan.first, phase: stageAt(0).phase, route: route(st, now), left: roundLeft(st), moved: false, wait: false, first: true };
  const left = roundLeft(st), leg = left[0] === 'L' && noLeg(st.profile).includes(vnDow(now)), key = leg && left[1] ? left[1] : left[0];
  const dayIndex = st.plan.days.findIndex(d => d.key === key), r = route(st, now);
  return { week: r.week, into: r.did, route: r, dayIndex, day: st.plan.days[dayIndex], phase: r.stage.phase, left, moved: leg && !!left[1], wait: leg && !left[1] };
}
// Trần số buổi tạ trong 7 ngày
export const CAPS = [3, 4, 5];
export function perWeek(st, now) {
  if (!isRound(st)) return st.plan.days.length;
  return route(st, now).i === 0 ? 3 : CAPS.includes(st.settings.cap) ? st.settings.cap : 3;
}
// Các vòng đã và đang tập. Xong đủ năm buổi mới sang vòng mới, dài bao nhiêu ngày cũng được. Buổi làm quen và buổi chưa tới nửa bài không tính vào buổi của vòng,
// nhưng set đã tập vẫn thuộc về vòng đang mở lúc đó. Trả về từ cũ tới mới; vòng cuối là vòng đang tập, có thể còn trống
export function rounds(st) {
  const all = st.plan.days.map(d => d.key), mk = n => ({ n, done: [], sessions: [], left: all }), out = []; let r = mk(1);
  for (const s of [...st.sessions].sort((a, b) => a.startedAt - b.startedAt)) {
    if (s.dayKey === 'F0') { out.push({ n: 0, done: ['F0'], sessions: [s], left: [] }); continue; }
    r.sessions.push(s); if (!s.counted || !all.includes(s.dayKey)) continue;
    r.done.push(s.dayKey); r.left = r.left.filter(k => k !== s.dayKey); if (!r.left.length) { out.push(r); r = mk(r.n + 1); }
  }
  return [...out, r].map(x => ({ ...x, start: x.sessions[0]?.startedAt || 0, days: x.sessions.length ? daysBetween(vnDay(x.sessions[0].startedAt), vnDay(x.sessions[x.sessions.length - 1].startedAt)) + 1 : 0 }));
}
// Số vòng của buổi sắp tập: 0 là buổi mở đầu
export const roundNo = (st, day) => day.key === 'F0' ? 0 : rounds(st).at(-1).n;
