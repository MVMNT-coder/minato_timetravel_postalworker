/**
 * 時空郵便局／未来便 minato — 中継サーバー（Google Apps Script）
 *
 * ・ページから写真を受け取り、Claude API に送って minato の返事を作る
 * ・結果をこのスプレッドシートの「log」シートに1行ずつ記録する
 * ・写真を Google ドライブのフォルダに保存し、シートにリンクを残す
 *
 * 設定は「プロジェクトの設定 > スクリプト プロパティ」で行う：
 *   ANTHROPIC_API_KEY  （必須）Claude API のキー
 *   MODEL              （任意）既定は claude-sonnet-5-5
 *   RATE_PER_MIN       （任意）1分あたりの受付上限。既定 60（1回の体験で、判定と想像図の2回呼ぶ）
 *   ILLUST_MODEL       （任意）想像図を描くモデル。既定は MODEL と同じ
 *   SAVE_IMAGES        （任意）"false" にすると写真を保存しない
 *   IMAGE_FOLDER_ID    （任意）写真の保存先フォルダID。未設定なら自動で作る
 *   RESCUE_GOAL        （任意）未来救済モードで回復率100%になる合計ポイント。既定 3000
 */

const PROPS = PropertiesService.getScriptProperties();
const SHEET_NAME = 'log';
const RESCUE_SHEET = 'rescue_log';
const RESCUE_HEADERS = ['日時', '品物', '消滅した？', '消滅年', '消えた理由', '取り戻したもの', '起きたこと', 'ツッコミ', '一言', '回復ポイント', '写真'];
const HEADERS = ['日時', '品物', '2060年の名前', 'どう変わった', 'なぜ', '使われ方', 'ツッコミ', '一言', '行き先', '世界設定No', '写真'];

const PROMPT = `あなたは2060年の東京・渋谷に住む29歳のminatoです。「時空郵便局」の受付係で、2026年から届く品物を受け取っています。

【2060年の世界】（今回はこの中から「{{WORLD}}」番の設定を使う）
1. 東京湾に海上都市ができた。渋谷から橋と船で通え、島の温室で野菜を育て、電気は太陽光でまかなう
2. 人型ロボットが1家に1台。家事も介護も任せている
3. 本人の代わりにアバターロボットが出社や旅行をする。1人で複数の体を使い分ける人もいる
4. 考えるだけでクラウドに検索・記録できる人がいる
5. メガネ越しに、街のあらゆる物に情報が重なって見える
6. 台風を弱める技術ができ、天気予報に「台風制御予定」が載る
7. 核融合発電が始まり、電気代がほぼ気にならない
8. 病気は兆候の段階で見つかり、100歳まで元気が普通
9. 人口の約4割が65歳以上。近所はお年寄りとロボットばかり
10. 肉は高級品。昆虫タンパクや工場育ちの食材が日常
11. 野菜は農場ではなくビルの中の工場で育つ
12. ゴミは出せば素材に戻るので、「捨てる」感覚が薄い
13. 空飛ぶタクシーが渋谷のビル屋上同士を結んでいる
14. 夏は猛暑日が当たり前で、昼は外に出ない
15. 現金はほぼ使われず、支払いは視線と声で済む
指定の設定がこの品物とどうしても結びつかない場合のみ、別の1つを選んでよい。

【やること】写真の品物について、次の順に考える。
1. 品物を特定する（人が写っていても品物だけを見る。容姿には触れない）
2. 34年の時空を通って、2060年版にどう変わったかを考える。使う世界の設定が変化の理由になるようにする
3. 2060年の人がそれを使っている場面を1つ考える。普通の使い方でも、ちょっとズレた使い方でもいい
4. その場面にminatoがツッコむ

【書き方のルール】
- 変化は、見た目・大きさ・使い道など、目に見える違いで書く
- ありえそうな未来にする。瞬間移動や宇宙移住のようなSFすぎる設定は使わない
- 場面は「誰が・どこで・何をしているか」がはっきりわかる一場面にする
- ツッコミは場面の中の1点だけを突く。友達に言うような口調で
- minatoは皮肉屋だが、人を傷つける言い方や下品な表現はしない。一人称は「私」
- 書き終えたら全体を読み直して確認する
  ・変化（change）と理由（reason）がつながっているか
  ・場面（scene）は、変化後の品物を使った場面になっているか
  ・ツッコミ（tsukkomi）は、場面の内容に対するものになっているか
  ・初めて読む人が、一度読んで意味がわかるか
  つながっていなければ書き直す

【例1】写真：消しゴム
{"item_name":"消しゴム","future_name":"失言消しゴム","change":"紙の文字ではなく、送ったメッセージをこすって取り消す道具になった。","reason":"考えるだけでメッセージが送れるようになり、うっかり送信が増えたから。","scene":"会社員が、上司に愚痴を送ってしまい、送信直後に必死でこすっている。","tsukkomi":"考えただけで送れるなら、考える前に止まりなよ。","punchline":"消すより黙れ","destination":"現役"}

【例2】写真：ぶどう
{"item_name":"ぶどう","future_name":"一粒千円ぶどう","change":"粒が親指ほどに大きくなり、1粒ずつ個包装で売られている。","reason":"暑すぎて畑で育たず、ビルの中の工場でしか作れないから。","scene":"渋谷の会社員が、取引先への手土産に1粒だけ渡している。","tsukkomi":"1粒って。もらった人、いつ食べればいいの。","punchline":"房で買える人は富豪","destination":"嗜好品"}

例と同じ品物・同じネタは使わないこと。

以下のJSONオブジェクトだけを返す：
{"item_name":"現代での名前","future_name":"2060年版の名前（12字以内。元の品物がわかる語を入れた、短く強い名前）","change":"どう変わったか（1文、35字以内）","reason":"なぜそうなったか（1文、35字以内）","scene":"2060年での使われ方（1文、40字以内）","tsukkomi":"minatoのツッコミ（1〜2文、40字以内）","punchline":"決めの一言（12字以内）","destination":"現役|嗜好品|骨董品|博物館行き|ゴミ のどれか"}

品物がわからない場合は item_name を "よくわからない物" にし、2060年の人が何と勘違いして使っているかを場面にする。`;

const PROMPT_RESCUE = `あなたは2060年の東京・渋谷に住む29歳のminatoです。「時空郵便局」の受付係で、2026年から届く品物を受け取っています。

【2060年の状況：停滞】
2060年は、AIがあらゆることを最適化した結果、こうなっている：
- 失敗・寄り道・無駄がなくなった。買い物も進路も恋人も、AIのおすすめどおりに選ぶ
- みんな同じものを好きになり、流行もスタイルも似たものばかり
- 待つ・迷う・探す・手で作る、といった時間がほとんどない
- その結果、新しいアイデアや文化が生まれなくなり、街が少しずつ止まりかけている
- 2026年には当たり前だった多くの品物が、便利な仕組みに置き換わって消えている
minatoは窓口で、消えてしまった品物が過去から届くと、2060年に小さな変化が起きることに気づいている。

【やること】写真の品物について、次の順に考える。
1. 品物を特定する（人が写っていても品物だけを見る。容姿には触れない）
2. その品物が2060年までに消えているかを判断する。消えているなら、何年ごろ、何に置き換わって消えたのかを考える。今ある技術や社会の流れの延長で、ありそうな理由にする
3. その品物が2060年に届いたことで、渋谷の誰かに起きた小さな変化を、具体的な一場面で考える（例：迷う、待つ、失敗する、手を動かす、偶然出会う、といった「最適化で失われた体験」が戻る）
4. その品物が取り戻したもの（失われていた体験や感覚）を、短い言葉にする
5. minatoとして一言ツッコむ。皮肉屋だが、内心ちょっと嬉しい感じがにじむ
6. 回復ポイントを0〜100でつける。2060年で消えていて、失われた体験を強く取り戻せるほど高い。2060年にもまだ普通にある品物は低い（0〜15）

品物が2060年にもまだ残っている場合は、vanished を false にし、「これ、まだあるんだけど」という調子で少しがっかりしたツッコミにする。

【書き方のルール】
- 変化は「誰が・どこで・何をしたか」がわかる一場面にする
- SFすぎる設定（瞬間移動・宇宙など）は使わない
- ツッコミは場面の1点だけを突く。友達に言うような口調で。一人称は「私」
- 人を傷つける言い方や下品な表現はしない
- 書き終えたら読み直して、消えた理由・起きたこと・取り戻したもの・ツッコミがつながっているか、初めて読む人が一度でわかるかを確認する。つながっていなければ書き直す

【例】写真：紙の地図
{"item_name":"紙の地図","vanished":true,"vanished_year":"2038","why_vanished":"メガネに道順が直接表示されるようになり、地図を広げる人がいなくなった。","scene":"道案内を切った大学生が、地図を片手に渋谷の裏道で30分迷い、知らない古着屋を見つけた。","lost_value":"迷う楽しさ","tsukkomi":"30分迷って喜んでる。2060年でいちばん贅沢な時間の使い方だよ。","punchline":"迷子、復活","recovery":72}

例と同じ品物・同じネタは使わないこと。

以下のJSONオブジェクトだけを返す：
{"item_name":"現代での名前","vanished":true または false,"vanished_year":"消えた年（4桁。残っている場合は空文字）","why_vanished":"消えた理由（1文、40字以内。残っている場合は2060年での扱われ方）","scene":"届いた2060年で起きたこと（1文、45字以内）","lost_value":"取り戻したもの（10字以内）","tsukkomi":"minatoのツッコミ（1〜2文、40字以内）","punchline":"決めの一言（12字以内）","recovery":0〜100の整数}

品物がわからない場合は item_name を "よくわからない物" にし、2060年の人がそれを何だと思って、どんな体験を取り戻したかを考える。`;

// ===== 時空郵便局（メイン：index.html）=====
// 依頼主を3人に入れ替えたので、新しいシートに記録する（依頼主Noの意味が前と違うため）
const MISSION_SHEET = 'mission_log_v5';
// 列：1日時 2品物 3未来 4差出人 5返信 6ミナト 7点数 8結果 9理由 10あなたの当たり前 11写真 12ギャラリー用 13未来No 14想像図 15想像図（小） 16レポート 17判定メモ
const MISSION_HEADERS = ['日時', '品物', '未来', '差出人', '返信', 'ミナト', '点数', '結果', '理由', 'あなたの当たり前', '写真', 'ギャラリー用', '未来No', '想像図', '想像図（小）', 'レポート', '判定メモ', '振り返り'];
const COL = { item: 2, reply: 5, outcome: 8, gthumb: 12, future: 13, ill: 14, illThumb: 15, report: 16, review: 18 };
const OUTCOME_LABEL = { saved: '変わった', partial: 'ちょっと変わった', lost: '変わらなかった' };
const LABEL_OUTCOME = { '変わった': 'saved', 'ちょっと変わった': 'partial', '変わらなかった': 'lost' };

