// Đồng hồ nghỉ chỉ lưu mốc kết thúc. App bị iOS cho ngủ bao lâu thì lúc mở lại vẫn tính đúng.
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
