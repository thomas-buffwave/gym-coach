import { coach } from '../core/name.js';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const flat = v => v === false || v === null || v === undefined ? '' : Array.isArray(v) ? v.map(flat).join('') : v instanceof Raw ? v.s : fill(esc(v));
const fill = s => s.includes('{HLV}') ? s.replaceAll('{HLV}', esc(coach().name)) : s;
export const html = (p, ...v) => new Raw(p.reduce((s, x, i) => s + fill(x) + (i < v.length ? flat(v[i]) : ''), ''));
export const $ = (q, el = document) => el.querySelector(q);
export const parseNum = s => { const n = parseFloat(String(s).trim().replace(',', '.')); return Number.isFinite(n) && n >= 0 ? n : null; };
const DOW = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
export const dateLong = ms => { const d = new Date(ms); return `${DOW[d.getDay()]}, ${d.getDate()}/${d.getMonth() + 1}`; };
export const dateShort = ms => { const d = new Date(ms); return `${d.getDate()}/${d.getMonth() + 1}`; };

const sheet = () => $('#sheet');
export function openSheet(content) { const d = sheet(); d.innerHTML = String(content); if (!d.open) d.showModal(); d.scrollTop = 0; }
export function closeSheet() { const d = sheet(); if (d.open) d.close(); }
let tt;
export function toast(text, action) {
  const t = $('#toast');
  t.innerHTML = String(html`${text}${action ? html`<button data-act="${action.act}">${action.label}</button>` : ''}`);
  if (sheet().open) try { t.popover = 'manual'; if (t.matches(':popover-open')) t.hidePopover(); t.showPopover(); } catch { /* máy cũ thì hiện như thường */ } // bảng đang mở thì nhảy lên trên bảng
  else { try { t.hidePopover(); } catch { /* chưa bật */ } t.removeAttribute('popover'); }
  t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), action ? 7000 : 3200);
}