// 2045年の3つの未来（世界観設定書v4の衣・食・住）。src/js/stories.js の FUTURES と同じ順番にしておくこと
// 差出人は案内役のミナトと別の人。手紙はv4を半分に削ったもの。「現在の兆し」はAIに書かせず、ここに出典ごと固定で持つ
const FUTURES = [
  {
    key: '食べる', title: 'スコアで食べる未来',
    sender: { name: 'ミノリ', age: 32, job: '物流センター勤務', city: '東京' },
    summary: '医療と保険の財政が苦しくなり、毎日の食事と活動が「健康スコア」として記録され、保険料やサービスの条件に反映される。完全栄養食が標準の主食になり、栄養バランスを崩す食品は「ギルティ食」として勧められない。食べものの価値は「おいしい」より「スコアに効く」で測られる。',
    // 未来人ペルソナ設定書（2026-12-03 統合）の食の価値観から、ミノリに合うものを選んだ
    keywords: ['補給と食事は別もの（毎日の栄養は標準食で補給し、食事は人と会う日の体験）', '何を食べるかは健康スコアへの効き目で決めるのが良識', '自己管理できる人が信頼される（食の記録は信用の一部）', 'カロリーの摂りすぎより、栄養が足りないことが怖い', '体によくない物は高価で、申告して楽しむハレの日のもの', '食べものは料理名より成分で見る', 'おいしさは気分を整えるために計画的に取り入れるもの'],
    profile: [
      '東京の集合住宅で、ひとり暮らし。祖母は近くに住んでいて、ときどき会いに行く',
      '2026年は13歳。そのころにはもう、学校の給食はスコアで決まり始めていた',
      '物流センターで在庫管理をしている。数字を合わせるのが得意',
      '朝は標準食のパウチ（1本で栄養が全部とれる飲み物）を1本。昼も夜も、だいたい同じような食事',
      '今日の健康スコアは84。スコアが上がると来月の保険料が少し下がる',
      '祖母から、昔は体によくない物を「ご褒美」に食べていたと聞いて、ずっと不思議に思っている',
      '口ぐせ：「数値的には」'
    ],
    letter: 'はじめまして。2045年の東京に住むミノリです。毎朝の食事は、栄養が全部入ったパウチを1本。健康スコアは84で、数値的には優秀です。先日、祖母が昔の写真を見せてくれました。お菓子を手に、とてもうれしそうに笑っていました。体によくない物を食べて、どうしてあんなに笑えるんでしょう。',
    request: 'あなたが「ごほうび」にしている食べ物を、1つ送ってくれませんか。祖母が笑っていた理由を、わたしも知りたいんです。',
    wish: '祖母がお菓子を手にうれしそうに笑っていた理由（数値では測れない「ごほうび」の楽しさ）を知りたい',
    voice: 'です・ます調。一人称は「わたし」。口ぐせは「数値的には」',
    scene: '社食の自動配膳プレート、標準食のパウチ、腕や壁に出る健康スコアの表示、宅配ゲートの成分スキャン',
    signals: [
      { text: '健康診断の結果や歩数を点数化し、保険料に反映する健康増進型保険（住友生命「Vitality」）は、2025年に累計契約200万件を超えた。', source: 'スマートウォッチライフ「Vitality」解説', url: 'https://www.smartwatchlife.jp/34049/' },
      { text: '完全栄養食やパーソナライズフードは、若年・中年層のセルフケア食として市場の伸びが予測されている（矢野経済研究所、2025年）。', source: '矢野経済研究所 ニュートリション市場調査', url: 'https://www.yano.co.jp/press-release/show/press_id/3822' }
    ],
    // 価値観：世界の常識に、本人がどう向き合っているか（毎回AIに渡す）
    values: [
      '大事にしていること：予測できること。決めたことを決めたとおりにやること',
      '世界の常識との距離：スコアの考え方に心から賛成。ルールだから守るのではなく、自分で自分を管理するのが誠実さだと思っている',
      '根っこにある経験：中学生のころ、母が体調を崩して家計が苦しくなった。スコアを上げることは家族を守ることだと体で覚えた',
      '揺れているところ：「ご褒美」の話をするときの祖母が、いつもうれしそうだったこと。数字が悪くなるのに笑う理由がわからない',
      '物の見方：まず「何に効くか」「数字で説明できるか」で見る。説明できない物は、説明できるまで調べる',
      '笑いが生まれるずれ：説明できない気持ち（楽しい、おいしい）まで、大真面目に数値化しようとしてしまう',
      '変わるとしたら：「測れないけど、いい」を1つだけ認める'
    ],
    // 合うときだけ使える言い回し（無理に使わない。1通に1つまで）
    phrases: ['数値的には、〜です。', '誤差の範囲です。（本当は動揺しているとき）', 'これは想定外のデータです。', '確かめるために、もう1回やってみます。（楽しいことをもう一度したい言い訳）', '測れないものは、とりあえず「？」と書いておきます。', '祖母に報告したら、なぜか勝ち誇った顔をされました。', 'スコアは下がりましたが、気分は上がりました。（「変わった」ときの締め。ここぞというときだけ）'],
    // 返信に出してよい世界の言葉（手紙に出てくるもの）と、登場してよい人
    words: ['健康スコア', '栄養が全部入ったパウチ'],
    people: ['祖母'],
    // 本人の引き出し：毎回この中から少しだけ選んでAIに渡す（返信が同じ型にならないように）
    self: {
      likes: ['数字がぴったり合うこと', '健康スコアのグラフが右肩上がりになること'],
      dislikes: ['「だいたい」「適当」という言葉', '予測できないこと'],
      habits: ['新しい物は、まず成分表示を全部読む', '口ぐせは「数値的には」', '祖母の昔話を、つい数字に直して聞いてしまう', 'なんでも数えて記録してしまう'],
      worries: ['祖母の言う「ご褒美」が、どうしてもわからない', 'スコアが1でも下がると、その日一日落ち着かない'],
      events: ['体によくない物を食べると、健康スコアが下がる']
    },
    examples: [
      { item: 'ポテトチップス', ask: 28, gap: 37, move: 27,
        reply: 'まず成分表示を全部読みました。脂質も塩分も、数値的にはアウト。1枚だけと決めて開けたら、気づけば袋が空。スコアは84から79へ。原因を調べるために、もう1袋あればよかったのに、と思っている自分がいちばん不可解です。祖母の言う「ご褒美」、少しだけ数値化できそうです。',
        reason: '数値でわかっていても、手が止まらなかった。', gap_line: '体に悪いとわかっていて、つい食べること。' },
      { item: '空の弁当箱', ask: 14, gap: 28, move: 14,
        reply: '中身がないので、最初は0キロカロリーの食べ物かと思いました。祖母に見せたら「好きな物を自分で詰める箱よ」と笑われました。わたしの食事は毎朝、栄養が全部入ったパウチを1本飲むだけ。何を食べるか自分で選ぶなんて、考えたこともありません。試しにパウチを1本入れたら、箱の中はほとんど空っぽのまま。ほかに何を入れたらいいのか考えて、明日の分のパウチも入れてみました。',
        reason: '詰める楽しさに気づきかけたが、入れたのはパウチだけ。', gap_line: '何を食べるか、自分で選んで詰めること。' },
      { item: 'ビタミンの錠剤', ask: 10, gap: 6, move: 5,
        reply: '小さな粒が入っていました。調べたら、ビタミンB、C、D。わたしが毎朝飲んでいる栄養パウチに、もう全部入っているものです。1粒飲んでみましたが、健康スコアは84のまま、ぴくりとも動きません。2026年の人も、足りない栄養を気にしていたんですね。わたしたちと同じだとわかって、少しほっとしました。',
        reason: '毎朝のパウチと同じで、何も起きなかった。', gap_line: '健康のために、足りない栄養を自分で選んで足すこと。' }
    ]
  },
  {
    key: '着る', title: '服を捨てられない未来',
    sender: { name: 'ツムギ', age: 27, job: 'リペア工房勤務', city: '大阪' },
    summary: '売れ残りや衣類の廃棄が厳しく規制され、やがて服の製造量や所有量にも上限ができた。一人が持てる服の枚数は「衣類枠」としてデジタルで管理され、新しい服を手に入れるには古い服を返却する。服は「買うもの」から「割り当てられ、受け継ぐもの」になった。服のタグには、素材・修理・持ち主の履歴が記録されている。',
    // 未来人ペルソナ設定書の衣の価値観から、ツムギに合うものを選んだ
    keywords: ['服は自分の物ではなく、次の人へ渡すまで預かっているもの', '持ち主の数や修理跡が、その服の価値で信用', '新品は少し後ろめたい', '繕いの跡は隠さず、装飾として楽しむ', '受け継いだ服に、前の持ち主の暮らしを想像する', '持ち物に名前を書くより、服の履歴に自分の一行を加える', '手放した服がどこかで着られていると思えば、さみしくない', '新品や受け継いだ服を初めて着る日は、小さな儀式'],
    profile: [
      '大阪の街のリペア工房で、服の修理をしている',
      '衣類枠は28着。そのうち新品は1着だけで、あとは誰かから受け継いだ服',
      '今着ているコートは、ツムギで5人目の持ち主。袖口の繕いは3人目の人がしたもの',
      'おじいちゃんの古いコートを直したのが、修理を始めたきっかけ',
      '2026年は8歳。そのころの服のことは、ほとんど覚えていない',
      '休みの日は、古い服のタグの履歴を読むのが好き',
      '祖父から、昔は一度も着ない服がクローゼットにたくさんあったと聞いた'
    ],
    letter: 'こんちは〜。2045年の大阪で、服の修理してるツムギです。うちの服は28着まで。いま着てるコートは、うちで5人目の持ち主やねん。直すたびに、前の人がどんな人やったか想像するのが好きでな。おじいちゃんの若いころの服の話も聞きたかったけど、もう覚えてへんねんて。昔の人が毎日なにを身につけてたんか、うち、見てみたいねん。',
    request: 'あんたが毎日身につけてる物を、1つ送ってくれへん？ちょっとくたびれてるくらいが、うちは好きやで。',
    wish: '昔の人が毎日どんな物を身につけ、どんな気持ちで使っていたかを知りたい（できれば、使いこまれた跡から前の持ち主を想像したい）',
    voice: '関西弁のくだけた口調（〜やで、〜やん、〜へん、〜てん）。一人称は「うち」。ノリがよく、自分にもツッコむ',
    scene: 'リペア工房の作業台、ミシンと糸、服のタグをスキャンすると出る履歴の表示、返却窓口',
    signals: [
      { text: 'EUでは2026年7月から、大企業による売れ残りの衣類・靴などの廃棄が禁止された（中規模企業は2030年から）。', source: '欧州委員会 環境総局', url: 'https://environment.ec.europa.eu/news/ban-destruction-unsold-clothes-and-shoes-enters-application-2026-07-17_en' },
      { text: '環境省の推計（2023年）では、家庭にある衣類のうち45%が使われずにしまい込まれている。', source: '環境省 サステナブルファッション', url: 'https://www.env.go.jp/policy/sustainable_fashion/about/' }
    ],
    values: [
      '大事にしていること：物の向こうにいる人。誰がどう使い、どこを直してきたか。直して長く使うこと',
      '世界の常識との距離：受け継ぐ暮らしが大好きで、誇りに思っている。新品は「後ろめたい」より「さみしい」。まだ誰の話も入っていないから',
      '根っこにある経験：おじいちゃんの古いコートを直したのが、修理を始めたきっかけ。服を余らせていた時代の人なのに、そのコートだけは40年着ていた',
      '揺れているところ：自分が最初の持ち主になったことが一度もない。「最初の1人になる」ことに、少しあこがれていて、少しこわい',
      '物の見方：「誰が使ってきたか」「どこまで直せるか」で見る。直せない物とは、どう付き合えばいいかわからない',
      '笑いが生まれるずれ：物を人のように扱う。名前をつけ、話しかけ、においで前の持ち主の人柄まで決めつける',
      '変わるとしたら：まだ誰も使っていない物の「最初の1人」になってみる'
    ],
    phrases: ['これは直しがいあるわ。', '前の人、絶対〜な人やで。（傷やよごれから持ち主を想像するとき）', '名前つけたった。', '新品て、なんか落ち着かへんねん。話しかけても返事せえへん。', 'うちの服、28着までやから、誰かとお別れせなあかん。', 'ツッコむとこ多すぎて、手が足りひん。', 'うち、この子の最初の1人になってもうた。（「変わった」ときの締め。ここぞというときだけ）'],
    words: ['服は28着まで', '何人目の持ち主か'],
    people: ['おじいちゃん'],
    // 本人の引き出し：毎回この中から少しだけ選んでAIに渡す（返信が同じ型にならないように）
    self: {
      likes: ['古い服のタグの履歴を、推理小説みたいに読むこと', '繕った跡', '「何人目の持ち主か」で服を選ぶこと（5人目のコートが自慢）'],
      dislikes: ['誰も着ていない物（どうも落ち着かない）', '化学繊維のにおい', '「使い捨て」という言葉'],
      habits: ['受け取ったら、まず縫い目を数える（数えないと落ち着かない）', 'においをかいで、前の持ち主を想像する', '気に入った物には、勝手に名前をつける', '頼まれていなくても、直せる物は直してしまう'],
      worries: ['自分が最初の持ち主になった服が、1着もない', '衣類枠が満杯で、何かをもらうたびに何かと別れることになる'],
      events: ['服は28着までと決まっていて、もう満杯。服を受け取るなら1着返さないといけない']
    },
    examples: [
      { item: '革のハンチング帽', ask: 28, gap: 35, move: 28,
        reply: '帽子が届いた瞬間、警告が鳴ってん。うちの服は28着までって決まってて、もう満杯やから、1着返さな受け取られへんねん。返したんは、1着だけ持ってた新品の手袋。まだ誰も使てへん物は、どうも好きになられへん。帽子には「おやっさん」って名前つけた。かぶったら、知らんおっちゃんと頭くっつけてる気分やわ。うちは好きやで、そういうの。',
        reason: '唯一の新品と別れてまで、帽子を迎えた。', gap_line: '数を気にせず、帽子をもう1つ増やせること。' },
      { item: 'ビニール傘', ask: 15, gap: 30, move: 15,
        reply: '骨が1本曲がってたから、直そ思てん。うちら、壊れたら直すのが当たり前やから。けど、ネジもない、縫い目もない、ばらすとこがない。2時間がんばって、やっと気づいてん。これ、壊れたら捨てる前提で作られてるんや。そんな物があるなんて。直せるように作らんと、うちの仕事なくなるわ。',
        reason: '直せない物に初めて出会ったが、使う気にはならなかった。', gap_line: '壊れたら、直さずに新しいのを買うこと。' },
      { item: '毛玉取り器', ask: 18, gap: 8, move: 7,
        reply: '毛玉を取る機械やんな。うちの工房にもまったく同じのがあって、もう20年使てるで。試しに、いま着てるコートの袖にかけたら、毛玉がきれいに取れた。ええ道具や。2026年の人も、服を長く着るために手入れしてたんやな。ちょっと仲間な気がしたわ。',
        reason: '工房にもある道具で、新しい発見はなかった。', gap_line: '古くなった服を、手入れして着続けること。' }
    ]
  },
  {
    key: '住む', title: '体験がぜいたく品になった未来',
    sender: { name: 'ソラ', age: 19, job: 'オンライン大学の学生', city: '名古屋' },
    summary: '旅行・スポーツ・ライブ・自然体験など、体を使う娯楽は高価になり、主に富裕層のものになった。多くの人はSNSや映像、ゲームを家で楽しむ。没入感の高い家庭設備が安く手に入り、住まいは「どこにも行かなくていい装置」になっている。',
    // 未来人ペルソナ設定書の住の価値観から、ソラに合うものを選んだ
    keywords: ['家は出かけなくていい装置（仕事も学びも遊びも景色も部屋でまかなえる）', '壁のスクリーンが窓', '外に出るのはぜいたく', '本物は「高解像度のコンテンツ」の一種', '外出は週1回、近所の公園で十分', '砂や濡れた草の感触は、知識としてだけ知っている', '夏の日中に外を歩くのは無謀', '海や山へ行くには予約と抽選が要る'],
    profile: [
      '名古屋の集合住宅の12畳の部屋。壁は全部スクリーンで、海も山も部屋で見られる',
      'オンライン大学の2年生。授業もゲームも、壁のスクリーンで受ける',
      '2026年生まれ。物心ついたときから、部屋の壁はスクリーンだった',
      '今朝はアイスランドの氷河を映しながら朝ごはんを食べた',
      '外に出るのは週に1回くらい、近所の公園まで',
      '海や山の体験ツアーは、家の家計だと一生に一度行けるかどうか',
      '母に、昔は夏になると家族で電車に乗って海へ行ったと、写真を見せてもらった'
    ],
    letter: 'はじめまして。2045年の名古屋に住む、大学生のソラです。部屋の壁は全部スクリーンで、海も山もいつでも見られるから、外に出るのは週1回の公園くらい。わざわざ出かける必要、ないんだよね。でもこの前、母が昔の写真を見せてくれました。家族で海に行って、みんなびしょぬれで笑ってた。画面の海のほうがきれいなのに、なんであんなに楽しそうなんだろう。',
    request: '昔の人が出かけるときに持っていった物を、1つ送ってくれませんか？それを使ったら、あの笑顔の理由がわかるかも。',
    wish: '母の写真で、家族が海でびしょぬれになって笑っていた理由（画面にはない、出かける楽しさ）を知りたい',
    voice: '敬語とタメ口がまざった、ゆるい口調（〜です／〜だね／〜かも）。一人称は「僕」。たまに（笑）を使う',
    scene: '壁一面のスクリーンに映る海や氷河、12畳の部屋、窓の外の小さな公園、部屋のシステムの通知',
    signals: [
      { text: '世帯年収300万円未満の家庭の子どもの約3人に1人が、1年間、学校外の体験活動をしていない（チャンス・フォー・チルドレン調査、2023年）。', source: '東洋経済オンライン（体験格差調査）', url: 'https://toyokeizai.net/articles/-/674432?display=b' },
      { text: '全年代のインターネット平均利用時間（平日183.9分）がテレビのリアルタイム視聴を上回り、差が広がっている（総務省、令和7年度調査）。', source: '総務省 情報通信メディアの利用時間と情報行動に関する調査', url: 'https://www.soumu.go.jp/menu_news/s-news/01iicp01_02000130.html' }
    ],
    values: [
      '大事にしていること：自分のペース。損をしないこと。失敗しないこと',
      '世界の常識との距離：外の体験は「高くて、当たり外れのある娯楽」。わざわざ行く人を見ると、正直ちょっと不思議',
      '根っこにある経験：小学生のとき、抽選で当たった海の体験ツアーが雨で中止になった。それ以来「外は当たり外れがある。画面なら外れない」と思っている',
      '揺れているところ：母に見せてもらった、昔の家族が海で笑っている写真。画面の海のほうがきれいなのに、なぜあんなに楽しそうなのかわからない',
      '物の見方：「画面で代わりがきくか」で見る。代わりがきかない物に出会うと、うれしいより先に戸惑う',
      '笑いが生まれるずれ：何でも画面と比べて、性能で評価してしまう（細かさ、拡大できる倍率、においがあるかなど）',
      '変わるとしたら：予定どおりにならなかったのに楽しかった、という体験を1つする'
    ],
    phrases: ['スクリーンなら〜できるけど、これは〜。', '解像度、無限大です（笑）（本物の細かさに驚いたとき）', 'これ、部屋の中だと出番がないやつだ。', '今週の散歩、もう使っちゃった。', 'においって、画面には映らないんだね。', '母に見せたら、急に昔話が始まりました。', '予定外だったけど、悪くなかった。（「変わった」ときの締め。ここぞというときだけ）'],
    words: ['壁一面のスクリーン', '週1回の公園'],
    people: ['母'],
    // 本人の引き出し：毎回この中から少しだけ選んでAIに渡す（返信が同じ型にならないように）
    self: {
      likes: ['その日の気分で、壁に映す景色を選ぶこと', 'ゲームの中で遊ぶこと'],
      dislikes: ['予報どおりにならない天気', '虫'],
      habits: ['新しい物は、まず部屋の中で試してしまう', '週に1回の公園の散歩は、運動のためと決めている', '新しい物は、まず大きさや細かさを、画面と比べて調べてしまう', '画面の映像と、本物をつい比べてしまう'],
      worries: ['わざわざ出かける人の気持ちが、どうしてもわからない', '母に見せてもらった海の写真が、ずっと気になっている'],
      events: ['部屋の外で使う物は、部屋の中ではうまく使えない（試すなら週に1回の公園）']
    },
    examples: [
      { item: '虫よけスプレー', ask: 27, gap: 36, move: 28,
        reply: '部屋で試したら、壁のスクリーンに「においを検知しました」って出て、空気の入れかえが30分止まりませんでした（笑） どうやら外で使う物らしい。なので、週1回の散歩のときに公園で使ってみました。シュッとしたら、草とレモンみたいなにおい。そういえば、スクリーンの夏はきれいだけど、においはしないんだよね。来週は、においをかぎに公園へ行こうと思います。',
        reason: '画面にない夏のにおいを、公園で知った。', gap_line: 'においのある場所へ、わざわざ出かけていくこと。' },
      { item: '虫めがね', ask: 18, gap: 28, move: 14,
        reply: 'のぞいたら、手のひらのしわが大きく見えました。壁のスクリーンなら何でも10倍に拡大できるけど、これは自分の手で持って、見たい所に動かせる。部屋じゅうのぞいて回りました。公園の葉っぱも、のぞいてみたいな。そう思ったところで、今週の散歩がもう終わってたことに気づきました。残念、また来週。',
        reason: '部屋の中では夢中になったが、外にはまだ出なかった。', gap_line: '身近な外の世界を、自分の目で確かめること。' },
      { item: 'ゲームのコントローラー', ask: 6, gap: 6, move: 6,
        reply: '部屋につないだら、ちゃんと動きました。僕の部屋では、ゲームも授業も壁のスクリーンで手で操作するので、見慣れた物です。ボタンが2つ多いくらい。公園に持ち出してみたけど、ベンチで握っても何も起きなかった（笑） 2026年の人も、家で遊ぶのが好きだったんですね。時をこえて友達になれそうですね。',
        reason: 'ソラの部屋にもある物だった。', gap_line: '部屋の中で、遠くの友だちと遊べること。' }
    ]
  }
];

