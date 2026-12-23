// JR Automation. Mỗi mã bài có hai ô dành cho URL tiếp thị do sàn cấp. Để trống nếu chưa được duyệt.
// Chỉ dùng liên kết công khai, không lưu khóa, cookie hay thông tin đăng nhập.
const jrOffers = {
  siemens: {shopee:'', lazada:''},
  mitsubishi: {shopee:'', lazada:''},
  omron: {shopee:'', lazada:''},
  rockwell: {shopee:'', lazada:''},
  'kiem-thu': {shopee:'', lazada:''},
  'cam-bien': {shopee:'', lazada:''},
  hmi: {shopee:'', lazada:''},
  'bang-tai': {shopee:'', lazada:''},
  'bien-tan': {shopee:'', lazada:''},
  servo: {shopee:'', lazada:''},
  'bao-ve': {shopee:'', lazada:''}
};
(function(){
'use strict';
const $ = s=>document.querySelector(s);
for (const box of document.querySelectorAll('[data-kit]')) {
 const offers=jrOffers[box.dataset.kit]; if(!offers)continue;
 for(const [platform,link] of Object.entries(offers)){
  if(!link)continue;
  let url;try{url=new URL(link)}catch{continue}
  const hosts=platform==='shopee'?['shopee.vn','shope.ee','shp.ee']:['lazada.vn','lazada.com','lzd.co'];
  if(url.protocol!=='https:' || !hosts.some(h=>url.hostname===h||url.hostname.endsWith('.'+h)))continue;
  if(!box.querySelector('small')){let note=document.createElement('small');note.textContent='Liên kết tiếp thị. JR Automation có thể nhận hoa hồng khi bạn mua qua liên kết dưới đây.';box.append(note)}
  const a=document.createElement('a');a.textContent=platform==='shopee'?'Xem trên Shopee ↗':'Xem trên Lazada ↗';a.href=url.href;a.target='_blank';a.rel='sponsored nofollow noopener';box.append(a);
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
