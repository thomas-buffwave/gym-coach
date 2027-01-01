import { html } from './dom.js';
import { EX } from '../core/exercises.js';
import { pencil, itemDone, sessionProgress, swapOptions, canUndo } from '../core/engine.js';
import { exposures, stepFor } from '../core/progress.js';
import { reason, fmt, unitOf } from '../core/coach.js';
import { roshi } from './roshi.js';
import { readTimer, clock } from '../core/timer.js';

export const noKg = ex => ex.load === 'body' || ex.load === 'band';
export const kgOr = kg => kg ? fmt(kg) : '?'; // chưa có số thì để trống cho sếp dò
export const r5 = r => r === 5 ? '5+' : r;
export const pair = (ex, s) => `${noKg(ex) ? '' : `${kgOr(s.kg)}×`}${s.reps}${ex.unit === 'sec' ? 's' : ''}`;
const SEGS = 30;
export const restShown = (a, now) => a.timer && now - a.timer.endAt < 600000;
export const segsOn = r => r.done ? 0 : Math.ceil(r.left / r.total * SEGS);

// Núm xoay: một nấc là một vạch, 20 nấc một vòng, xoay bao nhiêu vòng cũng được. Chừa vạch ở đáy cho hai phím cộng trừ
export const ANGLE = 18;
export const dialStep = (f, ex, steps) => f === 'kg' ? stepFor(ex, steps) : ex.unit === 'sec' ? 5 : 1;
export const dialAngle = (val, step) => Math.round(val / step * ANGLE * 100) / 100;
const TICKS = [...Array(20).keys()].filter(i => i < 7 || i > 13).map(i => { const a = i * ANGLE * Math.PI / 180, s = Math.sin(a), c = Math.cos(a); return `<line x1="${(50 + s * 41.5).toFixed(1)}" y1="${(50 - c * 41.5).toFixed(1)}" x2="${(50 + s * 47).toFixed(1)}" y2="${(50 - c * 47).toFixed(1)}"/>`; }).join('');
const FACE = html([`<svg viewBox="0 0 100 100" aria-hidden="true" style="stroke-linecap:butt">${TICKS}</svg>`]);
function dial(f, val, step, label, say, max) {
  return html`<div class="dial" data-dial="${f}">${FACE}
    <div class="knob" role="slider" tabindex="0" data-knob="${f}" aria-label="${say}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${val}" aria-valuetext="${fmt(val)} ${label}" style="--a:${dialAngle(val, step)}deg"><span class="n">${fmt(val)}</span><small>${label}</small></div>
    <button class="key dn" data-act="dial" data-f="${f}" data-v="-1" aria-label="Bớt ${say}">−</button><button class="key up" data-act="dial" data-f="${f}" data-v="1" aria-label="Thêm ${say}">+</button></div>`;
}