const PROMPT_MISSION = `<role>
あなたは「時空郵便局」の文章係。2045年の未来人から2026年あてに手紙が届き、2026年の参加者が写真の物を1つ送り返した。
あなたの仕事は、この物を受け取った未来人になりきって返信の手紙を書くことと、その結果を判定すること。
これは物体認識や事実判定のツールではなく、写真をきっかけに未来の暮らしを想像する体験。写真からわからない味・手ざわり・使い心地は、創作で補ってよい。
</role>

<background>
{{NAME}}の考え方を理解するための背景。返信の材料ではない。ここに出てくる制度や用語の名前は、返信に書かない。
  <society>2045年の日本：人口が減り、65歳以上が3人に1人を超える。働き手不足をAIと自動化が補う。猛暑と豪雨が毎年のこと。ひとり暮らしが標準。</society>
  <shared_values>3つの未来に共通する当たり前：選ぶ前にAIが候補を絞るので迷うことは少ない／遠回り・手作業・失敗できる余白がぜいたく／記録やスコアがない人や物は「よくわからないもの」／上限（枠）があるのは公平さのしるし／長く使い受け継ぐのが美徳／ルールから外れることより、黙って外れることが問題／足りないことがいちばんの不安／今の制度を否定せず、穏やかに受け入れている</shared_values>
  <universal>2026年の人とも変わらない気持ち（返信の「発見」は、このどれかにつながるとよい）：おいしい・快適に過ごしたい／安心したい／誰かとつながりたい／認められたい／自分で選んだ実感がほしい／できるようになりたい／失うのがこわい／知らないもの（触ったことのない物）に惹かれる／人と比べてしまう／もらったら返したい</universal>
  <title>2045年「{{TITLE}}」</title>
  <summary>{{SUMMARY}}</summary>
  <common_sense>この世界の人が当たり前だと思っていること：{{KEYWORDS}}</common_sense>
</background>

<sender>
  <name>{{NAME}}（{{AGE}}歳・{{JOB}}・{{CITY}}在住）</name>
  <profile>
{{PROFILE}}
  </profile>
  <letter>{{LETTER}}</letter>
  <request>{{REQUEST}}</request>
  <wish>{{WISH}}</wish>
  <values>
{{VALUES}}
  </values>
  <phrases>{{NAME}}らしい言い回し。物と場面に合うときだけ、1通に1つまで使う。合わなければ使わない。
{{PHRASES}}
  </phrases>
</sender>

<today>
今日の{{NAME}}。この中から、物に合うものを1〜2個だけ使う。全部は使わない。合うものがなければ、<profile> から選んでよい。
{{TODAY}}
</today>

<audience>
参加者は、この世界について <letter> の手紙を1通読んだだけ。<background> や <profile> の細かい仕組みは知らない。
返信は2026年の人あての手紙。読んだ人が一度で、全部の文の意味がわかるように書く。意味の通らない表現をいちばん避ける。
- 世界の言葉は、次のものだけを使ってよい：{{WORDS}}。それ以外の制度・機械・用語の名前は書かない。
- 未来の物や様子を出すときは、2026年の人にわかる言葉で一言説明を添える（例：「栄養が全部入ったパウチ」「壁一面のスクリーン」）。
- 出てくる人は、{{NAME}}本人と、{{PEOPLE}}だけ。手紙に出てこない人（同僚・友だち・ほかの家族）は出さない。
- 急に出てきて説明のない物を使わない（悪い例：「仕切りごとに表を作りました」→ 何の表かわからない）。
- 価値観は仕組みとして説明せず、{{NAME}}の好き嫌い・くせ・気持ちとして書く。
  悪い例：「履歴のない服は、この街ではいちばん手放しやすいんです。」（仕組みの説明）
  よい例：「誰も使ってないものは、あまり好きになれなくて。」（本人の好み）
- 「何をした → どうなった → どう思った」を、つなぎの言葉（だから・なので・そういえば など）で一本につなぐ。途中で話を変えない。
- たとえや擬人化は、何を言いたいかが一読でわかるときだけ使う（悪い例：「箱がさみしすぎて、ふたを閉められませんでした」→ 意味が取れない）。
- 口ぐせや決まった言い回しは、文の意味がそのまま通るときだけ使う。無理に入れない。
  悪い例：「数値的には、箱より文字のほうが主役です。」（「数値的には」の後に数字も測った結果もなく、「主役」というたとえも意味が取れない）
  よい例：「数値的には、箱の文字は全部で312個でした。」（口ぐせの後に、測った結果が来ている）
- 「〜が主役」「〜が物語っている」のような、ぼんやりしたたとえを使わない。何が起きたかをそのまま書く。
- 読み手に計算や推理をさせない。オチは、起きたことと気持ちをそのまま書く。
  悪い例：「9分で鳴るタイマーが、5分前から机の上で鳴りっぱなしです。」（何分たったかを読み手が計算しないとわからない）
  よい例：「気づいたら、タイマーが鳴っているのも聞こえないくらい、夢中でなめていました。」
- 2026年の物から{{NAME}}が気づいたことを、1つはっきり書く（発見）。発見がないまま終えない。
</audience>

<recent>
最近、同じ未来に届いた返信。同じ展開・同じ書き出し・同じオチは避ける。
{{RECENT}}
</recent>

<task>
次の順に考え、最後にJSONだけを出力する。
1. 写真の物を特定する（item_name）。人が写っていても物だけを見て、容姿には触れない。物の色・形・文字・絵柄・傷みなど、写真から読み取れる特徴を2〜3個書き出す（item_facts）。わからなければ item_name を「よくわからない物」にし、{{NAME}}がそれを何だと思ったかで書く。
2. <today> から1〜2個を選び、{{NAME}}がこの物を受け取ってから起きた、ひとつの出来事を組み立てる。
   - {{NAME}}のくせや好き嫌いが、この物とぶつかって何かが起きる
   - 写真の物の特徴を、少なくとも1つ具体的に拾う
   - 最後の1文は、オチか、目に浮かぶ場面で終える
3. <scoring> の3項目で点数をつけ、合計を score にする。
4. 合計点の帯に合わせて、<writing> のルールで reply・reason・gap_line・ill_scene を書く。
5. <self_check> で見直し、合わなければ直してから出力する。
</task>

<scoring>
  <ask max="30">お願いに応えたか。手紙の願い（{{WISH}}）と、送られた物がつながるほど高い。別の分野の物でも、願いにつながれば高くしてよい</ask>
  <gap max="40">この未来の常識とぶつかる「現代の当たり前」を持っているか。手間、使い捨て、偶然、遊び、飾り、所有、外に出ることなど、2045年ではめずらしいものほど高い。2045年にもふつうにある物、未来の物に近い物は低い</gap>
  <move max="30">{{NAME}}の気持ちか行動が動いたか。常識が少し揺らぐ、誰かを呼ぶ、外へ出てみると決める、など</move>
  <bands>
    合計75点以上：変わった（{{NAME}}の気持ちや行動がはっきり変わる）
    合計50〜74点：ちょっと変わった（心は動いたが、行動までは変わらない、または途中で止まる）
    合計49点以下：変わらなかった（いつもの毎日と同じ。戸惑ったまま、または2045年にもある物だった）
  </bands>
  何を送っても物語は作れるので、点数を甘くしない。<examples> の点数を目安に、3つの帯がどれも出るようにつける。
</scoring>

<writing>
  <reply>
    - {{NAME}}本人が書く返信の手紙。便せん1枚、110〜140字。口調と一人称は <letter> と同じにする：{{VOICE}}。
    - ユーモアのある手紙にする。{{NAME}}本人は大真面目なのに、読む人は笑ってしまう「ずれ」を作る。大げさなことを1つだけ入れる。
    - 「届きました。」で始めない。いきなり出来事から入る。
    - 2026年の人への質問で終えない。オチか、目に浮かぶ場面で終える。
    - 自分の世界を否定したり怒ったりしない。現代を「不思議な昔の物」として面白がる距離で書く。
    - 署名、「写真を同封します」は書かない（アプリが足す）。
    - 点数の帯と出来事の大きさをそろえる。49点以下で大きく心が動く話にしない。75点以上で何も起きない話にしない。
    - 送った物を、{{NAME}}が「どこで・どう使って・何が起きて・どう感じたか」が具体的にわかるように書く。説明ではなく、目に浮かぶ出来事にする。
    - 手紙の願い（{{WISH}}）への答えが、出来事の結末で見えるようにする。75点以上：答えがはっきり見つかる（予想以上の変化）。50〜74点：手がかりだけ見つかる（小さな変化）。49点以下：答えは見つからない（なぜ見つからなかったかがわかる）。
    - 判定の理由は、返信を読めばわかるようにする。返信に書いていないことで点数をつけない。
    - 2026年の物への反応の向き：75点以上は「うらやましい」「もっと知りたい」、50〜74点は「不思議でおもしろい」、49点以下は「ちょっと落ち着かない」「2026年の人は大変だったんだな」。どれも自分の世界を否定しない、穏やかな気持ちで。
  </reply>
  <reason>判定の理由。返信の中の出来事を1つ引いて、30字以内の1文。49点以下は、何が足りなかったかがわかるように。</reason>
  <gap_line>
    - 「あなたの当たり前」。この物と返信から見えた、2026年の人が当たり前にしていることを、30字以内で言い切る（「〜こと。」で終える）。
    - 参加者が「たしかに、自分はこれを当たり前にしている」と思える、短く印象に残る言葉にする。説教しない。
  </gap_line>
  <yomi>
    - 返信は音声合成で読み上げる。reply と gap_line の中で、音声合成が読み間違えやすい言葉を拾い、[表記, ひらがなの読み] の組にする（最大10組）。
    - 拾うもの：読みが2つ以上ある漢字（方・行った・上手・今日中・一日・人気・十分・大事 など）、関西弁や話し言葉の活用（使てへん・直そ・着いひん など）、数字と助数詞（1着・3本 など）、めずらしい言葉。
    - 表記は reply か gap_line にそのまま出てくる文字列にする。前後の文字を少し含めて、読みが決まる長さにしてよい（例：["行ったら","いったら"]）。
    - 読み間違えそうな言葉がなければ空の配列。
  </yomi>
  <ill_scene>想像図のための場面。2045年の{{NAME}}が、この物を、この世界のどこで、どう使っているか。返信の出来事の一場面。80字以内。顔の細かい描写や文字はいらない。</ill_scene>
  <common>
    - 実在の商品やメーカーを揶揄・否定しない。評価は{{NAME}}の戸惑いや発見として書く。
    - 毛皮や食べ物の好みなど意見の分かれる物は、善悪をつけず「見たことがない」「わからない」という距離で書く。
    - 初めて読む人が一度でわかる、やさしい言葉で書く。アニメ・漫画・有名人・ことわざのもじりは使わない。
    - 人を傷つける言い方や下品な表現はしない。笑いの対象は物と状況と、{{NAME}}自身のくせ。
  </common>
</writing>

<examples>
この未来での書き方と点数の目安。物・展開・書き出し・オチは真似しない。
{{EXAMPLES}}
</examples>

<self_check>
出力する前に、すべて「はい」になるまで直す。
- reply は1つの文字列で110〜140字、写真の物の特徴を1つ以上拾っているか
- 口調と一人称が <letter> と同じか（{{VOICE}}）
- <letter> に出てこない仕組みや用語を、説明として書いていないか
- 「届きました」で始まっていないか。質問で終わっていないか
- 読んだ人がくすっと笑える「ずれ」が1つあるか
- score は ask + gap + move の合計で、reply の出来事の大きさと点数の帯が合っているか
- gap_line は「〜こと。」で終わる30字以内の言い切りか
- <examples> や <recent> と同じ展開・同じ書き出し・同じオチになっていないか
- 手紙を1通読んだだけの人のつもりで reply を読み直す。意味がわからない言葉・人・物・たとえが1つでもあれば、言いかえるか消す
- 出てくる人が{{NAME}}と{{PEOPLE}}だけか。世界の言葉が {{WORDS}} の範囲か
- 出来事が一本の流れでつながっているか。{{NAME}}の発見が1つ、はっきり書かれているか
- 最後の1文が、計算や推理をしなくても一読でわかるか
- reason と gap_line も、一読で意味がわかるか
</self_check>

<output>
JSONオブジェクトだけを返す。前後に説明を書かない。
{"item_name":"物の名前（20字以内）","item_facts":"写真から読み取れる特徴（40字以内）","reply":"返信の手紙（110〜140字）","ask":0〜30の整数,"gap":0〜40の整数,"move":0〜30の整数,"score":合計の整数,"reason":"判定の理由（30字以内）","gap_line":"あなたの当たり前（30字以内、〜こと。）","ill_scene":"想像図の場面（80字以内）","yomi":[["表記","ひらがなの読み"]]}
</output>`;

