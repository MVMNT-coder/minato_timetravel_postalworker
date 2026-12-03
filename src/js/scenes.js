/* ===== 画面：体験の流れ（14画面・約2分20秒） =====
   1画面に1つのことだけを出す。ボタンを押すのは「はじめる」「未来を選ぶ」「撮影して送る」の3回。
   ほかは声が終わると自動で進む（下の段の「次へ」の線が残り時間。押せばすぐ進む）。声が流れているあいだはボタンを受け付けない */

// セリフと画面の文字は texts.js（開発者画面 Ctrl+Shift+E で直せる）
const FIG_HTML=`<div class="fig"><canvas id="fig"></canvas></div>`;

/* ---------- 1. 待機：名前 → 今と未来をつなぐ → キャッチコピー → 配達数 をくり返す ---------- */
function pageTitle(){
  clearHist();
  setTimeout(()=>introLines().forEach(l=>VOICE.prepare(l)),3000); // 自己紹介の声を先に作っておく
  SND.mood("base");stopCam();document.body.classList.remove("desat");
  const alive=scene("title",`<section class="sc sc-title">
    <div class="op-frames">
      <div class="op-frame op-title" data-frame><p class="op-en t-display wipe" data-in>TIME-SPACE POST OFFICE</p><h1 class="t-h1 wipe" data-in style="--d:220ms">時空郵便局</h1></div>
      <div class="op-frame" data-frame data-route>
        <div class="route" aria-label="${esc(tx("title.route"))}">
          <div class="route-end" data-in><span class="t-cap">差出し</span><span class="t-num">2026</span></div>
          <div class="route-line"><i class="packet packet--letter" id="pkLetter"></i><i class="packet packet--object" id="pkObject"></i></div>
          <div class="route-end route-to"><span class="t-cap" data-in style="--d:500ms">宛先</span>
            <span class="boxes boxes--year" id="year">${String(YEAR).split("").map((c,i)=>`<b style="--d:${600+i*80}ms">${c}</b>`).join("")}</span></div>
        </div>
        <p class="t-lead route-note" data-in style="--d:900ms">${txHtml("title.route")}</p>
      </div>
      <div class="op-frame" data-frame><p class="op-copy wipe" data-in>${txHtml("title.copy")}</p></div>
      <div class="op-frame" data-frame data-count><div class="op-count" data-in><span id="opCount"></span><p class="t-lead" id="opCountT">${txHtml("title.count")}</p></div></div>
    </div>
    <div class="sc-title-foot">
      <p class="t-cap">${txHtml("title.privacy")}<span id="vvcredit"></span></p>
      <ol class="op-steps" aria-hidden="true"></ol>
    </div>
  </section>`,{status:"受付中"});
  VOICE.credit();
  /* 配達数（スプレッドシートの全員分）。まだ0件のときは、最初の配達を呼びかける文にする */
  const upd=t=>{const n=tallyTotal(t),el=$("#opCount"),tt=$("#opCountT");if(el)el.innerHTML=boxes(String(n).padStart(Math.max(3,String(n).length),"0"));if(tt)tt.innerHTML=txHtml(n>0?"title.count":"title.countZero")};
  upd(tally);tallyListeners.push(upd);loadTally();cleanup.push(()=>{tallyListeners=tallyListeners.filter(f=>f!==upd)});
  // 上下の帯：同じ英語を2組並べて流し、半分進んだら最初に戻す（つなぎ目が見えない）
  const mq=(id,k)=>{const el=$("#"+id),t=esc(tx(k));if(el)el.innerHTML=[0,1].map(()=>`<span class="mq-half">${Array(6).fill(`<span>${t}</span><i></i>`).join("")}</span>`).join("")};
  mq("mqTop","title.mqTop");mq("mqBot","title.mqBot");
  const FRAME=4800,frames=$$("[data-frame]"),stepsEl=$(".op-steps");
  document.documentElement.style.setProperty("--frame",FRAME+"ms");
  const run=el=>{el.classList.remove("is-moving");void el.offsetWidth;el.classList.add("is-moving")};
  // 手紙が2045→2026へ、物が2026→2045へ渡り、宛先の枠が光る（時空をつないでいる）
  const connect=()=>{if(!alive())return;run($("#pkLetter"));
    setTimeout(()=>alive()&&run($("#pkObject")),REDUCE?0:1700);
    setTimeout(()=>{const y=$("#year");if(!alive()||!y)return;y.classList.remove("is-arrived");void y.offsetWidth;y.classList.add("is-arrived")},REDUCE?0:3500)};
  let i=-1;
  const show=()=>{
    if(!alive())return;
    const list=frames; // 4枚とも毎回出す（配達数が0でも出す）
    i=(i+1)%list.length;
    stepsEl.innerHTML=list.map((_,k)=>`<li class="${k===i?"is-on":k<i?"is-done":""}"></li>`).join("");
    frames.forEach(f=>f.classList.toggle("is-on",f===list[i]));
    if(list[i].hasAttribute("data-route"))setTimeout(connect,700);
  };
  show();const iv=setInterval(show,FRAME);cleanup.push(()=>clearInterval(iv));
  setPush(pressLabel("はじめる"),pageIntro);
}

