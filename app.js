/* ===========================================================
   Kana Quest — core app
   Modes: Flashcards (learn) -> Quiz (gates advancement) -> SRS review
   State persists in localStorage. Audio via Web Speech API.
   =========================================================== */

'use strict';

const PASS_THRESHOLD = 0.8;   // % correct needed to clear a lesson
const DAY = 24 * 60 * 60 * 1000;
const PROFILES_KEY = 'kanaquest.profiles';
const CURRENT_KEY = 'kanaquest.current';
const LEGACY_KEY = 'kanaquest.v1';   // pre-profiles single store (for migration)

const app = document.getElementById('app');
const titleEl = document.getElementById('title');
const backBtn = document.getElementById('backBtn');

/* ---------------- Profiles (local, per-device) ----------------
   NOTE: this is NOT secure authentication. Profiles and their
   (hashed) passwords live in this browser's localStorage, which
   anyone with the device can read. It exists only so multiple
   people can share a device, keep separate progress, and switch
   users — not to protect data. Real accounts need a backend. */
let currentId = null;
const progressKey = id => 'kanaquest.v1.' + id;

function loadProfiles() {
  try { return JSON.parse(localStorage.getItem(PROFILES_KEY)) || []; } catch (e) { return []; }
}
function saveProfiles(list) {
  try { localStorage.setItem(PROFILES_KEY, JSON.stringify(list)); } catch (e) {}
}
const getProfile = id => loadProfiles().find(p => p.id === id) || null;
const nameTaken = name => loadProfiles().some(p => p.name.toLowerCase() === name.trim().toLowerCase());

const randSalt = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

// Lightweight hash so passwords aren't stored in plain text. Still NOT
// real security (no server, brute-forceable locally) — just basic hygiene.
async function hashPassword(pw, salt) {
  const data = salt + ':' + pw;
  if (window.crypto && crypto.subtle) {
    try {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data));
      return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
    } catch (e) { /* fall through to weak hash */ }
  }
  let h = 5381;
  for (let i = 0; i < data.length; i++) h = ((h << 5) + h + data.charCodeAt(i)) >>> 0;
  return 'x' + h.toString(16);
}

async function createProfile(name, pw) {
  const list = loadProfiles();
  const id = 'p_' + randSalt();
  const salt = randSalt();
  const hash = pw ? await hashPassword(pw, salt) : '';
  list.push({ id, name: name.trim(), salt, hash, createdAt: Date.now() });
  saveProfiles(list);
  // Migrate any pre-profiles progress into the very first profile created.
  if (list.length === 1) {
    try {
      const legacy = localStorage.getItem(LEGACY_KEY);
      if (legacy) localStorage.setItem(progressKey(id), legacy);
    } catch (e) {}
  }
  return id;
}

async function verifyPassword(profile, pw) {
  if (!profile.hash) return true;            // profile has no password
  const h = await hashPassword(pw, profile.salt);
  return h === profile.hash;
}

/* ---------------- State (scoped to the active profile) ---------------- */
let state = { progress: {}, srs: {} };
function loadState() {
  if (!currentId) return { progress: {}, srs: {} };
  try {
    const raw = localStorage.getItem(progressKey(currentId));
    if (raw) return JSON.parse(raw);
  } catch (e) { /* ignore corrupt store */ }
  return { progress: {}, srs: {} };
}
function saveState() {
  if (!currentId) return;
  try { localStorage.setItem(progressKey(currentId), JSON.stringify(state)); } catch (e) {}
}

function activateProfile(id) {
  currentId = id;
  try { localStorage.setItem(CURRENT_KEY, id); } catch (e) {}
  state = loadState();
  updateAccountBtn();
  go('home');
}
function logout() {
  currentId = null;
  try { localStorage.removeItem(CURRENT_KEY); } catch (e) {}
  state = { progress: {}, srs: {} };
  updateAccountBtn();
  go('login');
}

// Sound on/off preference (persisted separately from progress).
let soundOn = true;
try { soundOn = localStorage.getItem('kanaquest.sound') !== 'off'; } catch (e) {}

const lessonById = id => LESSONS.find(l => l.id === id);
const lessonIndex = id => LESSONS.findIndex(l => l.id === id);
// Which route a lesson opens in: bridge matching, build (spell), or normal flashcards.
const routeFor = l => (l.type === 'bridge' ? 'bridge' : l.type === 'build' ? 'build' : 'flash');

// Prereq graph: a lesson unlocks when every lesson listed in its `prereq`
// has been passed. No prereq = always unlocked (the very first lesson). This
// replaces the old "previous lesson in the list" rule so the path can branch
// (after hiragana, both the katakana and vocab tracks list h-wa as prereq).
const prereqsOf = l => (l && l.prereq) ? (Array.isArray(l.prereq) ? l.prereq : [l.prereq]) : [];
const isPassed = id => !!(state.progress[id] && state.progress[id].passed);
function isUnlocked(idx) {
  const reqs = prereqsOf(LESSONS[idx]);
  return reqs.every(isPassed);
}
// Lessons directly gated behind this one (its branch children). Used to pick the
// "Next" button target after a lesson clears, and to detect the hiragana fork.
function childrenOf(id) {
  return LESSONS.filter(l => prereqsOf(l).includes(id));
}

/* ---------------- SRS (SM-2 lite) ---------------- */
function srsKey(card) { return card.kana; }