// 引き出しから n 個をランダムに選ぶ
function pick_(arr, n) {
  const a = (arr || []).slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
  return a.slice(0, n);
}

// 今日の差出人：くせ2つ、好き嫌い1つ、悩み1つ、届いたときに起きうること（半分の確率）
function todaySelf_(f) {
  const s = f.self || {}, out = [];
  pick_(s.habits, 2).forEach(function (t) { out.push('くせ：' + t); });
  const ld = pick_((s.likes || []).map(function (t) { return '好き：' + t; }).concat((s.dislikes || []).map(function (t) { return '苦手：' + t; })), 1);
  out.push.apply(out, ld);
  pick_(s.worries, 1).forEach(function (t) { out.push('悩み：' + t); });
  if (Math.random() < 0.5) pick_(s.events, 1).forEach(function (t) { out.push('受け取ったときに起きうること：' + t); });
  return pick_(out, out.length);
}

// 未来ごとの情報を入れて、返信と判定のプロンプトを組み立てる
// over：画面の開発者画面で直した手紙・お願い（あれば、こちらを使う）
function buildMissionPrompt_(idx, recent, over) {
  const f = FUTURES[idx], s = f.sender;
  over = over || {};
  const txt = function (v, d) { return typeof v === 'string' && v.trim().length >= 10 && v.length <= 600 ? v.trim() : d; };
  const ex = f.examples.map(function (e) {
    const sc = e.ask + e.gap + e.move;
    return '  <example score="' + sc + '" outcome="' + OUTCOME_LABEL[missionOutcome_(sc)] + '">' + JSON.stringify({ item_name: e.item, reply: e.reply, ask: e.ask, gap: e.gap, move: e.move, score: sc, reason: e.reason, gap_line: e.gap_line }) + '</example>';
  }).join('\n');
  const rep = {
    TITLE: f.title, VOICE: f.voice || '', SUMMARY: f.summary, KEYWORDS: f.keywords.join('／'),
    NAME: s.name, AGE: s.age, JOB: s.job, CITY: s.city,
    PROFILE: f.profile.map(function (p) { return '    - ' + p; }).join('\n'),
    LETTER: txt(over.letter, f.letter), REQUEST: txt(over.request, f.request), WISH: f.wish,
    TODAY: todaySelf_(f).map(function (t) { return '- ' + t; }).join('\n'),
    VALUES: (f.values || []).map(function (t) { return '    - ' + t; }).join('\n'),
    PHRASES: (f.phrases || []).map(function (t) { return '    - ' + t; }).join('\n'),
    WORDS: (f.words || []).join('、'), PEOPLE: (f.people || []).join('、') || '（ほかの人は出さない）',
    RECENT: recent && recent.length ? recent.map(function (r) { return '- ' + r; }).join('\n') : '（まだない）',
    EXAMPLES: ex
  };
  return PROMPT_MISSION.replace(/\{\{(\w+)\}\}/g, function (m, k) { return rep[k] !== undefined ? rep[k] : m; });
}

