/* =========================================================
   セリフと画面の文字：既定値と、開発者画面（Ctrl+Shift+E）での上書き
   - 上書きはこの端末のブラウザに保存する（mirai_text_v1）
   - {name} は差出人の名前に置き換わる。intro は1行が1画面
   ========================================================= */
const TEXT_LS="mirai_text_v1";

// 画面ごとの項目：[キー, 見出し, 既定値, 声で読むか（"minato"／"story"）]
const TEXT_GROUPS=[
  {page:"1. 待機",items:[
    ["title.route","ルートの下の文","今と未来を、郵便でつないでいます。"],
    ["title.copy","キャッチコピー（改行できます）","今日の常識は、\n未来の不思議。"],
    ["title.count","配達数の下の文（改行できます）","通の配達が、\nこれまでに届きました。"],
    ["title.countZero","配達数がまだ0のときの文（改行できます）","まだ配達はありません。\nきみが、最初の配達人。"],
    ["title.mqTop","上のオレンジの帯（英語）","TIME-SPACE POST OFFICE"],
    ["title.mqBot","下のオレンジの帯（英語）","TODAY'S NORMAL, TOMORROW'S WONDER"],
    ["title.privacy","下の注意書き","撮影した写真と結果は、記録のため保存されます。人の顔が写らないように撮ってください。"]]},
  {page:"2〜3. ミナトの説明",items:[
    // 2026-12-03 書き直し：ようこそ → ふらっと来たお客さんに郵便局を案内 → 未来の人が困っていること → ここでやること。
    // キーを intro2 に変えた（以前の intro の上書きが展示PCに残っていても、新しい文が出るように）
    ["intro2","ミナトの説明（1行が1画面。{n}はお客さんの番号＝これまでの配達数＋1）","時空郵便局へようこそ。きみで{n}人目のお客さんだよ。……あれ、ふらっと立ち寄っただけ？ じゃあ、まずはこの郵便局のことを教えてあげる。\nここは、今の時代と2045年のあいだで、手紙や物を届けている郵便局。ぼくは、ここで局員をしているミナト。\nいま、2045年の人たちから手紙がたくさん届いてるんだ。未来の人にも、悩みって消えてなくってさ。2026年の人に相談したい人たちって、けっこう多いんだよ。\nきみにお願いしたいのは、手紙を1通読んで、その人の役に立ちそうな物を1つ送ってあげること。きみの『当たり前』が、未来の誰かの毎日を変えるかもしれないよ。","minato"],
    ["intro.who","ミナトの肩書き（画面）","ミナト　時空郵便局の局員"]]},
  {page:"4. 未来を選ぶ",items:[
    ["select.q","問いかけ（画面）","どの未来から届いた手紙を読みますか？"],
    ["select.hint","操作の案内（画面）",""],
    ["select.say","ミナトの声","読みたい未来が光ったら、ボタンを押して。","minato"],
    ["select.pick","押されなかったときの声","この手紙ね。読むよ。","minato"],
    ["select.btn","ボタン","この手紙を読む"]]},
  {page:"5. 手紙が届く",items:[
    ["arrive.intro","ミナトの声（{city}{age}{work}{name}が使えます）","{city}の{age}歳、{work}{name}さんからの手紙だね。","minato"]]},
  {page:"6. 手紙",items:[
    ["letter.to","宛名","2026年の、だれかへ"],
    ["letter.sign","署名","2045年　{name}より"]]},
  {page:"7. お願い",items:[
    ["request.label","見出し（画面）","{name}からのお願い"],
    ["request.hintLabel","ヒントの見出し（画面）",""],
    ["request.shelf","棚の案内（画面）","右の棚の物でも、自分の持ち物でもOK。"],
    ["request.ready","物が決まったら押す合図（画面・ミナトの声）","送る物が決まったら、ボタンを押してね。","minato"],
    ["request.btn","ボタン","撮影にすすむ"],
    ["request.shelfSay","ミナトの声","右の棚の物でも、自分の持ち物でもいいよ。","minato"]]},
  {page:"8. 撮影",items:[
    ["camera.hint","置き方の案内（画面）","郵送台の上に物を1つ置いてね。"],
    ["camera.btn","ボタン","撮影する"]]},
  {page:"9〜10. 転送・返事を待つ",items:[
    ["warp.go","転送中（画面）","2045年へ送ってるよ"],
    ["warp.done","届いたとき（画面）","届けたよ。"],
    ["wait.wait","待っているとき（画面）","いま、こっちで開封してる"],
    ["wait.btn","手紙を開けるボタン","手紙を開ける"],
    ["wait.done2","返事が来たとき（画面。{item}は送った物の名前）","{item}、ちゃんと届いたって。{name}さんが、返事をくれるよ。"]]},
  {page:"11. 返信",items:[
    ["reply.to","宛名","2026年の、あなたへ"],
    ["reply.btn","読み終わったあとのボタン","同封の写真を見る"],
    ["reply.enclose","返信の最後（差出人の声）","写真を1枚、同封します。","story"],
    ["reply.scary","怖い回のあとのミナトのひと言","……今のは、時空のノイズだね。たぶん。","minato"]]},
  {page:"12. 同封の写真",items:[
    ["photo.cap","見出し（画面）","同封されていた写真"],
    ["photo.note","補足（画面）",""],
    ["photo.waitCap","写真が届くのを待っているときの見出し","ミナトが、時空のはざまに写真を探しに行っています"],
    ["photo.waitNote","写真が届くのを待っているときの補足","見つかるまで、少し待ってね。"],
    ["photo.waitSkip","待たずに進むボタン","待たずに次へ"],
    ["photo.fbCap","想像図が間に合わないときの見出し","時空をうまく越えられなかったみたい。あとで時空のはざまで探してくる。"],
    ["photo.fbNote","想像図が間に合わないときの補足","写真を見つけたら、左の画面に届けるね。"]]},
  {page:"13. 判定",items:[
    ["verdict.saved","変わった（画面・「、」で2行に分かれる）","{name}さんの日常が、変わった"],
    ["verdict.partial","ちょっと変わった（画面）","{name}さんの日常が、ちょっと変わった"],
    ["verdict.lost","変わらなかった（画面）","{name}さんの日常は、変わらなかった"],
    ["verdict.savedSay","変わった（ミナトの声）","{name}さんの日常が、変わったらしい。よかったね。","minato"],
    ["verdict.partialSay","ちょっと変わった（ミナトの声）","{name}さんの日常が、ちょっと変わったらしい。","minato"],
    ["verdict.lostSay","変わらなかった（ミナトの声）","{name}さんの日常は、変わらなかったって。","minato"]]},
  {page:"14. あなたの当たり前",items:[
    ["gap.lead","当たり前の前の文（画面・声）","あなたの世界では当たり前の、"],
    ["gap.tail","当たり前のあとの文（画面・声）","それが、2045年ではめずらしい。"],
    ["gap.tailLost","変わらなかったときのあとの文（画面・声）","それは、2045年でも同じだった。"],
    ["gap.note","左の画面への案内（画面）","詳しいレポートは、左の画面にお届けするよ。"],
    ["gap.btn","ボタン","別の未来の手紙を読む？"],
    ["gap.restart","最初に戻るボタン","最初から"]]},
  {page:"読み方の辞書（声）",items:[
    ["read.dict","読み間違えた言葉を、正しい読みで登録（1行に1つ「表記=よみ」。例：方向=ほうこう）",""]]}
];
// 未来ごと（stories.js の FUTURES が既定値）。手紙・お願い・ヒントは 2026-12-03 に書き直し、キーを …2 に変えた（以前の上書きに隠れないように）
FUTURES.forEach((f,i)=>TEXT_GROUPS.push({page:`未来：${f.key}（${f.name}）`,items:[
  [`f${i}.title`,"未来の名前",f.title],
  [`f${i}.line`,"未来の一行説明",f.line],
  [`f${i}.work`,"仕事の言い方（手紙が届く画面の声で使う）",["物流センターで働いてる","リペア工房で働いてる","オンライン大学に通ってる"][i]||f.job],
  [`f${i}.letter2`,"手紙（差出人の声で1文ずつ読む）",f.letter.join(""),"story:"+i],
  [`f${i}.request2`,"お願い（差出人の声。最初の「、」で改行）",f.request,"story:"+i],
  [`f${i}.hint2`,"選び方のヒント（画面）",f.hint]]}));