/* ---------- 2〜3. ミナトが話す画面：左にミナト、右にセリフ1つ ---------- */
// 説明の絵：同じ絵が続く画面では、ゆっくりのズームを途中から続ける（画面が変わっても絵が跳ねない）
const KB={};
function pageMinato({page,line,chapter=1,next,hold=1200,idx=0,total=0,art=""}){
  const two=n=>String(n).padStart(2,"0");
  if(art&&KB[art]===undefined)KB[art]=performance.now();
  const kb=art?((performance.now()-KB[art])/1000).toFixed(2):0;
  const alive=scene(page,`<section class="sc sc-minato${art?" has-art":""}">
    ${art?`<div class="mi-art"><img src="${art}" alt="" style="animation-delay:-${kb}s"></div>`:""}
    ${art?"":`<figure class="mi-fig">${FIG_HTML}<figcaption class="t-cap">${esc(tx("intro.who"))}</figcaption></figure>`}
    <div class="mi-body"><div class="mi-meta">${art?`<span class="mi-who"><figure class="mi-fig mi-fig--s">${FIG_HTML}</figure><span class="t-cap">${esc(tx("intro.who"))}</span></span>`:"<span></span>"}${total?`<span class="mi-count">/ ${two(idx)} — ${two(total)} /</span>`:""}</div>
    <p class="mi-line" id="line"${String(line).length>58?" data-long":""}><span class="cur"></span></p></div>
  </section>`,{chapter});
  unmountFig=minatoFigure($("#fig"),{talk:true});
  setNote("ミナトの声");pageFill(300+speechMs(line)+hold);
  // 押したときの決まり（どの画面も同じ）：文字が出ている途中・読み上げ中に押したら、文字を全部出して声を止め、その画面にとどまる。
  // 全部出たあとに押したら、次の画面へ。読み返せないまま先へ飛ばない
  const my0=talkSkip;setPush(null,skipTalk);
  (async()=>{
    await sleep(300);if(!alive())return;
    await ready(line);if(!alive())return;
    let skipped=talkSkip!==my0;
    if(!skipped)[,skipped]=await Promise.all([typeOut($("#line"),line,alive),talk(line)]);
    if(!alive())return;
    if(skipped){$("#line").textContent=line;VOICE.stop();return autoNext(Math.max(3000,readMs(line)),next)}
    autoNext(hold,next);
  })();
  return alive;
}
function pageIntro(){
  const IN=introLines();IN.forEach(l=>VOICE.prepare(l));VOICE.prepare(tx("select.say"));FUTURES.forEach(f=>VOICE.prepare(f.key+"未来"));
  if(!IN.length)return pageSelect();
  // 説明の絵：最後の文＝物を送る、その前＝手紙が届く、それより前＝時空郵便局の窓口
  const ART={counter:"assets/intro/counter.jpg",letters:"assets/intro/letters.jpg",send:"assets/intro/send.jpg"};
  const artOf=k=>{const n=IN.length;return k===n-1?ART.send:(k===n-2&&n>=3)?ART.letters:ART.counter};
  Object.keys(KB).forEach(k=>delete KB[k]);
  const step=k=>{mark(()=>step(k));pageMinato({page:"intro",line:IN[k],idx:k+1,total:IN.length,art:artOf(k),next:k<IN.length-1?()=>step(k+1):pageSelect,hold:k<IN.length-1?700:1000})};
  step(0);
}

/* ---------- 4. 未来を選ぶ：3つの未来が順に光り、光っているときにボタンを押すと決まる ---------- */
function pageSelect(){
  mark(pageSelect);
  const STEP=2800,LAPS=2;
  const alive=scene("select",`<section class="sc sc-select">
    <h2 class="sl-q">${esc(tx("select.q"))}</h2>
    <ol class="sl-cards">${FUTURES.map((f,i)=>`<li class="sl-card" data-i="${i}"><div class="sl-env" data-hand="${f.hand}">${ENV_SVG}<span class="sl-key">${esc(f.key)}</span></div><b class="sl-title">${esc(f.title)}</b><p class="sl-line">${esc(f.line)}</p></li>`).join("")}</ol>
    <p class="t-lead sl-hint">${esc(tx("select.hint"))}</p>
  </section>`,{chapter:1,status:"未来を選択中"});
  const cards=$$(".sl-card");let cur=-1,count=0,done=false,t=null;
  const light=i=>{cur=i;cards.forEach((c,k)=>c.classList.toggle("is-on",k===i));SND.tick();VOICE.stop();VOICE.say(FUTURES[i].key+"未来")};
  const choose=i=>{
    if(done||!alive())return;done=true;clearTimeout(t);clearPush();setNote("");
    setFuture(i);cards.forEach((c,k)=>{c.classList.toggle("is-on",k===i);c.classList.toggle("is-picked",k===i);c.classList.toggle("is-off",k!==i)});
    SND.stamp();
    letterVoices();
    setTimeout(()=>alive()&&pageArrive(),900);
  };
  const tick=async()=>{
    if(done||!alive())return;
    if(count>=FUTURES.length*LAPS){ // 2周しても押されなければ、ミナトが選ぶ
      clearPush();setNote("ミナトの声");await talk(tx("select.pick"));return choose(cur<0?0:cur);
    }
    light(count%FUTURES.length);count++;
    setPush(tx("select.btn"),()=>choose(cur));
    t=setTimeout(tick,STEP);
  };
  // 画面のカードを直接クリックしても選べる（ウェブ・スマホ用）
  cards.forEach((c,i)=>c.addEventListener("click",()=>choose(i)));
  cleanup.push(()=>clearTimeout(t));
  setNote("ミナトの声");
  (async()=>{await sleep(300);if(!alive())return;await ready(tx("select.say"));if(!alive())return;await talk(tx("select.say"));if(!alive()||done)return;setNote("");tick()})();
}
// 選んだ未来の手紙の声を、先に作っておく
function letterVoices(){future.letter.forEach(p=>sentences(p).forEach(s=>VOICE.prepare(s,{story:futureIdx})));VOICE.prepare(future.request,{story:futureIdx});VOICE.prepare(tx("request.shelfSay"))}