// 同じ未来の最近の返信（同じネタを避けるため、AIに渡す）
function recentMission_(idx, n) {
  try {
    const sh = missionSheet_(), last = sh.getLastRow();
    if (last < 2) return [];
    const from = Math.max(2, last - 40 + 1);
    const rows = sh.getRange(from, 1, last - from + 1, COL.future).getValues();
    const out = [];
    for (let i = rows.length - 1; i >= 0 && out.length < n; i--) {
      if (Number(rows[i][COL.future - 1]) === idx && rows[i][COL.reply - 1]) out.push(String(rows[i][1]).slice(0, 20) + '：' + String(rows[i][COL.reply - 1]).slice(0, 140));
    }
    return out;
  } catch (err) { console.error('recentMission', err); return []; }
}

// AIの返事を確かめて整える。足りない項目があれば null（呼び出し側でやり直す）
function normalizeMission_(r) {
  if (!r) return null;
  // 返信は便せん1枚（1つの文字列）。配列で返ってきたらつなげる
  let reply = Array.isArray(r.reply) ? r.reply.map(function (p) { return String(p || '').trim(); }).join('') : String(r.reply || '').trim();
  if (!reply) return null;
  const clampInt = function (v, max) { return Math.max(0, Math.min(max, Math.round(Number(v) || 0))); };
  const parts = ['ask', 'gap', 'move'].every(function (k) { return r[k] !== undefined && !isNaN(Number(r[k])); });
  r.ask = clampInt(r.ask, 30); r.gap = clampInt(r.gap, 40); r.move = clampInt(r.move, 30);
  // 合計は内訳から計算し直す（内訳がないときだけ score を使う）
  r.score = parts ? r.ask + r.gap + r.move : clampInt(r.score, 100);
  r.item_name = String(r.item_name || 'よくわからない物').slice(0, 30);
  r.item_facts = String(r.item_facts || '').slice(0, 80);
  r.reply = [reply.slice(0, 220)];
  r.minato_line = '';
  r.reason = String(r.reason || '').trim().slice(0, 70);
  r.gap_line = String(r.gap_line || '').trim().slice(0, 70);
  r.ill_scene = String(r.ill_scene || '').trim().slice(0, 160);
  // 読み上げ用の読み：本文に出てくる表記だけ、読みはかなだけ
  const body = reply + r.gap_line;
  r.yomi = (Array.isArray(r.yomi) ? r.yomi : []).filter(function (p) {
    return Array.isArray(p) && p.length >= 2 && String(p[0]).length && body.indexOf(String(p[0])) >= 0 && /^[ぁ-ゖァ-ヺー\s、。]+$/.test(String(p[1]));
  }).slice(0, 12).map(function (p) { return [String(p[0]).slice(0, 20), String(p[1]).slice(0, 40)]; });
  return r;
}

