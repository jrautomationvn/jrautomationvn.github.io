# Cài đặt hệ thống bán khóa học (miễn phí)

Luồng chạy: khách điền form ở `khoa-hoc.html` → Cloudflare Worker tạo mã QR payOS → khách chuyển khoản → payOS báo về Worker → Worker gọi Apps Script → Apps Script chia sẻ thư mục Google Drive cho Gmail khách, gửi mail hướng dẫn, ghi đơn vào Google Sheet.

Làm lần lượt 4 phần dưới đây. Mọi khóa bí mật (API Key, Checksum Key, SECRET) bạn tự dán vào trang cài đặt, không gửi qua chat và không ghi vào code.

## 1. Google Drive và Google Sheet (dùng Gmail riêng cho khóa học)

1. Tạo một Gmail mới chỉ dùng cho khóa học, ví dụ `jrautomation.khoahoc@gmail.com`. Gmail này có 15GB Drive riêng và là người gửi mail cho học viên.
2. Trong Google Drive của Gmail đó, tạo 2 thư mục: `Khoa PLC S7-1200 Co ban` và `Khoa PLC S7-1200 Nang cao`. Trong mỗi thư mục, tạo thư mục con theo chương và một thư mục `File project`.
3. Giữ quyền chia sẻ của 2 thư mục ở mức **Bị hạn chế**, không bật "Bất kỳ ai có đường liên kết".
4. Mở từng thư mục, copy phần ID trên thanh địa chỉ: `https://drive.google.com/drive/folders/`**`ID-NAM-O-DAY`**.
5. Tạo Google Sheet tên `Don khoa hoc`.

## 2. Apps Script (gắn vào Google Sheet)

1. Trong Google Sheet: menu **Tiện ích mở rộng → Apps Script**.
2. Xóa đoạn code mẫu, dán toàn bộ file `server/apps-script.gs`, bấm biểu tượng **Lưu**.
3. Thanh bên trái: **Cài đặt dự án** (biểu tượng bánh răng) → kéo xuống **Thuộc tính tập lệnh** → **Thêm thuộc tính tập lệnh**, thêm 5 dòng:

   | Thuộc tính | Giá trị |
   | --- | --- |
   | SECRET | Chuỗi bí mật tự nghĩ, không dấu, từ 24 ký tự trở lên |
   | FOLDER_CO_BAN | ID thư mục khóa Cơ bản |
   | FOLDER_NANG_CAO | ID thư mục khóa Nâng cao |
   | ZALO_LINK | Link nhóm Zalo hỏi đáp (chưa có thì bỏ qua dòng này) |
   | OWNER_EMAIL | Email nhận báo có đơn mới, ví dụ tuancongjr10@gmail.com |

4. Thanh bên trái: **Dịch vụ** → dấu **+** → chọn **Drive API** → **Thêm**. Dịch vụ này dùng cho nút khóa tải video.
5. Quay lại **Trình chỉnh sửa**, ô chọn hàm phía trên chọn `checkSetup` → **Chạy**. Google hỏi cấp quyền: chọn Gmail khóa học → **Nâng cao** → **Đi tới (tên dự án)** → **Cho phép**. Đây là script của chính bạn nên cảnh báo "chưa xác minh" là bình thường.
6. Nút **Triển khai** (góc trên phải) → **Tùy chọn triển khai mới** → biểu tượng bánh răng **Chọn loại** → **Ứng dụng web**:
   - Thực thi với tư cách: **Tôi**
   - Người có quyền truy cập: **Bất kỳ ai**
   - Bấm **Triển khai**, copy **URL ứng dụng web** (kết thúc bằng `/exec`). Đây là `GAS_URL`.
7. Sau này sửa code Apps Script thì vào **Triển khai → Quản lý các lần triển khai** → biểu tượng bút chì → Phiên bản: **Phiên bản mới** → **Triển khai**. URL giữ nguyên.

Mở lại Google Sheet sẽ thấy menu **Khóa học** với 4 lệnh: cấp quyền cho dòng đang chọn (dùng khi khách chuyển khoản ngoài web hoặc nhập sai Gmail), thu hồi quyền, khóa nút tải video, kiểm tra cài đặt.

## 3. payOS

1. Đăng ký tại payos.vn bằng CCCD, liên kết tài khoản MB Bank chính chủ.
2. Vào **Kênh thanh toán** → **Tạo kênh thanh toán**, chọn tài khoản MB. Mở kênh vừa tạo, ghi lại 3 khóa: **Client ID**, **Api Key**, **Checksum Key**.
3. Vào phần gói dịch vụ để nhận các gói giao dịch miễn phí.
4. Ô **Webhook URL** của kênh: điền sau khi làm xong phần 4.

## 4. Cloudflare Worker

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

Up video vào đúng thư mục chương, file `.zap17` vào thư mục `File project`. Xong mở Google Sheet → menu **Khóa học → Khóa nút tải video**. Học viên vẫn xem được video và tải được file project.
