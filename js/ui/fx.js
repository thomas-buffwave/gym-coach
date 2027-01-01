// Hiệu ứng. Chỉ trang trí: không đụng dữ liệu, không chặn bấm, mỗi cái dưới 1 giây (pháo giấy rơi thêm một chút), tắt trong Sổ hoặc theo "Giảm chuyển động" của iPhone.
import { $ } from './dom.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)'), OUT = 'cubic-bezier(.2, .8, .3, 1)', POP = 'cubic-bezier(.3, 1.7, .5, 1)';
let on = true;
export const setFx = v => { on = v; document.documentElement.dataset.fx = v ? 'on' : 'off'; };
const go = () => on && !calm.matches && document.visibilityState === 'visible';
const move = (el, frames, ms, o = {}) => el?.animate(frames, { duration: ms, easing: OUT, ...o });

// ---- hạt: một canvas chung, hết hạt thì gỡ luôn nên lúc yên không tốn pin
let bits = [], cv = null, last = 0;
function loop(t) {
  const c = cv.getContext('2d'), dt = Math.min(.04, (t - last) / 1000 || .016), k = cv.width / innerWidth; last = t;
  c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, innerWidth, innerHeight);
  bits = bits.filter(b => (b.age += dt) < b.life && b.y < innerHeight + 20);
  for (const b of bits) {
    b.vx *= 1 - b.drag * dt; b.vy += (b.g - b.vy * b.drag) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.spin * dt;
    c.save(); c.globalAlpha = Math.min(1, (b.life - b.age) / .25); c.translate(b.x, b.y); c.fillStyle = b.color;
    if (b.ray) { c.rotate(Math.atan2(b.vy, b.vx)); c.fillRect(-b.w, -1.5, b.w, 3); } else { c.rotate(b.a); c.scale(1, Math.cos(b.a * 1.7)); c.fillRect(-b.w / 2, -b.w / 3, b.w, b.w * .66); }
    c.restore();
  }
  if (bits.length) requestAnimationFrame(loop); else { cv.remove(); cv = null; }
}
function throwBits(list) {
  bits.push(...list.slice(0, 160 - bits.length)); if (cv || !bits.length) return;
  cv = Object.assign(document.createElement('canvas'), { id: 'fx' }); const k = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * k; cv.height = innerHeight * k; document.body.append(cv); last = performance.now(); requestAnimationFrame(loop);
}
const R = (a, b) => a + Math.random() * (b - a), HOT = '#ff4a12', WHITE = '#f3f4f0', pick = l => l[Math.floor(Math.random() * l.length)];
const bit = o => ({ age: 0, a: R(0, 6), spin: R(-9, 9), g: 900, drag: 1, life: 1, w: 9, vx: 0, vy: 0, ...o });
export function sparks(el, n = 18) {
  if (!go() || !el) return; const b = el.getBoundingClientRect();
  throwBits(Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + R(-.15, .15), v = R(190, 430); return bit({ ray: true, x: b.x + b.width / 2 + Math.cos(a) * b.width * .4, y: b.y + b.height / 2 + Math.sin(a) * b.height * .4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 300, drag: 3, life: R(.3, .55), w: R(9, 20), color: i % 3 ? HOT : WHITE }); }));
}
export function confetti(n = 90) {
  if (!go()) return;
  throwBits(Array.from({ length: n }, (_, i) => { const l = i % 2; return bit({ x: l ? -8 : innerWidth + 8, y: innerHeight * .46, vx: (l ? 1 : -1) * R(90, 560), vy: R(-820, -260), g: 780, drag: 1.1, life: R(1.5, 2.4), w: R(7, 13), color: pick([HOT, HOT, WHITE, '#16181a', '#ffb199']) }); }));
}

// ---- trong buổi
export function stamp(good) { // ô set vừa ghi: đóng xuống, số nảy, tia cam nếu set ổn
  const c = $('.set.fresh'); if (!go() || !c) return;
  move(c, [{ transform: 'scale(1.5) rotate(-4deg)', opacity: 0 }, { transform: 'scale(.93)', opacity: 1, offset: .55 }, { transform: 'none' }], 300, { easing: 'ease-in' });
  move($('.n', c), [{ transform: 'scale(1)' }, { transform: 'scale(1.16)' }, { transform: 'none' }], 260, { delay: 190, easing: POP });
  move($('.sess .lcd'), [{ transform: 'none' }, { transform: 'translateY(3px)' }, { transform: 'none' }], 150, { delay: 160 });
  if (good) setTimeout(() => sparks($('.set.fresh')), 165);
}
export function record(from, to, unit) { // số cũ lật sang số mới
  if (!go()) return; $('.rec')?.remove();
  const d = document.createElement('div'); d.className = 'rec'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = '<div>Mốc tạ mới</div><div class="n"><span></span><span></span></div><div class="u"></div>';
  const [a, b] = d.querySelectorAll('.n span'); a.textContent = from; b.textContent = to; $('.u', d).textContent = unit; document.body.append(d);
  move(d, [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], 220, { easing: POP });
  move(a, [{ transform: 'rotateX(0)' }, { transform: 'rotateX(-180deg)' }], 420, { delay: 260, fill: 'both' }); move(b, [{ transform: 'rotateX(180deg)' }, { transform: 'rotateX(0)' }], 420, { delay: 260, fill: 'both' });
  setTimeout(() => sparks(d, 26), 520); const end = move(d, [{ opacity: 1 }, { opacity: 0, transform: 'translateY(-26px)' }], 220, { delay: 1150, fill: 'forwards' }); end.onfinish = () => d.remove();
}
let beat = null;
export function countdown(r) { // mười giây cuối số đập theo nhịp, hết giờ loé cam
  const n = $('#rest-n'), s = r.done ? 0 : r.left; if (s === beat) return; const was = beat; beat = s; if (!go() || !n) return;
  if (s && s <= 10) move(n, [{ transform: 'scale(1)' }, { transform: `scale(${s <= 3 ? 1.1 : 1.05})` }, { transform: 'none' }], 320, { easing: 'ease-out' });
  if (!s && was === 1) { const l = $('.sess .lcd'), f = document.createElement('div'); f.className = 'flash'; l.append(f); move(f, [{ opacity: 0 }, { opacity: .85 }, { opacity: 0 }, { opacity: .5 }, { opacity: 0 }], 800).onfinish = () => f.remove(); }
}

