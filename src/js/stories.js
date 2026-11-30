/* 2045年の3つの未来（世界観設定書v4の衣・食・住）。gas/Code.gs の FUTURES と同じ順番
   差出人は案内役のミナトとは別の人。letter：手紙の本文（2つの文字列を続けて便せん1枚に出す。文ごとに声と表示を合わせる）
   hand：手紙の書体（thin＝ダーツフォント、soft＝ふい字、bold＝ひとりゴシック）　art：WORLD_ART の番号
   rql：お願いの改行位置　hint：物を選ぶときのヒント */
const FUTURES=[
  {key:"食べる",title:"スコアで食べる未来",line:"食べものの価値が、おいしさより「健康スコア」で決まる。",
   name:"ミノリ",age:32,job:"物流センター勤務",city:"東京",hand:"soft",art:0,
   letter:["はじめまして。2045年の東京で、物流センターに勤めています。朝は標準食のパウチを1本。今日の健康スコアは84です。",
           "祖母は昔、体によくない物を「ご褒美」に食べていたそうです。数値を悪くするのがなぜご褒美なのか、いくら考えてもわかりません。実物を食べたら、わかるでしょうか。"],
   request:"「食べもの」に関するものを、ひとつ送ってくれませんか。",rql:["「食べもの」に関するものを、", "ひとつ送ってくれませんか。"],
   hint:"おかし、食品、台所の道具など。あなたが「楽しい」と思う物だと嬉しいです。"},
  {key:"着る",title:"服を捨てられない未来",line:"服は買うものではなく、受け継ぐもの。服を持てる枚数にも上限が決められている。",
   name:"ツムギ",age:27,job:"リペア工房勤務",city:"大阪",hand:"thin",art:1,
   letter:["こんちは〜。2045年の大阪で、服の修理してる。うちの衣類枠は28着。いま着てるコートは、うちで5人目の持ち主やで。すごない？おじいちゃんの時代は、着いひん服まで無駄に持ってたらしいで。意味わからへん。やから、おじいちゃんぐらいの時代の人が何を身につけてたんか、いつか、みてみたいなと思っててん。"],
   request:"「身につけるもの」を、ひとつ送ってくれへん？",rql:["「身につけるもの」を、", "ひとつ送ってくれへん？"],
   hint:"服、くつ下、アクセサリー、手入れの道具とかなんでもいいから。"},
  {key:"住む",title:"体験がぜいたく品になった未来",line:"海や山へ出かけるのは、一生に一度のぜいたく。",
   name:"ソラ",age:19,job:"オンライン大学の学生",city:"名古屋",hand:"bold",art:2,
   letter:["はじめまして。2045年の名古屋で、大学に通ってます。っていっても大学は全部オンラインなので、通ってるわけじゃないか（笑） 住んでる部屋は12畳で、壁は全部スクリーンになってる。あんまり外に出なくて、週1回、近所の公園を散歩してます。この前、母から、昔は家族で電車に乗って海へ行ってたって聞きました。僕らは海はいつもスクリーンで見てるからわざわざ行く必要ないんだけど。昔は不便だったんだね。でも、みんな、外に何を持って出かけていたんだろう？"],
   request:"そっちの時代では、部屋の外で何を使っていますか？",rql:["そっちの時代では、", "部屋の外で何を使っていますか？"],
   hint:"外で使う物、遊ぶ物、季節の物など。なんでも大丈夫。"}
];
const YEAR=2045;
let future=FUTURES[0],futureIdx=0;
function setFuture(i){futureIdx=Math.max(0,Math.min(FUTURES.length-1,i));future=FUTURES[futureIdx]}
/* 便せん1枚を文に分ける（文ごとに声と表示を合わせる） */
const sentences=t=>String(t).match(/[^。？！]+[。？！]?/g)||[String(t)];

/* 結果ごとの人数（スプレッドシートで全員分を集計） */
let tally={saved:0,partial:0,lost:0},tallyListeners=[];
function setTally(t){tally=t;tallyListeners.forEach(f=>f(t))}
async function loadTally(){
  if(!window.GAS_URL)return;
  try{const r=await fetch(window.GAS_URL+"?stats=mission");const d=await r.json();if(d.ok&&d.stats)setTally(d.stats)}catch{}
}
const tallyTotal=t=>(Number(t.saved)||0)+(Number(t.partial)||0)+(Number(t.lost)||0);
