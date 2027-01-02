// Lời của Buu. Ngắn, nói rõ đổi gì và vì sao. Cùng dữ liệu thì luôn ra cùng câu.
import { EX } from './exercises.js';
import { itemDone } from './engine.js';

export const fmt = n => String(Math.round(n * 100) / 100).replace('.', ',');
export const big = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
export const unitOf = ex => ex.unit === 'sec' ? 'giây' : 'rep';
export const loadText = (ex, kg) => ex.load === 'body' ? 'thể trọng' : ex.load === 'band' ? 'dây' : `${fmt(kg)} kg`;
const pick = (arr, seed) => arr[Math.abs(seed) % arr.length];

// Vì sao có mục tiêu này. short dùng cho màn tập và phần sau buổi.
export function reason(ex, t) {
  const u = unitOf(ex), kg = loadText(ex, t.kg), from = t.from !== undefined ? loadText(ex, t.from) : '';
  switch (t.code) {
    case 'coach': return t.why || '{HLV} xếp riêng bài này cho hôm nay.';
    case 'base': return `Đang lấy số nền nên giữ nguyên, làm trong khoảng ${t.reps} tới ${t.hi} ${u}.`;
    case 'flag': return `Hai lần liền hụt ${u} nên giữ tạ, chưa tăng. {HLV} sẽ xem lại bài này.`;
    case 'first': if (t.hi && !t.kg && ex.load !== 'body' && ex.load !== 'band') return `Lần đầu nên tạ để trống. Chọn mức làm được ${t.reps} tới ${t.hi} ${u} mà vẫn còn dư ${t.rir}.`;
      return ex.load === 'body' || ex.load === 'band' ? 'Lần đầu ghi bài này. Làm chậm, chuẩn dáng là đạt.'
      : 'Lần đầu ghi bài này nên {HLV} đoán tạ thấp. Thấy nhẹ quá cứ bấm cộng, nặng thì bấm trừ.';
    case 'pain': return ex.load === 'body' || ex.load === 'band' ? 'Lần trước sếp báo đau. Đổi bài là tốt nhất, còn tập thì thật nhẹ.' : `Lần trước sếp báo đau nên hạ từ ${from} còn ${kg}. Còn đau thì đổi bài.`;
    case 'gap': return t.pct === 1 ? `Nghỉ ${t.gap} ngày rồi nên giữ tạ và bớt một set.` : t.pct && t.kg && t.kg === t.from ? `Vừa nghỉ ${t.gap} ngày. Một nấc tạ ở bài này quá lớn nên giữ ${kg}, bớt rep và chừa thêm.` : t.pct ? `Vừa nghỉ ${t.gap} ngày nên bớt ${Math.round(100 - t.pct * 100)}% tạ và tập ít set lại.` : `Nghỉ bài này ${t.gap} ngày rồi, {HLV} cho nhẹ lại để cơ quen dần.`;
    case 'back': return t.pct ? `Lần trước đã nhẹ lại sau quãng nghỉ dài. Lần này lên ${kg}, lần sau mới về ${from}.` : t.gap ? `Bài này ${t.gap} ngày chưa gặp lại nên giữ tạ, chưa tăng.` : 'Về lại mức trước khi nghỉ, lần này chưa tăng.';
    case 'rest': return 'Đã nghỉ đủ mà set sau vẫn tụt nhiều rep, nên nghỉ thêm 30 giây và giữ tạ.';
    case 'drop': return `Nghỉ thêm rồi mà set sau vẫn tụt nhiều rep, nên bớt từ ${from} còn ${kg}.`;
    case 'ease': return 'Mới quay lại sau khi phải dừng nên tập nhẹ và ít set.';
    case 'easy': return 'Đợt tập nhẹ: bớt set, bớt tạ, giữ dáng đẹp.';
    case 'hard': return t.from && t.from !== t.kg ? `Lần trước gần cạn sức nên bớt từ ${from} còn ${kg}.` : 'Lần trước gần cạn sức. Giữ mức này, chừa lại sức.';
    case 'stuck': return t.from && t.from !== t.kg ? `Hai lần liền hụt ${u}, lùi về ${kg} lấy đà.` : `Hai lần liền hụt ${u}, giữ mức này và làm chậm lại.`;
    case 'missed': return `Lần trước hụt vài ${u}. Giữ nguyên, làm cho đủ đã.`;
    case 'settle': return `Lần trước mới có 1 set ở ${kg}. Lần này làm trọn các set ở mức đó đã.`;
    case 'hold': return 'Giữ nguyên. Đủ số mà vẫn còn dư sức thì mới lên.';
    case 'moresets': return 'Lần này thêm set, nên tạ giữ nguyên. Mỗi lần chỉ đổi một thứ.';
    case 'light': return `Lần trước còn dư nhiều sức, lên từ ${from} thành ${kg}.`;
    case 'rep': return `Lần trước đủ hết. ${ex.load === 'body' || ex.load === 'band' ? 'Thêm' : `Giữ ${kg}, thêm`} ${t.reps - t.fromReps} ${u}.`;
    case 'load': return `Đủ ${u} nhiều buổi liền, lên từ ${from} thành ${kg} và quay về ${t.reps} ${u}.`;
    case 'limit': return `Giữ ở ${kg} theo giới hạn tạ bác sĩ dặn.`;
    case 'cap': return ex.load === 'band' ? 'Kịch số rep rồi. Đổi sang dây cứng hơn nếu có.' : 'Kịch mức rồi. Làm chậm hơn, hoặc đổi sang bài khó hơn.';
    default: return '';
  }
}

