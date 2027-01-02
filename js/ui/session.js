import { WHYS } from '../core/insight.js';
import { html } from './dom.js';
import { EX, MUSCLES } from '../core/exercises.js';
import { pencil, itemDone, sessionProgress, swapOptions, addOptions, canUndo } from '../core/engine.js';
import { exposures, stepFor } from '../core/progress.js';
import { reason, fmt, unitOf } from '../core/coach.js';
import { title, roshi, speed, ARROW } from './art.js';
import { warmOf, warmPlan } from '../core/warm.js';
import { readTimer, clock } from '../core/timer.js';

export const noKg = ex => ex.load === 'body' || ex.load === 'band';
export const kgOr = kg => kg ? fmt(kg) : '?'; // chưa có số thì để trống cho sếp dò
export const r5 = r => r === 5 ? '5+' : r;
export const pair = (ex, s) => `${noKg(ex) ? '' : `${kgOr(s.kg)}×`}${s.reps}${ex.unit === 'sec' ? 's' : ''}`;
const SEGS = 30;
export const restShown = (a, now) => a.timer && now - a.timer.endAt < 600000;
export const segsOn = r => r.done ? 0 : Math.ceil(r.left / r.total * SEGS);

// Thước trượt: kéo ngang, một vạch là một nấc. Vạch giữa là số đang chọn.
export const PX = 11;
export const dialStep = (f, ex, steps) => f === 'kg' ? stepFor(ex, steps) : ex.unit === 'sec' ? 5 : 1;
export const ruleX = (val, step) => Math.round(-val / step * PX * 100) / 100;
function dial(f, val, step, label, say, max) {
  return html`<div class="pan ${f}"><div class="knob" role="slider" tabindex="0" data-knob="${f}" aria-label="${say}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${val}" aria-valuetext="${fmt(val)} ${label}" style="--x:${ruleX(val, step)}px"><span class="num">${fmt(val)}</span><i class="rule" aria-hidden="true"></i><small>${label}</small></div>
    <button class="dn" data-act="dial" data-f="${f}" data-v="-1" aria-label="Bớt ${say}">−</button><button class="up" data-act="dial" data-f="${f}" data-v="1" aria-label="Thêm ${say}">+</button></div>`;
}
const band = ex => html`<div class="band"><h1 class="name">${ex.name}</h1><p>${ex.cue || 'Bài sếp tự thêm. Chạm vào tên bài để ghi cách tập.'}</p></div>`;
const goal = (ex, t) => `${noKg(ex) ? '' : `${kgOr(t.kg)} kg × `}${t.reps}${ex.unit === 'sec' ? ' giây' : ''}`;