/* ---------- 5. 手紙が届く：未来の線画に、封筒が飛んでくる。伝票には差出人だけ ---------- */
function pageArrive(){
  mark(pageArrive);
  const f=future,line=tx("arrive.intro",{name:f.name,city:f.city,age:f.age,work:tx(`f${futureIdx}.work`)});
  VOICE.prepare(line);
  const alive=scene("arrive",`<section class="sc sc-arrive">
    <div class="ar-art" id="art"><div class="env" data-hand="${f.hand}">${ENV_SVG}<span class="env-from">${esc(f.name)}より</span></div></div>
    <div class="ar-slip">
      <div class="field"><span class="field-label">差出人</span><p class="ar-name">${esc(f.name)}</p><p class="t-lead ar-who">${f.age}歳・${esc(f.job)}</p><p class="t-body ar-who">2045年・${esc(f.city)}</p></div>
      <div class="say"><span class="t-cap">ミナト</span><p class="t-lead" id="line"></p></div>
    </div>
  </section>`,{chapter:2,status:"手紙を受信中"});
  const art=worldArtEl(futureIdx);$("#art").prepend(art);drawIn(art,50,800);
  pageFill(1700+speechMs(line)+2800);
  const my0=talkSkip;setPush(null,skipTalk);
  (async()=>{
    await sleep(1700);if(!alive())return;SND.tick();setStatus("2045年と通信中");
    setNote("ミナトの声");await ready(line);if(!alive())return;
    let skipped=talkSkip!==my0;
    if(!skipped)[,skipped]=await Promise.all([typeOut($("#line"),line,alive),talk(line)]);
    if(!alive())return;
    if(skipped){$("#line").textContent=line;VOICE.stop();return autoNext(Math.max(3000,readMs(line)),()=>pageLetter(0))}
    autoNext(2800,()=>pageLetter(0));
  })();
}

/* ---------- 6. 手紙：便せん1枚。差出人の手書きの書体で、読み上げに合わせて1文ずつ文字が浮かび上がる ---------- */
// 文を1文字ずつ <i> に入れる（文字が順に浮かび上がるアニメーション用）
// 手書きの書体にない記号（〜など）は、ふつうの書体で出す
const NO_HAND=/[〜～♪☆★]/;
const inkChars=t=>[...t].map((c,i)=>`<i style="--i:${i}"${NO_HAND.test(c)?' class="lt-fb"':""}>${esc(c)}</i>`).join("");
function letterPage({page,text,hand,to,sign,next,status,chapter,push,slow=false,scary=false}){
  // slow：返信の手紙。ゆっくり読み、文と文のあいだも長めにあける（意味を考えながら読めるように）
  const vo=slow?{story:futureIdx,slow:true,gap:1200}:{story:futureIdx};
  const sent=sentences(text);
  const alive=scene(page,`<section class="sc sc-letter">
    <div class="lt-art" id="ltArt"></div>
    <article class="paper letter" data-hand="${hand}">
      ${to?`<p class="paper-to">${esc(to)}</p>`:""}
      <p class="lt-body">${sent.map(s=>`<span class="lt-s">${inkChars(s)}</span>`).join("")}</p>
      ${sign?`<p class="lt-sign">${esc(sign)}</p>`:""}
    </article>
  </section>`,{chapter,status});
  document.body.dataset.calm="1";
  if(scary){$(".letter").classList.add("is-scary");LITE.set("scary",{force:true});SND.horror()}
  // 左に差出人の世界の絵。右は縦長の便せんで、全文が入る大きさまで文字を小さくする（文字は見えないだけで、場所はとってある）
  const art=worldArtEl(futureIdx);$("#ltArt").append(art);drawIn(art,40,600);
  const pp=$(".letter");
  // はみ出し判定：最後の行（署名）の下端が、便せんの内側（下の余白の上）に収まっているか
  const over=()=>{const last=pp.lastElementChild,pr=pp.getBoundingClientRect(),pb=parseFloat(getComputedStyle(pp).paddingBottom)||0;
    return pp.scrollHeight>pp.clientHeight+1||(last&&last.getBoundingClientRect().bottom>pr.bottom-pb*.4)};
  const fit=()=>{if(!alive())return;pp.style.removeProperty("--fs");let fs=parseFloat(getComputedStyle(pp).fontSize);
    for(let n=0;n<50&&over()&&fs>12;n++){fs*=.96;pp.style.setProperty("--fs",fs+"px")}};
  // 手書きの書体は使われてから読み込まれるので、何度か測り直す
  fit();document.fonts?.ready.then(fit);[300,1000,2500].forEach(ms=>setTimeout(fit,ms));
  setNote(`${future.name}の声`);
  pageFill(700+sent.reduce((a,x)=>a+speechMs(x)*(slow?1.2:1)+(slow?500:0),0)+(push?0:1600));
  (async()=>{
    await sleep(700);
    const els=$$(".lt-s");let rest="";
    for(let i=0;i<sent.length;i++){
      await ready(sent[i],vo);if(!alive())return;
      els[i].classList.add("is-on");if(!i)SND.tick();
      // ホラーの回：最後の1文の前に、長い沈黙。それから鋭い音と光で一気に出す
      if(scary&&i===sent.length-1&&i>0){await sleep(1800);if(!alive())return;SND.sting();LITE.set("scary2",{force:true});els[i].classList.add("is-last")}
      const skipped=await talk(sent[i],vo);if(!alive())return;
      // 途中で押したら、残りの文を全部一度に出して、声を止める（ページは進めない。読んでから次へ）
      if(skipped){VOICE.stop();rest=sent.slice(i).join("");for(let j=i;j<els.length;j++)els[j].classList.add("is-on","is-done");break}
    }
    $(".lt-sign")?.classList.add("is-on");
    if(!alive())return;
    // 返信は、読み終わったらボタンを押して次へ（自動では進まない）
    // 怖い回：読み終わったら、ミナトがひと言で空気を戻す
    if(scary){await sleep(1500);if(!alive())return;const sg=$(".lt-sign");if(sg){sg.classList.add("is-glitch");sg.textContent="いま、あなたのそばより"}await sleep(2200);if(!alive())return;LITE.set("read",{force:true});SND.mood("base");setNote("ミナトの声");const fl=tx("reply.scary");await ready(fl);if(!alive())return;await talk(fl);if(!alive())return}
    if(push){setNote("");nextEl.hidden=true;callPush(push,next)}else autoNext(rest?Math.max(3000,readMs(rest)):1600,next);
  })();
}
function pageLetter(){
  mark(pageLetter);
  letterPage({page:"letter",text:future.letter.join(""),hand:future.hand,to:tx("letter.to"),sign:tx("letter.sign",{name:future.name}),next:pageRequest,status:"2045年と通信中",chapter:2});
}