function srsUpdate(card, correct) {
  const k = srsKey(card);
  const now = Date.now();
  let c = state.srs[k] || { romaji: card.romaji, script: card.script, reps: 0, interval: 0, ease: 2.5, lapses: 0 };
  if (correct) {
    c.reps += 1;
    if (c.reps === 1) c.interval = 1;
    else if (c.reps === 2) c.interval = 3;
    else c.interval = Math.round(c.interval * c.ease);
    c.due = now + c.interval * DAY;
  } else {
    c.reps = 0;
    c.interval = 0;
    c.lapses += 1;
    c.ease = Math.max(1.3, c.ease - 0.2);
    c.due = now + 5 * 60 * 1000; // resurface in ~5 min
  }
  state.srs[k] = c;
  saveState();
}

function dueCards() {
  const now = Date.now();
  const map = new Map(); // kana -> card
  // Carry the lesson's script onto each card — review mixes cards across lessons
  // and shows card.script, which the raw card objects don't include.
  LESSONS.forEach(l => l.cards.forEach(c => map.set(c.kana, { ...c, script: l.script })));
  return Object.entries(state.srs)
    .filter(([k, v]) => v.due && v.due <= now && map.has(k))
    .map(([k]) => map.get(k));
}

/* ---------------- Audio (Web Speech) ---------------- */
let jaVoice = null;
function pickVoice() {
  const voices = speechSynthesis.getVoices() || [];
  jaVoice = voices.find(v => v.lang && v.lang.toLowerCase().startsWith('ja')) || null;
}
if ('speechSynthesis' in window) {
  pickVoice();
  speechSynthesis.onvoiceschanged = pickVoice;
}
function speak(text) {
  if (!soundOn) return;
  if (!('speechSynthesis' in window)) { toast('Audio not supported on this device'); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ja-JP';
  if (jaVoice) u.voice = jaVoice;
  u.rate = 0.85;
  if (!jaVoice) {
    // Some devices need a moment to populate voices; try once more.
    pickVoice();
    if (jaVoice) u.voice = jaVoice;
  }
  speechSynthesis.speak(u);
}

/* ---------------- Helpers ---------------- */
const shuffle = arr => arr.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);

