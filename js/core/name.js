// Tên huấn luyện viên trong app. Mọi câu chữ viết {HLV}; chỗ hiện ra màn hình thay bằng tên trong cài đặt.
export const COACH = { name: 'Master Roshi', bot: 'master_roshi_thomasbot' };
let now = COACH;
export const cleanName = s => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e{}<>]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 24);
export const cleanBot = s => String(s ?? '').trim().replace(/^(https:\/\/t\.me\/|@)/, '');
export const botOk = s => /^[A-Za-z]\w{4,31}$/.test(s);
export function setCoach(c) { now = { name: cleanName(c?.name) || COACH.name, bot: botOk(c?.bot || '') ? c.bot : COACH.bot }; }
export const coach = () => now;
export const named = s => s.replaceAll('{HLV}', now.name);