/* ---------- 8. お願いと選び方 ---------- */
function pageRequest(){
  mark(pageRequest);
  getCam().catch(()=>{}); // カメラを先に起動しておく（撮影の画面ですぐ映るように）
  const f=future;
  const alive=scene("request",`<section class="sc sc-request">
    <p class="t-cap">${esc(tx("request.label",{name:f.name}))}</p>
    <p class="rq-text">${esc(f.request)}</p>
    <div class="rq-call" id="rqCall" hidden><span class="rq-btn" aria-hidden="true"></span><p>${esc(tx("request.ready"))}</p></div>
  </section>`,{chapter:3});
  // 画面はお願いの文だけ（選び方のヒントと棚の案内は、文字が多くなるので出さない。棚の案内はミナトの声で伝える）
  pageFill(500+speechMs(f.request)+speechMs(tx("request.shelfSay"))+speechMs(tx("request.ready")));
  (async()=>{
    setNote(`${f.name}の声`);await sleep(500);if(!alive())return;SND.tick();
    await ready(f.request,{story:futureIdx});if(!alive())return;
    // 途中で押したら、残りの声は読まずに、すぐ「撮影にすすむ」を出す
    let sk=await talk(f.request,{story:futureIdx});if(!alive())return;
    if(!sk){setNote("ミナトの声");await ready(tx("request.shelfSay"));if(!alive())return;sk=await talk(tx("request.shelfSay"));if(!alive())return}
    // 物を選ぶ時間は人それぞれなので、自動では進めない。ボタンを押すまで待つ
    $("#rqCall").hidden=false;SND.tick();
    if(!sk&&tx("request.ready")){await ready(tx("request.ready"));if(!alive())return;await talk(tx("request.ready"));if(!alive())return}
    VOICE.stop();
    setNote("");callPush(tx("request.btn"),pageCamera);
  })();
}

