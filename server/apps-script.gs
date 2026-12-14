/**
 * Jr. Automation - Apps Script cấp quyền khóa học (project độc lập trên script.google.com)
 * Việc làm: chia sẻ thư mục Drive cho Gmail học viên, gửi mail hướng dẫn, ghi đơn vào Google Sheet.
 *
 * Thuộc tính tập lệnh (Cài đặt dự án -> Thuộc tính tập lệnh):
 *   SECRET           chuỗi bí mật, giống GAS_SECRET bên Cloudflare Worker (tự gõ tay)
 *   SHEET_ID         ID Google Sheet quản lý đơn (bỏ trống thì caiDatLanDau tự tạo Sheet mới)
 *   FOLDER_CO_BAN    ID thư mục Drive khóa cơ bản   (caiDatLanDau tự điền)
 *   FOLDER_NANG_CAO  ID thư mục Drive khóa nâng cao (caiDatLanDau tự điền)
 *   ZALO_LINK        link nhóm Zalo hỏi đáp (bỏ trống nếu chưa có)
 *   OWNER_EMAIL      email nhận báo có đơn mới (caiDatLanDau điền sẵn tuancongjr10@gmail.com)
 *
 * Thao tác tay trong Sheet (dùng được cả trên app điện thoại): ở cột "Lệnh" của một dòng,
 * chọn "Cấp quyền" hoặc "Thu hồi". Kết quả ghi vào cột Trạng thái và Ghi chú.
 */

var SHEET_NAME = 'Don hang';
var HEADERS = ['Thời gian', 'Mã đơn', 'Họ tên', 'Gmail', 'SĐT', 'Khóa', 'Số tiền', 'Trạng thái', 'Ghi chú', 'Lệnh'];
var CMD_GRANT = 'Cấp quyền';
var CMD_REVOKE = 'Thu hồi';
var COURSE_INFO = {
  'co-ban':   { name: 'PLC S7-1200 Cơ bản',  prop: 'FOLDER_CO_BAN' },
  'nang-cao': { name: 'PLC S7-1200 Nâng cao', prop: 'FOLDER_NANG_CAO' }
};
var ST_OK = 'Đã cấp quyền';
var ST_ERR = 'Lỗi';
var ST_REVOKED = 'Đã thu hồi';
var ST_TODO = 'Cần xử lý';

/* ---------- Web app: Cloudflare Worker gọi vào đây ---------- */
function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    var req = JSON.parse(e.postData.contents);
    var secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    if (!secret || req.secret !== secret) return out_({ ok: false, error: 'Sai khóa bí mật' });
    if (req.action === 'ping') return out_({ ok: true });
    if (req.action === 'grant') return out_(grantOrder_(req.order));
    if (req.action === 'alert') return out_(alertOrder_(req.order, req.note));
    return out_({ ok: false, error: 'Không rõ yêu cầu' });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function grantOrder_(order) {
  var sheet = getSheet_();
  var row = findRow_(sheet, order.orderCode);
  if (row && sheet.getRange(row, 8).getValue() === ST_OK) return { ok: true, duplicate: true };

  var values = [new Date(), String(order.orderCode), order.name, order.email, "'" + order.phone,
                COURSE_INFO[order.course] ? COURSE_INFO[order.course].name : order.course, order.amount, '', '', ''];
  try {
    shareAndMail_(order.email, order.name, order.course);
    values[7] = ST_OK;
    values[8] = 'Mã GD ' + (order.reference || '');
  } catch (err) {
    values[7] = ST_ERR;
    values[8] = String(err).slice(0, 300);
  }
  if (row) sheet.getRange(row, 1, 1, values.length).setValues([values]);
  else sheet.appendRow(values);

  notifyOwner_(order, values[7], values[8]);
  return values[7] === ST_OK ? { ok: true } : { ok: false, error: values[8] };
}

