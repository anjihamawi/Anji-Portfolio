/* 2D motion graphics for Anji Ayman Hamwi's portfolio. Each scene is drawn on an 800x500 stage. */
(function(){
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const COL={red:'#ff4d5a',yellow:'#ffc845',blue:'#4d8dff',green:'#2ed38a',purple:'#9b7bff',cyan:'#3ddcff',orange:'#ff8a3d',pink:'#ff6fae',
  slate:'#28314a',slate2:'#323d5c',ink:'#eef1f7',ink2:'#9aa3b5',ink3:'#5b6377',line:'#1e2436'};
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const seg=(t,a,b)=>cl((t-a)/(b-a));
const lerp=(a,b,k)=>a+(b-a)*k;
const io=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const out=t=>1-Math.pow(1-t,3);
const back=t=>{const c=1.6;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)};
const win=(t,a,b,c,d)=>Math.min(seg(t,a,b),1-seg(t,c,d)); // fade in a→b, out c→d

function rr(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
function brick(c,x,y,w,h,col,o={}){const a=o.a??1;if(a<=.001)return;c.save();c.globalAlpha*=a;
  if(o.rot){c.translate(x+w/2,y+h/2);c.rotate(o.rot);c.translate(-x-w/2,-y-h/2)}
  if(o.glow){c.shadowColor=col;c.shadowBlur=o.glow}
  const n=o.studs??Math.max(1,Math.round(w/34)),sw=Math.min(18,w/n*.46);c.fillStyle=col;
  for(let i=0;i<n;i++){rr(c,x+w/n*(i+.5)-sw/2,y-6,sw,9,3);c.fill()}
  rr(c,x,y,w,h,7);c.fill();c.shadowBlur=0;
  c.fillStyle='rgba(255,255,255,.2)';rr(c,x+4,y+4,w-8,Math.max(3,Math.min(6,h*.16)),3);c.fill();
  c.fillStyle='rgba(0,0,0,.2)';rr(c,x,y+h-6,w,6,4);c.fill();
  if(o.label){c.fillStyle=o.tc||'#fff';c.font=`600 ${o.fs||15}px Inter,system-ui,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(o.label,x+w/2,y+h/2+1)}
  c.restore()}
function pill(c,text,x,y,o={}){const a=o.a??1;if(a<=.001)return;c.save();c.globalAlpha*=a;c.font=`600 ${o.fs||14}px "Space Grotesk",Inter,sans-serif`;
  const w=c.measureText(text).width+(o.dot?40:28),h=o.h||32;const X=o.align==='left'?x:o.align==='right'?x-w:x-w/2;
  c.fillStyle=o.bg||'rgba(255,255,255,.06)';c.strokeStyle=o.stroke||'rgba(255,255,255,.14)';rr(c,X,y-h/2,w,h,h/2);c.fill();c.stroke();
  if(o.dot){c.fillStyle=o.dot;c.shadowColor=o.dot;c.shadowBlur=10;c.beginPath();c.arc(X+17,y,4,0,7);c.fill();c.shadowBlur=0}
  c.fillStyle=o.color||COL.ink;c.textAlign='left';c.textBaseline='middle';c.fillText(text,X+(o.dot?30:14),y+1);c.restore();return w}
function text(c,s,x,y,o={}){c.save();c.globalAlpha*=o.a??1;c.font=`${o.w||500} ${o.fs||13}px ${o.mono?'"JetBrains Mono",monospace':'Inter,sans-serif'}`;c.fillStyle=o.color||COL.ink2;c.textAlign=o.align||'center';c.textBaseline='middle';c.fillText(s,x,y);c.restore()}
function glowDot(c,x,y,r,col,a=1){c.save();c.globalAlpha*=a;const g=c.createRadialGradient(x,y,0,x,y,r*4);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.beginPath();c.arc(x,y,r*4,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(x,y,r*.6,0,7);c.fill();c.restore()}
function bez(ax,ay,bx,by,p){const mx=(ax+bx)/2;const q=1-p;return[q*q*q*ax+3*q*q*p*mx+3*q*p*p*mx+p*p*p*bx,q*q*q*ay+3*q*q*p*ay+3*q*p*p*by+p*p*p*by]}
function curve(c,ax,ay,bx,by){const mx=(ax+bx)/2;c.beginPath();c.moveTo(ax,ay);c.bezierCurveTo(mx,ay,mx,by,bx,by)}
function arcPath(ax,ay,bx,by,h,p){const x=lerp(ax,bx,p),y=lerp(ay,by,p)-Math.sin(Math.PI*p)*h;return[x,y]}

function scene(id,dur,draw,steps){const cv=document.getElementById(id);if(!cv)return;const c=cv.getContext('2d');let vis=false,acc=0,last=performance.now(),d=1;
  function size(){d=Math.min(devicePixelRatio||1,2);const W=cv.clientWidth,H=cv.clientHeight;cv.width=W*d;cv.height=H*d;const s=Math.min(W/800,H/500);cv._t=[d*s,d*(W-800*s)/2,d*(H-500*s)/2]}
  new ResizeObserver(size).observe(cv);size();
  new IntersectionObserver(e=>{vis=e[0].isIntersecting;last=performance.now()}).observe(cv);
  const el=steps&&document.getElementById(steps[0]);
  function f(n){requestAnimationFrame(f);if(!vis)return;acc+=Math.min(.05,(n-last)/1000);last=n;const t=RM?dur*.45:acc%dur;
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);const[k,ox,oy]=cv._t;c.setTransform(k,0,0,k,ox,oy);draw(c,t,acc);
    if(el){const i=steps[1].findIndex(([a,b])=>t>=a&&t<b);[...el.children].forEach((li,j)=>li.classList.toggle('on',j===i))}}
  requestAnimationFrame(f)}

/* ================= HERO: bricks become a neural network ================= */
(function(){const L=[[4,170],[5,400],[3,630]],P=[COL.red,COL.yellow,COL.blue,COL.green,COL.purple,COL.cyan,COL.orange];
  const N=[];L.forEach(([n,x],li)=>{for(let k=0;k<n;k++)N.push({x,y:250+(k-(n-1)/2)*76,li,col:P[(li*2+k)%P.length]})});
  const E=[];N.forEach((a,i)=>N.forEach((b,j)=>{if(b.li===a.li+1)E.push([i,j,Math.random()])}));const BW=112,BH=42,SW=6;
  scene('c-hero',11,(c,t,T)=>{const fade=1-seg(t,10.2,11);
    // edges
    const ea=seg(t,2.2,3.2)*fade;c.lineWidth=1.4;
    E.forEach(([i,j])=>{const a=N[i],b=N[j];c.strokeStyle=`rgba(140,160,210,${.16*ea})`;curve(c,a.x+BW/2,a.y,b.x-BW/2,b.y);c.stroke()});
    if(t>3)E.forEach(([i,j,o],k)=>{if(k%2)return;const a=N[i],b=N[j];const p=(T*.45+o)%1;const[x,y]=bez(a.x+BW/2,a.y,b.x-BW/2,b.y,p);glowDot(c,x,y,3,a.col,ea*Math.sin(p*Math.PI))});
    N.forEach((n,i)=>{const d=seg(t,.2+i*.09,.2+i*.09+.8);let y=n.y-(1-back(d))*240,col=n.col,a=d*fade,rot=0;
      if(i===SW){const up=io(seg(t,5.6,6.4))-io(seg(t,7,7.8));y-=up*70;rot=up*.12;if(t>6.7)col=COL.pink;if(up>0)a*=1}
      brick(c,n.x-BW/2,y-BH/2,BW,BH,col,{a,glow:t>3?14:0})});
    const sw=N[SW];if(t>5.6&&t<7.9){const k=win(t,5.7,6.1,7.4,7.9);pill(c,'swap a brick',sw.x,sw.y-90,{a:k,fs:12,dot:COL.pink})}
    text(c,'INPUT',170,445,{mono:1,fs:11,a:seg(t,2.4,3)*fade,color:COL.ink3});text(c,'HIDDEN',400,445,{mono:1,fs:11,a:seg(t,2.4,3)*fade,color:COL.ink3});text(c,'OUTPUT',630,445,{mono:1,fs:11,a:seg(t,2.4,3)*fade,color:COL.ink3});
  })})();

/* ================= SECURITY: federated learning + digital twin ================= */
(function(){const cx=[115,305,495,685],names=['Hospital','Bank','Phone','Factory'],cc=[COL.green,COL.yellow,COL.cyan,COL.orange];
  const net=[[0,0],[1,-1],[1,1],[2,0],[3,-1],[3,1]],links=[[0,1],[0,2],[1,3],[2,3],[3,4],[3,5],[1,2]];
  const attack=[...Array(26)].map(()=>({o:Math.random(),y:Math.random()*120-60,s:.6+Math.random()*.6}));
  function cyl(c,x,y,col,a){c.save();c.globalAlpha*=a;c.fillStyle=col;c.globalAlpha*=.85;rr(c,x-14,y-12,28,26,6);c.fill();c.globalAlpha/=.85;c.fillStyle='rgba(0,0,0,.25)';c.fillRect(x-14,y-3,28,2);c.fillRect(x-14,y+5,28,2);c.restore()}
  function lock(c,x,y,a,col){c.save();c.globalAlpha*=a;c.strokeStyle=col;c.lineWidth=2.4;c.beginPath();c.arc(x,y-5,6,Math.PI,0);c.stroke();c.fillStyle=col;rr(c,x-9,y-4,18,13,3);c.fill();c.restore()}
  function graph(c,ox,col,a,dash){c.save();c.globalAlpha*=a;const S=(i)=>[ox+net[i][0]*62,250+net[i][1]*60];c.strokeStyle=col;c.lineWidth=2;if(dash)c.setLineDash([6,6]);
    links.forEach(([i,j])=>{const[a1,b1]=S(i),[a2,b2]=S(j);c.beginPath();c.moveTo(a1,b1);c.lineTo(a2,b2);c.stroke()});c.setLineDash([]);
    net.forEach((_,i)=>{const[x,y]=S(i);c.fillStyle='#0c0f18';c.beginPath();c.arc(x,y,14,0,7);c.fill();c.stroke();c.fillStyle=col;c.beginPath();c.arc(x,y,5,0,7);c.fill()});c.restore()}
  scene('c-sec',18,(c,t,T)=>{
    const A=1-seg(t,9.2,9.8);
    if(A>0){// server
      const sa=seg(t,.2,.8)*A;c.save();c.globalAlpha=sa;c.fillStyle='rgba(77,141,255,.08)';c.strokeStyle='rgba(77,141,255,.5)';rr(c,320,26,160,140,18);c.fill();c.stroke();c.restore();
      text(c,'Global model',400,46,{a:sa,fs:12,mono:1,color:COL.ink2});
      const gl=t>7&&t<9.2;const nb=t>7.6?3:2;for(let k=0;k<nb;k++){const d=k<2?1:back(seg(t,7.6,8.2));brick(c,355,138-k*28-(1-d)*40,90,22,k===2?COL.blue:COL.slate2,{a:sa*(k<2?1:seg(t,7.6,7.9)),glow:gl&&k===2?20:0,studs:3})}
      cx.forEach((x,i)=>{const d=seg(t,.3+i*.15,1+i*.15);const a=d*A;const y=380+(1-out(d))*40;
        c.save();c.globalAlpha=a;c.fillStyle='#0c0f18';c.strokeStyle=COL.line;c.lineWidth=1.5;rr(c,x-72,y-62,144,124,16);c.fill();c.stroke();c.restore();
        text(c,names[i],x,y+44,{a,fs:13,w:600,color:COL.ink});
        cyl(c,x-34,y-14,cc[i],a);lock(c,x-34,y-14+(t>1.4&&t<5?0:0),a*seg(t,1.4,2)*(1-seg(t,8.8,9.2)),'#fff');
        // local model bricks
        const lb=seg(t,3+i*.2,3.6+i*.2);for(let k=0;k<2;k++){const kk=seg(t,3+i*.2+k*.4,3.6+i*.2+k*.4);brick(c,x+4,y-2-k*20-(1-back(kk))*20,52,16,k?cc[i]:COL.slate2,{a:a*kk,studs:2})}
        // update flying up
        if(t>5&&t<7.2){const p=io(seg(t,5+i*.15,6.6+i*.15));const[px,py]=arcPath(x+30,y-50,400,140,60,p);brick(c,px-16,py-6,32,12,cc[i],{a:A*win(t,5,5.2,6.9,7.2),studs:1,glow:16})}
        if(t>7.9&&t<9.2){const p=io(seg(t,7.9+i*.1,8.8+i*.1));const[px,py]=arcPath(400,140,x+30,y-50,-30,p);brick(c,px-16,py-6,32,12,COL.blue,{a:A*win(t,7.9,8.1,9,9.2),studs:1,glow:16})}
      });
      const cap=t<3?'Data stays local':t<5?'Each site trains on its own':t<7.2?'Only model updates travel':'One global model, shared back';
      pill(c,cap,400,470,{a:A*seg(t,1,1.5),dot:t<3?'#fff':COL.blue});
      if(t>1.5&&t<5)text(c,'🔒 raw data never moves',400,186,{a:win(t,1.5,2,4.5,5),fs:12,color:COL.ink2});
    }
    const B=seg(t,9.6,10.2)*(1-seg(t,17.3,18));
    if(B>0){graph(c,100,COL.ink2,B,false);const tw=seg(t,10,11.2);graph(c,520,COL.cyan,B*tw,true);
      text(c,'Real network',190,120,{a:B,fs:12,mono:1});text(c,'Digital twin',610,120,{a:B*tw,fs:12,mono:1,color:COL.cyan});
      // mirror lines
      if(tw>0){c.save();c.globalAlpha=B*tw*.4;c.setLineDash([3,7]);c.strokeStyle=COL.cyan;c.beginPath();c.moveTo(300,250);c.lineTo(500,250);c.stroke();c.restore()}
      // attack
      const at=seg(t,11.6,12)*(1-seg(t,14.6,15.2));const stop=seg(t,13.6,14.2);
      attack.forEach(p=>{const q=((T*p.s+p.o)%1);[[0,100],[420,520]].forEach(([sx,ox],k)=>{const x=lerp(sx-90+(k?0:20),ox+186,q*(1-stop*.6)),y=250+p.y*(1-q);if(k===0&&x<10)return;
        c.fillStyle=stop>.5&&k===1?'#5b6377':COL.red;c.globalAlpha=B*at*(k?1:.8);c.beginPath();c.arc(k?Math.max(x,420):x,y,3,0,7);c.fill();c.globalAlpha=1})});
      // shield
      const sh=back(seg(t,13.4,14));if(t>13.4){c.save();c.globalAlpha=B;const x=706,y=250,r=26*sh;c.fillStyle='rgba(61,220,255,.12)';c.strokeStyle=COL.cyan;c.lineWidth=2.5;
        c.beginPath();c.moveTo(x,y-r);c.quadraticCurveTo(x+r,y-r,x+r,y-r*.4);c.quadraticCurveTo(x+r,y+r*.6,x,y+r);c.quadraticCurveTo(x-r,y+r*.6,x-r,y-r*.4);c.quadraticCurveTo(x-r,y-r,x,y-r);c.fill();c.stroke();
        c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.moveTo(x-9*sh,y);c.lineTo(x-2*sh,y+7*sh);c.lineTo(x+10*sh,y-8*sh);c.stroke();
        const ring=(T*1.2)%1;c.globalAlpha=B*(1-ring);c.strokeStyle=COL.cyan;c.lineWidth=1.5;c.beginPath();c.arc(x,y,30+ring*40,0,7);c.stroke();c.restore()}
      const cap=t<11.6?'A digital twin mirrors the network':t<13.4?'Attacks replay safely in the twin':'Intrusion detected';
      pill(c,cap,400,440,{a:B,dot:t<11.6?COL.cyan:t<13.4?COL.red:COL.green});}
  },['st-sec',[[0,5],[5,7.2],[7.2,9.6],[9.6,13.4],[13.4,18]]]);
})();

/* ================= LEGO LANGUAGE ================= */
(function(){const W=170,H=40,ax=150,bx=480,base=420;
  const A=[{l:'',c:COL.slate},{l:'Arabic',c:COL.green},{l:'',c:COL.slate2},{l:'Swahili',c:COL.red,sw:1},{l:'Hindi',c:COL.yellow,tc:'#1a1a1a'},{l:'',c:COL.slate}];
  const Bt=[{c:COL.slate},{c:COL.slate2},{c:COL.slate},{c:COL.slate2}];const swi=3;
  scene('c-lang',13,(c,t,T)=>{const fade=1-seg(t,12.3,13);
    // ground line + labels
    c.save();c.globalAlpha=fade;c.strokeStyle=COL.line;c.lineWidth=2;c.beginPath();c.moveTo(90,base+H+4);c.lineTo(710,base+H+4);c.stroke();c.restore();
    text(c,'MODEL A',ax+W/2,base+H+26,{mono:1,fs:12,a:fade});text(c,'MODEL B',bx+W/2,base+H+26,{mono:1,fs:12,a:fade});
    const out1=io(seg(t,3,4))-io(seg(t,4.6,5.6));// snap out amount
    const find=win(t,1.5,1.9,2.8,3.2);
    // tower A
    A.forEach((b,i)=>{const d=seg(t,.1+i*.12,.7+i*.12);let y=base-i*(H+8)-(1-back(d))*200,x=ax;
      const lit=t>1.2&&b.l;const col=lit?b.c:(i===swi&&t>1.2?b.c:COL.slate);let a=d*fade;
      if(i===swi){x+=out1*210;y-=out1*30}else if(i>swi)y+=out1*(H+8);
      brick(c,x,y,W,H,lit?b.c:COL.slate,{a,label:lit?b.l:'',tc:b.tc,glow:i===swi&&(find>0||out1>0)?24:0})});
    // scan beam
    if(t>1.2&&t<3){const sy=lerp(base+H,base-6*(H+8),seg(t,1.2,2.6));c.save();c.globalAlpha=win(t,1.2,1.4,2.6,3);const g=c.createLinearGradient(0,sy-30,0,sy);g.addColorStop(0,'rgba(255,77,90,0)');g.addColorStop(1,'rgba(255,77,90,.35)');c.fillStyle=g;c.fillRect(ax-20,sy-30,W+40,30);c.fillStyle=COL.red;c.fillRect(ax-20,sy,W+40,2);c.restore()}
    if(find>0)pill(c,'found: Swahili',ax+W+20,base-swi*(H+8)+H/2,{a:find,align:'left',fs:13,dot:COL.red});
    // tower B
    Bt.forEach((b,i)=>{const d=seg(t,.5+i*.12,1.1+i*.12);brick(c,bx,base-i*(H+8)-(1-back(d))*200,W,H,b.c,{a:d*fade})});
    // move copy
    const mv=io(seg(t,6.4,8));if(t>6.4){const sx=ax,sy=base-swi*(H+8),tx=bx,ty=base-4*(H+8);const[x,y]=arcPath(sx,sy,tx,ty,140,mv);
      brick(c,x,y,W,H,COL.red,{a:fade*(1-seg(t,12,12.4)),label:'Swahili',glow:mv<1?22:8})}
    if(t>8.4){const k=win(t,8.4,8.9,11.6,12.2);c.save();c.globalAlpha=k;const x=bx+W+14,y=base-4*(H+8)-36;c.fillStyle='rgba(255,77,90,.14)';c.strokeStyle='rgba(255,77,90,.6)';rr(c,x-4,y,112,40,14);c.fill();c.stroke();c.restore();text(c,'Habari! 👋',x+52,y+20,{a:k,fs:15,w:600,color:COL.ink})}
    const cap=t<1.4?'':t<3.1?'Find the language inside the model':t<4.6?'Snap it out':t<6.3?'Snap it back in':t<8.4?'Move it to another model':'Model B now speaks Swahili';
    if(cap)pill(c,cap,400,40,{a:fade*seg(t,1.4,1.7)});
  },['st-lang',[[1.2,3.1],[3.1,4.6],[4.6,6.3],[6.3,13]]]);
})();

/* ================= LEGO TASK ================= */
(function(){const S=[{l:'Read',c:COL.blue},{l:'Reason',c:COL.purple},{l:'Math',c:COL.yellow,tc:'#1a1a1a'},{l:'Write',c:COL.green},{l:'Code',c:COL.orange}];const W=124,H=40;
  // states: x,y top-left (null = hidden)
  const st0=[[214,380],[338,380],[276,332],[276,284],null];               // task 1 pyramid-ish: Plan a trip
  const shelf=[[110,420],[244,420],[378,420],[512,420],[646,420]];
  const st1=[[400,380],[524,380],null,[462,284],[462,332]];               // task 2: write code
  const name0='Plan a trip',name1='Write code';
  const P=(st,i)=>st[i]||[shelf[i][0],-80];
  function at(i,t){// keyframes
    const ks=[[0,st0],[2.6,st0],[3.6,shelf],[5.6,shelf],[6.6,st1],[9.2,st1],[10.2,shelf],[11.4,shelf],[12.4,st0]];
    for(let k=0;k<ks.length-1;k++){const[a,s1]=ks[k],[b,s2]=ks[k+1];if(t<=b){const p=io(seg(t,a+i*.07,b-.2+i*.07));const A=s1[i]?s1[i]:(s2[i]?[s2[i][0],-60]:[shelf[i][0],-60]);const B2=s2[i]?s2[i]:(s1[i]?[s1[i][0],-60]:[shelf[i][0],-60]);return[lerp(A[0],B2[0],p),lerp(A[1],B2[1],p)-Math.sin(Math.PI*p)*60,(s1[i]?1:0)*(1-p)+(s2[i]?1:0)*p]}}
    return[...st0[i]||[0,-80],st0[i]?1:0]}
  scene('c-task',13,(c,t)=>{
    c.save();c.strokeStyle=COL.line;c.lineWidth=2;c.beginPath();c.moveTo(80,466);c.lineTo(720,466);c.stroke();c.restore();
    const intro=seg(t,0,.8);
    S.forEach((b,i)=>{let[x,y,a]=at(i,t);if(t<.8){y-=(1-back(intro))*150;a*=intro}brick(c,x,y,W,H,b.c,{a,label:b.l,tc:b.tc})});
    const n0=win(t,.6,1,2.6,3.1)+win(t,12.2,12.6,13,13.1),n1=win(t,6.8,7.2,9,9.4),sh=win(t,3.6,3.9,5.5,5.9);
    pill(c,'Task: '+name0,338,196,{a:n0,dot:COL.yellow});pill(c,'New task: '+name1,524,196,{a:n1,dot:COL.orange});
    pill(c,'Skill bricks',400,350,{a:sh,dot:COL.ink2});
    if(n1>0)text(c,'same bricks + one new',524,232,{a:n1,fs:12});
  },['st-task',[[0,3.1],[3.1,6.4],[6.4,9.6],[9.6,13]]]);
})();

/* ================= LEGO KNOWLEDGE ================= */
(function(){const W=96,H=36;const M=[];for(let r=0;r<3;r++)for(let k=0;k<3;k++)M.push([110+k*(W+6),400-r*(H+8)]);
  scene('c-know',13,(c,t,T)=>{const fade=1-seg(t,12.4,13);
    M.forEach(([x,y],i)=>{const d=seg(t,i*.06,.6+i*.06);brick(c,x,y-(1-back(d))*120,W,H,i%2?COL.slate2:COL.slate,{a:d*fade})});
    text(c,'TRAINED MODEL',263,468,{mono:1,fs:12,a:fade});
    // knowledge brick
    const plug=back(seg(t,2,2.8)),rem=io(seg(t,7.6,8.6));const kx=163,ky=400-3*(H+8);
    if(t>1.8&&t<9){const y=lerp(ky-200,ky,plug)-rem*160;brick(c,kx,y,200,H,COL.green,{a:seg(t,1.8,2.1)*(1-seg(t,8.2,8.6)),label:'New knowledge',glow:16})}
    // gate pulse through model
    if(t>3&&t<4.6){const p=seg(t,3,4.4);c.save();c.globalAlpha=win(t,3,3.2,4.3,4.6);c.fillStyle='rgba(46,211,138,.25)';c.fillRect(110,ky+H-p*150+150,3*(W+6),8);c.restore()}
    // answers
    const ax=510;const q=seg(t,.6,1)*fade;
    c.save();c.globalAlpha=q;c.fillStyle='rgba(255,255,255,.05)';c.strokeStyle=COL.line;rr(c,ax-20,90,270,58,16);c.fill();c.stroke();c.restore();
    text(c,'“What changed in my field?”',ax+115,119,{a:q,fs:14,color:COL.ink,w:600});
    const know=t>4.2&&t<8.3;const ka=know?win(t,4.2,4.6,7.9,8.3):0;
    c.save();c.globalAlpha=q;c.fillStyle=know?`rgba(46,211,138,${.12*ka+.02})`:'rgba(255,255,255,.03)';c.strokeStyle=know?COL.green:COL.line;rr(c,ax-20,166,270,58,16);c.fill();c.stroke();c.restore();
    text(c,know?'Here is the latest ✓':'I don’t know yet',ax+115,195,{a:q,fs:15,w:600,color:know?COL.green:COL.ink3});
    // other skills untouched
    const others=['Language ✓','Math ✓','Reasoning ✓'];const oa=seg(t,.8,1.2)*fade;const hi=win(t,5.4,5.8,7.2,7.6);
    others.forEach((s,i)=>pill(c,s,ax-20,270+i*44,{a:oa,align:'left',fs:13,stroke:hi>0?`rgba(255,255,255,${.14+hi*.4})`:undefined}));
    if(hi>0)text(c,'unchanged',ax+170,314,{a:hi,mono:1,fs:12,color:COL.ink2});
    const cap=t<2?'A trained model':t<5.3?'Plug in new knowledge':t<7.5?'Nothing else changes':'Remove it cleanly';pill(c,cap,263,40,{a:fade*seg(t,.4,.8),dot:COL.green});
  },['st-know',[[0,2],[2,5.3],[5.3,7.5],[7.5,13]]]);
})();

/* ================= QIRA: early exit ================= */
(function(){const words=[['The',1],['quantum',5],['cat',2],['is',1],['both',3],['alive',5]];const LX=[180,280,380,480,580];const LAST=680;
  scene('c-qira',10,(c,t,T)=>{const fade=1-seg(t,9.4,10);
    LX.forEach((x,i)=>{c.save();c.globalAlpha=.9*fade;c.fillStyle='rgba(61,220,255,.05)';c.strokeStyle='rgba(61,220,255,.28)';c.lineWidth=1.5;rr(c,x-30,70,60,300,14);c.fill();c.stroke();c.restore();text(c,'L'+'·'.repeat(i+1),x,388,{mono:1,fs:11,a:fade,color:COL.ink3})});
    text(c,'MODEL LAYERS',380,52,{mono:1,fs:11,a:fade,color:COL.ink3});
    c.save();c.globalAlpha=fade;c.strokeStyle='rgba(61,220,255,.3)';c.setLineDash([4,6]);c.beginPath();c.moveTo(110,440);c.lineTo(700,440);c.stroke();c.restore();
    text(c,'exit early ↓',150,460,{mono:1,fs:11,a:fade*seg(t,1.5,2),color:COL.cyan,align:'left'});
    words.forEach(([w,ex],i)=>{const y=100+i*48;const go=seg(t,.8+i*.08,7.4+i*.08);const xEnd=ex>=5?LAST:LX[ex-1];const reach=Math.min(go*(LAST-60),xEnd-60);
      let x=60+reach;const done=x>=xEnd-60-1&&ex<5;const dp=done?seg(t,(.8+i*.08)+(xEnd-120)/(LAST-60)*6.6+.1,(.8+i*.08)+(xEnd-120)/(LAST-60)*6.6+.9):0;
      let yy=lerp(y,430,io(dp));const col=ex>=5?COL.orange:(dp>0?COL.cyan:COL.ink);
      c.save();c.globalAlpha=fade*seg(t,.2+i*.06,.6+i*.06);c.font='600 15px Inter';const tw=c.measureText(w).width+24;c.fillStyle=ex>=5?'rgba(255,138,61,.18)':dp>0?'rgba(61,220,255,.16)':'rgba(255,255,255,.07)';c.strokeStyle=col;c.lineWidth=1.4;
      if(ex>=5&&go>.6){c.shadowColor=COL.orange;c.shadowBlur=14}rr(c,x-tw/2,yy-15,tw,30,10);c.fill();c.stroke();c.shadowBlur=0;c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.fillText(w,x,yy+1);c.restore()});
    if(t>6.6){const k=win(t,6.6,7,9,9.4);pill(c,'hard words go deep',LAST,60,{a:k,fs:12,dot:COL.orange,align:'right'})}
    const sp=seg(t,1.5,7.5);c.save();c.globalAlpha=fade;c.fillStyle='rgba(255,255,255,.06)';rr(c,560,465,160,8,4);c.fill();c.fillStyle=COL.cyan;rr(c,560,465,160*sp,8,4);c.fill();c.restore();text(c,'speed',548,469,{mono:1,fs:11,a:fade,align:'right',color:COL.ink3});
  },['st-qira',[[0,1.5],[1.5,6.6],[6.6,10]]]);
})();

/* ================= QUANTUM COMPRESSION ================= */
(function(){const G=[];for(let r=0;r<6;r++)for(let k=0;k<9;k++)G.push({x:110+k*46,y:150+r*42,i:r*9+k});const keep=new Set([3,10,14,20,22,29,33,40,47]);const gold=new Set([14,29,40]);
  const K=[...keep];const pal=[COL.purple,COL.blue,'#7b6dff','#b57bff'];G.forEach(g=>g.c=gold.has(g.i)?COL.yellow:pal[g.i%4]);
  scene('c-comp',11,(c,t,T)=>{const fade=1-seg(t,10.4,11);const sp=win(t,2,2.8,4.8,5.4),col=io(seg(t,5,6.6));
    // wave
    if(sp>0||t>4.5&&t<6.6){c.save();c.globalAlpha=Math.max(sp,1-col)*fade*(t>2?1:0);c.strokeStyle=COL.purple;c.lineWidth=2;c.shadowColor=COL.purple;c.shadowBlur=12;c.beginPath();
      for(let x=70;x<=730;x+=4){const env=Math.exp(-Math.pow((x-400)/180,2));const y=260-Math.sin(x*.05-T*3)*90*env*(1-col);x===70?c.moveTo(x,y):c.lineTo(x,y)}c.stroke();c.restore();
      text(c,'ψ',90,190,{fs:28,w:600,color:COL.purple,a:sp*fade})}
    G.forEach((g,j)=>{const ki=K.indexOf(g.i);const tx=ki>=0?331+(ki%3)*46:400,ty=ki>=0?205+Math.floor(ki/3)*44:260;
      // superposition position along wave
      const wx=lerp(g.x,70+ (j/G.length)*660,sp),env=Math.exp(-Math.pow((wx-400)/180,2));const wy=lerp(g.y,260-Math.sin(wx*.05-T*3)*90*env+Math.sin(T*2+j)*10,sp);
      let x=wx,y=wy,a=fade;if(t>5){x=lerp(wx,tx,col);y=lerp(wy,ty,col);if(ki<0)a*=1-col}
      const w=lerp(38,ki>=0?40:20,Math.max(sp,ki>=0?0:col));brick(c,x-w/2,y-12,w,24,g.c,{a,studs:1,glow:gold.has(g.i)&&t>5?18:sp>0?8:0})});
    const cap=t<2?'Large model':t<5?'Weights in superposition':'Collapse: a compact model';pill(c,cap,400,450,{a:fade*seg(t,.3,.7),dot:t<5?COL.purple:COL.yellow});
    if(t>6.8)text(c,'gold = the weights that matter',400,412,{a:win(t,6.8,7.2,10,10.4),fs:12,color:COL.yellow});
  },['st-comp',[[0,2],[2,5],[5,11]]]);
})();

/* ================= FLYMIND: living neurons -> bricks -> model ================= */
(function(){const R=(a,b)=>a+Math.random()*(b-a);const lobes=[[400,240,150,95],[170,250,70,120],[630,250,70,120],[330,120,45,35],[470,120,45,35]];
  const N=[];let li=0;while(N.length<46){const[a,b,rx,ry]=lobes[li++%lobes.length];const u=R(0,6.28),r=Math.sqrt(Math.random());N.push({x:a+Math.cos(u)*rx*r,y:b+Math.sin(u)*ry*r,act:0,ph:R(0,6)})}
  const hues=['#b79cff','#ff8fc2','#5eead4','#ffd36e'];N.forEach((n,i)=>{n.h=hues[i%7===0?3:i%3];n.d=[...Array(5)].map(()=>{const a=R(0,6.28),L=R(14,30),b=R(-.6,.6);return[a,L,b]})});
  const E=[];N.forEach((a,i)=>{const near=N.map((b,j)=>[Math.hypot(a.x-b.x,a.y-b.y),j]).filter(d=>d[1]!==i).sort((p,q)=>p[0]-q[0]);[near[0][1],near[1][1],...(Math.random()<.3?[near[5][1]]:[])].forEach(j=>{const b=N[j];const dx=b.x-a.x,dy=b.y-a.y;const o=R(-.35,.35);E.push({a,b,c1:[a.x+dx*.3-dy*o,a.y+dy*.3+dx*o],c2:[a.x+dx*.7-dy*o*.6,a.y+dy*.7+dx*o*.6],o:R(0,1),s:R(.3,.55),last:0})})});
  const grid=(i)=>[250+(i%8)*38,150+Math.floor(i/8)*34];
  const bz=(e,p)=>{const q=1-p;return[q*q*q*e.a.x+3*q*q*p*e.c1[0]+3*q*p*p*e.c2[0]+p*p*p*e.b.x,q*q*q*e.a.y+3*q*q*p*e.c1[1]+3*q*p*p*e.c2[1]+p*p*p*e.b.y]};
  let lt=0;
  scene('c-fly',15,(c,t,T)=>{const dt=Math.min(.05,Math.abs(T-lt));lt=T;
    const bio=1-seg(t,5,6)+seg(t,13.6,14.6);const toB=io(seg(t,5,6.2))*(1-io(seg(t,13.4,14.6)));const toG=io(seg(t,6.6,8.2))*(1-io(seg(t,12.4,13.6)));
    // brain silhouette
    c.save();c.globalAlpha=.5*bio;lobes.forEach(([a,b,rx,ry])=>{const g=c.createRadialGradient(a,b,0,a,b,Math.max(rx,ry)*1.2);g.addColorStop(0,'rgba(155,123,255,.12)');g.addColorStop(1,'rgba(155,123,255,0)');c.fillStyle=g;c.beginPath();c.ellipse(a,b,rx*1.2,ry*1.2,0,0,7);c.fill()});c.restore();
    // axons
    c.save();c.globalAlpha=bio;E.forEach(e=>{c.strokeStyle=e.a.h;c.globalAlpha=bio*(.12+e.a.act*.3);c.lineWidth=1;c.beginPath();c.moveTo(e.a.x,e.a.y);c.bezierCurveTo(...e.c1,...e.c2,e.b.x,e.b.y);c.stroke()});c.restore();
    // pulses (chain)
    E.forEach(e=>{const p=(T*e.s+e.o)%1.5;if(e.last<1&&p>=1)e.b.act=1;e.last=p;if(p>1||bio<.05)return;const[x,y]=bz(e,p);glowDot(c,x,y,2.6,e.a.h,bio)});
    // model frame
    if(toG>0){c.save();c.globalAlpha=toG;c.strokeStyle='rgba(155,123,255,.35)';c.setLineDash([5,6]);rr(c,226,124,320,190,16);c.stroke();c.restore();text(c,'AI MODEL',386,332,{mono:1,fs:11,a:toG,color:COL.purple})}
    // thinking wave
    const think=win(t,8.6,9,11.8,12.2);
    N.forEach((n,i)=>{n.act=Math.max(0,n.act-dt*1.5);const[gx,gy]=grid(i);const x=lerp(n.x,gx,toG),y=lerp(n.y,gy,toG);
      if(toB<1){c.save();c.globalAlpha=1-toB;c.strokeStyle=n.h;c.lineCap='round';const w=Math.sin(T*1.4+n.ph)*1.5;
        n.d.forEach(([a,L,b])=>{c.globalAlpha=(1-toB)*(.35+n.act*.4);c.lineWidth=1.3;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a+b)*L*.55+w,y+Math.sin(a+b)*L*.55,x+Math.cos(a)*L,y+Math.sin(a)*L+w);c.stroke()});c.restore();
        glowDot(c,x,y,3.2+n.act*2,n.h,(1-toB)*(.7+n.act*.3))}
      if(toB>0){const col=think>0&&((T*3-i%8*.4)%3<.6)?'#ffffff':n.h;const w=lerp(8,32,toB),h=lerp(8,22,toB);brick(c,x-w/2,y-h/2,w,h,col,{a:toB,studs:1,glow:think>0?10:0})}});
    if(think>0){text(c,'→ thinking',580,220,{a:think,fs:14,w:600,color:COL.ink})}
    const cap=t<5?'Real fly neurons, firing':t<6.6?'Each neuron becomes a brick':t<8.6?'Bricks assemble into an AI model':t<12.4?'The model thinks':'Back to the brain';pill(c,cap,400,450,{a:seg(t,.3,.7),dot:COL.purple});
  },['st-fly',[[0,5],[5,6.6],[6.6,8.6],[8.6,15]]]);
})();

/* ================= PHYSICAL AI: brick humanoid on Earth and Mars ================= */
(function(){const R=(a,b)=>a+Math.random()*(b-a);const stars=[...Array(50)].map(()=>[R(0,800),R(0,300),R(.3,1)]);const rocks=[...Array(10)].map(()=>[R(0,1),R(0,1),R(.5,1)]);
  function lerpCol(a,b,k){const A=[1,3,5].map(i=>parseInt(a.slice(i,i+2),16)),B=[1,3,5].map(i=>parseInt(b.slice(i,i+2),16));return`rgb(${A.map((v,i)=>Math.round(v+(B[i]-v)*k)).join(',')})`}
  const skills=[['See',COL.cyan],['Grasp',COL.yellow],['Walk',COL.green],['Talk',COL.pink]];
  scene('c-robo',16,(c,t,T)=>{const m=io(seg(t,9.4,10.6))*(1-io(seg(t,15.2,16)));const gy=410;
    // sky & world
    const g=c.createLinearGradient(0,0,0,gy);g.addColorStop(0,lerpCol('#0b1a33','#1a0b10',m));g.addColorStop(1,lerpCol('#1d4a7a','#6b2a18',m));c.save();rr(c,20,20,760,460,26);c.clip();c.fillStyle=g;c.fillRect(0,0,800,500);
    stars.forEach(([x,y,b])=>{c.fillStyle=`rgba(255,255,255,${(.15+.6*m)*b})`;c.fillRect(x,y,1.6,1.6)});
    c.fillStyle=lerpCol('#ffd86b','#f3e1d0',m);c.beginPath();c.arc(640,100,lerp(30,16,m),0,7);c.fill();
    if(m>.05){c.globalAlpha=m;c.fillStyle='#4d8dff';c.beginPath();c.arc(560,150,7,0,7);c.fill();text(c,'Earth',574,151,{align:'left',fs:11,mono:1});c.globalAlpha=1}
    const walking=t>4.8;const sp=walking?T*60:0;
    c.fillStyle=lerpCol('#1f5a5a','#8a3a1c',m);c.beginPath();c.moveTo(0,gy);for(let x=0;x<=800;x+=20)c.lineTo(x,gy-40-Math.sin((x+sp*.3)*.012)*22-Math.sin((x+sp*.3)*.03)*8);c.lineTo(800,gy);c.fill();
    c.fillStyle=lerpCol('#2a7a4a','#b5431b',m);c.fillRect(0,gy,800,90);
    rocks.forEach(([x,y,z])=>{const X=((x*900-sp*z)%900+900)%900-50;c.fillStyle=lerpCol('#1f5a36','#6b2410',m);c.beginPath();c.ellipse(X,gy+12+y*50,8+z*10,4+z*5,0,0,7);c.fill()});
    c.restore();
    // robot parts (brick style). assembly offsets
    const cx=380,hip=gy-150;const asm=(k)=>back(seg(t,.2+k*.22,.9+k*.22));const ph=walking?T*3.2:0;const bob=walking?Math.abs(Math.sin(ph))*4:0;
    function limb(px,py,ang,len,w,col,k,flyX,flyY){const a=asm(k);c.save();c.globalAlpha=seg(t,.2+k*.22,.5+k*.22);c.translate(lerp(flyX,px,a),lerp(flyY,py,a)-bob);c.rotate(ang);brick(c,-w/2,0,w,len,col,{studs:0});c.restore()}
    const legA=walking?Math.sin(ph)*.45:0,armA=walking?Math.sin(ph)*.5:0;
    limb(cx-16,hip,legA,140,30,'#7f93bf',1,cx-200,600);limb(cx+16,hip,-legA,140,30,'#9fb3de',1.5,cx+200,600);
    limb(cx-58,hip-118,-armA,112,24,'#7f93bf',3.5,cx-260,hip-300);
    // torso
    const ta=asm(2);c.save();c.globalAlpha=seg(t,.6,.9);brick(c,cx-50,lerp(-200,hip-130,ta)-bob,100,140,'#c9d6f2',{studs:3,tc:'#1a1a1a'});c.restore();
    // chest slots
    skills.forEach(([s,col],i)=>{const sx=cx-36+(i%2)*38,sy=hip-112+Math.floor(i/2)*32-bob;const k=io(seg(t,2.6+i*.3,3.4+i*.3));const fx=[90,690,90,690][i],fy=[140,140,300,300][i];
      if(t>2.4){const x=lerp(fx,sx,k),y=lerp(fy,sy,k)-Math.sin(Math.PI*k)*40;brick(c,x,y,34,26,col,{studs:1,glow:k<1?16:6,a:seg(t,2.4,2.7)})
        if(k<1)text(c,s,x+17,y-16,{a:seg(t,2.5,2.8)*(1-k),fs:12,w:600,color:COL.ink})}else{c.fillStyle='rgba(20,26,40,.8)';rr(c,sx,sy,34,26,6);c.globalAlpha=seg(t,.8,1.1);c.fill();c.globalAlpha=1}});
    limb(cx+58,hip-118,armA,112,24,'#9fb3de',4,cx+260,hip-300);
    // head
    const ha=asm(3);c.save();c.globalAlpha=seg(t,.9,1.2);const hy=lerp(-160,hip-202,ha)-bob;brick(c,cx-34,hy,68,58,'#c9d6f2',{studs:2});
    c.fillStyle='#0b1020';rr(c,cx-26,hy+16,52,20,9);c.fill();const ex=cx-20+(Math.sin(T*1.6)+1)*14;c.fillStyle=COL.cyan;c.shadowColor=COL.cyan;c.shadowBlur=12;rr(c,ex,hy+22,12,8,4);c.fill();c.restore();
    // vision cone
    if(walking){c.save();const cg=c.createLinearGradient(cx+30,0,cx+330,0);cg.addColorStop(0,'rgba(61,220,255,.25)');cg.addColorStop(1,'rgba(61,220,255,0)');c.fillStyle=cg;const s2=Math.sin(T*1.2)*20;c.beginPath();c.moveTo(cx+30,hy+26);c.lineTo(cx+340,gy-30+s2);c.lineTo(cx+340,gy+20+s2);c.fill();c.restore()}
    const cap=t<2.4?'Build the body, brick by brick':t<4.8?'Snap in skills':m<.5?'Act on Earth':'Act on Mars';pill(c,cap,46,52,{a:seg(t,.3,.7),dot:m<.5?COL.cyan:COL.red,align:'left'});
  },['st-robo',[[0,2.4],[2.4,4.8],[4.8,9.8],[9.8,16]]]);
})();
})();