/* ---------- 9. 撮影：カメラが主役。オレンジの枠（郵便番号枠）の中に物を置く ---------- */
async function pageCamera(){
  mark(pageCamera);
  const f=future;
  const alive=scene("camera",`<section class="sc sc-camera">
    <div class="cm-view" id="cam"><video id="v" autoplay playsinline muted></video><i class="cm-box" aria-hidden="true"></i><span class="cm-rec t-data" id="clk"></span></div>
    <div class="cm-side">
      <div class="field"><span class="field-label">${esc(tx("request.label",{name:f.name}))}</span><p class="t-lead">${esc(f.request)}</p></div>
      <p class="t-lead cm-hint" id="camHint">${esc(tx("camera.hint"))}</p>
    </div>
    <input type="file" id="file" accept="image/*" capture="environment" hidden>
  </section>`,{chapter:3,status:"カメラを準備中"});
  document.body.dataset.calm="1";
  const clk=()=>{const c=$("#clk");if(c){const d=new Date();c.innerHTML=digits(`${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,"0")}.${String(d.getDate()).padStart(2,"0")} ${d.toTimeString().slice(0,8)}`)}};
  clk();const iv=setInterval(clk,1000);cleanup.push(()=>clearInterval(iv));
  const fileIn=$("#file");
  fileIn.onchange=e=>{const fl=e.target.files[0];if(!fl)return;const img=new Image();img.onload=()=>{const c=document.createElement("canvas");c.width=img.naturalWidth;c.height=img.naturalHeight;c.getContext("2d").drawImage(img,0,0);URL.revokeObjectURL(img.src);SND.shutter();send(c)};img.src=URL.createObjectURL(fl)};
  try{
    const st=await getCam();
    const v=$("#v");if(!alive()||!v){stopCam();return}
    v.srcObject=st;await v.play().catch(()=>{});
    const shoot=()=>{
      if(!v.videoWidth||!stream){getCam().then(camAttach).catch(()=>{});setPush(tx("camera.btn"),shoot);return}
      const c=document.createElement("canvas");c.width=v.videoWidth;c.height=v.videoHeight;c.getContext("2d").drawImage(v,0,0);
      SND.shutter();flash();send(c);
    };
    if(!alive())return;
    // 映像が止まったら（カメラの切り替え・抜き差し）、開き直してつなぐ
    const watch=setInterval(()=>{if(!alive()){clearInterval(watch);return}
      const live=v.srcObject&&v.srcObject.getVideoTracks().some(t=>t.readyState==="live");
      if(!live){if(!camYielded)getCam().catch(()=>{})}else camAttach()},1500);cleanup.push(()=>clearInterval(watch));
    setStatus("撮影できます");setPush(tx("camera.btn"),shoot);
  }catch(e){
    if(!alive())return;
    const why=e?.name==="NotAllowedError"?"カメラの使用が許可されていません。":e?.name==="NotFoundError"||e?.name==="OverconstrainedError"?"カメラが見つかりません。":"カメラを起動できませんでした。";
    $("#cam").insertAdjacentHTML("beforeend",`<div class="cm-none"><p class="t-lead">${why}</p><p class="t-body">USBカメラの接続を確認してください。${EXHIBIT?"（スタッフ：Ctrl+Shift+S）":"写真を選んで送ることもできます。"}</p><p class="t-cap">${esc(CAM_ERR||camErrName(e))}</p></div>`);
    setStatus("カメラが使えません");
    if(EXHIBIT)setPush(pressLabel("もう一度ためす"),pageCamera);
    else{const pick=()=>{fileIn.click();setPush("写真を選ぶ",pick)};setPush("写真を選ぶ",pick)}
    // カメラが空くのを待って、自動でつなぎ直す（Windowsでは、前に使っていた所が手放すまで数秒かかることがある）
    if(e?.name!=="NotAllowedError"){let n=0;const retry=async()=>{if(!alive()||++n>20)return;try{await getCam();if(alive())pageCamera()}catch{if(alive())setTimeout(retry,3000)}};setTimeout(retry,3000)}
  }
}

/* ---------- 撮った物を送る：撮影した瞬間に、返信と判定をAIに頼み始める（待ち時間を転送の演出で隠す） ---------- */
function send(srcCanvas){
  const img=scaled(srcCanvas,1024),thumb=square(srcCanvas,360),gthumb=crop32(srcCanvas,450);
  pageWarp({img,thumb,gthumb,job:startMission(img,thumb,gthumb)});
}
function startMission(img,thumb,gthumb){
  let done=false;
  const p=(async()=>{
    try{
      if(!window.GAS_URL)throw {code:"no_config"};
      const image=img.toDataURL("image/jpeg",.85).split(",")[1];
      const r=await fetch(window.GAS_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({image,mode:"mission",story:futureIdx,letter:future.letter.join(""),request:future.request,scary:SCARY.roll(),gthumb:gthumb.split(",")[1]}),signal:AbortSignal.timeout(90000)});
      const t=await r.text();let d;
      try{d=JSON.parse(t)}catch{throw {code:"bad_response",detail:"GASからJSON以外の応答（"+r.status+"）。デプロイのアクセス権が「全員」か、URLが /exec で終わっているか確認してください。"}}
      if(!d.ok)throw {code:d.error||"server_error",detail:d.detail};
      if(d.stats)setTally(d.stats);
      const res=d.result;res._row=Number(d.row)||0;
      res.reply=Array.isArray(res.reply)?res.reply:[String(res.reply||"")];
      res._scary=!!res.scary;res._score=Math.max(0,Math.min(100,Number(res.score)||0));res._o=outcomeOf(res._score);
      res.thumb=thumb;
      // 同封の写真は、返信を読んでいるあいだに描いてもらう
      res._illP=fetchIllust(res,res._o,thumb).catch(()=>null);
      res._illP.then(a=>{res._ill=a});
      res.reply.forEach(p=>sentences(p).forEach(s=>VOICE.prepare(s,{story:futureIdx,slow:true})));VOICE.prepare(tx("reply.enclose"),{story:futureIdx,slow:true});
      const rec={wait:ILL.engine()!=="off",row:res._row,outcome:res._o,item:res.item_name,reply:res.reply,reason:res.reason,gap_line:res.gap_line,story:futureIdx,at:Date.now(),thumb:gthumb,report:null};
      res._rec=rec;GAL.remember(rec);
      // 想像図とレポートは、届きしだい左の画面へ（メインの画面が先へ進んでいても）
      res._illP.then(a=>{if(a)shareIll(rec,a);else GAL.illFail(rec)}).catch(()=>GAL.illFail(rec));
      fetchReport(res,rec);
      return{res};
    }catch(e){return{err:e&&e.code?e:{code:"network",detail:String(e&&e.message||e)}}}
    finally{done=true}
  })();
  return{p,done:()=>done};
}