// ---- chuyển cảnh: giữ bản sao của thẻ cũ trượt ra, thẻ mới trượt vào
const ORDER = ['today', 'plan', 'progress', 'book'];
export function leave(from, to) {
  if (!go() || !from.startsWith('sess') || !to.startsWith('sess') || from === to) return null;
  const old = $('.sess .lcd'); if (!old) return null; const b = old.getBoundingClientRect(), g = old.cloneNode(true);
  g.className = 'lcd ghost'; g.querySelectorAll('[id]').forEach(e => e.removeAttribute('id')); g.inert = true; g.setAttribute('aria-hidden', 'true'); Object.assign(g.style, { left: b.x + 'px', top: b.y + 'px', width: b.width + 'px', height: b.height + 'px' }); return g;
}
export function arrive(from, to, ghost) {
  if (!go()) return;
  if (ghost) {
    const d = +to.slice(4) > +from.slice(4) ? 1 : -1, w = document.createElement('div'); w.className = 'sess ghostbox'; w.style.cssText = 'position:fixed;height:0;padding:0;inset:0 auto auto 0;pointer-events:none;z-index:3'; w.append(ghost); document.body.append(w);
    move(ghost, [{ transform: 'none', opacity: 1 }, { transform: `translateX(${-d * 70}%) rotate(${-d * 3}deg)`, opacity: 0 }], 260, { easing: 'ease-in', fill: 'forwards' }).onfinish = () => w.remove();
    move($('#app .sess .lcd'), [{ transform: `translateX(${d * 42}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 300, { delay: 60, fill: 'backwards' });
  } else if (from !== to) {
    const a = ORDER.indexOf(from), b = ORDER.indexOf(to), d = a >= 0 && b >= 0 ? Math.sign(b - a) : 0;
    move($('#app main'), [{ transform: d ? `translateX(${d * 30}px)` : 'translateY(-10px)', opacity: .2 }, { transform: 'none', opacity: 1 }], 220);
  }
}
const each = (q, ms, gap, frames, o) => document.querySelectorAll(q).forEach((e, i) => move(e, frames, ms, { delay: i * gap, fill: 'backwards', ...o }));
export function today(weekDone) { // chấm tuần sáng lần lượt; vừa xong một tuần thì cả hàng chạy sáng thêm lượt nữa
  if (!go()) return; each('.lcd .dots .on, .lcd .dots .now', 260, 45, [{ transform: 'scale(0)' }, { transform: 'none' }], { easing: POP });
  if (weekDone) { document.querySelectorAll('.lcd .dots i').forEach((e, i) => move(e, [{}, { background: HOT, transform: 'scale(1.5)' }, {}], 380, { delay: 400 + i * 50 })); setTimeout(() => sparks($('.lcd .dots .now'), 22), 950); }
}
export function progress() {
  if (!go()) return;
  document.querySelectorAll('.bars button').forEach((b, c) => [...b.querySelectorAll('.on')].reverse().forEach((e, i) => move(e, [{ transform: 'scaleY(0)', opacity: 0 }, { transform: 'none', opacity: 1 }], 160, { delay: c * 40 + i * 28, fill: 'backwards' })));
  each('.mus .on', 160, 9, [{ transform: 'scale(0)' }, { transform: 'none' }]);
}
export function water(from, to) { // ô nước mới dâng lên từng ô
  const n = $('#water'), m = n?.closest('.mod').querySelectorAll('.meter i'); if (!go() || !n || to <= from) return;
  move(n, [{ transform: 'translateY(9px)', opacity: .2 }, { transform: 'none', opacity: 1 }], 240, { easing: POP });
  [...(m || [])].slice(Math.floor(from / 250), Math.floor(to / 250)).forEach((e, i) => move(e, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(2.1)', background: '#3b9fe0' }, { transform: 'none' }], 420, { delay: i * 90, fill: 'backwards' }));
}
export function done(party, show) { // số chạy từ 0 lên, pháo giấy chỉ khi buổi trọn vẹn
  if (!go()) return; const t0 = performance.now(), l = [...document.querySelectorAll('[data-count]')].map(e => [e, +e.dataset.count]);
  const step = t => { const k = Math.min(1, Math.max(0, (t - t0) / 800)), e = 1 - (1 - k) ** 3; for (const [el, n] of l) el.textContent = show(k < 1 ? Math.round(n * e) : n); if (k < 1 && l[0]?.[0].isConnected) requestAnimationFrame(step); };
  requestAnimationFrame(step); each('.newrec', 380, 120, [{ transform: 'scale(.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { easing: POP }); if (party) confetti();
}