// Đơn chuyển thiếu, chuyển thừa, trả trùng: ghi dòng "Cần xử lý" và gửi mail báo chủ shop.
// Chuyển thiếu mà sau đó khách chuyển bù đủ thì grantOrder_ tự đổi dòng này sang "Đã cấp quyền".
function alertOrder_(order, note) {
  var sheet = getSheet_();
  var row = findRow_(sheet, order.orderCode);
  var values = [new Date(), String(order.orderCode), order.name, order.email, "'" + order.phone,
                COURSE_INFO[order.course] ? COURSE_INFO[order.course].name : order.course, order.amount, ST_TODO, note || '', ''];
  if (row && sheet.getRange(row, 8).getValue() !== ST_OK) sheet.getRange(row, 1, 1, values.length).setValues([values]);
  else if (!row) sheet.appendRow(values);
  notifyOwner_(order, ST_TODO, note || '');
  return { ok: true };
}

function shareAndMail_(email, name, courseKey) {
  var info = COURSE_INFO[courseKey];
  if (!info) throw new Error('Khóa học không hợp lệ: ' + courseKey);
  var props = PropertiesService.getScriptProperties();
  var folderId = props.getProperty(info.prop);
  if (!folderId) throw new Error('Chưa điền ' + info.prop + ' trong Thuộc tính tập lệnh');

  var folder = DriveApp.getFolderById(folderId);
  folder.addViewer(email);

  var zalo = props.getProperty('ZALO_LINK');
  var html =
    '<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#14202E">' +
    '<p>Chào ' + escape_(name) + ',</p>' +
    '<p>Cảm ơn bạn đã mua <b>Khóa ' + info.name + '</b> của Jr. Automation. Khóa học đã được mở cho Gmail <b>' + escape_(email) + '</b>.</p>' +
    '<p><a href="' + folder.getUrl() + '" style="display:inline-block;background:#123A72;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:bold">Vào thư mục khóa học</a></p>' +
    '<ul>' +
    '<li>Đăng nhập đúng Gmail này trên trình duyệt hoặc app Google Drive để xem video.</li>' +
    '<li>Mỗi bài có file project (.zap17) để tải về, mở bằng TIA Portal V17 trở lên.</li>' +
    (zalo ? '<li>Nhóm Zalo hỏi đáp: <a href="' + zalo + '">' + zalo + '</a></li>' : '') +
    '<li>Cần hỗ trợ, nhắn Zalo 0336 341 050.</li>' +
    '</ul>' +
    '<p>Chúc bạn học tốt!<br>Tuan Cong Jr - Jr. Automation<br><a href="https://jrautomationvn.github.io/">jrautomationvn.github.io</a></p>' +
    '</div>';
  MailApp.sendEmail({
    to: email,
    subject: '[Jr. Automation] Đã mở Khóa ' + info.name,
    htmlBody: html,
    name: 'Jr. Automation'
  });
}

function notifyOwner_(order, status, note) {
  var to = PropertiesService.getScriptProperties().getProperty('OWNER_EMAIL') || Session.getEffectiveUser().getEmail();
  if (!to) return;
  MailApp.sendEmail({
    to: to,
    subject: (status === ST_OK ? 'Đơn mới: ' : status === ST_TODO ? 'CẦN XỬ LÝ: ' : 'LỖI cấp quyền: ') + order.name + ' - ' + order.amount + 'đ',
    body: 'Mã đơn: ' + order.orderCode + '\nHọ tên: ' + order.name + '\nGmail: ' + order.email +
          '\nSĐT: ' + order.phone + '\nKhóa: ' + order.course + '\nSố tiền: ' + order.amount +
          '\nTrạng thái: ' + status + '\nGhi chú: ' + note,
    name: 'Jr. Automation'
  });
}

