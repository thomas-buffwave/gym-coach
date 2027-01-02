import { verdict, highlight, WHERE } from '../core/insight.js';
import { html, dateLong, dateShort } from './dom.js';
import { restDays } from '../core/safety.js';
import { where, comeback, perWeek, isRound, rounds, roundNo, CAPS, DOW } from '../core/round.js';
import { EX, EXERCISES, MUSCLES, SLOTS, LOADS, customs } from '../core/exercises.js';
import { WEEKS, ROUTE, stageAt, phaseAt, proteinRange, sessionMinutes, prescribe, PLACES } from '../core/plan.js';
import { preview, nextRules, currentWeight, sessionProgress, replaceOptions } from '../core/engine.js';
import { reason, fmt, big, unitOf, sessionVerdict, signAdvice, SIGNS } from '../core/coach.js';
import * as S from '../core/stats.js';
import { restList, clock } from '../core/timer.js';
import { DAY, dayKey, nextTarget } from '../core/progress.js';
import { DOWS } from './onboarding.js';
import { title, roshi, speed, ARROW } from './art.js';
import { noKg, r5, pair } from './session.js';
import { shareSwitches } from './buu.js';
import { prepare, hasPrep } from '../core/exchange.js';

export const tabs = cur => html`<nav class="tabs"><div>${[['today', 'Hôm nay'], ['plan', 'Giáo án'], ['progress', 'Tiến bộ'], ['book', 'Sổ']].map(([k, t]) => html`<button class="key" data-act="tab" data-v="${k}" ${k === cur ? html`aria-current="page"` : ''}>${t}</button>`)}</div></nav>`;
const dm = ms => { const d = new Date(ms); return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`; };
const dow = ms => dateLong(ms).split(',')[0];
const aim = (ex, t) => html`<span class="n">${t.sets}×${t.reps}${t.hi > t.reps && ['first', 'base'].includes(t.code) ? `–${t.hi}` : ''}${ex.unit === 'sec' ? 's' : ''}${noKg(ex) || !t.kg ? '' : ` ${fmt(t.kg)}kg`}</span>`;
const exRow = (it, i) => { const ex = EX[it.ex], sub = [ex.load === 'db' && 'mỗi tay', ex.side && 'mỗi bên'].filter(Boolean).join(', '); return html`<li><button class="full" data-act="bai" data-v="${it.ex}"><span class="no" aria-hidden="true">${i + 1}</span><span class="grow"><b class="tt">${ex.name}</b>${sub ? html`<br><span class="soft small">${sub}</span>` : ''}</span>${aim(ex, it.target)}</button></li>`; };
const meter = (on, n) => html`<div class="meter" aria-hidden="true">${Array.from({ length: n }, (_, i) => html`<i class="${i < on ? 'on' : ''}"></i>`)}</div>`;

// Trang bìa: Roshi trên nền cam, băng đen ghi tên buổi
const cover = (who, l, rr, title, side, body) => html`<section class="lcd cover"><div class="art ${who}">${who === 'gong' ? speed() : ''}${roshi(who)}<div class="top2">${l}${rr}</div></div><div class="strip"><div class="big"><span data-fit="36,25">${title}</span></div>${side ? html`<div class="side2">${side}</div>` : ''}</div><div class="under">${body}</div></section>`;
export function backupLine(st, now) {
  const n = st.sessions.filter(s => !st.lastBackup || s.startedAt > st.lastBackup).length;
  const days = st.lastBackup ? Math.floor((now - st.lastBackup) / DAY) : null;
  const due = n > 0 && (st.lastBackup ? days >= 7 : n >= 1);
  return { due, text: st.lastBackup ? `Sao lưu gần nhất: ${dateLong(st.lastBackup)}${n ? `, còn ${n} buổi chưa cất` : ''}` : 'Chưa sao lưu lần nào' };
}

function daily(st, now) {
  const w = S.waterToday(st, now), goal = st.profile.waterGoal ? st.profile.waterGoal * 1000 : null, behind = goal ? S.waterPace(goal, now) - w : 0;
  const steps = st.days[dayKey(now)]?.steps || 0, avg = S.stepsAvg(st, now), kg = currentWeight(st), cells = goal ? Math.min(20, Math.ceil(goal / 250)) : 0;
  return html`<h2>Trong ngày</h2><div class="mod pad"><div class="row"><span><span class="soft">Nước</span><br><span class="n xl" id="water">${fmt(w / 1000)}</span> <span class="soft">${goal ? `trên ${fmt(goal / 1000)} ` : ''}lít</span></span><button class="link" data-act="water" data-v="-250" ${w ? '' : 'hidden'}>Bớt 250</button></div>
      ${goal ? meter(Math.floor(w / 250), cells) : ''}${behind >= 500 ? html`<p class="gap">Đang chậm nhịp. Uống một cốc rồi chia đều phần còn lại, đừng dồn một lúc.</p>` : ''}</div>
    <div class="keys gap"><button class="key" data-act="water" data-v="250">+250 ml</button><button class="key" data-act="water" data-v="500">+500 ml</button></div>
    <ul class="mod" style="margin-top:14px"><li><span class="grow">Bước chân${avg ? html`<br><span class="soft small">Trung bình 7 ngày ${big(avg)}</span>` : ''}</span><span class="${steps ? 'n' : 'soft'}" id="steps">${steps ? big(steps) : 'chưa ghi'}</span><button class="key mini" data-act="ask-steps">Ghi</button></li>
    <li><span class="grow">Cân nặng</span><span class="${kg ? 'n' : 'soft'}">${kg ? `${fmt(kg)}kg` : 'chưa cân'}</span><button class="key mini" data-act="ask-weight">Ghi</button></li></ul>`;
}

export function holdView(st) {
  const a = signAdvice(st.hold.signs);
  return html`<main class="page"><div class="head"><span class="soft">${dateLong(st.hold.at)}</span></div><h1 class="red">${a.title}</h1><p style="margin:12px 0 16px">${a.text}</p>
    <ul class="mod">${st.hold.signs.map(s => html`<li><b>${SIGNS.find(x => x.id === s)?.text}</b></li>`)}</ul>
    <p style="margin:16px 0">{HLV} khoá các buổi tập cho tới khi bác sĩ xem xong. {HLV} không đoán bệnh được đâu sếp.</p>
    <div class="stack">${a.urgent ? html`<a class="key stop" href="tel:115">Gọi 115</a>` : ''}<button class="key" data-act="unhold">Bác sĩ đã xem và cho tập lại</button></div></main>`;
}

const sync = ui => html`<p class="sync" id="sync" role="status">${ui.syncText}</p>`;
export function todayView(st, now, ui) {
  const bk = backupLine(st, now), linked = !!ui.link?.ready;
  const date = html`<span class="chip">${dow(now)}, ${dm(now)}</span>`, head = html`${ui.update ? html`<button class="key hot" style="margin:14px 0" data-act="reload">Có bản app mới, bấm để cập nhật</button>` : ''}`;
  const tail = html`${daily(st, now)}${sync(ui)}${bk.due ? html`<p class="small gap"><span class="soft">${bk.text}.</span> <button class="link" data-act="export">Sao lưu ngay</button></p>` : ''}`;
  if (st.plan.blocked) return html`<main class="page">${cover('gay', date, '', 'Chưa tập tạ', '', html`<p>${st.plan.why[0]}</p>`)}${head}<button class="key" style="margin-top:14px" data-act="edit-profile">Bác sĩ cho tập rồi</button>${tail}</main>`;
  const p = preview(st, now), round = isRound(st), stop = round ? nextRules(st, now).stop : null, isDay = round ? !stop && !p.wait : !st.profile.dows.length || st.profile.dows.includes(new Date(now).getDay()), last = st.sessions[st.sessions.length - 1];
  const doneToday = last && dayKey(last.startedAt) === dayKey(now) && last.counted, close = last && !doneToday && last.counted && now - last.endedAt < 36 * 3600e3;
  const pr = linked && hasPrep(st) && !doneToday ? prepare(st, now) : null, buu = pr?.src === 'buu'; if (buu) p.items = pr.items.map(({ slot, ex, ...t }) => ({ slot, ex, side: EX[ex].side, target: t }));
  const rest = doneToday || !isDay, plan = p.items.reduce((t, i) => t + i.target.sets, 0);
  const title = doneToday ? 'Xong rồi' : !isDay ? 'Ngày nghỉ' : p.day.name;
  const note = doneToday ? `Hôm nay tập đủ rồi sếp. Kế tiếp là ${p.day.name}.` : stop ? `${stop} Kế tiếp là ${p.day.name}.` : p.wait ? `Vòng này chỉ còn Leg, mà đang sát ngày đá bóng. Nghỉ, ${DOW[(st.profile.ball + 2) % 7]} tập Leg.` : !isDay ? `Đi bộ 30 phút, nhịp vẫn nói chuyện được. ${p.day.name} để dành cho ngày tập tới.` : buu ? pr.note : p.first ? p.day.note : round && !p.first && restDays(st.sessions, now) >= 5 ? cameBack(restDays(st.sessions, now)) : close ? 'Mới tập hôm qua. Còn mỏi thì dời sang mai, không mất gì cả.' : p.moved ? `Leg dời lại vì sát ngày đá bóng, hôm nay tập ${p.day.name} trước.` : round && p.phase.sets > 2 ? `Giữ hai set mỗi bài, còn dư ${p.phase.rir} rep. {HLV} duyệt bài nào thì bài đó mới lên ba set.` : p.phase.note;
  const from = p.week < WEEKS.length ? 0 : WEEKS.length + Math.floor((p.week - WEEKS.length) / 4) * 4, count = p.week < WEEKS.length ? WEEKS.length : 4, size = st.plan.days.length, past = round ? size - p.left.length : 0;
  const weeks = round ? html`<span class="chip">${p.first ? 'Buổi mở đầu' : `Vòng ${roundNo(st, p.day)}`}, ${p.phase.name.toLowerCase()}</span>` : html`<span class="chip">Tuần ${p.week + 1}${p.week < WEEKS.length ? `/${WEEKS.length}` : ''}, ${p.phase.name.toLowerCase()}</span>`;
  const body = html`<div class="dots" aria-hidden="true">${Array.from({ length: round ? size : count }, (_, k) => html`<i class="${round ? k < past ? 'on' : k === past && !p.first ? 'now' : '' : from + k < p.week ? 'on' : from + k === p.week ? 'now' : ''}"></i>`)}</div>${buu ? html`<p class="soft">{HLV} đã xếp sẵn</p>` : linked && last ? html`<p class="soft">Bản tạm, app tự xếp</p>` : ''}<p>${note}</p>${round && p.route.over ? html`<p class="soft gap">Xong lộ trình 12 vòng. Chờ {HLV} soạn lộ trình mới.</p>` : ''}${st.easeLeft ? html`<p class="soft gap">Đang tập nhẹ sau khi phải dừng.</p>` : ''}`;
  return html`<main class="page ${rest ? '' : linked ? 'cta2' : 'cta'}">${cover(doneToday ? 'gong' : 'gay', date, weeks, title, rest ? '' : html`<b class="num">${plan}</b>set<br>${sessionMinutes(p.items)} phút`, body)}${head}
    <ul class="mod" style="margin-top:12px">${p.items.map(exRow)}</ul>
    ${rest ? html`<button class="key" style="margin-top:12px" data-act="${linked ? 'checkin-make' : 'checkin'}">Vẫn muốn tập ${p.day.name}</button>` : ''}
    ${tail}</main>${rest ? '' : html`<div class="foot up"><div class="stack">${linked ? html`<button class="key" data-act="checkin">Tập theo giáo án sẵn</button><button class="main" data-act="checkin-make"><span data-fit="25,18">Tạo buổi tập hôm nay</span>${ARROW}</button>` : html`<button class="main" data-act="checkin"><span>Vào tập</span>${ARROW}</button>`}</div></div>`}`;
}
const cameBack = g => g > 28 ? `Nghỉ ${g} ngày rồi nên làm quen lại từ đầu: tạ còn khoảng bảy phần mười.` : g > 14 ? `Nghỉ ${g} ngày rồi nên tạ còn khoảng tám phần mười, mỗi bài tối đa hai set.` : g > 7 ? `Nghỉ ${g} ngày rồi nên bớt một set mỗi bài, tạ còn khoảng chín phần mười. Bài nhẹ thì giữ tạ, bớt rep.` : `Nghỉ ${g} ngày rồi nên giữ tạ và bớt một set mỗi bài.`;
export function resumeView(st) {
  const a = st.active, p = sessionProgress(a);
  return html`<main class="page">${cover('nhin', html`<span class="chip">${dateLong(a.startedAt)}</span>`, '', `${a.name} đang dở`, '', html`<div class="row" style="align-items:flex-end;justify-content:flex-start;gap:12px;padding-top:16px"><span class="num" style="font-size:72px">${p.did}/${p.planned}</span><span>set</span></div><div class="seg gap" aria-hidden="true">${Array.from({ length: p.planned }, (_, k) => html`<i class="${k < p.did ? 'did' : ''}"></i>`)}</div><p style="margin-top:14px">{HLV} giữ nguyên chỗ sếp dừng.</p>`)}<div class="stack" style="margin-top:14px"><button class="main" data-act="resume"><span>Tập tiếp</span>${ARROW}</button><button class="key" data-act="finish">Kết thúc buổi tập ở đây</button></div></main>`;
}

export const signsSheet = sel => html`<h2>Dấu hiệu nào?</h2><p class="soft">Chọn hết những gì sếp đang thấy.</p><div class="stack">${SIGNS.map(s => html`<button class="key left" data-act="sign" data-v="${s.id}" aria-pressed="${sel.includes(s.id)}"><b>${s.text}</b></button>`)}</div>
  <div class="stack"><button class="key stop" data-act="halt" ${sel.length ? '' : 'disabled'}>Dừng tập</button><button class="link mid" data-act="close">Không có dấu hiệu nào</button></div>`;

// Lộ trình 12 vòng: mỗi dòng một đợt, mỗi ô một vòng. Sang đợt sau phải đủ cả số buổi lẫn số ngày
function routeList(w) {
  const r = w.route, size = 5, first = r.over ? ROUTE.length + Math.floor((r.i - ROUTE.length) / 2) * 2 : 0; let n = 1;
  return html`<h2>${r.over ? 'Chờ lộ trình mới' : 'Lộ trình 12 vòng'}</h2>${r.over ? html`<p class="soft">Xong 12 vòng rồi. Trong lúc {HLV} xem số liệu để soạn tiếp, app lặp bốn vòng tăng dần rồi một vòng nhẹ.</p>` : r.again ? html`<p class="soft">Vừa nghỉ hơn bốn tuần nên lộ trình đi lại từ đầu.</p>` : ''}<div class="mod weeks route">${Array.from({ length: r.over ? 2 : ROUTE.length }, (_, k) => {
    const i = first + k, s = stageAt(i), a = n, cur = i === r.i; n += s.n; const full = Math.max(0, r.did - r.extra);
    return html`<div class="wk"><span class="n">${s.n > 1 ? `${a}–${a + s.n - 1}` : a}</span><span><b>${s.phase.name}</b><br><span class="soft small">${s.phase.less ? 'bớt 1 set' : s.phase.sets > 2 ? '2–3 set' : `${s.phase.sets} set`}, dư ${s.phase.small ? `${s.phase.small}–${s.phase.rir}` : s.phase.rir}${s.min ? `, ít nhất ${s.min} ngày` : ''}</span>${cur ? html`<br><span class="small">${r.did >= r.need ? `Đủ buổi, chờ thêm ${Math.max(1, s.min - r.days)} ngày` : `Đã tập ${r.did}/${r.need} buổi${s.min ? `, ${Math.min(r.days, s.min)}/${s.min} ngày` : ''}`}</span>` : ''}</span><span class="p" role="img" aria-label="${i < r.i ? 'đã xong' : cur ? 'đang tập' : 'sắp tới'}">${Array.from({ length: s.n }, (_, j) => html`<i class="${i < r.i || (cur && full >= (j + 1) * size) ? 'on' : cur && Math.floor(full / size) === j ? 'now' : ''}"></i>`)}</span></div>`; })}</div>`;
}
export function planView(st, now, openDay) {
  if (st.plan.blocked) return html`<main class="page"><div class="head"><h1>Giáo án</h1></div><section class="lcd"><p>${st.plan.why[0]}</p></section><button class="key" style="margin-top:14px" data-act="edit-profile">Sửa câu trả lời</button></main>`;
  const w = where(st, now), round = isRound(st), n = round ? perWeek(st, now) : st.plan.days.length, { week, into, phase } = w, pr = proteinRange({ ...st.profile, weight: currentWeight(st) });
  const day = st.plan.days.find(d => d.key === openDay) || w.day;
  const from = week < WEEKS.length ? 0 : WEEKS.length + Math.floor((week - WEEKS.length) / 4) * 4, count = week < WEEKS.length ? WEEKS.length : 4;
  const days = [...st.profile.dows].sort((a, b) => DOWS.findIndex(x => x[0] === a) - DOWS.findIndex(x => x[0] === b)).map(d => DOWS.find(x => x[0] === d)[1]).join(', ');
  return html`<main class="page"><div class="head"><h1>Giáo án</h1><span class="n">${round ? `vòng ${st.plan.days.length} buổi` : `${n}/tuần`}</span></div>
    <p class="soft">${round ? `Tối đa ${n} buổi trong 7 ngày` : days}, ${PLACES[st.profile.place].label.toLowerCase()}</p>
    <div class="keys" style="margin:16px 0 14px${round ? ';gap:6px;white-space:nowrap' : ''}">${st.plan.days.map(d => html`<button class="key" ${round ? html`style="padding:8px 2px"` : ''} data-act="plan-day" data-v="${d.key}" aria-pressed="${d.key === day.key}">${!round && n === 4 ? d.key : d.name}</button>`)}</div>
    ${round ? html`<p class="soft" style="margin-bottom:10px">${w.first ? html`Buổi đầu: <b>${w.day.name}</b>, tập một lần. Rồi tới: ` : 'Vòng này còn: '}${w.left.map(k => st.plan.days.find(d => d.key === k).name).join(', ')}</p>` : n === 4 ? html`<p style="margin-bottom:10px"><b>${day.name}</b></p>` : ''}<ul class="mod">${day.slots.map((s, k) => { const ex = EX[st.swaps[`${day.key}:${s.slot}`] || s.ex], r = round ? nextTarget({ ex, slot: s.slot, phase, sessions: st.sessions, profile: st.profile, guard: st.plan.guard, steps: st.settings.steps, now, back: comeback(st, now) }) : prescribe(s.slot, phase, st.plan.guard); return html`<li><button class="full" data-act="bai" data-v="${ex.id}"><span class="no" aria-hidden="true">${k + 1}</span><span class="grow"><b class="tt">${ex.name}</b><br><span class="soft small">${MUSCLES[ex.muscle]}, ${restList(r) ? `nghỉ ${restList(r)} giây` : 'một set'}</span></span><span class="n">${r.sets}×${SLOTS[s.slot].lo ? `${SLOTS[s.slot].lo}–${SLOTS[s.slot].hi}` : ex.reps}${ex.unit === 'sec' ? 's' : ''}</span></button></li>`; })}</ul>
    <button class="key gap" data-act="kho">Kho bài và thêm bài mới</button>
    ${round ? routeList(w) : html`<h2>${week < WEEKS.length ? '12 tuần' : 'Bốn tuần này'}</h2><div class="mod weeks">${Array.from({ length: count }, (_, k) => { const i = from + k, p = phaseAt(i); return html`<div class="wk"><span class="n">${i + 1}</span><span>${p.name}<span class="soft small">, ${round && p.sets > 2 ? '2–3' : p.sets} set, chừa ${p.rir}</span></span><span class="p" role="img" aria-label="${i < week ? 'đã xong' : i === week ? 'tuần này' : 'sắp tới'}">${Array.from({ length: n }, (_, j) => html`<i class="${i < week || (i === week && j < into) ? 'on' : i === week && j === into ? 'now' : ''}"></i>`)}</span></div>`; })}</div>`}
    <h2>Vì sao xếp vậy</h2>${st.plan.why.map((w, i) => html`<p class="${i ? 'gap' : ''}">${w}</p>`)}
    ${round ? html`<h2>Giờ nghỉ</h2><p>Chuyển sang bài lớn thì nghỉ 180 giây, bài nhỏ 120 giây, tính cả lúc đi lấy máy. Bài tập từng bên thì xong cả hai bên mới nghỉ. Nghỉ lâu hơn cũng không sao.</p>` : ''}<h2>Luật lên tạ</h2><p>${round ? 'Mỗi bài có khoảng rep. Mọi set chạm số rep cao mà còn dư đủ thì lần sau lên một nấc tạ và quay về số rep thấp. Chưa chạm thì giữ tạ, thêm một rep. Hụt hai lần liền thì giữ tạ và {HLV} xem lại. Lên ba set cũng phải chờ {HLV} duyệt.' : html`Đủ rep ở mọi set mà vẫn còn dư sức thì lần sau thêm một rep. Thêm đủ rồi mới lên một bậc tạ. Cạn sức hoặc hụt rep hai lần liền thì lùi.`}</p>
    ${st.profile.kidney === 'yes' || pr || st.profile.limits ? html`<h2>Giới hạn đang áp dụng</h2><ul class="mod">
      ${st.profile.limits ? html`<li><span>Bác sĩ dặn<br><span class="soft">${st.profile.limits}</span></span></li>` : ''}
      ${st.profile.maxKg ? html`<li><span class="grow">Tạ tối đa</span><span class="n">${fmt(st.profile.maxKg)}kg</span></li>` : ''}
      ${pr ? html`<li><span class="grow">Đạm mỗi ngày<br><span class="soft small">${fmt(st.profile.proteinLo)} đến ${fmt(st.profile.proteinHi)} g mỗi kg</span></span><span class="n">${pr[0]}–${pr[1]}g</span></li>` : ''}
      ${st.profile.kidney === 'yes' ? html`<li><span>Chưa dùng creatine<br><span class="soft small">Tới khi xét nghiệm lại và bác sĩ đồng ý</span></span></li><li><span>Không tự uống ibuprofen, naproxen, diclofenac<br><span class="soft small">Đau cơ thì nghỉ thêm, cần thuốc thì hỏi bác sĩ</span></span></li><li><span>Sắp lấy máu thì báo bác sĩ là đang tập tạ<br><span class="soft small">Một số chỉ số cơ và men gan có thể cao tới hơn một tuần sau buổi nặng</span></span></li>` : ''}</ul>` : ''}
    <button class="key" data-act="edit-profile" style="margin-top:20px">Sửa câu trả lời và xếp lại</button></main>`;
}

// ---- biểu đồ: một chuỗi, một màu chữ; cam chỉ dành cho tuần đang diễn ra
export function trendChart(pts, unit, sel) {
  const W = 340, H = 168, L = 42, R = 14, T = 26, B = 28, vs = pts.map(p => p.value), lo0 = Math.min(...vs), hi0 = Math.max(...vs), pad = Math.max(1, (hi0 - lo0) * .15);
  const lo = Math.max(0, lo0 - pad), hi = hi0 + pad, t0 = pts[0].at, t1 = pts[pts.length - 1].at, x = p => pts.length === 1 ? (L + W - R) / 2 : L + 8 + (p.at - t0) / (t1 - t0) * (W - L - R - 16), y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  const cur = pts[sel ?? pts.length - 1] || pts[pts.length - 1], w = Math.max(24, Math.min(44, (W - L - R) / pts.length));
  return html`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Diễn tiến theo ${unit}, từ ${fmt(vs[0])} tới ${fmt(vs[vs.length - 1])}">${[...new Set([lo0, hi0])].map(v => html`<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L - 7}" y="${y(v) + 5}" text-anchor="end">${fmt(v)}</text>`)}
    <polyline points="${pts.map(p => `${x(p)},${y(p.value)}`).join(' ')}" fill="none" stroke="var(--text)" stroke-width="3" stroke-linejoin="miter"/>${pts.map((p, i) => html`<rect x="${x(p) - (p === cur ? 6 : 4)}" y="${y(p.value) - (p === cur ? 6 : 4)}" width="${p === cur ? 12 : 8}" height="${p === cur ? 12 : 8}" fill="var(--text)" stroke="var(--mod)" stroke-width="2"/><rect data-act="pt" data-v="${i}" x="${x(p) - w / 2}" y="0" width="${w}" height="${H}" fill="transparent"/>`)}
    <text x="${L}" y="${H - 6}">${dateShort(t0)}</text>${pts.length > 1 ? html`<text x="${W - R}" y="${H - 6}" text-anchor="end">${dateShort(t1)}</text>` : ''}</svg>`;
}
const spark = pts => { const v = pts.slice(-10).map(p => p.value), lo = Math.min(...v), hi = Math.max(...v); return html`<svg viewBox="0 0 120 34" preserveAspectRatio="none" aria-hidden="true"><polyline points="${(v.length > 1 ? v : [v[0], v[0]]).map((n, i, a) => `${2 + i / (a.length - 1) * 116},${hi === lo ? 24 : 30 - (n - lo) / (hi - lo) * 26}`).join(' ')}" fill="none" stroke="currentColor" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>`; };
const delta = (d, u) => d ? `${d > 0 ? '+' : '−'}${fmt(Math.abs(d))} ${u}` : 'giữ nguyên';
// Mỗi cột một vòng (hoặc một tuần), dưới cột là khối lượng theo tấn rồi tới số ngày
function bars(ps, sel) {
  const max = Math.max(1, ...ps.map(p => p.volume));
  return html`<div class="bars">${ps.map((p, i) => { const on = p.volume ? Math.max(1, Math.round(p.volume / max * 10)) : 0; return html`<button data-act="wk" data-v="${i}" class="${p.now ? 'now' : ''}" aria-pressed="${i === sel}" aria-label="${p.name}: ${p.sessions} buổi, ${big(p.volume)} kg" ${p.pad ? 'disabled' : ''}>${Array.from({ length: 10 }, (_, k) => html`<i class="${10 - k <= on ? 'on' : ''}"></i>`)}<span class="n">${p.volume ? fmt(Math.round(p.volume / 100) / 10) : '–'}</span>${p.sub ? html`<span class="sub">${p.sub}</span>` : ''}</button>`; })}</div>`;
}
// Khoảng đang xem: giáo án xoay vòng thì theo vòng, không gắn với thứ trong tuần. Giáo án theo thứ thì theo tuần
function period(st, now) {
  const sets = (slots, n) => S.muscleSets([{ items: slots.map(x => ({ ex: x.ex, sets: Array(n(x)).fill(0) })) }]), all = d => d.slots.map(s => ({ slot: s.slot, ex: st.swaps[`${d.key}:${s.slot}`] || s.ex }));
  if (!isRound(st)) {
    const ws = S.weekly(st.sessions, now, 6), ss = st.sessions.filter(s => s.startedAt >= S.weekStart(now)), goal = st.plan.blocked ? 0 : st.plan.days.length, left = goal - ss.length, { phase } = st.plan.blocked ? {} : where(st, now);
    return { tab: 'Tuần này', span: `${dateShort(S.weekStart(now))} – ${dateShort(S.weekStart(now) + 6.5 * DAY)}`, ss, did: ss.length, goal, left, title: !goal || left <= 0 ? ss.length ? 'Đủ tuần rồi!' : 'Tuần này nghỉ' : `Còn ${left} buổi nữa`, lines: [], plan: goal ? sets(st.plan.days.flatMap(all), x => prescribe(x.slot, phase, st.plan.guard).sets) : {}, closed: left <= 0,
      hint: 'Ô đặc là đã tập, ô viền là giáo án.', up: 'Lên tạ tuần này', head: 'Khối lượng 6 tuần', ps: ws.map((w, i) => ({ ...w, name: i === 5 ? 'Tuần này' : `Tuần từ ${dateShort(w.start)}`, now: i === 5 })) };
  }
  const rs = rounds(st), open = rs[rs.length - 1], r = open.sessions.length ? open : rs[rs.length - 2] || open, next = where(st, now).day, size = st.plan.days.length, first = r.n === 0, full = !first && !r.left.length, week = st.sessions.filter(s => now - s.startedAt < 7 * DAY).length;
  const shown = rs.filter(x => x.sessions.length).slice(-6), name = x => x.n ? `Vòng ${x.n}` : 'Buổi mở đầu';
  return { tab: 'Vòng này', span: first ? 'Buổi mở đầu' : `Vòng ${r.n}${r.start ? `, từ ${dateShort(r.start)}` : ''}`, ss: r.sessions, did: first ? 1 : size - r.left.length, goal: first ? 0 : size, title: full ? `Xong vòng ${r.n}!` : first ? 'Mở đầu xong!' : `Kế tiếp: ${next.name}`, lines: [full || first ? `Kế tiếp: ${next.name}` : '', `7 ngày qua: ${week} buổi`].filter(Boolean),
    plan: first ? sets(r.sessions[0].items.filter(x => !x.closed), x => x.target.sets) : sets(st.plan.days.flatMap(all), () => 2), closed: full,
    hint: first ? 'Ô đặc là đã tập, ô viền là giáo án buổi này.' : `Ô đặc là đã tập, ô viền là giáo án cả vòng ${size} buổi.`, up: 'Lên tạ vòng này', head: 'Khối lượng 6 vòng gần nhất',
    ps: [...shown.map(x => ({ ...S.totals(x.sessions), name: name(x), now: x === r, sub: `${x.days} ngày` })), ...Array.from({ length: 6 - shown.length }, () => ({ sessions: 0, sets: 0, volume: 0, name: 'Chưa tập', pad: true, sub: ' ' }))] };
}
export function progressView(st, now, ui) {
  const weightTile = weightBlock(st);
  if (!st.sessions.length) return html`<main class="page"><div class="head"><h1>Tiến bộ</h1></div><section class="lcd"><p>Chưa có buổi nào để so. Tập xong buổi đầu là trang này có số.</p></section>${weightTile}</main>`;
  const P = period(st, now), long = ui.seg === 'long', { plan } = P, did = S.muscleSets(P.ss);
  const head = html`<div class="head"><h1>Tiến bộ</h1>${long ? '' : html`<span class="soft">${P.span}</span>`}</div><div class="keys joined">${[['now', P.tab], ['long', 'Dài hạn']].map(([k, t]) => html`<button class="key" data-act="seg" data-v="${k}" aria-pressed="${(k === 'long') === long}">${t}</button>`)}</div>`;
  if (long) {
    const ids = [...new Set([...st.sessions].reverse().flatMap(s => s.items.filter(i => i.sets.length).map(i => i.ex)))], sel = ui.wk ?? P.ps.findIndex(p => p.now), w = P.ps[sel] || P.ps[0];
    return html`<main class="page">${head}
    <section class="lcd"><div class="row soft"><span>${P.head}</span><span>tấn</span></div>${bars(P.ps, sel)}<p>${w.name}: ${w.sessions} buổi, ${w.sets} set, ${big(w.volume)} kg.</p></section>
    <h2>Từng bài</h2><div class="tiles">${ids.slice(0, ui.allEx ? undefined : 6).map(id => { const pts = S.trend(st.sessions, id), u = S.trendUnit(id), l = pts[pts.length - 1]; return html`<button class="key tile" data-act="ex" data-v="${id}"><span class="nm">${EX[id].name}</span><span class="n">${fmt(l.value)}${u === 'kg' ? 'kg' : u === 'giây' ? 's' : ''}</span><span class="d ${verdict(st.sessions, id).kind === 'up' ? 'up' : 'soft'}">${verdict(st.sessions, id).text}</span>${spark(pts)}</button>`; })}</div>
    ${!ui.allEx && ids.length > 6 ? html`<button class="key" style="margin-top:14px" data-act="all-ex">Xem cả ${ids.length} bài</button>` : ''}
    ${weightTile}</main>`;
  }
  const sets = S.totals(P.ss).sets, steps = S.stepsAvg(st, now), moves = S.moves(st.sessions, P.ss), old = moves.filter(m => m.was), fresh = moves.filter(m => !m.was), most = Math.ceil(Math.max(6, ...Object.values(plan), ...Object.values(did))), cells = Math.min(12, most), on = v => v ? Math.max(1, Math.round(v / most * cells)) : 0; // vòng dài thì một ô gộp nhiều set
  const val = (id, p) => { const u = S.trendUnit(id); return u === 'kg' ? `${fmt(p.kg)} kg × ${p.reps}` : `${fmt(p.value)} ${u}`; };
  const diff = m => { const u = S.trendUnit(m.id); return m.dv ? `${fmt(m.was.value)} → ${fmt(m.last.value)} ${u}` : m.dr > 0 ? `${fmt(m.last.kg)} kg, +${m.dr} rep` : `giữ ${fmt(m.last.value)} ${u}`; };
  const rows = (l, f) => html`<ul class="mod">${l.slice(0, ui.allEx ? undefined : 5).map(m => html`<li><button class="full" data-act="ex" data-v="${m.id}"><span class="grow"><b class="tt">${EX[m.id].name}</b></span><span class="val ${m.was ? m.up ? 'up' : 'soft' : ''}">${f(m)}</span></button></li>`)}</ul>`;
  const short = P.closed ? Object.entries(MUSCLES).filter(([k]) => (plan[k] || 0) - did[k] >= 1) : [];
  return html`<main class="page">${head}
    <section class="hr"><div class="bn">${P.did}<small>${P.goal ? `/${P.goal} ` : ''}buổi</small></div><div><b>${P.title}</b>${P.lines.map(l => html`<p>${l}</p>`)}<p>${sets} set đã tập</p><p>${steps ? `${big(steps)} bước mỗi ngày` : 'Chưa ghi bước chân'}</p></div></section>
    ${old.length ? html`<h2>${old.some(m => m.up) ? P.up : 'So với lần trước'}</h2>${rows(old, diff)}` : ''}
    ${fresh.length ? html`<h2>Mức tạ vừa dò</h2>${rows(fresh, m => val(m.id, m.last))}<p class="soft small gap">Làm mốc để so. Từ lần tập thứ hai của mỗi bài sẽ hiện tăng hay giữ.</p>` : ''}
    ${!ui.allEx && Math.max(old.length, fresh.length) > 5 ? html`<button class="key gap" data-act="all-ex">Xem cả ${moves.length} bài</button>` : ''}
    <h2>Set theo nhóm cơ</h2><div class="mod pad"><p class="soft small" style="margin-bottom:6px">${P.hint} Cơ phụ tính nửa set.</p>${Object.entries(MUSCLES).filter(([k]) => did[k] || plan[k]).map(([k, t]) => html`<div class="mus"><span>${t}</span><div class="meter" aria-hidden="true">${Array.from({ length: cells }, (_, i) => html`<i class="${i < on(did[k]) ? 'on' : i < on(plan[k]) ? 'want' : ''}"></i>`)}</div><span class="n">${fmt(did[k])}/${fmt(plan[k] || 0)}</span></div>`)}</div>${short.length ? html`<p class="gap"><b>Còn thiếu:</b> ${short.map(([k, t]) => `${t.toLowerCase()} ${fmt(plan[k] - did[k])} set`).join(', ')}.</p>` : ''}</main>`;
}
const trendText = v => v.kind === 'few' ? html`<b>${v.text}.</b> Cần bốn lần tập có ghi số dư dưới 5+ mới kết luận.` : html`<b>${v.text}</b>, ${v.pct > 0 ? '+' : ''}${fmt(v.pct)}% sức ước tính: hai lần mới nhất so với hai lần trước đó.`;
export function exSheet(st, id, pt) {
  const pts = S.trend(st.sessions, id).slice(-16), u = S.trendUnit(id), ex = EX[id], sel = pts[pt] ? pt : pts.length - 1, p = pts[sel];
  return html`<h2>${ex.name}</h2><p><span class="n" style="font-size:40px;line-height:1.1">${fmt(p.value)}</span> <span class="soft">${u}${ex.load === 'db' ? ' mỗi tay' : ''}${u === 'kg' ? ` × ${p.reps} rep` : ''}, dư ${p.rir === 5 ? 'từ 5' : p.rir}, ngày ${dateShort(p.at)}</span></p>${p.e1 ? html`<p class="gap">Sức mạnh ước tính ${fmt(p.e1)} kg${sel && pts[0].e1 ? `, ${delta(Math.round((p.e1 / pts[0].e1 - 1) * 1000) / 10, '%').replace('giữ nguyên', 'bằng')} so với ${dateShort(pts[0].at)}` : ''}</p>` : ''}<p class="gap">${trendText(verdict(st.sessions, id))}</p><div class="mod pad chart gap">${trendChart(pts, u, sel)}</div><div class="stack"><button class="key" data-act="close">Đóng</button></div>`;
}
function weightBlock(st) {
  const w = st.weights;
  return html`<h2>Cân nặng</h2><div class="mod pad chart">${w.length ? html`<div class="row"><span class="n" style="font-size:32px;line-height:1.1">${fmt(w[w.length - 1].kg)}kg</span>${w.length > 1 ? html`<span class="soft">${delta(Math.round((w[w.length - 1].kg - w[0].kg) * 10) / 10, 'kg')}</span>` : ''}</div>${w.length > 1 ? trendChart(w.slice(-20).map(x => ({ at: new Date(x.d + 'T12:00').getTime(), value: x.kg })), 'kg') : ''}` : ''}${w.length ? '' : html`<p>Chưa ghi cân nặng.</p>`}</div><button class="key gap" data-act="ask-weight">Ghi cân nặng</button>`;
}

