import { html } from './dom.js';
import { PLACES } from '../core/plan.js';

const opt = (field, val, title, sub) => ({ field, val, title, sub });
const PAINS = [['back', 'Lưng dưới'], ['shoulder', 'Vai'], ['knee', 'Gối'], ['wrist', 'Cổ tay, khuỷu']];
export const DOWS = [[1, 'T2'], [2, 'T3'], [3, 'T4'], [4, 'T5'], [5, 'T6'], [6, 'T7'], [0, 'CN']];
const SUGGEST = { 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 6] };

export const blank = () => ({ goal: null, kidney: null, surgery: null, surgeryDate: '', clearance: null, limits: '', maxKg: null, days: null, dows: [], ball: null, place: null, exp: null, pains: [], painsSet: false, weight: null, waterGoal: null, proteinLo: null, proteinHi: null, avoid: [] });

const has = v => v !== null && v !== undefined && v !== '';
export const STEPS = [
  { id: 'goal', title: 'Sếp muốn gì nhất?', ok: d => has(d.goal), fields: ['goal'] },
  { id: 'health', title: 'Sức khoẻ trước đã', ok: d => has(d.kidney) && has(d.surgery), fields: ['kidney', 'surgery', 'surgeryDate'] },
  { id: 'clear', title: 'Bác sĩ nói sao?', ok: d => has(d.clearance), fields: ['clearance', 'limits', 'maxKg'] },
  { id: 'days', title: 'Một tuần mấy buổi?', ok: d => has(d.days) && (d.days === 5 || d.dows.length === d.days), fields: ['days', 'dows', 'ball'] },
  { id: 'place', title: 'Tập ở đâu?', ok: d => has(d.place), fields: ['place'] },
  { id: 'exp', title: 'Dạo này tập tành ra sao?', ok: d => has(d.exp), fields: ['exp'] },
  { id: 'pain', title: 'Có chỗ nào đang đau khớp hay cơ?', ok: d => d.painsSet, fields: ['pains'] },
  { id: 'body', title: 'Cân nặng, nước và đạm', ok: () => true, fields: ['weight', 'waterGoal', 'proteinLo', 'proteinHi'] },
];

const choice = (d, o) => html`<button class="key left" data-act="ob-set" data-f="${o.field}" data-v="${o.val}" aria-pressed="${String(d[o.field]) === String(o.val)}"><span><b>${o.title}</b>${o.sub ? html`<small>${o.sub}</small>` : ''}</span></button>`;
const group = (d, ...os) => html`<div class="stack gap">${os.map(o => choice(d, o))}</div>`;
const field = (d, f, label, ph, sub) => html`<label class="f">${label}<input class="in" data-ob="${f}" inputmode="decimal" autocomplete="off" placeholder="${ph}" value="${has(d[f]) ? String(d[f]).replace('.', ',') : ''}"></label>${sub ? html`<p class="soft small gap">${sub}</p>` : ''}`;
const yesno = (d, f) => html`<div class="keys gap">${[['yes', 'Có'], ['no', 'Không']].map(([v, t]) => html`<button class="key" data-act="ob-set" data-f="${f}" data-v="${v}" aria-pressed="${d[f] === v}">${t}</button>`)}</div>`;

export function applyAnswer(d, f, v) {
  const n = { ...d };
  if (f === 'days') { n.days = +v; if (n.dows.length !== n.days) n.dows = SUGGEST[n.days] || []; }
  else if (f === 'ball') n.ball = v === '' || n.ball === +v ? null : +v;
  else if (f === 'dow') { const x = +v; n.dows = n.dows.includes(x) ? n.dows.filter(k => k !== x) : [...n.dows, x]; }
  else if (f === 'pain') { n.painsSet = true; n.pains = v === 'none' ? [] : n.pains.includes(v) ? n.pains.filter(k => k !== v) : [...n.pains, v]; }
  else n[f] = v;
  return n;
}

