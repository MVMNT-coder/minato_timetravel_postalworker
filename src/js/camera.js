/* ===== カメラ：開け閉めはすべてこのファイルの中だけで行う =====
   Windows（とくにソニーのカメラ）で安定させるための決まり
   1. 同時に2回開かない。開いている途中に頼まれたら、その結果を待つ。開いたのに使わなかった映像は必ず止める
   2. 開いたら、最初の1コマが届くまで確かめる（「開けたのに真っ黒」を失敗として扱い、開き直す）
   3. 頼み方は毎回同じ（スタッフ用パネルの診断で決めたもの。なければ 1280×720 目安 → 指定なし）。
      写真は1024pxに縮めて送るので、1280×720で足りる。大きく頼むほどUSBの帯域とカメラの熱の負担が増える
   4. カメラは名前で選ぶ（IDはChromeの起動のしかたで変わる）。前に使った名前 → 内蔵以外 → 最初の1台
   5. 撮影が終わったらカメラを閉じる（ソニーのカメラは開きっぱなしだと熱で止まることがある）。
      次のお客さんがお願いの画面に来たら開き直す。スタッフ用パネルで「開いたままにする」にも変えられる
   6. 映像が止まったら（線が抜けた・熱で止まった）、カメラが要る画面にいる間は自動で開き直す
   7. 起動したときに1回だけ開いて確かめ、待機画面の隅にスタッフ向けの状態を出す（お客さんが来る前に気づけるように） */

let CAM_ERR="",CAM_INFO="",camYielded=false;
const CAM_STATE={status:"none",label:"",msg:""}; // none / opening / live / closed / error
const BUILTIN=/integrated|built-?in|facetime|内蔵|front|back camera/i;
const camErrName=e=>e?.name||e?.code||String(e||"");
const CAM_DEFAULT=[{width:{ideal:1280},height:{ideal:720}},{}];
const CAM_TRY=[
  ["指定なし",{}],
  ["1920×1080",{width:{exact:1920},height:{exact:1080}}],
  ["1280×720",{width:{exact:1280},height:{exact:720}}],
  ["1024×576",{width:{exact:1024},height:{exact:576}}],
  ["640×480",{width:{exact:640},height:{exact:480}}],
  ["640×360",{width:{exact:640},height:{exact:360}}],
  ["1280×720・30fps",{width:{exact:1280},height:{exact:720},frameRate:{exact:30}}],
  ["1024×576・30fps",{width:{exact:1024},height:{exact:576},frameRate:{exact:30}}]];
const camKeep=()=>lsGet("mirai_cam_keep","0")==="1";
function camSizes(){const k=lsGet("mirai_cam_size","");const hit=CAM_TRY.find(x=>x[0]===k);return hit?[hit[1]]:CAM_DEFAULT}

async function listCams(){try{return (await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==="videoinput")}catch{return[]}}
// 使うカメラを名前で選ぶ
async function camPick(){
  const cams=await listCams();if(!cams.length||!cams[0].deviceId)return {id:"",label:""};
  const nm=lsGet("mirai_cam_label","");
  const c=(nm&&cams.find(x=>x.label===nm))||cams.find(x=>x.label&&!BUILTIN.test(x.label))||cams[0];
  return {id:c.deviceId,label:c.label||""};
}

let camGen=0,camOpening=null,camNeed=false;
function camSet(status,msg=""){CAM_STATE.status=status;CAM_STATE.msg=msg;CAM_STATE.label=stream?.getVideoTracks()[0]?.label||CAM_STATE.label;camBadge()}
function releaseCam(){camGen++;camNeed=false;if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}if(CAM_STATE.status==="live")camSet("closed")}
// 待機画面に戻ったときなど。開いたままにする設定なら閉じない
function stopCam(){if(!camKeep()||!EXHIBIT)releaseCam();else camNeed=false}

// 最初の1コマが届くまで待つ（届かなければ失敗）
function camFirstFrame(s,ms=5000){return new Promise((ok,ng)=>{
  const v=document.createElement("video");v.muted=true;v.playsInline=true;v.srcObject=s;
  const end=r=>{clearTimeout(t);v.srcObject=null;r()};
  const t=setTimeout(()=>end(()=>ng({name:"NoFrames"})),ms);
  const chk=()=>{const w=v.videoWidth,h=v.videoHeight;if(w>0)end(()=>ok({w,h}))};
  v.onloadedmetadata=chk;v.onresize=chk;v.play().catch(()=>{});const iv=setInterval(()=>{if(v.videoWidth>0){clearInterval(iv);chk()}},100);setTimeout(()=>clearInterval(iv),ms);
})}

