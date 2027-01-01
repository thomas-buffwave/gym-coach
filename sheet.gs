/**
 * Cầu nối giữa app tập trên iPhone và Google Sheet riêng của sếp.
 * Cách cài: xem docs/CAI_SHEET.md. Dán nguyên tệp này vào Apps Script của Sheet, chạy hàm caiDat một lần, rồi Deploy.
 * Khoá do script tự sinh, cất trong Script Properties, không ghi vào ô nào. Xem lại ở menu "App tập".
 * Không có khoá đúng thì không đọc, không ghi được gì.
 */
var TABS = {
  buoi: ['Buổi tập', ['Mã buổi', 'Ngày', 'Giờ', 'Buổi', 'Tuần', 'Giai đoạn', 'Phút', 'Set đã làm', 'Set dự kiến', 'Khối lượng (kg)', 'Giáo án của', 'Ghi nhận', 'Cập nhật', 'Dữ liệu']],
  set: ['Từng set', ['Mã buổi', 'Ngày', 'Bài', 'Set', 'Kg dự kiến', 'Rep dự kiến', 'Chừa dự kiến', 'Kg', 'Rep', 'Còn dư', 'Đau', 'Ghi chú', 'Nghỉ đề ra trước set (giây)', 'Nghỉ thật, tới lúc bấm Vào set (giây)', 'Loại nghỉ']],
  ngay: ['Mỗi ngày', ['Mã', 'Ngày', 'Cân nặng (kg)', 'Nước (ml)', 'Cập nhật', 'Dữ liệu']],
  check: ['Yêu cầu', ['Mã', 'Ngày', 'Giờ', 'Số ngày nghỉ', 'Người', 'Ngủ', 'Đau', 'Đã tập theo', 'Ghi chú', 'Cập nhật', 'Dữ liệu']],
  plan: ['Buổi kế', ['Mã', 'Sau buổi', 'Ngày tập', 'Buổi kế', 'Tuần', 'Cập nhật', 'Dữ liệu']],
  next: ['Buổi của HLV', ['Mã', 'Sau buổi', 'Lúc', 'Lời nhắn', 'Tóm tắt', 'Dữ liệu']],
  read: ['Đã đọc', ['Mã buổi', 'Lúc', 'Kết quả']]
};
var MAX_BODY = 200000, MAX_ITEMS = 20, MAX_CELL = 45000;

// Bấm Chạy hàm này một lần. Script mở từ trong Sheet thì dùng Sheet đó; mở thẳng ở script.google.com (trên điện thoại) thì tự tạo Sheet mới
function caiDat() {
  for (var k in TABS) tab_(k);
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('KEY')) p.setProperty('KEY', khoaMoi_());
  xemKhoa();
}
function onOpen() {
  SpreadsheetApp.getUi().createMenu('App tập').addItem('Cài đặt lần đầu', 'caiDat').addItem('Xem khoá', 'xemKhoa').addItem('Đổi khoá mới', 'doiKhoa').addToUi();
}
function doiKhoa() {
  PropertiesService.getScriptProperties().setProperty('KEY', khoaMoi_());
  xemKhoa();
}
function xemKhoa() {
  var key = PropertiesService.getScriptProperties().getProperty('KEY');
  if (!SpreadsheetApp.getActive()) { // không có cửa sổ Sheet để hiện hộp thoại: in ra nhật ký chạy, chỉ chủ script xem được
    Logger.log(key ? 'XONG. Khoá ở dòng dưới, đừng gửi cho ai:' : 'Chưa có khoá. Chạy caiDat trước.');
    if (key) { Logger.log(key); Logger.log('Sheet vừa tạo: ' + bang_().getUrl()); }
    return;
  }
  var ui = SpreadsheetApp.getUi();
  ui.alert('Khoá của app tập', key ? key + '\n\nDán khoá này vào app. Đừng gửi khoá cho ai, kể cả huấn luyện viên.' : 'Chưa có khoá. Chạy "Cài đặt lần đầu" trước.', ui.ButtonSet.OK);
}
function khoaMoi_() { // ba mã ngẫu nhiên trộn qua SHA-256
  var seed = Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid();
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, seed)).replace(/=+$/, '');
}
// So hai khoá với thời gian không đổi: so mã băm, luôn đi hết chiều dài
function dungKhoa_(given) {
  var key = PropertiesService.getScriptProperties().getProperty('KEY');
  if (!key || typeof given !== 'string' || given.length > 200) return false;
  var a = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, key), b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, given);
  var d = 0;
  for (var i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}

