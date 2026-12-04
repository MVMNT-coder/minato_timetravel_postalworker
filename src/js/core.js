/* 共通：短い関数、展示モード、物理ボタン、画面の切り替え、声 */
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const card=$("#card");
let stream=null,unmountFig=null,cleanup=[];
/* 展示モード：URLに ?exhibit=1 を付けて開く（カメラを開いたままにし、自動で最初の画面に戻る） */
const EXHIBIT=(()=>{try{const fq=new URLSearchParams(location.search).get("fx");if(fq!==null&&fq!=="0")localStorage.setItem("mirai_exhibit","1");const q=new URLSearchParams(location.search).get("exhibit");if(q!==null)localStorage.setItem("mirai_exhibit",q==="0"?"0":"1");return localStorage.getItem("mirai_exhibit")==="1"}catch{return new URLSearchParams(location.search).get("exhibit")==="1"}})();
if(EXHIBIT)document.body.classList.add("exhibit");
/* 演出ありモード：?fx=1（展示モードもONになる）。画面を少し縮め、外周を演出に使う */
const FXMODE=(()=>{try{const q=new URLSearchParams(location.search).get("fx");if(q!==null){localStorage.setItem("mirai_fx",q==="0"?"0":"1");if(q!=="0"){localStorage.setItem("mirai_exhibit","1");document.body.classList.add("exhibit")}}return localStorage.getItem("mirai_fx")==="1"}catch{return new URLSearchParams(location.search).get("fx")==="1"}})();
function lsGet(k,d){try{const v=localStorage.getItem(k);return v===null?d:v}catch{return d}}
function lsSet(k,v){try{localStorage.setItem(k,v)}catch{}}
function esc(s){return String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const REDUCE=matchMedia("(prefers-reduced-motion: reduce)").matches;

/* 数字を1文字ずつ同じ幅の箱に入れる（Nidus Sans の数字は幅がそろっていないため） */
function digits(s){return [...String(s)].map(c=>/[0-9]/.test(c)?`<i>${c}</i>`:c===":"?`<i class="sep">:</i>`:esc(c)).join("")}
/* 郵便番号枠：数字を1文字ずつ四角に入れる（宛先・件数・配達番号） */
function boxes(s,cls=""){return `<span class="boxes ${cls}" aria-label="${esc(s)}">${[...String(s)].map(c=>`<b>${esc(c)}</b>`).join("")}</span>`}

/* ===== 下の段：押す場所・自動で進む・話している人 =====
   ボタンを押す必要があるのは「はじめる」と「撮影」だけ。ほかの画面は声が終わると自動で進む */
let pushAct=null,lastPush=0;
const pushEl=$("#push"),nextEl=$("#next"),noteEl=$("#note");
// 押すボタンの言葉。展示では物理ボタンを押すので「ボタンを押して、〜」にする
const pressLabel=v=>EXHIBIT?`ボタンを押して、${v}`:v;
/* label があるとオレンジのボタンを出す。label が空でも fn があれば、ボタンで先へ進める（表示はしない） */
function setPush(label,fn){
  pushAct=fn;pushEl.classList.remove("is-call");
  pushEl.hidden=!label;if(label)$("#pushL").textContent=label;
  nextEl.hidden=true;nextEl.removeAttribute("data-auto");
}
function clearPush(){setPush(null,null)}
// ボタンを押すまで待つ画面：オレンジのボタンが波打って「ここを押す」と知らせる
function callPush(label,fn){setPush(label,fn);pushEl.classList.add("is-call")}
/* 話している人：声が流れているあいだ、下の段に出す。ボタンを押すと次の読み上げへ進む（talk） */
function setNote(text){noteEl.hidden=!text;$("#noteL").textContent=text||""}
/* 押すまで待つ：自動では進まない。「次へ」を押したときだけ fn を呼ぶ（手紙・同封の写真など、じっくり見てほしい画面） */
function waitNext(fn,label="次へ"){if(typeof nextReset==="function")nextReset();setNote("");setPush(null,fn);nextEl.textContent=label;nextEl.hidden=false}
/* 自動で次へ：ms 後に fn を呼ぶ。ボタン（物理ボタンも）を押せばすぐ進む。下の線が残り時間 */
function autoNext(ms,fn,label="次へ"){
  let done=false;const go=()=>{if(done)return;done=true;clearTimeout(t);fn()};
  const t=setTimeout(go,ms);cleanup.push(()=>{done=true;clearTimeout(t)});
  setNote("");setPush(null,go);
  nextEl.textContent=label;nextEl.hidden=false;
  // いまの位置から、次の画面へ進むちょうどその時に満ちきるように
  nextTo(1,ms);
  go.cancel=()=>{done=true;clearTimeout(t);clearPush()};
  return go;
}
// 声が出ないときに、読み終わるまで待つ目安（ゲームに慣れていない人が読める速さ）
const readMs=t=>String(t).length*140+1200;
function pushCodes(){try{const c=JSON.parse(lsGet("mirai_push_codes","null"));if(Array.isArray(c)&&c.length)return c}catch{}return["Enter","NumpadEnter","Space"]}
function firePush(){
  const now=performance.now();if(now-lastPush<800)return; // 連打・二重入力を防ぐ
  lastPush=now;SND.unlock();
  if(GAL.isOpen()){GAL.close();pageTitle();return}
  const f=pushAct;if(!f)return;
  pushAct=null; // 実行中は次の入力を受け付けない（次の画面で登録し直す）
  pushEl.classList.add("is-hit");setTimeout(()=>pushEl.classList.remove("is-hit"),220);
  f();
}
document.addEventListener("click",e=>{if(e.target.closest("#push,#next"))firePush();else if(e.target.closest("#back"))goBack()});
/* ===== 戻る：一つ前の画面へ =====
   画面を開くたびに mark() で「その画面をもう一度開く方法」を積む。物を送ったあと（転送）からは、送る前には戻れない */
let HIST=[],lastBack=0;
const backEl=$("#back");
function mark(fn){HIST.push(fn);if(HIST.length>40)HIST.shift();backEl.hidden=HIST.length<2}
function clearHist(){HIST=[];backEl.hidden=true}
function goBack(){
  const now=performance.now();if(now-lastBack<800||HIST.length<2)return;lastBack=now;
  SND.unlock();HIST.pop();HIST.pop()();
}
function backCodes(){try{const c=JSON.parse(lsGet("mirai_back_codes","null"));if(Array.isArray(c)&&c.length)return c}catch{}return["Backspace","ArrowLeft"]}
document.addEventListener("keydown",e=>{
  if(staffOpen()||e.ctrlKey||e.metaKey||e.altKey)return;
  if(backCodes().includes(e.code)&&!pushCodes().includes(e.code)){e.preventDefault();if(!e.repeat)goBack();return}
  if(!pushCodes().includes(e.code))return;
  e.preventDefault();e.stopPropagation();
  if(e.repeat)return; // 長押しの連続入力は無視
  firePush();
},true);

/* ===== 画面の切り替え =====
   scene() は、その画面がまだ表示されているかを返す関数（alive）を返す。画面が変わると false になる */
let SCENE=0;
// 「次へ」の背景：左から色がゆっくり満ちていく（--p：0〜1、--dur：かける時間）。満ちきると次へ進む目安
// CSSのアニメーションはボタンが隠れているあいだ進まず、出た瞬間に一気に満ちてしまうので、時間から毎フレーム計算する
let FILL={p0:0,p1:0,t0:0,d:0};
function nextNow(){const k=FILL.d?Math.min(1,(performance.now()-FILL.t0)/FILL.d):1;return FILL.p0+(FILL.p1-FILL.p0)*k}
function nextFill(p,ms){FILL={p0:nextNow(),p1:p,t0:performance.now(),d:Math.max(0,ms|0)}}
function nextReset(){FILL={p0:0,p1:0,t0:0,d:0};nextEl.style.setProperty("--p",0)}
(function loop(){nextEl.style.setProperty("--p",nextNow().toFixed(4));requestAnimationFrame(loop)})();
// 今の位置から p まで、ms かけて満ちる
const nextTo=nextFill;
// ページ全体で1回だけ満ちる（読み上げの文ごとには動かさない）。ms＝そのページを見せるおおよその時間
let pageFilled=false;
const speechMs=t=>SND.isOn()?String(t).length*150+sentences(t).length*700+300:readMs(t);
// 読み上げのあいだは9割まで（声が長引いても先に満ちきらない）。残りは autoNext が進む時間ぴったりで満たす
function pageFill(ms){pageFilled=true;nextReset();nextFill(.9,ms)}
function render(html){
  clearPush();setNote("");VOICE.stop();nextReset();pageFilled=false;
  if(unmountFig){unmountFig();unmountFig=null}
  cleanup.forEach(f=>{try{f()}catch{}});cleanup=[];
  document.body.dataset.calm="";card.dataset.page="";
  card.classList.remove("is-in");void card.offsetWidth;card.innerHTML=html;card.classList.add("is-in");
  const id=++SCENE;return()=>id===SCENE;
}
function setChapter(n){
  const ol=$("#chapters");ol.hidden=!n;
  [...ol.children].forEach((li,i)=>{li.classList.toggle("is-on",i===n-1);li.classList.toggle("is-done",i<n-1)});
}
function setStatus(t){$("#barStatus").textContent=t}
function scene(page,html,{chapter=0,status="2045年と通信中"}={}){
  const alive=render(html);card.dataset.page=page;if(typeof LITE!=="undefined")LITE.page(page);setChapter(chapter);setStatus(status);
  $(".stage.app").classList.toggle("is-title",page==="title");
  return alive;
}

/* ===== 声 =====
   talk：話し終わると解決する。音なし・声が出ないときは、読める時間だけ待つ */
/* 読み上げの途中でボタンを押すと、その読み上げを飛ばして次へ進む。
   talkSkip は飛ばした回数。読み上げと文字出しは、始めたときの値と違えば、すぐ終わる */
let talkSkip=0;
function skipTalk(){talkSkip++;VOICE.stop()}
// 文と文のあいだの間（ま）。どの声も、1文ずつ区切って、同じだけあけて読む
const GAP_MS=700;
async function talk(text,opt={}){
  const my=talkSkip,gap=opt.gap??GAP_MS;
  // 読み上げ中もボタンを受け付ける（押すと次の読み上げへ）。ウェブでは下の段に「次へ」を出す
  setPush(null,skipTalk);nextEl.textContent="次へ";nextEl.hidden=false;
  const wait=async ms=>{const t0=performance.now();while(performance.now()-t0<ms&&talkSkip===my)await sleep(50)};
  for(const s of sentences(text).map(x=>x.trim()).filter(Boolean)){
    const t0=performance.now();
    await Promise.race([VOICE.say(s,opt),sleep(readMs(s)*2+4000)]);
    if(talkSkip!==my)return true; // 飛ばされた
    if(!SND.isOn())await wait(readMs(s)-(performance.now()-t0)); // 音なしのときは、読む時間をとる
    await wait(gap);
    if(talkSkip!==my)return true;
  }
  return false;
}
// 文字を1つずつ出す（読み上げを飛ばしたら、残りを一度に出す）
async function typeOut(el,text,alive){
  const my=talkSkip;
  for(let i=1;i<=text.length;i++){
    if(!alive())return;
    if(talkSkip!==my){el.innerHTML=esc(text);return}
    el.innerHTML=esc(text.slice(0,i))+'<span class="cur"></span>';
    if(i%2)SND.type();
    await sleep("。、？！".includes(text[i-1])?300:REDUCE?0:52);
  }
}
// 先に音声を作っておき、話し始めの待ちをなくす（最大2.5秒まで待つ）
const ready=(text,opt)=>Promise.race([VOICE.prepare(text,opt),sleep(2500)]);