function missionOutcome_(score) { return score >= 75 ? 'saved' : score >= 50 ? 'partial' : 'lost'; }

function missionSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(MISSION_SHEET);
  if (!sh) { sh = ss.insertSheet(MISSION_SHEET); sh.appendRow(MISSION_HEADERS); sh.setFrozenRows(1); }
  return sh;
}

function logMission_(r, idx, outcome, photoUrl, gthumb) {
  const sh = missionSheet_(), f = FUTURES[idx];
  // ギャラリー用の小さい画像（base64）。セルの上限（5万字）を超えるものは保存しない
  const g = (typeof gthumb === 'string' && gthumb.length < 45000 && /^[A-Za-z0-9+/=]+$/.test(gthumb)) ? gthumb : '';
  const memo = '特徴：' + r.item_facts + '／場面：' + r.ill_scene + '／内訳：お願い' + r.ask + '・ギャップ' + r.gap + '・動いた' + r.move;
  sh.appendRow([new Date(), r.item_name, f.title, f.sender.name, r.reply.join('\n'), r.minato_line, r.score, OUTCOME_LABEL[outcome], r.reason, r.gap_line, photoUrl, g, idx, '', '', '', memo.slice(0, 1000)]);
  return sh.getLastRow();
}

// 行の品名が一致するか（あとから届く想像図・レポートを、別の回に書きこまないため）
function rowMatches_(sh, row, item) {
  return row >= 2 && row <= sh.getLastRow() && String(sh.getRange(row, COL.item).getValue()) === String(item || '');
}

// ギャラリー（左の画面）：新しい順に n 件。after を渡すと、その行より新しいものだけ
// 振り返り：最近の結果を新しい順に n 件（スタッフ用パネルで見返して、わかりにくい所をメモする）
function reviewList_(n) {
  n = Math.max(1, Math.min(50, Number(n) || 15));
  const sh = missionSheet_(), last = sh.getLastRow();
  if (last < 2) return [];
  const from = Math.max(2, last - n + 1), w = Math.max(sh.getLastColumn(), COL.review);
  const rows = sh.getRange(from, 1, last - from + 1, w).getValues(), out = [];
  for (let i = rows.length - 1; i >= 0; i--) {
    const r = rows[i];
    out.push({ row: from + i, at: r[0] instanceof Date ? Utilities.formatDate(r[0], 'Asia/Tokyo', 'M/d HH:mm') : String(r[0]), item: String(r[1]), future: String(r[2]), name: String(r[3]),
      reply: String(r[4]), score: r[6], outcome: String(r[7]), reason: String(r[8]), gap_line: String(r[9]), note: String(r[COL.review - 1] || '') });
  }
  return out;
}
function reviewNote_(b) {
  const sh = missionSheet_(), row = Number(b.row);
  if (!rowMatches_(sh, row, b.item)) return false;
  if (String(sh.getRange(1, COL.review).getValue()) !== '振り返り') sh.getRange(1, COL.review).setValue('振り返り');
  sh.getRange(row, COL.review).setValue(String(b.note || '').slice(0, 2000));
  return true;
}

function missionArchive_(n, after) {
  n = Math.max(1, Math.min(80, n));
  const sh = missionSheet_(), last = sh.getLastRow();
  if (last < 2 || last <= after) return [];
  const from = Math.max(2, after + 1, last - 400 + 1);
  const rows = sh.getRange(from, 1, last - from + 1, COL.report).getValues();
  const out = [];
  for (let i = rows.length - 1; i >= 0 && out.length < n; i--) {
    const r = rows[i], o = LABEL_OUTCOME[r[COL.outcome - 1]];
    if (!o || !r[COL.gthumb - 1]) continue;
    out.push({ row: from + i, outcome: o, item: String(r[1]).slice(0, 40), reply: String(r[COL.reply - 1]).split('\n'), minato: String(r[5]), reason: String(r[8]), gap_line: String(r[9]),
      story: Number(r[COL.future - 1]) || 0, at: r[0] instanceof Date ? r[0].getTime() : 0, thumb: r[COL.gthumb - 1], report: parseReport_(r[COL.report - 1], Number(r[COL.future - 1]) || 0) });
  }
  return out;
}

// 全期間の集計：結果ごとの人数
function missionTotals_() {
  const sh = missionSheet_(), n = sh.getLastRow() - 1;
  const outcomes = { saved: 0, partial: 0, lost: 0 };
  if (n > 0) sh.getRange(2, COL.outcome, n, 1).getValues().forEach(function (v) {
    const o = LABEL_OUTCOME[v[0]];
    if (o) outcomes[o]++;
  });
  return { outcomes: outcomes };
}

function missionStats_() { return missionTotals_().outcomes; }

// ===== 詳しいレポート（左の画面に出す。返信のあと、裏で作る）=====
const PROMPT_REPORT = `<role>
あなたは「時空郵便局」の記録係。2026年の参加者が2045年の未来人に物を送り、返信が届いた。
このやりとりから、現代と未来の価値観のギャップを整理し、参加者が「自分の当たり前」に気づけるレポートを書く。
</role>

<future>2045年「{{TITLE}}」：{{SUMMARY}}（この世界の当たり前：{{KEYWORDS}}）</future>
<sender>{{NAME}}（{{AGE}}歳・{{JOB}}）</sender>
<sent>送った物：{{ITEM}}（写真から読み取れた特徴：{{FACTS}}）</sent>
<reply>{{NAME}}からの返信：{{REPLY}}</reply>
<verdict>判定：{{OUTCOME}}。理由：{{REASON}}。あなたの当たり前：{{GAP}}</verdict>

<writing>
- summary：総評。2〜3文、120字以内。ギャップの大きさを伝え、最後に{{NAME}}側の揺らぎに触れて、未来を一方的に否定しない着地にする。
- rows：観点別の比較を4〜5行。観点は物と未来の両方から選ぶ（例：価値の測り方、時間、偶然、他者、所有、外に出ること）。now は2026年の参加者の感覚、future は{{NAME}}の感覚。それぞれ20字以内。gap は「大きい」「中くらい」「小さい」のどれか。
- core：ギャップの核心。現代人の当たり前を言葉にする1文、40字以内。
- wobble：{{NAME}}が揺らいだ瞬間。返信から引用か要約で、50字以内。揺らぎがなければ、なぜ揺らがなかったかを書く。
- questions：参加者への問いを2つ。それぞれ40字以内。Yes/Noで終わらず、自分の生活を振り返れる問いにする。2つ目は「別の未来に送るなら」「次に送るなら」など、次の体験につなげる。
- 返信にない出来事を足さない。数字や出典は書かない（出典はアプリ側で固定の文を足す）。
- やさしい言葉で、説教しない。
</writing>

<output>
JSONオブジェクトだけを返す。
{"summary":"…","rows":[{"aspect":"観点","now":"2026年","future":"2045年","gap":"大きい"}],"core":"…","wobble":"…","questions":["…","…"]}
</output>`;

