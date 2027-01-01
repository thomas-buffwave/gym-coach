// Tranh và chữ kiểu truyện: Roshi, vạch tốc độ, tiêu đề bài tập.
import { html } from './dom.js';

// Tên bài kiểu tiêu đề truyện tranh: chia hai tới bốn dòng cho cân, dòng cuối tô cam. fit() lo cỡ chữ từng dòng.
export function lines(name) {
  const w = name.split(' ').flatMap(x => x.length > 12 && x.includes('-') ? x.split(/(?<=-)/) : [x]), n = Math.min(w.length, name.length > 24 ? 4 : name.length > 15 ? 3 : 2); let best = null;
  const walk = (i, left, acc) => { if (left === 1) { const l = [...acc, w.slice(i).join(' ')], m = Math.max(...l.map(x => x.length)); if (!best || m < best.m) best = { l, m }; return; } for (let k = i + 1; k <= w.length - left + 1; k++) walk(k, left - 1, [...acc, w.slice(i, k).join(' ')]); };
  walk(0, n, []); return best.l.map(x => x.replace(/- /g, '-'));
}
export const title = (name, cls = '', max = 74) => html`<span class="comic ${cls}" data-comic="${max}" aria-hidden="true">${lines(name).map(x => html`<span><b>${x}</b></span>`)}</span>`;
export const roshi = (name, cls = '') => html`<img class="ro ${name} ${cls}" src="img/${name}.webp" alt="" decoding="async">`;

// vạch tốc độ: rải cố định nên lần nào vẽ cũng giống nhau
function rays(seed, n, r0) {
  let s = seed, d = ''; const rnd = (a, b) => { s = (s * 16807) % 2147483647; return a + s / 2147483647 * (b - a); };
  for (let i = 0; i < n; i++) { const a = (i + rnd(-.35, .35)) / n * 6.2832, r = r0 * rnd(1, 1.7), w = rnd(.004, .02), P = (q, l) => `${(Math.cos(q) * l).toFixed(0)} ${(Math.sin(q) * l).toFixed(0)}`; d += `M${P(a, r)}L${P(a - w, 1100)}L${P(a + w, 1100)}z`; }
  return d;
}
const D = rays(11, 104, 190);
export const speed = (cls = '') => html([`<svg class="rays ${cls}" viewBox="-200 -430 400 860" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="${D}"/></svg>`]);
export const ARROW = html([`<svg class="go" width="44" height="26" viewBox="0 0 44 26" aria-hidden="true"><path d="M0 13h38M27 2l12 11-12 11" fill="none" stroke="currentColor" stroke-width="5"/></svg>`]);
// chữ tự thu cho vừa bề ngang, dài quá thì xuống hai dòng
export function fit() {
  document.querySelectorAll('[data-comic]').forEach(e => { // mỗi dòng phóng cho đầy bề ngang, rồi co cả khối cho vừa chiều cao
    const box = e.parentElement, cs = getComputedStyle(box), W = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 14, H = box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 12, l = [...e.children];
    if (W <= 0 || H <= 0) return; const size = l.map(x => { x.style.fontSize = '100px'; return Math.min(+e.dataset.comic, W / x.firstElementChild.offsetWidth * 100); });
    const k = Math.min(1, H / size.reduce((t, x) => t + x * .98, 0)); l.forEach((x, i) => { x.style.fontSize = Math.floor(size[i] * k * 10) / 10 + 'px'; });
  });
  document.querySelectorAll('[data-fit]').forEach(e => {
    const [max, min] = e.dataset.fit.split(',').map(Number); e.style.whiteSpace = 'nowrap'; let s = max;
    for (; s >= min; s--) { e.style.fontSize = s + 'px'; if (e.scrollWidth <= e.clientWidth) return; }
    e.style.whiteSpace = 'normal'; for (s = Math.min(max, min + 2); s > 13; s--) { e.style.fontSize = s + 'px'; if (e.scrollWidth <= e.clientWidth && e.getClientRects().length && e.offsetHeight <= s * 2.3) return; }
  });
}
