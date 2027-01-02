// Màn trao đổi với Buu: hỏi thăm, buổi hôm nay, nối Sheet.
import { html } from './dom.js';
import { restList } from '../core/timer.js';
import { EX } from '../core/exercises.js';
import { noKg, kgOr } from './session.js';

const PAINS = [['none', 'Không đau'], ['back', 'Lưng dưới'], ['shoulder', 'Vai'], ['knee', 'Gối'], ['wrist', 'Cổ tay, khuỷu']];
export const checkOk = c => !!c.feel && !!c.sleep && !!c.pains;
export function checkinSheet(c, mode) { // mode: 'make' tạo buổi hôm nay rồi xem trước, 'local' vào thẳng giáo án sẵn
  const pick = (f, v, t) => html`<button class="key" data-act="ck" data-f="${f}" data-v="${v}" aria-pressed="${c[f] === v}">${t}</button>`;
  return html`<h2>Hôm nay sếp thế nào?</h2><button class="main quick" data-act="ck-ok" data-v="${mode}"><span>Ổn hết, ${mode === 'make' ? 'xem buổi' : 'vào tập'}<small>Ngủ đủ, không đau, không vừa đá bóng</small></span></button><p class="soft" style="margin:16px 0 -6px">Có gì khác thì chọn từng mục</p>
    <h3>Trong người</h3><div class="keys">${pick('feel', 'ok', 'Khoẻ')}${pick('feel', 'tired', 'Hơi mệt')}</div>
    <h3>Đêm qua ngủ</h3><div class="keys">${pick('sleep', 'ok', 'Đủ giấc')}${pick('sleep', 'short', 'Thiếu ngủ')}</div>
    <h3>Đau khớp hay cơ chỗ nào?</h3><div class="two">${PAINS.map(([v, t]) => html`<button class="key" ${v === 'none' ? html`style="grid-column:1/-1"` : ''} data-act="ck" data-f="pains" data-v="${v}" aria-pressed="${!!c.pains && (v === 'none' ? !c.pains.length : c.pains.includes(v))}">${t}</button>`)}</div>
    <h3>24 giờ qua có đá bóng hay vận động nặng?</h3><div class="keys">${[['', 'Không'], ['yes', 'Có']].map(([v, t]) => html`<button class="key" data-act="ck" data-f="heavy" data-v="${v}" aria-pressed="${c.heavy === !!v}">${t}</button>`)}</div>
    <h3>Thời gian</h3><div class="keys">${[['', 'Thoải mái'], ['yes', 'Ít phút, chỉ bài chính']].map(([v, t]) => html`<button class="key" data-act="ck" data-f="short" data-v="${v}" aria-pressed="${!!c.short === !!v}">${t}</button>`)}</div>
    <div class="stack"><button class="key hot" data-act="${mode === 'make' ? 'make' : 'start'}" ${checkOk(c) ? '' : 'disabled'}>${mode === 'make' ? 'Xem buổi hôm nay' : 'Vào tập'}</button><button class="link mid red" data-act="signs">Đau hông lưng, tiểu ra máu, sốt, đau ngực</button></div>
    ${mode === 'make' ? '' : html`<p class="soft small gap">Khởi động 8 phút trước: đi bộ nhanh hoặc đạp xe, bài có tạ đầu tiên app sẽ nhắc set nhẹ.</p>`}<button class="link mid" data-act="close">Để sau</button>`;
}

export const syncText = (link, n, sync, now) => {
  if (!link?.ready) return '';
  if (sync.err === 'khoa') return 'Sheet báo sai khoá. Vào Sổ để nối lại.';
  if (sync.err === 'diachi') return 'Địa chỉ Sheet không trả lời đúng. Vào Sổ để xem lại.';
  if (sync.busy && n) return 'Đang đẩy lên Sheet';
  if (n) return sync.err === 'mang' || sync.err === 'cham' || sync.offline ? `Chờ mạng, còn ${n}` : sync.err ? `Sheet đang lỗi, còn ${n}. {HLV} sẽ tự thử lại` : `Còn ${n} chưa đẩy lên Sheet`;
  if (!link.last) return 'Đã nối Sheet';
  const d = new Date(link.last), same = new Date(now).toDateString() === d.toDateString();
  return `Đã lên Sheet ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}${same ? '' : `, ${d.getDate()}/${d.getMonth() + 1}`}`;
};
export const countText = items => { const s = items.filter(i => i.t === 'session').length, o = items.length - s; return s ? `${s} buổi` : o ? `${o} mục` : 0; };