const BODY = {
  goal: d => html`${group(d, opt('goal', 'lean', 'Lấy lại 6 múi', 'Giảm mỡ từ từ, giữ cơ'), opt('goal', 'muscle', 'Tăng cơ', 'Lên cơ và sức mạnh'), opt('goal', 'health', 'Khoẻ và đều', 'Quay lại nhịp vận động'))}`,
  health: d => html`<p>Thận của sếp có vấn đề gì cần theo dõi không?</p>${yesno(d, 'kidney')}
    <p style="margin-top:22px">Trong 6 tháng qua có phẫu thuật không?</p>${yesno(d, 'surgery')}
    ${d.surgery === 'yes' ? html`<label class="f">Ngày phẫu thuật, nếu nhớ<input class="in" type="date" data-ob="surgeryDate" value="${d.surgeryDate}"></label>` : ''}`,
  clear: d => html`${group(d, opt('clearance', 'full', 'Cho tập bình thường, không giới hạn'), opt('clearance', 'limits', 'Cho tập, có dặn giới hạn'), opt('clearance', 'unsure', 'Cho tập, nhưng chưa hỏi rõ giới hạn', '{HLV} sẽ xếp ở mức giữ an toàn'), opt('clearance', 'no', 'Chưa cho tập, hoặc chưa hỏi', '{HLV} chưa xếp buổi tạ nào'))}
    ${d.clearance === 'limits' ? html`<label class="f">Bác sĩ dặn gì?<textarea class="in" data-ob="limits">${d.limits}</textarea></label>${field(d, 'maxKg', 'Tạ tối đa được nâng (kg), nếu có', 'Bỏ trống nếu không dặn', 'Tính tổng tạ hai tay. App sẽ không cho vượt số này.')}` : ''}`,
  days: d => html`<div class="keys">${[2, 3, 4].map(n => html`<button class="key" data-act="ob-set" data-f="days" data-v="${n}" aria-pressed="${d.days === n}">${n} buổi</button>`)}</div>
    <div class="stack gap">${choice(d, opt('days', 5, '5 buổi xoay vòng', 'Push 1, Pull 1, Leg, Push 2, Pull 2. Rảnh ngày nào tập ngày đó, cần phòng gym'))}</div>
    <p class="soft small" style="margin-top:10px">Mới tập lại thì 3 buổi một tuần là đủ. Vòng 5 buổi cũng chỉ cho 3 buổi trong 7 ngày ở hai tuần đầu.</p>
    ${d.days === 5 ? html`<p style="margin-top:20px">Có ngày nào cố định đá bóng hay chạy nhiều không?</p><div class="keys gap" style="gap:6px">${DOWS.map(([v, t]) => html`<button class="key" style="padding:0" data-act="ob-set" data-f="ball" data-v="${v}" aria-pressed="${d.ball === v}">${t}</button>`)}</div><p class="soft small gap">Buổi chân sẽ tránh ngày đó, cả hôm trước và hôm sau. Không có thì bỏ trống.</p>` : ''}
    ${d.days && d.days !== 5 ? html`<p style="margin-top:20px">Vào những ngày nào?</p><div class="keys gap" style="gap:6px">${DOWS.map(([v, t]) => html`<button class="key" style="padding:0" data-act="ob-set" data-f="dow" data-v="${v}" aria-pressed="${d.dows.includes(v)}">${t}</button>`)}</div>
    ${d.dows.length !== d.days ? html`<p class="red gap">Đang chọn ${d.dows.length} ngày, cần đúng ${d.days} ngày.</p>` : ''}` : ''}`,
  place: d => group(d, opt('place', 'gym', PLACES.gym.label, 'Có máy, cáp, tạ đơn, ghế'), opt('place', 'home_db', PLACES.home_db.label, 'Thêm được dây kháng lực thì càng tốt'), opt('place', 'home', PLACES.home.label, 'Cần một sợi dây kháng lực')),
  exp: d => group(d, opt('exp', 'new', 'Chưa tập tạ bao giờ'), opt('exp', 'back', 'Từng tập, đang nghỉ lâu'), opt('exp', 'regular', 'Đang tập đều mỗi tuần')),
  pain: d => html`<p class="soft small">Đau hông lưng, tiểu ra máu hay sốt thì không chọn ở đây. Gọi bác sĩ trước đã.</p><div class="stack gap">${PAINS.map(([v, t]) => html`<button class="key left" data-act="ob-set" data-f="pain" data-v="${v}" aria-pressed="${d.pains.includes(v)}"><b>${t}</b></button>`)}<button class="key left" data-act="ob-set" data-f="pain" data-v="none" aria-pressed="${d.painsSet && !d.pains.length}"><b>Không đau chỗ nào</b></button></div>`,
  body: d => html`${field(d, 'weight', 'Cân nặng (kg)', 'Bỏ trống nếu chưa cân', '{HLV} dùng để đoán tạ buổi đầu và tính lượng đạm.')}
    ${field(d, 'waterGoal', 'Nước mỗi ngày (lít)', 'Bỏ trống nếu bác sĩ chưa dặn')}
    <div class="two" style="align-items:end">${field(d, 'proteinLo', 'Đạm từ (g/kg)', 'Bỏ trống')}${field(d, 'proteinHi', 'Đến (g/kg)', 'Bỏ trống')}</div>
    <p class="soft small" style="margin-top:8px">Bác sĩ dặn mức khác thì theo bác sĩ.</p>`,
};

