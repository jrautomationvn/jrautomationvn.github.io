# Jr. Automation

Website Jr. Automation của Tuan Cong: robot Vector tiếng Việt tích hợp AI, sửa chữa và cài server Vector, lập trình phần mềm AI cho robot (server theo yêu cầu, tích hợp Xiaozhi). Trang tĩnh (HTML, CSS, JavaScript), không cần build, chạy miễn phí trên GitHub Pages tại https://jrautomationvn.github.io/ (tổ chức GitHub `jrautomationvn`). Địa chỉ cũ https://tuancongjr10.github.io/jrautomation/ tự chuyển hướng về đây.

- Zalo, điện thoại: 0336 341 050
- Email: tuancongjr10@gmail.com

## Cấu trúc

```
index.html            trang chủ: hero, ô chọn dịch vụ, cách đặt hàng
vector-store.html     Cửa hàng robot Vector: đặt mua robot Vector tiếng Việt tích hợp AI
vector-server.html    Sửa chữa & máy chủ Vector: sửa chữa, cài server, kết nối AI, Việt hóa giọng nói
lap-trinh-ai.html     Lập trình AI cho robot: việc làm được, bốn ví dụ triển khai, tích hợp Xiaozhi
plc-hmi-do-an.html    Lập trình PLC & HMI cho đồ án sinh viên: phần nhận làm, bàn giao, quy trình, bảo hành 1 tháng, báo cáo Word, form gửi đề bài
co-khi-do-an.html     Thiết kế cơ khí & chế tạo máy cho đồ án: Chi tiết máy, CN chế tạo máy, SolidWorks, mô hình thật, báo cáo Word, bảo hành 1 tháng
kien-thuc.html        Kiến thức (robot Vector và AI; PLC và HMI) và kênh YouTube
lien-he.html          liên hệ và form chung (chọn sẵn dịch vụ bằng ?dv=vector|server|ai|plc|cokhi|khac)
khoa-hoc.html         Khóa học PLC S7-1200 online: hai khóa, lộ trình bài học, form mua thanh toán QR payOS
khoa-hoc-ket-qua.html trang kết quả sau khi thanh toán (tự kiểm tra đơn, báo đã mở khóa học)
cam-on.html           trang hiện sau khi gửi form
404.html              trang báo lỗi
assets/css/style.css  giao diện
assets/js/main.js     menu điện thoại, chọn sẵn gói trong form
assets/js/khoa-hoc.js form mua khóa học và trang kết quả (điền API_BASE = địa chỉ Cloudflare Worker)
assets/css/khoa-hoc.css giao diện riêng cho trang khóa học
server/               backend bán khóa học: worker.js (Cloudflare Worker), apps-script.gs (Google Apps Script), HUONG-DAN-CAI-DAT.md
assets/fonts/         font Archivo, Be Vietnam Pro (tự host)
assets/img/           logo, favicon, ảnh xem trước khi chia sẻ link
assets/img/vector/    ảnh robot Vector và áp phích Vector AI
```

## Sửa nội dung

Mở file trang tương ứng (ví dụ `lap-trinh-ai.html` để đổi các ví dụ triển khai, `vector-store.html` để đổi nội dung đặt mua), tìm đoạn cần sửa, sửa rồi commit. Menu và chân trang nằm trong từng file, khi đổi menu cần sửa ở cả 9 trang. GitHub Pages tự cập nhật sau khoảng 1 đến 2 phút.

## Form liên hệ

Các form (đặt mua Vector, sửa chữa và server, lập trình AI cho robot, đồ án PLC & HMI, liên hệ chung) gửi qua FormSubmit (miễn phí) về email trong thuộc tính `action` của thẻ `<form>`. Lần gửi đầu tiên, FormSubmit gửi một email yêu cầu xác nhận về hộp thư đó. Bấm xác nhận một lần là các yêu cầu sau về thẳng hộp thư.

## Gắn tên miền riêng sau này (ví dụ jrautomation.vn)

Tên miền .vn có phí đăng ký hằng năm, không có gói miễn phí. Khi muốn dùng:

1. Mua tên miền ở nhà đăng ký bất kỳ (PA Vietnam, Mắt Bão, Nhân Hòa, Cloudflare Registrar cho tên miền quốc tế).
2. Trong repo này, tạo file `CNAME` chứa đúng một dòng: `jrautomation.vn`.
3. Ở trang quản lý DNS, trỏ bản ghi `CNAME` của `www` về `jrautomationvn.github.io`, và bản ghi `A` của tên miền gốc về 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153.
4. Vào Settings, Pages, bật Enforce HTTPS (GitHub cấp chứng chỉ SSL miễn phí).
5. Đổi địa chỉ trong `canonical`, `og:url`, `og:image`, `sitemap.xml`, `robots.txt` và đường dẫn trong `404.html` sang tên miền mới.

Có tên miền rồi, Cloudflare Email Routing cho phép tạo email dạng `lienhe@jrautomation.vn` và tự chuyển về Gmail, miễn phí.

## Trợ lý tự động (chatbot)

- Mã: `assets/js/chatbot.js`, giao diện ở cuối `assets/css/style.css` (khối "Trợ lý tự động").
- Chạy hoàn toàn trên trình duyệt: không cần server, không cần API key, không giới hạn tin nhắn.
- Bộ kiến thức `KB` có khoảng 75 chủ đề, gồm nhóm "Lập trình PLC & HMI cho đồ án" (plc, hmi, plcsim, plcbrand, plcdeliver, study, course). Mỗi chủ đề có:
  - `ex`: câu hỏi mẫu viết như khách gõ. Muốn dạy thêm cách hỏi mới, thêm câu vào đây.
  - `k`: từ khoá viết không dấu (tuỳ chọn, giúp nhận chủ đề chắc hơn).
  - `a`: câu trả lời; `act`: nút bấm; `chips`: câu hỏi gợi ý tiếp theo.
- `ABBR`: từ điển chữ viết tắt (ko, đc, ib, nt, síp, in4, z, h, sv, datn, gvhd, tdh...). Thêm từ mới vào đây.
- Cách chọn câu trả lời: so độ giống giữa câu khách gõ với các câu mẫu (theo từ, cặp từ và mẩu chữ để chịu được gõ sai), cộng điểm từ khoá. Không chắc thì đưa vài chủ đề gần nhất để khách chọn; lạc đề thì mời nhắn Zalo và chép sẵn câu hỏi.
- Tin nhắn có nhiều câu hỏi ("giá bao nhiêu? bảo hành mấy tháng?") được trả lời lần lượt.
