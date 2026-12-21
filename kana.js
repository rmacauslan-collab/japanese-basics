// Kana + vocabulary data for Japanese Basics.
//
// Path shape:
//   Hiragana (base 46) — with a few "basics" word sets interleaved between rows.
//   After the final hiragana row the path BRANCHES into two tracks that both
//   unlock at once and can be done in any order:
//     • Katakana & advanced kana — hiragana dakuten/combos, then all katakana,
//       capped by the hiragana↔katakana bridges.
//     • Vocabulary & phrases — survival words, phrases, greetings, spell capstone.
//
// Fields per lesson:
//   id      unique key (also the localStorage progress key — do not rename casually)
//   script  display sub-label on the home screen; lessons sharing phase + script
//           form one collapsible section
//   phase   'hiragana' | 'katakana' | 'vocab'  — drives home-screen grouping
//   title   lesson name shown on the home screen and quiz headers
//   prereq  id (or array of ids) that must be PASSED to unlock this lesson;
//           omit/null for the very first lesson
//   jlpt    JLPT level tag (all current content is N5)
//   mode    'words' — whole-word lessons that answer with `meaning`, not romaji
//   type    'bridge' (script-matching) or 'build' (spell-the-word) special routes
//   cards   the characters/words taught (empty for bridges)
//   pairs   bridges only: { hira, kata, romaji } twins to match
//
// Fields per card:
//   kana    the character(s) shown; also the card's SRS key, so lessons that
//           repeat a word share its review history
//   romaji  the sound (the answer in kana lessons; a reading hint in words mode)
//   meaning words mode only: the English meaning, used as the answer

