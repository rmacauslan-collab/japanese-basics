// Kana data for the Japanese learning PWA.
// Each lesson is a row of the gojūon (the standard 5-sound groupings).
// `script` labels the lesson; `kana` is the character; `romaji` is its sound.
// `jlpt` tags the lesson's JLPT level (N5 = easiest … N1 = hardest). Kana is the
// N5 foundation, so all current lessons are 'N5'; future content sets its own level.

const LESSONS = [
  // ---------- HIRAGANA ----------
  { id: 'h-a',  script: 'Hiragana', jlpt: 'N5', title: 'Vowels (a–o)', cards: [
    { kana: 'あ', romaji: 'a' }, { kana: 'い', romaji: 'i' }, { kana: 'う', romaji: 'u' },
    { kana: 'え', romaji: 'e' }, { kana: 'お', romaji: 'o' },
  ]},
  { id: 'h-ka', script: 'Hiragana', jlpt: 'N5', title: 'K row (ka–ko)', cards: [
    { kana: 'か', romaji: 'ka' }, { kana: 'き', romaji: 'ki' }, { kana: 'く', romaji: 'ku' },
    { kana: 'け', romaji: 'ke' }, { kana: 'こ', romaji: 'ko' },
  ]},
  { id: 'h-sa', script: 'Hiragana', jlpt: 'N5', title: 'S row (sa–so)', cards: [
    { kana: 'さ', romaji: 'sa' }, { kana: 'し', romaji: 'shi' }, { kana: 'す', romaji: 'su' },
    { kana: 'せ', romaji: 'se' }, { kana: 'そ', romaji: 'so' },
  ]},
  { id: 'h-ta', script: 'Hiragana', jlpt: 'N5', title: 'T row (ta–to)', cards: [
    { kana: 'た', romaji: 'ta' }, { kana: 'ち', romaji: 'chi' }, { kana: 'つ', romaji: 'tsu' },
    { kana: 'て', romaji: 'te' }, { kana: 'と', romaji: 'to' },
  ]},
  { id: 'h-na', script: 'Hiragana', jlpt: 'N5', title: 'N row (na–no)', cards: [
    { kana: 'な', romaji: 'na' }, { kana: 'に', romaji: 'ni' }, { kana: 'ぬ', romaji: 'nu' },
    { kana: 'ね', romaji: 'ne' }, { kana: 'の', romaji: 'no' },
  ]},
  { id: 'h-ha', script: 'Hiragana', jlpt: 'N5', title: 'H row (ha–ho)', cards: [
    { kana: 'は', romaji: 'ha' }, { kana: 'ひ', romaji: 'hi' }, { kana: 'ふ', romaji: 'fu' },
    { kana: 'へ', romaji: 'he' }, { kana: 'ほ', romaji: 'ho' },
  ]},
  { id: 'h-ma', script: 'Hiragana', jlpt: 'N5', title: 'M row (ma–mo)', cards: [
    { kana: 'ま', romaji: 'ma' }, { kana: 'み', romaji: 'mi' }, { kana: 'む', romaji: 'mu' },
    { kana: 'め', romaji: 'me' }, { kana: 'も', romaji: 'mo' },
  ]},
  { id: 'h-ya', script: 'Hiragana', jlpt: 'N5', title: 'Y row (ya–yo)', cards: [
    { kana: 'や', romaji: 'ya' }, { kana: 'ゆ', romaji: 'yu' }, { kana: 'よ', romaji: 'yo' },
  ]},
  { id: 'h-ra', script: 'Hiragana', jlpt: 'N5', title: 'R row (ra–ro)', cards: [
    { kana: 'ら', romaji: 'ra' }, { kana: 'り', romaji: 'ri' }, { kana: 'る', romaji: 'ru' },
    { kana: 'れ', romaji: 're' }, { kana: 'ろ', romaji: 'ro' },
  ]},
  { id: 'h-wa', script: 'Hiragana', jlpt: 'N5', title: 'W row + N (wa, wo, n)', cards: [
    { kana: 'わ', romaji: 'wa' }, { kana: 'を', romaji: 'wo' }, { kana: 'ん', romaji: 'n' },
  ]},

  // ---------- KATAKANA ----------
  { id: 'k-a',  script: 'Katakana', jlpt: 'N5', title: 'Vowels (a–o)', cards: [
    { kana: 'ア', romaji: 'a' }, { kana: 'イ', romaji: 'i' }, { kana: 'ウ', romaji: 'u' },
    { kana: 'エ', romaji: 'e' }, { kana: 'オ', romaji: 'o' },
  ]},
  { id: 'k-ka', script: 'Katakana', jlpt: 'N5', title: 'K row (ka–ko)', cards: [
    { kana: 'カ', romaji: 'ka' }, { kana: 'キ', romaji: 'ki' }, { kana: 'ク', romaji: 'ku' },
    { kana: 'ケ', romaji: 'ke' }, { kana: 'コ', romaji: 'ko' },
  ]},
  { id: 'k-sa', script: 'Katakana', jlpt: 'N5', title: 'S row (sa–so)', cards: [
    { kana: 'サ', romaji: 'sa' }, { kana: 'シ', romaji: 'shi' }, { kana: 'ス', romaji: 'su' },
    { kana: 'セ', romaji: 'se' }, { kana: 'ソ', romaji: 'so' },
  ]},
  { id: 'k-ta', script: 'Katakana', jlpt: 'N5', title: 'T row (ta–to)', cards: [
    { kana: 'タ', romaji: 'ta' }, { kana: 'チ', romaji: 'chi' }, { kana: 'ツ', romaji: 'tsu' },
    { kana: 'テ', romaji: 'te' }, { kana: 'ト', romaji: 'to' },
  ]},
  { id: 'k-na', script: 'Katakana', jlpt: 'N5', title: 'N row (na–no)', cards: [
    { kana: 'ナ', romaji: 'na' }, { kana: 'ニ', romaji: 'ni' }, { kana: 'ヌ', romaji: 'nu' },
    { kana: 'ネ', romaji: 'ne' }, { kana: 'ノ', romaji: 'no' },
  ]},
  { id: 'k-ha', script: 'Katakana', jlpt: 'N5', title: 'H row (ha–ho)', cards: [
    { kana: 'ハ', romaji: 'ha' }, { kana: 'ヒ', romaji: 'hi' }, { kana: 'フ', romaji: 'fu' },
    { kana: 'ヘ', romaji: 'he' }, { kana: 'ホ', romaji: 'ho' },
  ]},
  { id: 'k-ma', script: 'Katakana', jlpt: 'N5', title: 'M row (ma–mo)', cards: [
    { kana: 'マ', romaji: 'ma' }, { kana: 'ミ', romaji: 'mi' }, { kana: 'ム', romaji: 'mu' },
    { kana: 'メ', romaji: 'me' }, { kana: 'モ', romaji: 'mo' },
  ]},
  { id: 'k-ya', script: 'Katakana', jlpt: 'N5', title: 'Y row (ya–yo)', cards: [
    { kana: 'ヤ', romaji: 'ya' }, { kana: 'ユ', romaji: 'yu' }, { kana: 'ヨ', romaji: 'yo' },
  ]},
  { id: 'k-ra', script: 'Katakana', jlpt: 'N5', title: 'R row (ra–ro)', cards: [
    { kana: 'ラ', romaji: 'ra' }, { kana: 'リ', romaji: 'ri' }, { kana: 'ル', romaji: 'ru' },
    { kana: 'レ', romaji: 're' }, { kana: 'ロ', romaji: 'ro' },
  ]},
  { id: 'k-wa', script: 'Katakana', jlpt: 'N5', title: 'W row + N (wa, wo, n)', cards: [
    { kana: 'ワ', romaji: 'wa' }, { kana: 'ヲ', romaji: 'wo' }, { kana: 'ン', romaji: 'n' },
  ]},

  // ---------- HIRAGANA — DAKUTEN / HANDAKUTEN (voiced + p sounds) ----------
  { id: 'hd-g', script: 'Hiragana — Dakuten', jlpt: 'N5', title: 'G row (ga–go)', cards: [
    { kana: 'が', romaji: 'ga' }, { kana: 'ぎ', romaji: 'gi' }, { kana: 'ぐ', romaji: 'gu' },
    { kana: 'げ', romaji: 'ge' }, { kana: 'ご', romaji: 'go' },
  ]},
  { id: 'hd-z', script: 'Hiragana — Dakuten', jlpt: 'N5', title: 'Z row (za–zo)', cards: [
    { kana: 'ざ', romaji: 'za' }, { kana: 'じ', romaji: 'ji' }, { kana: 'ず', romaji: 'zu' },
    { kana: 'ぜ', romaji: 'ze' }, { kana: 'ぞ', romaji: 'zo' },
  ]},
  { id: 'hd-d', script: 'Hiragana — Dakuten', jlpt: 'N5', title: 'D row (da–do)', cards: [
    { kana: 'だ', romaji: 'da' }, { kana: 'ぢ', romaji: 'dji' }, { kana: 'づ', romaji: 'dzu' },
    { kana: 'で', romaji: 'de' }, { kana: 'ど', romaji: 'do' },
  ]},
  { id: 'hd-b', script: 'Hiragana — Dakuten', jlpt: 'N5', title: 'B row (ba–bo)', cards: [
    { kana: 'ば', romaji: 'ba' }, { kana: 'び', romaji: 'bi' }, { kana: 'ぶ', romaji: 'bu' },
    { kana: 'べ', romaji: 'be' }, { kana: 'ぼ', romaji: 'bo' },
  ]},
  { id: 'hd-p', script: 'Hiragana — Dakuten', jlpt: 'N5', title: 'P row (pa–po)', cards: [
    { kana: 'ぱ', romaji: 'pa' }, { kana: 'ぴ', romaji: 'pi' }, { kana: 'ぷ', romaji: 'pu' },
    { kana: 'ぺ', romaji: 'pe' }, { kana: 'ぽ', romaji: 'po' },
  ]},

  // ---------- HIRAGANA — YŌON (contracted combos) ----------
  { id: 'hy-1', script: 'Hiragana — Combos', jlpt: 'N5', title: 'KY · SH', cards: [
    { kana: 'きゃ', romaji: 'kya' }, { kana: 'きゅ', romaji: 'kyu' }, { kana: 'きょ', romaji: 'kyo' },
    { kana: 'しゃ', romaji: 'sha' }, { kana: 'しゅ', romaji: 'shu' }, { kana: 'しょ', romaji: 'sho' },
  ]},
  { id: 'hy-2', script: 'Hiragana — Combos', jlpt: 'N5', title: 'CH · NY', cards: [
    { kana: 'ちゃ', romaji: 'cha' }, { kana: 'ちゅ', romaji: 'chu' }, { kana: 'ちょ', romaji: 'cho' },
    { kana: 'にゃ', romaji: 'nya' }, { kana: 'にゅ', romaji: 'nyu' }, { kana: 'にょ', romaji: 'nyo' },
  ]},
  { id: 'hy-3', script: 'Hiragana — Combos', jlpt: 'N5', title: 'HY · MY', cards: [
    { kana: 'ひゃ', romaji: 'hya' }, { kana: 'ひゅ', romaji: 'hyu' }, { kana: 'ひょ', romaji: 'hyo' },
    { kana: 'みゃ', romaji: 'mya' }, { kana: 'みゅ', romaji: 'myu' }, { kana: 'みょ', romaji: 'myo' },
  ]},
  { id: 'hy-4', script: 'Hiragana — Combos', jlpt: 'N5', title: 'RY · GY', cards: [
    { kana: 'りゃ', romaji: 'rya' }, { kana: 'りゅ', romaji: 'ryu' }, { kana: 'りょ', romaji: 'ryo' },
    { kana: 'ぎゃ', romaji: 'gya' }, { kana: 'ぎゅ', romaji: 'gyu' }, { kana: 'ぎょ', romaji: 'gyo' },
  ]},
  { id: 'hy-5', script: 'Hiragana — Combos', jlpt: 'N5', title: 'J · BY · PY', cards: [
    { kana: 'じゃ', romaji: 'ja' }, { kana: 'じゅ', romaji: 'ju' }, { kana: 'じょ', romaji: 'jo' },
    { kana: 'びゃ', romaji: 'bya' }, { kana: 'びゅ', romaji: 'byu' }, { kana: 'びょ', romaji: 'byo' },
    { kana: 'ぴゃ', romaji: 'pya' }, { kana: 'ぴゅ', romaji: 'pyu' }, { kana: 'ぴょ', romaji: 'pyo' },
  ]},

  // ---------- KATAKANA — DAKUTEN / HANDAKUTEN ----------
  { id: 'kd-g', script: 'Katakana — Dakuten', jlpt: 'N5', title: 'G row (ga–go)', cards: [
    { kana: 'ガ', romaji: 'ga' }, { kana: 'ギ', romaji: 'gi' }, { kana: 'グ', romaji: 'gu' },
    { kana: 'ゲ', romaji: 'ge' }, { kana: 'ゴ', romaji: 'go' },
  ]},
  { id: 'kd-z', script: 'Katakana — Dakuten', jlpt: 'N5', title: 'Z row (za–zo)', cards: [
    { kana: 'ザ', romaji: 'za' }, { kana: 'ジ', romaji: 'ji' }, { kana: 'ズ', romaji: 'zu' },
    { kana: 'ゼ', romaji: 'ze' }, { kana: 'ゾ', romaji: 'zo' },
  ]},
  { id: 'kd-d', script: 'Katakana — Dakuten', jlpt: 'N5', title: 'D row (da–do)', cards: [
    { kana: 'ダ', romaji: 'da' }, { kana: 'ヂ', romaji: 'dji' }, { kana: 'ヅ', romaji: 'dzu' },
    { kana: 'デ', romaji: 'de' }, { kana: 'ド', romaji: 'do' },
  ]},
  { id: 'kd-b', script: 'Katakana — Dakuten', jlpt: 'N5', title: 'B row (ba–bo)', cards: [
    { kana: 'バ', romaji: 'ba' }, { kana: 'ビ', romaji: 'bi' }, { kana: 'ブ', romaji: 'bu' },
    { kana: 'ベ', romaji: 'be' }, { kana: 'ボ', romaji: 'bo' },
  ]},
  { id: 'kd-p', script: 'Katakana — Dakuten', jlpt: 'N5', title: 'P row (pa–po)', cards: [
    { kana: 'パ', romaji: 'pa' }, { kana: 'ピ', romaji: 'pi' }, { kana: 'プ', romaji: 'pu' },
    { kana: 'ペ', romaji: 'pe' }, { kana: 'ポ', romaji: 'po' },
  ]},

  // ---------- KATAKANA — YŌON (contracted combos) ----------
  { id: 'ky-1', script: 'Katakana — Combos', jlpt: 'N5', title: 'KY · SH', cards: [
    { kana: 'キャ', romaji: 'kya' }, { kana: 'キュ', romaji: 'kyu' }, { kana: 'キョ', romaji: 'kyo' },
    { kana: 'シャ', romaji: 'sha' }, { kana: 'シュ', romaji: 'shu' }, { kana: 'ショ', romaji: 'sho' },
  ]},
  { id: 'ky-2', script: 'Katakana — Combos', jlpt: 'N5', title: 'CH · NY', cards: [
    { kana: 'チャ', romaji: 'cha' }, { kana: 'チュ', romaji: 'chu' }, { kana: 'チョ', romaji: 'cho' },
    { kana: 'ニャ', romaji: 'nya' }, { kana: 'ニュ', romaji: 'nyu' }, { kana: 'ニョ', romaji: 'nyo' },
  ]},
  { id: 'ky-3', script: 'Katakana — Combos', jlpt: 'N5', title: 'HY · MY', cards: [
    { kana: 'ヒャ', romaji: 'hya' }, { kana: 'ヒュ', romaji: 'hyu' }, { kana: 'ヒョ', romaji: 'hyo' },
    { kana: 'ミャ', romaji: 'mya' }, { kana: 'ミュ', romaji: 'myu' }, { kana: 'ミョ', romaji: 'myo' },
  ]},
  { id: 'ky-4', script: 'Katakana — Combos', jlpt: 'N5', title: 'RY · GY', cards: [
    { kana: 'リャ', romaji: 'rya' }, { kana: 'リュ', romaji: 'ryu' }, { kana: 'リョ', romaji: 'ryo' },
    { kana: 'ギャ', romaji: 'gya' }, { kana: 'ギュ', romaji: 'gyu' }, { kana: 'ギョ', romaji: 'gyo' },
  ]},
  { id: 'ky-5', script: 'Katakana — Combos', jlpt: 'N5', title: 'J · BY · PY', cards: [
    { kana: 'ジャ', romaji: 'ja' }, { kana: 'ジュ', romaji: 'ju' }, { kana: 'ジョ', romaji: 'jo' },
    { kana: 'ビャ', romaji: 'bya' }, { kana: 'ビュ', romaji: 'byu' }, { kana: 'ビョ', romaji: 'byo' },
    { kana: 'ピャ', romaji: 'pya' }, { kana: 'ピュ', romaji: 'pyu' }, { kana: 'ピョ', romaji: 'pyo' },
  ]},
];