// 1回だけ開く（頼み方ごとに、間をあけて最大3回）
async function openCam(id,gen){
  let last=null;
  for(const size of camSizes()){
    for(let tryNo=0;tryNo<3;tryNo++){
      if(gen!==camGen)throw {name:"Released"};
      let s=null;
      try{
        s=await navigator.mediaDevices.getUserMedia({video:id?{...size,deviceId:{exact:id}}:size,audio:false});
        const f=await camFirstFrame(s);
        const t=s.getVideoTracks()[0];if(!t||t.readyState!=="live")throw {name:"TrackEnded"};
        if(gen!==camGen){s.getTracks().forEach(x=>x.stop());throw {name:"Released"}}
        CAM_INFO=`${f.w}×${f.h}`;CAM_ERR="";
        return s;
      }catch(e){
        if(s)s.getTracks().forEach(x=>x.stop());
        if(e?.name==="Released")throw e;
        last=e;CAM_ERR=camErrName(e);
        if(e?.name==="NotAllowedError"||e?.name==="NotFoundError")throw e; // 試しても同じ
        if(e?.name==="OverconstrainedError")break;                           // この頼み方は合わない：次の頼み方へ
        await sleep(1000*(tryNo+1));                                          // ほかが手放すのを待って、もう一度
      }
    }
  }
  throw last||{name:"NotReadableError"};
}

// カメラを使う側が呼ぶ。すでに映っていればそれを返し、開いている途中ならその結果を待つ
function getCam(){
  if(typeof ARCHIVE_ONLY!=="undefined"&&ARCHIVE_ONLY)return Promise.reject({code:"archive_view"});
  if(!navigator.mediaDevices?.getUserMedia)return Promise.reject({code:"no_api"});
  camNeed=true;camYielded=false;
  if(stream&&stream.getVideoTracks().some(t=>t.readyState==="live"))return Promise.resolve(stream);
  if(camOpening)return camOpening;
  const gen=camGen;
  camOpening=(async()=>{
    try{
      camSet("opening");camBC?.postMessage({type:"want"});await sleep(200);
      const pick=await camPick();
      const s=await openCam(pick.id,gen);
      if(stream&&stream!==s)stream.getTracks().forEach(t=>t.stop());
      stream=s;
      const t=s.getVideoTracks()[0];if(t?.label)lsSet("mirai_cam_label",t.label);
      t.onended=()=>{if(stream!==s)return;stream=null;CAM_ERR="カメラが止まりました";camSet("error","カメラが止まりました");camRevive()};
      camSet("live");camAttach();
      return s;
    }catch(e){
      if(e?.name!=="Released")camSet("error",camWhy(e));else if(!stream)camSet("closed");
      throw e;
    }finally{camOpening=null}
  })();
  return camOpening;
}
// 止まったカメラを、要る画面にいる間だけ開き直す（3秒おき）
let camReviveT=null;
function camRevive(){clearTimeout(camReviveT);if(!camNeed||camYielded)return;camReviveT=setTimeout(()=>{if(!camNeed||camYielded||stream)return;getCam().catch(()=>camRevive())},3000)}

// 撮影の画面の映像を、いまのカメラにつなぐ
function camAttach(){const v=$("#v");if(v&&stream&&v.srcObject!==stream){v.srcObject=stream;v.play().catch(()=>{})}}
function camLabel(){return stream?.getVideoTracks()[0]?.label||"未接続"}

// 失敗の理由を、スタッフが次に何をすればよいかの形で返す
function camWhy(e){
  const n=camErrName(e),lb=CAM_STATE.label||lsGet("mirai_cam_label","");
  if(/imaging edge/i.test(lb)&&(n==="NotReadableError"||n==="NoFrames"))return "Imaging Edge Webcam で開けません。スタートメニュー →「Imaging Edge Webcam」→「USB Reset」→ カメラの電源を入れ直す";
  return ({NotReadableError:"ほかのアプリがカメラを使っているか、カメラが応答しません（カメラの電源・USBの抜き差し）",
    NoFrames:"カメラは開いたが映像が届きません（カメラのUSB設定・ケーブル）",
    TrackEnded:"開いた直後に止まりました（ケーブル・カメラのUSB設定）",
    NotAllowedError:"Chromeでカメラが許可されていません",
    NotFoundError:"カメラが見つかりません（USBの接続）",
    OverconstrainedError:"このカメラで使える大きさがありません（スタッフ用パネルで「カメラを診断」）"})[n]||n;
}