/* ---------- 10. 転送：撮った物が粒子になって2045年へ。年の枠が2026から2045まで進む ---------- */
async function pageWarp(d){
  clearHist(); // 送ったあとは、送る前には戻れない
  const alive=scene("warp",`<section class="sc sc-warp">
    <div class="wp-hd"><span class="status" id="st">${esc(tx("warp.go"))}</span>
      <div class="wp-year"><span class="t-cap">いま通過している年</span><span class="boxes boxes--year" id="yr">${"2026".split("").map(c=>`<b>${c}</b>`).join("")}</span></div></div>
    <div class="wp-stage"><canvas id="txc"></canvas></div>
  </section>`,{chapter:3,status:"2045年へ送信中"});
  // 時空を飛ぶ：10秒。送った物は奥（消失点）へ吸い込まれ、トンネルの枠が手前へ迫ってくる
  const A_SEC=10;FXB.set("warp");LITE.set("warp",{sec:A_SEC,force:true});$("#txc").style.animationDuration=A_SEC+"s";
  const sc=txScene($("#txc"),d.img);cleanup.push(sc.stop);
  const stopW=SND.warp();cleanup.push(stopW);
  const t0=performance.now(),yb=[...$("#yr").children];
  const setYear=y=>String(y).split("").forEach((c,i)=>{if(yb[i].textContent!==c)yb[i].textContent=c});
  const ci=setInterval(()=>{const p=Math.min(.999,(performance.now()-t0)/(A_SEC*1000));setYear(2026+Math.floor(p*(YEAR-2026)))},60);cleanup.push(()=>clearInterval(ci));
  await sleep(A_SEC*1000);if(!alive())return;
  clearInterval(ci);stopW();LITE.power()>0?LITE.whiteout():flash();LITE.set("arrive");SND.arrive();FXB.set("scan");$("#txc").classList.add("is-arrived");sc.arrive();
  setYear(YEAR);$("#yr").classList.add("is-arrived");
  $("#st").textContent=tx("warp.done",{name:future.name});setStatus("2045年に到着");
  await sleep(1800);if(!alive())return;
  pageWait(d);
}

/* ---------- 11. 返事を待つ：封筒が2045年（右）から戻ってくる ---------- */
async function pageWait(d){
  // 返事を待つあいだ：2045年で差出人が小包を開けている映像（くり返し）。返事の封筒が届いたら消える
  const OPEN=["minori","tsumugi","sora"][futureIdx]||"minori";
  const alive=scene("wait",`<section class="sc sc-wait">
    <div class="wt-anim" id="wtAnim"><video src="assets/open/${OPEN}.mp4" poster="assets/open/${OPEN}.jpg" muted autoplay loop playsinline></video></div>
    <div class="wt-env" id="wtEnv" data-hand="${future.hand}">${ENV_SVG}<span class="env-from">${esc(future.name)}より</span></div>
    <p class="wt-msg" id="wtMsg">${esc(tx("wait.wait",{name:future.name}))}</p>
  </section>`,{chapter:4,status:"2045年と通信中"});
  const t0=performance.now();
  const {res,err}=await d.job.p;if(!alive())return;
  if(err||!res)return fail(err);
  const left=1600-(performance.now()-t0);if(left>0)await sleep(left);if(!alive())return;
  $("#wtAnim").classList.add("is-out");await sleep(500);if(!alive())return;
  $("#wtMsg").textContent=tx("wait.done2",{name:future.name,item:res.item_name&&res.item_name!=="よくわからない物"?res.item_name:"送った物"});
  // 封筒（とその上のボタン）は、下の文の上端より上に必ず収める（文が2行になっても重ならないように）
  {const env=$("#wtEnv"),sc=$(".sc-wait"),sr=sc.getBoundingClientRect(),mt=$("#wtMsg").getBoundingClientRect().top-sr.top,h=env.offsetHeight*1.08,gap=sr.height*.06;
   const cy=Math.max(h/2+8,Math.min(sr.height*.42,mt-gap-h/2));env.style.top=cy+"px"}
  $("#wtEnv").classList.add("is-in");SND.tick();LITE.set("arrive");
  await sleep(1300);if(!alive())return;
  // ボタンを押したら返信を読む。ボタンは手紙の上に出す（下のボタンは隠す。物理ボタンはそのまま効く）
  callPush(tx("wait.btn"),()=>pageReply(res));pushEl.hidden=true;
  const b=document.createElement("button");b.type="button";b.className="cta is-call wt-cta";
  b.innerHTML=`<span class="cta-key" aria-hidden="true"></span><span>${esc(tx("wait.btn"))}</span>`;
  b.onclick=firePush;const sc=$(".sc-wait");sc.appendChild(b);
  const er=$("#wtEnv").getBoundingClientRect(),sr=sc.getBoundingClientRect();
  b.style.left=(er.left+er.width/2-sr.left)+"px";b.style.top=(er.top+er.height/2-sr.top)+"px";
}

