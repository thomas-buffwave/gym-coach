import { EX, SLOTS, poolOf } from './exercises.js';
import { restAfter } from './timer.js';

export const PLACES = {
  gym: { label: 'Phòng gym', gear: ['db', 'bench', 'barbell', 'machine', 'band'] },
  home_db: { label: 'Ở nhà, có tạ đơn', gear: ['db', 'band'] },
  home: { label: 'Ở nhà, không có tạ', gear: ['band'] },
};
// Phòng gym không chắc có dây; bài dây chỉ là lựa chọn cuối nên không sao.

const FULL3 = [
  { key: 'A', name: 'Buổi A', focus: 'Ngực và lưng, chân nhẹ', slots: ['squat', 'push', 'row', 'hinge', 'core_hold'] },
  { key: 'B', name: 'Buổi B', focus: 'Chân, xà và vai', slots: ['press_leg', 'pull', 'press', 'glute', 'core_bug'] },
  { key: 'C', name: 'Buổi C', focus: 'Từng bên một', slots: ['lunge', 'push_inc', 'row_one', 'delt', 'core_twist'] },
];
const FULL2 = [
  { key: 'A', name: 'Buổi A', focus: 'Toàn thân, đẩy ngang', slots: ['squat', 'push', 'row', 'hinge', 'delt', 'core_hold'] },
  { key: 'B', name: 'Buổi B', focus: 'Toàn thân, kéo dọc', slots: ['press_leg', 'pull', 'press', 'glute', 'row_one', 'core_twist'] },
];
const UL4 = [
  { key: 'A', name: 'Thân trên 1', focus: 'Đẩy ngang, kéo ngang', slots: ['push', 'row', 'press', 'bi', 'tri'] },
  { key: 'B', name: 'Thân dưới 1', focus: 'Đùi trước', slots: ['squat', 'hinge', 'glute', 'core_hold'] },
  { key: 'C', name: 'Thân trên 2', focus: 'Kéo dọc, đẩy dốc', slots: ['pull', 'push_inc', 'row_one', 'delt', 'tri'] },
  { key: 'D', name: 'Thân dưới 2', focus: 'Từng chân', slots: ['press_leg', 'lunge', 'glute', 'core_twist'] },
];

// Vòng Master Roshi giao. Thứ tự và luật dời buổi Leg nằm ở round.js
const PPL = [
  { key: 'P1', name: 'Push 1', focus: 'Ngực, vai, tay sau', slots: ['p1_bench', 'p1_inc', 'p1_press', 'p1_lat', 'p1_tri'] },
  { key: 'K1', name: 'Pull 1', focus: 'Lưng, vai sau, tay trước', slots: ['k1_wide', 'k1_row', 'k1_one', 'k1_face', 'k1_curl'] },
  { key: 'L', name: 'Leg', focus: 'Đùi, mông, bắp chân', slots: ['l_press', 'l_rdl', 'l_ext', 'l_curl', 'l_calf'] },
  { key: 'P2', name: 'Push 2', focus: 'Vai và ngực trên', slots: ['p2_press', 'p2_inc', 'p2_fly', 'p2_lat', 'p2_tri'] },
  { key: 'K2', name: 'Pull 2', focus: 'Lưng dày, vai sau', slots: ['k2_row', 'k2_close', 'k2_sa', 'k2_rev', 'k2_ham'] },
];
// Buổi mở đầu, một lần duy nhất, nằm ngoài vòng
const FIRST = { key: 'F0', name: 'Toàn thân làm quen', focus: 'Dò tạ', note: 'Buổi này để làm quen và dò tạ, không phải để thử sức. Tập xong phải thấy còn khoẻ.', slots: ['f_leg', 'f_push', 'f_row', 'f_curl', 'f_pull', 'f_lat'] };

