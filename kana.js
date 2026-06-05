// Kana data for the Japanese learning PWA.
// Each lesson is a row of the gojūon (the standard 5-sound groupings).
// `script` labels the lesson; `kana` is the character; `romaji` is its sound.

const LESSONS = [
  // ---------- HIRAGANA ----------
  { id: 'h-a',  script: 'Hiragana', title: 'Vowels (a–o)', cards: [
    { kana: 'あ', romaji: 'a' }, { kana: 'い', romaji: 'i' }, { kana: 'う', romaji: 'u' },
    { kana: 'え', romaji: 'e' }, { kana: 'お', romaji: 'o' },
  ]},
  { id: 'h-ka', script: 'Hiragana', title: 'K row (ka–ko)', cards: [
    { kana: 'か', romaji: 'ka' }, { kana: 'き', romaji: 'ki' }, { kana: 'く', romaji: 'ku' },
    { kana: 'け', romaji: 'ke' }, { kana: 'こ', romaji: 'ko' },
  ]},
  { id: 'h-sa', script: 'Hiragana', title: 'S row (sa–so)', cards: [
    { kana: 'さ', romaji: 'sa' }, { kana: 'し', romaji: 'shi' }, { kana: 'す', romaji: 'su' },
    { kana: 'せ', romaji: 'se' }, { kana: 'そ', romaji: 'so' },
  ]},
  { id: 'h-ta', script: 'Hiragana', title: 'T row (ta–to)', cards: [
    { kana: 'た', romaji: 'ta' }, { kana: 'ち', romaji: 'chi' }, { kana: 'つ', romaji: 'tsu' },
    { kana: 'て', romaji: 'te' }, { kana: 'と', romaji: 'to' },
  ]},
  { id: 'h-na', script: 'Hiragana', title: 'N row (na–no)', cards: [
    { kana: 'な', romaji: 'na' }, { kana: 'に', romaji: 'ni' }, { kana: 'ぬ', romaji: 'nu' },
    { kana: 'ね', romaji: 'ne' }, { kana: 'の', romaji: 'no' },
  ]},
  { id: 'h-ha', script: 'Hiragana', title: 'H row (ha–ho)', cards: [
    { kana: 'は', romaji: 'ha' }, { kana: 'ひ', romaji: 'hi' }, { kana: 'ふ', romaji: 'fu' },
    { kana: 'へ', romaji: 'he' }, { kana: 'ほ', romaji: 'ho' },
  ]},
  { id: 'h-ma', script: 'Hiragana', title: 'M row (ma–mo)', cards: [
    { kana: 'ま', romaji: 'ma' }, { kana: 'み', romaji: 'mi' }, { kana: 'む', romaji: 'mu' },
    { kana: 'め', romaji: 'me' }, { kana: 'も', romaji: 'mo' },
  ]},
  { id: 'h-ya', script: 'Hiragana', title: 'Y row (ya–yo)', cards: [
    { kana: 'や', romaji: 'ya' }, { kana: 'ゆ', romaji: 'yu' }, { kana: 'よ', romaji: 'yo' },
  ]},
  { id: 'h-ra', script: 'Hiragana', title: 'R row (ra–ro)', cards: [
    { kana: 'ら', romaji: 'ra' }, { kana: 'り', romaji: 'ri' }, { kana: 'る', romaji: 'ru' },
    { kana: 'れ', romaji: 're' }, { kana: 'ろ', romaji: 'ro' },
  ]},
  { id: 'h-wa', script: 'Hiragana', title: 'W row + N (wa, wo, n)', cards: [
    { kana: 'わ', romaji: 'wa' }, { kana: 'を', romaji: 'wo' }, { kana: 'ん', romaji: 'n' },
  ]},

  // ---------- KATAKANA ----------
  { id: 'k-a',  script: 'Katakana', title: 'Vowels (a–o)', cards: [
    { kana: 'ア', romaji: 'a' }, { kana: 'イ', romaji: 'i' }, { kana: 'ウ', romaji: 'u' },
    { kana: 'エ', romaji: 'e' }, { kana: 'オ', romaji: 'o' },
  ]},
  { id: 'k-ka', script: 'Katakana', title: 'K row (ka–ko)', cards: [
    { kana: 'カ', romaji: 'ka' }, { kana: 'キ', romaji: 'ki' }, { kana: 'ク', romaji: 'ku' },
    { kana: 'ケ', romaji: 'ke' }, { kana: 'コ', romaji: 'ko' },
  ]},
  { id: 'k-sa', script: 'Katakana', title: 'S row (sa–so)', cards: [
    { kana: 'サ', romaji: 'sa' }, { kana: 'シ', romaji: 'shi' }, { kana: 'ス', romaji: 'su' },
    { kana: 'セ', romaji: 'se' }, { kana: 'ソ', romaji: 'so' },
  ]},
  { id: 'k-ta', script: 'Katakana', title: 'T row (ta–to)', cards: [
    { kana: 'タ', romaji: 'ta' }, { kana: 'チ', romaji: 'chi' }, { kana: 'ツ', romaji: 'tsu' },
    { kana: 'テ', romaji: 'te' }, { kana: 'ト', romaji: 'to' },
  ]},
  { id: 'k-na', script: 'Katakana', title: 'N row (na–no)', cards: [
    { kana: 'ナ', romaji: 'na' }, { kana: 'ニ', romaji: 'ni' }, { kana: 'ヌ', romaji: 'nu' },
    { kana: 'ネ', romaji: 'ne' }, { kana: 'ノ', romaji: 'no' },
  ]},
  { id: 'k-ha', script: 'Katakana', title: 'H row (ha–ho)', cards: [
    { kana: 'ハ', romaji: 'ha' }, { kana: 'ヒ', romaji: 'hi' }, { kana: 'フ', romaji: 'fu' },
    { kana: 'ヘ', romaji: 'he' }, { kana: 'ホ', romaji: 'ho' },
  ]},
  { id: 'k-ma', script: 'Katakana', title: 'M row (ma–mo)', cards: [
    { kana: 'マ', romaji: 'ma' }, { kana: 'ミ', romaji: 'mi' }, { kana: 'ム', romaji: 'mu' },
    { kana: 'メ', romaji: 'me' }, { kana: 'モ', romaji: 'mo' },
  ]},
  { id: 'k-ya', script: 'Katakana', title: 'Y row (ya–yo)', cards: [
    { kana: 'ヤ', romaji: 'ya' }, { kana: 'ユ', romaji: 'yu' }, { kana: 'ヨ', romaji: 'yo' },
  ]},
  { id: 'k-ra', script: 'Katakana', title: 'R row (ra–ro)', cards: [
    { kana: 'ラ', romaji: 'ra' }, { kana: 'リ', romaji: 'ri' }, { kana: 'ル', romaji: 'ru' },
    { kana: 'レ', romaji: 're' }, { kana: 'ロ', romaji: 'ro' },
  ]},
  { id: 'k-wa', script: 'Katakana', title: 'W row + N (wa, wo, n)', cards: [
    { kana: 'ワ', romaji: 'wa' }, { kana: 'ヲ', romaji: 'wo' }, { kana: 'ン', romaji: 'n' },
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
    id, title, script: 'Hiragana ↔ Katakana', type: 'bridge', cards: [],
    pairs: romajis.map(r => ({ hira: hira[r], kata: kata[r], romaji: r })),
  });
  LESSONS.push(
    mk('b-1', 'Vowels · K · S', ['a','i','u','e','o','ka','ki','ku','ke','ko','sa','shi','su','se','so']),
    mk('b-2', 'T · N · H',       ['ta','chi','tsu','te','to','na','ni','nu','ne','no','ha','hi','fu','he','ho']),
    mk('b-3', 'M · Y · R · W · N', ['ma','mi','mu','me','mo','ya','yu','yo','ra','ri','ru','re','ro','wa','wo','n']),
  );
})();
