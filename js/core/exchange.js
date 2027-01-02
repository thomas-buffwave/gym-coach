// Trao đổi với Buu, không phụ thuộc đường truyền: gói dữ liệu gửi đi, đọc buổi nhận về, xét, nhận, hoàn tác.
import { EX, SLOTS, isCustom } from './exercises.js';
import { PHASE_NAME } from './plan.js';
import { perWeek } from './round.js';
import { dayKey, vnDay, vnTime, DAY } from './progress.js';
import { checkNext, known, latestSession, restDays } from './safety.js';
import { basePreview, nextRules } from './engine.js';
import { sessionVolume, e1rm } from './stats.js';
import { checksum } from './backup.js';
import { named } from './name.js';

export const SCHEMA = 2;
// Mức ngày nghỉ Buu chuẩn bị sẵn: 1–2, 3–4, 5–7, từ 8 ngày
export const BUCKETS = [[1, '1–2 ngày'], [3, '3–4 ngày'], [5, '5–7 ngày'], [8, 'từ 8 ngày']];
export const bucketOf = rest => [8, 5, 3, 1].find(d => rest >= d) || 1;
// Không cho gửi phần đau và ghi chú thì các mã lộ ra chuyện đó cũng phải giấu, chỉ nói là có phần không gửi
const SECRET = ['pain', 'ease'];
const code = (c, share) => !share.pain && SECRET.includes(c) ? 'an' : c;

export function sessionPayload(st, s, share) {
  const hidden = !share.pain && (s.halted || s.eased || s.note || s.items.some(i => i.pain || i.note || SECRET.includes(i.target.code)));
  return {
    v: SCHEMA, id: s.id, day: vnDay(s.startedAt), start: vnTime(s.startedAt), min: Math.max(1, Math.round((s.endedAt - s.startedAt) / 60000)),
    key: s.dayKey, name: s.name, week: s.week + 1, ...(s.round === undefined ? {} : { round: s.round }), kind: s.phase, phase: PHASE_NAME[s.phase] || s.phase, counted: !!s.counted, tired: !!s.tired, by: s.by || 'app',
    vol: Math.round(sessionVolume(s)), omitted: !!hidden, ...(share.pain && s.halted ? { halted: true } : {}), ...(share.pain && s.note ? { memo: s.note } : {}),
    items: s.items.map(i => {
      const ex = EX[i.ex], t = i.target;
      return { slot: i.slot, ex: i.ex, name: ex.name, ...(ex.custom ? { custom: true, muscle: ex.muscle } : {}), ...(i.added ? { added: true } : {}), unit: ex.unit, side: ex.side, load: ex.load, plan: { sets: t.sets, reps: t.reps, rir: t.rir, kg: t.kg, rest: t.rest, ...(t.rests ? { rests: t.rests } : {}), ...(t.move ? { move: t.move } : {}), ...(t.less ? { less: 1 } : {}), ...(t.plus ? { plus: t.plus } : {}), ...(t.tired ? { tired: true } : {}), code: code(t.code, share) },
        sets: i.sets.map(x => [x.kg, x.reps, x.rir]), ...(i.sets.some(x => x.want) ? { rests: i.sets.map(x => x.want ? [x.want, x.rest, x.move ? 1 : 0] : null) } : {}), skipped: !!i.skipped, swapped: !!i.closed, ...(i.from ? { from: i.from, fromName: EX[i.from].name } : {}), ...(i.why && (share.pain || i.why !== 'kho') ? { why: i.why } : {}), ...(e1rm(i) ? { e1: e1rm(i) } : {}), ...(share.pain ? { pain: !!i.pain, ...(i.pain && i.painAt ? { painAt: i.painAt } : {}), note: i.note || '' } : {}) };
    }),
  };
}
export function dayPayload(st, day, share) {
  const kg = share.weight ? st.weights.find(w => w.d === day)?.kg : undefined, water = share.water ? st.days[day]?.water : undefined;
  return kg === undefined && !water ? null : { v: SCHEMA, id: 'd' + day, day, ...(kg !== undefined ? { kg } : {}), ...(water ? { water } : {}) };
}
// Bản kê để Buu xếp buổi kế: trần an toàn tính sẵn cho từng mức ngày nghỉ, tính từ buổi gần nhất nên không đổi theo giờ mở app
export const planId = id => 'p' + id.slice(1);
export function planPayload(st, share) {
  const last = latestSession(st.sessions); if (!last) return null;
  const head = { v: SCHEMA, id: planId(last.id), after: last.id, day: vnDay(last.startedAt), perWeek: st.plan?.days?.length ? perWeek(st, last.startedAt + DAY) : 0 };
  if (st.hold || !st.plan || st.plan.blocked) return { ...head, rules: null, omitted: !share.pain, ...(share.pain ? { locked: true } : {}) };
  const plain = { ...st, checkin: null }, mask = l => ({ ...l, code: code(l.code, share) });
  const rules = Object.fromEntries(BUCKETS.map(([d]) => { const r = nextRules(plain, last.startedAt + d * DAY); return [d, { ...r, stop: null, slots: r.slots.map(x => ({ ...x, target: mask(x.target), can: x.can.map(c => { const { name, load, unit, side, ...l } = mask(c); return l; }) })) }]; })); // tên và kiểu tính thì công cụ tự tra, để bản kê vừa một ô Sheet
  // Một ô Sheet chứa tối đa 50.000 ký tự: nhiều bài tự thêm quá thì chỉ kê những bài đang nằm trong giáo án
  if (JSON.stringify(rules).length > 42000) for (const r of Object.values(rules)) for (const x of r.slots) x.can = x.can.filter(c => !isCustom(c.ex) || c.ex === x.ex);
  const custom = (st.custom || []).filter(c => !c.off).slice(-40).map(({ id, name, muscle, load, side, cue }) => ({ id, name, muscle, load, side, cue }));
  const hidden = !share.pain && (st.easeLeft || Object.values(rules).some(r => r.slots.some(x => x.can.some(c => c.code === 'an'))));
  return { ...head, rules, ...(custom.length ? { custom } : {}), omitted: !!hidden };
}
export function checkPayload(c, share) { // câu hỏi thăm trước buổi, chỉ để phân tích về sau
  return { v: SCHEMA, id: c.id, day: vnDay(c.at), time: vnTime(c.at), after: c.after, rest: c.rest, feel: c.feel, sleep: c.sleep, ...(c.short ? { short: true } : {}), ...(c.heavy === undefined ? {} : { heavy: c.heavy }), by: c.by, line: share.pain ? named(c.line || '') : '', omitted: !share.pain && !!c.pains?.length, ...(share.pain ? { pains: c.pains || [] } : {}) };
}