let toastTimer;
function toast(msg) {
  let t = document.querySelector('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg;
  requestAnimationFrame(() => t.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

function setHeader(text, showBack) {
  titleEl.textContent = text;
  backBtn.classList.toggle('hidden', !showBack);
}

/* ---------------- Router ---------------- */
const routes = {};
let routeGen = 0;   // bumped on every navigation; stale timers check against it
function go(name, arg) {
  routeGen++;
  window.scrollTo(0, 0);
  routes[name](arg);
}
// Schedule a screen transition that auto-cancels if the user has navigated away.
// Without this, a pending quiz/review timer fires after you tap Back and clobbers
// the new screen (and keeps the old quiz running in the background).
function afterDelay(fn, ms) {
  const gen = routeGen;
  setTimeout(() => { if (gen === routeGen) fn(); }, ms);
}
backBtn.addEventListener('click', () => go('home'));

/* ---------------- Home / lesson list ---------------- */
// Per-profile record of which section dropdowns the user has opened/closed.
const SECTIONS_KEY = id => 'kanaquest.sections.' + id;
function loadOpenSections() {
  if (!currentId) return {};
  try { return JSON.parse(localStorage.getItem(SECTIONS_KEY(currentId))) || {}; } catch (e) { return {}; }
}
function saveOpenSections(map) {
  if (!currentId) return;
  try { localStorage.setItem(SECTIONS_KEY(currentId), JSON.stringify(map)); } catch (e) {}
}

routes.home = function () {
  setHeader('Japanese Basics', false);
  const due = dueCards();
  let html = `<p class="intro">Tap a section to open its lessons. Study the flashcards, then pass the quiz to unlock the next lesson.</p>`;

  if (due.length) {
    html += `<button class="review-cta" data-review="1">
      <span><b>Review due</b><small>${due.length} card${due.length > 1 ? 's' : ''} ready to refresh</small></span>
      <span style="font-size:1.6rem">↻</span></button>`;
  }

  // Attribute each card to a single owning lesson (the first that teaches it) so a
  // due card isn't counted twice when lessons share cards.
  const ownerOf = {};
  LESSONS.forEach(l => (l.cards || []).forEach(c => { if (!(c.kana in ownerOf)) ownerOf[c.kana] = l.id; }));
  const dueIn = l => l.cards.filter(c => {
    const s = state.srs[c.kana];
    return s && s.due && s.due <= Date.now() && ownerOf[c.kana] === l.id;
  }).length;

  // The learner's "current" lesson: first unlocked, not-yet-passed lesson in path order.
  // The section holding it opens by default — until the user toggles sections themselves.
  let currentLessonId = null;
  for (let i = 0; i < LESSONS.length; i++) {
    const p = state.progress[LESSONS[i].id];
    if (isUnlocked(i) && !(p && p.passed)) { currentLessonId = LESSONS[i].id; break; }
  }

  // Group lessons into collapsible sections keyed by phase + script, in first-seen order.
  const sections = [];
  const byKey = {};
  LESSONS.forEach((l, idx) => {
    const key = l.phase + '|' + l.script;
    if (!(key in byKey)) { byKey[key] = sections.length; sections.push({ id: key, phase: l.phase, script: l.script, lessons: [] }); }
    sections[byKey[key]].lessons.push({ l, idx });
  });

  const openMap = loadOpenSections();
  const phaseLabel = {
    hiragana: 'Hiragana — start here',
    katakana: 'Katakana & advanced kana',
    vocab: 'Vocabulary & phrases',
  };

  function lessonBtn({ l, idx }) {
    const prog = state.progress[l.id];
    const unlocked = isUnlocked(idx);
    const d = dueIn(l);
    let badge = `<span class="badge">${unlocked ? 'Start' : '🔒'}</span>`;
    if (prog && prog.passed) {
      badge = d ? `<span class="badge due">${d} due</span>` : `<span class="badge done">✓ ${Math.round(prog.best * 100)}%</span>`;
    }
    const isBridge = l.type === 'bridge';
    const isWordy = l.mode === 'words' || l.type === 'build';
    const glyphs = isBridge
      ? l.pairs.slice(0, 3).map(p => `${p.hira}${p.kata}`).join(' ')
      : l.cards.slice(0, isWordy ? 1 : 3).map(c => c.kana).join(' ');
    const sub = isBridge ? `${l.pairs.length} pairs` : isWordy ? `${l.cards.length} words` : `${l.cards.length} characters`;
    return `<button class="lesson" data-lesson="${l.id}" ${unlocked ? '' : 'disabled'}>
      <span class="glyphs">${glyphs}</span>
      <span class="meta"><span class="name">${l.title}</span><span class="sub">${sub}${l.jlpt ? ` · <span class="jlpt-tag">${l.jlpt}</span>` : ''}</span></span>
      ${badge}
    </button>`;
  }

  function sectionBlock(sec) {
    const total = sec.lessons.length;
    const passed = sec.lessons.filter(({ l }) => state.progress[l.id] && state.progress[l.id].passed).length;
    const dueCount = sec.lessons.reduce((n, { l }) => n + dueIn(l), 0);
    const hasCurrent = sec.lessons.some(({ l }) => l.id === currentLessonId);
    const open = (sec.id in openMap) ? !!openMap[sec.id] : hasCurrent;
    const meta = dueCount ? `${dueCount} due` : `${passed}/${total}${passed === total ? ' ✓' : ''}`;
    return `<div class="section${open ? ' open' : ''}">
      <button class="section-head" data-toggle="${escapeHtml(sec.id)}">
        <span class="sec-chevron">▸</span>
        <span class="sec-name">${escapeHtml(sec.script)}</span>
        <span class="sec-meta">${meta}</span>
      </button>
      <div class="section-body">${sec.lessons.map(lessonBtn).join('')}</div>
    </div>`;
  }

  const ofPhase = ph => sections.filter(s => s.phase === ph);

  html += `<div class="level-banner">${phaseLabel.hiragana}</div>`;
  html += ofPhase('hiragana').map(sectionBlock).join('');

  html += `<div class="branch-banner">Hiragana done? Two paths open up — <b>Katakana</b> and <b>Vocabulary</b>. Do them in any order.</div>`;

  html += `<div class="track-cols">
    <section class="track-col">
      <div class="level-banner col">${phaseLabel.katakana}</div>
      ${ofPhase('katakana').map(sectionBlock).join('')}
    </section>
    <section class="track-col">
      <div class="level-banner col">${phaseLabel.vocab}</div>
      ${ofPhase('vocab').map(sectionBlock).join('')}
    </section>
  </div>`;

  app.innerHTML = html;

  app.querySelectorAll('[data-lesson]').forEach(el =>
    el.addEventListener('click', () => {
      const l = lessonById(el.dataset.lesson);
      go(routeFor(l), el.dataset.lesson);
    }));

  app.querySelectorAll('[data-toggle]').forEach(btn => btn.addEventListener('click', () => {
    const sec = btn.closest('.section');
    const nowOpen = !sec.classList.contains('open');
    sec.classList.toggle('open', nowOpen);
    const map = loadOpenSections();
    map[btn.dataset.toggle] = nowOpen;
    saveOpenSections(map);
  }));

  const rev = app.querySelector('[data-review]');
  if (rev) rev.addEventListener('click', () => go('review'));
};

/* ---------------- Answer helpers (kana sound vs word meaning) ----------------
   For normal lessons the answer is the romaji; for words-mode lessons it's the
   English meaning. answerOf/distractorsFor work off the card, so mixed SRS review
   handles both. Answer text is always escaped into HTML attributes (a meaning may
   contain a quote/apostrophe, which would otherwise break the attribute). */
const isWord = card => card.meaning !== undefined;
const answerOf = card => (isWord(card) ? card.meaning : card.romaji);
const answerPool = card => (isWord(card) ? ALL_MEANINGS : ALL_ROMAJI);
const distractorsFor = (card, n) => shuffle(answerPool(card).filter(a => a !== answerOf(card))).slice(0, n);

/* ---------------- Flashcards ---------------- */
routes.flash = function (lessonId) {
  const lesson = lessonById(lessonId);
  setHeader(`${lesson.script}: ${lesson.title}`, true);
  let i = 0;
  let flipped = false;

  function render() {
    const card = lesson.cards[i];
    flipped = false;
    app.innerHTML = `
      <div class="stage">
        <div class="progress"><i style="width:${(i / lesson.cards.length) * 100}%"></i></div>
        <div class="flashcard" id="fc">
          <div class="flip-inner">
            <div class="face front">
              <div class="kana${isWord(card) ? ' word' : ''}">${card.kana}</div>
              <div class="hint">${isWord(card) ? 'Tap to reveal the meaning' : 'Tap to reveal the sound'}</div>
            </div>
            <div class="face back">
              <div class="romaji${isWord(card) ? ' word' : ''}">${escapeHtml(answerOf(card))}</div>
              ${isWord(card) ? `<div class="hint">${escapeHtml(card.romaji)}</div>` : ''}
              <button class="speak" id="speakBtn">🔊 Hear it</button>
            </div>
          </div>
        </div>
        <div class="controls">
          <button class="btn ghost" id="prevBtn">Prev</button>
          <button class="btn primary" id="nextBtn">${i === lesson.cards.length - 1 ? 'Start quiz →' : 'Next'}</button>
        </div>
      </div>`;

    const fc = document.getElementById('fc');
    fc.addEventListener('click', () => {
      flipped = !flipped;
      fc.classList.toggle('flipped', flipped);
      if (flipped) speak(card.kana);
    });
    document.getElementById('speakBtn').addEventListener('click', e => { e.stopPropagation(); speak(card.kana); });
    document.getElementById('prevBtn').addEventListener('click', () => { if (i > 0) { i--; render(); } });
    document.getElementById('nextBtn').addEventListener('click', () => {
      if (i === lesson.cards.length - 1) go('quiz', lessonId);
      else { i++; render(); }
    });
  }
  render();
};

/* ---------------- Quiz: Round 1 (multiple choice) + Round 2 (matching) ---------------- */
routes.quiz = function (lessonId) {
  const lesson = lessonById(lessonId);
  const mcQuestions = shuffle(lesson.cards);
  const pairCount = lesson.cards.length;
  const total = mcQuestions.length + pairCount;   // combined denominator
  let mcCorrect = 0, matchCorrect = 0;

  /* ----- Round 1: multiple choice ----- */
  function startMC() {
    setHeader(`Multiple choice · ${lesson.title}`, true);
    let qi = 0, answered = false;

    const buildOptions = card => shuffle([answerOf(card), ...distractorsFor(card, 3)]);

    function render() {
      const card = mcQuestions[qi];
      answered = false;
      const opts = buildOptions(card);
      app.innerHTML = `
        <div class="stage">
          <div class="round-tag">Round 1 of 2 · Multiple choice</div>
          <div class="progress"><i style="width:${(qi / mcQuestions.length) * 100}%"></i></div>
          <div class="quiz-prompt">
            <div class="kana${isWord(card) ? ' word' : ''}">${card.kana}</div>
            <div class="ask">${isWord(card) ? 'What does this mean?' : 'Which sound is this?'}</div>
          </div>
          <div class="options">
            ${opts.map(o => `<button class="option" data-r="${escapeHtml(o)}">${escapeHtml(o)}</button>`).join('')}
          </div>
          <div class="quiz-foot" id="foot">Question ${qi + 1} of ${mcQuestions.length}</div>
        </div>`;
      app.querySelectorAll('.option').forEach(btn => btn.addEventListener('click', () => choose(btn, card)));
      // (no auto audio in the multiple-choice round)
    }

    function choose(btn, card) {
      if (answered) return;
      answered = true;
      const right = btn.dataset.r === answerOf(card);
      if (right) mcCorrect++;
      srsUpdate(card, right);
      app.querySelectorAll('.option').forEach(b => {
        b.disabled = true;
        if (b.dataset.r === answerOf(card)) b.classList.add('correct');
        else if (b === btn) b.classList.add('wrong');
      });
      document.getElementById('foot').textContent = right ? 'Correct!' : `It was “${answerOf(card)}”`;
      afterDelay(() => {
        qi++;
        if (qi < mcQuestions.length) render();
        else startMatch();
      }, right ? 650 : 1150);
    }
    render();
  }

  /* ----- Round 2: matching (tap a character, then tap its sound) ----- */
  function startMatch() {
    setHeader(`Matching · ${lesson.title}`, true);
    const pairs = lesson.cards;
    const wmode = lesson.mode === 'words';
    const romajiOf = Object.fromEntries(pairs.map(c => [c.kana, answerOf(c)]));
    const leftCol = shuffle(pairs.map(c => c.kana));
    const rightCol = shuffle(pairs.map(answerOf));
    let selected = null;          // currently selected kana button
    let solved = 0;
    const erred = new Set();      // kana that had a wrong attempt (lose the point)

    app.innerHTML = `
      <div class="stage">
        <div class="round-tag">Round 2 of 2 · Matching</div>
        <p class="match-hint">${wmode ? 'Tap a word, then tap its meaning.' : 'Tap a character, then tap its sound.'}</p>
        <div class="match-grid${wmode ? ' words' : ''}">
          ${leftCol.map((k, i) => `<button class="match-item${wmode ? ' word' : ''}" data-kana="${escapeHtml(k)}">${escapeHtml(k)}</button><button class="match-item ans" data-romaji="${escapeHtml(rightCol[i])}">${escapeHtml(rightCol[i])}</button>`).join('')}
        </div>
        <div class="quiz-foot" id="foot">0 of ${pairs.length} matched</div>
      </div>`;

    const clearSel = () => {
      app.querySelectorAll('.match-item.sel').forEach(b => b.classList.remove('sel'));
      selected = null;
    };

    app.querySelectorAll('[data-kana]').forEach(btn => btn.addEventListener('click', () => {
      if (btn.classList.contains('matched')) return;
      clearSel();
      btn.classList.add('sel');
      selected = btn;
      // (audio intentionally off in the matching round)
    }));

    app.querySelectorAll('[data-romaji]').forEach(btn => btn.addEventListener('click', () => {
      if (btn.classList.contains('matched') || !selected) return;
      const kana = selected.dataset.kana;
      const card = pairs.find(c => c.kana === kana);
      if (romajiOf[kana] === btn.dataset.romaji) {
        selected.classList.remove('sel');
        selected.classList.add('matched');
        btn.classList.add('matched');
        if (!erred.has(kana)) matchCorrect++;
        srsUpdate(card, !erred.has(kana));
        selected = null;
        solved++;
        document.getElementById('foot').textContent = `${solved} of ${pairs.length} matched`;
        if (solved === pairs.length) afterDelay(finish, 550);
      } else {
        erred.add(kana);
        srsUpdate(card, false);
        const a = selected, b = btn;
        a.classList.add('miss'); b.classList.add('miss');
        setTimeout(() => { a.classList.remove('miss'); b.classList.remove('miss'); }, 500);
        clearSel();
      }
    }));
  }

  /* ----- Combined result (both rounds gate advancement) ----- */
  function finish() {
    const correct = mcCorrect + matchCorrect;
    const score = correct / total;
    const passed = score >= PASS_THRESHOLD;
    const prev = state.progress[lessonId] || { best: 0 };
    state.progress[lessonId] = { passed: passed || prev.passed, best: Math.max(prev.best || 0, score) };
    saveState();

    const kids = childrenOf(lessonId);
    const next = kids.length === 1 ? kids[0] : null;
    const branched = kids.length > 1;   // hiragana fork: katakana + vocab both open
    setHeader('Results', true);
    app.innerHTML = `
      <div class="result">
        <div class="big">${passed ? '🎉' : '💪'}</div>
        <div class="score">${correct} / ${total} correct</div>
        <p class="subscore">Multiple choice ${mcCorrect}/${mcQuestions.length} · Matching ${matchCorrect}/${pairCount}</p>
        <p>${passed
          ? (branched ? 'Hiragana complete! Both the Katakana and Vocabulary tracks are now unlocked — pick either one from the lessons screen.'
            : next ? 'Lesson cleared! The next lesson is unlocked.' : 'You cleared the final lesson — nicely done!')
          : `You need ${Math.round(PASS_THRESHOLD * 100)}% across both rounds to advance. Review and try again.`}</p>
        <div class="actions">
          ${passed && next ? `<button class="btn primary" id="nextLesson">Next lesson →</button>` : ''}
          <button class="btn ${passed ? 'ghost' : 'primary'}" id="retry">${passed ? 'Practice again' : 'Try again'}</button>
          <button class="btn ghost" id="homeBtn">Back to lessons</button>
        </div>
      </div>`;
    if (passed && next) document.getElementById('nextLesson').addEventListener('click', () => go(routeFor(next), next.id));
    document.getElementById('retry').addEventListener('click', () => go('flash', lessonId));
    document.getElementById('homeBtn').addEventListener('click', () => go('home'));
  }

  startMC();
};

/* ---------------- Cross-script bridge (Hiragana ↔ Katakana matching) ---------------- */
routes.bridge = function (lessonId) {
  const lesson = lessonById(lessonId);
  const BATCH = 5;
  const batches = [];
  for (let i = 0; i < lesson.pairs.length; i += BATCH) batches.push(lesson.pairs.slice(i, i + BATCH));
  const totalPairs = lesson.pairs.length;
  let correct = 0, bi = 0;

  function renderBatch() {
    const batch = batches[bi];
    setHeader(`Hira ↔ Kata · ${lesson.title}`, true);
    const left = shuffle(batch.map(p => p.hira));
    const right = shuffle(batch.map(p => p.kata));
    const kataOf = Object.fromEntries(batch.map(p => [p.hira, p.kata]));
    const pairOf = Object.fromEntries(batch.map(p => [p.hira, p]));
    let selected = null, solved = 0;
    const erred = new Set();

    app.innerHTML = `
      <div class="stage">
        <div class="round-tag">Batch ${bi + 1} of ${batches.length} · Match the scripts</div>
        <p class="match-hint">Tap a hiragana, then tap the matching katakana.</p>
        <div class="match-grid bridge">
          <div class="match-col">
            ${left.map(h => `<button class="match-item" data-hira="${h}">${h}</button>`).join('')}
          </div>
          <div class="match-col">
            ${right.map(k => `<button class="match-item" data-kata="${k}">${k}</button>`).join('')}
          </div>
        </div>
        <div class="quiz-foot" id="foot">0 of ${batch.length} matched</div>
      </div>`;

    const clearSel = () => {
      app.querySelectorAll('.match-item.sel').forEach(b => b.classList.remove('sel'));
      selected = null;
    };

    app.querySelectorAll('[data-hira]').forEach(btn => btn.addEventListener('click', () => {
      if (btn.classList.contains('matched')) return;
      clearSel();
      btn.classList.add('sel');
      selected = btn;
      // (audio intentionally off in the matching round)
    }));

    app.querySelectorAll('[data-kata]').forEach(btn => btn.addEventListener('click', () => {
      if (btn.classList.contains('matched') || !selected) return;
      const hira = selected.dataset.hira;
      const p = pairOf[hira];
      if (kataOf[hira] === btn.dataset.kata) {
        selected.classList.remove('sel');
        selected.classList.add('matched');
        btn.classList.add('matched');
        if (!erred.has(hira)) correct++;
        srsUpdate({ kana: p.hira, romaji: p.romaji, script: 'Hiragana' }, !erred.has(hira));
        srsUpdate({ kana: p.kata, romaji: p.romaji, script: 'Katakana' }, !erred.has(hira));
        selected = null;
        solved++;
        document.getElementById('foot').textContent = `${solved} of ${batch.length} matched`;
        if (solved === batch.length) {
          bi++;
          afterDelay(() => (bi < batches.length ? renderBatch() : finish()), 550);
        }
      } else {
        erred.add(hira);
        srsUpdate({ kana: p.hira, romaji: p.romaji, script: 'Hiragana' }, false);
        const a = selected, b = btn;
        a.classList.add('miss'); b.classList.add('miss');
        setTimeout(() => { a.classList.remove('miss'); b.classList.remove('miss'); }, 500);
        clearSel();
      }
    }));
  }

  function finish() {
    const score = correct / totalPairs;
    const passed = score >= PASS_THRESHOLD;
    const prev = state.progress[lessonId] || { best: 0 };
    state.progress[lessonId] = { passed: passed || prev.passed, best: Math.max(prev.best || 0, score) };
    saveState();

    const kids = childrenOf(lessonId);
    const next = kids.length === 1 ? kids[0] : null;
    setHeader('Results', true);
    app.innerHTML = `
      <div class="result">
        <div class="big">${passed ? '🎉' : '💪'}</div>
        <div class="score">${correct} / ${totalPairs} matched</div>
        <p>${passed
          ? (next ? 'Cleared! The next lesson is unlocked.' : 'You finished the final challenge — おめでとう!')
          : `You need ${Math.round(PASS_THRESHOLD * 100)}% to advance. Try again.`}</p>
        <div class="actions">
          ${passed && next ? `<button class="btn primary" id="nextLesson">Next →</button>` : ''}
          <button class="btn ghost" id="retry">Try again</button>
          <button class="btn ghost" id="homeBtn">Back to lessons</button>
        </div>
      </div>`;
    if (passed && next) document.getElementById('nextLesson').addEventListener('click', () => go(routeFor(next), next.id));
    document.getElementById('retry').addEventListener('click', () => go('bridge', lessonId));
    document.getElementById('homeBtn').addEventListener('click', () => go('home'));
  }

  renderBatch();
};

/* ---------------- Build: spell the word from kana tiles ---------------- */
routes.build = function (lessonId) {
  const lesson = lessonById(lessonId);
  const queue = shuffle(lesson.cards.slice());
  const total = queue.length;
  let qi = 0, correct = 0;

  // Split a word into kana "units": small kana (ゃゅょ, っ, ー …) attach to the
  // preceding character so combos like じょ stay a single tile.
  const SMALL = new Set(['ゃ','ゅ','ょ','ぁ','ぃ','ぅ','ぇ','ぉ','っ','ャ','ュ','ョ','ァ','ィ','ゥ','ェ','ォ','ッ','ー']);
  const unitsOf = w => {
    const u = [];
    for (const ch of w) {
      if (SMALL.has(ch) && u.length) u[u.length - 1] += ch;
      else u.push(ch);
    }
    return u;
  };
  // Distractor tiles are drawn from the kana the learner already knows.
  const baseKana = [...new Set(LESSONS.filter(l => !l.type && !l.mode).flatMap(l => l.cards.map(c => c.kana)))];

  function render() {
    const card = queue[qi];
    const target = unitsOf(card.kana);
    const distractors = shuffle(baseKana.filter(k => !target.includes(k))).slice(0, Math.min(3, Math.max(1, 7 - target.length)));
    const tiles = shuffle([...target, ...distractors]);
    let built = [];   // tile indices, in tap order
    let done = false;

    setHeader(`Spell · ${lesson.title}`, true);
    app.innerHTML = `
      <div class="stage">
        <div class="round-tag">Spell it out</div>
        <div class="progress"><i style="width:${(qi / total) * 100}%"></i></div>
        <div class="quiz-prompt">
          <div class="romaji word">${escapeHtml(card.meaning)}</div>
          <div class="ask">${escapeHtml(card.romaji)}</div>
        </div>
        <div class="build-answer" id="answer"></div>
        <div class="build-tiles">
          ${tiles.map((t, i) => `<button class="build-tile" data-i="${i}">${escapeHtml(t)}</button>`).join('')}
        </div>
        <div class="controls"><button class="btn ghost" id="clearBtn">Clear</button></div>
        <div class="quiz-foot" id="foot">Word ${qi + 1} of ${total}</div>
      </div>`;

    const answerEl = document.getElementById('answer');
    const footEl = document.getElementById('foot');
    const tileBtns = [...app.querySelectorAll('.build-tile')];
    const redraw = () => {
      answerEl.textContent = built.map(i => tiles[i]).join('');
      tileBtns.forEach((b, i) => b.classList.toggle('used', built.includes(i)));
    };

    function check() {
      done = true;
      const right = built.map(i => tiles[i]).join('') === card.kana;
      if (right) correct++;
      srsUpdate(card, right);
      answerEl.classList.add(right ? 'ok' : 'bad');
      footEl.textContent = right ? 'Correct!' : `It was ${card.kana}`;
      speak(card.kana);
      afterDelay(() => { qi++; (qi < total ? render() : finish()); }, right ? 750 : 1500);
    }

    tileBtns.forEach(b => b.addEventListener('click', () => {
      if (done) return;
      const i = +b.dataset.i;
      if (built.includes(i)) return;
      built.push(i);
      redraw();
      if (built.length === target.length) check();
    }));
    document.getElementById('clearBtn').addEventListener('click', () => { if (!done) { built = []; redraw(); } });
  }

  function finish() {
    const score = correct / total;
    const passed = score >= PASS_THRESHOLD;
    const prev = state.progress[lessonId] || { best: 0 };
    state.progress[lessonId] = { passed: passed || prev.passed, best: Math.max(prev.best || 0, score) };
    saveState();
    const kids = childrenOf(lessonId);
    const next = kids.length === 1 ? kids[0] : null;
    setHeader('Results', true);
    app.innerHTML = `
      <div class="result">
        <div class="big">${passed ? '🎉' : '💪'}</div>
        <div class="score">${correct} / ${total} spelled</div>
        <p>${passed
          ? (next ? 'Cleared! The next lesson is unlocked.' : 'You finished — おめでとう!')
          : `You need ${Math.round(PASS_THRESHOLD * 100)}% to advance. Try again.`}</p>
        <div class="actions">
          ${passed && next ? `<button class="btn primary" id="nextLesson">Next →</button>` : ''}
          <button class="btn ghost" id="retry">Try again</button>
          <button class="btn ghost" id="homeBtn">Back to lessons</button>
        </div>
      </div>`;
    if (passed && next) document.getElementById('nextLesson').addEventListener('click', () => go(routeFor(next), next.id));
    document.getElementById('retry').addEventListener('click', () => go('build', lessonId));
    document.getElementById('homeBtn').addEventListener('click', () => go('home'));
  }

  render();
};

/* ---------------- SRS review ---------------- */
routes.review = function () {
  const queue = shuffle(dueCards());
  if (!queue.length) { toast('Nothing due right now'); go('home'); return; }
  setHeader('Review', true);
  let qi = 0, correct = 0, answered = false;

  function render() {
    const card = queue[qi];
    answered = false;
    const opts = shuffle([answerOf(card), ...distractorsFor(card, 3)]);
    app.innerHTML = `
      <div class="stage">
        <div class="progress"><i style="width:${(qi / queue.length) * 100}%"></i></div>
        <div class="quiz-prompt">
          <div class="kana${isWord(card) ? ' word' : ''}">${card.kana}</div>
          <div class="ask">${card.script} · ${isWord(card) ? 'meaning?' : 'which sound?'}</div>
        </div>
        <div class="options">
          ${opts.map(o => `<button class="option" data-r="${escapeHtml(o)}">${escapeHtml(o)}</button>`).join('')}
        </div>
        <div class="quiz-foot" id="foot">Card ${qi + 1} of ${queue.length}</div>
      </div>`;
    app.querySelectorAll('.option').forEach(btn => btn.addEventListener('click', () => choose(btn, card)));
    speak(card.kana);
  }

  function choose(btn, card) {
    if (answered) return;
    answered = true;
    const right = btn.dataset.r === answerOf(card);
    if (right) correct++;
    srsUpdate(card, right);
    app.querySelectorAll('.option').forEach(b => {
      b.disabled = true;
      if (b.dataset.r === answerOf(card)) b.classList.add('correct');
      else if (b === btn) b.classList.add('wrong');
    });
    document.getElementById('foot').textContent = right ? 'Correct!' : `It was “${answerOf(card)}”`;
    afterDelay(() => { qi++; qi < queue.length ? render() : finish(); }, right ? 650 : 1150);
  }

  function finish() {
    setHeader('Review done', true);
    app.innerHTML = `
      <div class="result">
        <div class="big">✅</div>
        <div class="score">${correct} / ${queue.length}</div>
        <p>Reviewed cards have been rescheduled.</p>
        <div class="actions"><button class="btn primary" id="homeBtn">Back to lessons</button></div>
      </div>`;
    document.getElementById('homeBtn').addEventListener('click', () => go('home'));
  }
  render();
};

/* ---------------- Login / profile picker ---------------- */
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

routes.login = function () {
  setHeader('Japanese Basics', false);
  accountBtn.classList.add('hidden');
  let mode = loadProfiles().length ? 'list' : 'create';
  let selected = null;

  function render() {
    const profiles = loadProfiles();

    if (mode === 'list') {
      app.innerHTML = `
        <div class="auth">
          <h2 class="auth-title">Who's learning?</h2>
          <p class="auth-note">Pick a profile — each keeps its own progress on this device.</p>
          <div class="profile-list">
            ${profiles.map(p => `<button class="profile" data-id="${p.id}">
                <span class="pf-avatar">👤</span>
                <span class="pf-name">${escapeHtml(p.name)}</span>
                ${p.hash ? '<span class="pf-lock">🔒</span>' : ''}
              </button>`).join('')}
          </div>
          <button class="btn ghost" id="newProfile">＋ New profile</button>
        </div>`;
      app.querySelectorAll('.profile').forEach(btn => btn.addEventListener('click', () => {
        const p = getProfile(btn.dataset.id);
        if (p.hash) { selected = p; mode = 'password'; render(); }
        else activateProfile(p.id);
      }));
      document.getElementById('newProfile').addEventListener('click', () => { mode = 'create'; render(); });

    } else if (mode === 'password') {
      app.innerHTML = `
        <div class="auth">
          <h2 class="auth-title">${escapeHtml(selected.name)}</h2>
          <p class="auth-note">Enter this profile's password.</p>
          <form class="auth-form" id="pwForm">
            <input class="auth-input" id="pw" type="password" placeholder="Password" autocomplete="off" />
            <div class="auth-error" id="err"></div>
            <button class="btn primary" type="submit">Log in</button>
            <button class="btn ghost" type="button" id="back">Back</button>
          </form>
        </div>`;
      document.getElementById('back').addEventListener('click', () => { mode = 'list'; render(); });
      document.getElementById('pwForm').addEventListener('submit', async e => {
        e.preventDefault();
        const ok = await verifyPassword(selected, document.getElementById('pw').value);
        if (ok) activateProfile(selected.id);
        else document.getElementById('err').textContent = 'Incorrect password.';
      });

    } else { // create
      app.innerHTML = `
        <div class="auth">
          <h2 class="auth-title">New profile</h2>
          <p class="auth-note">Choose a name. A password is optional and only stops casual switching on this device.</p>
          <form class="auth-form" id="createForm">
            <input class="auth-input" id="name" placeholder="Username" autocomplete="off" maxlength="24" />
            <input class="auth-input" id="pw" type="password" placeholder="Password (optional)" autocomplete="off" />
            <div class="auth-error" id="err"></div>
            <button class="btn primary" type="submit">Create &amp; start</button>
            ${profiles.length ? '<button class="btn ghost" type="button" id="back">Back</button>' : ''}
          </form>
          <p class="auth-fine">Saved on this device only — this is not a secure account, so don't reuse an important password.</p>
        </div>`;
      const back = document.getElementById('back');
      if (back) back.addEventListener('click', () => { mode = 'list'; render(); });
      document.getElementById('createForm').addEventListener('submit', async e => {
        e.preventDefault();
        const name = document.getElementById('name').value.trim();
        const pw = document.getElementById('pw').value;
        const err = document.getElementById('err');
        if (!name) { err.textContent = 'Please enter a username.'; return; }
        if (nameTaken(name)) { err.textContent = 'That name is already taken on this device.'; return; }
        const id = await createProfile(name, pw);
        activateProfile(id);
      });
    }
  }
  render();
};

/* ---------------- Account / log out ---------------- */
routes.account = function () {
  const p = getProfile(currentId);
  setHeader('Account', true);
  app.innerHTML = `
    <div class="account">
      <div class="acc-avatar">👤</div>
      <div class="acc-name">${p ? escapeHtml(p.name) : ''}</div>
      <p class="acc-note">Your progress is saved on this device under this profile. Logging out keeps it — it'll be here next time you log in.</p>
      <div class="actions">
        <button class="btn primary" id="switchBtn">Log out / switch profile</button>
        <button class="btn ghost" id="homeBtn">Back to lessons</button>
      </div>
      <p class="auth-fine">Local profiles only — not a secure sign-in.</p>
    </div>`;
  document.getElementById('switchBtn').addEventListener('click', logout);
  document.getElementById('homeBtn').addEventListener('click', () => go('home'));
};

/* ---------------- Install prompt ---------------- */
let deferredPrompt = null;
const installBtn = document.getElementById('installBtn');
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferredPrompt = e;
  installBtn.classList.remove('hidden');
});
installBtn.addEventListener('click', async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  installBtn.classList.add('hidden');
});
window.addEventListener('appinstalled', () => installBtn.classList.add('hidden'));