/* ---------- 12. 返信の手紙：便せん1枚。最後に「写真を1枚、同封します。」 ---------- */
function pageReply(r){
  mark(()=>pageReply(r));VOICE.setExtra(r.yomi);
  letterPage({page:"reply",text:r.reply.join("")+(r._scary?"":tx("reply.enclose")),hand:future.hand,to:tx("reply.to"),sign:tx("letter.sign",{name:future.name}),next:()=>pagePhoto(r),status:"返事を受信中",chapter:4,push:tx("reply.btn"),slow:true,scary:!!r._scary});
}

/* ---------- 13. 同封の写真：想像図を大きく見せるだけ ---------- */
function pagePhoto(r){
  mark(()=>pagePhoto(r));
  const alive=scene("photo",`<section class="sc sc-photo">
    <div class="ph-view" id="ill"></div>
    <div class="ph-cap"><p class="t-cap" id="phCap">${esc(tx("photo.cap"))}</p><p class="ph-note" id="phNote">${esc(tx("photo.note"))}</p></div>
  </section>`,{chapter:4,status:"写真を受信中"});
  document.body.dataset.calm="1";
  let shown=false;
  const cap=(c,n)=>{$("#phCap").textContent=c;$("#phNote").textContent=n;$("#phNote").hidden=!n};
  const put=art=>{
    if(!alive()||shown||!art)return;shown=true;
    const box=$("#ill");box.classList.remove("is-waiting");box.innerHTML="";box.insertAdjacentHTML("afterbegin",`<div class="ill-out" id="inPh"></div>`);
    const a=art.cloneNode?art.cloneNode(true):art;$("#inPh").append(a);if(a.tagName!=="IMG")drawIn(a,45,700);
    $(".ph-cap").classList.remove("is-wait");cap(tx("photo.cap"),tx("photo.note"));setStatus("写真が届きました");LITE.set("arrive");
  };
  // 想像図が間に合わなければ、差出人の世界の絵を出す（想像図はあとで左の画面に届く）
  const fallback=()=>{if(!alive()||shown)return;const box=$("#ill");box.classList.remove("is-waiting");box.innerHTML="";const art=worldArtEl(futureIdx);box.append(art);drawIn(art,50,800);LITE.set("none");
    $(".ph-cap").classList.remove("is-wait");cap(tx("photo.fbCap",{name:future.name}),tx("photo.fbNote"))};
  // 写真を見せる時間は、スタッフ用パネルで変えられる（既定10秒）
  const showFor=()=>{nextReset();pageFilled=false;autoNext(IDLE.photoSec()*1000,()=>pageVerdict(r))};
  if(r._ill){put(r._ill);showFor();return}
  // まだ届いていなければ、ミナトが探しに行っている間、最大25秒待つ（押せば待たずに次へ）
  const WAIT=25000;
  const box=$("#ill");box.classList.add("is-waiting");box.append(worldArtEl(futureIdx));
  box.insertAdjacentHTML("beforeend",`<div class="ph-wait" aria-hidden="true"><i></i><i></i><i></i></div>`);
  $(".ph-cap").classList.add("is-wait");cap(tx("photo.waitCap"),tx("photo.waitNote"));setStatus("写真を探しています");LITE.set("pulse");
  setPush(null,()=>pageVerdict(r));nextEl.textContent=tx("photo.waitSkip");nextEl.hidden=false;nextFill(1,WAIT);
  // 見つからなかったときも、探しに行っている様子は最低6秒見せてから「見つからなかった」にする（すぐ切り替わると何が起きたかわからない）
  const t0=performance.now(),MIN_WAIT=6000;
  const giveUp=()=>{if(!alive()||shown)return;clearTimeout(t);const rest=MIN_WAIT-(performance.now()-t0);
    if(rest>0){setTimeout(giveUp,rest);return}
    fallback();setStatus("写真は見つからなかった");showFor()};
  const t=setTimeout(giveUp,WAIT);cleanup.push(()=>clearTimeout(t));
  (r._illP||Promise.resolve(null)).then(a=>{if(!alive()||shown)return;if(!a)return giveUp();clearTimeout(t);put(a);showFor()});
}