const LESSONS = [
  // ===================== HIRAGANA (base 46, with basics woven in) =====================
  { id: 'h-a', script: 'Hiragana', phase: 'hiragana', jlpt: 'N5', title: 'Vowels (a–o)', cards: [
    { kana: 'あ', romaji: 'a' },
    { kana: 'い', romaji: 'i' },
    { kana: 'う', romaji: 'u' },
    { kana: 'え', romaji: 'e' },
    { kana: 'お', romaji: 'o' },
  ]},
  { id: 'h-ka', script: 'Hiragana', phase: 'hiragana', jlpt: 'N5', title: 'K row (ka–ko)', prereq: 'h-a', cards: [
    { kana: 'か', romaji: 'ka' },
    { kana: 'き', romaji: 'ki' },
    { kana: 'く', romaji: 'ku' },
    { kana: 'け', romaji: 'ke' },
    { kana: 'こ', romaji: 'ko' },
  ]},

  // ---- Basics 1: the absolute essentials (whole-word recognition) ----
  { id: 'v-basics1', script: 'Basics', phase: 'hiragana', jlpt: 'N5', mode: 'words', title: 'Yes, no, hello', prereq: 'h-ka', cards: [
    { kana: 'はい', romaji: 'hai', meaning: 'yes' },
    { kana: 'いいえ', romaji: 'iie', meaning: 'no' },
    { kana: 'こんにちは', romaji: 'konnichiwa', meaning: 'hello' },
  ]},

  { id: 'h-sa', script: 'Hiragana', phase: 'hiragana', jlpt: 'N5', title: 'S row (sa–so)', prereq: 'h-ka', cards: [
    { kana: 'さ', romaji: 'sa' },
    { kana: 'し', romaji: 'shi' },
    { kana: 'す', romaji: 'su' },
    { kana: 'せ', romaji: 'se' },
    { kana: 'そ', romaji: 'so' },
  ]},
  { id: 'h-ta', script: 'Hiragana', phase: 'hiragana', jlpt: 'N5', title: 'T row (ta–to)', prereq: 'h-sa', cards: [
    { kana: 'た', romaji: 'ta' },
    { kana: 'ち', romaji: 'chi' },
    { kana: 'つ', romaji: 'tsu' },
    { kana: 'て', romaji: 'te' },
    { kana: 'と', romaji: 'to' },
  ]},
  { id: 'h-na', script: 'Hiragana', phase: 'hiragana', jlpt: 'N5', title: 'N row (na–no)', prereq: 'h-ta', cards: [
    { kana: 'な', romaji: 'na' },
    { kana: 'に', romaji: 'ni' },
    { kana: 'ぬ', romaji: 'nu' },
    { kana: 'ね', romaji: 'ne' },
    { kana: 'の', romaji: 'no' },
  ]},

  // ---- Basics 2: courtesy words ----
  { id: 'v-basics2', script: 'Basics', phase: 'hiragana', jlpt: 'N5', mode: 'words', title: 'Thanks & sorry', prereq: 'h-na', cards: [
    { kana: 'ありがとう', romaji: 'arigatō', meaning: 'thank you' },
    { kana: 'すみません', romaji: 'sumimasen', meaning: "excuse me / I'm sorry" },
    { kana: 'おはよう', romaji: 'ohayō', meaning: 'good morning' },
  ]},

  { id: 'h-ha', script: 'Hiragana', phase: 'hiragana', jlpt: 'N5', title: 'H row (ha–ho)', prereq: 'h-na', cards: [
    { kana: 'は', romaji: 'ha' },
    { kana: 'ひ', romaji: 'hi' },
    { kana: 'ふ', romaji: 'fu' },
    { kana: 'へ', romaji: 'he' },
    { kana: 'ほ', romaji: 'ho' },
  ]},
  { id: 'h-ma', script: 'Hiragana', phase: 'hiragana', jlpt: 'N5', title: 'M row (ma–mo)', prereq: 'h-ha', cards: [
    { kana: 'ま', romaji: 'ma' },
    { kana: 'み', romaji: 'mi' },
    { kana: 'む', romaji: 'mu' },
    { kana: 'め', romaji: 'me' },
    { kana: 'も', romaji: 'mo' },
  ]},
  { id: 'h-ya', script: 'Hiragana', phase: 'hiragana', jlpt: 'N5', title: 'Y row (ya–yo)', prereq: 'h-ma', cards: [
    { kana: 'や', romaji: 'ya' },
    { kana: 'ゆ', romaji: 'yu' },
    { kana: 'よ', romaji: 'yo' },
  ]},

  // ---- Basics 3: a few survival nouns + a reassurance ----
  { id: 'v-basics3', script: 'Basics', phase: 'hiragana', jlpt: 'N5', mode: 'words', title: 'Everyday words', prereq: 'h-ya', cards: [
    { kana: 'さようなら', romaji: 'sayōnara', meaning: 'goodbye' },
    { kana: 'みず', romaji: 'mizu', meaning: 'water' },
    { kana: 'ともだち', romaji: 'tomodachi', meaning: 'friend' },
    { kana: 'なまえ', romaji: 'namae', meaning: 'name' },
    { kana: 'だいじょうぶ', romaji: 'daijōbu', meaning: "it's okay" },
  ]},

  { id: 'h-ra', script: 'Hiragana', phase: 'hiragana', jlpt: 'N5', title: 'R row (ra–ro)', prereq: 'h-ya', cards: [
    { kana: 'ら', romaji: 'ra' },
    { kana: 'り', romaji: 'ri' },
    { kana: 'る', romaji: 'ru' },
    { kana: 'れ', romaji: 're' },
    { kana: 'ろ', romaji: 'ro' },
  ]},
  // Final hiragana row — passing this opens BOTH branch tracks below.
  { id: 'h-wa', script: 'Hiragana', phase: 'hiragana', jlpt: 'N5', title: 'W row + N (wa, wo, n)', prereq: 'h-ra', cards: [
    { kana: 'わ', romaji: 'wa' },
    { kana: 'を', romaji: 'wo' },
    { kana: 'ん', romaji: 'n' },
  ]},

  // ===================== TRACK A — KATAKANA & ADVANCED KANA =====================
  // Branches off h-wa. Starts with the rest of hiragana (voiced + combos),
  // then all of katakana, then the cross-script bridges (appended below).

  // ---------- HIRAGANA — DAKUTEN / HANDAKUTEN (voiced + p sounds) ----------
  { id: 'hd-g', script: 'Hiragana — Dakuten', phase: 'katakana', jlpt: 'N5', title: 'G row (ga–go)', prereq: 'h-wa', cards: [
    { kana: 'が', romaji: 'ga' },
    { kana: 'ぎ', romaji: 'gi' },
    { kana: 'ぐ', romaji: 'gu' },
    { kana: 'げ', romaji: 'ge' },
    { kana: 'ご', romaji: 'go' },
  ]},
  { id: 'hd-z', script: 'Hiragana — Dakuten', phase: 'katakana', jlpt: 'N5', title: 'Z row (za–zo)', prereq: 'hd-g', cards: [
    { kana: 'ざ', romaji: 'za' },
    { kana: 'じ', romaji: 'ji' },
    { kana: 'ず', romaji: 'zu' },
    { kana: 'ぜ', romaji: 'ze' },
    { kana: 'ぞ', romaji: 'zo' },
  ]},
  { id: 'hd-d', script: 'Hiragana — Dakuten', phase: 'katakana', jlpt: 'N5', title: 'D row (da–do)', prereq: 'hd-z', cards: [
    { kana: 'だ', romaji: 'da' },
    { kana: 'ぢ', romaji: 'dji' },
    { kana: 'づ', romaji: 'dzu' },
    { kana: 'で', romaji: 'de' },
    { kana: 'ど', romaji: 'do' },
  ]},
  { id: 'hd-b', script: 'Hiragana — Dakuten', phase: 'katakana', jlpt: 'N5', title: 'B row (ba–bo)', prereq: 'hd-d', cards: [
    { kana: 'ば', romaji: 'ba' },
    { kana: 'び', romaji: 'bi' },
    { kana: 'ぶ', romaji: 'bu' },
    { kana: 'べ', romaji: 'be' },
    { kana: 'ぼ', romaji: 'bo' },
  ]},
  { id: 'hd-p', script: 'Hiragana — Dakuten', phase: 'katakana', jlpt: 'N5', title: 'P row (pa–po)', prereq: 'hd-b', cards: [
    { kana: 'ぱ', romaji: 'pa' },
    { kana: 'ぴ', romaji: 'pi' },
    { kana: 'ぷ', romaji: 'pu' },
    { kana: 'ぺ', romaji: 'pe' },
    { kana: 'ぽ', romaji: 'po' },
  ]},

  // ---------- HIRAGANA — YŌON (contracted combos) ----------
  { id: 'hy-1', script: 'Hiragana — Combos', phase: 'katakana', jlpt: 'N5', title: 'KY · SH', prereq: 'hd-p', cards: [
    { kana: 'きゃ', romaji: 'kya' },
    { kana: 'きゅ', romaji: 'kyu' },
    { kana: 'きょ', romaji: 'kyo' },
    { kana: 'しゃ', romaji: 'sha' },
    { kana: 'しゅ', romaji: 'shu' },
    { kana: 'しょ', romaji: 'sho' },
  ]},
  { id: 'hy-2', script: 'Hiragana — Combos', phase: 'katakana', jlpt: 'N5', title: 'CH · NY', prereq: 'hy-1', cards: [
    { kana: 'ちゃ', romaji: 'cha' },
    { kana: 'ちゅ', romaji: 'chu' },
    { kana: 'ちょ', romaji: 'cho' },
    { kana: 'にゃ', romaji: 'nya' },
    { kana: 'にゅ', romaji: 'nyu' },
    { kana: 'にょ', romaji: 'nyo' },
  ]},
  { id: 'hy-3', script: 'Hiragana — Combos', phase: 'katakana', jlpt: 'N5', title: 'HY · MY', prereq: 'hy-2', cards: [
    { kana: 'ひゃ', romaji: 'hya' },
    { kana: 'ひゅ', romaji: 'hyu' },
    { kana: 'ひょ', romaji: 'hyo' },
    { kana: 'みゃ', romaji: 'mya' },
    { kana: 'みゅ', romaji: 'myu' },
    { kana: 'みょ', romaji: 'myo' },
  ]},
  { id: 'hy-4', script: 'Hiragana — Combos', phase: 'katakana', jlpt: 'N5', title: 'RY · GY', prereq: 'hy-3', cards: [
    { kana: 'りゃ', romaji: 'rya' },
    { kana: 'りゅ', romaji: 'ryu' },
    { kana: 'りょ', romaji: 'ryo' },
    { kana: 'ぎゃ', romaji: 'gya' },
    { kana: 'ぎゅ', romaji: 'gyu' },
    { kana: 'ぎょ', romaji: 'gyo' },
  ]},
  { id: 'hy-5', script: 'Hiragana — Combos', phase: 'katakana', jlpt: 'N5', title: 'J · BY · PY', prereq: 'hy-4', cards: [
    { kana: 'じゃ', romaji: 'ja' },
    { kana: 'じゅ', romaji: 'ju' },
    { kana: 'じょ', romaji: 'jo' },
    { kana: 'びゃ', romaji: 'bya' },
    { kana: 'びゅ', romaji: 'byu' },
    { kana: 'びょ', romaji: 'byo' },
    { kana: 'ぴゃ', romaji: 'pya' },
    { kana: 'ぴゅ', romaji: 'pyu' },
    { kana: 'ぴょ', romaji: 'pyo' },
  ]},

  // ---------- KATAKANA (base) ----------
  { id: 'k-a', script: 'Katakana', phase: 'katakana', jlpt: 'N5', title: 'Vowels (a–o)', prereq: 'hy-5', cards: [
    { kana: 'ア', romaji: 'a' },
    { kana: 'イ', romaji: 'i' },
    { kana: 'ウ', romaji: 'u' },
    { kana: 'エ', romaji: 'e' },
    { kana: 'オ', romaji: 'o' },
  ]},
  { id: 'k-ka', script: 'Katakana', phase: 'katakana', jlpt: 'N5', title: 'K row (ka–ko)', prereq: 'k-a', cards: [
    { kana: 'カ', romaji: 'ka' },
    { kana: 'キ', romaji: 'ki' },
    { kana: 'ク', romaji: 'ku' },
    { kana: 'ケ', romaji: 'ke' },
    { kana: 'コ', romaji: 'ko' },
  ]},
  { id: 'k-sa', script: 'Katakana', phase: 'katakana', jlpt: 'N5', title: 'S row (sa–so)', prereq: 'k-ka', cards: [
    { kana: 'サ', romaji: 'sa' },
    { kana: 'シ', romaji: 'shi' },
    { kana: 'ス', romaji: 'su' },
    { kana: 'セ', romaji: 'se' },
    { kana: 'ソ', romaji: 'so' },
  ]},
  { id: 'k-ta', script: 'Katakana', phase: 'katakana', jlpt: 'N5', title: 'T row (ta–to)', prereq: 'k-sa', cards: [
    { kana: 'タ', romaji: 'ta' },
    { kana: 'チ', romaji: 'chi' },
    { kana: 'ツ', romaji: 'tsu' },
    { kana: 'テ', romaji: 'te' },
    { kana: 'ト', romaji: 'to' },
  ]},
  { id: 'k-na', script: 'Katakana', phase: 'katakana', jlpt: 'N5', title: 'N row (na–no)', prereq: 'k-ta', cards: [
    { kana: 'ナ', romaji: 'na' },
    { kana: 'ニ', romaji: 'ni' },
    { kana: 'ヌ', romaji: 'nu' },
    { kana: 'ネ', romaji: 'ne' },
    { kana: 'ノ', romaji: 'no' },
  ]},
  { id: 'k-ha', script: 'Katakana', phase: 'katakana', jlpt: 'N5', title: 'H row (ha–ho)', prereq: 'k-na', cards: [
    { kana: 'ハ', romaji: 'ha' },
    { kana: 'ヒ', romaji: 'hi' },
    { kana: 'フ', romaji: 'fu' },
    { kana: 'ヘ', romaji: 'he' },
    { kana: 'ホ', romaji: 'ho' },
  ]},
  { id: 'k-ma', script: 'Katakana', phase: 'katakana', jlpt: 'N5', title: 'M row (ma–mo)', prereq: 'k-ha', cards: [
    { kana: 'マ', romaji: 'ma' },
    { kana: 'ミ', romaji: 'mi' },
    { kana: 'ム', romaji: 'mu' },
    { kana: 'メ', romaji: 'me' },
    { kana: 'モ', romaji: 'mo' },
  ]},
  { id: 'k-ya', script: 'Katakana', phase: 'katakana', jlpt: 'N5', title: 'Y row (ya–yo)', prereq: 'k-ma', cards: [
    { kana: 'ヤ', romaji: 'ya' },
    { kana: 'ユ', romaji: 'yu' },
    { kana: 'ヨ', romaji: 'yo' },
  ]},
  { id: 'k-ra', script: 'Katakana', phase: 'katakana', jlpt: 'N5', title: 'R row (ra–ro)', prereq: 'k-ya', cards: [
    { kana: 'ラ', romaji: 'ra' },
    { kana: 'リ', romaji: 'ri' },
    { kana: 'ル', romaji: 'ru' },
    { kana: 'レ', romaji: 're' },
    { kana: 'ロ', romaji: 'ro' },
  ]},
  { id: 'k-wa', script: 'Katakana', phase: 'katakana', jlpt: 'N5', title: 'W row + N (wa, wo, n)', prereq: 'k-ra', cards: [
    { kana: 'ワ', romaji: 'wa' },
    { kana: 'ヲ', romaji: 'wo' },
    { kana: 'ン', romaji: 'n' },
  ]},

  // ---------- KATAKANA — DAKUTEN / HANDAKUTEN ----------
  { id: 'kd-g', script: 'Katakana — Dakuten', phase: 'katakana', jlpt: 'N5', title: 'G row (ga–go)', prereq: 'k-wa', cards: [
    { kana: 'ガ', romaji: 'ga' },
    { kana: 'ギ', romaji: 'gi' },
    { kana: 'グ', romaji: 'gu' },
    { kana: 'ゲ', romaji: 'ge' },
    { kana: 'ゴ', romaji: 'go' },
  ]},
  { id: 'kd-z', script: 'Katakana — Dakuten', phase: 'katakana', jlpt: 'N5', title: 'Z row (za–zo)', prereq: 'kd-g', cards: [
    { kana: 'ザ', romaji: 'za' },
    { kana: 'ジ', romaji: 'ji' },
    { kana: 'ズ', romaji: 'zu' },
    { kana: 'ゼ', romaji: 'ze' },
    { kana: 'ゾ', romaji: 'zo' },
  ]},
  { id: 'kd-d', script: 'Katakana — Dakuten', phase: 'katakana', jlpt: 'N5', title: 'D row (da–do)', prereq: 'kd-z', cards: [
    { kana: 'ダ', romaji: 'da' },
    { kana: 'ヂ', romaji: 'dji' },
    { kana: 'ヅ', romaji: 'dzu' },
    { kana: 'デ', romaji: 'de' },
    { kana: 'ド', romaji: 'do' },
  ]},
  { id: 'kd-b', script: 'Katakana — Dakuten', phase: 'katakana', jlpt: 'N5', title: 'B row (ba–bo)', prereq: 'kd-d', cards: [
    { kana: 'バ', romaji: 'ba' },
    { kana: 'ビ', romaji: 'bi' },
    { kana: 'ブ', romaji: 'bu' },
    { kana: 'ベ', romaji: 'be' },
    { kana: 'ボ', romaji: 'bo' },
  ]},
  { id: 'kd-p', script: 'Katakana — Dakuten', phase: 'katakana', jlpt: 'N5', title: 'P row (pa–po)', prereq: 'kd-b', cards: [
    { kana: 'パ', romaji: 'pa' },
    { kana: 'ピ', romaji: 'pi' },
    { kana: 'プ', romaji: 'pu' },
    { kana: 'ペ', romaji: 'pe' },
    { kana: 'ポ', romaji: 'po' },
  ]},

  // ---------- KATAKANA — YŌON (contracted combos) ----------
  { id: 'ky-1', script: 'Katakana — Combos', phase: 'katakana', jlpt: 'N5', title: 'KY · SH', prereq: 'kd-p', cards: [
    { kana: 'キャ', romaji: 'kya' },
    { kana: 'キュ', romaji: 'kyu' },
    { kana: 'キョ', romaji: 'kyo' },
    { kana: 'シャ', romaji: 'sha' },
    { kana: 'シュ', romaji: 'shu' },
    { kana: 'ショ', romaji: 'sho' },
  ]},
  { id: 'ky-2', script: 'Katakana — Combos', phase: 'katakana', jlpt: 'N5', title: 'CH · NY', prereq: 'ky-1', cards: [
    { kana: 'チャ', romaji: 'cha' },
    { kana: 'チュ', romaji: 'chu' },
    { kana: 'チョ', romaji: 'cho' },
    { kana: 'ニャ', romaji: 'nya' },
    { kana: 'ニュ', romaji: 'nyu' },
    { kana: 'ニョ', romaji: 'nyo' },
  ]},
  { id: 'ky-3', script: 'Katakana — Combos', phase: 'katakana', jlpt: 'N5', title: 'HY · MY', prereq: 'ky-2', cards: [
    { kana: 'ヒャ', romaji: 'hya' },
    { kana: 'ヒュ', romaji: 'hyu' },
    { kana: 'ヒョ', romaji: 'hyo' },
    { kana: 'ミャ', romaji: 'mya' },
    { kana: 'ミュ', romaji: 'myu' },
    { kana: 'ミョ', romaji: 'myo' },
  ]},
  { id: 'ky-4', script: 'Katakana — Combos', phase: 'katakana', jlpt: 'N5', title: 'RY · GY', prereq: 'ky-3', cards: [
    { kana: 'リャ', romaji: 'rya' },
    { kana: 'リュ', romaji: 'ryu' },
    { kana: 'リョ', romaji: 'ryo' },
    { kana: 'ギャ', romaji: 'gya' },
    { kana: 'ギュ', romaji: 'gyu' },
    { kana: 'ギョ', romaji: 'gyo' },
  ]},
  { id: 'ky-5', script: 'Katakana — Combos', phase: 'katakana', jlpt: 'N5', title: 'J · BY · PY', prereq: 'ky-4', cards: [
    { kana: 'ジャ', romaji: 'ja' },
    { kana: 'ジュ', romaji: 'ju' },
    { kana: 'ジョ', romaji: 'jo' },
    { kana: 'ビャ', romaji: 'bya' },
    { kana: 'ビュ', romaji: 'byu' },
    { kana: 'ビョ', romaji: 'byo' },
    { kana: 'ピャ', romaji: 'pya' },
    { kana: 'ピュ', romaji: 'pyu' },
    { kana: 'ピョ', romaji: 'pyo' },
  ]},
];

