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

/* JR Navigation — dùng chung cho trang chủ, học viện, dịch vụ, khóa học, robot.
   Giữ các link HTML cũ làm dự phòng khi JavaScript bị tắt. */
(function () {
  'use strict';
  var list = document.querySelector('.header .nav__list');
  if (!list) return;
  var menu = list.closest('nav');
  var home = '/';
  var path = location.pathname.replace(/index\.html$/, '');
  var hash = location.hash;
  var plcPage = '/plc-hmi-do-an.html';
  // Hai dịch vụ dùng chung trang nhưng có đích riêng, tiện truy cập trực tiếp.
  if (path === plcPage) {
    Array.from(document.querySelectorAll('#nhan-lam h3')).forEach(function(h){
      var text = h.textContent.trim();
      if (text.indexOf('Chương trình PLC') === 0) h.id = 'lap-trinh-plc';
      if (text.indexOf('Giao diện HMI') === 0) h.id = 'thiet-ke-hmi';
    });
    if (hash === '#lap-trinh-plc' || hash === '#thiet-ke-hmi') {
      var destination = document.getElementById(hash.slice(1));
      if (destination) requestAnimationFrame(function(){
        destination.scrollIntoView({block:'start'});
      });
    }
  }
  var data = [
    {name:'Trang chủ', href:home},
    {name:'Dịch vụ', id:'dich-vu', paths:['/dich-vu.html','/lap-trinh-plc.html','/thiet-ke-hmi.html','/plc-hmi-do-an.html','/co-khi-do-an.html'], items:[
      ['Tổng quan dịch vụ','/dich-vu.html'],
      ['Lập trình PLC','/lap-trinh-plc.html'],
      ['Thiết kế HMI / SCADA','/thiet-ke-hmi.html'],
      ['Thiết kế cơ khí','/co-khi-do-an.html'],
      ['Gửi yêu cầu tư vấn','/lien-he.html']
    ]},
    {name:'Khóa học', id:'khoa-hoc', paths:['/khoa-hoc.html','/khoa-hoc-plc-co-ban.html','/khoa-hoc-plc-nang-cao.html','/khoa-hoc-plc-s7-1200.html','/khoa-hoc-ket-qua.html'], items:[
      ['Tổng quan khóa học','/khoa-hoc.html'],
      ['PLC Siemens cơ bản','/khoa-hoc-plc-co-ban.html'],
      ['PLC Siemens nâng cao','/khoa-hoc-plc-nang-cao.html']
    ]},
    {name:'Học viện', id:'hoc-vien', paths:['/hoc-vien.html','/plc-thuc-hanh.html','/cam-bien-hmi.html','/truyen-dong-do-an.html','/kien-thuc.html','/tai-lieu-thuc-hanh.html','/phong-thuc-hanh.html'], items:[
      ['Tổng quan học viện','/hoc-vien.html'],
      ['PLC thực hành','/plc-thuc-hanh.html'],
      ['HMI & cảm biến','/cam-bien-hmi.html'],
      ['Truyền động & đồ án','/truyen-dong-do-an.html'],
      ['Kho tài liệu PLC','/tai-lieu-thuc-hanh.html'],
      ['Phòng mô phỏng','/phong-thuc-hanh.html'],
      ['Kiến thức & video','/kien-thuc.html']
    ]},
    {name:'Thiết bị', href:'/thu-vien-thiet-bi.html'},
    {name:'Công cụ', href:'/cong-cu-ky-thuat.html'},
    {name:'Robot Vector & AI', id:'robot', paths:['/vector-store.html','/vector-server.html','/lap-trinh-ai.html'], items:[
      ['Cửa hàng Robot Vector','/vector-store.html'],
      ['Sửa chữa & máy chủ','/vector-server.html'],
      ['Lập trình AI','/lap-trinh-ai.html']
    ]},
    {name:'Liên hệ',href:'/lien-he.html',cta:true}
  ];
  var style = document.createElement('style');
  style.id = 'jr-unified-navigation-style';
  style.textContent = [
    '.header .nav__list.jr-unified{display:flex;align-items:center;gap:16px;list-style:none;margin:0}',
    '.header .jr-unified>li{position:relative;min-width:0}',
    '.header .jr-nav-trigger{appearance:none;border:0;border-bottom:2px solid transparent;background:none;color:#dbe6f4;font:inherit;font-size:.9rem;font-weight:600;line-height:1.2;cursor:pointer;white-space:nowrap;display:flex;gap:7px;align-items:center;padding:12px 0}',
    '.header .jr-nav-trigger:hover,.header .jr-nav-trigger[aria-expanded=true],.header .jr-nav-trigger.jr-current{color:#fff;border-bottom-color:#ffb624}',
    '.header .jr-nav-trigger:focus-visible,.header .jr-subnav a:focus-visible{outline:2px solid #ffb624;outline-offset:3px}',
    '.header .jr-chevron{width:6px;height:6px;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:rotate(45deg);margin-top:-3px;transition:transform .16s}',
    '.header .jr-nav-trigger[aria-expanded=true] .jr-chevron{transform:rotate(225deg);margin-top:3px}',
    '.header .jr-subnav[hidden]{display:none!important}',
    '.header .jr-subnav{position:absolute;z-index:80;top:100%;left:-14px;min-width:232px;max-width:min(320px,calc(100vw - 30px));padding:7px;background:#0d2138;border:1px solid #2e4661;border-radius:12px;box-shadow:0 16px 38px #0005;list-style:none;margin:0}',
    '.header .jr-unified .jr-nav-group:nth-last-child(2) .jr-subnav{left:auto;right:0}',
    '.header .jr-unified .jr-subnav>li{margin:0;padding:0;border:0}',
    '.header .jr-unified .jr-subnav a:not(.btn){display:block;padding:12px 13px;border:0;border-radius:7px;font-size:.9rem;line-height:1.35;text-decoration:none;color:#e4edf8;white-space:normal}',
    '.header .jr-unified .jr-subnav a:hover,.header .jr-unified .jr-subnav a[aria-current=page],.header .jr-unified .jr-subnav a[aria-current=location]{background:#193955;color:#ffbd3c}',
    '.header .jr-unified>li>a:not(.btn){white-space:nowrap}',
    '#lap-trinh-plc,#thiet-ke-hmi,#lo-trinh,#lo-trinh-nang-cao{scroll-margin-top:110px}',
    '@media(max-width:1270px){.header .nav__list.jr-unified{gap:10px}.header .jr-nav-trigger{font-size:.86rem}}',
    '@media(max-width:1180px){.header .nav.open{max-height:calc(100dvh - 74px);overflow-y:auto;overscroll-behavior:contain}.header .nav__list.jr-unified{flex-direction:column;align-items:stretch;gap:0}.header .jr-nav-trigger{width:100%;justify-content:space-between;font-size:1.05rem;padding:14px 0;border:0}.header .jr-nav-trigger.jr-current{color:#ffbd3c}.header .jr-subnav{position:static;max-width:none;min-width:0;box-shadow:none;margin:0 0 8px;padding:5px;border-radius:8px}.header .jr-unified .jr-subnav a:not(.btn){font-size:.95rem;padding:12px 15px}.header .jr-unified>.jr-nav-group{padding:0}.header .jr-unified>li:last-child{padding-top:16px}}',
    '@media(prefers-reduced-motion:reduce){.header .jr-chevron{transition:none}}'
  ].join('\n');
  document.head.appendChild(style);
  var groups = [];
  var hoverQuery = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1181px)');
  function close(except) {
    groups.forEach(function(g){
      if (g === except) return;
      clearTimeout(g.leaveTimer);
      g.button.setAttribute('aria-expanded','false');
      g.panel.hidden = true;
    });
  }
  function activate(g) {
    var open = g.button.getAttribute('aria-expanded') !== 'true';
    close(g);
    g.button.setAttribute('aria-expanded',String(open));
    g.panel.hidden = !open;
  }
  function link(label, href, cta) {
    var a = document.createElement('a');
    a.href = href;
    a.textContent = label;
    if (cta) a.className = 'btn btn--amber btn--sm';
    return a;
  }
  list.replaceChildren();
  list.classList.add('jr-unified');
  data.forEach(function(entry){
    var li = document.createElement('li');
    if (!entry.items) {
      li.appendChild(link(entry.name, entry.href, entry.cta));
    } else {
      li.className = 'jr-nav-group';
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'jr-nav-trigger';
      button.textContent = entry.name;
      button.setAttribute('aria-expanded','false');
      button.setAttribute('aria-controls','jr-nav-'+entry.id);
      var arrow = document.createElement('span');
      arrow.className = 'jr-chevron';
      arrow.setAttribute('aria-hidden','true');
      button.appendChild(arrow);
      var panel = document.createElement('ul');
      panel.className = 'jr-subnav';
      panel.id = 'jr-nav-'+entry.id;
      panel.hidden = true;
      entry.items.forEach(function(item){
        var sub = document.createElement('li');
        sub.appendChild(link(item[0],item[1]));
        panel.appendChild(sub);
      });
      li.append(button,panel);
      var group = {button:button,panel:panel,entry:entry};
      groups.push(group);
      // Mouse: mở ngay khi rê, có khoảng đệm khi di chuyển sang menu con.
      li.addEventListener('pointerenter',function(e){
        if(!hoverQuery.matches || e.pointerType !== 'mouse')return;
        clearTimeout(group.leaveTimer);
        if(panel.hidden)activate(group);
      });
      li.addEventListener('pointerleave',function(e){
        if(!hoverQuery.matches || e.pointerType !== 'mouse')return;
        clearTimeout(group.leaveTimer);
        group.leaveTimer=setTimeout(function(){
          if(!li.matches(':hover') && !panel.contains(document.activeElement)){
            button.setAttribute('aria-expanded','false');
            panel.hidden=true;
          }
        },160);
      });
      // Touch và bàn phím tiếp tục bấm mở/đóng như trước.
      button.addEventListener('click',function(e){
        clearTimeout(group.leaveTimer);
        if(hoverQuery.matches && e.detail>0 && !panel.hidden)return;
        activate(group);
      });
      button.addEventListener('keydown',function(e){
        if(e.key === 'ArrowDown'){
          e.preventDefault();
          if(panel.hidden) activate(group);
          panel.querySelector('a').focus();
        }
      });
      panel.addEventListener('click',function(e){if(e.target.closest('a')) close()});
    }
    list.appendChild(li);
  });
  function current() {
    var h=location.hash;
    var all=Array.from(list.querySelectorAll('a'));
    all.forEach(function(a){a.removeAttribute('aria-current')});
    var exact=all.find(function(a){return a.pathname===path && a.hash===h});
    if(!exact && path===plcPage) exact=all.find(function(a){return a.pathname===(h==='#thiet-ke-hmi'?'/thiet-ke-hmi.html':'/lap-trinh-plc.html')});
    if(exact) exact.setAttribute('aria-current',h?'location':'page');
    groups.forEach(function(g){
      var on=g.entry.paths.includes(path) || (g.entry.id==='hoc-vien' && /^\/(bai-|do-an-|de-tai-)/.test(path)) || Array.from(g.panel.querySelectorAll('a')).some(function(a){return a.pathname===path && a.hash===h});
      g.button.classList.toggle('jr-current',on);
    });
  }
  current();
  window.addEventListener('hashchange',current);
  document.addEventListener('click',function(e){if(!list.contains(e.target))close()});
  document.addEventListener('keydown',function(e){
    if(e.key!=='Escape')return;
    var active=groups.find(function(g){return !g.panel.hidden});
    if(active){close(); if(menu && getComputedStyle(menu).display!=='none')active.button.focus();}
  });
  var toggle=document.querySelector('.nav__toggle');
  if(toggle)toggle.addEventListener('click',function(){if(!menu.classList.contains('open'))close()});
})();

/* JR 2027 shared visual theme; no changes to forms or payment. */
(function () {
  'use strict';
  if (!document.querySelector('header.header')) return;
  document.documentElement.classList.add('jr-2027');
  if (document.querySelector('link[href*="jr-design-2027.css"]')) return;
  var link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = '/jr-design-2027.css?v=3';
  link.setAttribute('blocking', 'render');
  document.head.appendChild(link);
})();