// 複数のウィンドウ（消し忘れたタブなど）で取り合わない：使う側が知らせ、ほかは手放して取り返さない
const camBC=("BroadcastChannel" in window)?new BroadcastChannel("mirai_cam"):null;
if(camBC)camBC.onmessage=e=>{if(e.data?.type==="want"&&(stream||camOpening)){releaseCam();camYielded=true;CAM_ERR="別のウィンドウがカメラを使っています";camSet("error",CAM_ERR)}};
// ウェブ版：見えなくなったタブはカメラを手放す（展示では、ほかの窓に隠れただけで切れないように対象外）
document.addEventListener("visibilitychange",()=>{if(document.hidden&&!EXHIBIT)releaseCam()});

// 頼み方を総当たりで試して、開けるものを覚える（スタッフ用パネルの「カメラを診断」）
async function camDiagnose(id,log){
  if(camOpening)await camOpening.catch(()=>{});
  releaseCam();await sleep(800);const out=[];const gen=camGen;
  for(const [name,c] of CAM_TRY){
    if(gen!==camGen)break;
    let s=null,res;
    try{s=await navigator.mediaDevices.getUserMedia({video:id?{...c,deviceId:{exact:id}}:c,audio:false});const f=await camFirstFrame(s,4000);res=`○ ${f.w}×${f.h}`}
    catch(e){res="× "+camErrName(e)}
    if(s)s.getTracks().forEach(t=>t.stop());
    out.push(`${name}：${res}`);log(out.join("\n"));
    await sleep(700);
  }
  // 開けた中で、1280px前後（大きすぎず小さすぎない）を優先して覚える
  const okList=out.filter(x=>x.includes("○")).map(x=>({name:x.split("：")[0],w:parseInt(x.split("○ ")[1])}));
  const best=okList.sort((a,b)=>Math.abs(a.w-1280)-Math.abs(b.w-1280))[0];
  if(best)lsSet("mirai_cam_size",best.name);else lsSet("mirai_cam_size","");
  return out;
}

// 待機画面の隅のスタッフ向け表示（展示モードだけ）
function camBadge(){
  if(!EXHIBIT)return;let b=$("#camBadge");
  if(!b){b=document.createElement("div");b.id="camBadge";b.setAttribute("aria-hidden","true");document.body.appendChild(b)}
  const s=CAM_STATE.status,ok=s==="live"||s==="closed";
  b.dataset.st=ok?"ok":s==="opening"?"wait":s==="none"?"wait":"ng";
  b.textContent=ok?`カメラOK${CAM_STATE.label?"："+CAM_STATE.label:""}${CAM_INFO?"（"+CAM_INFO+"）":""}`:s==="opening"||s==="none"?"カメラを確認中…":`カメラNG：${CAM_STATE.msg||CAM_ERR}（Ctrl+Shift+S）`;
}
// 起動したときに1回開いて確かめる。待機中はカメラを開かずに、つながっているかだけ見る
async function camStartupCheck(){
  if(!EXHIBIT||(typeof ARCHIVE_ONLY!=="undefined"&&ARCHIVE_ONLY))return;
  camBadge();
  try{await getCam();if(!camKeep())releaseCam();camNeed=false;camSet(stream?"live":"closed")}catch{camNeed=false}
  setInterval(async()=>{
    if(stream||camOpening||CAM_STATE.status==="error")return;
    const nm=lsGet("mirai_cam_label","");if(!nm)return;
    const cams=await listCams();
    if(cams.length&&cams[0].label&&!cams.some(c=>c.label===nm))camSet("error","カメラが見つかりません（USBの接続）");
  },10000);
  // つなぎ直されたら、自動で確かめ直す
  navigator.mediaDevices?.addEventListener?.("devicechange",()=>{if(CAM_STATE.status!=="error"||stream||camOpening)return;
    setTimeout(()=>{const need=camNeed;getCam().then(()=>{if(!need&&!camKeep()){releaseCam();camSet("closed")}camNeed=need}).catch(()=>{camNeed=need})},1500)});
}