function doGet() { return tra_({ ok: false, error: 'post' }); }
function doPost(e) {
  var body;
  try {
    var raw = e && e.postData && e.postData.contents;
    if (!raw || raw.length > MAX_BODY) return tra_({ ok: false, error: 'kichco' });
    body = JSON.parse(raw);
  } catch (err) { return tra_({ ok: false, error: 'dulieu' }); }
  if (!body || !dungKhoa_(body.key)) return tra_({ ok: false, error: 'khoa' });
  try {
    if (body.op === 'ping') return tra_({ ok: true, app: 'buu-coach', v: 2 });
    if (body.op === 'next') return tra_({ ok: true, next: timBuoi_(body.after) });
    if (body.op !== 'push' || !Array.isArray(body.items) || body.items.length > MAX_ITEMS) return tra_({ ok: false, error: 'dulieu' });
  } catch (err) { return tra_({ ok: false, error: 'loi' }); }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return tra_({ ok: false, error: 'ban' });
  try {
    var done = [];
    body.items.forEach(function (i) { ghi_(i); done.push(i.id); });
    SpreadsheetApp.flush();
    return tra_({ ok: true, done: done });
  } catch (err) { return tra_({ ok: false, error: 'loi' }); } finally { lock.releaseLock(); }
}
function tra_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function ghi_(i) {
  if (!i || !/^[srdp][0-9-]{8,16}$/.test(i.id)) throw new Error('ma');
  var d = i.data || {}, now = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'dd/MM HH:mm');
  if (i.t === 'del') {
    if (i.id[0] === 's') { xoa_('buoi', i.id); xoa_('set', i.id); xoa_('plan', 'p' + i.id.slice(1)); } else if (i.id[0] === 'd') xoa_('ngay', i.id);
    return;
  }
  if (d.id !== i.id) throw new Error('ma');
  d._at = new Date().toISOString(); // lúc dữ liệu tới, để người đọc biết lần đẩy cuối
  var json = JSON.stringify(d);
  if (json.length > MAX_CELL) throw new Error('dai');
  if (i.t === 'session') {
    var done = 0, plan = 0, rows = [];
    (d.items || []).forEach(function (x) {
      done += x.sets.length; if (!x.swapped) plan += x.plan.sets;
      x.sets.forEach(function (t, k) { var n = x.rests && x.rests[k]; rows.push([d.id, d.day, x.name + (x.fromName ? ' (thay ' + x.fromName + ')' : ''), k + 1, x.plan.kg, x.plan.reps, x.plan.rir, t[0], t[1], t[2], x.pain ? 'có' : '', k ? '' : x.note || '', n ? n[0] : '', n && n[1] ? n[1] : '', n ? (n[1] > 600 ? 'gián đoạn' : n[2] ? 'chuyển bài' : 'trong bài') : '']); });
    });
    var ghiNhan = (d.halted ? 'Dừng giữa chừng. ' : d.counted ? '' : 'Chưa đủ nửa buổi. ') + (d.tired ? 'Hôm đó mệt. ' : '') + (d.omitted ? 'Có phần sếp không gửi. ' : '') + (d.memo ? 'Sếp ghi: ' + d.memo : '');
    upsert_('buoi', [d.id, d.day, d.start, d.name, d.week, d.phase, d.min, done, plan, d.vol, d.by === 'buu' ? 'Huấn luyện viên' : 'App', ghiNhan, now, json]);
    xoa_('set', d.id);
    if (rows.length) { var t = tab_('set'); t.getRange(t.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows.map(function (r) { return r.map(o_); })); }
  } else if (i.t === 'day') {
    upsert_('ngay', [d.id, d.day, d.kg === undefined ? '' : d.kg, d.water === undefined ? '' : d.water, now, json]);
  } else if (i.t === 'check') {
    upsert_('check', [d.id, d.day, d.time, d.rest === null ? 'chưa có buổi nào' : d.rest, d.feel === 'tired' ? 'Hơi mệt' : 'Khoẻ', d.sleep === 'short' ? 'Thiếu ngủ' : 'Đủ giấc',
      d.pains ? (d.pains.length ? d.pains.join(', ') : 'không') : (d.omitted ? 'có phần không gửi' : ''), d.by === 'buu' ? 'Buổi xếp sẵn' : 'Giáo án trong máy', d.line || '', now, json]);
  } else if (i.t === 'plan') {
    var r1 = d.rules && d.rules['1'];
    upsert_('plan', [d.id, d.after, d.day, r1 ? r1.name : 'chưa xếp được', r1 ? r1.week : '', now, json]);
  } else throw new Error('loai');
}
function timBuoi_(after) {
  if (!/^s\d{10,16}$/.test(after)) return null;
  var s = tab_('next'), n = s.getLastRow();
  if (n < 2) return null;
  var v = s.getRange(2, 1, n - 1, 6).getValues();
  for (var i = v.length - 1; i >= 0; i--) if (tran_(v[i][1]) === after) return tran_(v[i][5]); // dòng cuối là bản mới nhất
  return null;
}

// ---- việc với bảng
function bang_() {
  var ss = SpreadsheetApp.getActive();
  if (ss) return ss;
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('SHEET');
  if (id) return SpreadsheetApp.openById(id);
  ss = SpreadsheetApp.create('App tập');
  p.setProperty('SHEET', ss.getId());
  return ss;
}
function tab_(k) {
  var ss = bang_(), name = TABS[k][0], head = TABS[k][1], s = ss.getSheetByName(name);
  if (!s) {
    s = ss.insertSheet(name);
    s.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#dcded9');
    s.setFrozenRows(1);
    if (head[head.length - 1] === 'Dữ liệu') s.hideColumns(head.length);
  }
  return s;
}
// Chữ nào cũng ghi dạng văn bản (dấu nháy đầu ô), nên "=..." không bao giờ thành công thức và ngày không bị đổi kiểu
function o_(v) { return typeof v === 'number' && isFinite(v) ? v : v === '' || v === null || v === undefined ? '' : "'" + String(v).slice(0, MAX_CELL + 10); }
function tran_(v) { v = String(v); return v.charAt(0) === "'" ? v.slice(1) : v; }
function cotMa_(s) { var n = s.getLastRow(); return n < 2 ? [] : s.getRange(2, 1, n - 1, 1).getValues().map(function (r) { return tran_(r[0]); }); }
function dong_(s, id) { var i = cotMa_(s).indexOf(id); return i < 0 ? 0 : i + 2; }
function upsert_(k, row) {
  var s = tab_(k), r = dong_(s, row[0]) || s.getLastRow() + 1;
  s.getRange(r, 1, 1, row.length).setValues([row.map(o_)]);
}
function xoa_(k, id) {
  var s = tab_(k), v = cotMa_(s);
  for (var i = v.length - 1; i >= 0; i--) {
    if (v[i] !== id) continue;
    var end = i; while (i > 0 && v[i - 1] === id) i--;
    s.deleteRows(i + 2, end - i + 1);
  }
}