// All distinct kana sounds (excludes word/build lessons), used for quiz distractors.
const ALL_ROMAJI = [...new Set(
  LESSONS.filter(l => !l.mode && !l.type).flatMap(l => l.cards.map(c => c.romaji))
)];

/* ---------------- Cross-script "bridge" lessons (Track A capstone) ----------------
   Match each hiragana to its katakana twin. Built by pairing the two scripts on a
   shared romaji. Shown in batches of 5 inside the bridge route. type:'bridge' marks
   them. Pushed here (before the vocab track) so they sit at the end of Track A. */
(function buildBridges() {
  const hiraByRomaji = {}, kataByRomaji = {};
  LESSONS.forEach(l => l.cards.forEach(c => {
    if (l.script === 'Hiragana') hiraByRomaji[c.romaji] = c.kana;
    else if (l.script === 'Katakana') kataByRomaji[c.romaji] = c.kana;
  }));
  const makeBridge = (id, title, prereq, romajis) => ({
    id, title, script: 'Hiragana ↔ Katakana', phase: 'katakana', type: 'bridge', jlpt: 'N5', prereq, cards: [],
    pairs: romajis.map(r => ({ hira: hiraByRomaji[r], kata: kataByRomaji[r], romaji: r })),
  });
  LESSONS.push(
    makeBridge('b-1', 'Vowels · K · S', 'ky-5', ['a', 'i', 'u', 'e', 'o', 'ka', 'ki', 'ku', 'ke', 'ko', 'sa', 'shi', 'su', 'se', 'so']),
    makeBridge('b-2', 'T · N · H', 'b-1', ['ta', 'chi', 'tsu', 'te', 'to', 'na', 'ni', 'nu', 'ne', 'no', 'ha', 'hi', 'fu', 'he', 'ho']),
    makeBridge('b-3', 'M · Y · R · W · N', 'b-2', ['ma', 'mi', 'mu', 'me', 'mo', 'ya', 'yu', 'yo', 'ra', 'ri', 'ru', 're', 'ro', 'wa', 'wo', 'n']),
  );
})();

