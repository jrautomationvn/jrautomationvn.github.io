/**
 * Jr. Automation - backend bán khóa học PLC
 * Chạy trên Cloudflare Workers (gói miễn phí), thanh toán qua payOS.
 *
 *   POST /api/orders          tạo đơn + link thanh toán payOS
 *   GET  /api/orders/:mã      trạng thái đơn (trang kết quả hỏi định kỳ)
 *   POST /api/payos-webhook   payOS báo đã nhận tiền -> cấp quyền học
 *
 * Biến môi trường (Settings -> Variables and Secrets):
 *   PAYOS_CLIENT_ID, PAYOS_API_KEY, PAYOS_CHECKSUM_KEY  kiểu Secret, lấy ở kênh thanh toán payOS
 *   GAS_URL       kiểu Secret, link web app Apps Script (kết thúc bằng /exec)
 *   GAS_SECRET    kiểu Secret, chuỗi bí mật giống thuộc tính SECRET bên Apps Script
 *   SITE_URL      kiểu Text, https://jrautomationvn.github.io (không có dấu / cuối)
 * Binding: KV namespace tên biến ORDERS (lưu đơn hàng)
 */

// Giá chốt ở máy chủ, khách không sửa được từ trình duyệt
const COURSES = {
  "co-ban":   { name: "Khóa PLC S7-1200 Cơ bản",  amount: 49999,  desc: "KHCOBAN",   open: true },
  // Nâng cao đang chờ khai giảng: open false thì không tạo mã thanh toán, đổi thành true khi mở bán
  "nang-cao": { name: "Khóa PLC S7-1200 Nâng cao", amount: 99999,  desc: "KHNANGCAO", open: false },
};
const PAYOS_API = "https://api-merchant.payos.vn";
const LINK_MINUTES = 15;            // mã QR hết hạn sau 15 phút
const PENDING_TTL = 7 * 24 * 3600;  // đơn chưa thanh toán tự xóa sau 7 ngày

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const cors = {
      "Access-Control-Allow-Origin": env.SITE_URL || "*",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });

    try {
      if (url.pathname === "/api/orders" && request.method === "POST") {
        return json(await createOrder(request, env), 200, cors);
      }
      const m = url.pathname.match(/^\/api\/orders\/(\d{6,15})$/);
      if (m && request.method === "GET") {
        return json(await getOrder(m[1], env, ctx), 200, cors);
      }
      if (url.pathname === "/api/payos-webhook" && request.method === "POST") {
        return json(await handleWebhook(request, env, ctx));
      }
      if (url.pathname === "/") return json({ ok: true, service: "jr-khoa-hoc" });
      return json({ error: "Không tìm thấy" }, 404, cors);
    } catch (err) {
      console.error(err);
      return json({ error: err.publicMessage || "Lỗi máy chủ, bạn thử lại sau ít phút" }, err.status || 500, cors);
    }
  },
};

/* ---------- Tạo đơn ---------- */
async function createOrder(request, env) {
  const body = await request.json().catch(() => ({}));
  if (body.website) throw publicError("Yêu cầu không hợp lệ", 400); // ô bẫy chống bot

  const name = String(body.name || "").trim().replace(/\s+/g, " ");
  const email = String(body.email || "").trim().toLowerCase();
  const phone = String(body.phone || "").replace(/[^\d]/g, "");
  const course = COURSES[body.course];

  if (name.length < 2 || name.length > 60) throw publicError("Bạn nhập họ tên giúp mình nhé", 400);
  if (!/^[a-z0-9._%+-]+@(gmail|googlemail)\.com$/.test(email)) {
    throw publicError("Cần Gmail (đuôi @gmail.com) để nhận quyền xem khóa học trên Google Drive", 400);
  }
  if (phone.length < 9 || phone.length > 11) throw publicError("Số điện thoại chưa đúng", 400);
  if (!course) throw publicError("Bạn chưa chọn khóa học", 400);
  if (!course.open) throw publicError("Khóa này đang chờ khai giảng, chưa nhận thanh toán. Nhắn Zalo 0336 341 050 để được báo khi mở bán", 400);

  // Mã đơn: số nguyên 12 chữ số, payOS yêu cầu duy nhất
  const orderCode = Number(String(Date.now()).slice(-10) + String(Math.floor(Math.random() * 100)).padStart(2, "0"));
  const returnUrl = `${env.SITE_URL}/khoa-hoc-ket-qua.html`;
  const cancelUrl = `${env.SITE_URL}/khoa-hoc-ket-qua.html`;
  const payload = {
    orderCode,
    amount: course.amount,
    description: course.desc,
    items: [{ name: course.name, quantity: 1, price: course.amount }],
    buyerName: name,
    buyerEmail: email,
    buyerPhone: phone,
    returnUrl,
    cancelUrl,
    expiredAt: Math.floor(Date.now() / 1000) + LINK_MINUTES * 60,
  };
  payload.signature = await hmacHex(
    env.PAYOS_CHECKSUM_KEY,
    `amount=${payload.amount}&cancelUrl=${cancelUrl}&description=${payload.description}&orderCode=${orderCode}&returnUrl=${returnUrl}`
  );

  const res = await payos(env, "POST", "/v2/payment-requests", payload);
  if (res.code !== "00" || !res.data || !res.data.checkoutUrl) {
    console.error("payOS create error", JSON.stringify(res));
    throw publicError("Chưa tạo được mã thanh toán, bạn thử lại sau ít phút hoặc nhắn Zalo 0336 341 050", 502);
  }

  const order = {
    orderCode, name, email, phone,
    course: body.course, courseName: course.name, amount: course.amount,
    status: "PENDING", createdAt: new Date().toISOString(),
    paymentLinkId: res.data.paymentLinkId,
  };
  await saveOrder(env, order);
  return { orderCode, checkoutUrl: res.data.checkoutUrl };
}