const TEXT_DEF={};TEXT_GROUPS.forEach(g=>g.items.forEach(([k,,v])=>TEXT_DEF[k]=v));
let TEXT_OVR={};try{TEXT_OVR=JSON.parse(localStorage.getItem(TEXT_LS)||"{}")||{}}catch{TEXT_OVR={}}
// 以前の開発者画面で、{name} などが名前に置き換わったまま保存された文を元に戻す
(function(){
  const works=["物流センターで働いてる","リペア工房で働いてる","オンライン大学に通ってる"];let changed=false;
  Object.keys(TEXT_OVR).forEach(k=>{const d=TEXT_DEF[k];if(typeof d!=="string"||!d.includes("{"))return;
    FUTURES.forEach((f,i)=>{let v=TEXT_OVR[k];if(typeof v!=="string")return;
      v=v.split(f.name).join("{name}").split(f.city).join("{city}").split(String(f.age)+"歳").join("{age}歳").split(works[i]).join("{work}");
      if(v===d){delete TEXT_OVR[k];changed=true}});});
  if(changed)try{localStorage.setItem(TEXT_LS,JSON.stringify(TEXT_OVR))}catch{}
})();

// 文字を取り出す。vars の {name} などを置き換える
function tx(k,vars){
  let s=(k in TEXT_OVR&&typeof TEXT_OVR[k]==="string")?TEXT_OVR[k]:(TEXT_DEF[k]??"");
  // {name} を渡し忘れても、いま選んでいる差出人の名前を入れる
  if(vars===undefined&&typeof future!=="undefined"&&future)vars={name:future.name,city:future.city,age:future.age};
  if(vars)s=s.replace(/\{(\w+)\}/g,(m,n)=>vars[n]!==undefined?vars[n]:m);
  return s;
}
// 画面に出すとき：エスケープして、改行を <br> に
function txHtml(k,vars){return esc(tx(k,vars)).replace(/\n/g,"<br>")}
function introLines(){const n=(typeof tally!=="undefined"?tallyTotal(tally):0)+1;return tx("intro2",{n}).split(/\n+/).map(s=>s.trim()).filter(Boolean)}

// 未来ごとの上書きを FUTURES に反映する（手紙は1つの文字列にまとめる）
function applyFutureTexts(){
  FUTURES.forEach((f,i)=>{
    f.title=tx(`f${i}.title`);f.line=tx(`f${i}.line`);f.hint=tx(`f${i}.hint2`);
    f.letter=[tx(`f${i}.letter2`)];
    f.request=tx(`f${i}.request2`);
    const c=f.request.indexOf("、");f.rql=c>0&&c<f.request.length-1?[f.request.slice(0,c+1),f.request.slice(c+1)]:[f.request];
  });
}
applyFutureTexts();