export const sessionSheet = s => html`<h2>${s.name}</h2><p class="soft">${dateLong(s.startedAt)}, ${Math.max(1, Math.round((s.endedAt - s.startedAt) / 60000))} phút, ${s.round === undefined ? `tuần ${s.week + 1}` : s.round ? `vòng ${s.round}` : 'buổi mở đầu'}${s.by === 'buu' ? ', {HLV} gửi' : ''}</p>${s.halted ? html`<p class="red gap"><b>Dừng giữa chừng vì có dấu hiệu lạ.</b></p>` : ''}
  <ul class="mod gap">${s.items.map(i => { const ex = EX[i.ex]; return html`<li style="display:block"><b>${ex.name}</b>${i.from ? html` <span class="soft small">thay cho ${EX[i.from].name}</span>` : ''}${i.pain ? html` <span class="red small">có đau${WHERE[i.painAt] ? `: ${WHERE[i.painAt].toLowerCase()}` : ''}</span>` : ''}${i.sets.length ? html`<div style="display:flex;flex-wrap:wrap;gap:2px 16px">${i.sets.map(x => html`<span><span class="n">${pair(ex, x)}</span> <span class="soft small">dư ${r5(x.rir)}${x.rest ? `, nghỉ trước ${clock(x.rest)}` : ''}</span></span>`)}</div>` : html`<br><span class="soft small">bỏ qua</span>`}${i.note ? html`<p class="small">${i.note}</p>` : ''}</li>`; })}</ul>
  ${s.note ? html`<p class="gap">Ghi chú: ${s.note}</p>` : ''}<div class="stack"><button class="key" data-act="close">Đóng</button><button class="link" data-act="memo" data-v="${s.id}">${s.note ? 'Sửa ghi chú buổi' : 'Ghi chú buổi này'}</button><button class="link mid red" data-act="ask-del" data-v="${s.id}">Xoá buổi này</button></div>`;

