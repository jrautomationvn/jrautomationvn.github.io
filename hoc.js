// JR Automation. Link tiếp thị (affiliate) theo từng bài học.
// Mỗi sản phẩm: ['Tên hiện trên nút', 'link do sàn cấp']. Muốn thêm thì chép một dòng, để [] nếu chưa có.
// Chỉ dùng liên kết công khai, không lưu khóa, cookie hay thông tin đăng nhập.
const jrOffers = {
  'siemens': {
    shopee: [
      ['Cảm biến quang E3F (chọn bản NPN hoặc PNP)', 'https://s.shopee.vn/6VQQCG0HJv'],
      ['Nguồn tổ ong 24 V (chọn bản 5 A)', 'https://s.shopee.vn/6q3GaveyBQ']
    ],
    lazada: []
  },
  'mitsubishi': {
    shopee: [
      ['Combo 10 nút nhấn nhả 22 mm, 1NO + 1NC', 'https://s.shopee.vn/AAJiZ17di2']
    ],
    lazada: []
  },
  'omron': {
    shopee: [
      ['Ống số đánh dấu dây 1,5 mm²', 'https://s.shopee.vn/5qAjP3bTMT'],
      ['Cầu đấu domino nhiều cực 15–45 A', 'https://s.shopee.vn/907lAshhgW']
    ],
    lazada: []
  },
  'rockwell': {
    shopee: [
      ['Cáp mạng Cat6 đúc sẵn 1,5–5 m', 'https://s.shopee.vn/3VmocmFDpj']
    ],
    lazada: []
  },
  'kiem-thu': {
    shopee: [
      ['Combo 10 nút nhấn nhả 22 mm, 1NO + 1NC', 'https://s.shopee.vn/AAJiZ17di2'],
      ['Hộp 2 lỗ phi 22 (chưa kèm nút nhấn)', 'https://s.shopee.vn/6q3GauKkYl']
    ],
    lazada: []
  },
  'cam-bien': {
    shopee: [
      ['Bộ phát tín hiệu 0/4–20 mA, nguồn 12–24 V', 'https://s.shopee.vn/9KkbZVNwzx'],
      ['Nguồn tổ ong 24 V (chọn bản 5 A)', 'https://s.shopee.vn/6q3GaveyBQ']
    ],
    lazada: []
  },
  'hmi': {
    shopee: [
      ['HMI Weintek MT8071iP (hỏi shop hàng mới hay đã dùng)', 'https://s.shopee.vn/4qICDErru5'],
      ['Cáp mạng Cat6 đúc sẵn 1,5–5 m', 'https://s.shopee.vn/3VmocmFDpj']
    ],
    lazada: []
  },
  'bang-tai': {
    shopee: [
      ['Cảm biến quang E3F (chọn bản NPN hoặc PNP)', 'https://s.shopee.vn/6VQQCG0HJv'],
      ['Nguồn tổ ong 24 V (chọn bản 5 A)', 'https://s.shopee.vn/6q3GaveyBQ']
    ],
    lazada: []
  },
  'bien-tan': {
    shopee: [
      ['Biến tần INVT GD20, bản vào 1 pha 220 V', 'https://s.shopee.vn/4VfLod6XiQ']
    ],
    lazada: []
  },
  'servo': {
    shopee: [
      ['Khớp nối màng kép D26 L35 (chọn đúng cỡ trục)', 'https://s.shopee.vn/gSdFac31N']
    ],
    lazada: []
  },
  'bao-ve': {
    shopee: [
      ['USB Kingston 3.0, 32–128 GB', 'https://s.shopee.vn/3B9yEBgD7X']
    ],
    lazada: []
  }
};
(function(){
'use strict';
const $ = s=>document.querySelector(s);
for (const box of document.querySelectorAll('[data-kit]')) {
 const offers=jrOffers[box.dataset.kit]; if(!offers)continue;
 for(const [platform,items] of Object.entries(offers)) for(const [name,link] of items){
  if(!link)continue;
  let url;try{url=new URL(link)}catch{continue}
  const hosts=platform==='shopee'?['shopee.vn','shope.ee','shp.ee']:['lazada.vn','lazada.com','lzd.co'];
  if(url.protocol!=='https:' || !hosts.some(h=>url.hostname===h||url.hostname.endsWith('.'+h)))continue;
  if(!box.querySelector('small')){let note=document.createElement('small');note.textContent='Liên kết tiếp thị. JR Automation có thể nhận hoa hồng khi bạn mua qua liên kết dưới đây.';box.append(note)}
  const a=document.createElement('a');a.textContent=name+(platform==='shopee'?' · Shopee ↗':' · Lazada ↗');a.href=url.href;a.target='_blank';a.rel='sponsored nofollow noopener';box.append(a);
 }
}
const q=$('#jr-query');
if(q){
 const tabs=Array.from(document.querySelectorAll('[data-filter]')),cards=Array.from(document.querySelectorAll('[data-topic]'));
 const fold=v=>v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[^a-z0-9]+/g,' ').trim();
 let key='';
 function show(){let n=0;const words=fold(q.value).split(' ');
 for(const card of cards){let hay=fold(card.textContent+' '+card.dataset.topic);card.hidden=!!(key&&!card.dataset.topic.split(' ').includes(key))||!words.every(w=>hay.includes(w));if(!card.hidden)n++}
 $('#jr-count').textContent=n+' bài';$('#jr-empty').hidden=!!n;
 tabs.forEach(b=>b.setAttribute('aria-pressed',String(key===b.dataset.filter)))}
 tabs.forEach(b=>b.addEventListener('click',()=>{key=b.dataset.filter;show()}));
 q.addEventListener('input',show);$('#jr-reset').addEventListener('click',()=>{q.value='';key='';show();q.focus()});show();
}
const ma=$('#jr-ma');if(ma){const update=()=>{const val=Number(ma.value),percent=(val-4)/16*100;$('#jr-reading').textContent=val.toLocaleString('vi-VN')+' mA';$('#jr-level').textContent=Number(percent.toFixed(2)).toLocaleString('vi-VN')+' %';$('#jr-fill').style.height=percent+'%';if($('#jr-meters'))$('#jr-meters').textContent=(percent/20).toLocaleString('vi-VN',{maximumFractionDigits:3})+' m'};ma.addEventListener('input',update);update()}
})();
