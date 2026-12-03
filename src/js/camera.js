/* カメラ：外部USBカメラを優先して使う（展示モードでは開いたままにする） */
function releaseCam(){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}}
// 展示モードではカメラを開いたままにする（毎回の起動待ちと許可確認をなくす）
function stopCam(){if(!EXHIBIT)releaseCam()}

async function listCams(){try{return (await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==="videoinput")}catch{return[]}}
const BUILTIN=/integrated|built-?in|facetime|内蔵|front|back camera/i;
let CAM_ERR="",CAM_INFO="";
const camErrName=e=>e?.name||e?.code||String(e||"");
// Windows では、カメラが対応していない大きさを頼むと起動に失敗したり、すぐ止まったりする（ソニーのカメラなど）。
// 大きさを 1080p → 720p → 指定なし の順に下げて試す。ほかのアプリが使っていて開けないとき（NotReadableError）は少し待ってもう一度。
const CAM_SIZES=[{width:{ideal:1920},height:{ideal:1080}},{width:{ideal:1280},height:{ideal:720}},{}];
// 診断で見つかった「このカメラで開ける頼み方」（スタッフ用パネルの「カメラを診断」で覚える）を最初に試す
const CAM_TRY=[
  ["指定なし",{}],
  ["1920×1080",{width:{exact:1920},height:{exact:1080}}],
  ["1280×720",{width:{exact:1280},height:{exact:720}}],
  ["1024×576",{width:{exact:1024},height:{exact:576}}],
  ["640×480",{width:{exact:640},height:{exact:480}}],
  ["640×360",{width:{exact:640},height:{exact:360}}],
  ["1280×720・30fps",{width:{exact:1280},height:{exact:720},frameRate:{exact:30}}],
  ["1024×576・30fps",{width:{exact:1024},height:{exact:576},frameRate:{exact:30}}]];
function camSizes(){const k=lsGet("mirai_cam_size","");const hit=CAM_TRY.find(x=>x[0]===k);return hit?[hit[1],...CAM_SIZES]:CAM_SIZES}
async function camDiagnose(id,log){
  releaseCam();await sleep(800);const out=[];
  for(const [name,c] of CAM_TRY){
    let s=null,res;
    try{s=await navigator.mediaDevices.getUserMedia({video:id?{...c,deviceId:{exact:id}}:c,audio:false});await sleep(600);
      const t=s.getVideoTracks()[0];if(!t||t.readyState!=="live")throw {name:"TrackEnded"};const st=t.getSettings();res=`○ ${st.width}×${st.height}`}
    catch(e){res="× "+camErrName(e)}
    if(s)s.getTracks().forEach(t=>t.stop());
    out.push(`${name}：${res}`);log(out.join("\n"));
    await sleep(700);
  }
  // 開けた中で、いちばん大きく撮れる頼み方を覚える
  const ok=out.filter(x=>x.includes("○")).sort((a,b)=>parseInt(b.split("○ ")[1])-parseInt(a.split("○ ")[1]))[0];
  if(ok)lsSet("mirai_cam_size",ok.split("：")[0]);
  return out;
}
async function openCam(id){
  let last=null;
  for(const size of camSizes()){
    for(let tryNo=0;tryNo<2;tryNo++){
      let s=null;
      try{
        s=await navigator.mediaDevices.getUserMedia({video:id?{...size,deviceId:{exact:id}}:{...size,facingMode:"environment"},audio:false});
        // 開いた直後に止まっていないか確かめる
        await sleep(400);
        const t=s.getVideoTracks()[0];
        if(!t||t.readyState!=="live")throw {name:"TrackEnded"};
        const st=t.getSettings();CAM_INFO=`${st.width||"?"}×${st.height||"?"}`;CAM_ERR="";
        return s;
      }catch(e){
        if(s)s.getTracks().forEach(t=>t.stop());
        last=e;CAM_ERR=camErrName(e);
        if(e?.name==="NotAllowedError")throw e;      // 許可されていない：試しても同じ
        if(e?.name==="NotReadableError"||e?.name==="AbortError"){await sleep(900);continue}
        break; // 大きさが合わない・すぐ止まった：次の大きさへ
      }
    }
  }
  throw last||{name:"NotReadableError"};
}
// 1台のカメラを、同じPCの複数のウィンドウ（左の画面・消し忘れたタブなど）で取り合わないようにする。
// カメラを使う側が「使います」と知らせると、ほかのウィンドウはカメラを手放し、自分からは取り返さない。
// 見えていないタブもカメラを手放す。左の画面（?view=archive）はカメラを使わない。
let camYielded=false;
const camBC=("BroadcastChannel" in window)?new BroadcastChannel("mirai_cam"):null;
if(camBC)camBC.onmessage=e=>{if(e.data?.type==="want"&&stream){releaseCam();camYielded=true;CAM_ERR="別のウィンドウがカメラを使っています"}};
document.addEventListener("visibilitychange",()=>{if(document.hidden)releaseCam()});
async function getCam(){
  if(typeof ARCHIVE_ONLY!=="undefined"&&ARCHIVE_ONLY)throw {code:"archive_view"};
  if(stream&&stream.getVideoTracks().some(t=>t.readyState==="live"))return stream;
  if(!navigator.mediaDevices?.getUserMedia)throw {code:"no_api"};
  camYielded=false;camBC?.postMessage({type:"want"});await sleep(300);
  let id=lsGet("mirai_cam_id","");
  // 覚えているカメラのIDが今は無いとき（Chromeの起動のしかたを変えると、同じカメラでもIDが変わる）は、名前で探し直す
  const cams=await listCams();
  if(id&&cams.length&&cams[0].deviceId&&!cams.some(c=>c.deviceId===id)){
    const nm=lsGet("mirai_cam_label",""),hit=nm&&cams.find(c=>c.label===nm);
    id=hit?hit.deviceId:"";lsSet("mirai_cam_id",id);
  }
  if(!id){const ext=cams.find(c=>c.label&&!BUILTIN.test(c.label));if(ext)id=ext.deviceId}
  try{stream=await openCam(id)}
  catch(e){
    if(!id||e?.name==="NotAllowedError")throw e;
    // 登録したカメラで開けないときは、使えるカメラで開く
    try{stream=await openCam("")}catch(e2){throw e2}
  }
  // 初回の許可後はカメラ名が取れるので、外部カメラがあれば切り替える
  if(!lsGet("mirai_cam_id","")){
    const cur=stream.getVideoTracks()[0]?.getSettings().deviceId;
    const ext=(await listCams()).find(c=>c.label&&!BUILTIN.test(c.label));
    if(ext&&cur&&ext.deviceId!==cur){releaseCam();try{stream=await openCam(ext.deviceId)}catch(e){stream=await openCam(cur)}}
  }
  {const lb=stream.getVideoTracks()[0]?.label;if(lb)lsSet("mirai_cam_label",lb)}
  stream.getVideoTracks().forEach(t=>t.onended=()=>{stream=null;CAM_ERR="カメラが止まりました"});
  camAttach();
  return stream;
}
// 撮影の画面の映像を、いまのカメラにつなぎ直す（スタッフ用パネルでカメラを切り替えると、前の映像は止まって真っ黒になるため）
function camAttach(){const v=$("#v");if(v&&stream&&v.srcObject!==stream){v.srcObject=stream;v.play().catch(()=>{})}}
function camLabel(){return stream?.getVideoTracks()[0]?.label||"未接続"}