const P = (kind, name, sets, rir, note) => ({ kind, name, sets, rir, note });
const INTRO = P('intro', 'Làm quen lại', 2, 4, 'Hai set mỗi bài, set nào cũng còn dư khoảng 4 rep.');
const BASE = P('base', 'Dựng nền', 3, 3, 'Lên ba set, còn dư 3 rep. Tạ giữ nguyên ở buổi đầu lên set.');
const EASY = P('easy', 'Tập nhẹ', 2, 4, 'Bớt set, tạ còn chín phần mười để người hồi lại.');
const BUILD = P('build', 'Tăng dần', 3, 3, 'Ba set. Đủ rep hai buổi liền thì mới lên tạ.');
const FIRM = P('firm', 'Chắc tay', 3, 2, 'Ba set, còn dư 2 rep. Không set nào tập tới kiệt sức.');
export const WEEKS = [INTRO, INTRO, BASE, BASE, EASY, BUILD, BUILD, BUILD, EASY, FIRM, FIRM, FIRM];
export const PHASE_NAME = Object.fromEntries([INTRO, BASE, EASY, BUILD, FIRM].map(p => [p.kind, p.name]));
const AFTER = [EASY, BUILD, FIRM, FIRM]; // sau tuần 12 cứ bốn tuần lặp lại, tuần đầu là tuần nhẹ

// Lộ trình 12 vòng cho giáo án xoay vòng, Master Roshi giao 02/01/2027, là kinh nghiệm của Roshi. Một vòng là năm buổi.
// Phải đủ số vòng VÀ đủ số ngày mới sang đợt sau, nên tập thưa hay tập dồn đều không làm độ nặng tăng sớm
const S = (phase, n, min, o) => ({ phase: { ...phase, ...o }, n, min });
const LIGHT = { sets: 3, less: 1, note: 'Bớt một set mỗi bài, tạ còn chín phần mười để người hồi lại.' };
export const ROUTE = [S(INTRO, 1, 14), S(BASE, 3, 21), S(EASY, 1, 0, LIGHT), S(BUILD, 4, 28, { small: 2 }), S(EASY, 1, 0, LIGHT), S(FIRM, 2, 0)];
const LOOP = [S(BUILD, 4, 0, { small: 2 }), S(EASY, 1, 0, LIGHT)]; // xong 12 vòng, trong lúc chờ Roshi soạn lộ trình mới thì lặp bốn vòng tăng dần rồi một vòng nhẹ
export const stageAt = i => i < ROUTE.length ? ROUTE[i] : LOOP[(i - ROUTE.length) % LOOP.length];

export const needsGuard = p => p.surgery === 'yes' || p.clearance !== 'full' || p.kidney === 'yes';

export function pickExercise(slot, gear, pains = [], avoid = [], used = []) {
  const ok = SLOTS[slot].pool.filter(id => fits(EX[id], gear, pains) && !avoid.includes(id));
  return ok.find(id => !used.includes(id)) || ok[0] || null;
}
export function fits(ex, gear, pains = []) {
  return ex.gear.every(g => gear.includes(g)) && !ex.avoid.some(a => pains.includes(a));
}
export function alternatives(slot, currentId, profile, avoid = []) {
  const gear = PLACES[profile.place].gear;
  return poolOf(slot, currentId).filter(id => id !== currentId && !EX[id].ask && fits(EX[id], gear, profile.pains) && !avoid.includes(id));
}

