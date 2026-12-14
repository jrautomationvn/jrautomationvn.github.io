/**
 * Jr. Automation - Apps Script cấp quyền khóa học
 * Gắn vào Google Sheet "Đơn khóa học" (menu Tiện ích mở rộng -> Apps Script).
 * Việc làm: chia sẻ thư mục Drive cho Gmail học viên, gửi mail hướng dẫn, ghi đơn vào Sheet.
 *
 * Thuộc tính tập lệnh (Cài đặt dự án -> Thuộc tính tập lệnh):
 *   SECRET           chuỗi bí mật, giống GAS_SECRET bên Cloudflare Worker
 *   FOLDER_CO_BAN    ID thư mục Drive khóa cơ bản (phần sau /folders/ trên link)
 *   FOLDER_NANG_CAO  ID thư mục Drive khóa nâng cao
 *   ZALO_LINK        link nhóm Zalo hỏi đáp (bỏ trống nếu chưa có)
 *   OWNER_EMAIL      email nhận báo có đơn mới (bỏ trống thì gửi về chính Gmail này)
 */

var SHEET_NAME = 'Don hang';
var HEADERS = ['Thời gian', 'Mã đơn', 'Họ tên', 'Gmail', 'SĐT', 'Khóa', 'Số tiền', 'Trạng thái', 'Ghi chú'];
var COURSE_INFO = {
  'co-ban':   { name: 'PLC S7-1200 Cơ bản',  prop: 'FOLDER_CO_BAN' },
  'nang-cao': { name: 'PLC S7-1200 Nâng cao', prop: 'FOLDER_NANG_CAO' }
};
var ST_OK = 'Đã cấp quyền';
var ST_ERR = 'Lỗi';
var ST_REVOKED = 'Đã thu hồi';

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
                COURSE_INFO[order.course] ? COURSE_INFO[order.course].name : order.course, order.amount, '', ''];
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
    subject: (status === ST_OK ? 'Đơn mới: ' : 'LỖI cấp quyền: ') + order.name + ' - ' + order.amount + 'đ',
    body: 'Mã đơn: ' + order.orderCode + '\nHọ tên: ' + order.name + '\nGmail: ' + order.email +
          '\nSĐT: ' + order.phone + '\nKhóa: ' + order.course + '\nSố tiền: ' + order.amount +
          '\nTrạng thái: ' + status + '\nGhi chú: ' + note,
    name: 'Jr. Automation'
  });
}

/* ---------- Menu trong Google Sheet ---------- */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Khóa học')
    .addItem('Cấp quyền cho dòng đang chọn', 'grantSelectedRow')
    .addItem('Thu hồi quyền dòng đang chọn', 'revokeSelectedRow')
    .addSeparator()
    .addItem('Khóa nút tải video (chạy sau khi up video)', 'lockVideoDownloads')
    .addItem('Kiểm tra cài đặt', 'checkSetup')
    .addToUi();
  getSheet_();
}

// Cấp tay: khách chuyển khoản ngoài web, hoặc cấp lại khi Gmail bị nhập sai.
// Điền vào một dòng: cột Họ tên, Gmail, Khóa (ghi "Cơ bản" hoặc "Nâng cao"), rồi chọn dòng đó và bấm menu.
function grantSelectedRow() {
  var sheet = getSheet_();
  var row = sheet.getActiveRange().getRow();
  if (row < 2) return SpreadsheetApp.getUi().alert('Chọn một dòng đơn hàng (từ dòng 2 trở xuống).');
  var v = sheet.getRange(row, 1, 1, HEADERS.length).getValues()[0];
  var email = String(v[3]).trim().toLowerCase();
  var courseKey = String(v[5]).toLowerCase().indexOf('nâng cao') >= 0 ? 'nang-cao' : 'co-ban';
  if (!email) return SpreadsheetApp.getUi().alert('Dòng này chưa có Gmail.');
  try {
    shareAndMail_(email, v[2] || 'bạn', courseKey);
    if (!v[0]) sheet.getRange(row, 1).setValue(new Date());
    if (!v[1]) sheet.getRange(row, 2).setValue('TAY-' + Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyMMddHHmm'));
    sheet.getRange(row, 6).setValue(COURSE_INFO[courseKey].name);
    sheet.getRange(row, 8, 1, 2).setValues([[ST_OK, 'Cấp tay ' + Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'dd/MM HH:mm')]]);
    SpreadsheetApp.getUi().alert('Đã cấp quyền và gửi mail cho ' + email);
  } catch (err) {
    sheet.getRange(row, 8, 1, 2).setValues([[ST_ERR, String(err).slice(0, 300)]]);
    SpreadsheetApp.getUi().alert('Lỗi: ' + err);
  }
}

function revokeSelectedRow() {
  var sheet = getSheet_();
  var row = sheet.getActiveRange().getRow();
  if (row < 2) return SpreadsheetApp.getUi().alert('Chọn một dòng đơn hàng.');
  var v = sheet.getRange(row, 1, 1, HEADERS.length).getValues()[0];
  var courseKey = String(v[5]).toLowerCase().indexOf('nâng cao') >= 0 ? 'nang-cao' : 'co-ban';
  var folderId = PropertiesService.getScriptProperties().getProperty(COURSE_INFO[courseKey].prop);
  DriveApp.getFolderById(folderId).removeViewer(String(v[3]).trim());
  sheet.getRange(row, 8, 1, 2).setValues([[ST_REVOKED, 'Thu hồi ' + Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'dd/MM HH:mm')]]);
  SpreadsheetApp.getUi().alert('Đã thu hồi quyền của ' + v[3]);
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
  SpreadsheetApp.getUi().alert('Đã khóa nút tải cho ' + count + ' video.');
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
  ['SECRET', 'FOLDER_CO_BAN', 'FOLDER_NANG_CAO'].forEach(function (k) {
    var v = props.getProperty(k);
    if (!v) { lines.push('Thiếu ' + k); return; }
    if (k === 'SECRET') { lines.push('SECRET: có (' + v.length + ' ký tự)'); return; }
    try { lines.push(k + ': ' + DriveApp.getFolderById(v).getName()); }
    catch (err) { lines.push(k + ': ID sai hoặc không có quyền'); }
  });
  lines.push('ZALO_LINK: ' + (props.getProperty('ZALO_LINK') || '(trống)'));
  lines.push('Mail còn gửi được hôm nay: ' + MailApp.getRemainingDailyQuota());
  SpreadsheetApp.getUi().alert(lines.join('\n'));
}

/* ---------- Tiện ích ---------- */
function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold').setBackground('#CFE0F7');
    sheet.setFrozenRows(1);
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