/* ---------- Cài đặt lần đầu: tạo thư mục khóa học trên Drive ---------- */
// Chạy 1 lần. Tạo 2 thư mục khóa học kèm thư mục con, tự điền FOLDER_CO_BAN, FOLDER_NANG_CAO, OWNER_EMAIL.
function caiDatLanDau() {
  var props = PropertiesService.getScriptProperties();
  var plan = {
    FOLDER_CO_BAN: ['Khóa PLC S7-1200 Cơ bản', [
      'Chương 1 - Nhập môn', 'Chương 2 - Làm quen TIA Portal', 'Chương 3 - Lệnh bit',
      'Chương 4 - Timer và Counter', 'Chương 5 - Xử lý số', 'Chương 6 - Cấu trúc chương trình',
      'Chương 7 - Analog', 'Chương 8 - HMI cơ bản', 'Chương 9 - Chẩn đoán và bài tổng hợp', 'File project']],
    FOLDER_NANG_CAO: ['Khóa PLC S7-1200 Nâng cao', [
      'Phần A - Kỹ năng nâng cao', 'Phần B - Dự án thực tế', 'Phần C - Kỹ năng đi làm', 'File project']]
  };
  var lines = [];
  Object.keys(plan).forEach(function (key) {
    if (props.getProperty(key)) { lines.push(plan[key][0] + ': đã có, bỏ qua'); return; }
    var root = DriveApp.createFolder(plan[key][0]);
    plan[key][1].forEach(function (name) { root.createFolder(name); });
    props.setProperty(key, root.getId());
    lines.push(plan[key][0] + ': ' + root.getUrl());
  });
  if (!props.getProperty('OWNER_EMAIL')) props.setProperty('OWNER_EMAIL', 'tuancongjr10@gmail.com');
  if (!props.getProperty('SHEET_ID')) props.setProperty('SHEET_ID', SpreadsheetApp.create('Đơn khóa học').getId());
  var sheet = getSheet_();
  lines.push('Sheet quản lý đơn: ' + sheet.getParent().getUrl());

  // Trigger theo dõi cột Lệnh (chỉ tạo 1 lần)
  var has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'onSheetEdit'; });
  if (!has) ScriptApp.newTrigger('onSheetEdit').forSpreadsheet(sheet.getParent()).onEdit().create();
  Logger.log(lines.join('\n'));
}

/* ---------- Thao tác tay qua cột "Lệnh" trong Sheet ---------- */
// Khách chuyển khoản ngoài web, hoặc nhập sai Gmail: điền Họ tên, Gmail, Khóa ("Cơ bản" hoặc "Nâng cao")
// vào một dòng rồi chọn "Cấp quyền" ở cột Lệnh. Muốn khóa quyền ai đó thì chọn "Thu hồi".
function onSheetEdit(e) {
  var range = e.range;
  var sheet = range.getSheet();
  if (sheet.getName() !== SHEET_NAME || range.getColumn() !== HEADERS.length || range.getRow() < 2) return;
  var cmd = String(range.getValue());
  if (cmd !== CMD_GRANT && cmd !== CMD_REVOKE) return;
  var lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    if (cmd === CMD_GRANT) grantRow_(sheet, range.getRow());
    else revokeRow_(sheet, range.getRow());
  } finally {
    range.clearContent();
    lock.releaseLock();
  }
}