export function sessionView(st, now, ui) {
  const a = st.active, i = a.cur, it = a.items[i], ex = EX[it.ex], t = it.target, u = unitOf(ex), steps = st.settings.steps;
  const prev = exposures(st.sessions, it.ex)[0], next = pencil(st, i), draft = ui.draft || next, editing = ui.edit !== null;
  const done = itemDone(it), rows = Math.max(t.sets, it.sets.length + (ui.extra && !it.closed ? 1 : 0)), cur = editing ? ui.edit : (!done || ui.extra) ? it.sets.length : -1;
  const askable = cur >= 0 && !it.closed && !it.skipped;
  const nextI = a.items.findIndex((x, k) => k > i && !itemDone(x)), anyI = nextI >= 0 ? nextI : a.items.findIndex(x => !itemDone(x));
  const resting = restShown(a, now) && !editing && !ui.extra && (askable || anyI >= 0), r = resting ? readTimer(a.timer, now) : null;
  const note = ui.say?.i === i ? ui.say.text : it.closed ? 'Bài này sếp đã đổi sang bài khác. Phần đã tập vẫn giữ.' : it.skipped ? 'Hôm nay bỏ bài này.' : reason(ex, t) + (t.tired && !resting ? ' Hôm nay mệt nên bớt một set.' : '');
  const cell = k => {
    const s = it.sets[k], p = prev?.sets[k], now1 = k === cur;
    return html`<button class="set ${s ? 'did' : ''} ${now1 ? 'cur' : ''} ${ui.fresh === `${i}:${k}` ? 'fresh' : ''}" ${s ? html`data-act="edit-set" data-v="${k}" aria-label="Sửa set ${k + 1}, đã ghi ${pair(ex, s)}, dư ${r5(s.rir)}"` : html`disabled aria-label="Set ${k + 1}, dự kiến ${pair(ex, next)}"`}>Set ${k + 1}${s ? `, dư ${r5(s.rir)}` : ''}<span class="n">${pair(ex, s || next)}</span>${p ? `trước ${pair(ex, p)}` : 'lần đầu'}</button>`;
  };
  const top = html`<div class="top"><button class="chip" data-act="leave">Tạm ra</button><button class="chip n" data-act="list" aria-label="Bài ${i + 1} trên ${a.items.length}, mở danh sách bài">${i + 1}/${a.items.length}</button><button class="chip red" data-act="signs">Dấu hiệu lạ</button></div>`;
  const once = a.dayKey === 'F0' && t.sets === 1; // buổi làm quen: bài một set thì không mời thêm
  // khởi động: trước set đầu của bài có tạ đầu tiên
  const w = warmOf(st, i), hot = resting && it.warm > 0 && !it.sets.length, wl = warmPlan(st, i), wk = s => `${s.probe?.toLowerCase() || s.label || (s.kg ? `${fmt(s.kg)} kg` : 'tạ thật nhẹ')} × ${s.reps}`;
  const didW = it.probed ?? it.warm ?? 0;
  const warms = html`<div class="sets">${wl.map((s, k) => html`<div class="set ${k < didW ? 'did' : ''} ${w && k === w.k ? 'cur' : ''}">${s.probe ? 'Nháp' : 'Nhẹ'} ${k + 1}${k < didW ? ', xong' : ''}<span class="n">${s.probe ? `?×${s.reps}` : s.label ? `×${s.reps}` : s.kg ? `${fmt(s.kg)}×${s.reps}` : `?×${s.reps}`}</span>${(s.probe || s.label || 'không ghi sổ').toLowerCase()}</div>`)}</div>`;
  const sets = hot ? warms : html`<div class="sets">${Array.from({ length: rows }, (_, k) => cell(k))}</div>`, mine = it.note ? html`<p class="soft small">Ghi chú: ${it.note}</p>` : '';
  if (resting) { // đang nghỉ: cả màn là đồng hồ. Xong bài thì giới thiệu luôn bài kế
    const k = done ? anyI : i, nx = a.items[k], ne = EX[nx.ex], what = html`<div class="next"><b data-fit="22,16">${ne.name}</b><span>${hot && w ? `Kế tiếp: ${w.now.probe ? 'nháp' : 'lượt nhẹ'} ${w.k + 1}, ${wk(w.now)}` : `${done ? 'Bài kế' : `Kế tiếp: set ${cur + 1}`}, ${goal(ne, done ? nx.target : next)}`}${ne.load === 'db' ? ' mỗi tay' : ne.side ? ' mỗi bên' : ''}</span></div>`;
    if (r.done) return html`<main class="sess over">${speed()}${roshi('het')}${top}<div class="shout" aria-hidden="true"><span>Vào</span><span>set!</span></div><section class="lcd"><div class="row"><span id="rest-t">Hết giờ nghỉ</span><span class="n" id="rest-n" role="timer">+${clock(r.over)}</span></div>${what}</section><div class="act"><button class="main" data-act="end-rest"><span>Bắt đầu</span>${ARROW}</button></div></main>`;
    return html`<main class="sess resting"><div class="tone"></div>${roshi('nhin')}${top}<p class="bubble note" aria-live="polite">${note}</p>
      <div class="clock"><div class="ahead">${title(ne.name, '', 44)}</div><div class="big" id="rest-n" role="timer">${clock(r.left)}</div></div><section class="lcd"><div class="seg" id="rest-s" aria-hidden="true">${Array.from({ length: SEGS }, (_, k) => html`<i class="${k < segsOn(r) ? 'on' : ''}"></i>`)}</div><div class="row">${what}${hot && w?.now.probe ? html`<button class="key mini" data-act="probe-stop">Vừa sức</button>` : html`<button class="key mini" data-act="more">Thêm</button>`}</div><p class="soft small" id="rest-t">${hot ? wl[0]?.probe ? w ? 'Nếu vừa sức rồi thì bấm Vừa sức để dừng dò' : 'Dò tạ xong, nghỉ 2 phút' : 'Đang khởi động' : a.planned?.move ? 'Nghỉ chuyển bài' : done ? 'Xong bài này, đang nghỉ' : 'Đang nghỉ'}${hot ? wl[0]?.probe ? '' : ', set nhẹ không ghi vào sổ' : ', chạm vào set để sửa'}</p>${mine}${sets}</section>
      <div class="act"><button class="side" data-act="more-rest" aria-label="Nghỉ thêm 30 giây"><span>+30</span></button><button class="main" data-act="end-rest"><span data-fit="24,17">${done ? 'Vào bài kế' : hot && w ? 'Lượt kế' : 'Vào set'}</span>${ARROW}</button></div></main>`;
  }
  const hero = html`<button class="hero" data-act="more" aria-label="Xem cách tập ${ex.name}"><div class="tone"></div>${title(ex.name)}</button>${top}${band(ex)}`;
  const status = done && !editing && !ui.extra ? 'Xong bài này' : ex.load === 'db' ? 'Kg tính mỗi tay' : ex.side ? 'Rep tính mỗi bên' : a.name;
  const lcd = html`<section class="lcd"><div class="row"><b class="aimnum">${cur >= 0 ? `Set ${cur + 1} trên ${rows}, ` : ''}${goal(ex, t)}</b><span class="soft small">${status}</span></div><p class="note" aria-live="polite">${note}</p>${mine}${sets}</section>`;
  const keys = html`<div class="keys">${it.closed ? '' : html`<button class="key" data-act="swap">Đổi bài</button>`}<button class="key" data-act="pain" ${it.pain ? html`aria-pressed="true"` : ''}>${it.pain ? 'Đã báo đau' : 'Bị đau'}</button><button class="key" data-act="more">Thêm</button></div>`;
  if (!askable) {
    const left = a.items.map((x, k) => [x, k]).filter(([x, k]) => k !== i && !itemDone(x));
    return html`<main class="sess fin">${hero}${lcd}${keys}
      ${left.length ? html`<ul class="mod">${left.map(([x, k]) => html`<li><button class="full" data-act="go" data-v="${k}"><span class="grow">${EX[x.ex].name}</span><span class="n">${x.target.sets}×${pair(EX[x.ex], x.target).split('×').pop()}</span></button></li>`)}</ul>` : html`<div class="grow"></div>`}
      ${it.closed || it.skipped || once ? '' : html`<button class="link mid" data-act="extra">Thêm một set bài này</button>`}<div class="act">${anyI >= 0 ? html`<button class="main" data-act="go" data-v="${anyI}"><span data-fit="25,15">Qua ${EX[a.items[anyI].ex].name}</span>${ARROW}</button>` : html`<button class="main" data-act="finish"><span>Kết thúc buổi tập</span>${ARROW}</button>`}</div></main>`;
  }
  if (w && !editing) return html`<main class="sess log warm">${hero}<section class="lcd"><div class="row"><b class="aimnum">${w.now.probe ? 'Nháp' : 'Khởi động'} ${w.k + 1} trên ${wl.length}</b><span class="soft small">${ex.load === 'db' ? 'Kg tính mỗi tay' : ex.side ? 'Rep tính mỗi bên' : a.name}</span></div><p class="note" aria-live="polite">${w.now.probe ? 'Dò tạ, không ghi sổ. Thấy vừa sức thì dừng dò, không cần làm đủ 3 set nháp.' : 'Làm nhẹ, chậm và đều cho khớp nóng lên. Lượt này không ghi vào sổ.'}</p>${warms}</section>${keys}
    <div class="dials still"><div class="pan kg"><div class="knob"><span class="num ${w.now.kg && !w.now.label ? '' : 'word'}">${w.now.label ? 'Không' : w.now.kg ? fmt(w.now.kg) : w.k ? '+1' : 'Nhẹ'}</span><small>${w.now.label ? w.now.label.toLowerCase() : w.now.kg ? ex.load === 'db' ? 'kg mỗi tay' : 'kg' : w.k ? 'nấc tạ' : 'sếp tự chọn'}</small></div></div><div class="pan reps"><div class="knob"><span class="num">${w.now.reps}</span><small>rep${ex.side ? ' mỗi bên' : ''}</small></div></div></div>
    <div class="act"><button class="side skip" data-act="warm-off"><span>Bỏ qua</span></button><button class="main" data-act="warm"><span data-fit="24,15">${w.now.probe ? 'Xong nháp' : 'Xong lượt'}</span>${ARROW}</button></div></main>`;
  return html`<main class="sess log">${hero}${lcd}${keys}
    <div class="dials ${noKg(ex) ? 'solo' : ''}">${noKg(ex) ? '' : dial('kg', draft.kg, dialStep('kg', ex, steps), ex.load === 'db' ? 'kg mỗi tay' : 'kg', ex.load === 'db' ? 'tạ mỗi tay' : 'tạ', 500)}${dial('reps', draft.reps, dialStep('reps', ex, steps), u + (ex.side ? ' mỗi bên' : ''), 'số ' + u + (ex.side ? ' mỗi bên' : ''), 600)}</div>
    <div class="ask"><span>${editing ? `Sửa set ${ui.edit + 1}: còn dư mấy ${ex.unit === 'sec' ? 'nhịp 5 giây' : 'rep'}?` : ex.unit === 'sec' ? 'Còn giữ thêm được mấy nhịp 5 giây?' : 'Còn làm thêm được mấy rep?'}</span>${editing ? html`<button class="link red" data-act="del-set">Xoá set</button>` : ''}</div>
    <div class="rirs">${[0, 1, 2, 3, 4, 5].map(k => html`<button class="key ${k === t.rir ? 'aim' : ''}" data-act="log" data-v="${k}" aria-label="Ghi set, còn dư ${k}${k === 5 ? ' trở lên' : ''}, RPE ${10 - k}${k === t.rir ? ', đúng mức {HLV} xếp' : ''}">${r5(k)}</button>`)}</div></main>`;
}