// All distinct romaji, used to build quiz distractors.
const ALL_ROMAJI = [...new Set(LESSONS.flatMap(l => l.cards.map(c => c.romaji)))];

/* ---------------- Cross-script "bridge" lessons ----------------
   Capstone after katakana: match each hiragana to its katakana twin.
   Built by pairing the two scripts on a shared romaji. Shown in
   batches of 5 inside the bridge route. type:'bridge' marks them. */
(function buildBridges() {
  const hira = {}, kata = {};
  LESSONS.forEach(l => l.cards.forEach(c => {
    if (l.script === 'Hiragana') hira[c.romaji] = c.kana;
    else if (l.script === 'Katakana') kata[c.romaji] = c.kana;
  }));
  const mk = (id, title, romajis) => ({
    id, title, script: 'Hiragana ↔ Katakana', type: 'bridge', jlpt: 'N5', cards: [],
    pairs: romajis.map(r => ({ hira: hira[r], kata: kata[r], romaji: r })),
  });
  LESSONS.push(
    mk('b-1', 'Vowels · K · S', ['a','i','u','e','o','ka','ki','ku','ke','ko','sa','shi','su','se','so']),
    mk('b-2', 'T · N · H',       ['ta','chi','tsu','te','to','na','ni','nu','ne','no','ha','hi','fu','he','ho']),
    mk('b-3', 'M · Y · R · W · N', ['ma','mi','mu','me','mo','ya','yu','yo','ra','ri','ru','re','ro','wa','wo','n']),
  );
})();