function grantRow_(sheet, row) {
  var v = sheet.getRange(row, 1, 1, HEADERS.length).getValues()[0];
  var email = String(v[3]).trim().toLowerCase();
  var courseKey = courseKeyFromText_(v[5]);
  if (!email) return sheet.getRange(row, 8, 1, 2).setValues([[ST_ERR, 'Dòng này chưa có Gmail']]);
  try {
    shareAndMail_(email, v[2] || 'bạn', courseKey);
    if (!v[0]) sheet.getRange(row, 1).setValue(new Date());
    if (!v[1]) sheet.getRange(row, 2).setValue('TAY-' + Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyMMddHHmm'));
    sheet.getRange(row, 6).setValue(COURSE_INFO[courseKey].name);
    sheet.getRange(row, 8, 1, 2).setValues([[ST_OK, 'Cấp tay ' + now_()]]);
  } catch (err) {
    sheet.getRange(row, 8, 1, 2).setValues([[ST_ERR, String(err).slice(0, 300)]]);
  }
}

function revokeRow_(sheet, row) {
  var v = sheet.getRange(row, 1, 1, HEADERS.length).getValues()[0];
  try {
    var folderId = PropertiesService.getScriptProperties().getProperty(COURSE_INFO[courseKeyFromText_(v[5])].prop);
    DriveApp.getFolderById(folderId).removeViewer(String(v[3]).trim().toLowerCase());
    sheet.getRange(row, 8, 1, 2).setValues([[ST_REVOKED, 'Thu hồi ' + now_()]]);
  } catch (err) {
    sheet.getRange(row, 8, 1, 2).setValues([[ST_ERR, String(err).slice(0, 300)]]);
  }
}

function courseKeyFromText_(text) {
  return String(text).toLowerCase().indexOf('nâng cao') >= 0 ? 'nang-cao' : 'co-ban';
}
function now_() {
  return Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'dd/MM HH:mm');
}

// Tắt nút tải xuống / in / sao chép của người xem cho mọi file video trong 2 thư mục.
// Cần bật dịch vụ nâng cao "Drive API" (Dịch vụ -> + -> Drive API). File .zap17 vẫn tải được.
function lockVideoDownloads() {
  var props = PropertiesService.getScriptProperties();
  var count = 0;
  ['FOLDER_CO_BAN', 'FOLDER_NANG_CAO'].forEach(function (p) {
    var id = props.getProperty(p);
    if (id) count += lockFolder_(DriveApp.getFolderById(id));
  });
  Logger.log('Đã khóa nút tải cho ' + count + ' video.');
}
function lockFolder_(folder) {
  var n = 0;
  var files = folder.getFiles();
  while (files.hasNext()) {
    var f = files.next();
    if (String(f.getMimeType()).indexOf('video/') === 0) {
      Drive.Files.update({ copyRequiresWriterPermission: true }, f.getId());
      n++;
    }
  }
  var subs = folder.getFolders();
  while (subs.hasNext()) n += lockFolder_(subs.next());
  return n;
}

function checkSetup() {
  var props = PropertiesService.getScriptProperties();
  var lines = [];
  ['SECRET', 'SHEET_ID', 'FOLDER_CO_BAN', 'FOLDER_NANG_CAO'].forEach(function (k) {
    var v = props.getProperty(k);
    if (!v) { lines.push('Thiếu ' + k); return; }
    if (k === 'SECRET') { lines.push('SECRET: có (' + v.length + ' ký tự)'); return; }
    try { lines.push(k + ': ' + DriveApp.getFileById(v).getName()); }
    catch (err) { lines.push(k + ': ID sai hoặc không có quyền'); }
  });
  lines.push('ZALO_LINK: ' + (props.getProperty('ZALO_LINK') || '(trống)'));
  lines.push('Mail còn gửi được hôm nay: ' + MailApp.getRemainingDailyQuota());
  Logger.log(lines.join('\n'));
}

/* ---------- Tiện ích ---------- */
function getSheet_() {
  var id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  if (!id) throw new Error('Chưa có SHEET_ID, chạy caiDatLanDau trước');
  var ss = SpreadsheetApp.openById(id);
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME, 0);
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold').setBackground('#CFE0F7');
    sheet.setFrozenRows(1);
    var rule = SpreadsheetApp.newDataValidation().requireValueInList([CMD_GRANT, CMD_REVOKE], true).setAllowInvalid(false).build();
    sheet.getRange(2, HEADERS.length, 999, 1).setDataValidation(rule);
  }
  return sheet;
}
function findRow_(sheet, code) {
  var last = sheet.getLastRow();
  if (last < 2) return 0;
  var codes = sheet.getRange(2, 2, last - 1, 1).getValues();
  for (var i = 0; i < codes.length; i++) if (String(codes[i][0]) === String(code)) return i + 2;
  return 0;
}
function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function escape_(s) {
  return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
}
