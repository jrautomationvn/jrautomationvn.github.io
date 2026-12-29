/* Jr. Automation — main.js
   1) Menu điện thoại
   2) Chọn sẵn dịch vụ / gói trong form
*/
(function () {
  'use strict';

  /* ---------- Menu ---------- */
  var toggle = document.querySelector('.nav__toggle');
  var menu = document.getElementById('menu');
  if (toggle && menu) {
    var setMenu = function (open) {
      menu.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu');
    };
    toggle.addEventListener('click', function () { setMenu(!menu.classList.contains('open')); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  }

  /* ---------- Form liên hệ: chọn sẵn dịch vụ theo ?dv= ---------- */
  var sel = document.querySelector('select[data-preselect]');
  if (sel) {
    var dv = new URLSearchParams(window.location.search).get('dv');
    if (dv) {
      for (var i = 0; i < sel.options.length; i++) {
        if (sel.options[i].getAttribute('data-key') === dv) { sel.selectedIndex = i; break; }
      }
    }
  }

  /* ---------- Nút "Chọn gói": tích sẵn lựa chọn trong form bên dưới ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-pick]') : null;
    if (!b) return;
    var want = b.getAttribute('data-pick');
    var radios = document.querySelectorAll('input[type="radio"]');
    for (var k = 0; k < radios.length; k++) {
      if (radios[k].value === want) { radios[k].checked = true; break; }
    }
  });
})();

/* Video có nhạc nền: phát video này thì dừng video khác cho khỏi chồng tiếng */
document.addEventListener('play', function (e) {
  var v = e.target;
  if (!v || v.tagName !== 'VIDEO') return;
  var all = document.querySelectorAll('video');
  for (var i = 0; i < all.length; i++) {
    if (all[i] !== v && !all[i].paused) all[i].pause();
  }
}, true);

/* Điều hướng nền tảng học tập trên mọi trang, giữ menu cũ và không nhân đôi link. */
(function () {
  'use strict';
  var list=document.querySelector('.header .nav__list');
  if(!list)return;
  var links=Array.from(list.querySelectorAll('a'));
  var near=links.find(function(a){return a.getAttribute('href')&&a.getAttribute('href').includes('#thu-vien')});
  var before=(near&&near.closest('li'))?near.closest('li').nextElementSibling:list.firstElementChild;
  [['#thiet-bi','Thiết bị'],['#cong-cu','Công cụ']].forEach(function(entry){
    if(links.some(function(a){return a.hash===entry[0]}))return;
    var item=document.createElement('li'), link=document.createElement('a');
    link.href='/'+entry[0]; link.textContent=entry[1];item.appendChild(link);
    list.insertBefore(item,before);
  });
})();