/* ---------------- Survival vocabulary (words mode) ----------------
   mode:'words' lessons answer with the English `meaning`, not romaji.
   `kana` is the word written in kana; `romaji` is its pronunciation. */
LESSONS.push({
  id: 'w-1', script: 'Survival Words', jlpt: 'N5', mode: 'words', title: 'Everyday words',
  cards: [
    { kana: 'こんにちは', romaji: 'konnichiwa', meaning: 'hello' },
    { kana: 'ありがとう', romaji: 'arigatō', meaning: 'thank you' },
    { kana: 'はい', romaji: 'hai', meaning: 'yes' },
    { kana: 'いいえ', romaji: 'iie', meaning: 'no' },
    { kana: 'すみません', romaji: 'sumimasen', meaning: "excuse me / I'm sorry" },
    { kana: 'おはよう', romaji: 'ohayō', meaning: 'good morning' },
    { kana: 'さようなら', romaji: 'sayōnara', meaning: 'goodbye' },
    { kana: 'みず', romaji: 'mizu', meaning: 'water' },
    { kana: 'たべもの', romaji: 'tabemono', meaning: 'food' },
    { kana: 'ともだち', romaji: 'tomodachi', meaning: 'friend' },
    { kana: 'なまえ', romaji: 'namae', meaning: 'name' },
    { kana: 'えき', romaji: 'eki', meaning: 'station' },
    { kana: 'トイレ', romaji: 'toire', meaning: 'toilet' },
    { kana: 'いくら', romaji: 'ikura', meaning: 'how much?' },
    { kana: 'だいじょうぶ', romaji: 'daijōbu', meaning: "it's okay" },
  ],
});