// ---- việc còn phải đẩy lên: so mã nội dung với lần đẩy trước nên đẩy lại bao nhiêu lần cũng không trùng
export const defaultShare = () => ({ weight: false, water: false, pain: false });
export function pending(st, link, now) {
  const out = [], sent = link.sent || {}, add = (t, data) => { const h = checksum(JSON.stringify(data)); if (sent[data.id] !== h) out.push({ t, id: data.id, h, data }); };
  for (const s of st.sessions) add('session', sessionPayload(st, s, link.share));
  for (const d of new Set([...st.weights.map(w => w.d), ...Object.keys(st.days)])) {
    const p = dayPayload(st, d, link.share);
    if (p) add('day', p); else if (sent['d' + d]) out.push({ t: 'del', id: 'd' + d });
  }
  for (const id of st.gone || []) if (sent[id]) out.push({ t: 'del', id });
  for (const c of st.checks || []) add('check', checkPayload(c, link.share));
  const plan = planPayload(st, link.share); if (plan) add('plan', plan);
  return out;
}
export function markSent(link, items, now) {
  const sent = { ...link.sent };
  for (const i of items) { if (i.t === 'del') delete sent[i.id]; else sent[i.id] = i.h; }
  return { ...link, sent, last: now };
}

// ---- đọc buổi nhận về: dữ liệu lạ, kiểm từng trường, chỉ lấy đúng trường đã biết
export class NextError extends Error { constructor(kind, text, reasons = []) { super(text); this.kind = kind; this.reasons = reasons; } }
const fail = (kind, text, reasons) => { throw new NextError(kind, text, reasons); };
const str = (x, max) => typeof x === 'string' ? x.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]+/g, ' ').trim().slice(0, max) : '';
const num = (x, lo, hi) => typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi;
export const MAX_NEXT = 20000;