/* ---------- Trạng thái đơn ---------- */
async function getOrder(code, env, ctx) {
  let order = await loadOrder(env, code);
  if (!order) throw publicError("Không tìm thấy đơn hàng", 404);

  // Phòng khi webhook đến chậm: hỏi thẳng payOS, tối đa 1 lần mỗi 5 giây
  if ((order.status === "PENDING" || order.status === "UNDERPAID") && Date.now() - (order.lastCheck || 0) > 5000) {
    order.lastCheck = Date.now();
    const res = await payos(env, "GET", `/v2/payment-requests/${code}`).catch(() => null);
    const st = res && res.code === "00" && res.data ? res.data.status : null;
    if (st === "PAID" && res.data.amountPaid >= order.amount) {
      order = await markPaid(env, ctx, order, { reference: "kiem-tra-truc-tiep" });
    } else if (order.status === "PENDING" && (st === "CANCELLED" || st === "EXPIRED")) {
      order.status = st;
      await saveOrder(env, order);
    } else {
      await saveOrder(env, order);
    }
  }
  return {
    orderCode: order.orderCode,
    status: order.status,
    courseName: order.courseName,
    email: maskEmail(order.email),
  };
}

/* ---------- Webhook payOS ---------- */
async function handleWebhook(request, env, ctx) {
  const body = await request.json().catch(() => null);
  if (!body || !body.data || typeof body.signature !== "string") return { success: false };

  const expected = await signObject(env.PAYOS_CHECKSUM_KEY, body.data);
  if (!safeEqual(expected, body.signature)) {
    console.warn("Webhook sai chữ ký");
    return { success: false };
  }
  // payOS gửi thử dữ liệu mẫu khi lưu webhook: không có đơn tương ứng thì vẫn báo nhận
  if (body.code !== "00" || body.data.code !== "00") return { success: true };

  const order = await loadOrder(env, body.data.orderCode);
  if (!order) return { success: true };

  // Mỗi giao dịch ngân hàng chỉ xử lý 1 lần (payOS có thể gửi lại cùng giao dịch)
  const ref = String(body.data.reference || "");
  order.refs = order.refs || [];
  if (ref && order.refs.includes(ref)) return { success: true };
  if (ref) order.refs.push(ref);
  const amount = Number(body.data.amount) || 0;

  // Đơn đã thanh toán đủ mà có thêm giao dịch mới: khách trả trùng, báo chủ shop để hoàn tiền
  if (order.status === "PAID" || order.status === "GRANTED" || order.status === "GRANT_ERROR") {
    await saveOrder(env, order);
    ctx.waitUntil(alertOwner(env, order, `Thanh toán trùng ${amount}đ (mã GD ${ref}), cần hoàn tiền trong 24 giờ`, `-TRUNG${order.refs.length}`));
    return { success: true };
  }

  // Tổng đã trả (gồm cả lần chuyển bù): hỏi lại payOS cho chắc
  const paid = await totalPaid(env, order, amount);
  if (paid >= order.amount) {
    if (paid > order.amount) order.note = `Khách chuyển thừa ${paid - order.amount}đ, cần hoàn trong 24 giờ`;
    await markPaid(env, ctx, order, body.data);
    if (paid > order.amount) ctx.waitUntil(alertOwner(env, order, order.note, "-THUA"));
  } else {
    order.status = "UNDERPAID";
    order.amountPaid = paid;
    order.note = `Đã nhận ${paid}đ / ${order.amount}đ`;
    await saveOrder(env, order);
    ctx.waitUntil(alertOwner(env, order, `Chuyển thiếu: đã nhận ${paid}đ / ${order.amount}đ (mã GD ${ref}). Chờ chuyển bù hoặc hoàn tiền trong 24 giờ`));
  }
  return { success: true };
}