export function onboardingView(ob, editing) {
  const { step, d, pre } = ob;
  if (step < 0) return html`<main class="page cta2"><section class="lcd" style="padding:24px 20px 22px"><div class="big" style="font-size:44px">{HLV} là huấn luyện viên của sếp.</div><div class="dots" aria-hidden="true">${STEPS.map((_, i) => html`<i class="${i ? '' : 'now'}"></i>`)}</div><p>Sếp trả lời 8 câu ngắn. {HLV} lên giáo án riêng, rồi sau mỗi buổi chỉnh lại theo đúng số sếp ghi.</p></section>
    <p style="margin-top:20px"><b>{HLV} không phải bác sĩ.</b> Bác sĩ dặn khác {HLV} thì nghe bác sĩ nhé sếp.</p><p class="soft gap">Mọi thứ nằm trong máy này. Chỉ khi sếp nối Google Sheet riêng thì app mới gửi buổi tập lên đó.</p></main>
    <div class="foot"><div class="stack"><button class="key hot" data-act="ob-next">Bắt đầu</button><button class="key" data-act="pick-file">Nạp tệp {HLV} gửi hoặc bản sao lưu</button></div></div>`;
  const s = STEPS[step], filled = s.fields.some(f => pre.includes(f)), last = step === STEPS.length - 1;
  return html`<main class="page cta"><div class="dots" style="margin:0 0 16px;justify-content:flex-start;gap:8px" role="img" aria-label="Câu ${step + 1} trên ${STEPS.length}">${STEPS.map((_, i) => html`<i class="${i < step ? 'past' : i === step ? 'now' : ''}"></i>`)}</div>
    <h1>${s.title}</h1>${filled ? html`<p class="soft gap pre">{HLV} điền sẵn theo ghi chú cũ. Sai thì sếp sửa.</p>` : ''}<div style="margin-top:16px">${BODY[s.id](d)}</div></main>
    <div class="foot"><div style="display:grid;grid-template-columns:104px 1fr;gap:10px"><button class="key" data-act="ob-back">${step === 0 && editing ? 'Thôi' : 'Lùi'}</button><button class="key hot" data-act="ob-next" ${s.ok(d) ? '' : 'disabled'}>${last ? 'Xếp giáo án' : 'Tiếp'}</button></div></div>`;
}
export function toProfile(d) {
  const { painsSet, ...p } = d;
  if (p.clearance !== 'limits') { p.limits = ''; p.maxKg = null; }
  if (p.surgery !== 'yes') p.surgeryDate = '';
  if (p.proteinLo && p.proteinHi && p.proteinLo > p.proteinHi) [p.proteinLo, p.proteinHi] = [p.proteinHi, p.proteinLo];
  return p;
}