export function parseNext(raw) {
  let o = raw;
  if (typeof raw === 'string') {
    if (raw.length > MAX_NEXT) fail('hong', 'Buổi gửi về dài bất thường nên app không đọc.');
    try { o = JSON.parse(raw); } catch { fail('hong', 'Buổi gửi về bị hỏng, app không đọc được.'); }
  }
  if (!o || typeof o !== 'object' || Array.isArray(o)) fail('hong', 'Buổi gửi về bị hỏng, app không đọc được.');
  if (num(o.v, SCHEMA + 1, 1e6)) fail('moi', 'Buổi này dành cho bản app mới hơn. Sếp cập nhật app rồi thử lại.');
  if (o.v !== SCHEMA || !/^n[0-9a-f]{8}$/.test(o.id) || !/^s\d{10,16}$/.test(o.after) || !o.plans || typeof o.plans !== 'object') fail('hong', 'Buổi gửi về thiếu dữ liệu.');
  const plans = {};
  for (const [d] of BUCKETS) {
    const p = Object.hasOwn(o.plans, d) ? o.plans[d] : null;
    if (!p || !Array.isArray(p.items) || !p.items.length || p.items.length > 8) fail('hong', 'Buổi gửi về thiếu dữ liệu.');
    plans[d] = { note: str(p.note, 600), items: p.items.map(i => {
      if (!i || typeof i !== 'object' || !known(i.ex) || typeof i.slot !== 'string' || !num(i.sets, 1, 10) || !num(i.reps, 1, 600) || !num(i.rir, 0, 5) || !num(i.kg, 0, 500) || !num(i.rest, 0, 900) || (i.rests !== undefined && (!Array.isArray(i.rests) || i.rests.length > 9 || !i.rests.every(r => num(r, 0, 900)))) || (i.move !== undefined && !num(i.move, 0, 900))) fail('hong', 'Có bài trong buổi gửi về mà app không hiểu.');
      return { slot: i.slot, ex: i.ex, sets: i.sets, reps: i.reps, rir: i.rir, kg: i.kg, rest: i.rest, ...(i.rests?.length ? { rests: [...i.rests] } : {}), ...(i.move !== undefined ? { move: i.move } : {}), why: str(i.why, 200) };
    }) };
  }
  return { id: o.id, after: o.after, at: str(o.at, 30), plans };
}
// Cất buổi tải về. Chỉ nhận khi nó xếp theo đúng buổi gần nhất; sai hoặc hỏng thì ném lỗi, sổ không đổi.
export function store(st, raw) {
  const prep = parseNext(raw), last = latestSession(st.sessions);
  if (!last || prep.after !== last.id) fail('khac', 'Buổi này xếp theo một buổi tập khác nên app không dùng.');
  return st.prep?.id === prep.id ? st : { ...st, prep };
}
export const hasPrep = st => !!st.prep && st.prep.after === latestSession(st.sessions)?.id;