export function buildPlan(profile) {
  const why = [];
  if (profile.clearance === 'no') {
    return { blocked: true, days: [], guard: true, weeks: WEEKS, why: ['Bác sĩ chưa cho tập thì {HLV} chưa xếp buổi tạ nào. Giờ chỉ đi bộ nhẹ, nếu bác sĩ đồng ý.'] };
  }
  const guard = needsGuard(profile);
  let split = profile.days === 2 ? FULL2 : FULL3;
  if (profile.days === 4) {
    if (guard) why.push('Sếp chọn 4 buổi, {HLV} xếp 3 buổi tạ và 1 buổi đi bộ, vì đang ở mức giữ an toàn.');
    else split = UL4;
  }
  if (profile.days === 5) {
    if (profile.place === 'gym') split = PPL;
    else why.push('Vòng Push, Pull, Leg cần máy ở phòng gym, nên tập ở nhà thì {HLV} xếp 3 buổi toàn thân.');
  }
  const gear = PLACES[profile.place].gear;
  const avoid = profile.avoid || [];
  const fill = d => {
    const used = [];
    const slots = d.slots.map(slot => {
      const ex = pickExercise(slot, gear, profile.pains, avoid, used);
      if (ex) used.push(ex);
      return { slot, ex };
    }).filter((s, i, all) => s.ex && all.findIndex(o => o.ex === s.ex) === i);
    return { ...d, slots };
  }, days = split.map(fill);
  why.push(split === PPL ? 'Mở đầu bằng một buổi toàn thân làm quen, rồi năm buổi xoay vòng: Push 1, Pull 1, Leg, Push 2, Pull 2. Nghỉ bao lâu thì mở app vẫn đúng buổi kế.' : split === UL4 ? 'Bốn buổi chia thân trên và thân dưới, mỗi nhóm cơ gặp hai lần một tuần.'
    : `${split.length} buổi toàn thân, để mỗi nhóm cơ được tập ít nhất hai lần một tuần.`);
  if (split === PPL) why.push(...(profile.ball === null || profile.ball === undefined ? [] : ['Leg tránh ngày đá bóng, cả hôm trước lẫn hôm sau. Vướng thì tập buổi khác trước, Leg dời lại chứ không mất.']), 'Buổi mở đầu và vòng 1 chỉ lấy số nền: sếp tự dò tạ, app chưa tăng, ít nhất 14 ngày.', 'Lộ trình đếm theo vòng chứ không theo tuần. Nghỉ từ 5 ngày thì app tự bớt set, từ 8 ngày thì bớt cả tạ, rồi đưa về mức cũ dần dần.');
  if (guard) why.push(`${profile.kidney === 'yes' ? 'Vì thận' : 'Đang ở mức giữ an toàn'}: không set nào tập tới kiệt sức, luôn chừa ít nhất 2 rep, mỗi lần chỉ đổi một thứ là set hoặc tạ.`);
  if (profile.goal === 'lean') why.push('Bụng lộ ra chủ yếu nhờ giảm mỡ từ từ và giữ cơ, nên không có buổi gập bụng riêng.');
  if (profile.pains.length) why.push('{HLV} đã bỏ các bài đè lên chỗ sếp đang đau.');
  if (split !== PPL && !guard && profile.exp === 'regular') why.push('Sếp đang tập đều nên bỏ hai tuần làm quen, vào thẳng tuần 3.');
  return { blocked: false, ...(split === PPL ? { kind: 'ppl', first: fill(FIRST) } : {}), guard, days, weeks: WEEKS, why };
}

export const startPosition = (profile, plan) => (plan.kind !== 'ppl' && !plan.guard && profile.exp === 'regular' ? 2 * plan.days.length : 0);

export function phaseAt(week) { // week từ 0
  return week < WEEKS.length ? WEEKS[week] : AFTER[(week - WEEKS.length) % AFTER.length];
}
export function locate(plan, position) {
  const n = plan.days.length;
  const week = Math.floor(position / n);
  return { week, dayIndex: position % n, day: plan.days[position % n], phase: phaseAt(week) };
}

// Set và nghỉ cho một bài trong một giai đoạn
export function prescribe(slot, phase, guard) {
  const { main, rest: own } = SLOTS[slot];
  let sets = phase.sets;
  if (!guard && phase.kind === 'firm' && main) sets = 4;
  const rest = own || (main ? (['build', 'firm'].includes(phase.kind) ? 120 : 90) : (phase.kind === 'intro' ? 90 : 75));
  const o = SLOTS[slot];
  const n = o.sets || sets;
  return { sets: n, rir: o.rir || (!main && phase.small) || phase.rir, rest, ...(o.rests3 && n >= 3 ? { rests: o.rests3 } : {}), ...(o.move ? { move: o.move } : {}) };
}

export function sessionMinutes(items) {
  const work = items.reduce((s, i, n) => s + Array.from({ length: i.target.sets }, (_, k) => (i.side ? 70 : 40) + (k ? restAfter(i.target, k - 1) : n ? i.target.move || i.target.rest : 0)).reduce((a, b) => a + b, 0), 0);
  return Math.round((work / 60 + 8) / 5) * 5;
}

export const proteinRange = p => (p.weight && p.proteinLo && p.proteinHi)
  ? [Math.round(p.weight * p.proteinLo), Math.round(p.weight * p.proteinHi)] : null;