export const moreSheet = st => {
  const it = st.active.items[st.active.cur], ex = EX[it.ex], t = it.target;
  return html`<h2>${ex.name}</h2>${ex.cue ? html`<p>${ex.cue}</p>` : ''}<p class="soft small gap">Dư ${t.rir} rep là RPE ${10 - t.rir}. Kéo ngang để đổi số, chạm vào số để gõ thẳng.</p>
    <div class="stack"><button class="key left" data-act="note"><b>${it.note ? 'Sửa ghi chú' : 'Ghi chú'}</b></button>${it.closed ? '' : html`<button class="key left" data-act="swap"><b>Đổi bài</b></button><button class="key left" data-act="pain"><span><b>${it.pain ? 'Bỏ báo đau' : 'Bị đau bài này'}</b></span></button><button class="key left" data-act="skip"><b>${it.skipped ? 'Tập lại bài này' : 'Bỏ bài này hôm nay'}</b></button>`}${itemDone(it) && !it.closed && !it.skipped && !(st.active.dayKey === 'F0' && t.sets === 1) ? html`<button class="key left" data-act="extra"><b>Thêm một set bài này</b></button>` : ''}${ex.custom ? html`<button class="key left" data-act="edit-ex" data-v="${ex.id}"><b>Sửa tên và cách tập</b></button>` : ''}<button class="key left" data-act="pick"><b>Thêm bài khác vào buổi</b></button><button class="link mid" data-act="close">Đóng</button></div>`;
};
export const listSheet = st => {
  const a = st.active, p = sessionProgress(a);
  return html`<h2>${a.name}</h2><p class="soft">Đã xong ${p.did} trên ${p.planned} set.</p><div class="stack">${a.items.map((x, k) => html`<button class="key left" data-act="go" data-v="${k}" ${k === a.cur ? html`aria-current="true"` : ''}><span class="grow"><b>${EX[x.ex].name}</b></span><span class="n">${x.closed ? 'đã đổi' : x.skipped ? 'bỏ' : `${x.sets.length}/${x.target.sets}`}</span></button>`)}<button class="key" data-act="pick">Thêm bài khác vào buổi</button><button class="link mid" data-act="close">Đóng</button></div>`;
};
export const leaveSheet = st => html`<h2>Tạm ra khỏi buổi?</h2><div class="stack"><button class="key" data-act="pause">Lát tập tiếp</button>${canUndo(st) ? html`<button class="key" data-act="undo-coach">Đổi về giáo án sẵn</button>` : ''}<button class="key" data-act="finish">Kết thúc buổi tập ở đây</button><button class="link mid red" data-act="ask-cancel">Bỏ buổi này, không ghi</button><button class="link mid" data-act="close">Quay lại tập</button></div>`;
const lastText = (st, id) => { const e = exposures(st.sessions, id)[0], s = e?.sets[e.sets.length - 1]; return s ? `Lần trước ${noKg(EX[id]) ? '' : `${fmt(s.kg)} kg × `}${s.reps}, dư ${r5(s.rir)}` : noKg(EX[id]) ? 'Chưa tập lần nào' : 'Chưa tập lần nào, sếp tự dò tạ'; };
export const swapSheet = st => {
  const it = st.active.items[st.active.cur], ids = swapOptions(st, st.active.cur);
  return html`<h2>Đổi ${EX[it.ex].name}</h2>${ids.length ? html`<p class="soft">Vì sao đổi? Không chọn cũng được.</p><div class="two whys">${Object.entries(WHYS).map(([k, t]) => html`<button class="key" data-act="why" data-v="${k}" aria-pressed="false">${t}</button>`)}</div><h3>Đổi sang</h3><div class="stack">${ids.map(id => html`<button class="key left" data-act="do-swap" data-v="${id}"><span><b>${EX[id].name}</b><small>${lastText(st, id)}</small></span></button>`)}</div>` : html`<p>Hết bài thay hợp dụng cụ rồi. Sếp bỏ bài này cũng được.</p>`}
    <button class="sw gap" role="switch" data-act="toggle" aria-checked="false" id="forever"><i></i><span>Từ nay luôn dùng bài mới<small>Không bật thì chỉ đổi hôm nay</small></span></button><button class="key gap" data-act="new-ex" data-v="swap">Máy khác: thêm bài mới</button><button class="link mid" data-act="close">Thôi</button>`;
};
export const skipSheet = st => html`<h2>Bỏ ${EX[st.active.items[st.active.cur].ex].name}?</h2><p class="soft">Chọn lý do là bỏ luôn bài này hôm nay.</p><div class="two">${Object.entries(WHYS).map(([k, t]) => html`<button class="key" data-act="do-skip" data-v="${k}">${t}</button>`)}</div><div class="stack"><button class="key" data-act="do-skip" data-v="">Bỏ, không ghi lý do</button><button class="link mid" data-act="close">Quay lại</button></div>`;
// Chọn bài thêm vào buổi: bài sếp tự thêm đứng đầu, rồi tới kho theo nhóm cơ
export const pickSheet = (st, mus) => {
  const ids = addOptions(st), list = ids.filter(id => mus === 'own' ? EX[id].custom : EX[id].muscle === mus), own = ids.some(id => EX[id].custom);
  return html`<h2>Thêm bài vào buổi</h2><div class="chips inset">${[...(own ? [['own', 'Sếp thêm']] : []), ...Object.entries(MUSCLES)].map(([k, t]) => html`<button class="key" data-act="pick" data-v="${k}" aria-pressed="${k === mus}">${t}</button>`)}</div>
    <div class="stack">${list.map(id => html`<button class="key left" data-act="do-add" data-v="${id}"><span><b>${EX[id].name}</b><small>${lastText(st, id)}</small></span></button>`)}${list.length ? '' : html`<p class="soft">Nhóm này hết bài hợp với sếp hôm nay.</p>`}<button class="key hot" data-act="new-ex" data-v="add">Thêm bài mới</button><button class="link mid" data-act="close">Thôi</button></div>`;
};
