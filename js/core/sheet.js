// Đường truyền tới Google Sheet riêng của sếp, qua Apps Script. Đổi đường truyền thì chỉ thay tệp này.
import { pending, markSent } from './exchange.js';

export class SheetError extends Error { constructor(kind, text) { super(text); this.kind = kind; } }
const URL_OK = /^https:\/\/script\.google\.com\/(?:a\/(?:macros\/)?[\w.-]+\/(?:macros\/)?|macros\/)s\/[\w-]{20,200}\/exec$/;
// Nhận địa chỉ và khoá riêng, hoặc một dòng "địa chỉ#khoá"
export function parseLink(url, key = '') {
  let [u, k] = String(url).trim().split('#');
  k = String(key).trim() || (k || '').trim();
  if (/\/dev$/.test(u)) throw new SheetError('diachi', 'Đây là địa chỉ thử, kết thúc bằng /dev. Sếp lấy địa chỉ kết thúc bằng /exec nhé.');
  if (!URL_OK.test(u)) throw new SheetError('diachi', 'Địa chỉ phải bắt đầu bằng https://script.google.com và kết thúc bằng /exec.');
  if (!/^[\w-]{32,100}$/.test(k)) throw new SheetError('khoa', 'Khoá chưa đủ. Sếp chép lại nguyên dòng khoá trong Sheet.');
  return { url: u, key: k };
}

export async function call(link, op, data = {}, { fetcher = globalThis.fetch.bind(globalThis), timeout = 30000 } = {}) {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), timeout);
  try {
    let text;
    try { // text/plain để trình duyệt không phải hỏi trước (Apps Script không trả lời OPTIONS). Khoá nằm trong thân, không nằm trên địa chỉ.
      const r = await fetcher(link.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...data, op, key: link.key }), redirect: 'follow', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', signal: stop.signal });
      text = await r.text();
    } catch { throw stop.signal.aborted ? new SheetError('cham', 'Sheet trả lời quá chậm.') : new SheetError('mang', globalThis.navigator?.onLine === false ? 'Chưa có mạng.' : 'Không tới được Sheet. Mạng vẫn có thì xem lại bước Triển khai: người có quyền truy cập phải là "Bất kỳ ai".'); }
    if (text.length > 100000) throw new SheetError('loi', 'Sheet trả về quá nhiều dữ liệu.');
    let o; try { o = JSON.parse(text); } catch { throw new SheetError('diachi', 'Địa chỉ này không trả lời như script của app. Xem lại bước Deploy.'); }
    if (o?.ok === true) return o;
    if (o?.error === 'khoa') throw new SheetError('khoa', 'Khoá không đúng.');
    if (o?.error === 'ban') throw new SheetError('cham', 'Sheet đang bận.');
    throw new SheetError('loi', 'Sheet báo lỗi khi ghi.');
  } finally { clearTimeout(timer); }
}

const MAX = 12, MAX_CHARS = 90000;
export function batch(items) { // mỗi lượt vừa phải để không vượt giới hạn của script
  const out = []; let n = 0;
  for (const i of items) { const c = JSON.stringify(i).length; if (out.length && (out.length >= MAX || n + c > MAX_CHARS)) break; out.push(i); n += c; }
  return out;
}
// Đẩy hết việc còn lại. getState, getLink đọc bản mới nhất mỗi vòng vì sếp có thể đang bấm tiếp.
export async function flush({ getState, getLink, setLink, now, opts }) {
  for (let k = 0; k < 60; k++) {
    const link = getLink(); if (!link) return;
    const items = batch(pending(getState(), link, now())); if (!items.length) return;
    const r = await call(link, 'push', { items: items.map(({ h, ...i }) => i) }, opts);
    const done = new Set(Array.isArray(r.done) ? r.done : []), ok = items.filter(i => done.has(i.id));
    const cur = getLink(); if (!cur || cur.url !== link.url || cur.key !== link.key) return; // đã ngắt hoặc đổi Sheet giữa chừng
    if (!ok.length) throw new SheetError('loi', 'Sheet không nhận dữ liệu.');
    setLink(markSent(cur, ok, now()));
  }
}
export const ping = (link, opts) => call(link, 'ping', {}, opts);
export async function fetchNext(link, after, opts) { const r = await call(link, 'next', { after }, opts); return typeof r.next === 'string' && r.next ? r.next : null; }