// ===================== TRACK B — VOCABULARY & PHRASES =====================
// Also branches off h-wa. The remaining survival words, then phrases, greetings,
// and the spell-the-word capstone.

LESSONS.push(
  // Leftover survival words not covered by the interleaved Basics sets.
  { id: 'v-more', script: 'Survival Words', phase: 'vocab', jlpt: 'N5', mode: 'words', title: 'More survival words', prereq: 'h-wa', cards: [
    { kana: 'たべもの', romaji: 'tabemono', meaning: 'food' },
    { kana: 'えき', romaji: 'eki', meaning: 'station' },
    { kana: 'トイレ', romaji: 'toire', meaning: 'toilet' },
    { kana: 'いくら', romaji: 'ikura', meaning: 'how much?' },
  ]},

  { id: 'p-1', script: 'Phrases — Greetings', phase: 'vocab', jlpt: 'N5', mode: 'words', title: 'Greetings & meeting', prereq: 'v-more', cards: [
    { kana: 'はじめまして', romaji: 'hajimemashite', meaning: 'nice to meet you' },
    { kana: 'おげんきですか', romaji: 'o-genki desu ka', meaning: 'how are you?' },
    { kana: 'げんきです', romaji: 'genki desu', meaning: "I'm well" },
    { kana: 'おなまえは', romaji: 'o-namae wa', meaning: "what's your name?" },
    { kana: 'またあした', romaji: 'mata ashita', meaning: 'see you tomorrow' },
  ]},
  { id: 'p-2', script: 'Phrases — Getting By', phase: 'vocab', jlpt: 'N5', mode: 'words', title: 'Getting by', prereq: 'p-1', cards: [
    { kana: 'ちょっとまって', romaji: 'chotto matte', meaning: 'wait a moment' },
    { kana: 'わかりません', romaji: 'wakarimasen', meaning: "I don't understand" },
    { kana: 'もういちどおねがいします', romaji: 'mō ichido onegaishimasu', meaning: 'once more, please' },
    { kana: 'えいごをはなせますか', romaji: 'eigo o hanasemasu ka', meaning: 'do you speak English?' },
    { kana: 'たすけて', romaji: 'tasukete', meaning: 'help!' },
  ]},
  { id: 'p-3', script: 'Phrases — Out & About', phase: 'vocab', jlpt: 'N5', mode: 'words', title: 'Out & about', prereq: 'p-2', cards: [
    { kana: 'これはいくらですか', romaji: 'kore wa ikura desu ka', meaning: 'how much is this?' },
    { kana: 'えきはどこですか', romaji: 'eki wa doko desu ka', meaning: 'where is the station?' },
    { kana: 'メニューをください', romaji: 'menyū o kudasai', meaning: 'menu, please' },
    { kana: 'おすすめはなんですか', romaji: 'osusume wa nan desu ka', meaning: 'what do you recommend?' },
    { kana: 'おかいけいおねがいします', romaji: 'o-kaikei onegaishimasu', meaning: 'check, please' },
  ]},

  { id: 'g-greet', script: 'Greetings & Politeness', phase: 'vocab', jlpt: 'N5', mode: 'words', title: 'Greetings — formal & casual', prereq: 'p-3', cards: [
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
  { id: 'g-polite', script: 'Greetings & Politeness', phase: 'vocab', jlpt: 'N5', mode: 'words', title: 'Polite language', prereq: 'g-greet', cards: [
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

/* ---------------- Build (spell-the-word) capstone — Track B finale ----------------
   type:'build' — assemble each word from kana tiles. Reuses the hiragana-only
   survival words gathered from the Basics sets + More survival words (katakana
   words like トイレ are excluded so this stays doable without the katakana track). */
LESSONS.push({
  id: 'build-1', script: 'Spell It Out', phase: 'vocab', type: 'build', jlpt: 'N5', title: 'Spell the word', prereq: 'g-polite',
  cards: ['v-basics1', 'v-basics2', 'v-basics3', 'v-more']
    .flatMap(id => LESSONS.find(l => l.id === id).cards)
    .filter(c => !/[゠-ヿ]/.test(c.kana)),
});
