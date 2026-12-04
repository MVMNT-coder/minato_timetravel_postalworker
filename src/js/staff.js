/* ===== スタッフ用パネル（Ctrl+Shift+S で開閉） ===== */
// スタッフ用パネルか開発者画面が開いているか（開いているあいだは体験のキー操作と自動リセットを止める）
function staffOpen(){return (!!$("#staff")&&!$("#staff").hidden)||(!!$("#dev")&&!$("#dev").hidden)}
(function(){
  const el=document.createElement("div");el.id="staff";el.hidden=true;el.innerHTML=`
    <div class="sp-box"><div class="sp-hd"><b>スタッフ用の設定</b><button id="spX">閉じる</button></div>
    <section><h3>カメラ</h3><div class="sp-row"><select id="spCam"></select><button id="spCamUse">このカメラを使う</button><button id="spCamDiag">カメラを診断</button></div>
      <div class="sp-row"><label><input type="checkbox" id="spCamKeep"> カメラを開いたままにする（ふだんは切る：撮影のたびに閉じて、熱で止まるのを防ぐ）</label></div>
      <video id="spV" autoplay playsinline muted></video><div class="sp-st" id="spCamSt"></div><pre class="sp-st" id="spCamDiagOut" style="white-space:pre-wrap"></pre></section>
    <section><h3>物理ボタン</h3><div class="sp-st">今のキー：<b id="spKeys"></b></div>
      <div class="sp-row"><button id="spLearn">ボタンを登録（押して覚えさせる）</button><button id="spKeyReset">既定に戻す</button></div>
      <div class="sp-st">戻るボタン（2つ目の物理ボタン）：<b id="spBackKeys"></b></div>
      <div class="sp-row"><button id="spLearnB">戻るボタンを登録</button><button id="spBackReset">既定に戻す（Backspace／←）</button></div>
      <div class="sp-st" id="spKeySt">最後に押されたキー：-</div></section>
    <section><h3>音</h3><div class="sp-row"><button id="spSnd">テスト音を鳴らす</button>
        <label>全体の音量 <input type="range" id="spVol" min="0" max="1.5" step="0.05"></label></div><div class="sp-st" id="spSndSt"></div></section>
    <section><h3>ミナトの声（VOICEVOX）</h3><div class="sp-st" id="spVvSt">確認中…</div>
      <div class="sp-row"><select id="spVvSpk"></select><button id="spVvTest">声をテスト</button>
        <label>声の音量 <input type="range" id="spVvVol" min="0" max="1" step="0.05"></label></div>
      <div class="sp-st">手紙の差出人の声（未来ごと）</div>
      ${FUTURES.map((st,i)=>`<div class="sp-row"><label>${esc(st.name)}（${st.age}歳・${esc(st.job)}） <select id="spVvS${i}"></select></label><button data-vt="${i}">テスト</button></div>`).join("")}
      <div class="sp-st">VOICEVOXを起動し、設定の「CORS Policy Mode」を all にしてください。起動していないときは、ブラウザ内蔵の声で代用します。</div></section>
    <section><h3>想像図（同封の写真の画面に出す絵）</h3>
      <div class="sp-row"><label>描くAI <select id="spIll"><option value="claude">Claude（線画）</option><option value="gemini">Gemini（画像）</option><option value="off">描かない</option></select></label>
        <label>Geminiのモデル <select id="spGm"></select></label><button id="spGmTest">Geminiでテスト</button></div>
      <div class="sp-st" id="spIllSt">確認中…</div><img id="spGmImg" alt="" hidden style="max-width:240px;margin-top:8px;border:var(--line)"></section>
    <section><h3>展示モード</h3><div class="sp-st">今：<b>${EXHIBIT?"ON":"OFF"}</b>（URLに ?exhibit=1／?exhibit=0 を付けても切り替え可）</div></section>
    <section><h3>振り返り（体験の結果を見返して、改善メモを残す）</h3>
      <div class="sp-row"><button id="spRvLoad">最近の結果を読み込む</button><button id="spRvOut">改善メモを書き出す</button><span class="sp-st" id="spRvSt"></span></div>
      <div class="sp-st">わかりにくい文や気になった所をメモしてください（シートの「振り返り」列に残ります）。書き出した内容を Claude に渡すと、まとめてプロンプトを直します。</div>
      <div id="spRv"></div></section>
    <section><h3>怖い回</h3><div class="sp-row"><label><input type="checkbox" id="spScary"> 10回に1回くらい、未来人がぞっとする返事をくれる</label></div><div class="sp-st">子どもが多い時間帯は切ってください。2回続けては出ません。</div></section>
    <section><h3>光の演出（画面全体）</h3><div class="sp-row"><label>強さ <select id="spLite">${[[1,"強い（100%）"],[.7,"ふつう（70%）"],[.4,"弱い（40%）"],[0,"切る"]].map(([v,l])=>`<option value="${v}">${l}</option>`).join("")}</select></label>
      <button id="spLiteTest">光を順番にテスト</button></div><div class="sp-st">転送の光の筋、手紙を読むときの暗さ、待つあいだの明滅、判定の光。点滅は1秒に3回より遅くしています。</div></section>
    <section><h3>演出ありモード（外周の演出）</h3><div class="sp-st">今：<b>${FXMODE?"ON":"OFF"}</b>（URLに ?fx=1／?fx=0 を付けても切り替え可）</div>
      <div class="sp-row"><button id="spFx">${FXMODE?"OFFにする":"ONにする"}</button>
      <label>外周の幅（片側） <select id="spFxM">${[3,5,8,10,12,15].map(v=>`<option value="${v}">${v}%</option>`).join("")}</select></label>
      <button id="spFxTest">演出を順番にテスト</button></div></section>
    <section><h3>表示する時間・自動リセット</h3><div class="sp-st">操作がないまま、撮影の画面は60秒、お願いの画面は120秒たつと最初の画面に戻ります。未来を選ぶ画面と同封の写真の画面は、押すまで待ちます。</div></section>
    <section><h3>配達レポート（左の画面）</h3><div class="sp-row"><button id="spGal">配達レポートを開く（Gキー）</button></div><div class="sp-st">サブディスプレイには、URLに ?view=archive を付けて別のウィンドウで開きます。</div></section>
    <section><h3>セリフと画面の文字</h3><div class="sp-row"><button id="spDev">開発者画面を開く（Ctrl+Shift+E）</button></div></section>
    <section><h3>リセット</h3><div class="sp-row"><button id="spReset" class="warn">最初の画面に戻す（強制リセット）</button><button id="spReload">ページを再読み込み</button></div></section>
    </div>`;
  document.body.appendChild(el);
  let learning=false;
  let learnBack=false;
  const keysUI=()=>{$("#spKeys").textContent=pushCodes().join(" / ");$("#spBackKeys").textContent=backCodes().join(" / ")};
  async function fillCams(){
    const cams=await listCams(),sel=$("#spCam"),cur=stream?.getVideoTracks()[0]?.label||lsGet("mirai_cam_label","");
    sel.innerHTML=cams.map((c,i)=>`<option value="${esc(c.deviceId)}"${c.label===cur?" selected":""}>${esc(c.label||"カメラ "+(i+1))}</option>`).join("")||"<option>カメラが見つかりません</option>";
    const sz=lsGet("mirai_cam_size","");
    $("#spCamSt").textContent=`使用中：${camLabel()}${stream&&CAM_INFO?`（${CAM_INFO}）`:""}　／　見つかったカメラ：${cams.length}台（${cams.map(c=>c.label||"名前なし").join("、")}）　／　頼み方：${sz||"標準（1280×720目安）"}`+(!stream&&CAM_STATE.status==="error"?`　／　失敗：${CAM_ERR}：${CAM_STATE.msg}`:"");
  }
  async function open(){
    el.hidden=false;keysUI();fillVoice();fillIll?.();
    try{await getCam();$("#spV").srcObject=stream}catch(e){$("#spCamSt").textContent="カメラを起動できません："+(e?.name||e?.code||e)}
    fillCams();
  }
  function close(){el.hidden=true;learning=false;learnBack=false;$("#spV").srcObject=null;
    if($("#v"))getCam().catch(()=>{});else if(card.dataset.page!=="request"){stopCam();if(!stream)camSet("closed")}}
  document.addEventListener("keydown",e=>{
    if(e.ctrlKey&&e.shiftKey&&e.code==="KeyS"){e.preventDefault();staffOpen()?close():open();return}
    if(!staffOpen())return;
    $("#spKeySt").textContent="最後に押されたキー："+e.code;
    if(learnBack&&!["ShiftLeft","ShiftRight","ControlLeft","ControlRight","AltLeft","AltRight","MetaLeft","MetaRight"].includes(e.code)){
      e.preventDefault();learnBack=false;lsSet("mirai_back_codes",JSON.stringify([e.code]));keysUI();$("#spLearnB").textContent="戻るボタンを登録";return;
    }
    if(learning&&!["ShiftLeft","ShiftRight","ControlLeft","ControlRight","AltLeft","AltRight","MetaLeft","MetaRight"].includes(e.code)){
      e.preventDefault();learning=false;lsSet("mirai_push_codes",JSON.stringify([e.code]));keysUI();$("#spLearn").textContent="ボタンを登録（押して覚えさせる）";
    }
  },true);
  $("#spX").onclick=close;
  $("#spDev").onclick=()=>{close();DEV.open()};
  $("#spCamDiag").onclick=async()=>{const b=$("#spCamDiag"),o=$("#spCamDiagOut");b.disabled=true;$("#spV").srcObject=null;
    const cams=await listCams();o.textContent=`見つかったカメラ：${cams.map(c=>c.label||"(名前なし)").join("、")||"なし"}\n診断中…（20秒ほど）`;
    const head=o.textContent.split("\n")[0]+"\n";
    const r=await camDiagnose($("#spCam").value,t=>{o.textContent=head+t});
    const ok=r.some(x=>x.includes("○"));
    o.textContent=head+r.join("\n")+"\n"+(ok?`→「${lsGet("mirai_cam_size","")}」で開くように覚えました`:"→ どの頼み方でも開けませんでした（カメラ本体・USB・ほかのアプリを確認）");
    try{await getCam();$("#spV").srcObject=stream}catch{}b.disabled=false;fillCams()};
  $("#spCamKeep").checked=camKeep();$("#spCamKeep").onchange=e=>lsSet("mirai_cam_keep",e.target.checked?"1":"0");
  $("#spCamUse").onclick=async()=>{const o=$("#spCam").selectedOptions[0];if(o)lsSet("mirai_cam_label",o.textContent);releaseCam();try{await getCam();$("#spV").srcObject=stream}catch(e){$("#spCamSt").textContent="切り替えに失敗："+(e?.name||e)}fillCams()};
  $("#spLearn").onclick=()=>{learning=true;$("#spLearn").textContent="物理ボタンを押してください…"};
  $("#spLearnB").onclick=()=>{learnBack=true;learning=false;$("#spLearnB").textContent="戻るボタンを押してください…"};
  $("#spBackReset").onclick=()=>{try{localStorage.removeItem("mirai_back_codes")}catch{};keysUI()};
  $("#spKeyReset").onclick=()=>{try{localStorage.removeItem("mirai_push_codes")}catch{};keysUI()};
  async function fillVoice(){
    const st=await VOICE.status();
    $("#spVvSt").textContent=st.ok?`接続OK（${st.base}）　今の声：${st.spkName||"ID "+st.spk}`:`VOICEVOXに接続できません（${st.base}）。ブラウザ内蔵の声で代用中`;
    if(st.ok){try{const list=await VOICE.speakers(),opts=sel=>list.map(x=>`<option value="${x.id}"${x.id===sel?" selected":""}>${esc(x.name)}</option>`).join("");
      $("#spVvSpk").innerHTML=opts(st.spk);FUTURES.forEach((_,i)=>$("#spVvS"+i).innerHTML=opts(VOICE.storySpk(i)))}catch{}}
    else{$("#spVvSpk").innerHTML="<option>（未接続）</option>";FUTURES.forEach((_,i)=>$("#spVvS"+i).innerHTML="<option>（未接続）</option>");
      // パネルを開いている間は、3秒おきにつなぎ直す（VOICEVOXをあとから起動したとき用）
      clearTimeout(fillVoice.t);fillVoice.t=setTimeout(()=>{if(staffOpen())fillVoice()},3000)}
  }
  $("#spVvSpk").onchange=e=>{VOICE.setSpeaker(e.target.value);setTimeout(fillVoice,600)};
  $("#spVvTest").onclick=()=>{SND.unlock();VOICE.say(introLines()[0]||"テストです。")};
  FUTURES.forEach((st,i)=>{
    $("#spVvS"+i).onchange=e=>VOICE.setStorySpeaker(i,e.target.value);
    $(`[data-vt="${i}"]`).onclick=()=>{SND.unlock();VOICE.say(sentences(st.letter[0])[0],{story:i})};
  });
  $("#spVvVol").value=String(VOICE.vol());$("#spVvVol").oninput=e=>VOICE.setVol(Number(e.target.value));
  $("#spVol").value=String(SND.vol());$("#spVol").oninput=e=>SND.setVol(Number(e.target.value));
  $("#spSnd").onclick=()=>{SND.unlock();SND.win(true);$("#spSndSt").textContent="音が鳴らない場合：右上の表示が「音あり」か、PCの出力先スピーカーと音量を確認してください。"};
  $("#spReset").onclick=()=>{close();document.body.classList.remove("desat");pageTitle()};
  $("#spReload").onclick=()=>location.reload();
  $("#spGal").onclick=()=>{close();GAL.show()};
  // 想像図のAI
  $("#spGm").innerHTML=ILL.MODELS.map(([v,n])=>`<option value="${v}">${esc(n)}</option>`).join("");
  $("#spIll").value=ILL.engine();$("#spGm").value=ILL.model();
  const illUI=()=>{$("#spGm").disabled=$("#spGmTest").disabled=ILL.engine()!=="gemini"};illUI();
  $("#spIll").onchange=e=>{ILL.set("engine",e.target.value);illUI();fillIll()};
  $("#spGm").onchange=e=>ILL.set("model",e.target.value);
  async function fillIll(){
    const st=$("#spIllSt");if(!window.GAS_URL){st.textContent="config.js の GAS_URL が未設定です";return}
    try{const d=await(await fetch(window.GAS_URL+"?config=1",{signal:AbortSignal.timeout(10000)})).json();
      const k=x=>x?"設定済み":"未設定";
      st.textContent=`APIキー：Claude ${k(d.claude)}／Gemini ${k(d.gemini)}`+(ILL.engine()==="gemini"&&!d.gemini?"。GeminiのキーをGASのスクリプト プロパティ「GEMINI_API_KEY」に追加してください（未設定のあいだは、同封の写真の代わりに差出人の世界の絵を出します）":"");
    }catch{st.textContent="GASに接続できません（キーの確認ができません）"}
    if(ILL.lastErr)st.textContent+=`／最後の失敗：${ILL.lastErr}`;
  }
  $("#spGmTest").onclick=async()=>{
    const st=$("#spIllSt"),im=$("#spGmImg");st.textContent="Geminiで描いています…（10〜30秒）";im.hidden=true;
    try{const r=await fetch(window.GAS_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({mode:"gemini_test",model:ILL.model()}),signal:AbortSignal.timeout(90000)});
      const d=await r.json();if(!d.ok)throw new Error(d.detail||d.error);
      im.src=d.image;im.hidden=false;st.textContent=`OK（${d.model}）`;
    }catch(e){st.textContent="失敗："+String(e.message||e).slice(0,200)}
  };

  {const sl=$("#spLite"),v=LITE.power();sl.value=String([1,.7,.4,0].reduce((a,b)=>Math.abs(b-v)<Math.abs(a-v)?b:a));sl.onchange=()=>LITE.setPower(Number(sl.value));
   $("#spLiteTest").onclick=async()=>{close();for(const [m,ms] of [["warp",5000],["arrive",2500],["read",2500],["pulse",4000],["saved",4000],["partial",3000],["lost",3500]]){LITE.set(m,{force:true});if(m==="arrive")LITE.whiteout();await sleep(ms)}LITE.page(card.dataset.page)}}
  // 振り返り
  let RV=[];
  const rvPost=b=>fetch(window.GAS_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(b)}).then(r=>r.json());
  $("#spRvLoad").onclick=async()=>{if(!window.GAS_URL){$("#spRvSt").textContent="GASが設定されていません";return}
    $("#spRvSt").textContent="読み込み中…";
    try{const d=await rvPost({mode:"review_list",n:15});if(!d.ok)throw d;RV=d.rows||[];
      $("#spRv").innerHTML=RV.map((r,i)=>`<div class="rv-c"><div class="rv-h"><b>${esc(r.at)}　${esc(r.name)}　${esc(r.item)}</b>　${esc(r.outcome)}（${esc(String(r.score))}点）</div>
        <div class="rv-t">${esc(r.reply)}</div><div class="rv-s">理由：${esc(r.reason)}／当たり前：${esc(r.gap_line)}</div>
        <div class="sp-row"><textarea data-rv="${i}" rows="2" placeholder="わかりにくい所・気になった所（例：最後の1文の意味がわからない）">${esc(r.note)}</textarea><button data-rvs="${i}">保存</button></div></div>`).join("")||"<div class='sp-st'>まだ結果がありません</div>";
      $("#spRvSt").textContent=`${RV.length}件`;
      $("#spRv").querySelectorAll("[data-rvs]").forEach(b=>b.onclick=async()=>{const i=Number(b.dataset.rvs),t=$(`[data-rv="${i}"]`).value;b.textContent="保存中…";
        try{const d=await rvPost({mode:"review_note",row:RV[i].row,item:RV[i].item,note:t});RV[i].note=t;b.textContent=d.ok?"保存しました":"保存できません"}catch{b.textContent="保存できません"}});
    }catch(e){$("#spRvSt").textContent="読み込めませんでした"}};
  $("#spRvOut").onclick=()=>{
    $("#spRv").querySelectorAll("[data-rv]").forEach(t=>{const r=RV[Number(t.dataset.rv)];if(r)r.note=t.value});
    const list=RV.filter(r=>r.note.trim());if(!list.length){$("#spRvSt").textContent="メモのある結果がありません";return}
    const s="# 時空郵便局 振り返りメモ\n\n"+list.map(r=>`## ${r.at} ${r.name}／${r.item}（${r.outcome}・${r.score}点）\n返信：${r.reply}\n理由：${r.reason}\n当たり前：${r.gap_line}\nメモ：${r.note}`).join("\n\n");
    navigator.clipboard?.writeText(s).then(()=>$("#spRvSt").textContent=`${list.length}件をコピーしました`,()=>$("#spRvSt").textContent="コピーできませんでした");
  };
  {const c=$("#spScary");c.checked=SCARY.on();c.onchange=()=>SCARY.set(c.checked)}
  $("#spFx").onclick=()=>{lsSet("mirai_fx",FXMODE?"0":"1");if(!FXMODE)lsSet("mirai_exhibit","1");location.href=location.pathname};
  $("#spFxM").value=String(FXB.margin());
  $("#spFxM").onchange=e=>FXB.setMargin(Number(e.target.value));
  $("#spFxTest").onclick=()=>{close();const seq=["comm","scan","warp","suspense","saved","partial","lost","idle"];seq.forEach((m,i)=>setTimeout(()=>FXB.set(m),i*5000))};
})();
