// Set khởi động. Không ghi vào sổ, không tính khối lượng, không dùng để lên tạ.
// Số phần trăm, rep và giờ nghỉ do Master Roshi duyệt ngày 02/01/2027, là kinh nghiệm huấn luyện chứ không lấy từ nghiên cứu nào.
import { EX } from './exercises.js';
import { hasKg, stepFor, floorTo } from './progress.js';

const BAR = 20; // thanh đòn không
const MID = ['f_push', 'f_row', 'p1_press', 'l_rdl', 'p2_inc']; // bài lớn giữa buổi: một lượt 50%. Ghi theo chỗ trong giáo án nên đổi bài vẫn theo luật bài gốc

// Dò tạ cho bài chưa có mức tạ: tăng dần từng nấc, thấy vừa sức thì dừng. Sau lượt cuối nghỉ 2 phút rồi vào set chính
export const PROBE_REST = 120;
const PROBE = [{ probe: 'Rất nhẹ', reps: '10', rest: 60 }, { probe: 'Tăng một nấc', reps: '5–6', rest: 60 }, { probe: 'Thêm một nấc', reps: '3–4', rest: PROBE_REST }].map(s => ({ kg: 0, ...s }));

export function warmSets(ex, kg, steps, kind) { // kind: 'first' bài có tạ đầu buổi, 'mid' bài lớn giữa buổi
  if (!hasKg(ex)) return [];
  if (!(kg > 0)) return PROBE; // chưa biết mức tạ thì dò, không chạy phần trăm
  if (!kind && !ex.ask) return [];
  const step = stepFor(ex, steps), low = ex.load === 'bar' || ex.id === 'smithsquat' ? BAR : 0, at = p => Math.max(low, floorTo(kg * p, step));
  const plan = ex.ask ? [[ex.id === 'hack' ? 0 : BAR, 8, ex.id === 'hack' ? 'Bàn trượt không' : 'Thanh không'], [at(.5), 6], [at(.75), 3]] : kind === 'mid' ? [[at(.5), 8]] : [[at(.5), 8], [at(.75), 4]];
  const out = [];
  for (const [v, reps, label] of plan) if (v < kg && (label || v > (out.length ? out[out.length - 1].kg : 0))) out.push({ kg: v, reps, rest: 60, ...(label ? { label } : {}) }); // hai lượt trùng nhau thì bớt
  if (out.length && kind !== 'mid') out[out.length - 1].rest = 90;
  return out;
}
export function warmPlan(st, i) {
  const a = st.active, it = a?.items[i]; if (!it || it.sets.length || it.skipped || it.closed || it.pain || it.warm === 'off') return [];
  const first = !a.items.some((x, k) => k !== i && x.sets.length && hasKg(EX[x.ex]));
  return warmSets(EX[it.ex], it.target.kg, st.settings.steps, first ? 'first' : MID.includes(it.slot) ? 'mid' : '');
}
export function warmOf(st, i) {
  const sets = warmPlan(st, i), k = st.active?.items[i]?.warm || 0;
  return k < sets.length ? { sets, k, now: sets[k] } : null;
}
