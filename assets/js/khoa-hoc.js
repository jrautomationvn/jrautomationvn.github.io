/* Jr. Automation — khoa-hoc.js
   1) Trang khoa-hoc.html: gửi form mua khóa học -> chuyển sang trang thanh toán payOS
   2) Trang khoa-hoc-ket-qua.html: hỏi máy chủ trạng thái đơn cho tới khi đã mở khóa học
*/
(function () {
  'use strict';

  // Địa chỉ Cloudflare Worker, ví dụ 'https://jr-khoa-hoc.ten-ban.workers.dev'
  // Để trống thì form chỉ hiện lời nhắn liên hệ Zalo (chưa mở bán).
  var API_BASE = 'https://jr-khoa-hoc.jrautomation-khoahoc.workers.dev';

  function $(id) { return document.getElementById(id); }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- 1) Form mua ---------- */
  var form = $('buy-form');
  if (form) {
    // Đến từ trang danh mục với ?khoa=co-ban hoặc ?khoa=nang-cao: tích sẵn khóa đó
    var pick = new URLSearchParams(window.location.search).get('khoa');
    if (pick) {
      var r = form.querySelector('input[name="course"][value="' + pick.replace(/[^a-z-]/g, '') + '"]');
      if (r && !r.disabled) r.checked = true; // khóa chờ khai giảng thì không tích
    }
    var msg = $('buy-msg');
    var btn = $('buy-btn');
    var say = function (text, info) {
      msg.textContent = text;
      msg.classList.toggle('is-info', !!info);
    };

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements;
      var data = {
        name: f['name'].value.trim(),
        email: f['email'].value.trim().toLowerCase(),
        phone: f['phone'].value.trim(),
        course: (form.querySelector('input[name="course"]:checked') || {}).value,
        website: f['website'].value
      };
      if (data.name.length < 2) { say('Bạn nhập họ tên giúp mình nhé.'); f['name'].focus(); return; }
      if (!/^[a-z0-9._%+-]+@(gmail|googlemail)\.com$/.test(data.email)) {
        say('Cần Gmail (đuôi @gmail.com) để nhận quyền xem khóa học.'); f['email'].focus(); return;
      }
      if (data.phone.replace(/\D/g, '').length < 9) { say('Số điện thoại chưa đúng.'); f['phone'].focus(); return; }
      if (!API_BASE) {
        say('Khóa học sắp mở bán. Bạn nhắn Zalo 0336 341 050 để đặt trước nhé.', true);
        return;
      }

      btn.disabled = true;
      say('Đang tạo mã thanh toán...', true);
      fetch(API_BASE + '/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, body: j }; }); })
        .then(function (res) {
          if (!res.ok || !res.body.checkoutUrl) throw new Error(res.body.error || 'Chưa tạo được mã thanh toán');
          try { localStorage.setItem('jr_last_order', String(res.body.orderCode)); } catch (err) { /* bỏ qua */ }
          say('Đang chuyển sang trang thanh toán...', true);
          window.location.href = res.body.checkoutUrl;
        })
        .catch(function (err) {
          btn.disabled = false;
          say(err.message || 'Có lỗi mạng, bạn thử lại nhé.');
        });
    });
  }

  /* ---------- 2) Trang kết quả ---------- */
  var box = $('result');
  if (box) {
    var params = new URLSearchParams(window.location.search);
    var code = params.get('orderCode');
    if (!code) { try { code = localStorage.getItem('jr_last_order'); } catch (err) { code = null; } }
    var cancelled = params.get('cancel') === 'true' || params.get('status') === 'CANCELLED';

    var show = function (tone, title, lines, spinning) {
      box.setAttribute('data-tone', tone);
      box.innerHTML = '<h2>' + (spinning ? '<span class="spin" aria-hidden="true"></span>' : '') + title + '</h2>' +
        lines.map(function (l) { return '<p>' + l + '</p>'; }).join('');
    };
    var codeLine = code ? 'Mã đơn: <span class="result__code">' + escapeHtml(code) + '</span>' : '';

    if (!code || !API_BASE) {
      show('bad', 'Không tìm thấy đơn hàng', ['Nếu bạn đã chuyển tiền, nhắn Zalo 0336 341 050 kèm ảnh chụp giao dịch để mình mở khóa học.']);
    } else if (cancelled) {
      show('bad', 'Bạn đã hủy thanh toán', [codeLine, 'Chưa có tiền nào bị trừ. Muốn mua lại thì quay về trang khóa học.']);
    } else {
      var started = Date.now();
      var poll = function () {
        fetch(API_BASE + '/api/orders/' + encodeURIComponent(code))
          .then(function (r) { return r.json(); })
          .then(function (o) {
            var waited = Date.now() - started;
            if (o.status === 'GRANTED') {
              show('ok', 'Đã mở khóa học cho bạn', [
                codeLine,
                'Đã mở <b>' + escapeHtml(o.courseName) + '</b>. Mail hướng dẫn đã gửi tới <b>' + escapeHtml(o.email) + '</b>.',
                'Mở Gmail, bấm nút "Vào thư mục khóa học". Không thấy mail thì xem thêm mục Spam hoặc Quảng cáo.'
              ]);
              return;
            }
            if (o.status === 'PAID') {
              show('wait', 'Đã nhận tiền, đang mở khóa học...', [codeLine, 'Thường mất dưới một phút.'], true);
            } else if (o.status === 'GRANT_ERROR') {
              show('wait', 'Đã nhận tiền, mình sẽ mở khóa học thủ công', [codeLine,
                'Hệ thống gặp trục trặc khi chia sẻ thư mục. Mình đã nhận được báo lỗi và sẽ mở cho bạn sớm. Cần gấp thì nhắn Zalo 0336 341 050 kèm mã đơn.']);
              return;
            } else if (o.status === 'CANCELLED' || o.status === 'EXPIRED') {
              show('bad', o.status === 'EXPIRED' ? 'Mã thanh toán đã hết hạn' : 'Đơn hàng đã hủy', [codeLine,
                'Nếu bạn đã chuyển tiền, nhắn Zalo 0336 341 050 kèm ảnh chụp giao dịch. Chưa chuyển thì quay về trang khóa học để tạo mã mới.']);
              return;
            } else if (o.status === 'UNDERPAID') {
              show('wait', 'Đã nhận một phần tiền, số tiền chưa đủ', [codeLine,
                'Mình đã nhận được báo và sẽ liên hệ để bạn chuyển bù, hoặc hoàn lại tiền trong 24 giờ. Cần gấp thì nhắn Zalo 0336 341 050 kèm mã đơn.',
                'Bạn đã chuyển bù đủ thì cứ giữ trang này mở, khóa học sẽ tự mở.'], true);
            } else if (o.error) {
              show('bad', 'Không tìm thấy đơn hàng', [codeLine, 'Nhắn Zalo 0336 341 050 kèm mã đơn để mình kiểm tra.']);
              return;
            } else {
              show('wait', 'Đang chờ xác nhận thanh toán...', [codeLine,
                'Ngân hàng thường báo về trong vài giây. Bạn giữ trang này mở nhé.'], true);
            }
            if (waited < 10 * 60 * 1000) setTimeout(poll, waited < 60000 ? 3000 : 8000);
            else show('wait', 'Chưa thấy tiền về', [codeLine, 'Nếu bạn đã chuyển, nhắn Zalo 0336 341 050 kèm mã đơn và ảnh chụp giao dịch.']);
          })
          .catch(function () { setTimeout(poll, 5000); });
      };
      poll();
    }
  }
})();
