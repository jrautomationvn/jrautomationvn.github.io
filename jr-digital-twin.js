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
  let view,right,up;
  const presets=[.55,.12,-.48];
  let preset=0, aim=presets[0], yaw=reduced.matches?aim:.12, pointer=null, startX, startYaw, hover=0;
  const changeView=root.querySelector('.jr-view');
  function renderView(){
    if (reduced.matches || paused){yaw=aim;draw(time);}
  }
  changeView?.addEventListener('click',()=>{
    preset=(preset+1)%presets.length;aim=presets[preset];hover=0;renderView();
  });
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||pointer!==null)return;
    startX=e.clientX;startYaw=yaw;pointer=e.pointerId;canvas.setPointerCapture(pointer);hover=0;
  });
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId===pointer){
      aim=clamp(startYaw+(startX-e.clientX)*2/width,-.60,.83);renderView();
    } else if(e.pointerType==='mouse'&&!paused&&!reduced.matches){
      hover=clamp((e.offsetX/width-.5)*.24,-.12,.12);
    }
  });
  canvas.addEventListener('lostpointercapture',()=>{pointer=null;});
  canvas.addEventListener('pointerleave',()=>{hover=0;});
  const center=[0.0,1.28,0.10];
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
    const q=sub(p,center), scale=Math.min(width/12.35,height/7.9);
    const z=dot(q,view), perspective=1/(1-z*.018);
    return [width*.5+dot(q,right)*scale*perspective,height*.55-dot(q,up)*scale*perspective,z];
  }
  function poly(points,base,stroke=true){
    let n=normalize(cross(sub(points[1],points[0]),sub(points[2],points[0])));
    if(dot(n,view)<0)return;
    const depth=points.reduce((s,p)=>s+dot(p,view),0)/points.length;
    const lum=.68+.46*Math.max(0,dot(n,light));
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
    const swing=reduced.matches||paused?0:hover;
    yaw+=(aim+swing-yaw)*.095;
    const elevation=.44+.075*(1-Math.abs(yaw));
    view=normalize([Math.sin(yaw),Math.tan(elevation),Math.cos(yaw)]);
    right=normalize([view[2],0,-view[0]]);up=normalize(cross(view,right));
    const g=ctx.createRadialGradient(width*.55,height*.5,0,width*.55,height*.5,width*.54);
    g.addColorStop(0,'#229ec940');g.addColorStop(.68,'#1994c51a');g.addColorStop(1,'#109dd100');
    ctx.fillStyle=g;ctx.fillRect(0,0,width,height);
    for(let i=-6;i<=6;i++){
      line([i,-.03,-3],[i,-.03,3],'#67ceef24');
      if(Math.abs(i)<=3)line([-6,-.03,i],[6,-.03,i],'#67ceef24');
    }
    const cycle=(t%6)/6;
    const travel=easing(clamp((cycle-.24)/.72,0,1));
    const belt=(Math.floor(t/6)+travel)*2.2;
    const on=Math.abs(-.45+travel*2.2+1)<.31||Math.abs(-2.65+travel*2.2+1)<.31;
    function paint(){
      faces.sort((a,b)=>a.depth-b.depth);
      for(const f of faces){
        const pts=f.points.map(project);
        ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(const p of pts.slice(1))ctx.lineTo(p[0],p[1]);ctx.closePath();
        ctx.fillStyle=f.fill;ctx.fill();
        if(f.stroke){ctx.strokeStyle='#04172755';ctx.lineWidth=.65;ctx.stroke();}
      }
      faces.length=0;
    }
    faces.length=0;
    // Equipment platform, conveyor and adjustable supports.
    box([0,.04,0],[10.5,.12,5.5],'#229bca');paint();
    box([0,.12,0],[10.38,.12,5.38],'#29485c');paint();
    for(let i=-5;i<=5;i++)line([i,.183,-2.65],[i,.183,2.65],'#76a0ae36');
    for(let i=-2;i<=2;i++)line([-5.18,.183,i],[5.18,.183,i],'#76a0ae36');
    for(const x of [-4.9,4.9])for(const z of [-2.45,2.45])cylinder([x,.19,z],.075,.014,'#adc6d3');
    for(let i=0;i<8;i++)box([-4.75+i*.29,.19,2.37],[.16,.016,.22],'#edac37');
    paint();
    for (const x of [-4.6,-1.6,1.6,4.5]){
      for(const z of [-.86,.86]){
        box([x,.20,z],[.48,.12,.50],'#526b79');
        box([x,.62,z],[.22,.76,.23],'#8fa8b3');
        box([x,.96,z],[.38,.11,.35],'#647f90');
      }
      box([x,.43,0],[.17,.15,1.75],'#7692a1');
    }
    paint();box([0,1.0,0],[9.9,.20,1.8],'#728e9d');
    paint();box([0,1.14,0],[9.64,.14,1.54],'#263747');
    paint();for(const z of [-.89,.89])box([0,1.24,z],[9.9,.13,.12],'#b1c8ce');
    for(let i=0;i<32;i++){
      const x=-4.7+((i*.31+belt)%9.4);
      box([x,1.225,0],[.025,.015,1.50],'#638391');
    }
    // Drive motor and shaft.
    cylinder([4.7,1.01,1.04],.27,.52,'#3a94b4',[0,0,1]);
    cylinder([4.7,1.01,1.36],.18,.14,'#789ba4',[0,0,1]);
    box([4.7,.73,1.13],[.56,.14,.53],'#385a6a');
    paint();
    // Vision station and photoelectric sensor (illustrative).
    for(const z of [-1.15])box([-1.8,1.94,z],[.16,1.68,.16],'#a5bcc5');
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
    paint();
    function carton(x,y,z){
      box([x,y,z],[.62,.59,.58],'#e6ac5c');
      box([x,y+.30,z],[.14,.015,.58],'#ffe3a1');
      box([x+.115,y+.025,z+.296],[.24,.16,.012],'#f4f6ec');
      box([x+.11,y+.035,z+.306],[.15,.028,.012],'#506175');
    }
    for(let n=0;n<4;n++){
      const x=-.45-2.2*n+2.2*travel;
      if(x>=-4.60)carton(x,1.53,0);
    }
    if(cycle<.18)carton(1.75,1.53,0);
    paint();
    box([-1.8,1.94,1.15],[.16,1.68,.16],'#b6d9e7');
    box([-1.8,2.77,0],[.23,.17,2.48],'#b8d9e6');
    paint();
    const pick=[1.75,1.94,0], place=[3.27,1.21,2.02];
    const liftPick=[1.75,3.08,0], liftPlace=[3.27,3.08,2.02];
    let tip;
    if(cycle<.18)tip=mix(liftPick,pick,easing(cycle/.18));
    else if(cycle<.36)tip=mix(pick,liftPick,easing((cycle-.18)/.18));
    else if(cycle<.60)tip=mix(liftPick,liftPlace,easing((cycle-.36)/.24));
    else if(cycle<.75)tip=mix(liftPlace,place,easing((cycle-.60)/.15));
    else if(cycle<.87)tip=mix(place,liftPlace,easing((cycle-.75)/.12));
    else tip=mix(liftPlace,liftPick,easing((cycle-.87)/.13));
    const base=[1.2,.30,-1.85], shoulder=[1.2,1.55,-1.85];
    const wrist=[tip[0],tip[1]+.38,tip[2]];
    // Two fixed-length links. Solve the elevated elbow in the radial arm plane.
    const reach=sub(wrist,shoulder), dist=Math.hypot(...reach);
    const across=normalize(cross(reach,[0,1,0])), high=normalize(cross(across,reach));
    const elbow=add(mix(shoulder,wrist,.5),mul(high,Math.sqrt(Math.max(0,2.44**2-dist**2/4))));
    cylinder(base,.72,.23,'#879fac');
    cylinder([1.2,.63,-1.85],.49,.48,'#c3d6df');
    cylinder([1.2,1.00,-1.85],.46,.3,'#ebae30');
    box([1.2,1.27,-1.85],[.64,.55,.68],'#ebae30');
    cylinder(shoulder,.39,.66,'#ffbf39',across);
    paint();
    beam(shoulder,elbow,.45,.48,'#ffb62f');
    cylinder(elbow,.35,.59,'#ffad22',across);
    for(const sign of [-1,1]){
      cylinder(add(elbow,mul(across,sign*.31)),.251,.055,'#29445a',across);
      cylinder(add(elbow,mul(across,sign*.35)),.153,.04,'#bcd0d7',across);
    }
    beam(elbow,wrist,.35,.37,'#ffb62f');
    cylinder(wrist,.22,.35,'#9eafb7',[1,0,0]);
    beam(wrist,tip,.19,.19,'#8fa6b1');
    box(tip,[.82,.13,.34],'#394e60');
    for(const side of [-1,1])box([tip[0]+side*(cycle>=.18&&cycle<.75?.348:.41),tip[1]-.24,tip[2]],[.07,.39,.31],'#b9d0da');
    paint();
    // The outgoing pallet clears while the next carton indexes.
    const offset=cycle<.82?0:easing((cycle-.82)/.18);
    ctx.save();ctx.globalAlpha=1-offset;
    box([3.26,.32,2.0],[1.38,.22,1.28],'#93633c');
    for(let n=0;n<5;n++)box([3.26,.47,1.49+.255*n],[1.38,.08,.205],'#d9a667');
    paint();
    if(cycle>=.75){carton(3.27,.805,2.02);paint();}
    ctx.restore();
    if(cycle>=.18&&cycle<.75){carton(tip[0],tip[1]-.41,tip[2]);paint();}
    ctx.save();ctx.shadowColor='#3affde';ctx.shadowBlur=8;
    if(!on)line([-1,1.48,.79],[-1,1.48,-.79],'#4cf8df',1.75);
    else line([-1,1.48,.79],[-1,1.48,.3],'#ffb337',2.5);
    ctx.restore();
    // Labels link the scene to its educational purpose rather than fictitious live data.
    ctx.font='600 '+Math.max(10,Math.round(width*.017))+'px system-ui,sans-serif';
    function tag(p,txt,dx,dy){
      const q=project(p);let x=q[0]+dx,y=q[1]+dy;const tw=ctx.measureText(txt).width+18;
      x=clamp(x,6,width-tw-6);y=clamp(y,21,height-8);
      ctx.beginPath();ctx.moveTo(q[0],q[1]);ctx.lineTo(x+tw/2,y-6);ctx.strokeStyle='#80c8e88f';ctx.lineWidth=.9;ctx.stroke();
      ctx.fillStyle='#071c30dc';ctx.fillRect(x,y-17,tw,24);ctx.strokeStyle='#6bacd371';ctx.strokeRect(x,y-17,tw,24);
      ctx.fillStyle='#e0f4fd';ctx.fillText(txt,x+9,y);
    }
    if(width>440)tag([-4,2.8,-1.95],'PLC / HMI',-83,-29);
    if(yaw>-.12 || width>540)tag([-1.8,2.77,0],'VISION',-28,-23);
    tag(elbow,'ROBOT',27,-24);

    if(sensor) sensor.textContent=on?'I0.0 = 1':'I0.0 = 0';
    if(robot) robot.textContent=cycle<.18?'Tiếp cận':cycle<.36?'Gắp hộp':cycle<.75?'Đặt hộp':'Trở về';
  }
  function sync(){
    button.textContent=paused?'Tiếp tục':'Tạm dừng';
    button.setAttribute('aria-pressed',String(paused));
    state.textContent=paused?'PAUSE':'RUN';
    root.querySelector('.jr-twin-dot').style.background=paused?'#e8af57':'#40d4b1';
  }
  function frame(now){
    raf=0;if(paused||!visible||document.hidden)return;
    if(!last || now-last>=1000/50){time+=last?Math.min((now-last)/1000,.06):0;last=now;draw(time);}
    raf=requestAnimationFrame(frame);
  }
  function start(){
    if(raf||paused||!visible||document.hidden)return;
    last=0;raf=requestAnimationFrame(frame);
  }
  function stop(){if(raf)cancelAnimationFrame(raf);raf=0;last=0;}
  function resize(){
    const r=canvas.getBoundingClientRect();if(r.width<2||r.height<2)return;
    width=r.width;height=r.height;dpr=Math.min(devicePixelRatio||1,1.6);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);draw(time);
  }
  button.addEventListener('click',()=>{paused=!paused;sync();paused?stop():start();});
  document.addEventListener('visibilitychange',()=>document.hidden?stop():start());
  reduced.addEventListener?.('change',e=>{if(e.matches){paused=true;hover=0;sync();stop();}});
  if('ResizeObserver'in window)new ResizeObserver(resize).observe(canvas);else addEventListener('resize',resize);
  if('IntersectionObserver'in window)new IntersectionObserver(([e])=>{visible=e.isIntersecting;visible?start():stop();},{threshold:.025}).observe(root);
  resize();sync();start();
})();

