// Đồng hồ nghỉ chỉ lưu mốc kết thúc. App bị iOS cho ngủ bao lâu thì lúc mở lại vẫn tính đúng.
// Nghỉ trong bài sau set thứ k (từ 0). move của một bài là giờ nghỉ TRƯỚC khi vào bài đó, gồm cả lúc đi lấy máy
export const restAfter = (t, k) => t.rests?.[k] || t.rest;
export const restList = t => { const l = Array.from({ length: Math.max(0, t.sets - 1) }, (_, k) => restAfter(t, k)); return l.length ? (new Set(l).size > 1 ? l.join(', ') : String(l[0])) : ''; };
export const LONG = 600; // quá 10 phút là gián đoạn, không tính vào trung bình
// Nghỉ thật: từ lúc ghi set trước tới lúc bấm "Vào set". Không bấm thì không biết, để trống chứ không đoán
export const realRest = (prevAt, readyAt) => prevAt && readyAt > prevAt ? Math.round((readyAt - prevAt) / 1000) : null;
export const startTimer = (now, seconds) => ({ startedAt: now, endAt: now + seconds * 1000 });
export function readTimer(t, now) {
  if (!t) return null;
  const total = Math.max(1, Math.round((t.endAt - t.startedAt) / 1000));
  const left = Math.min(total, Math.ceil((t.endAt - now) / 1000)); // đồng hồ máy bị vặn lùi cũng không vượt tổng
  return { total, left, over: left < 0 ? -left : 0, done: left <= 0, progress: Math.min(1, Math.max(0, 1 - left / total)) };
}
export const extendTimer = (t, seconds, now) => {
  const endAt = Math.max(now, Math.max(t.endAt, now) + seconds * 1000);
  return { startedAt: Math.min(t.startedAt, now), endAt };
};
export const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