/* ---------- 15. 判定：3段階のどれになったかと、理由 ---------- */
// 判定と「あなたの当たり前」を見せる時間（同封の写真はスタッフ用パネルで変える。既定10秒）
const SCREEN_MS=10000;
function outcomeOf(n){return n>=75?"saved":n>=50?"partial":"lost"}
const VERDICT={saved:n=>tx("verdict.saved",{name:n}),partial:n=>tx("verdict.partial",{name:n}),lost:n=>tx("verdict.lost",{name:n})};
// 声はミナトが伝え聞いた形で言う（画面の文字は VERDICT のまま）
const VERDICT_SAY={saved:n=>tx("verdict.savedSay",{name:n}),partial:n=>tx("verdict.partialSay",{name:n}),lost:n=>tx("verdict.lostSay",{name:n})};
const VERDICT_SHORT={saved:"変わった",partial:"ちょっと変わった",lost:"変わらなかった"};
function pageVerdict(r){
  mark(()=>pageVerdict(r));
  const o=r._o,txt=VERDICT[o](future.name),cut=txt.indexOf("、"),a=cut>=0?txt.slice(0,cut+1):txt,b=cut>=0?txt.slice(cut+1):"",say=VERDICT_SAY[o](future.name);
  VOICE.prepare(say);
  const alive=scene("verdict",`<section class="sc sc-verdict" data-o="${o}">
    <ol class="vd-scale" aria-label="判定の3段階">${["saved","partial","lost"].map(k=>`<li class="${k===o?"is-on":""}">${VERDICT_SHORT[k]}</li>`).join("")}</ol>
    <h2 class="vd-text"><span>${esc(a)}</span>${b?`<span>${esc(b)}</span>`:""}</h2>
    ${r.reason?`<p class="vd-reason">${esc(r.reason)}</p>`:""}
  </section>`,{chapter:4,status:"判定"});
  o==="lost"?SND.lose():SND.win(o==="saved");SND.mood(o);FXB.set(o);LITE.set(o);
  if(o==="lost")setTimeout(()=>{if(alive())document.body.classList.add("desat")},600);
  setNote("ミナトの声");
  // 判定は10秒見せる（「次へ」で先に進める）
  const t0=performance.now();
  pageFill(SCREEN_MS);setPush(null,()=>pageGap(r));
  (async()=>{await sleep(800);if(!alive())return;await talk(say);if(!alive())return;autoNext(Math.max(2600,SCREEN_MS-(performance.now()-t0)),()=>pageGap(r))})();
}

/* ---------- 16. あなたの当たり前：ギャップを1文。そのカードが左の画面へ飛んでいく ---------- */
function pageGap(r){
  mark(()=>pageGap(r));VOICE.setExtra(r.yomi);
  const o=r._o,line=r.gap_line||"",lead=tx("gap.lead"),tail=tx(o==="lost"?"gap.tailLost":"gap.tail");
  // 画面の文字をそのまま読む：「あなたの世界では当たり前の、」＋あなたの当たり前＋「それが、2045年ではめずらしい。」
  const say=line?[lead,line,tail].join(""):"";
  VOICE.prepare(say);
  const alive=scene("gap",`<section class="sc sc-gap" data-o="${o}">
    <article class="gp-card" id="gpCard">
      ${lead?`<p class="gp-lead">${esc(lead)}</p>`:""}
      <p class="gp-line">${esc(line)}</p>
      ${tail?`<p class="gp-tail">${esc(tail)}</p>`:""}
      <p class="t-body gp-from">${esc(future.name)}さんへの配達${r._row>1?`（${r._row-1}通目）`:""}</p>
    </article>
    <p class="gp-note" id="gpNote" hidden><span class="gp-arrow" aria-hidden="true">←</span>${esc(tx("gap.note"))}</p>
  </section>`,{chapter:4,status:"配達完了"});
  const t0=performance.now();
  pageFill(SCREEN_MS);
  (async()=>{
    setNote("ミナトの声");await sleep(700);if(!alive())return;
    if(say){await ready(say);if(!alive())return;await talk(say);if(!alive())return}
    setNote("");await sleep(600);if(!alive())return;
    $("#gpCard").classList.add("is-fly");const sw=SND.warp();setTimeout(sw,800);cleanup.push(sw);
    if(r._rec&&!r._flown){r._flown=1;GAL.fly(r._rec)} // 戻ってきたときは、もう一度飛ばさない
    await sleep(900);if(!alive())return;
    $("#gpNote").hidden=false;
    // ボタンを押すと、別の未来を選ぶ画面へ。押されなければ、この画面を10秒見せてから最初の画面へ（ボタンが出てから最低5秒）
    // 案内が出てから10秒は残す。押しボタン（いちばん目立つオレンジ）は「最初から」。「別の未来の手紙を読む」はその右に控えめに
    const back=setTimeout(()=>alive()&&pageTitle(),10000);cleanup.push(()=>clearTimeout(back));
    callPush(tx("gap.restart"),()=>{clearTimeout(back);clearHist();pageTitle()});
    const other=document.createElement("button");other.type="button";other.className="btn-quiet gp-top";other.textContent=tx("gap.btn");
    other.onclick=()=>{clearTimeout(back);clearHist();pageSelect()};pushEl.after(other);cleanup.push(()=>other.remove());
  })();
}

/* ---------- 送れなかったとき ---------- */
function fail(e){
  SND.error();
  const code=e?.code;
  const msg=code==="rate_limited"?"混み合っています。少し待ってから、もう一度送ってください。"
    :code==="no_config"?"送り先が設定されていません（config.js の GAS_URL を設定してください）。"
    :code==="bad_image"?"写真をうまく受け取れませんでした。もう一度撮ってください。"
    :"2045年へ送れませんでした。もう一度送ってください。";
  scene("error",`<section class="sc sc-end">
    <h2 class="t-h2">${esc(msg)}</h2>
    ${e?.detail?`<p class="t-cap er-detail">詳細：${esc(e.detail)}</p>`:""}
  </section>`,{chapter:3,status:"送信できませんでした"});
  setPush(pressLabel("もう一度撮る"),pageCamera);
}
