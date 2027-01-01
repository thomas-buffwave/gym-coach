// Thư viện bài tập. Chỉ có chữ: lời nhắc kỹ thuật do Buu tự viết.
// load: db = tạ đơn mỗi tay · one = một quả tạ đơn · mach = máy/cáp · bar = thanh đòn · band = dây · body = thể trọng
// gear: mọi dụng cụ phải có. avoid: vùng đang đau thì loại bài này.
// start: tỉ lệ cân nặng cơ thể để ƯỚC LƯỢNG tạ buổi đầu (Buu tự chọn mức thấp, không phải số nghiên cứu).
const E = (id, name, muscle, also, load, gear, reps, start, avoid, cue, extra = {}) =>
  ({ id, name, muscle, also, load, gear, reps, start, avoid, cue, unit: 'rep', side: false, ...extra });

export const EXERCISES = [
  // Ngồi xổm / đẩy chân
  E('goblet', 'Dumbbell Goblet Squat', 'dui', ['mong', 'bung'], 'one', ['db'], 10, 0.12, ['knee'], 'Ôm tạ sát ngực, ngồi xuống giữa hai gót, thở ra khi đứng lên.'),
  E('legpress', 'Machine Leg Press', 'dui', ['mong'], 'mach', ['machine'], 12, 0.5, ['knee'], 'Lưng dưới dính ghế. Xuống tới khi hông sắp bị cuốn lên thì dừng.'),
  E('boxsquat', 'Bodyweight Box Squat', 'dui', ['mong'], 'body', [], 10, 0, [], 'Chạm nhẹ mép ghế rồi đứng lên, đừng ngồi phịch xuống.'),
  E('bwsquat', 'Bodyweight Squat', 'dui', ['mong'], 'body', [], 12, 0, ['knee'], 'Ba giây đi xuống, gối hướng theo mũi chân.'),
  E('lunge', 'Dumbbell Reverse Lunge', 'dui', ['mong'], 'db', ['db'], 8, 0.05, ['knee'], 'Bước lùi, hạ thẳng xuống, dồn lực đều lên cả bàn chân trước.', { side: true }),
  E('bwlunge', 'Bodyweight Reverse Lunge', 'dui', ['mong'], 'body', [], 8, 0, ['knee'], 'Vịn tường nếu chao. Gối sau hạ gần chạm sàn.', { side: true }),
  // Gập hông
  E('rdl', 'Dumbbell Romanian Deadlift', 'dui_sau', ['mong', 'lung'], 'db', ['db'], 10, 0.12, ['back'], 'Đẩy hông ra sau, tạ trượt sát đùi, lưng phẳng. Không nín hơi.'),
  E('legcurl', 'Seated Leg Curl', 'dui_sau', [], 'mach', ['machine'], 12, 0.2, [], 'Đệm đùi ép chắc, kéo gót xuống dưới ghế, về chậm trong ba giây.'),
  E('hipthrust', 'Barbell Hip Thrust', 'mong', ['dui_sau'], 'bar', ['barbell', 'bench'], 12, 0.3, ['back'], 'Cằm hơi cúi, đẩy hông tới khi thân người thẳng, không ưỡn lưng.'),
  E('dbbridge', 'Dumbbell Glute Bridge', 'mong', ['dui_sau'], 'one', ['db'], 12, 0.12, [], 'Đặt tạ lên hông, đẩy gót, giữ một nhịp ở trên.'),
  E('bridge', 'Bodyweight Glute Bridge', 'mong', ['dui_sau'], 'body', [], 12, 0, [], 'Đẩy gót, siết mông một nhịp ở trên rồi hạ chậm.'),
  // Đẩy ngang
  E('dbbench', 'Flat Dumbbell Bench Press', 'nguc', ['tay_sau', 'vai'], 'db', ['db', 'bench'], 10, 0.1, ['shoulder'], 'Kéo bả vai ra sau, khuỷu chếch khoảng 45 độ, thở ra khi đẩy.'),
  E('chestmach', 'Machine Chest Press', 'nguc', ['tay_sau', 'vai'], 'mach', ['machine'], 10, 0.25, ['shoulder'], 'Tay cầm ngang giữa ngực, đẩy đều, không khoá cứng khuỷu.'),
  E('floorpress', 'Dumbbell Floor Press', 'nguc', ['tay_sau', 'vai'], 'db', ['db'], 10, 0.09, [], 'Khuỷu chạm nhẹ sàn rồi đẩy lên. Biên độ ngắn nên vai đỡ căng.'),
  E('incpushup', 'Incline Push-Up', 'nguc', ['tay_sau', 'vai'], 'body', [], 10, 0, ['shoulder', 'wrist'], 'Tay kê lên bàn chắc, người thẳng một đường, hạ ngực chạm mép.'),
  E('bandpress', 'Resistance Band Chest Press', 'nguc', ['tay_sau', 'vai'], 'band', ['band'], 12, 0, [], 'Dây vòng sau lưng, đẩy tới trước, về chậm.'),
  E('incdb', 'Incline Dumbbell Bench Press', 'nguc', ['vai', 'tay_sau'], 'db', ['db', 'bench'], 10, 0.08, ['shoulder'], 'Ghế dốc khoảng 30 độ. Hạ tạ ngang ngực trên.'),
  // Đẩy đứng, vai
  E('dbpress', 'Seated Dumbbell Shoulder Press', 'vai', ['tay_sau'], 'db', ['db'], 10, 0.07, ['shoulder', 'back'], 'Ngồi tựa lưng nếu có ghế, sườn khép lại, đẩy lên và thở ra.'),
  E('shmach', 'Machine Shoulder Press', 'vai', ['tay_sau'], 'mach', ['machine'], 10, 0.15, ['shoulder'], 'Chỉnh ghế cho tay cầm ngang vai. Lưng tựa hẳn vào ghế.'),
  E('lateral', 'Dumbbell Lateral Raise', 'vai', [], 'db', ['db'], 15, 0.03, ['shoulder'], 'Dẫn bằng khuỷu, dừng ngang vai, không vung người.'),
  E('bandlateral', 'Resistance Band Lateral Raise', 'vai', [], 'band', ['band'], 15, 0, ['shoulder'], 'Đạp dây dưới chân, nâng chậm tới ngang vai.'),
  E('pullapart', 'Resistance Band Pull-Apart', 'vai', ['lung'], 'band', ['band'], 15, 0, [], 'Tay gần thẳng, kéo dây dãn ra ngang ngực, siết bả vai.'),
  // Kéo
  E('cablerow', 'Seated Cable Row', 'lung', ['tay_truoc', 'vai'], 'mach', ['machine'], 12, 0.3, ['back'], 'Ngực mở, kéo tay cầm về rốn, thân người đứng yên.'),
  E('dbrow', 'Single-Arm Dumbbell Row', 'lung', ['tay_truoc', 'vai'], 'one', ['db'], 10, 0.14, [], 'Một tay tì ghế hoặc bàn, kéo khuỷu về phía hông.', { side: true }),
  E('bandrow', 'Resistance Band Row', 'lung', ['tay_truoc', 'vai'], 'band', ['band'], 12, 0, [], 'Móc dây chắc chắn, kéo khuỷu ra sau, giữ một nhịp.'),
  E('pulldown', 'Wide-Grip Lat Pulldown', 'lung', ['tay_truoc'], 'mach', ['machine'], 10, 0.35, ['shoulder'], 'Kéo thanh về ngực trên, không ngả người lấy đà.'),
  E('bandpulldown', 'Resistance Band Lat Pulldown', 'lung', ['tay_truoc'], 'band', ['band'], 12, 0, [], 'Móc dây trên cao, kéo khuỷu về sườn.'),
  E('swimmer', 'Prone Lat Pulldown', 'lung', ['vai'], 'body', [], 12, 0, ['back'], 'Nằm sấp, nâng ngực nhẹ, kéo khuỷu về sườn và siết bả vai.'),
  // Tay
  E('curl', 'Dumbbell Biceps Curl', 'tay_truoc', [], 'db', ['db'], 12, 0.06, ['wrist'], 'Khuỷu sát sườn, hạ chậm hết tầm.'),
  E('bandcurl', 'Resistance Band Biceps Curl', 'tay_truoc', [], 'band', ['band'], 12, 0, [], 'Đạp dây, cuốn lên đều, hạ chậm.'),
  E('pushdown', 'Cable Triceps Pushdown', 'tay_sau', [], 'mach', ['machine'], 12, 0.12, [], 'Khuỷu đứng yên bên sườn, duỗi hết tay.'),
  E('bandpushdown', 'Resistance Band Triceps Pushdown', 'tay_sau', [], 'band', ['band'], 12, 0, [], 'Móc dây trên cao, khuỷu ép sườn, duỗi xuống.'),
  // Bài riêng của vòng Push, Pull, Leg
  E('incmach', 'Machine Incline Chest Press', 'nguc', ['vai', 'tay_sau'], 'mach', ['machine'], 10, 0.2, ['shoulder'], 'Chỉnh ghế cho tay cầm ngang ngực trên, lưng dính ghế, đẩy đều.'),
  E('fly', 'Machine Chest Fly', 'nguc', [], 'mach', ['machine'], 12, 0.12, ['shoulder'], 'Khuỷu hơi cong và giữ nguyên, ép hai tay về trước ngực, mở ra chậm.'),
  E('cablelat', 'Single-Arm Cable Lateral Raise', 'vai', [], 'mach', ['machine'], 12, 0.03, ['shoulder'], 'Cáp thấp, kéo chéo trước người, dẫn bằng khuỷu, dừng ngang vai.', { side: true }),
  E('ohtri', 'Cable Overhead Triceps Extension', 'tay_sau', [], 'mach', ['machine'], 12, 0.1, ['shoulder'], 'Quay lưng về cáp, khuỷu hướng tới trước, duỗi hết tay. Không ưỡn lưng.'),
  E('pulldown_close', 'Close-Grip Lat Pulldown', 'lung', ['tay_truoc'], 'mach', ['machine'], 10, 0.35, [], 'Tay cầm hẹp, kéo về ngực trên, khuỷu đi sát sườn.'),
  E('csrow', 'Chest-Supported Machine Row', 'lung', ['tay_truoc', 'vai'], 'mach', ['machine'], 10, 0.25, [], 'Ngực dính đệm suốt bài, kéo khuỷu ra sau, siết bả vai một nhịp.'),
  E('sapull', 'Cable Straight-Arm Pulldown', 'lung', [], 'mach', ['machine'], 12, 0.15, ['shoulder'], 'Tay gần thẳng, kéo thanh từ ngang mắt xuống đùi bằng cơ xô.'),
  E('facepull', 'Cable Face Pull', 'vai', ['lung'], 'mach', ['machine'], 12, 0.12, ['shoulder'], 'Cáp ngang mặt, kéo dây về hai bên tai, khuỷu cao, siết vai sau.'),
  E('revfly', 'Machine Reverse Fly', 'vai', ['lung'], 'mach', ['machine'], 12, 0.1, ['shoulder'], 'Ngực tựa đệm, tay gần thẳng, mở ra ngang vai, về chậm.'),
  E('hammer', 'Dumbbell Hammer Curl', 'tay_truoc', [], 'db', ['db'], 12, 0.06, [], 'Hai lòng bàn tay quay vào nhau, khuỷu sát sườn, hạ chậm.'),
  E('legext', 'Machine Leg Extension', 'dui', [], 'mach', ['machine'], 12, 0.2, ['knee'], 'Lưng dính ghế, duỗi chân lên, giữ một nhịp, hạ chậm ba giây.'),
  E('calf', 'Standing Machine Calf Raise', 'bap_chan', [], 'mach', ['machine'], 12, 0.3, [], 'Hạ gót hết tầm, nhón lên cao nhất, giữ một nhịp.'),
  E('bwcalf', 'Single-Leg Bodyweight Calf Raise', 'bap_chan', [], 'body', [], 12, 0, [], 'Vịn tường, đứng mũi chân trên bậc, hạ gót chậm rồi nhón cao.', { side: true }),
  // Thân giữa: chọn bài giữ thân ổn định, không gập bụng có tạ
  E('plank', 'Forearm Plank', 'bung', [], 'body', [], 20, 0, ['shoulder'], 'Siết mông, thở đều suốt bài. Lưng võng xuống là dừng.', { unit: 'sec' }),
  E('deadbug', 'Dead Bug', 'bung', [], 'body', [], 8, 0, [], 'Lưng dưới ép sàn, duỗi tay chân đối bên, thở ra khi duỗi.', { side: true }),
  E('birddog', 'Bird Dog', 'bung', ['lung'], 'body', [], 8, 0, ['wrist'], 'Duỗi tay chân đối bên, hông không xoay.', { side: true }),
  E('pallof', 'Cable Pallof Press', 'bung', [], 'mach', ['machine'], 10, 0.07, [], 'Đứng ngang với cáp, đẩy thẳng tay, đừng để người bị xoay.', { side: true }),
  E('bandpallof', 'Resistance Band Pallof Press', 'bung', [], 'band', ['band'], 10, 0, [], 'Dây ngang ngực, đẩy thẳng tay, giữ hai nhịp.', { side: true }),
  E('sideplank', 'Side Plank', 'bung', [], 'body', [], 15, 0, ['shoulder'], 'Gập gối cho nhẹ. Hông nâng cao, thở đều.', { unit: 'sec', side: true }),
  // Bài Master Roshi bổ sung 02/01/2027. as: thay được cho bài nào. ask: bài nặng hoặc khó, app không tự gợi ý, chỉ tập khi huấn luyện viên giao
  E('hack', 'Machine Hack Squat', 'dui', ['mong'], 'mach', ['machine'], 12, 0, ['knee', 'back'], 'Lưng và hông dính đệm, xuống chậm tới mức hông chưa bị cuốn lên. Thở ra khi đẩy, không khoá cứng gối.', { as: ['legpress', 'goblet'], ask: true }),
  E('smithsquat', 'Smith Machine Squat', 'dui', ['mong'], 'mach', ['machine'], 12, 0, ['knee', 'back'], 'Cài chốt an toàn trước. Chân hơi đặt ra trước, xuống có kiểm soát, thở ra khi đứng lên.', { as: ['legpress', 'goblet'], ask: true }),
  E('bbsquat', 'Barbell Back Squat', 'dui', ['mong', 'lung'], 'bar', ['barbell'], 12, 0, ['knee', 'back'], 'Tập trong khung có thanh đỡ ngang tầm đáy. Lưng giữ phẳng, thở ra khi đứng lên, không nín hơi.', { as: ['legpress', 'goblet'], ask: true }),
  E('bulgarian', 'Dumbbell Bulgarian Split Squat', 'dui', ['mong'], 'db', ['db', 'bench'], 12, 0, ['knee'], 'Mu bàn chân sau gác lên ghế thấp, hạ thẳng xuống, dồn lực đều lên cả bàn chân trước.', { as: ['lunge', 'goblet'], side: true }),
  E('legcurl_lie', 'Lying Leg Curl', 'dui_sau', [], 'mach', ['machine'], 15, 0, [], 'Hông ép sát đệm, cuốn gót về mông, hạ chậm ba giây. Không ưỡn lưng lấy đà.', { as: ['legcurl'] }),
  E('bbrdl', 'Barbell Romanian Deadlift', 'dui_sau', ['mong', 'lung'], 'bar', ['barbell'], 12, 0, ['back'], 'Đẩy hông ra sau, thanh trượt sát đùi, lưng phẳng. Dừng khi đùi sau căng, thở ra khi đứng lên.', { as: ['rdl'], ask: true }),
  E('backext', '45-Degree Back Extension', 'mong', ['dui_sau', 'lung'], 'body', [], 15, 0, ['back'], 'Đệm nằm dưới nếp gấp hông, gập tại hông rồi nâng tới khi thân thẳng hàng. Không ưỡn quá.', { as: ['rdl', 'hipthrust'] }),
  E('pullthrough', 'Cable Pull-Through', 'mong', ['dui_sau'], 'mach', ['machine'], 15, 0, ['back'], 'Quay lưng về cáp thấp, dây giữa hai chân. Đẩy hông ra sau rồi đứng thẳng, siết mông.', { as: ['rdl', 'hipthrust'] }),
  E('hipmach', 'Machine Hip Thrust', 'mong', ['dui_sau'], 'mach', ['machine'], 12, 0, ['back'], 'Chỉnh đai ngang hông, đẩy tới khi thân người thẳng, giữ một nhịp, không ưỡn lưng.', { as: ['hipthrust', 'dbbridge'] }),
  E('abduct', 'Machine Hip Abduction', 'mong', [], 'mach', ['machine'], 15, 0, [], 'Lưng tựa ghế, mở hai gối ra chậm, giữ một nhịp, khép về có kiểm soát.', { as: ['bridge'] }),
  E('bbbench', 'Barbell Bench Press', 'nguc', ['tay_sau', 'vai'], 'bar', ['barbell', 'bench'], 12, 0, ['shoulder', 'wrist'], 'Có thanh đỡ hoặc người đỡ. Kéo bả vai ra sau, hạ thanh tới ngực dưới, thở ra khi đẩy.', { as: ['dbbench', 'chestmach'], ask: true }),
  E('smithinc', 'Smith Machine Incline Bench Press', 'nguc', ['vai', 'tay_sau'], 'mach', ['machine'], 12, 0, ['shoulder', 'wrist'], 'Ghế dốc khoảng 30 độ, cài chốt an toàn. Hạ thanh tới ngực trên, thở ra khi đẩy.', { as: ['incdb', 'incmach'] }),
  E('pushup', 'Push-Up', 'nguc', ['tay_sau', 'vai'], 'body', [], 15, 0, ['shoulder', 'wrist'], 'Người thẳng một đường từ đầu tới gót, khuỷu chếch khoảng 45 độ. Hông võng xuống là dừng.', { as: ['chestmach', 'dbbench', 'incpushup'] }),
  E('dipmach', 'Machine-Assisted Dip', 'nguc', ['tay_sau', 'vai'], 'mach', ['machine'], 12, 0, ['shoulder'], 'Thân hơi ngả trước, xuống tới khi cánh tay trên gần song song sàn, không xuống sâu hơn.', { as: ['chestmach'], ask: true }),
  E('cablefly', 'Cable Chest Fly', 'nguc', [], 'mach', ['machine'], 15, 0, ['shoulder'], 'Khuỷu hơi cong và giữ nguyên, ép hai tay về trước ngực, mở ra chậm tới khi ngực vừa căng.', { as: ['fly'] }),
  E('latmach', 'Machine Lateral Raise', 'vai', [], 'mach', ['machine'], 15, 0, ['shoulder'], 'Chỉnh ghế cho khớp vai ngang trục máy, nâng bằng cánh tay trên, dừng ngang vai.', { as: ['lateral', 'cablelat'] }),
  E('dbrevfly', 'Chest-Supported Dumbbell Reverse Fly', 'vai', ['lung'], 'db', ['db', 'bench'], 15, 0, ['shoulder'], 'Nằm sấp trên ghế dốc, tay gần thẳng, mở tạ ra hai bên, hạ chậm. Dùng tạ nhẹ.', { as: ['revfly', 'facepull'] }),
  E('csdbrow', 'Chest-Supported Dumbbell Row', 'lung', ['tay_truoc', 'vai'], 'db', ['db', 'bench'], 12, 0, [], 'Nằm sấp trên ghế dốc, kéo khuỷu về phía hông, siết bả vai một nhịp, hạ chậm.', { as: ['csrow', 'dbrow', 'cablerow'] }),
  E('onepull', 'Single-Arm Cable Lat Pulldown', 'lung', ['tay_truoc'], 'mach', ['machine'], 15, 0, ['shoulder'], 'Ngồi hoặc quỳ trước cáp cao, kéo khuỷu về hông, thân không nghiêng theo.', { as: ['sapull', 'pulldown_close'], side: true }),
  E('cablecurl', 'Cable Biceps Curl', 'tay_truoc', [], 'mach', ['machine'], 15, 0, ['wrist'], 'Cáp thấp, khuỷu sát sườn, cuốn lên đều rồi hạ chậm hết tầm.', { as: ['curl'] }),
  E('inccurl', 'Incline Dumbbell Biceps Curl', 'tay_truoc', [], 'db', ['db', 'bench'], 15, 0, ['shoulder', 'wrist'], 'Ngồi ngả ghế khoảng 60 độ, cánh tay buông thẳng, cuốn lên mà khuỷu không đưa tới trước.', { as: ['curl'] }),
  E('preacher', 'Machine Preacher Curl', 'tay_truoc', [], 'mach', ['machine'], 15, 0, ['wrist'], 'Cánh tay trên dính đệm, cuốn lên đều, hạ chậm và không thả rơi ở cuối tầm.', { as: ['curl'] }),
  E('ropehammer', 'Cable Rope Hammer Curl', 'tay_truoc', [], 'mach', ['machine'], 15, 0, [], 'Nắm dây thừng, lòng bàn tay quay vào nhau, khuỷu sát sườn, hạ chậm.', { as: ['hammer'] }),
  E('dbohtri', 'Dumbbell Overhead Triceps Extension', 'tay_sau', [], 'one', ['db'], 15, 0, ['shoulder'], 'Ngồi, hai tay ôm một đầu tạ, hạ chậm sau đầu rồi duỗi lên. Không ưỡn lưng.', { as: ['ohtri'] }),
  E('trimach', 'Machine Triceps Extension', 'tay_sau', [], 'mach', ['machine'], 15, 0, [], 'Khuỷu đặt đúng trục máy, duỗi hết tay, về chậm.', { as: ['pushdown'] }),
  E('calfseat', 'Seated Machine Calf Raise', 'bap_chan', [], 'mach', ['machine'], 15, 0, [], 'Đệm đặt trên đùi sát gối, hạ gót hết tầm, nhón cao, giữ một nhịp.', { as: ['calf'] }),
  E('calfpress', 'Leg Press Calf Raise', 'bap_chan', [], 'mach', ['machine'], 15, 0, ['knee'], 'Giữ nguyên chốt an toàn, mũi chân ở mép dưới bàn đạp, gối hơi chùng, nhón rồi hạ chậm.', { as: ['calf'] }),
];

