// JR Automation. Sản phẩm tiếp thị (affiliate) trong bài học.
// Mỗi sản phẩm: ten, mota, link do sàn cấp, anh (ảnh của sàn). Chỉ dùng link công khai, không lưu khóa hay cookie.
const jrSanPham = {
  sensor: {ten: 'Cảm biến quang E3F', mota: 'Phát hiện hộp trên băng tải, có bản NPN và PNP',
    link: 'https://s.shopee.vn/6VQQCG0HJv', anh: 'https://down-aka-vn.img.susercontent.com/vn-11134207-820l4-me8jgwzdspac51_tn.webp'},
  psu: {ten: 'Nguồn tổ ong 24 V', mota: 'Nuôi cảm biến, rơ le, động cơ nhỏ; chọn bản 5 A trở lên',
    link: 'https://s.shopee.vn/6q3GaveyBQ', anh: 'https://down-aka-vn.img.susercontent.com/vn-11134207-7r98o-lxs16bnltbyxe4_tn.webp'},
  btn: {ten: 'Combo 10 nút nhấn nhả 22 mm', mota: 'Mỗi nút có 1 tiếp điểm NO và 1 NC, đủ cho cả tủ',
    link: 'https://s.shopee.vn/AAJiZ17di2', anh: 'https://down-aka-vn.img.susercontent.com/vn-11134201-7ras8-m1fi8lg4qkwj92_tn.webp'},
  box: {ten: 'Hộp 2 lỗ phi 22', mota: 'Lắp Start/Stop cho mô hình; hộp chưa kèm nút',
    link: 'https://s.shopee.vn/6q3GauKkYl', anh: 'https://down-aka-vn.img.susercontent.com/sg-11134201-7rd6y-lvifkixrdpc185_tn.webp'},
  tag: {ten: 'Ống số đánh dấu dây 1,5 mm²', mota: 'Đánh cùng mã với bản vẽ để dò dây nhanh',
    link: 'https://s.shopee.vn/5qAjP3bTMT', anh: 'https://down-aka-vn.img.susercontent.com/sg-11134201-823rf-mpbvv85pm9sb01_tn.webp'},
  tb: {ten: 'Cầu đấu domino 15–45 A', mota: 'Gom dây gọn, tháo lắp mô hình dễ hơn',
    link: 'https://s.shopee.vn/907lAshhgW', anh: 'https://down-aka-vn.img.susercontent.com/vn-11134207-81ztc-mlyq2nrwnf2cd2_tn.webp'},
  lan: {ten: 'Cáp mạng Cat6 đúc sẵn', mota: 'Nối máy tính, PLC và HMI; có 1,5 đến 5 m',
    link: 'https://s.shopee.vn/3VmocmFDpj', anh: 'https://down-aka-vn.img.susercontent.com/vn-11134207-81ztc-msw3bcd8a2o7be_tn.webp'},
  ma: {ten: 'Bộ phát tín hiệu 4–20 mA', mota: 'Giả lập cảm biến để thử ngõ analog trên bàn',
    link: 'https://s.shopee.vn/9KkbZVNwzx', anh: 'https://down-aka-vn.img.susercontent.com/sg-11134201-7rfi5-m9s91sqcjedr89_tn.webp'},
  hmi: {"ten":"HMI Weintek MT8071iP (chọn đúng mã)","mota":"Màn 7 inch; listing có nhiều model, chọn MT8071IP và kiểm tra Ethernet, driver PLC","link":"https://s.shopee.vn/9ARLVrziCZ","anh":"https://down-vn.img.susercontent.com/file/ff8ccb141187ccd54681888610810ee5@resize_w900_nl.webp"},
  vfd: {"ten":"Biến tần Delta MS300 0,75 kW – 3 pha 380 V","mota":"Hàng tháo máy; kiểm tra mã, dòng ra, điện áp động cơ và bảo hành; không áp dụng mã lỗi hãng khác","link":"https://s.shopee.vn/gSnOAksRt","anh":"https://down-vn.img.susercontent.com/file/vn-11134207-81ztc-mmepq30xq2gz5b@resize_w900_nl.webp"},
  plc: {"ten":"PLC Siemens S7-1200 CPU 1215C DC/DC/DC","mota":"CPU 6ES7215-1AG40-0XB0, tình trạng shop mô tả mới 98%; xác nhận firmware và bảo hành","link":"https://s.shopee.vn/W9NBjok93","anh":"https://down-vn.img.susercontent.com/file/vn-11134201-81ztc-mvalspz8cnwq81_tn"},
  step: {"ten":"Driver động cơ bước DM542","mota":"Đọc thông số nguồn, dòng cuộn dây, vi bước và mức tín hiệu PULSE/DIR của đúng model","link":"https://s.shopee.vn/gSnOHZO5z","anh":"https://down-vn.img.susercontent.com/file/vn-11134207-820l4-mgyub8ofb5l579@resize_w900_nl.webp"},
  mcb: {"ten":"MCB Schneider Acti 9, 3 cực, 6 kA","mota":"Có nhiều mức dòng; chọn theo dây, dòng tải, khả năng cắt và phối hợp bảo vệ của tủ","link":"https://s.shopee.vn/5LEcwu7XfF","anh":"https://down-vn.img.susercontent.com/file/vn-11134207-7ras8-mcil9bonmt0ca2@resize_w900_nl.webp"},
  ol: {"ten":"Rơ le nhiệt CHINT NXR-25 / NXR-38 / NXR-100","mota":"Nhiều phân loại dòng; chọn dải phù hợp contactor, dòng động cơ và sơ đồ bảo vệ","link":"https://s.shopee.vn/6AnjwUkbZ2","anh":"https://down-vn.img.susercontent.com/file/vn-11134207-81ztc-mvwxv5rs8gzr56@resize_w900_nl.webp"},
  cp: {ten: 'Khớp nối màng kép D26 L35', mota: 'Gần như không rơ; đo hai đầu trục trước khi chọn',
    link: 'https://s.shopee.vn/gSdFac31N', anh: 'https://down-aka-vn.img.susercontent.com/sg-11134201-22100-xpz82pl2gxiv7e_tn.webp'},
  usb: {ten: 'USB Kingston 3.0', mota: 'Sao lưu dự án, video và báo cáo trước ngày bảo vệ',
    link: 'https://s.shopee.vn/3B9yEBgD7X', anh: 'https://down-aka-vn.img.susercontent.com/vn-11134207-820l4-mffdvdmt1jwqcb_tn.webp'}
};
// Khung sản phẩm trong bài: data-sp là danh sách mã ở trên, data-cho là giua hoặc cuoi.
(function(){
'use strict';
const $ = s=>document.querySelector(s);
const san = {'shopee.vn':'Shopee','shope.ee':'Shopee','shp.ee':'Shopee','lazada.vn':'Lazada','lazada.com':'Lazada','lzd.co':'Lazada'};
// Bổ sung thiết bị hợp chủ đề mà không sửa các thẻ quảng cáo trong từng file HTML.
const page=location.pathname.split('/').pop()||'index.html';
const topicProducts = page.startsWith('bai-siemens-') ? ['plc'] : page.startsWith('bai-hmi-') ? ['hmi'] : page.startsWith('bai-bien-tan-') ? ['vfd'] : page==='bai-bang-tai-tinh-dong-co.html' ? ['mcb','ol'] : [];
const slots=Array.from(document.querySelectorAll('[data-sp]'));
const visibleCodes=new Set(slots.flatMap(box=>box.dataset.sp.split(',').map(x=>x.trim())));
const endSlot=slots.find(box=>box.dataset.cho==='cuoi');
if(endSlot && topicProducts.length){const add=topicProducts.filter(x=>!visibleCodes.has(x));if(add.length)endSlot.dataset.sp=add.concat(endSlot.dataset.sp.split(',')).join(',');}
for (const box of slots) {
 const ds=box.dataset.sp.split(',').map(x=>x.trim()).filter(Boolean);
 const luoi=document.createElement('div');luoi.className='kit__luoi';
 for(const ma of ds){
  const sp=jrSanPham[ma];if(!sp)continue;
  let url;try{url=new URL(sp.link)}catch{continue}
  const h=Object.keys(san).find(h=>url.hostname===h||url.hostname.endsWith('.'+h));
  if(url.protocol!=='https:'||!h)continue;
  const a=document.createElement('a');a.className='sp sp--'+ma;a.href=url.href;a.target='_blank';a.rel='sponsored nofollow noopener';
  const khung=document.createElement('span');khung.className='sp__anh';
  const img=document.createElement('img');img.src=sp.anh;img.alt=sp.ten;img.width=320;img.height=320;img.loading='lazy';img.referrerPolicy='no-referrer';
  img.addEventListener('error',()=>khung.remove());khung.append(img);
  const chu=document.createElement('span');chu.className='sp__chu';
  for(const [lop,noidung] of [['sp__ten',sp.ten],['sp__mota',sp.mota],['sp__nut','Xem giá trên '+san[h]]]){const e=document.createElement('span');e.className=lop;e.textContent=noidung;chu.append(e)}
  a.append(khung,chu);luoi.append(a);
 }
 if(luoi.children.length){const n=document.createElement('span');n.className='kit__nhan';n.textContent='Quảng cáo · Link tiếp thị liên kết';box.prepend(n);box.append(luoi)}
 else if(box.dataset.cho==='cuoi')box.remove();
}
const q=$('#jr-query');
if(q){
 const tabs=Array.from(document.querySelectorAll('[data-filter]')),cards=Array.from(document.querySelectorAll('[data-topic]'));
 const fold=v=>v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[^a-z0-9]+/g,' ').trim();
 let key='';
 function show(){let n=0;const words=fold(q.value).split(' ');
 for(const card of cards){let hay=fold(card.textContent+' '+card.dataset.topic);card.hidden=!!(key&&!card.dataset.topic.split(' ').includes(key))||!words.every(w=>hay.includes(w));if(!card.hidden)n+=card.querySelectorAll('li').length}
 $('#jr-count').textContent=n+' bài';$('#jr-empty').hidden=!!n;
 tabs.forEach(b=>b.setAttribute('aria-pressed',String(key===b.dataset.filter)))}
 tabs.forEach(b=>b.addEventListener('click',()=>{key=b.dataset.filter;show()}));
 q.addEventListener('input',show);$('#jr-reset').addEventListener('click',()=>{q.value='';key='';show();q.focus()});show();
}
const ma=$('#jr-ma');if(ma){const update=()=>{const val=Number(ma.value),percent=(val-4)/16*100;$('#jr-reading').textContent=val.toLocaleString('vi-VN')+' mA';$('#jr-level').textContent=Number(percent.toFixed(2)).toLocaleString('vi-VN')+' %';$('#jr-fill').style.height=percent+'%';if($('#jr-meters'))$('#jr-meters').textContent=(percent/20).toLocaleString('vi-VN',{maximumFractionDigits:3})+' m'};ma.addEventListener('input',update);update()}
})();