/* ---------------- Sound on/off toggle ---------------- */
const soundBtn = document.getElementById('soundBtn');
function renderSoundBtn() {
  soundBtn.textContent = soundOn ? '🔊' : '🔇';
  soundBtn.setAttribute('aria-label', soundOn ? 'Sound on' : 'Sound off');
}
renderSoundBtn();
soundBtn.addEventListener('click', () => {
  soundOn = !soundOn;
  try { localStorage.setItem('kanaquest.sound', soundOn ? 'on' : 'off'); } catch (e) {}
  if (!soundOn && 'speechSynthesis' in window) speechSynthesis.cancel();
  renderSoundBtn();
});

/* ---------------- Account button ---------------- */
const accountBtn = document.getElementById('accountBtn');
function updateAccountBtn() {
  const p = currentId ? getProfile(currentId) : null;
  if (p) { accountBtn.classList.remove('hidden'); accountBtn.title = p.name; }
  else accountBtn.classList.add('hidden');
}
accountBtn.addEventListener('click', () => go('account'));

/* ---------------- Service worker ---------------- */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

/* ---------------- Boot ---------------- */
updateAccountBtn();
(function boot() {
  let id = null;
  try { id = localStorage.getItem(CURRENT_KEY); } catch (e) {}
  if (id && getProfile(id)) activateProfile(id);
  else go('login');
})();