export const EX = Object.fromEntries(EXERCISES.map(e => [e.id, e]));

export const MUSCLES = {
  nguc: 'Ngực', lung: 'Lưng', vai: 'Vai', dui: 'Đùi trước', dui_sau: 'Đùi sau', mong: 'Mông',
  tay_truoc: 'Tay trước', tay_sau: 'Tay sau', bap_chan: 'Bắp chân', bung: 'Bụng',
};

// Bài xếp theo thứ tự ưu tiên; bài đầu tiên hợp dụng cụ và không đụng vùng đau sẽ được chọn.
const R = (label, main, lo, hi, rest, pool, own = {}) => ({ label, main, lo, hi, rest, pool, move: rest >= 120 ? 180 : 120, ...(rest >= 120 ? { rests3: [120, 150] } : {}), ...own }); // rests3: nghỉ sau set 1 và 2 khi tập từ ba set
export const SLOTS = {
  squat: { label: 'Ngồi xổm', main: true, pool: ['goblet', 'legpress', 'bwsquat', 'boxsquat', 'legcurl', 'dbbridge', 'bridge'] },
  press_leg: { label: 'Đẩy chân', main: true, pool: ['legpress', 'goblet', 'bwsquat', 'boxsquat', 'legcurl', 'dbbridge', 'bridge'] },
  lunge: { label: 'Từng chân', main: true, pool: ['lunge', 'bwlunge', 'legcurl', 'boxsquat', 'dbbridge', 'bridge'] },
  hinge: { label: 'Gập hông', main: true, pool: ['rdl', 'legcurl', 'dbbridge', 'bridge'] },
  glute: { label: 'Mông', main: true, pool: ['hipthrust', 'dbbridge', 'bridge'] },
  push: { label: 'Đẩy ngang', main: true, pool: ['dbbench', 'floorpress', 'chestmach', 'incpushup', 'bandpress'] },
  push_inc: { label: 'Đẩy dốc', main: true, pool: ['incdb', 'chestmach', 'incpushup', 'floorpress', 'bandpress'] },
  press: { label: 'Đẩy vai', main: true, pool: ['dbpress', 'shmach', 'bandlateral', 'pullapart', 'dbrow', 'cablerow'] },
  row: { label: 'Kéo ngang', main: true, pool: ['cablerow', 'dbrow', 'bandrow', 'swimmer'] },
  row_one: { label: 'Chèo một tay', main: true, pool: ['dbrow', 'cablerow', 'bandrow', 'swimmer'] },
  pull: { label: 'Kéo dọc', main: true, pool: ['pulldown', 'bandpulldown', 'dbrow', 'bandrow', 'swimmer'] },
  delt: { label: 'Vai giữa', main: false, pool: ['lateral', 'bandlateral', 'pullapart', 'dbrow', 'cablerow'] },
  bi: { label: 'Tay trước', main: false, pool: ['curl', 'bandcurl', 'cablerow', 'dbrow'] },
  tri: { label: 'Tay sau', main: false, pool: ['pushdown', 'bandpushdown', 'floorpress', 'bandpress'] },
  core_hold: { label: 'Giữ thân', main: false, pool: ['plank', 'deadbug', 'birddog'] },
  core_bug: { label: 'Thân giữa', main: false, pool: ['deadbug', 'birddog', 'plank'] },
  // Vòng Push, Pull, Leg: mỗi chỗ có khoảng rep và giờ nghỉ riêng, tạ để trống tới khi có số thật
  // Buổi toàn thân làm quen, chỉ tập một lần: số set và phần chừa lại cố định
  f_leg: R('Đẩy chân', true, 12, 15, 120, ['legpress', 'goblet', 'boxsquat', 'bwsquat'], { sets: 1, rir: 5 }),
  f_push: R('Đẩy ngang', true, 10, 12, 120, ['chestmach', 'dbbench', 'floorpress', 'incpushup', 'bandpress'], { sets: 2, rir: 4 }),
  f_row: R('Kéo ngang', true, 10, 12, 120, ['cablerow', 'csrow', 'dbrow', 'bandrow'], { sets: 2, rir: 4 }),
  f_curl: R('Đùi sau', true, 12, 15, 90, ['legcurl', 'dbbridge', 'bridge'], { sets: 1, rir: 5 }),
  f_pull: R('Kéo dọc', true, 10, 12, 120, ['pulldown', 'pulldown_close', 'bandpulldown'], { sets: 2, rir: 4 }),
  f_lat: R('Vai giữa', false, 12, 15, 60, ['lateral', 'cablelat', 'bandlateral', 'revfly', 'pullapart'], { sets: 1, rir: 4 }),
  p1_bench: R('Đẩy ngang', true, 8, 12, 120, ['chestmach', 'dbbench', 'floorpress', 'incpushup', 'bandpress']),
  p1_inc: R('Đẩy dốc', true, 8, 12, 120, ['incdb', 'incmach', 'chestmach', 'incpushup', 'floorpress']),
  p1_press: R('Đẩy vai', true, 8, 12, 120, ['dbpress', 'shmach', 'facepull', 'bandlateral', 'pullapart']),
  p1_lat: R('Vai giữa', false, 12, 15, 60, ['lateral', 'cablelat', 'bandlateral', 'revfly', 'pullapart']),
  p1_tri: R('Tay sau', false, 10, 15, 60, ['pushdown', 'ohtri', 'bandpushdown']),
  k1_wide: R('Kéo dọc', true, 8, 12, 120, ['pulldown', 'pulldown_close', 'bandpulldown', 'dbrow']),
  k1_row: R('Kéo ngang', true, 8, 12, 120, ['cablerow', 'csrow', 'dbrow', 'bandrow']),
  k1_one: R('Chèo một tay', true, 10, 12, 90, ['dbrow', 'csrow', 'cablerow', 'bandrow']),
  k1_face: R('Vai sau', false, 12, 15, 60, ['facepull', 'revfly', 'pullapart']),
  k1_curl: R('Tay trước', false, 10, 15, 60, ['curl', 'hammer', 'bandcurl']),
  l_press: R('Đẩy chân', true, 10, 12, 120, ['legpress', 'goblet', 'boxsquat', 'bwsquat'], { rests3: [150, 180] }),
  l_rdl: R('Gập hông', true, 10, 12, 120, ['rdl', 'hipthrust', 'dbbridge', 'bridge'], { rests3: [150, 180] }),
  l_ext: R('Đùi trước', true, 12, 15, 90, ['legext', 'goblet', 'bwsquat', 'boxsquat']),
  l_curl: R('Đùi sau', false, 10, 15, 90, ['legcurl', 'dbbridge', 'bridge']),
  l_calf: R('Bắp chân', false, 12, 15, 60, ['calf', 'bwcalf']),
  p2_press: R('Đẩy vai', true, 8, 12, 120, ['shmach', 'dbpress', 'facepull', 'bandlateral', 'pullapart']),
  p2_inc: R('Đẩy dốc', true, 8, 12, 120, ['incmach', 'incdb', 'chestmach', 'incpushup', 'floorpress']),
  p2_fly: R('Ép ngực', true, 12, 15, 90, ['fly', 'chestmach', 'dbbench', 'bandpress']),
  p2_lat: R('Vai giữa', false, 12, 15, 60, ['cablelat', 'lateral', 'bandlateral', 'revfly', 'pullapart']),
  p2_tri: R('Tay sau', false, 10, 15, 60, ['ohtri', 'pushdown', 'bandpushdown']),
  k2_row: R('Kéo ngang', true, 8, 12, 120, ['csrow', 'cablerow', 'dbrow', 'bandrow']),
  k2_close: R('Kéo dọc', true, 8, 12, 120, ['pulldown_close', 'pulldown', 'bandpulldown', 'dbrow']),
  k2_sa: R('Cơ xô', true, 12, 15, 90, ['sapull', 'bandpulldown', 'bandrow']),
  k2_rev: R('Vai sau', false, 12, 15, 60, ['revfly', 'facepull', 'pullapart']),
  k2_ham: R('Tay trước', false, 10, 15, 60, ['hammer', 'curl', 'bandcurl']),
  // Bài sếp thêm ngay trong buổi, ngoài giáo án
  add: R('Bài thêm', false, 10, 15, 90, [], { sets: 2 }),
  add_core: { label: 'Bài thêm', main: false, pool: [], sets: 2, rest: 60 },
  core_twist: { label: 'Chống xoay', main: false, pool: ['pallof', 'bandpallof', 'sideplank', 'deadbug'] },
};

