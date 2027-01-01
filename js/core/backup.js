import { VERSION, upgrade } from './engine.js';
import { known as inBook } from './safety.js';
import { cleanCustom } from './exercises.js';
import { parseNext } from './exchange.js';

const FORMAT = 'buu-coach-backup', PREFILL = 'buu-coach-prefill';
export function checksum(str) { // FNV-1a 32 bit, chỉ để phát hiện tệp hỏng
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
export function makeBackup(state, now) {
  const data = JSON.stringify(state);
  return JSON.stringify({ format: FORMAT, v: VERSION, exportedAt: now, checksum: checksum(data), data });
}
export const fileName = now => {
  const d = new Date(now), p = n => String(n).padStart(2, '0');
  return `buu-coach-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.json`;
};

export class BackupError extends Error {}
const bad = m => { throw new BackupError(m); };
const num = x => typeof x === 'number' && Number.isFinite(x);

// Đọc tệp: trả về { kind:'backup', state, exportedAt } hoặc { kind:'prefill', answers }
export function readFile(text) {
  let o;
  try { o = JSON.parse(text); } catch { bad('Tệp này không đọc được. Có thể nó bị cắt dở, sếp chọn tệp khác nhé.'); }
  if (o?.format === PREFILL) {
    if (!o.answers || typeof o.answers !== 'object') bad('Tệp điền sẵn bị thiếu nội dung.');
    return { kind: 'prefill', answers: o.answers };
  }
  if (o?.format !== FORMAT || typeof o.data !== 'string') bad('Đây không phải tệp sao lưu của app này.');
  if (o.v > VERSION) bad('Tệp này từ bản app mới hơn. Sếp cập nhật app rồi nạp lại.');
  if (checksum(o.data) !== o.checksum) bad('Tệp bị hỏng hoặc bị sửa, {HLV} không nạp để khỏi sai nhật ký.');
  const state = JSON.parse(o.data);
  validate(state);
  return { kind: 'backup', state: upgrade(state, o.exportedAt), exportedAt: o.exportedAt };
}
export function validate(s) {
  if (!s || typeof s !== 'object' || !Array.isArray(s.sessions) || !Array.isArray(s.weights)) bad('Tệp sao lưu thiếu nhật ký tập.');
  s.custom = (Array.isArray(s.custom) ? s.custom : []).map(cleanCustom).filter(Boolean);
  const own = new Set(s.custom.map(c => c.id)), known = id => own.has(id) || !/^x/.test(id) && inBook(id);
  for (const d of [...(s.plan?.days || []), ...(s.plan?.first ? [s.plan.first] : [])]) if (!d.slots?.every(x => known(x.ex))) bad('Giáo án trong tệp có bài mà app này không biết.');
  if (!Object.values(s.swaps || {}).every(known)) bad('Giáo án trong tệp có bài mà app này không biết.');
  const all = s.active ? [...s.sessions, s.active] : s.sessions;
  if (s.prep) try { parseNext(JSON.stringify(s.prep.v ? s.prep : { v: 2, ...s.prep })); } catch { s.prep = null; } // buổi xếp sẵn hỏng thì bỏ, lần sau tải lại
  for (const x of all) {
    if (!num(x.startedAt) || !Array.isArray(x.items)) bad('Có buổi tập trong tệp bị thiếu dữ liệu.');
    for (const i of x.items) {
      if (!known(i.ex) || !Array.isArray(i.sets) || !i.target) bad('Có bài tập trong tệp mà app này không biết.');
      if (!i.sets.every(t => num(t.kg) && num(t.reps) && num(t.rir))) bad('Có set trong tệp bị thiếu số.');
    }
  }
}
