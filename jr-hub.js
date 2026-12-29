"use strict";
(() => {
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const toggle=$(".hub-toggle"), menu=$("#hub-menu");
if(toggle&&menu) toggle.addEventListener("click",()=>{const open=menu.classList.toggle("open");toggle.setAttribute("aria-expanded",String(open))});
const search=$("#device-search"), cards=$$(".hub-device"); let category="all";
if(search){
 const norm=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d");
 const filter=()=>{let count=0;for(const c of cards){const match=(category==="all"||c.dataset.category===category)&&norm(c.textContent).includes(norm(search.value.trim()));c.hidden=!match;if(match)count++}$("#device-count").textContent=count+" thiết bị";$("#device-empty").hidden=count!==0};
 search.addEventListener("input",filter);
 $$("[data-device-filter]").forEach(b=>b.addEventListener("click",()=>{category=b.dataset.deviceFilter;$$("[data-device-filter]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));filter()}));
}
const fmt=(x,max=2)=>new Intl.NumberFormat("vi-VN",{maximumFractionDigits:max}).format(x);
const funcs={
 analog:v=>{const pc=(v.i-4)/16;return [fmt(v.low+pc*(v.high-v.low),4),fmt(pc*100)+"% thang đo"]},
 step:v=>{const ppm=v.steps*v.micro/v.lead;return [fmt(Math.round(ppm*v.travel),0)+" xung",fmt(ppm,4)+" xung/mm · "+fmt(ppm*v.speed)+" Hz"]},
 belt:v=>[fmt(Math.PI*v.dia/1000*v.rpm/v.ratio)+" m/phút","Tốc độ tang: "+fmt(v.rpm/v.ratio)+" rpm"],
 motor:v=>[fmt(v.kw*1000/(Math.sqrt(3)*v.u*v.pf*v.eta/100))+" A","Dòng ước tính khi tải đủ công suất, kiểm tra nhãn động cơ."],
 cylinder:v=>{if(v.rod>=v.bore)throw Error("Đường kính cần phải nhỏ hơn piston.");const a=Math.PI/4*v.bar*.1;return [fmt(a*v.bore*v.bore)+" N đẩy",fmt(a*(v.bore*v.bore-v.rod*v.rod))+" N kéo"]},
 rpm:v=>{if(v.poles%2)throw Error("Số cực phải chẵn.");const ns=120*v.hz/v.poles;return [fmt(ns*(1-v.slip/100))+" rpm","Tốc độ đồng bộ: "+fmt(ns)+" rpm"]}
};
$$("[data-calculator]").forEach(c=>{const inputs=$$("input",c), out=$("output",c), detail=$("[data-detail]",c);const run=()=>{try{const v={};inputs.forEach(i=>{if(!i.validity.valid||!Number.isFinite(i.valueAsNumber))throw Error("Vui lòng nhập thông số hợp lệ trong phạm vi.");v[i.name]=i.valueAsNumber});const [a,b]=funcs[c.dataset.calculator](v);out.textContent=a;detail.textContent=b}catch(e){out.textContent="—";detail.textContent=e.message}};inputs.forEach(i=>i.addEventListener("input",run));run()});
$$(".hub-lab").forEach(lab=>{
 const sort=lab.dataset.machine==="sort", q=s=>$(s,lab), all=s=>$$(s,lab);
 let step=0,count=0,progress=0,kind="OK",timer=null,reason="";
 const stages=sort?["WAIT","MOVE","DETECT","SORT","DONE"]:["WAIT","POSITION","FILL","CAP","EXIT"];
 const messages=sort?["Chờ sản phẩm tiếp theo.","Băng tải đưa sản phẩm vào trạm.","Đọc cảm biến và phân loại sản phẩm.","Phân loại theo kết quả OK/NG.","Sản phẩm đã qua trạm; bộ đếm tăng một lần."]:["Chờ chai tại đầu vào.","Đưa chai đến vị trí chiết.","Đang chiết theo từng bước.","Đã đủ mức; thực hiện đóng nắp.","Chai ra khỏi trạm; bộ đếm tăng một lần."];
 const fault=q("[data-fault]"), present=q("[data-present]"), machine=q(".hub-machine");
 function pause(){if(timer!==null){clearInterval(timer);timer=null}}
 function bit(key,x){const b=q('[data-bit="'+key+'"]');if(b){b.textContent=x?"1":"0";b.classList.toggle("on",!!x)}}
 function check(){
   if(step===90)return true;
   if(sort&&fault.checked){reason="Lỗi cảm biến: ngắt lệnh băng tải và xi lanh.";step=90;pause();return true}
   if(!sort&&!present.checked&&step>=1&&step<=3){reason="Mất chai: đóng van ngay; cần khắc phục và reset.";step=90;pause();return true}
   return false
 }
 function render(){
   const error=step===90, moving=!error&&(sort?[1,4].includes(step):[1,4].includes(step));
   machine.dataset.motion=String(moving);
   all("[data-step]").forEach(e=>e.classList.toggle("active",Number(e.dataset.step)===step));
   q("[data-count]").textContent=count;
   const status=q("[data-status]");status.textContent=error?"FAULT":(timer!==null?"Đang chạy · ":"Tạm dừng · ")+stages[step];status.classList.toggle("fault",error);
   q("[data-message]").textContent=error?reason:(!sort&&step===0&&!present.checked?"Chưa có chai: van không mở.":messages[step]);
   q('[data-action="start"]').disabled=error||timer!==null;
   q('[data-action="step"]').disabled=error||timer!==null;
   q('[data-action="pause"]').disabled=timer===null;
   if(sort){
     const sense=!error&&step===2, push=!error&&step===3&&kind==="NG", reject=!error&&[2,3].includes(step)&&kind==="NG";
     bit("I0.2",sense);bit("I0.3",reject);bit("Q0.0",moving);bit("Q0.1",push);
     q("[data-sensor]").dataset.on=String(sense);q("[data-pusher]").dataset.on=String(push);
     const o=q("[data-object]");o.dataset.type=kind.toLowerCase();o.textContent=kind;o.style.left=([9,32,52,71,90][step]??52)+"%";o.style.top=push?"43%":"calc(65% - 39px)";o.style.visibility=error?"hidden":"visible";
   }else{
     const valve=!error&&step===2&&present.checked&&progress<100;
     bit("I0.0",present.checked);bit("Q0.0",moving);bit("Q0.1",valve);bit("Q0.2",!error&&step===3);
     const b=q("[data-bottle]");b.style.visibility=present.checked&&!error?"visible":"hidden";b.style.left=([10,50,50,72,90][step]??50)+"%";b.dataset.capped=String(step===3||step===4);q("[data-liquid]").style.height=progress+"%";q("[data-stream]").dataset.on=String(valve);
   }
 }
 function advance(){
   if(check()){render();return}
   if(sort){if(step===0){kind=q("[data-product]").value;step=1}else if(step===4)step=0;else {step++;if(step===4)count++}}
   else{if(step===0){if(present.checked){progress=0;step=1}}else if(step===2){progress=Math.min(100,progress+25);if(progress===100)step=3}else if(step===4){step=0;progress=0}else{step++;if(step===4)count++}}
   render()
 }
 all("[data-action]").forEach(b=>b.addEventListener("click",()=>{
 const a=b.dataset.action;
 if(a==="start"&&timer===null){if(!check()){timer=setInterval(advance,850);advance()}else render()}
 if(a==="pause"){pause();render()}
 if(a==="step"&&timer===null)advance();
 if(a==="reset"){pause();if(sort&&fault.checked){reason="Xóa lỗi cảm biến trước khi reset.";step=90}else if(!sort&&step===90&&!present.checked){reason="Khôi phục điều kiện có chai rồi reset."}else{step=0;count=0;progress=0;kind="OK";reason=""}render()}
 }));
 [fault,present].filter(Boolean).forEach(e=>e.addEventListener("change",()=>{check();render()}));
 document.addEventListener("visibilitychange",()=>{if(document.hidden&&timer!==null){pause();render()}});
 render()
});
})();