export function sessionView(st, now, ui) {
  const a = st.active, i = a.cur, it = a.items[i], ex = EX[it.ex], t = it.target, u = unitOf(ex), steps = st.settings.steps;
  const prev = exposures(st.sessions, it.ex)[0], next = pencil(st, i), draft = ui.draft || next, editing = ui.edit !== null;
  const done = itemDone(it), rows = Math.max(t.sets, it.sets.length + (ui.extra && !it.closed ? 1 : 0)), cur = editing ? ui.edit : (!done || ui.extra) ? it.sets.length : -1;
  const askable = cur >= 0 && !it.closed && !it.skipped;
  const nextI = a.items.findIndex((x, k) => k > i && !itemDone(x)), anyI = nextI >= 0 ? nextI : a.items.findIndex(x => !itemDone(x));
  const resting = restShown(a, now), r = resting ? readTimer(a.timer, now) : null;
  const note = ui.say?.i === i ? ui.say.text : it.closed ? 'Bài này sếp đã đổi sang bài khác. Phần đã tập vẫn giữ.' : it.skipped ? 'Hôm nay bỏ bài này.' : reason(ex, t) + (t.tired && !resting ? ' Hôm nay mệt nên bớt một set.' : '');
  const cell = k => {
    const s = it.sets[k], p = prev?.sets[k], now1 = k === cur;
    return html`<button class="set ${s ? 'did' : ''} ${now1 ? 'cur' : ''} ${ui.fresh === `${i}:${k}` ? 'fresh' : ''}" ${s ? html`data-act="edit-set" data-v="${k}" aria-label="Sửa set ${k + 1}, đã ghi ${pair(ex, s)}, dư ${r5(s.rir)}"` : html`disabled aria-label="Set ${k + 1}, dự kiến ${pair(ex, next)}"`}>Set ${k + 1}${s ? `, dư ${r5(s.rir)}` : ''}<span class="n">${pair(ex, s || next)}</span>${p ? `trước ${pair(ex, p)}` : 'lần đầu'}</button>`;
  };
  const top = html`<div class="top"><button data-act="leave">Tạm ra</button><button class="n" data-act="list" aria-label="Bài ${i + 1} trên ${a.items.length}, mở danh sách bài">${i + 1}/${a.items.length}</button><button class="red" data-act="signs">Dấu hiệu lạ</button></div>`;
  const tick1 = done && !editing && it.sets.length ? html`<svg class="tickmark" viewBox="0 0 26 22" aria-hidden="true"><path d="M3 12l7 7L23 3"/></svg>` : '', good = ui.say?.i === i && ui.say.tone === 'ok';
  const lcd = html`<section class="lcd">
    <div class="row soft"><span id="rest-t">${resting ? r.done ? html`<i class="live"></i>Hết giờ nghỉ, vào set` : a.planned?.move ? 'Nghỉ chuyển bài' : 'Đang nghỉ' : done && !editing ? 'Xong bài này' : ex.load === 'db' ? 'Kg tính mỗi tay' : ex.side ? 'Rep tính mỗi bên' : a.name}</span><span>${cur >= 0 ? `Set ${cur + 1} trên ${rows}` : `${it.sets.length} set`}</span></div>
    ${resting ? html`<div class="big" id="rest-n" role="timer">${r.done ? '+' + clock(r.over) : clock(r.left)}</div><div class="seg" id="rest-s" aria-hidden="true">${Array.from({ length: SEGS }, (_, k) => html`<i class="${k < segsOn(r) ? 'on' : ''}"></i>`)}</div>`
      : html`<div class="name" style="margin-top:8px">${tick1}${ex.name}</div><div class="big aimnum">${noKg(ex) ? '' : html`${kgOr(t.kg)}<small>kg</small>×`}${t.reps}${ex.unit === 'sec' ? html`<small>giây</small>` : ''}</div>`}
    ${resting ? html`<div class="who"><div><div class="name">${tick1}${ex.name}</div><p class="note" aria-live="polite">${note}</p></div>${roshi(done && good ? 'thumb' : ui.fresh && good ? 'nod' : 'curl')}</div>` : html`<p class="note" aria-live="polite">${note}</p>`}${resting ? '' : html`<p class="soft tall note">${ex.cue}</p>`}${it.note ? html`<p class="soft small" style="padding-bottom:8px">Ghi chú: ${it.note}</p>` : ''}
    <div class="sets">${Array.from({ length: rows }, (_, k) => cell(k))}</div></section>`;
  const keys = html`<div class="keys">${resting ? html`<button class="key" data-act="more-rest">+30 giây</button><button class="key" data-act="end-rest">Vào set</button>` : html`${it.closed ? '' : html`<button class="key" data-act="swap"><span>Máy bận?<br>Đổi bài</span></button>`}<button class="key" data-act="pain" ${it.pain ? html`aria-pressed="true"` : ''}>${it.pain ? 'Đã báo đau' : 'Bị đau'}</button>`}<button class="key" data-act="more">Thêm</button></div>`;
  if (!askable) {
    const left = a.items.map((x, k) => [x, k]).filter(([x, k]) => k !== i && !itemDone(x));
    return html`<main class="sess fin ${resting && !r.done ? 'resting' : ''} ${resting && r.done ? 'over' : ''}">${top}${lcd}${keys}
      ${left.length ? html`<ul class="mod">${left.map(([x, k]) => html`<li><button class="full" data-act="go" data-v="${k}"><span class="grow">${EX[x.ex].name}</span><span class="n">${x.target.sets}×${pair(EX[x.ex], x.target).split('×').pop()}</span></button></li>`)}</ul>` : ''}
      <div class="stack" style="flex:none">${anyI >= 0 ? html`<button class="key hot" data-act="go" data-v="${anyI}">Qua ${EX[a.items[anyI].ex].name}</button>` : html`<button class="key hot" data-act="finish">Kết thúc buổi tập</button>`}${it.closed || it.skipped ? '' : html`<button class="key" data-act="extra">Thêm một set bài này</button>`}</div></main>`;
  }
  return html`<main class="sess ${resting && !r.done ? 'resting' : ''} ${resting && r.done ? 'over' : ''}">${top}${lcd}${keys}
    <div class="dials ${noKg(ex) ? 'solo' : ''}">${noKg(ex) ? '' : dial('kg', draft.kg, dialStep('kg', ex, steps), ex.load === 'db' ? 'kg/tay' : 'kg', ex.load === 'db' ? 'tạ mỗi tay' : 'tạ', 500)}${dial('reps', draft.reps, dialStep('reps', ex, steps), u + (ex.side ? '/bên' : ''), 'số ' + u + (ex.side ? ' mỗi bên' : ''), 600)}</div>
    <div class="ask"><span>${editing ? `Sửa set ${ui.edit + 1}: còn dư mấy ${ex.unit === 'sec' ? 'nhịp 5 giây' : 'rep'}?` : ex.unit === 'sec' ? 'Còn giữ thêm được mấy nhịp 5 giây?' : 'Còn làm thêm được mấy rep?'}</span>${editing ? html`<button class="link red" data-act="del-set">Xoá set</button>` : ''}</div>
    <div class="rirs">${[0, 1, 2, 3, 4, 5].map(k => html`<button class="key ${k === t.rir ? 'aim' : ''}" data-act="log" data-v="${k}" aria-label="Ghi set, còn dư ${k}${k === 5 ? ' trở lên' : ''}, RPE ${10 - k}${k === t.rir ? ', đúng mức {HLV} xếp' : ''}">${r5(k)}</button>`)}</div></main>`;
}