const MOVE = { load: 'Lên tạ', light: 'Lên tạ', rep: 'Thêm rep', hard: 'Hạ tạ', stuck: 'Hạ tạ', pain: 'Hạ tạ', easy: 'Tập nhẹ', back: 'Giữ', rest: 'Nghỉ thêm', drop: 'Hạ tạ', moresets: 'Thêm set', base: 'Giữ', flag: 'Giữ', missed: 'Giữ', hold: 'Giữ', settle: 'Giữ', cap: 'Đổi cách', limit: 'Giới hạn', gap: 'Nhẹ lại', ease: 'Nhẹ lại' };
export const label = t => (['hard', 'stuck', 'pain'].includes(t.code) && t.from === t.kg) ? 'Giữ' : MOVE[t.code] || '';
export const party = s => sessionVerdict(s).tone === 'ok' && s.counted && !s.halted;
function tip(st, session, ui) {
  const h = session.counted && highlight(st.sessions, session); if (!h) return '';
  const fixed = ui.done?.fixed, can = h.kind === 'pain' && !fixed && replOf(st, session, h).length;
  return html`<h2>Đáng chú ý</h2><div class="mod pad"><p>${fixed ? `Từ nay dùng ${EX[fixed].name} thay cho ${EX[h.ex].name}.` : h.text}</p></div>${can ? html`<button class="key" style="margin-top:4px" data-act="repl">Đổi hẳn bài này</button>` : ''}`;
}
const replOf = (st, s, h) => replaceOptions(st, s.dayKey, h.slot, h.ex);
export function replaceSheet(st, done) {
  const s = done.session, h = highlight(st.sessions, s);
  return html`<h2>Thay ${EX[h.ex].name}</h2><p class="soft">Từ nay buổi ${s.name} dùng bài mới.</p><div class="stack">${replOf(st, s, h).map(id => html`<button class="key left" data-act="do-repl" data-v="${s.dayKey}|${h.slot}|${id}"><b>${EX[id].name}</b></button>`)}<button class="link mid" data-act="close">Thôi</button></div>`;
}
export function doneView(st, session, looks, now, ui, records = []) {
  const ra = S.restAvg(session), v = sessionVerdict(session), bk = backupLine(st, now), vol = S.sessionVolume(session), cell = (n, t) => html`<div><div class="num" data-count="${n}">${big(n)}</div><div>${t}</div></div>`;
  return html`<main class="page cta done"><section class="lcd cover"><div class="art gong">${speed()}${roshi(party(session) ? 'gong' : 'gay')}<div class="top2"><span class="chip">${session.name}, ${dm(session.startedAt)}</span></div></div><h1 class="big" data-fit="52,34">Xong buổi</h1><div class="under"><p class="bubble">${v.text}</p>
      <div class="stats">${cell(S.sessionSets(session), 'set')}${cell(Math.max(1, Math.round((session.endedAt - session.startedAt) / 60000)), 'phút')}${vol ? cell(Math.round(vol), 'kg') : ''}</div>${ra ? html`<p class="soft gap">Nghỉ giữa set trung bình ${clock(ra.real)}, đề ra ${clock(ra.plan)}.</p>` : ''}</div></section>${records.length ? html`<div class="marks"><h2>Mốc tạ mới</h2>${records.map(r => html`<div class="newrec"><b>${EX[r.ex].name}</b><span class="num">${fmt(r.from)} → ${fmt(r.to)}kg</span></div>`)}</div>` : ''}${sync(ui)}
    ${tip(st, session, ui)}${looks.length ? html`<h2>Lần tới {HLV} đổi gì</h2><ul class="mod">${looks.map(({ item, next }) => { const ex = EX[item.ex]; return html`<li class="cmp"><div class="row"><b>${ex.name}</b>${aim(ex, next)}</div><p class="soft small">${next.code === 'rep' && ex.unit === 'sec' ? 'Thêm giây' : label(next)}. ${reason(ex, next).replaceAll('Lần trước', 'Hôm nay').replace('Lần này', 'Lần tới')}</p></li>`; })}</ul>` : ''}
    <button class="key left" style="margin-top:16px" data-act="memo" data-v="${session.id}"><span><b>${session.note ? 'Sửa ghi chú buổi' : 'Ghi chú buổi này'}</b>${session.note ? html`<small>${session.note}</small>` : ''}</span></button>
    <p class="soft small" style="margin:16px 0 8px">${bk.text}.</p><button class="key" data-act="export">Sao lưu nhật ký</button></main>
    <div class="foot"><div><button class="main dark" data-act="tab" data-v="today"><span>Xong</span>${ARROW}</button></div></div>`;
}