/* ---------------- Level 2: daily-use phrases (words mode) ----------------
   Same engine as Survival Words — the answer is the English meaning. */
LESSONS.push(
  { id: 'p-1', script: 'Phrases — Greetings', jlpt: 'N5', mode: 'words', title: 'Greetings & meeting', cards: [
    { kana: 'はじめまして', romaji: 'hajimemashite', meaning: 'nice to meet you' },
    { kana: 'おげんきですか', romaji: 'o-genki desu ka', meaning: 'how are you?' },
    { kana: 'げんきです', romaji: 'genki desu', meaning: "I'm well" },
    { kana: 'おなまえは', romaji: 'o-namae wa', meaning: "what's your name?" },
    { kana: 'またあした', romaji: 'mata ashita', meaning: 'see you tomorrow' },
  ]},
  { id: 'p-2', script: 'Phrases — Getting By', jlpt: 'N5', mode: 'words', title: 'Getting by', cards: [
    { kana: 'ちょっとまって', romaji: 'chotto matte', meaning: 'wait a moment' },
    { kana: 'わかりません', romaji: 'wakarimasen', meaning: "I don't understand" },
    { kana: 'もういちどおねがいします', romaji: 'mō ichido onegaishimasu', meaning: 'once more, please' },
    { kana: 'えいごをはなせますか', romaji: 'eigo o hanasemasu ka', meaning: 'do you speak English?' },
    { kana: 'たすけて', romaji: 'tasukete', meaning: 'help!' },
  ]},
  { id: 'p-3', script: 'Phrases — Out & About', jlpt: 'N5', mode: 'words', title: 'Out & about', cards: [
    { kana: 'これはいくらですか', romaji: 'kore wa ikura desu ka', meaning: 'how much is this?' },
    { kana: 'えきはどこですか', romaji: 'eki wa doko desu ka', meaning: 'where is the station?' },
    { kana: 'メニューをください', romaji: 'menyū o kudasai', meaning: 'menu, please' },
    { kana: 'おすすめはなんですか', romaji: 'osusume wa nan desu ka', meaning: 'what do you recommend?' },
    { kana: 'おかいけいおねがいします', romaji: 'o-kaikei onegaishimasu', meaning: 'check, please' },
  ]},
);

