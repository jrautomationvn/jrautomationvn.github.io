/* Procedural 3D industrial cell. No external dependencies or live machine control.
   The renderer transforms 3D vertices to camera space and draws depth-sorted faces.
   All signals are illustrative; the pause button and visibility checks stop animation. */
(() => {
  'use strict';
  const canvas = document.querySelector('#jr-twin-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const root = canvas.closest('.jr-twin-panel');
  const button = root.querySelector('.jr-twin-switch');
  const state = root.querySelector('[data-twin-state]');
  const sensor = root.querySelector('[data-twin-sensor]');
  const robot = root.querySelector('[data-twin-robot]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduced.matches, visible = true, raf = 0, time = 0, last = 0;
  let width = 0, height = 0, dpr = 1;
  const normalize = v => { const n=Math.hypot(...v)||1;return v.map(x=>x/n); };
  const add=(a,b)=>a.map((x,i)=>x+b[i]);
  const sub=(a,b)=>a.map((x,i)=>x-b[i]);
  const mul=(a,k)=>a.map(x=>x*k);
  const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const easing=t=>(t=clamp(t,0,1),t*t*(3-2*t));
  const light=normalize([-0.5,0.85,0.65]);
  const view=normalize([8,6.5,10]);
  const right=normalize([view[2],0,-view[0]]);
  const up=normalize(cross(view,right));
  const center=[0.0,1.1,0.15];
  const faces=[];
  const shades=new Map();
  function color(hex,light){
    const key=hex+':'+Math.round(light*40);
    if(shades.has(key))return shades.get(key);
    const value=parseInt(hex.replace('#',''),16);
    const rgb=[value>>16&255,value>>8&255,value&255].map(c=>clamp(Math.round(c*light),0,255));
    const out='rgb('+rgb.join(',')+')';shades.set(key,out);return out;
  }
  function project(p){
    const q=sub(p,center), scale=Math.min(width/12.5,height/7.2);
    const z=dot(q,view), perspective=1/(1-z*.018);
    return [width*.5+dot(q,right)*scale*perspective,height*.52-dot(q,up)*scale*perspective,z];
  }
  function poly(points,base,stroke=true){
    let n=normalize(cross(sub(points[1],points[0]),sub(points[2],points[0])));
    if(dot(n,view)<0)return;
    const depth=points.reduce((s,p)=>s+dot(p,view),0)/points.length;
    const lum=.69+.40*Math.max(0,dot(n,light));
    faces.push({points,depth,fill:color(base,lum),stroke});
  }
  function box(center,size,base,axes=[[1,0,0],[0,1,0],[0,0,1]]){
    const h=size.map(x=>x/2);
    const points=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]
      .map(v=>v.reduce((p,s,i)=>add(p,mul(axes[i],s*h[i])),center));
    [[0,3,2,1],[4,5,6,7],[0,1,5,4],[3,7,6,2],[0,4,7,3],[1,2,6,5]].forEach(f=>poly(f.map(i=>points[i]),base));
  }
  function beam(a,b,w,d,c){
    const y=normalize(sub(b,a)), x=normalize(cross(y,Math.abs(y[2])>.87?[1,0,0]:[0,0,1])), z=cross(x,y);
    box(mix(a,b,.5),[w,Math.hypot(...sub(b,a)),d],c,[x,y,z]);
  }
  function cylinder(c,r,h,col,axis=[0,1,0],steps=14){
    const y=normalize(axis), x=normalize(cross(y,Math.abs(y[2])>.87?[1,0,0]:[0,0,1])), z=cross(x,y);
    const ring=(sign)=>Array.from({length:steps},(_,i)=>{
      const a=i*Math.PI*2/steps;return add(add(c,mul(y,h/2*sign)),add(mul(x,r*Math.cos(a)),mul(z,r*Math.sin(a))));
    });
    const lo=ring(-1),hi=ring(1);
    for(let i=0;i<steps;i++){let j=(i+1)%steps;poly([lo[i],hi[i],hi[j],lo[j]],col,false);}
    poly(hi.slice().reverse(),col,false);poly(lo,col,false);
  }
  function line(a,b,f='#416d8680',w=1){
    const p=project(a),q=project(b);
    ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.strokeStyle=f;ctx.lineWidth=w;ctx.stroke();
  }
  function draw(t){
    if(!width||!height)return;
    ctx.clearRect(0,0,width,height);
    const g=ctx.createRadialGradient(width*.62,height*.42,0,width*.55,height*.47,width*.56);
    g.addColorStop(0,'#20455b');g.addColorStop(.62,'#102d43');g.addColorStop(1,'#091b2e');
    ctx.fillStyle=g;ctx.fillRect(0,0,width,height);
    for(let i=-7;i<=7;i++){line([i,-.03,-5],[i,-.03,5],'#53809b3d');line([-7,-.03,i],[7,-.03,i],'#53809b3d');}
    faces.length=0;
    // Equipment platform, conveyor and adjustable supports.
    box([0,.04,0],[10.5,.12,5.5],'#1a3547');
    box([0,.12,0],[10.1,.12,5.1],'#29485c');
    for (const x of [-4.6,-1.6,1.6,4.5]){
      for(const z of [-.86,.86]){
        box([x,.20,z],[.48,.12,.50],'#526b79');
        box([x,.62,z],[.22,.76,.23],'#8fa8b3');
        box([x,.96,z],[.38,.11,.35],'#647f90');
      }
      box([x,.43,0],[.17,.15,1.75],'#7692a1');
    }
    box([0,1.0,0],[9.9,.20,1.8],'#728e9d');
    box([0,1.14,0],[9.64,.14,1.54],'#263747');
    for(const z of [-.89,.89])box([0,1.24,z],[9.9,.13,.12],'#b1c8ce');
    for(let i=0;i<32;i++){
      const x=-4.7+((i*.31+t*.72)%9.4);
      box([x,1.225,0],[.025,.015,1.50],'#638391');
    }
    // Drive motor and shaft.
    cylinder([4.7,1.01,1.04],.27,.52,'#3a94b4',[0,0,1]);
    cylinder([4.7,1.01,1.36],.18,.14,'#789ba4',[0,0,1]);
    box([4.7,.73,1.13],[.56,.14,.53],'#385a6a');
    // Vision station and photoelectric sensor (illustrative).
    for(const z of [-1.15,1.15])box([-1.8,1.94,z],[.16,1.68,.16],'#a5bcc5');
    box([-1.8,2.77,0],[.23,.17,2.48],'#a5bcc5');
    box([-1.8,2.60,0],[.52,.26,.54],'#314d62');
    box([-1.8,2.43,0],[.20,.12,.20],'#51d7ef');
    box([-1.0,1.48,.92],[.19,.29,.22],'#276aa0');
    box([-1.0,1.48,-.92],[.19,.29,.22],'#276aa0');
    // PLC cabinet with door and status lamps.
    box([-4.0,1.35,-1.95],[1.35,2.42,.71],'#7b9aab');
    box([-4.0,1.39,-1.55],[1.16,2.17,.11],'#b0c5cf');
    box([-4.0,1.86,-1.48],[.80,.48,.08],'#152d49');
    box([-4.0,1.86,-1.43],[.68,.36,.025],'#25a3cc');
    box([-4.45,1.31,-1.47],[.08,.35,.08],'#2a3c4b');
    for(let n=0;n<3;n++)cylinder([-4.27+n*.27,1.13,-1.43],.055,.07,n===0?'#60d7ab':n===1?'#f8bb55':'#426078',[0,0,1],10);
    cylinder([-4.0,2.73,-1.95],.08,.33,'#70889a');
    cylinder([-4.0,2.94,-1.95],.14,.16,'#33d0a1');
    // Cartons travel through the vision station. The robot's cycle is separate
    // from real-world safety or control logic; all values are visualization only.
    for(let n=0;n<4;n++){
      let x=-4.65+((t*.72+n*2.35)%9.3);
      box([x,1.53,0],[.62,.59,.58],n===2?'#d3a454':'#ddb376');
      box([x,1.834,0],[.14,.012,.58],'#f4d9a4');
      box([x+.157,1.57,.294],[.18,.16,.012],'#e5e9e5');
    }
    // Robot pedestal, shoulder, articulated links and gripper. Smooth pick/place cycle.
    const cycle=(t%7)/7;
    const pick=[1.75,1.94,.02], place=[3.25,1.22,2.02];
    const liftPick=[1.75,3.08,.02], liftPlace=[3.25,3.08,2.02];
    let tip;
    if(cycle<.18)tip=mix(liftPick,pick,easing(cycle/.18));
    else if(cycle<.36)tip=mix(pick,liftPick,easing((cycle-.18)/.18));
    else if(cycle<.60)tip=mix(liftPick,liftPlace,easing((cycle-.36)/.24));
    else if(cycle<.75)tip=mix(liftPlace,place,easing((cycle-.60)/.15));
    else if(cycle<.87)tip=mix(place,liftPlace,easing((cycle-.75)/.12));
    else tip=mix(liftPlace,liftPick,easing((cycle-.87)/.13));
    const base=[1.2,.30,-1.85], shoulder=[1.2,1.55,-1.85];
    const elbow=[.98+(tip[0]-1.2)*.48,3.46,-1.55+(tip[2]+1.85)*.36];
    const wrist=[tip[0],tip[1]+.38,tip[2]];
    cylinder(base,.72,.23,'#879fac');
    cylinder([1.2,.63,-1.85],.49,.48,'#c3d6df');
    cylinder([1.2,1.00,-1.85],.46,.3,'#ebae30');
    box([1.2,1.27,-1.85],[.64,.55,.68],'#ebae30');
    cylinder(shoulder,.38,.53,'#ffbf39',[1,0,0]);
    beam(shoulder,elbow,.45,.48,'#ffb62f');
    cylinder(elbow,.31,.55,'#e69b26',[1,0,0]);
    beam(elbow,wrist,.35,.37,'#ffb62f');
    cylinder(wrist,.22,.35,'#9eafb7',[1,0,0]);
    beam(wrist,tip,.19,.19,'#8fa6b1');
    box(tip,[.38,.13,.34],'#394e60');
    for(const side of [-1,1])box([tip[0]+side*.16,tip[1]-.18,tip[2]],[.07,.29,.31],'#b9d0da');
    // Output pallet and stack.
    box([3.4,.28,2.0],[1.65,.15,1.45],'#997b54');
    for(const z of [1.45,2.0,2.55])box([3.4,.40,z],[1.65,.15,.15],'#c79c64');
    box([3.68,.76,2.0],[.63,.60,.60],'#d7ae72');
    box([2.93,.76,2.0],[.63,.60,.60],'#e2b87d');
    if(cycle>.17&&cycle<.75){
      box([tip[0],tip[1]-.40,tip[2]],[.55,.50,.55],'#e1b575');
      box([tip[0],tip[1]-.144,tip[2]],[.14,.012,.55],'#f1d6a0');
    }
    faces.sort((a,b)=>a.depth-b.depth);
    for(const f of faces){
      const pts=f.points.map(project);
      ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(const p of pts.slice(1))ctx.lineTo(p[0],p[1]);ctx.closePath();
      ctx.fillStyle=f.fill;ctx.fill();
      if(f.stroke){ctx.strokeStyle='#06152255';ctx.lineWidth=.65;ctx.stroke();}
    }
    const on=((t*.72+4.4)%2.35)<.5;
    if(on){line([-1,1.48,.79],[-1,1.48,-.79],'#6af1ca',2.3);}
    // Labels link the scene to its educational purpose rather than fictitious live data.
    ctx.font='600 '+Math.max(10,Math.round(width*.021))+'px system-ui,sans-serif';
    function tag(p,txt,dx,dy){
      const q=project(p);let x=q[0]+dx,y=q[1]+dy;const tw=ctx.measureText(txt).width+18;
      x=clamp(x,6,width-tw-6);y=clamp(y,21,height-8);
      ctx.beginPath();ctx.moveTo(q[0],q[1]);ctx.lineTo(x+tw/2,y-6);ctx.strokeStyle='#80c8e88f';ctx.lineWidth=.9;ctx.stroke();
      ctx.fillStyle='#0a2034e8';ctx.fillRect(x,y-17,tw,24);ctx.strokeStyle='#6bacd371';ctx.strokeRect(x,y-17,tw,24);
      ctx.fillStyle='#e0f4fd';ctx.fillText(txt,x+9,y);
    }
    tag([-4,2.6,-1.95],'PLC / HMI',-65,-24);
    tag([-1.8,2.77,0],'AI VISION',-30,-28);
    tag(elbow,'ROBOT',23,-26);
    tag([2.9,1.1,.8],'BĂNG TẢI',14,28);
    if(sensor) sensor.textContent=on?'I0.0 = 1':'I0.0 = 0';
    if(robot) robot.textContent=cycle<.18?'Tiếp cận':cycle<.36?'Gắp hộp':cycle<.75?'Chuyển hộp':'Trở về';
  }
  function sync(){
    button.textContent=paused?'Tiếp tục':'Tạm dừng';
    button.setAttribute('aria-pressed',String(paused));
    state.textContent=paused?'PAUSE':'RUN';
    root.querySelector('.jr-twin-dot').style.background=paused?'#e8af57':'#40d4b1';
  }
  function frame(now){
    raf=0;if(paused||!visible||document.hidden)return;
    time+=last?Math.min((now-last)/1000,.045):0;last=now; draw(time);raf=requestAnimationFrame(frame);
  }
  function start(){
    if(raf||paused||!visible||document.hidden)return;
    last=0;raf=requestAnimationFrame(frame);
  }
  function stop(){if(raf)cancelAnimationFrame(raf);raf=0;last=0;}
  function resize(){
    const r=canvas.getBoundingClientRect();if(r.width<2||r.height<2)return;
    width=r.width;height=r.height;dpr=Math.min(devicePixelRatio||1,1.75);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);draw(time);
  }
  button.addEventListener('click',()=>{paused=!paused;sync();paused?stop():start();});
  document.addEventListener('visibilitychange',()=>document.hidden?stop():start());
  reduced.addEventListener?.('change',e=>{if(e.matches){paused=true;sync();stop();}});
  if('ResizeObserver'in window)new ResizeObserver(resize).observe(canvas);else addEventListener('resize',resize);
  if('IntersectionObserver'in window)new IntersectionObserver(([e])=>{visible=e.isIntersecting;visible?start():stop();},{threshold:.025}).observe(root);
  resize();sync();start();
})();