// Số tiền khách đã trả cho đơn: ưu tiên số của payOS, lỗi mạng thì tự cộng dồn
async function totalPaid(env, order, thisAmount) {
  const res = await payos(env, "GET", `/v2/payment-requests/${order.orderCode}`).catch(() => null);
  if (res && res.code === "00" && res.data && typeof res.data.amountPaid === "number") return res.data.amountPaid;
  return (order.amountPaid || 0) + thisAmount;
}

// Ghi dòng "Cần xử lý" vào Google Sheet và gửi mail báo chủ shop
async function alertOwner(env, order, note, suffix = "") {
  try {
    await fetch(env.GAS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret: env.GAS_SECRET, action: "alert", note, order: { ...order, orderCode: String(order.orderCode) + suffix } }),
      redirect: "follow",
    });
  } catch (err) {
    console.error("Không gửi được cảnh báo", err);
  }
}

/* ---------- Cấp quyền (gọi Apps Script) ---------- */
async function markPaid(env, ctx, order, payment) {
  order.status = "PAID";
  order.paidAt = new Date().toISOString();
  order.reference = payment.reference || "";
  await saveOrder(env, order);
  ctx.waitUntil(grantAccess(env, order));
  return order;
}

async function grantAccess(env, order) {
  try {
    const res = await fetch(env.GAS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret: env.GAS_SECRET, action: "grant", order }),
      redirect: "follow",
    });
    const out = await res.json();
    if (!out.ok) throw new Error(out.error || "Apps Script báo lỗi");
    order.status = "GRANTED";
    order.grantedAt = new Date().toISOString();
    delete order.error;
  } catch (err) {
    order.status = "GRANT_ERROR";
    order.error = String(err.message || err).slice(0, 300);
  }
  await saveOrder(env, order);
}

/* ---------- Lưu trữ ---------- */
async function loadOrder(env, code) {
  const raw = await env.ORDERS.get(`order:${code}`);
  return raw ? JSON.parse(raw) : null;
}
async function saveOrder(env, order) {
  const opts = order.status === "PENDING" ? { expirationTtl: PENDING_TTL } : {};
  await env.ORDERS.put(`order:${order.orderCode}`, JSON.stringify(order), opts);
}

/* ---------- payOS ---------- */
async function payos(env, method, path, body) {
  const res = await fetch(PAYOS_API + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      "x-client-id": env.PAYOS_CLIENT_ID,
      "x-api-key": env.PAYOS_API_KEY,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return res.json();
}

// Chữ ký kiểu payOS: xếp khóa theo bảng chữ cái, nối key=value bằng &, HMAC-SHA256
async function signObject(key, data) {
  const str = Object.keys(data).sort()
    .filter((k) => data[k] !== undefined)
    .map((k) => {
      let v = data[k];
      if (v && Array.isArray(v)) v = JSON.stringify(v.map(sortKeys));
      if ([null, undefined, "undefined", "null"].includes(v)) v = "";
      return `${k}=${v}`;
    })
    .join("&");
  return hmacHex(key, str);
}
function sortKeys(obj) {
  if (!obj || typeof obj !== "object") return obj;
  return Object.keys(obj).sort().reduce((o, k) => ((o[k] = obj[k]), o), {});
}
async function hmacHex(key, message) {
  const enc = new TextEncoder();
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, enc.encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/* ---------- Tiện ích ---------- */
function json(obj, status = 200, headers = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers },
  });
}
function publicError(message, status) {
  const e = new Error(message);
  e.publicMessage = message;
  e.status = status;
  return e;
}
function maskEmail(email) {
  const [u, d] = String(email).split("@");
  return u.length <= 3 ? `${u[0]}***@${d}` : `${u.slice(0, 3)}***@${d}`;
}