/* ---------------- Greetings & politeness (words mode) ----------------
   "Survival Japanese" unit: casual vs formal greetings, plus polite
   set-phrases. Register is noted in the meaning; a few textbook terms
   that natives rarely use are flagged. */
LESSONS.push(
  { id: 'g-greet', script: 'Greetings & Politeness', jlpt: 'N5', mode: 'words', title: 'Greetings — formal & casual', cards: [
    { kana: 'おはようございます', romaji: 'ohayō gozaimasu', meaning: 'good morning (formal)' },
    { kana: 'こんにちは', romaji: 'konnichiwa', meaning: 'hello / good afternoon' },
    { kana: 'こんばんは', romaji: 'konbanwa', meaning: 'good evening' },
    { kana: 'おやすみなさい', romaji: 'oyasuminasai', meaning: 'good night (polite)' },
    { kana: 'さようなら', romaji: 'sayōnara', meaning: 'goodbye (formal, rarely used casually)' },
    { kana: 'おげんきですか', romaji: 'o-genki desu ka', meaning: 'how are you? (polite)' },
    { kana: 'ひさしぶりです', romaji: 'hisashiburi desu', meaning: 'long time no see (polite)' },
    { kana: 'おはよう', romaji: 'ohayō', meaning: 'morning (casual)' },
    { kana: 'やあ', romaji: 'yā', meaning: 'hi / hey (casual)' },
    { kana: 'げんき？', romaji: 'genki?', meaning: "how's it going? (casual)" },
    { kana: 'ひさしぶり', romaji: 'hisashiburi', meaning: 'long time, no see (casual)' },
    { kana: 'またね', romaji: 'mata ne', meaning: 'see you (casual)' },
    { kana: 'じゃあね', romaji: 'jā ne', meaning: 'see ya (casual)' },
    { kana: 'おやすみ', romaji: 'oyasumi', meaning: 'night (casual)' },
    { kana: 'バイバイ', romaji: 'baibai', meaning: 'bye-bye (casual)' },
  ]},
  { id: 'g-polite', script: 'Greetings & Politeness', jlpt: 'N5', mode: 'words', title: 'Polite language', cards: [
    { kana: 'ありがとうございます', romaji: 'arigatō gozaimasu', meaning: 'thank you (polite)' },
    { kana: 'どういたしまして', romaji: 'dō itashimashite', meaning: "you're welcome (textbook — natives rarely say it)" },
    { kana: 'すみません', romaji: 'sumimasen', meaning: 'excuse me / sorry' },
    { kana: 'おねがいします', romaji: 'onegaishimasu', meaning: 'please' },
    { kana: 'しつれいします', romaji: 'shitsurei shimasu', meaning: 'excuse me / pardon (formal)' },
    { kana: 'だいじょうぶです', romaji: 'daijōbu desu', meaning: "it's all right / I'm fine" },
    { kana: 'いらっしゃいませ', romaji: 'irasshaimase', meaning: 'welcome (said by shop staff, not you)' },
  ]},
);

// Distinct word meanings, used to build distractors for words-mode quizzes.
const ALL_MEANINGS = [...new Set(
  LESSONS.filter(l => l.mode === 'words').flatMap(l => l.cards.map(c => c.meaning))
)];

/* ---------------- Build (spell-the-word) capstone ----------------
   type:'build' — assemble each survival word from kana tiles. Reuses the
   Survival Words cards so there's a single source of truth for the words. */
LESSONS.push({
  id: 'build-1', script: 'Spell It Out', jlpt: 'N5', type: 'build', title: 'Spell the word',
  cards: LESSONS.find(l => l.id === 'w-1').cards,
});

