/* ===== 開発者画面：セリフと画面の文字を直す（Ctrl+Shift+E で開閉） =====
   直した文はこの端末のブラウザに保存し、「保存して反映」で最初の画面からやり直す。
   書き出した内容を Claude に渡せば、コードの既定値にも反映できる。 */
const DEV=(function(){
  const el=document.createElement("div");el.id="dev";el.hidden=true;
  const field=([k,label,def,voice])=>{
    const cur=tx(k,null),rows=Math.min(8,Math.max(1,Math.ceil(cur.length/46)+(cur.match(/\n/g)||[]).length));
    return `<div class="dv-f${k in TEXT_OVR?" is-changed":""}" data-k="${k}">
      <div class="dv-lb"><b>${esc(label)}</b><span class="dv-mark">変更あり</span>
        ${voice?`<button type="button" data-say="${k}">声で聞く</button>`:""}<button type="button" data-undo="${k}">元に戻す</button></div>
      <textarea rows="${rows}" spellcheck="false">${esc(cur)}</textarea>
      <div class="dv-def">元の文：${esc(def).replace(/\n/g," ⏎ ")}</div></div>`;
  };
  function build(){
    el.innerHTML=`<div class="sp-box dv-box">
      <div class="sp-hd"><b>開発者画面：セリフと画面の文字</b><button id="dvX">閉じる</button></div>
      <div class="sp-st">直した文は、この端末のブラウザに保存されます。展示PCで直すか、書き出した内容を展示PCで読み込んでください。{name} は差出人の名前に、{city}{age}{work} は町・年齢・仕事の言い方に置き換わります。</div>
      <div class="sp-row dv-act"><button id="dvSave" class="warn">保存して反映（最初の画面に戻る）</button><button id="dvOut">書き出す</button><button id="dvIn">読み込む</button><button id="dvAll">すべて元に戻す</button></div>
      <div id="dvIO" hidden><textarea id="dvIOt" rows="6" spellcheck="false"></textarea><div class="sp-row"><button id="dvIOgo">この内容を読み込む</button><span class="sp-st" id="dvIOst"></span></div></div>
      ${TEXT_GROUPS.map(g=>`<section><h3>${esc(g.page)}</h3>${g.items.map(field).join("")}</section>`).join("")}
    </div>`;
    $("#dvX").onclick=close;
    el.querySelectorAll("textarea:not(#dvIOt)").forEach(t=>t.addEventListener("input",()=>{
      const f=t.closest(".dv-f");f.classList.toggle("is-changed",t.value!==TEXT_DEF[f.dataset.k]);
    }));
    el.querySelectorAll("[data-undo]").forEach(b=>b.onclick=()=>{
      const f=b.closest(".dv-f"),t=f.querySelector("textarea");t.value=TEXT_DEF[f.dataset.k];f.classList.remove("is-changed");
    });
    el.querySelectorAll("[data-say]").forEach(b=>b.onclick=()=>{
      const k=b.dataset.say,item=TEXT_GROUPS.flatMap(g=>g.items).find(x=>x[0]===k),v=item[3]||"";
      const text=el.querySelector(`.dv-f[data-k="${k}"] textarea`).value.replace(/\{name\}/g,(future||FUTURES[0]).name).split(/\n+/)[0];
      SND.unlock();VOICE.stop();
      const st=v.startsWith("story")?{story:v.includes(":")?Number(v.split(":")[1]):(futureIdx||0)}:undefined;
      VOICE.say(text,st);
    });
    $("#dvSave").onclick=()=>{
      const o={};
      el.querySelectorAll(".dv-f").forEach(f=>{const k=f.dataset.k,v=f.querySelector("textarea").value;if(v!==TEXT_DEF[k])o[k]=v});
      lsSet(TEXT_LS,JSON.stringify(o));location.reload();
    };
    $("#dvAll").onclick=()=>{
      el.querySelectorAll(".dv-f").forEach(f=>{f.querySelector("textarea").value=TEXT_DEF[f.dataset.k];f.classList.remove("is-changed")});
    };
    $("#dvOut").onclick=()=>{
      const o={};el.querySelectorAll(".dv-f").forEach(f=>{const k=f.dataset.k,v=f.querySelector("textarea").value;if(v!==TEXT_DEF[k])o[k]=v});
      const s=JSON.stringify(o,null,1);$("#dvIO").hidden=false;$("#dvIOt").value=s;$("#dvIOt").select();
      navigator.clipboard?.writeText(s).then(()=>$("#dvIOst").textContent="コピーしました（保存はまだです）",()=>{});
    };
    $("#dvIn").onclick=()=>{$("#dvIO").hidden=false;$("#dvIOt").value="";$("#dvIOt").focus();$("#dvIOst").textContent="書き出した内容を貼り付けてください"};
    $("#dvIOgo").onclick=()=>{
      let o;try{o=JSON.parse($("#dvIOt").value)}catch{$("#dvIOst").textContent="読み込めませんでした（形式が違います）";return}
      let n=0;Object.entries(o||{}).forEach(([k,v])=>{const f=el.querySelector(`.dv-f[data-k="${CSS.escape(k)}"]`);if(f&&typeof v==="string"){f.querySelector("textarea").value=v;f.classList.toggle("is-changed",v!==TEXT_DEF[k]);n++}});
      $("#dvIOst").textContent=`${n}件を入れました。「保存して反映」で確定します`;
    };
  }
  function open(){build();el.hidden=false;el.scrollTop=0}
  function close(){el.hidden=true;el.innerHTML="";VOICE.stop()}
  document.body.appendChild(el);
  document.addEventListener("keydown",e=>{
    if(e.ctrlKey&&e.shiftKey&&e.code==="KeyE"){e.preventDefault();el.hidden?open():close();return}
    if(!el.hidden&&e.code==="Escape")close();
  },true);
  return{open,close};
})();
