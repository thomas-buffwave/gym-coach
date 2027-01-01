// Chuyển động kiểu khung truyện: trượt chéo, đóng xuống, vạch bung ra. Không nảy, không hạt. Chỉ trang trí: không đụng dữ liệu, không chặn bấm, tắt trong Sổ hoặc theo "Giảm chuyển động" của iPhone.
import { $ } from './dom.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)'), OUT = 'cubic-bezier(.16, .9, .3, 1)';
let on = true;
export const setFx = v => { on = v; document.documentElement.dataset.fx = v ? 'on' : 'off'; };
const go = () => on && !calm.matches && document.visibilityState === 'visible';
const move = (el, frames, ms, o = {}) => el?.animate(frames, { duration: ms, easing: OUT, ...o });

// ---- trong buổi
export function stamp() { // ô set vừa ghi đóng xuống như con dấu
  const c = $('.set.fresh'); if (go() && c) move(c, [{ transform: 'scale(1.7) rotate(-5deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], 190, { easing: 'cubic-bezier(.6, 0, .9, .4)', delay: 90, fill: 'backwards' });
}
export function record(from, to, unit) { // băng cam quét ngang: số cũ, số mới
  if (!go()) return; $('.rec')?.remove();
  const d = document.createElement('div'); d.className = 'rec'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = '<b>Mốc tạ mới</b><div class="num"></div>'; $('.num', d).textContent = `${from} → ${to} ${unit}`; document.body.append(d);
  move(d, [{ transform: 'translateX(-110%)' }, { transform: 'none' }], 260); move(d, [{ transform: 'none' }, { transform: 'translateX(110%)' }], 220, { delay: 1500, fill: 'forwards', easing: 'ease-in' }).onfinish = () => d.remove();
}
let beat = null;
export function countdown(r) { // ba giây cuối số gõ nhịp
  const n = $('#rest-n'), s = r.done ? 0 : r.left; if (s === beat) return; beat = s;
  if (go() && n && s && s <= 3) move(n, [{ transform: 'skewX(-8deg) scale(1.07)' }, { transform: 'skewX(-8deg)' }], 260);
}
function burst() { // vạch tốc độ bung ra, chữ và Roshi đập vào khung
  move($('.rays path'), [{ transform: 'scale(1.9)' }, { transform: 'none' }], 380);
  move($('.shout'), [{ transform: 'rotate(-6deg) scale(1.8)', opacity: 0 }, { transform: 'rotate(-6deg)', opacity: 1 }], 200, { easing: 'cubic-bezier(.6, 0, .9, .4)' });
  move($('.ro'), [{ transform: 'translateY(34%)' }, { transform: 'none' }], 320, { delay: 60, fill: 'backwards' });
}

// ---- chuyển cảnh: giữ bản sao của thẻ cũ trượt ra, thẻ mới trượt vào
const ORDER = ['today', 'plan', 'progress', 'book'];
export function arrive(from, to) {
  if (!go() || from === to) return;
  if (to === 'over' || to === 'done') return burst();
  if (to.startsWith('sess') || to.startsWith('rest')) { // từng khung của trang truyện trượt vào
    const d = from.startsWith('sess') || from.startsWith('rest') ? 34 : 60;
    [['.ro', d * 1.6, 40], ['.hero', -d, 0], ['.ahead', -d, 0], ['.band', -d * 1.5, 50], ['#rest-n', -d, 60], ['.kg .num', -d, 70], ['.reps .num', d, 70]].forEach(([q, x, delay]) => { const e = $(q); if (e) { const t = getComputedStyle(e).transform, base = t === 'none' ? '' : t; move(e, [{ transform: `translateX(${x}px) ${base}`, opacity: 0 }, { transform: base || 'none', opacity: 1 }], 260, { delay, fill: 'backwards' }); } });
    return;
  }
  const a = ORDER.indexOf(from), b = ORDER.indexOf(to), d = a >= 0 && b >= 0 ? Math.sign(b - a) : 0;
  move($('#app main'), [{ transform: d ? `translateX(${d * 30}px)` : 'translateY(-10px)', opacity: .2 }, { transform: 'none', opacity: 1 }], 220);
}
const each = (q, ms, gap, frames, o) => document.querySelectorAll(q).forEach((e, i) => move(e, frames, ms, { delay: i * gap, fill: 'backwards', ...o }));
export function today(weekDone) { // vừa xong một tuần thì cả hàng vạch chạy sáng một lượt
  if (!go()) return; move($('.cover .ro'), [{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 320); move($('.cover .strip'), [{ transform: 'translateX(-40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 260, { delay: 60, fill: 'backwards' });
  if (weekDone) document.querySelectorAll('.lcd .dots i').forEach((e, i) => move(e, [{}, { background: '#ff4a12' }, {}], 380, { delay: 300 + i * 45 }));
}
export function progress() {
  if (!go()) return;
  document.querySelectorAll('.bars button').forEach((b, c) => [...b.querySelectorAll('.on')].reverse().forEach((e, i) => move(e, [{ transform: 'scaleY(0)', opacity: 0 }, { transform: 'none', opacity: 1 }], 160, { delay: c * 40 + i * 28, fill: 'backwards' })));
  each('.mus .on', 160, 9, [{ transform: 'scale(0)' }, { transform: 'none' }]);
}
export function water(from, to) { // ô nước mới dâng lên từng ô
  const n = $('#water'), m = n?.closest('.mod').querySelectorAll('.meter i'); if (!go() || !n || to <= from) return;
  move(n, [{ transform: 'translateY(9px)', opacity: .2 }, { transform: 'none', opacity: 1 }], 240);
  [...(m || [])].slice(Math.floor(from / 250), Math.floor(to / 250)).forEach((e, i) => move(e, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(2.1)', background: '#3b9fe0' }, { transform: 'none' }], 420, { delay: i * 90, fill: 'backwards' }));
}
export function done(show) { // số chạy từ 0 lên
  if (!go()) return; const t0 = performance.now(), l = [...document.querySelectorAll('[data-count]')].map(e => [e, +e.dataset.count]);
  const step = t => { const k = Math.min(1, Math.max(0, (t - t0) / 600)), e = 1 - (1 - k) ** 3; for (const [el, n] of l) el.textContent = show(k < 1 ? Math.round(n * e) : n); if (k < 1 && l[0]?.[0].isConnected) requestAnimationFrame(step); };
  requestAnimationFrame(step); each('.newrec', 260, 90, [{ transform: 'translateX(-60px)', opacity: 0 }, { transform: 'none', opacity: 1 }]);
}