// Phản ứng ngay sau một set
export function afterSet(ex, item, set, next, guard) {
  const u = unitOf(ex), t = item.target, n = item.sets.length;
  if (set.rir === 0) return { tone: 'warn', text: next.kg && next.kg < set.kg ? `Cạn sạch rồi. Set sau còn ${fmt(next.kg)} kg, và chừa lại sức nhé sếp.` : 'Cạn sạch rồi. Set sau dừng sớm hơn, đừng cố.' };
  if (guard && set.rir === 1) return { tone: 'warn', text: 'Hơi sát. {HLV} muốn sếp luôn chừa ít nhất 2 rep.' };
  if (itemDone(item)) return { tone: 'ok', text: pick(['Xong bài này. Gọn!', 'Đủ set rồi, qua bài kế.', 'Bài này đẹp. Đi tiếp thôi sếp.'], n + t.reps + item.ex.length) };
  if (next.code === 'askUp') return { tone: 'ok', text: 'Nếu còn dư từ 6 rep thì sếp bấm + tăng một nấc. Dư 5 thì giữ nguyên.' };
  if (next.code === 'askDown') return { tone: 'warn', text: 'Hơi nặng. Set sau sếp bấm − giảm một nấc nhé.' };
  if (next.code === 'up') return { tone: 'ok', text: `Còn dư nhiều nha. Set sau thử ${fmt(next.kg)} kg, dáng vẫn phải chuẩn.` };
  if (set.reps < t.reps - 1) return { tone: 'warn', text: `Hụt ${t.reps - set.reps} ${u}. Nghỉ cho đủ rồi làm tiếp, không vội.` };
  if (next.code === 'near') return { tone: 'warn', text: 'Nặng hơn {HLV} tính. Set sau thấy đuối thì dừng sớm.' };
  return { tone: 'ok', text: pick(['Đúng ý {HLV}. Nghỉ đi sếp.', 'Chuẩn. Thở đều, uống ngụm nước.', 'Ngon. Set sau giữ y vậy.'], n + t.reps + item.ex.length) };
}

export function sessionVerdict(session) {
  const sets = session.items.flatMap(i => i.sets);
  const zero = sets.filter(s => s.rir === 0).length;
  const pain = session.items.filter(i => i.pain).map(i => EX[i.ex].name);
  if (session.halted) return { tone: 'warn', text: 'Buổi này dừng vì có dấu hiệu lạ. Phần đã tập {HLV} vẫn giữ.' };
  if (pain.length) return { tone: 'warn', text: `Sếp báo đau ở ${pain.join(', ')}. Buổi sau {HLV} hạ tạ, còn đau thì đổi bài và hỏi bác sĩ.` };
  if (zero) return { tone: 'warn', text: `Có ${zero} set tập tới cạn sức. Mục tiêu là tập đều, không phải tập kiệt. Dừng sớm hơn một chút nhé.` };
  if (!session.counted) return { tone: 'ok', text: 'Mới được dưới nửa buổi, nên lần tới {HLV} xếp lại đúng buổi này. Không sao hết.' };
  const full = session.items.every(i => i.skipped || i.closed || i.sets.length >= i.target.sets);
  return { tone: 'ok', text: full ? pick(['Trọn buổi, không thiếu set nào. Sếp làm {HLV} nở mũi.', 'Đủ hết! Giờ ăn uống đàng hoàng rồi ngủ sớm nha sếp.', 'Buổi này sạch đẹp. Cứ đều vậy là có kết quả.'], session.position) : 'Được phần lớn buổi rồi. Đều quan trọng hơn đủ.' };
}

export function weightAdvice(rate, goal) {
  if (rate === null) return 'Cân 2 tới 3 lần một tuần, buổi sáng, để {HLV} thấy được xu hướng.';
  const r = `${rate > 0 ? '+' : '−'}${fmt(Math.abs(Math.round(rate * 10) / 10))}% mỗi tuần`;
  if (goal === 'lean') {
    if (rate < -1) return `${r}. Xuống hơi nhanh, dễ mất cơ. Ăn thêm chút nhé sếp.`;
    if (rate < -0.2) return `${r}. Nhịp giảm đẹp, giữ vậy.`;
    if (rate <= 0.2) return `${r}. Cân đang đứng. Xem lại đồ uống ngọt và ăn vặt trước đã.`;
    return `${r}. Đang tăng, ngược với mục tiêu giảm mỡ.`;
  }
  return `${r}.`;
}

export const SIGNS = [
  { id: 'flank', text: 'Đau hông lưng hoặc đau quặn một bên', urgent: false },
  { id: 'blood', text: 'Tiểu ra máu, hoặc nước tiểu nâu sẫm', urgent: false },
  { id: 'fever', text: 'Sốt hoặc rét run', urgent: false },
  { id: 'lowurine', text: 'Tiểu ít hẳn hoặc không tiểu được', urgent: true },
  { id: 'muscle', text: 'Cơ đau hoặc sưng dữ dội, yếu bất thường', urgent: false },
  { id: 'chest', text: 'Đau ngực, khó thở, choáng hoặc ngất', urgent: true },
];
export function signAdvice(ids) {
  const urgent = ids.some(i => SIGNS.find(s => s.id === i)?.urgent) || (ids.includes('fever') && (ids.includes('flank') || ids.includes('blood')));
  return urgent
    ? { urgent, title: 'Dừng tập. Đi cấp cứu ngay.', text: 'Gọi 115 hoặc nhờ người đưa tới bệnh viện gần nhất. Đừng tự lái xe.' }
    : { urgent, title: 'Dừng tập. Liên hệ bác sĩ ngay hôm nay.', text: 'Gọi bác sĩ đang theo dõi sếp và kể đúng các dấu hiệu này. Không gọi được, hoặc thấy nặng lên thì đi cấp cứu.' };
}