// ---- bài sếp tự thêm: cất trong sổ (st.custom), đăng ký vào EX để mọi chỗ khác dùng như bài thường
export const LOADS = { mach: 'Máy hoặc cáp', db: 'Hai tạ đơn', one: 'Một tạ đơn', bar: 'Thanh đòn', body: 'Tay không', band: 'Dây kháng lực' };
const GEAR = { db: ['db'], one: ['db'], mach: ['machine'], bar: ['barbell'], band: ['band'], body: [] };
// App không biết động tác nên lọc rộng: đang đau khớp mà nhóm cơ này hay đè lên thì không gợi ý
const SORE = { nguc: ['shoulder'], vai: ['shoulder'], tay_sau: ['shoulder'], lung: ['back', 'shoulder'], tay_truoc: ['wrist'], dui: ['knee', 'back'], dui_sau: ['back'], mong: ['knee', 'back'], bap_chan: ['knee'], bung: ['back'] };
export const isCustom = id => /^x\d{10,16}$/.test(id);
const line = (x, n) => String(x ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
export function cleanCustom(c) { // dữ liệu lạ thì trả về null
  if (!c || typeof c !== 'object' || !isCustom(c.id) || !Object.hasOwn(MUSCLES, c.muscle) || !Object.hasOwn(LOADS, c.load)) return null;
  const name = line(c.name, 48); return name ? { id: c.id, name, muscle: c.muscle, load: c.load, side: !!c.side, cue: line(c.cue, 200), ...(c.off ? { off: true } : {}) } : null;
}
export const customs = () => Object.values(EX).filter(e => e.custom && !e.off).sort((a, b) => a.id < b.id ? 1 : -1); // mới thêm đứng trước
export function setCustom(list) {
  for (const id of Object.keys(EX)) if (isCustom(id)) delete EX[id];
  for (const c of (list || []).map(cleanCustom).filter(Boolean)) EX[c.id] = E(c.id, c.name, c.muscle, [], c.load, GEAR[c.load], 12, 0, SORE[c.muscle], c.cue, { side: c.side, custom: true, ...(c.off ? { off: true } : {}) });
}
// Các bài thay được cho một chỗ: bài có sẵn của chỗ đó, rồi bài Roshi bổ sung, rồi bài sếp thêm cùng nhóm cơ
export function poolOf(slot, ex = null) {
  const base = SLOTS[slot].pool.length ? SLOTS[slot].pool : ex ? EXERCISES.filter(e => e.muscle === EX[ex].muscle).map(e => e.id) : [], m = EX[base[0] ?? ex]?.muscle;
  const more = SLOTS[slot].pool.length ? EXERCISES.filter(e => e.as?.some(id => base.includes(id)) && !base.includes(e.id)).map(e => e.id) : [];
  return [...base, ...more, ...customs().filter(e => e.muscle === m).map(e => e.id)];
}
