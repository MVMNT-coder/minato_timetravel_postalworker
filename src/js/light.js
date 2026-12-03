/* ===== 光の演出（プロジェクター向け） =====
   画面全体の上に重ねる光の層。場面ごとに明るさと光を変えて、時空を越える感覚と待ち時間の「何かが起きている」を見せる。
   - warp：光の筋が中心から外へ流れ、だんだん速くなる（時空のトンネル）。到着で画面全体が白く光る
   - read：周りを暗くして、手紙だけに目が行くように
   - arrive：画面の外側からオレンジの光が差し込む
   - pulse：BGMのテンポに合わせて、画面の縁がゆっくり明滅する（鼓動）
   - saved／partial／lost：判定の結果で光を変える
   点滅は1秒に3回より速くしない。強さはスタッフ用パネルで変えられる（0で切る） */
const LITE=(()=>{
  const cv=document.createElement("canvas");cv.id="lite";cv.setAttribute("aria-hidden","true");document.body.appendChild(cv);
  const ctx=cv.getContext("2d");let W=0,H=0,D=0;
  function size(){const k=Math.min(2,devicePixelRatio||1)*.5;W=cv.width=Math.round(innerWidth*k);H=cv.height=Math.round(innerHeight*k);D=Math.hypot(W,H)}
  size();addEventListener("resize",size);
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  let power=Math.max(0,Math.min(1,Number(lsGet("mirai_lite","1"))));
  // 今の場面と前の場面（切り替えは0.6秒で重ねて変える）
  let cur={m:"none",t0:performance.now(),o:{}},prev=null,swap=0;
  const SWAP=600;
  function set(m,o={}){if(m===cur.m&&!o.force)return;prev=cur;cur={m,t0:performance.now(),o};swap=performance.now();P.length=0}
  // ページが変わったときの既定の光（ページの中で set すれば、そちらが上書きする）
  const PAGE={title:"none",intro:"none",select:"none",arrive:"arrive",letter:"read",request:"none",camera:"none",warp:"warp",wait:"pulse",reply:"read",photo:"none",verdict:"none",gap:"glow",error:"none"};
  function page(p){set(PAGE[p]||"none")}

  // ---- 描く部品 ----
  // 画面の4辺から内側へにじむ光
  function edge(rgb,a,w=.2){if(a<=0)return;const s=Math.min(W,H)*w,c0=`rgba(${rgb},${a})`,c1=`rgba(${rgb},0)`;
    const g=(x0,y0,x1,y1,x,y,w2,h2)=>{const gr=ctx.createLinearGradient(x0,y0,x1,y1);gr.addColorStop(0,c0);gr.addColorStop(1,c1);ctx.fillStyle=gr;ctx.fillRect(x,y,w2,h2)};
    g(0,0,0,s,0,0,W,s);g(0,H,0,H-s,0,H-s,W,s);g(0,0,s,0,0,0,s,H);g(W,0,W-s,0,W-s,0,s,H)}
  // 周りを暗くする（中心は明るいまま）
  function vignette(a,r0=.28){if(a<=0)return;const g=ctx.createRadialGradient(W/2,H/2,D*r0,W/2,H/2,D*.62);g.addColorStop(0,"rgba(0,0,0,0)");g.addColorStop(1,`rgba(0,0,0,${a})`);ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
  function dim(a){if(a<=0)return;ctx.fillStyle=`rgba(0,0,0,${a})`;ctx.fillRect(0,0,W,H)}
  function center(rgb,a,r){if(a<=0)return;const g=ctx.createRadialGradient(W/2,H/2,0,W/2,H/2,r);g.addColorStop(0,`rgba(${rgb},${a})`);g.addColorStop(1,`rgba(${rgb},0)`);ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
  // 光の筋（時空のトンネル）
  const P=[];
  function streaks(k,dt,a){
    const want=Math.round((reduce?20:70)+k*(reduce?30:230));
    while(P.length<want)P.push({ang:Math.random()*Math.PI*2,r:Math.random()*D*.08,v:.5+Math.random(),w:Math.random()<.25});
    const sp=D*(.12+k*1.6);ctx.lineCap="round";
    for(const p of P){p.r+=sp*p.v*dt*(.4+p.r/D*2.2);
      if(p.r>D*.6){p.r=Math.random()*D*.04;p.ang=Math.random()*Math.PI*2}
      const len=Math.min(D*.25,(8+sp*p.v*.06)*(.5+p.r/D*3)),c=Math.cos(p.ang),s=Math.sin(p.ang);
      const x0=W/2+c*p.r,y0=H/2+s*p.r,x1=W/2+c*(p.r+len),y1=H/2+s*(p.r+len);
      ctx.strokeStyle=p.w?`rgba(255,255,255,${a*.9})`:`rgba(255,140,60,${a*.7})`;ctx.lineWidth=(p.w?1.6:1.1)*(1+p.r/D*3);
      ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke()}}
  // 時空のトンネル：奥（消失点）から手前へ、郵便番号枠のような四角い枠が次々に迫ってくる。四隅へ伸びるレールも流れる
  const FR=[];let frT=0;
  function tunnel(k,dt,a){
    const spd=.25+k*1.6;frT-=dt;
    if(frT<=0){FR.push({z:1});frT=Math.max(.07,.45-k*.38)}
    const cx=W/2,cy=H/2,asp=W/H;
    // レール（消失点から四隅と各辺の中ほどへ）
    ctx.lineWidth=1;
    for(const [x,y] of [[0,0],[W,0],[0,H],[W,H],[W/2,0],[W/2,H],[0,H/2],[W,H/2]]){
      const g=ctx.createLinearGradient(cx,cy,x,y);g.addColorStop(0,"rgba(255,92,0,0)");g.addColorStop(1,`rgba(255,140,60,${a*.35})`);
      ctx.strokeStyle=g;ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(x,y);ctx.stroke()}
    for(let i=FR.length-1;i>=0;i--){const f=FR[i];f.z-=dt*spd*(.35+(1-f.z));
      if(f.z<=.02){FR.splice(i,1);continue}
      const sc=.04/f.z,hw=W*.5*sc,hh=hw/asp,al=a*Math.min(1,(1-f.z)*2)*Math.min(1,f.z*25);
      ctx.strokeStyle=`rgba(255,${120+Math.round(100*(1-f.z))},${60+Math.round(140*(1-f.z))},${al*.85})`;ctx.lineWidth=Math.max(1,3*sc);
      ctx.strokeRect(cx-hw,cy-hh,hw*2,hh*2);
      if(f.z<.35){ctx.fillStyle=`rgba(255,255,255,${al*.05})`;ctx.fillRect(cx-hw,cy-hh,hw*2,hh*2)}}
  }
  const beat=t=>{const bpm=(cur.o.bpm||84)/60;return Math.pow(Math.max(0,Math.sin(Math.PI*t*bpm)),4)};

  // ---- 場面ごとの光 ----
  function draw(s,t,dt,w){
    const I=power*w,O="255,92,0";
    switch(s.m){
      case "read":vignette(.62*I);break;
      case "arrive":{const f=Math.exp(-t/1.1);edge(O,I*(.55*f+.12*Math.max(0,1-t/4)),.28);center("255,170,90",I*.18*f,D*.5);break}
      case "pulse":{const b=beat(t);edge(O,I*(.06+.2*b),.18);vignette(.3*I);break}
      case "warp":{const k=Math.min(1,t/(s.o.sec||5));dim(.45*I);if(!reduce)tunnel(k,dt,I);center(O,I*(.1+.45*k),D*(.12+.28*k));streaks(k,dt,I*.8);edge("255,255,255",I*.08*k,.12);break}
      case "scary2":{const fl=t<.12||(t>.5&&t<.6);dim(I*(fl?.05:.62));if(fl)center("255,255,255",I*.5,D*.7);vignette(.85*I,.15);edge("150,0,0",I*.22,.22);break}
      case "scary":{const fl=(t>1.2&&t<1.5)||(t>2.1&&t<2.3)||(t%9>6.6&&t%9<6.8);dim(I*(fl?.55:.28));vignette(.75*I,.2);edge("120,0,0",I*.12,.18);break}
      case "glow":edge(O,I*(.1+.04*Math.sin(t*1.2)),.2);break;
      case "saved":{ // オレンジの光が中心から大きく広がり、あたたかい光が残る
        const ring=Math.min(1,t/1.6),ra=Math.max(0,1-ring);
        if(ra>0){ctx.strokeStyle=`rgba(255,200,120,${I*ra*.8})`;ctx.lineWidth=D*.03*(1-ring*.6);ctx.beginPath();ctx.arc(W/2,H/2,D*.6*ring,0,Math.PI*2);ctx.stroke()}
        center("255,170,80",I*(.3*Math.exp(-t/1.2)+.08),D*.55);
        if(!reduce){ctx.save();ctx.translate(W/2,H/2);ctx.rotate(t*.05);const ra2=I*Math.min(1,t/1.5)*.07;
          for(let i=0;i<16;i++){ctx.rotate(Math.PI/8);ctx.fillStyle=`rgba(255,190,110,${ra2})`;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(D*.7,-D*.03);ctx.lineTo(D*.7,D*.03);ctx.closePath();ctx.fill()}ctx.restore()}
        edge(O,I*(.22+.06*Math.sin(t*1.1)),.24);break}
      case "partial":edge("255,160,70",I*Math.min(1,t/1.2)*(.16+.05*Math.sin(t*1.3)),.2);center("255,170,90",I*.08*Math.min(1,t/1.2),D*.4);break;
      case "lost":{const f=Math.min(1,t/2.2);edge(O,I*.25*(1-f),.2);dim(I*.38*f);vignette(I*.3*f);break}
    }
  }
  let last=performance.now();
  function frame(now){
    const dt=Math.min(.05,(now-last)/1000);last=now;ctx.clearRect(0,0,W,H);
    if(power>0){const f=Math.min(1,(now-swap)/SWAP);
      if(prev&&f<1)draw(prev,(now-prev.t0)/1000,dt,1-f);else prev=null;
      draw(cur,(now-cur.t0)/1000,dt,prev?f:1)}
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  // 到着の瞬間：画面全体が白く光り、ゆっくり戻る（1回だけ）
  function whiteout(){if(power<=0||reduce)return;const d=document.createElement("div");d.className="lite-white";d.style.setProperty("--a",String(.92*power));document.body.appendChild(d);setTimeout(()=>d.remove(),1700)}
  return{set,page,whiteout,power:()=>power,setPower(v){power=Math.max(0,Math.min(1,v));lsSet("mirai_lite",String(power))}};
})();
