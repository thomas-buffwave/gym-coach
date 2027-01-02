// Nhận xét riêng cho từng bài, theo ngưỡng kinh nghiệm của Master Roshi. Chỉ so một bài với chính nó, chưa đủ số buổi thì nói chưa đủ, không đoán.
import { EX } from './exercises.js';
import { exposures, restState } from './progress.js';

export const NEED = 4;
export const WHYS = { ban: 'Máy bận', kho: 'Khó chịu', gio: 'Hết giờ', ngan: 'Không thích' };
export const WHERE = { back: 'Lưng dưới', shoulder: 'Vai', knee: 'Gối', wrist: 'Cổ tay, khuỷu', other: 'Chỗ khác' };
const avg = l => l.reduce((a, b) => a + b, 0) / l.length;
// Sức của một lần tập. Set ghi dư 5+ chỉ cho biết mức tối thiểu nên không tính; bài không có kg thì so số rep hoặc giây
function power(e, ex) {
  const l = e.sets.filter(s => s.rir < 5); if (!l.length) return 0;
  return Math.max(...l.map(s => ['body', 'band'].includes(ex.load) || ex.unit === 'sec' ? s.reps + (ex.unit === 'sec' ? 0 : s.rir) : s.kg * (1 + (s.reps + s.rir) / 30)));
}
// Xu hướng: hai lần mới nhất so với hai lần trước đó. Bỏ đợt nhẹ, lúc mới nghỉ dài về, lần có đau và hôm mệt
export function verdict(sessions, id) {
  const ex = EX[id], l = exposures(sessions, id).filter(e => e.kind !== 'easy' && !e.eased && !e.target.less && !e.target.tired && !e.pain).map(e => power(e, ex)).filter(Boolean);
  if (l.length < NEED) return { kind: 'few', n: l.length, text: `Chưa đủ số liệu (${l.length}/${NEED})` };
  const pct = Math.round((avg(l.slice(0, 2)) / avg(l.slice(2, 4)) - 1) * 1000) / 10;
  return pct >= 2.5 ? { kind: 'up', pct, text: 'Đang tăng' } : pct <= -2.5 ? { kind: 'down', pct, text: 'Đang giảm' } : { kind: 'flat', pct, text: 'Đi ngang' };
}
// Đau từ hai lần trong bốn lần tập gần nhất của bài
export const hurts = (sessions, id) => { const l = exposures(sessions, id).slice(0, 4); return !!l[0]?.pain && l.filter(e => e.pain).length >= 2; };
// Mỗi buổi nhiều nhất một nhận xét, việc cần làm ngay đứng trước
export function highlight(sessions, session) {
  const its = session.items.filter(i => i.sets.length && !i.closed), of = f => its.find(i => f(i.ex)), name = i => EX[i.ex].name; let i;
  if (i = of(id => hurts(sessions, id))) return { kind: 'pain', ex: i.ex, slot: i.slot, text: `${name(i)} làm sếp đau từ hai lần trong bốn lần gần nhất. Nên đổi hẳn sang bài khác.` };
  const rest = i => restState(exposures(sessions, i.ex), EX[i.ex]);
  if (i = its.find(x => rest(x) === 'short')) return { kind: 'rest', ex: i.ex, text: `${name(i)}: ba lần liền set sau tụt nhiều rep, mà nghỉ chưa đủ giờ. Lần tới nghỉ hết đồng hồ rồi hãy vào set.` };
  if (i = its.find(x => rest(x) === 'blind')) return { kind: 'rest', ex: i.ex, text: `${name(i)}: ba lần liền set sau tụt nhiều rep. Lần tới nghỉ đủ giờ và bấm Vào set để app đo được giờ nghỉ.` };
  if (i = its.find(x => ['plus', 'drop'].includes(rest(x)))) return { kind: 'rest', ex: i.ex, text: rest(i) === 'plus' ? `${name(i)}: nghỉ đủ rồi mà set sau vẫn tụt nhiều rep, nên lần tới nghỉ thêm 30 giây.` : `${name(i)}: đã nghỉ thêm mà set sau vẫn tụt, nên lần tới hạ một nấc tạ.` };
  if (i = of(id => ['flat', 'down'].includes(verdict(sessions, id).kind))) { const v = verdict(sessions, i.ex); return { kind: v.kind, ex: i.ex, text: `${name(i)} ${v.kind === 'down' ? 'đang giảm' : 'đang đi ngang'} qua bốn lần tập. Giữ nguyên đã, {HLV} xem giờ nghỉ và khoảng rep trước khi đổi bài.` }; }
  if (i = of(id => verdict(sessions, id).kind === 'up')) return { kind: 'up', ex: i.ex, text: `${name(i)} đang lên đều, sức ước tính tăng ${String(verdict(sessions, i.ex).pct).replace('.', ',')}%. Cứ giữ bài này.` };
  return null;
}