const ARROW = html`<svg viewBox="0 0 20 12" aria-label="thành"><path d="M0 6h16M11 1l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
const num = t => { const ex = EX[t.ex]; return html`<span class="n">${t.sets}×${t.reps}${ex.unit === 'sec' ? 's' : ''}${noKg(ex) ? '' : ` ${kgOr(t.kg)}kg`}</span>`; };
export const restText = n => n === null ? 'Buổi đầu tiên' : n === 0 ? 'Đã tập hôm nay' : `Nghỉ ${n} ngày`;
// Buổi hôm nay: bên trái là giáo án trong máy, bên phải là số Buu xếp
export function offerView(t, name, ui) {
  const n = t.rows.filter(r => !r.same).length, buu = t.src === 'buu';
  const row = r => { const x = r.to || r.from, ex = EX[x.ex]; return html`<li class="cmp"><b>${ex.name}</b>${r.to && r.to.ex !== r.from.ex ? html`<div class="soft small">thay cho ${EX[r.from.ex].name}</div>` : ''}<div class="to">${!r.to ? html`<span class="old">${num(r.from)}</span>${ARROW}<b>hôm nay bỏ</b>` : r.same ? html`${num(r.to)}${buu ? html`<span class="soft small">giữ nguyên</span>` : ''}` : html`<span class="old">${num(r.from)}</span>${ARROW}${num(r.to)}`}</div>${r.to ? html`<div class="soft small">chừa ${r.to.rir} ${ex.unit === 'sec' ? 'nhịp' : 'rep'}, ${restList(r.to) ? `nghỉ ${restList(r.to)} giây` : ''}${r.to.move ? `${restList(r.to) ? ', ' : ''}trước khi vào bài nghỉ ${r.to.move} giây` : ''}</div>` : ''}${r.why ? html`<p class="small" style="margin-top:4px">${r.why}</p>` : ''}</li>`; };
  return html`<main class="page cta3"><div class="head"><h1>${name}</h1><button class="link" data-act="tab" data-v="today">Quay lại</button></div>
    <section class="lcd"><div class="row soft"><span>${restText(t.rest)}</span><span>${buu ? '{HLV} xếp' : 'Bản tạm, app tự xếp'}</span></div><p class="gap" style="font-size:18px">${buu ? t.note : t.line}</p>${buu && t.line ? html`<p class="soft gap">${t.line}</p>` : ''}</section>
    ${t.reasons.length ? html`<div class="warn gap"><b>App không nhận buổi {HLV} xếp</b><ul>${t.reasons.slice(0, 5).map(x => html`<li>${x}</li>`)}</ul></div>` : ''}
    ${buu ? html`<p class="soft" style="margin:16px 0 8px">${n ? `Đổi ${n} bài so với giáo án sẵn.` : 'Giống giáo án sẵn, không đổi gì.'}</p>` : html`<div class="gap"></div>`}
    <ul class="mod">${t.rows.map(row)}</ul>
    ${ui.link?.ready ? html`<div class="row gap"><button class="link" data-act="fetch-prep">Tải lại từ Sheet</button><button class="link" data-act="call-buu">Nhắn {HLV} đổi buổi này</button></div><p class="sync" role="status">${ui.prepText}</p>` : ''}</main>
    <div class="foot"><div class="stack"><button class="main" data-act="take"><span>Vào tập</span></button>${buu ? html`<button class="key" data-act="use-local">Tập theo giáo án sẵn</button>` : ''}</div></div>`;
}

const sw = (on, k, t, sub) => html`<button class="sw" role="switch" data-act="share" data-v="${k}" aria-checked="${!!on}"><i></i><span>${t}<small>${sub}</small></span></button>`;
export const shareSwitches = s => html`<div class="mod">${sw(s.weight, 'weight', 'Cân nặng', 'Để {HLV} xem nhịp giảm cân')}${sw(s.water, 'water', 'Nước uống', 'Số ml mỗi ngày')}${sw(s.pain, 'pain', 'Đau và ghi chú', 'Chỗ đau, dấu hiệu lạ, lời sếp ghi')}</div>`;
export const linkSheet = (err, v = {}) => html`<h2>Nối Google Sheet của sếp</h2><p>Chưa cài thì chép script trước rồi dán vào Apps Script. Khoá chỉ nằm trong máy này, đừng gửi cho ai, kể cả {HLV}.</p><button class="key gap" style="width:100%" data-act="copy-script">Chép script</button>
  <label class="f">Địa chỉ Web app<input class="in" id="lk-url" inputmode="url" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="https://script.google.com/…/exec" value="${v.url || ''}"></label><label class="f">Khoá<input class="in" id="lk-key" type="password" autocomplete="off" placeholder="Dán khoá"></label>
  ${err ? html`<p class="red gap" role="alert"><b>${err}</b></p>` : ''}<div class="stack"><button class="key hot" data-act="save-link">Thử kết nối</button><button class="link mid" data-act="close">Thôi</button></div>`;
export const shareSheet = s => html`<h2>Nối được rồi</h2><p>Các buổi tập sẽ tự lên Sheet: bài, kg, rep, phần còn dư, số ngày nghỉ. Còn mấy thứ này sếp có cho gửi không?</p><div class="gap">${shareSwitches(s)}</div><p class="soft small gap">Mục nào không bật mà có ảnh hưởng tới buổi tập thì {HLV} chỉ thấy là có phần không gửi.</p><div class="stack"><button class="key hot" data-act="link-done">Xong</button></div>`;