export const moreSheet = st => {
  const it = st.active.items[st.active.cur], ex = EX[it.ex], t = it.target;
  return html`<h2>${ex.name}</h2><p>${ex.cue}</p><p class="soft small gap">Dư ${t.rir} rep là RPE ${10 - t.rir}. Chạm vào số giữa núm để gõ thẳng.</p>
    <div class="stack"><button class="key left" data-act="note"><b>${it.note ? 'Sửa ghi chú' : 'Ghi chú'}</b></button>${it.closed ? '' : html`<button class="key left" data-act="swap"><b>Đổi bài</b></button><button class="key left" data-act="pain"><span><b>${it.pain ? 'Bỏ báo đau' : 'Bị đau bài này'}</b></span></button><button class="key left" data-act="skip"><b>${it.skipped ? 'Tập lại bài này' : 'Bỏ bài này hôm nay'}</b></button>`}<button class="link mid" data-act="close">Đóng</button></div>`;
};
export const listSheet = st => {
  const a = st.active, p = sessionProgress(a);
  return html`<h2>${a.name}</h2><p class="soft">Đã xong ${p.did} trên ${p.planned} set.</p><div class="stack">${a.items.map((x, k) => html`<button class="key left" data-act="go" data-v="${k}" ${k === a.cur ? html`aria-current="true"` : ''}><span class="grow"><b>${EX[x.ex].name}</b></span><span class="n">${x.closed ? 'đã đổi' : x.skipped ? 'bỏ' : `${x.sets.length}/${x.target.sets}`}</span></button>`)}<button class="link mid" data-act="close">Đóng</button></div>`;
};
export const leaveSheet = st => html`<h2>Tạm ra khỏi buổi?</h2><div class="stack"><button class="key" data-act="pause">Lát tập tiếp</button>${canUndo(st) ? html`<button class="key" data-act="undo-coach">Đổi về giáo án sẵn</button>` : ''}<button class="key" data-act="finish">Kết thúc buổi tập ở đây</button><button class="link mid red" data-act="ask-cancel">Bỏ buổi này, không ghi</button><button class="link mid" data-act="close">Quay lại tập</button></div>`;
const lastText = (st, id) => { const e = exposures(st.sessions, id)[0], s = e?.sets[e.sets.length - 1]; return s ? `Lần trước ${noKg(EX[id]) ? '' : `${fmt(s.kg)} kg × `}${s.reps}, dư ${r5(s.rir)}` : noKg(EX[id]) ? 'Chưa tập lần nào' : 'Chưa tập lần nào, sếp tự dò tạ'; };
export const swapSheet = st => {
  const it = st.active.items[st.active.cur], ids = swapOptions(st, st.active.cur);
  return html`<h2>Máy bận? Đổi ${EX[it.ex].name}</h2>${ids.length ? html`<p class="soft">Cùng nhóm cơ và hợp chỗ tập của sếp.</p><div class="stack">${ids.map(id => html`<button class="key left" data-act="do-swap" data-v="${id}"><span><b>${EX[id].name}</b><small>${lastText(st, id)}</small></span></button>`)}</div>` : html`<p>Hết bài thay hợp dụng cụ rồi. Sếp bỏ bài này cũng được.</p>`}
    <button class="sw gap" role="switch" data-act="toggle" aria-checked="false" id="forever"><i></i><span>Từ nay luôn dùng bài mới<small>Không bật thì chỉ đổi hôm nay</small></span></button><button class="link mid" data-act="close">Thôi</button>`;
};