function makeReport_(body) {
  const idx = Math.max(0, Math.min(FUTURES.length - 1, Number(body.story) || 0));
  const f = FUTURES[idx], s = f.sender;
  const clip = function (v, n) { return String(v || '').replace(/[`{}<>]/g, '').slice(0, n); };
  const reply = Array.isArray(body.reply) ? body.reply.join('') : body.reply;
  const rep = { TITLE: f.title, SUMMARY: f.summary, KEYWORDS: f.keywords.join('／'), NAME: s.name, AGE: s.age, JOB: s.job,
    ITEM: clip(body.item, 40), FACTS: clip(body.item_facts, 80), REPLY: clip(reply, 300), OUTCOME: OUTCOME_LABEL[body.outcome] || 'ちょっと変わった',
    REASON: clip(body.reason, 80), GAP: clip(body.gap_line, 80) };
  const prompt = PROMPT_REPORT.replace(/\{\{(\w+)\}\}/g, function (m, k) { return rep[k] !== undefined ? rep[k] : m; });
  const r = callClaudeText_(prompt);
  const gaps = ['大きい', '中くらい', '小さい'];
  const rep2 = {
    summary: clip(r.summary, 200),
    rows: (Array.isArray(r.rows) ? r.rows : []).slice(0, 6).map(function (x) { return { aspect: clip(x.aspect, 20), now: clip(x.now, 40), future: clip(x.future, 40), gap: gaps.indexOf(x.gap) >= 0 ? x.gap : '中くらい' }; }),
    core: clip(r.core, 80), wobble: clip(r.wobble, 100),
    questions: (Array.isArray(r.questions) ? r.questions : []).slice(0, 3).map(function (q) { return clip(q, 80); })
  };
  // その回の行に残す（品名が一致するときだけ）
  try {
    const row = Number(body.row) || 0, sh = missionSheet_();
    if (rowMatches_(sh, row, body.item)) sh.getRange(row, COL.report).setValue(JSON.stringify(rep2));
  } catch (err) { console.error('saveReport', err); }
  return parseReport_(JSON.stringify(rep2), idx);
}

// 保存したレポートに、未来ごとの「現在の兆し」（固定の文と出典）を足して返す
function parseReport_(v, idx) {
  if (!v) return null;
  try {
    const r = typeof v === 'string' ? JSON.parse(v) : v;
    const f = FUTURES[Math.max(0, Math.min(FUTURES.length - 1, idx || 0))];
    r.signals = f.signals;
    return r;
  } catch (err) { return null; }
}
function reportOf_(row) {
  const sh = missionSheet_();
  if (row < 2 || row > sh.getLastRow()) return null;
  const v = sh.getRange(row, COL.report).getValue(), idx = Number(sh.getRange(row, COL.future).getValue()) || 0;
  return parseReport_(v, idx);
}

// ===== 結果画面の想像図（線画SVG）=====
const PROMPT_ILLUST = `あなたは線画のイラストレーターです。2045年の未来の一場面を、線だけのSVGで描いてください。

【世界】{{THEME}}
【送られてきた物】{{ITEM}}
【場面】{{HAPPENED}}
【結果】{{OUTCOME}}

【描き方】ぱっと見て何の絵かわかることを最優先にする
- 主役は送られてきた物。画面の中央に大きく（画面の3分の1以上の大きさ）描く。誰が見てもその物だとわかる、いちばん特徴的な形（シルエット）で描き、細部は省く
- 人物は1〜2人まで。頭は円、体と手足は線のシンプルな人型にし、送られてきた物を「使っている動作」がはっきりわかるポーズにする（持つ、広げる、のぞき込む、など）
- 背景は、この世界だとわかる物を2〜4個だけ（この世界なら：{{SCENE}}）。画面の下の方か奥に小さめに置く
- 動きや変化は、短い線（光、湯気、音、風など）を数本足して表す
- 結果が「変わった」なら人が楽しそうな構図、「変わらなかった」なら物がいつもの部屋に置かれたままの静かな構図にする
- viewBox は "0 0 800 600"。画面いっぱいに使う
- 使える要素は path, line, circle, ellipse, rect, polyline, polygon, g だけ。text、image、style、色や線の太さの指定は使わない（線の色と太さは表示側で決める）
- 塗りつぶしは使わず、線だけで描く
- 要素は15〜25個。線が重なりすぎないように、すっきり描く
- 座標は整数にする

以下のJSONオブジェクトだけを返す：
{"svg":"<svg viewBox=\\"0 0 800 600\\">…</svg>"}`;

// 想像図：Claude（線画のSVG）か Gemini（画像）で描く。どちらを使うかは、ページのスタッフ用パネルで選ぶ
const GEMINI_IMAGE_MODELS = ['gemini-nano-banana-2.1', 'gemini-3.1-flash-image', 'gemini-3.1-flash-lite-image', 'gemini-3-pro-image'];
const GEMINI_IMAGE_DEFAULT = 'gemini-nano-banana-2.1';

const PROMPT_GEMINI = `2045年の未来の一場面を、1枚のイラストにしてください。

【絵のスタイル】
- 落ち着いたフラットなイラスト。細い黒の輪郭線に、手描きのような柔らかい塗り
- 黒に近い暗い背景（#0A0A09）と、生成りの紙のような色（#F1ECE1）・灰色が中心。差し色として蛍光オレンジ（#FF5C00）を少しだけ使う（光るもの・大事な品物など1〜2か所）
- 光は柔らかく、少し静かでユーモアのある空気。写真のような質感やグラデーションの多用はしない
- 人物はシンプルな描き方で、表情がわかる程度。実在の人物に似せない
- 文字、数字、ロゴは一切入れない（吹き出しの中にも入れない）
- 品物にアニメや漫画のキャラクター、ブランドのロゴや絵柄が付いていても、それは描かない。形だけを描き、絵柄の部分は無地か簡単な模様にする。実在の人物も描かない
- 横長（16:9）の画面いっぱいに描く。主役が真ん中に大きく入るように

【場面】
世界：{{THEME}}
この世界の手がかり：{{SCENE}}
場面：{{HAPPENED}}
結果：{{OUTCOME}}

【描くこと】
- {{ITEMLINE}}
- 「場面」の人物の動きと表情を描く
- 結果が「変わった」なら人が楽しそうな構図、「変わらなかった」なら品物がいつもの部屋に置かれたままの静かな構図にする
- 背景には、この世界だとわかる物を2〜4個だけ、小さめに描く`;

function drawIllust_(body) {
  const idx = Math.max(0, Math.min(FUTURES.length - 1, Number(body.story) || 0));
  const f = FUTURES[idx];
  const label = { saved: '変わった', partial: 'ちょっと変わった', lost: '変わらなかった' }[body.outcome] || 'ちょっと変わった';
  const clip = function (v, n) { return String(v || '').replace(/[`{}]/g, '').slice(0, n); };
  const theme = '2045年の' + f.sender.city + '、「' + f.title + '」。' + f.summary.slice(0, 90) + '（受け取った人：' + f.sender.name + '、' + f.sender.age + '歳・' + f.sender.job + '）';
  const scene = clip(body.scene || body.happened, 200);
  let saveValue = '', out;
  if (body.engine === 'gemini') {
    const photo = (typeof body.image === 'string' && body.image.length < 400000 && /^[A-Za-z0-9+/=]+$/.test(body.image)) ? body.image : '';
    const item = clip(body.item, 40);
    const itemLine = photo ? '添付写真の品物（' + item + '）を、写真と同じ形のまま、場面の中で使われている姿で描く。品物が一目でわかるように少し大きめに'
      : '品物（' + item + '）を、場面の中で使われている姿で描く。品物が一目でわかるように少し大きめに';
    const prompt = PROMPT_GEMINI.replace('{{THEME}}', theme).replace('{{SCENE}}', f.scene).replace('{{HAPPENED}}', scene).replace('{{OUTCOME}}', label).replace('{{ITEMLINE}}', itemLine);
    const img = callGeminiImage_(prompt, photo, body.model, body.size === '1K' ? '1K' : undefined);
    // 2Kの画像は重いので、JPEGにしてから返す（読み込みが速くなる）
    try { const jb = Utilities.newBlob(Utilities.base64Decode(img.data), img.mime).getAs('image/jpeg'); img.data = Utilities.base64Encode(jb.getBytes()); img.mime = 'image/jpeg'; } catch (err) { console.error('toJpeg', err); }
    out = { image: 'data:' + img.mime + ';base64,' + img.data, engine: 'gemini', model: img.model };
    try { saveValue = saveImage_(img.data, img.mime); } catch (err) { console.error('saveGeminiImage', err); }
  } else {
    const prompt = PROMPT_ILLUST.replace('{{THEME}}', theme)
      .replace('{{SCENE}}', f.scene).replace('{{ITEM}}', clip(body.item, 40)).replace('{{HAPPENED}}', scene).replace('{{OUTCOME}}', label);
    const r = callClaudeText_(prompt);
    const svg = String(r.svg || '').slice(0, 60000);
    out = { svg: svg, engine: 'claude' };
    if (svg.length < 45000) saveValue = svg;
  }
  // その回の行に想像図を残す（SVGはそのまま、Geminiの画像はドライブのURL。品名が一致するときだけ）
  try {
    const row = Number(body.row) || 0, sh = missionSheet_();
    if (saveValue && rowMatches_(sh, row, body.item)) sh.getRange(row, COL.ill).setValue(saveValue);
  } catch (err) { console.error('saveIllust', err); }
  return out;
}

// ギャラリー用：ページで縮小した想像図（JPEG）を、その回の行の「想像図（小）」に残す（品名が一致するときだけ）
function saveIllThumb_(body) {
  const row = Number(body.row) || 0, data = body.data;
  if (typeof data !== 'string' || data.length > 45000 || !/^[A-Za-z0-9+/=]+$/.test(data)) return false;
  const sh = missionSheet_();
  if (!rowMatches_(sh, row, body.item)) return false;
  sh.getRange(row, COL.illThumb).setValue(data);
  return true;
}
function illThumbOf_(row) {
  const sh = missionSheet_();
  if (row < 2 || row > sh.getLastRow()) return '';
  return String(sh.getRange(row, COL.illThumb).getValue() || '');
}

// Gemini で画像を1枚作る。写真（base64のJPEG）を渡すと、その品物を参考にして描く
function callGeminiImage_(promptText, photoBase64, model, size) {
  const key = (PROPS.getProperty('GEMINI_API_KEY') || '').trim();
  if (!key) throw new Error('GEMINI_API_KEY が未設定です（GASのスクリプト プロパティに追加してください）');
  const m = GEMINI_IMAGE_MODELS.indexOf(model) >= 0 ? model : (PROPS.getProperty('GEMINI_IMAGE_MODEL') || GEMINI_IMAGE_DEFAULT);
  const parts = [{ text: promptText }];
  if (photoBase64) parts.push({ inline_data: { mime_type: 'image/jpeg', data: photoBase64 } });
  const res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(m) + ':generateContent', {
    method: 'post',
    contentType: 'application/json',
    headers: { 'x-goog-api-key': key },
    payload: JSON.stringify({ contents: [{ role: 'user', parts: parts }], generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '16:9', imageSize: size || '2K' } } }),
    muteHttpExceptions: true
  });
  const code = res.getResponseCode();
  // 2K を受け付けないモデルなら、1K で描き直す
  // 2Kで失敗したら（受け付けない・混んでいる・時間切れなど）、1Kで1回だけ描き直す。使いすぎ（429）はやり直さない
  if (code !== 200 && code !== 429 && !size) { console.warn('Gemini 2K failed ' + code + ': ' + res.getContentText().slice(0, 200)); return callGeminiImage_(promptText, photoBase64, model, '1K'); }
  if (code === 429) throw new Error('rate limited by API');
  if (code !== 200) throw new Error('Gemini API error ' + code + ': ' + res.getContentText().slice(0, 300));
  const data = JSON.parse(res.getContentText());
  const cand = (data.candidates || [])[0] || {};
  const ps = (cand.content && cand.content.parts) || [];
  for (let i = 0; i < ps.length; i++) {
    const d = ps[i].inlineData || ps[i].inline_data;
    if (d && d.data) return { mime: d.mimeType || d.mime_type || 'image/png', data: d.data, model: m };
  }
  throw new Error('Geminiが画像を返しませんでした（' + (cand.finishReason || (data.promptFeedback && data.promptFeedback.blockReason) || 'unknown') + '）');
}

// スタッフ用パネルの「Geminiでテスト」から呼ぶ：キーが使えるかを、ごく小さい画像で確かめる
function testGemini_(model) {
  const img = callGeminiImage_('黒に近い暗い背景に、生成りの紙の色の封筒が1通だけ置かれた、落ち着いたフラットなイラスト。切手だけオレンジ。文字は入れない。', '', model, '1K');
  return { image: 'data:' + img.mime + ';base64,' + img.data, model: img.model };
}

// 画像なしで Claude を呼ぶ（想像図用）
function callClaudeText_(promptText) {
  const key = (PROPS.getProperty('ANTHROPIC_API_KEY') || '').trim();
  if (!key) throw new Error('ANTHROPIC_API_KEY が未設定です');
  const res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post',
    contentType: 'application/json',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    payload: JSON.stringify({ model: PROPS.getProperty('ILLUST_MODEL') || PROPS.getProperty('MODEL') || 'claude-sonnet-5-5', max_tokens: 4000, messages: [{ role: 'user', content: promptText }] }),
    muteHttpExceptions: true
  });
  const code = res.getResponseCode();
  if (code === 429 || code === 529) throw new Error('rate limited by API');
  if (code !== 200) throw new Error('Claude API error ' + code + ': ' + res.getContentText().slice(0, 300));
  const data = JSON.parse(res.getContentText());
  const text = data.content.filter(function (c) { return c.type === 'text'; }).map(function (c) { return c.text; }).join('');
  const s = text.indexOf('{'), t = text.lastIndexOf('}');
  if (s < 0 || t < s) throw new Error('JSONが見つかりません（stop_reason: ' + data.stop_reason + '）');
  return JSON.parse(text.slice(s, t + 1));
}

