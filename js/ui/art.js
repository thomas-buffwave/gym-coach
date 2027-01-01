// Tranh: Roshi, tranh bài tập và vạch tốc độ. Tranh bài tập của Everkinetic (CC BY-SA 4.0), đã tách nền và đổi cỡ.
import { html } from './dom.js';
import { EX } from '../core/exercises.js';

// cỡ ảnh [rộng a, cao a, rộng b, cao b]: a là lúc bắt đầu, b là lúc kết thúc. Bài không có ở đây thì chưa có tranh.
const SIZE = {"dbpress":[199,273,182,330],"fly":[226,330,173,306],"incmach":[244,298,193,330],"dbbench":[293,253,261,330],"calf":[259,327,241,330],"bridge":[366,171,366,176],"legcurl":[225,330,201,329],"goblet":[96,330,122,232],"sapull":[161,330,114,330],"plank":[366,168],"hammer":[176,330,130,329],"legpress":[366,240,365,240],"pulldown_close":[128,330,145,330],"lateral":[159,329,315,330],"shmach":[206,277,225,330],"cablerow":[351,248,366,246],"bandcurl":[154,329,172,330],"rdl":[103,330,196,206],"sideplank":[366,161],"pulldown":[216,330,217,330],"facepull":[221,330,223,315],"chestmach":[283,329,239,330],"dbrow":[295,326,295,330],"legext":[201,330,213,330],"lunge":[170,330,198,227],"incdb":[230,279,202,330],"curl":[177,330,160,328],"pushdown":[113,330,116,327]};
export const hasArt = id => !!SIZE[id];
const ink = (id, p, k) => { const s = SIZE[id], i = p === 'a' ? 0 : 2; return html`<img class="ink" src="img/ex/${id}-${p}.webp" width="${Math.round(s[i] * k)}" height="${Math.round(s[i + 1] * k)}" alt="" decoding="async">`; };
export function figure(id, w, h) { // hai tư thế cùng tỉ lệ người, cùng đứng trên một nền
  const s = SIZE[id]; if (!s) return '';
  const two = s.length > 2, each = two ? w / 2 - 8 : w, k = Math.min(1.25, each / s[0], h / s[1], ...(two ? [each / s[2], h / s[3]] : []));
  return html`<div class="fig" role="img" aria-label="Tranh bài ${EX[id].name}">${ink(id, 'a', k)}${two ? ink(id, 'b', k) : ''}</div>`;
}
export function thumb(id, n) {
  const s = SIZE[id]; if (!s) return html`<span class="th none" aria-hidden="true">${n}</span>`;
  const p = s.length > 2 ? 'b' : 'a', i = p === 'a' ? 0 : 2; return html`<span class="th" aria-hidden="true">${ink(id, p, Math.min(58 / s[i], 50 / s[i + 1]))}</span>`;
}
export const pose = (id, w, h) => { const s = SIZE[id]; if (!s) return ''; const p = s.length > 2 ? 'b' : 'a', i = p === 'a' ? 0 : 2; return ink(id, p, Math.min(w / s[i], h / s[i + 1])); };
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
  document.querySelectorAll('[data-fit]').forEach(e => {
    const [max, min] = e.dataset.fit.split(',').map(Number); e.style.whiteSpace = 'nowrap'; let s = max;
    for (; s >= min; s--) { e.style.fontSize = s + 'px'; if (e.scrollWidth <= e.clientWidth) return; }
    e.style.whiteSpace = 'normal'; for (s = Math.min(max, min + 2); s > 13; s--) { e.style.fontSize = s + 'px'; if (e.scrollWidth <= e.clientWidth && e.getClientRects().length && e.offsetHeight <= s * 2.3) return; }
  });
}