// Chỉ hạ, không bao giờ nâng: những điều hôm nay mới biết mà lúc xếp buổi Buu chưa biết
function adapt(st, rules, items, rest, now) {
  const c = st.checkin?.day === dayKey(now) ? st.checkin : null, pains = c?.pains || [], tired = c && (c.feel === 'tired' || c.sleep === 'short'), told = [];
  const out = [];
  for (const i of items) {
    const s = rules.slots.find(x => x.slot === i.slot);
    if (c?.short && !s && SLOTS[i.slot] && !SLOTS[i.slot].main) { told.push('bỏ bài phụ vì hôm nay ít giờ'); continue; }
    if (EX[i.ex].avoid.some(a => pains.includes(a))) { // đau đúng chỗ bài này đè lên: lấy bài giáo án trong máy đã tránh chỗ đau
      if (s && !items.some(x => x !== i && x.ex === s.ex) && !out.some(x => x.ex === s.ex)) { const t = s.target; out.push({ slot: i.slot, ex: s.ex, sets: t.sets, reps: t.reps, rir: t.rir, kg: t.kg, rest: t.rest, ...(t.rests ? { rests: t.rests } : {}), ...(t.move ? { move: t.move } : {}), why: 'Đổi vì hôm nay sếp báo đau' }); }
      told.push('đổi bài tránh chỗ đau'); continue;
    }
    const l = s?.can.find(x => x.ex === i.ex);
    const late = l?.code === 'gap' || !!l?.less; // nghỉ lâu nên phải giảm
    if (!l || (!tired && !late)) { out.push(i); continue; }
    const n = { ...i, sets: Math.min(tired && !l.less ? Math.max(1, i.sets - 1) : i.sets, l.sets), reps: Math.min(i.reps, l.reps, i.kg > l.now ? l.base : 600), rir: Math.max(i.rir, l.rir), kg: Math.min(i.kg, l.kg) }, less = ['sets', 'reps', 'kg'].some(k => n[k] < i[k]) || n.rir > i.rir;
    if (tired) told.push('bớt set vì hôm nay mệt'); if (late && less) told.push(rest >= 5 ? 'nhẹ lại vì nghỉ lâu' : 'giữ mức nhẹ của đợt này');
    out.push(n);
  }
  return { items: out, told: [...new Set(told)] };
}
// Buổi tập hôm nay, ra ngay không cần mạng: lấy buổi Buu xếp sẵn theo số ngày nghỉ thật, không có hoặc không an toàn thì dùng giáo án trong máy.
export function prepare(st, now) {
  const base = basePreview(st, now), last = latestSession(st.sessions), rest = restDays(st.sessions, now); if (!base || st.hold) return null;
  const local = (line, reasons = []) => ({ src: 'app', rest, line, reasons, note: '', rows: base.items.map(x => ({ slot: x.slot, from: { ex: x.ex, ...x.target }, to: { ex: x.ex, ...x.target }, same: true, why: '' })), items: null });
  if (!last) return local('Chưa có buổi nào để {HLV} đọc, nên buổi đầu theo giáo án trong máy.');
  if (!hasPrep(st)) return local(`{HLV} chưa đọc tới buổi ngày ${vnDay(last.startedAt).slice(8)}/${vnDay(last.startedAt).slice(5, 7)}, nên hôm nay theo giáo án trong máy.`);
  const rules = nextRules(st, now), own = bucketOf(rest), ds = BUCKETS.map(b => b[0]);
  // Vòng Push, Pull, Leg đổi buổi theo thứ trong tuần: mức này lệch buổi thì lấy mức nghỉ dài hơn, rồi tới mức ngắn hơn
  const fit = d => { const p = st.prep.plans[d], { items, told } = adapt(st, rules, p.items, rest, now); return { p, items, told, reasons: checkNext(rules, { items }) }; };
  const ours = d => st.prep.plans[d].items.some(i => base.day.slots.some(s => s.slot === i.slot));
  const d = [own, ...ds.filter(x => x > own), ...ds.filter(x => x < own).reverse()].find(ours) ?? own, { p, items, told, reasons } = fit(d);
  if (reasons.length) return local(rules.stop ? `${rules.stop} Vẫn tập thì theo giáo án trong máy.` : 'Buổi {HLV} xếp không qua luật an toàn, nên hôm nay theo giáo án trong máy.', rules.stop ? [] : reasons);
  return { src: 'buu', rest, id: st.prep.id, note: p.note, line: told.length ? `App đã ${told.join(', ')}.` : '', reasons: [], items, rows: compare(base, items) };
}
function compare(base, items) {
  const rows = items.map(i => { const old = base.items.find(x => x.slot === i.slot), t = old.target; return { slot: i.slot, from: { ex: old.ex, ...t }, to: i, same: old.ex === i.ex && ['sets', 'reps', 'rir', 'kg'].every(k => t[k] === i[k]), why: i.why }; });
  return [...rows, ...base.items.filter(x => !items.some(i => i.slot === x.slot)).map(x => ({ slot: x.slot, from: { ex: x.ex, ...x.target }, to: null, same: false, why: '' }))];
}