export function bookView(st, now, ui) {
  const s = st.settings.steps, bk = backupLine(st, now), link = ui.link;
  const step = (k, t, opts) => html`<li><span class="grow">${t}</span><select class="in" aria-label="${t}" style="width:118px;margin:0;box-shadow:inset 0 0 0 1.5px var(--line);min-height:46px" data-change="step" data-k="${k}">${opts.map(o => html`<option value="${o}" ${s[k] === o ? 'selected' : ''}>${fmt(o)} kg</option>`)}</select></li>`;
  return html`<main class="page"><div class="head"><h1>Sổ</h1><span class="n">${st.sessions.length} buổi</span></div>
    ${st.sessions.length ? html`<ul class="mod">${[...st.sessions].reverse().slice(0, ui.all ? undefined : 5).map(x => html`<li><button class="full" data-act="open-session" data-v="${x.id}"><span class="grow"><b>${x.name}</b>${x.halted ? html` <span class="red small">dừng giữa chừng</span>` : ''}<br><span class="soft small">${dateLong(x.startedAt)}</span></span><span class="n">${S.sessionSets(x)} set</span></button></li>`)}</ul>${!ui.all && st.sessions.length > 5 ? html`<button class="key gap" data-act="all-sessions">Xem cả ${st.sessions.length} buổi</button>` : ''}` : html`<section class="lcd"><p>Chưa có buổi nào. Tập xong là {HLV} ghi vào đây.</p></section>`}
    <h2>Google Sheet của sếp</h2>${link?.ready ? html`<p>Tập xong là số tự lên Sheet. 22 giờ mỗi ngày {HLV} đọc rồi xếp sẵn buổi sau, app tự tải về.</p>${sync(ui)}${ui.prepText ? html`<p class="soft small">${ui.prepText}</p>` : ''}<div class="gap">${shareSwitches(link.share)}</div><div class="keys" style="margin-top:12px"><button class="key" data-act="fetch-prep">Tải buổi {HLV} xếp</button><button class="key" data-act="ask-unlink">Ngắt kết nối</button></div>`
      : html`<p>Nối vào thì mỗi buổi tập xong tự lên Sheet, và {HLV} đọc để xếp sẵn buổi sau cho sếp. Không nối thì app vẫn chạy đủ, không gửi gì đi đâu.</p><button class="key gap" data-act="link">Nối Google Sheet</button>`}
    <h2>Sao lưu</h2><p>${bk.text}.</p><p class="soft small" style="margin:4px 0 12px">iPhone có thể tự dọn dữ liệu web khi đầy máy, và xoá app là mất sổ. Mỗi tuần cất một tệp vào Tệp hoặc iCloud Drive. Trong tệp có thông tin sức khoẻ, đừng gửi lung tung.</p>
    <div class="stack"><button class="key" data-act="export">Sao lưu nhật ký</button><button class="key" data-act="pick-file">Khôi phục từ tệp</button>${ui.hasOld ? html`<button class="link mid" data-act="undo-import">Lấy lại sổ trước lần khôi phục</button>` : ''}</div>
    ${isRound(st) ? html`<h2>Nhịp tập</h2><ul class="mod"><li><span class="grow">Tối đa trong 7 ngày<br><span class="soft small">Lúc làm quen lại luôn là 3</span></span><select class="in" aria-label="Số buổi tối đa trong 7 ngày" style="width:118px;margin:0;box-shadow:inset 0 0 0 1.5px var(--line);min-height:46px" data-change="cap">${CAPS.map(c => html`<option value="${c}" ${(st.settings.cap || 3) === c ? 'selected' : ''}>${c} buổi</option>`)}</select></li></ul>` : ''}
    <h2>Bậc tạ ở chỗ tập</h2><ul class="mod">${step('db', 'Tạ đơn, mỗi tay', [1, 2, 2.5])}${step('one', 'Một quả tạ đơn', [1, 2, 2.5, 4])}${step('mach', 'Máy và cáp', [2.5, 5, 7, 10])}${step('bar', 'Thanh đòn', [2.5, 5, 10])}</ul>
    <h2>Hiển thị</h2><div class="keys">${[['auto', 'Theo máy'], ['light', 'Sáng'], ['dark', 'Tối']].map(([v, t]) => html`<button class="key" data-act="theme" data-v="${v}" aria-pressed="${st.settings.theme === v}">${t}</button>`)}</div>
    <div class="mod" style="margin-top:14px"><button class="sw" role="switch" data-act="fx" aria-checked="${st.settings.fx !== false}"><i></i><span>Hiệu ứng chuyển động<small>Tắt thì đỡ tốn pin hơn một chút</small></span></button><button class="sw" role="switch" data-act="sound" aria-checked="${st.settings.sound}"><i></i><span>Kêu khi hết giờ nghỉ<small>Chỉ kêu khi app đang mở. Khoá máy thì iPhone không cho kêu, mở lại giờ vẫn đúng.</small></span></button></div>
    <h2>Hồ sơ</h2><div class="stack"><button class="key" data-act="ask-coach">Huấn luyện viên: {HLV}</button><button class="key" data-act="edit-profile">Sửa câu trả lời</button><button class="link mid red" data-act="signs">Báo dấu hiệu lạ</button><button class="link mid red" data-act="ask-wipe">Xoá toàn bộ sổ trong máy này</button></div>
    <p class="soft small" style="margin-top:24px">App chỉ là sổ tập, không phải bác sĩ. Bản ${ui.version}.</p><button class="link mid" data-act="check-update">Kiểm tra bản mới</button></main>`;
}