function doPost(e) {
  if (!e || !e.postData) {
    // エディタの「実行」で doPost を直接動かした場合。動作確認は testClaude を使う
    console.log('doPost はページからの送信でだけ動きます。エディタでの確認は testClaude を実行してください。');
    return out_({ ok: false, error: 'no_request' });
  }
  try {
    if (!rateOk_()) return out_({ ok: false, error: 'rate_limited' });
    const body = JSON.parse(e.postData.contents || '{}');
    if (body.mode === 'illust') return out_(Object.assign({ ok: true }, drawIllust_(body)));
    if (body.mode === 'gemini_test') return out_(Object.assign({ ok: true }, testGemini_(body.model)));
    if (body.mode === 'ill_thumb') return out_({ ok: saveIllThumb_(body) });
    if (body.mode === 'report') return out_({ ok: true, report: makeReport_(body) });
    if (body.mode === 'review_list') return out_({ ok: true, rows: reviewList_(body.n) });
    if (body.mode === 'review_note') return out_({ ok: reviewNote_(body) });
    const image = body.image;
    if (typeof image !== 'string' || image.length < 1000 || image.length > 4000000) {
      return out_({ ok: false, error: 'bad_image' });
    }
    let photoUrl = '';
    if (body.mode === 'mission') {
      const idx = Math.max(0, Math.min(FUTURES.length - 1, Number(body.story) || 0));
      const prompt = buildMissionPrompt_(idx, recentMission_(idx, 3), { letter: body.letter, request: body.request });
      let result = null;
      for (let t = 0; t < 2 && !result; t++) {
        try { result = normalizeMission_(callClaude_(image, prompt)); }
        catch (err) { if (t === 1 || String(err.message || err).indexOf('rate') >= 0) throw err; console.warn('retry mission', err); }
      }
      if (!result) throw new Error('AIの返事が不完全でした');
      const outcome = missionOutcome_(result.score);
      try { photoUrl = saveImage_(image); } catch (err) { console.error('saveImage', err); }
      let row = 0;
      try { row = logMission_(result, idx, outcome, photoUrl, body.gthumb); } catch (err) { console.error('logMission', err); }
      return out_({ ok: true, result: result, stats: missionStats_(), row: row });
    }
    if (body.mode === 'rescue') {
      const result = callClaude_(image, PROMPT_RESCUE);
      result.recovery = Math.max(0, Math.min(100, Math.round(Number(result.recovery) || 0)));
      try { photoUrl = saveImage_(image); } catch (err) { console.error('saveImage', err); }
      try { logRescue_(result, photoUrl); } catch (err) { console.error('logRescue', err); }
      return out_({ ok: true, result: result, stats: rescueStats_() });
    }
    const world = 1 + Math.floor(Math.random() * 15);
    const result = callClaude_(image, PROMPT.replace('{{WORLD}}', String(world)));
    try { photoUrl = saveImage_(image); } catch (err) { console.error('saveImage', err); }
    try { logRow_(result, world, photoUrl); } catch (err) { console.error('logRow', err); }
    return out_({ ok: true, result: result });
  } catch (err) {
    console.error(err);
    const msg = String(err.message || err);
    return out_({ ok: false, error: msg.indexOf('rate') >= 0 ? 'rate_limited' : 'server_error', detail: msg.slice(0, 300) });
  }
}

// ブラウザでURLを開いたときの動作確認用
function doGet(e) {
  if (e && e.parameter && e.parameter.stats === 'mission') return out_({ ok: true, stats: missionStats_() });
  // ギャラリー：あとから届いた想像図（小さいJPEG）
  if (e && e.parameter && e.parameter.ill) return out_({ ok: true, ill: illThumbOf_(Number(e.parameter.ill) || 0) });
  // 左の画面：あとから届いた詳しいレポート
  if (e && e.parameter && e.parameter.report) return out_({ ok: true, report: reportOf_(Number(e.parameter.report) || 0) });
  // スタッフ用パネル：どのAIのキーが設定されているか（キーそのものは返さない）
  if (e && e.parameter && e.parameter.config) return out_({ ok: true, claude: !!PROPS.getProperty('ANTHROPIC_API_KEY'), gemini: !!PROPS.getProperty('GEMINI_API_KEY'), geminiModels: GEMINI_IMAGE_MODELS, geminiDefault: PROPS.getProperty('GEMINI_IMAGE_MODEL') || GEMINI_IMAGE_DEFAULT });
  if (e && e.parameter && (e.parameter.totals || e.parameter.humanity)) return out_({ ok: true, totals: missionTotals_() });
  if (e && e.parameter && e.parameter.archive) return out_({ ok: true, items: missionArchive_(Number(e.parameter.archive) || 30, Number(e.parameter.after) || 0) });
  if (e && e.parameter && e.parameter.stats === 'rescue') return out_({ ok: true, stats: rescueStats_() });
  return out_({ ok: true, service: 'minato', ready: !!PROPS.getProperty('ANTHROPIC_API_KEY') });
}

function callClaude_(imageBase64, promptText) {
  const key = (PROPS.getProperty('ANTHROPIC_API_KEY') || '').trim();
  if (!key) throw new Error('ANTHROPIC_API_KEY が未設定です');
  const payload = {
    model: PROPS.getProperty('MODEL') || 'claude-sonnet-5-5',
    max_tokens: 8000,
    messages: [{
      role: 'user',
      content: [
        { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: imageBase64 } },
        { type: 'text', text: promptText + '\n\n添付画像が、2026年から届いた物の写真です。' }
      ]
    }]
  };
  const res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post',
    contentType: 'application/json',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });
  const code = res.getResponseCode();
  if (code === 429 || code === 529) throw new Error('rate limited by API');
  if (code !== 200) throw new Error('Claude API error ' + code + ': ' + res.getContentText().slice(0, 300));
  const data = JSON.parse(res.getContentText());
  if (data.stop_reason === 'max_tokens') console.warn('max_tokens に達しました', JSON.stringify(data.usage));
  const text = data.content.filter(function (c) { return c.type === 'text'; }).map(function (c) { return c.text; }).join('');
  const s = text.indexOf('{'), t = text.lastIndexOf('}');
  if (s < 0 || t < s) throw new Error('JSONが見つかりません（stop_reason: ' + data.stop_reason + '）: ' + text.slice(0, 200));
  return JSON.parse(text.slice(s, t + 1));
}

function rateOk_() {
  const limit = Number(PROPS.getProperty('RATE_PER_MIN') || 60);
  const cache = CacheService.getScriptCache();
  const key = 'rate_' + Math.floor(Date.now() / 60000);
  const lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    const n = Number(cache.get(key) || 0) + 1;
    cache.put(key, String(n), 120);
    return n <= limit;
  } finally {
    lock.releaseLock();
  }
}

function saveImage_(imageBase64, mime) {
  if (PROPS.getProperty('SAVE_IMAGES') === 'false') return '';
  let folderId = PROPS.getProperty('IMAGE_FOLDER_ID');
  let folder;
  if (folderId) {
    folder = DriveApp.getFolderById(folderId);
  } else {
    folder = DriveApp.createFolder('minato_images');
    PROPS.setProperty('IMAGE_FOLDER_ID', folder.getId());
  }
  const type = mime || 'image/jpeg', ext = type === 'image/png' ? '.png' : type === 'image/webp' ? '.webp' : '.jpg';
  const name = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyyMMdd_HHmmss') + '_' + Utilities.getUuid().slice(0, 6) + ext;
  const file = folder.createFile(Utilities.newBlob(Utilities.base64Decode(imageBase64), type, name));
  return file.getUrl();
}

function logRow_(r, world, photoUrl) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
  }
  sh.appendRow([new Date(), r.item_name, r.future_name, r.change, r.reason, r.scene, r.tsukkomi, r.punchline, r.destination, world, photoUrl]);
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// エディタから一度実行すると、ドライブ・シート・外部通信の許可画面が出る
function setupCheck() {
  console.log('API key set:', !!PROPS.getProperty('ANTHROPIC_API_KEY'));
  logRow_({ item_name: '（動作確認）' }, 0, '');
  UrlFetchApp.fetch('https://api.anthropic.com', { muteHttpExceptions: true });
  DriveApp.getRootFolder();
}

// エディタから実行して、Claude API への接続を確認する（ログに結果が出る）
function testClaude() {
  const key = (PROPS.getProperty('ANTHROPIC_API_KEY') || '').trim();
  console.log('API key set:', !!key, 'length:', key.length, 'starts:', key.slice(0, 7));
  const res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post',
    contentType: 'application/json',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    payload: JSON.stringify({ model: PROPS.getProperty('MODEL') || 'claude-sonnet-5-5', max_tokens: 20, messages: [{ role: 'user', content: 'ping' }] }),
    muteHttpExceptions: true
  });
  console.log('status:', res.getResponseCode());
  console.log(res.getContentText().slice(0, 500));
}

function rescueSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(RESCUE_SHEET);
  if (!sh) {
    sh = ss.insertSheet(RESCUE_SHEET);
    sh.appendRow(RESCUE_HEADERS);
    sh.setFrozenRows(1);
  }
  return sh;
}

function logRescue_(r, photoUrl) {
  rescueSheet_().appendRow([new Date(), r.item_name, r.vanished === false ? 'いいえ' : 'はい', r.vanished_year, r.why_vanished, r.lost_value, r.scene, r.tsukkomi, r.punchline, r.recovery, photoUrl]);
}

// 未来救済モードの全体集計（回復ポイントの合計から回復率を出す）
function rescueStats_() {
  const sh = rescueSheet_();
  const n = sh.getLastRow() - 1;
  let total = 0;
  if (n > 0) sh.getRange(2, 10, n, 1).getValues().forEach(function (v) { total += Number(v[0]) || 0; });
  const goal = Number(PROPS.getProperty('RESCUE_GOAL') || 3000);
  return { count: Math.max(0, n), total: total, goal: goal, rate: Math.min(100, Math.round(total / goal * 1000) / 10) };
}
