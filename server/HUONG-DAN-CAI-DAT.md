# Cài đặt hệ thống bán khóa học (miễn phí)

Luồng chạy: khách điền form ở `khoa-hoc.html` → Cloudflare Worker tạo mã QR payOS → khách chuyển khoản → payOS báo về Worker → Worker gọi Apps Script → Apps Script chia sẻ thư mục Google Drive cho Gmail khách, gửi mail hướng dẫn, ghi đơn vào Google Sheet.

Làm lần lượt 3 phần dưới đây. Mọi khóa bí mật (API Key, Checksum Key, SECRET) bạn tự dán vào trang cài đặt, không gửi qua chat và không ghi vào code.

## 1. Gmail riêng, Google Sheet và Apps Script (đã làm ngày 14/12/2026)

Tài khoản khóa học: `jrautomation.khoahoc@gmail.com`. Mọi thứ dưới đây nằm trong tài khoản này.

- Google Sheet **Đơn khóa học**, trang **Don hang**: mỗi đơn một dòng. Cột **Lệnh** có ô chọn "Cấp quyền" / "Thu hồi" để mở hoặc khóa quyền bằng tay, dùng được cả trên app Google Sheets ở điện thoại (khách chuyển khoản ngoài web, khách nhập sai Gmail: điền Họ tên, Gmail, Khóa rồi chọn "Cấp quyền").
- Apps Script **Khoa hoc JR - cap quyen** (project độc lập ở script.google.com, mở bằng đúng tài khoản khóa học). Code là file `server/apps-script.gs`, đã bật dịch vụ Drive API qua `appsscript.json`.
- Hàm `caiDatLanDau` đã tạo 2 thư mục Drive **Khóa PLC S7-1200 Cơ bản** (9 chương + File project) và **Khóa PLC S7-1200 Nâng cao** (Phần A, B, C + File project), tự điền thuộc tính FOLDER_CO_BAN, FOLDER_NANG_CAO, OWNER_EMAIL.
- Thuộc tính SECRET do chủ tài khoản tự gõ (Cài đặt dự án → Thuộc tính của tập lệnh). Không dùng lại mật khẩu Gmail.
- Web app đã triển khai: Thực thi bằng tên **Tôi**, Người có quyền truy cập **Bất kỳ ai**. Link `.../exec` là giá trị GAS_URL bên Cloudflare.
- Sửa code sau này: dán code mới vào Mã.gs → Lưu → **Triển khai → Quản lý các lần triển khai** → bút chì → Phiên bản **Phiên bản mới** → **Triển khai** (link giữ nguyên).
- Lưu ý: nút Tiện ích mở rộng → Apps Script trong Sheet báo lỗi khi Chrome đăng nhập nhiều tài khoản Google, nên script được làm dạng project độc lập.

## 2. payOS

1. Đăng ký tại payos.vn bằng CCCD, liên kết tài khoản MB Bank chính chủ.
2. Vào **Kênh thanh toán** → **Tạo kênh thanh toán**, chọn tài khoản MB. Mở kênh vừa tạo, ghi lại 3 khóa: **Client ID**, **Api Key**, **Checksum Key**.
3. Vào phần gói dịch vụ để nhận các gói giao dịch miễn phí.
4. Ô **Webhook URL** của kênh: điền sau khi làm xong phần 3.

## 3. Cloudflare Worker

1. Đăng ký miễn phí tại dash.cloudflare.com.
2. Menu trái **Storage & Databases → KV** → **Create** → tên `jr-orders` → **Add**.
3. Menu trái **Compute (Workers) → Workers & Pages** → **Create** → **Start with Hello World!** → tên `jr-khoa-hoc` → **Deploy**.
4. Bấm **Edit code**, xóa code mẫu, dán toàn bộ file `server/worker.js` → **Deploy**.
5. Mở Worker `jr-khoa-hoc` → thẻ **Settings**:
   - **Bindings** → **Add** → **KV namespace** → Variable name `ORDERS`, chọn `jr-orders` → **Add Binding**.
   - **Variables and Secrets** → **Add**, thêm 6 biến:

   | Tên | Kiểu | Giá trị |
   | --- | --- | --- |
   | PAYOS_CLIENT_ID | Secret | Client ID của payOS |
   | PAYOS_API_KEY | Secret | Api Key của payOS |
   | PAYOS_CHECKSUM_KEY | Secret | Checksum Key của payOS |
   | GAS_URL | Secret | URL ứng dụng web Apps Script |
   | GAS_SECRET | Secret | Giống hệt thuộc tính SECRET bên Apps Script |
   | SITE_URL | Text | `https://jrautomationvn.github.io` |

6. Bấm **Deploy** để lưu. Mở `https://jr-khoa-hoc.<tên-tài-khoản>.workers.dev/` thấy `{"ok":true,"service":"jr-khoa-hoc"}` là Worker đã chạy.
7. Quay lại payOS, ô **Webhook URL** điền `https://jr-khoa-hoc.<tên-tài-khoản>.workers.dev/api/payos-webhook` → **Lưu**. payOS sẽ gửi thử và báo thành công.
8. Gửi địa chỉ Worker (chỉ địa chỉ, không gửi khóa) cho người dựng web để điền vào `API_BASE` trong `assets/js/khoa-hoc.js`. Từ lúc đó form mua mới tạo mã QR thật.

## Chạy thử một đơn thật

Dùng một Gmail phụ mua khóa Cơ bản 49.999đ. Tiền về tài khoản MB của bạn. Kiểm tra: trang kết quả báo "Đã mở khóa học", Gmail phụ nhận mail và vào được thư mục, Google Sheet có thêm một dòng "Đã cấp quyền", OWNER_EMAIL nhận báo đơn mới.

## Khi đưa video lên Drive

Up video vào đúng thư mục chương, file `.zap17` vào thư mục `File project`. Xong mở Apps Script, ô chọn hàm chọn `lockVideoDownloads` → **Chạy**. Học viên vẫn xem được video và tải được file project.

## Khi khách chuyển sai số tiền

Hệ thống tự xử lý và báo bạn qua mail có tiêu đề "CẦN XỬ LÝ", đồng thời ghi một dòng trạng thái **Cần xử lý** vào Google Sheet.

| Trường hợp | Hệ thống tự làm | Bạn làm |
| --- | --- | --- |
| Chuyển thiếu | Chưa mở khóa, trang kết quả báo "chưa đủ tiền" | Nhắn khách chuyển bù đúng mã QR cũ (đủ tiền là tự mở, dòng tự đổi sang "Đã cấp quyền"), hoặc hoàn lại trong 24 giờ |
| Chuyển thừa | Vẫn mở khóa | Hoàn phần thừa trong 24 giờ |
| Trả 2 lần cho một đơn | Không mở thêm, ghi dòng mã đơn có đuôi `-TRUNG` | Hoàn lần trả sau trong 24 giờ |
| Khách tự gõ số tài khoản, không quét QR | payOS không biết là đơn nào | Khách nhắn Zalo kèm ảnh chuyển khoản: thêm dòng mới trong Sheet (Họ tên, Gmail, Khóa), cột **Lệnh** chọn **Cấp quyền** |

Hoàn tiền xong, ghi "Đã hoàn" vào cột Ghi chú cho dễ theo dõi.