// ---- kho bài
export const baiSheet = id => { const ex = EX[id]; return html`<h2>${ex.name}</h2><p class="soft">${MUSCLES[ex.muscle]}${ex.also.length ? `, phụ ${ex.also.map(m => MUSCLES[m].toLowerCase()).join(' và ')}` : ''}. ${LOADS[ex.load]}${ex.side ? ', tập từng bên' : ''}.</p>${ex.cue ? html`<p class="gap">${ex.cue}</p>` : ex.custom ? html`<p class="gap">Sếp chưa ghi cách tập bài này.</p>` : ''}<div class="stack">${ex.ask ? html`<p class="red gap">Bài nặng hoặc khó. App không tự gợi ý, sếp chỉ tập khi {HLV} giao.</p>` : ''}${ex.custom ? html`<button class="key" data-act="edit-ex" data-v="${id}">Sửa bài này</button><button class="key" data-act="drop-ex" data-v="${id}">Xoá khỏi kho</button>` : ''}<button class="key" data-act="close">Đóng</button></div>`; };
export function khoView(mus) {
  const own = customs(), list = [...own, ...EXERCISES].filter(e => !mus || (mus === 'own' ? e.custom : e.muscle === mus));
  return html`<main class="page cta"><div class="head"><h1>Kho bài</h1><button class="link" data-act="tab" data-v="plan">Quay lại</button></div>
    <div class="chips">${[['', 'Tất cả'], ...(own.length ? [['own', 'Sếp thêm']] : []), ...Object.entries(MUSCLES)].map(([k, t]) => html`<button class="key" data-act="kho" data-v="${k}" aria-pressed="${(mus || '') === k}">${t}</button>`)}</div>
    <div class="cards">${list.map(e => html`<button class="card ${e.custom ? 'own' : ''}" data-act="bai" data-v="${e.id}" aria-label="${e.name}"><u>${MUSCLES[e.muscle]}</u><span class="pic">${title(e.name, '', 34)}</span><small>${e.ask ? 'Chỉ khi {HLV} giao' : LOADS[e.load]}</small></button>`)}</div></main><div class="foot up"><div><button class="main" data-act="new-ex"><span>Thêm bài mới</span><b class="plus" aria-hidden="true">+</b></button></div></div>`;
}
// Mẫu thêm hoặc sửa bài. lock: đã có set nên không đổi được dụng cụ
export function exForm(f, lock) {
  const pick = (k, all, off) => html`<div class="chipset">${Object.entries(all).map(([v, t]) => html`<button class="key" data-act="form" data-f="${k}" data-v="${v}" aria-pressed="${f[k] === v}" ${off ? 'disabled' : ''}>${t}</button>`)}</div>`;
  return html`<h2>${f.id ? 'Sửa bài' : 'Thêm bài mới'}</h2><label class="f" for="ex-name">Tên bài, theo tên ghi trên máy</label><input class="in" id="ex-name" maxlength="48" autocomplete="off" autocapitalize="words" value="${f.name}" placeholder="Ví dụ: Machine Hip Adduction">
    <p class="f">Nhóm cơ chính</p>${pick('muscle', MUSCLES)}<p class="f">Dụng cụ</p>${pick('load', LOADS, lock)}${lock ? html`<p class="soft small gap">Bài này đã có set nên giữ nguyên dụng cụ, để số cũ không đổi nghĩa.</p>` : html`<button class="sw gap" role="switch" data-act="form-side" aria-checked="${f.side}"><i></i><span>Tập từng bên<small>Bật nếu làm hết một bên rồi mới sang bên kia</small></span></button>`}
    <label class="f" for="ex-cue">Cách tập, không bắt buộc</label><textarea class="in" id="ex-cue" maxlength="200" placeholder="Ví dụ: ghế nấc 4, mở gối chậm">${f.cue}</textarea>
    <div class="stack" style="margin-top:16px"><button class="key hot" data-act="save-ex">${f.then === 'swap' ? 'Lưu và đổi sang bài này' : f.then === 'add' ? 'Lưu và thêm vào buổi' : 'Lưu'}</button><button class="link mid" data-act="close">Thôi</button></div>`;
}
