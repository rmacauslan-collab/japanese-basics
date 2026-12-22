/* ===========================================================
   Japanese Basics — core app
   Modes: Flashcards (learn) -> Quiz (gates advancement) -> SRS review
   State persists in localStorage. Audio via Web Speech API.

   Layout of this file:
     Config & DOM refs · Helpers · Profiles · Per-profile state ·
     Sound preference · Lesson graph · SRS · Audio · Answer helpers ·
     Router · Shared quiz pieces · Screens (home, flashcards, quiz,
     bridge, build, review, login, account) · Top-bar buttons ·
     Service worker · Boot
   =========================================================== */

'use strict';

/* ---------------- Config & DOM refs ---------------- */
const PASS_THRESHOLD = 0.8;   // % correct needed to clear a lesson
const DAY = 24 * 60 * 60 * 1000;

// localStorage keys. The "kanaquest" prefix predates the app's current name;
// it must not change, or existing users would lose their saved progress.
const PROFILES_KEY = 'kanaquest.profiles';
const CURRENT_KEY = 'kanaquest.current';
const LEGACY_KEY = 'kanaquest.v1';   // pre-profiles single store (for migration)
const SOUND_KEY = 'kanaquest.sound';
const progressKey = id => 'kanaquest.v1.' + id;
const sectionsKey = id => 'kanaquest.sections.' + id;

const app = document.getElementById('app');
const titleEl = document.getElementById('title');
const backBtn = document.getElementById('backBtn');
const accountBtn = document.getElementById('accountBtn');
const soundBtn = document.getElementById('soundBtn');
const installBtn = document.getElementById('installBtn');

/* ---------------- Helpers ---------------- */
const shuffle = arr => arr.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

let toastTimer;
function toast(msg) {
  let el = document.querySelector('.toast');
  if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); }
  el.textContent = msg;
  requestAnimationFrame(() => el.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

function setHeader(text, showBack) {
  titleEl.textContent = text;
  backBtn.classList.toggle('hidden', !showBack);
}

/* ---------------- Profiles (local, per-device) ----------------
   NOTE: this is NOT secure authentication. Profiles and their
   (hashed) passwords live in this browser's localStorage, which
   anyone with the device can read. It exists only so multiple
   people can share a device, keep separate progress, and switch
   users — not to protect data. Real accounts need a backend. */
let currentId = null;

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
  // djb2 fallback for browsers without SubtleCrypto
  let hash = 5381;
  for (let i = 0; i < data.length; i++) hash = ((hash << 5) + hash + data.charCodeAt(i)) >>> 0;
  return 'x' + hash.toString(16);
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
  return (await hashPassword(pw, profile.salt)) === profile.hash;
}

/* ---------------- Per-profile state (progress + SRS) ---------------- */
const emptyState = () => ({ progress: {}, srs: {} });
let state = emptyState();

function loadState() {
  if (!currentId) return emptyState();
  try {
    const raw = localStorage.getItem(progressKey(currentId));
    if (raw) return JSON.parse(raw);
  } catch (e) { /* ignore corrupt store */ }
  return emptyState();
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
  state = emptyState();
  updateAccountBtn();
  go('login');
}

/* ---------------- Sound preference (persisted separately from progress) ---------------- */
let soundOn = true;
try { soundOn = localStorage.getItem(SOUND_KEY) !== 'off'; } catch (e) {}

/* ---------------- Lesson graph (lookup, routing, unlocks) ---------------- */
const lessonById = id => LESSONS.find(l => l.id === id);
// Which route a lesson opens in: bridge matching, build (spell), or normal flashcards.
const routeFor = l => (l.type === 'bridge' ? 'bridge' : l.type === 'build' ? 'build' : 'flash');

// Prereq graph: a lesson unlocks when every lesson listed in its `prereq`
// has been passed. No prereq = always unlocked (the very first lesson). The
// path can branch: after hiragana, both the katakana and vocab tracks list
// h-wa as prereq.
const prereqsOf = l => (l && l.prereq) ? (Array.isArray(l.prereq) ? l.prereq : [l.prereq]) : [];
const isPassed = id => !!(state.progress[id] && state.progress[id].passed);
const isUnlocked = idx => prereqsOf(LESSONS[idx]).every(isPassed);
// Lessons directly gated behind this one (its branch children). Used to pick the
// "Next" button target after a lesson clears, and to detect the hiragana fork.
const childrenOf = id => LESSONS.filter(l => prereqsOf(l).includes(id));

/* ---------------- SRS (SM-2 lite) ----------------
   state.srs is keyed by kana: { romaji, script, reps, interval, ease, lapses, due } */
function srsUpdate(card, correct) {
  const now = Date.now();
  const existing = state.srs[card.kana];
  // Only scheduled reviews move a card. A correct answer on a card that isn't due yet
  // (round 2 of the same quiz, or retaking a lesson right away) must not stretch its
  // interval, and a repeat miss while it is already queued to come back is one lapse, not two.
  if (existing && existing.due > now) {
    if (correct) return;
    if (existing.reps === 0) return;
  }
  const entry = state.srs[card.kana] || { romaji: card.romaji, script: card.script, reps: 0, interval: 0, ease: 2.5, lapses: 0 };
  if (correct) {
    entry.reps += 1;
    if (entry.reps === 1) entry.interval = 1;
    else if (entry.reps === 2) entry.interval = 3;
    else entry.interval = Math.round(entry.interval * entry.ease);
    entry.due = now + entry.interval * DAY;
  } else {
    entry.reps = 0;
    entry.interval = 0;
    entry.lapses += 1;
    entry.ease = Math.max(1.3, entry.ease - 0.2);
    entry.due = now + 5 * 60 * 1000; // resurface in ~5 min
  }
  state.srs[card.kana] = entry;
  saveState();
}

function dueCards() {
  const now = Date.now();
  const cardByKana = new Map();
  // Carry the lesson's script onto each card — review mixes cards across lessons
  // and shows card.script, which the raw card objects don't include.
  LESSONS.forEach(l => l.cards.forEach(c => cardByKana.set(c.kana, { ...c, script: l.script })));
  return Object.entries(state.srs)
    .filter(([kana, entry]) => entry.due && entry.due <= now && cardByKana.has(kana))
    .map(([kana]) => cardByKana.get(kana));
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
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'ja-JP';
  utterance.rate = 0.85;
  // Some devices need a moment to populate voices; try once more.
  if (!jaVoice) pickVoice();
  if (jaVoice) utterance.voice = jaVoice;
  speechSynthesis.speak(utterance);
}

/* ---------------- Answer helpers (kana sound vs word meaning) ----------------
   For normal lessons the answer is the romaji; for words-mode lessons it's the
   English meaning. answerOf/distractorsFor work off the card, so mixed SRS review
   handles both. Answer text is always escaped into HTML attributes (a meaning may
   contain a quote/apostrophe, which would otherwise break the attribute). */
const isWord = card => card.meaning !== undefined;
const answerOf = card => (isWord(card) ? card.meaning : card.romaji);
const answerPool = card => (isWord(card) ? ALL_MEANINGS : ALL_ROMAJI);
const distractorsFor = (card, n) => shuffle(answerPool(card).filter(a => a !== answerOf(card))).slice(0, n);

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

/* ---------------- Shared quiz pieces (multiple choice, matching, results) ---------------- */

// Multiple choice: the right answer plus 3 distractors, shuffled.
const buildOptions = card => shuffle([answerOf(card), ...distractorsFor(card, 3)]);
const optionButtons = opts =>
  opts.map(o => `<button class="option" data-r="${escapeHtml(o)}">${escapeHtml(o)}</button>`).join('');

// Lock the option buttons and mark the right answer (and the wrong pick, if any).
function revealOptions(chosen, card) {
  app.querySelectorAll('.option').forEach(b => {
    b.disabled = true;
    if (b.dataset.r === answerOf(card)) b.classList.add('correct');
    else if (b === chosen) b.classList.add('wrong');
  });
}

// Matching board: tap a left tile (data-<leftAttr>), then its partner on the
// right (data-<rightAttr>). A tile that had any wrong attempt loses its point.
//   isPair(leftValue, rightValue)  -> is this the correct partner?
//   onMatch(leftValue, firstTry)   -> called after a correct pair is locked in
//   onMiss(leftValue)              -> called after a wrong attempt
// (audio is intentionally off in matching rounds)
function setupMatching(leftAttr, rightAttr, { isPair, onMatch, onMiss }) {
  let selected = null;          // currently selected left tile
  const erred = new Set();      // left values that had a wrong attempt

  const clearSelection = () => {
    app.querySelectorAll('.match-item.sel').forEach(b => b.classList.remove('sel'));
    selected = null;
  };

  app.querySelectorAll(`[data-${leftAttr}]`).forEach(btn => btn.addEventListener('click', () => {
    if (btn.classList.contains('matched')) return;
    clearSelection();
    btn.classList.add('sel');
    selected = btn;
  }));

  app.querySelectorAll(`[data-${rightAttr}]`).forEach(btn => btn.addEventListener('click', () => {
    if (btn.classList.contains('matched') || !selected) return;
    const leftValue = selected.dataset[leftAttr];
    if (isPair(leftValue, btn.dataset[rightAttr])) {
      selected.classList.remove('sel');
      selected.classList.add('matched');
      btn.classList.add('matched');
      selected = null;
      onMatch(leftValue, !erred.has(leftValue));
    } else {
      erred.add(leftValue);
      onMiss(leftValue);
      const leftBtn = selected;
      leftBtn.classList.add('miss'); btn.classList.add('miss');
      setTimeout(() => { leftBtn.classList.remove('miss'); btn.classList.remove('miss'); }, 500);
      clearSelection();
    }
  }));
}

// Save a finished lesson's score: keeps the best score, and a pass is never revoked.
function recordResult(lessonId, score) {
  const passed = score >= PASS_THRESHOLD;
  const prev = state.progress[lessonId] || { best: 0 };
  state.progress[lessonId] = { passed: passed || prev.passed, best: Math.max(prev.best || 0, score) };
  saveState();
  return passed;
}

// The one lesson this lesson unlocks, or null (none, or a fork into several).
function nextLessonAfter(lessonId) {
  const kids = childrenOf(lessonId);
  return kids.length === 1 ? kids[0] : null;
}

const passNeeded = () => `You need ${Math.round(PASS_THRESHOLD * 100)}%`;

// Wire the result screen's buttons (Next lesson, retry, back to lessons).
function bindResultActions(lessonId, retryRoute, next, passed) {
  if (passed && next) document.getElementById('nextLesson').addEventListener('click', () => go(routeFor(next), next.id));
  document.getElementById('retry').addEventListener('click', () => go(retryRoute, lessonId));
  document.getElementById('homeBtn').addEventListener('click', () => go('home'));
}

/* ================================================================
   Screen: Home / lesson list
   ================================================================ */
// Per-profile record of which section dropdowns the user has opened/closed.
function loadOpenSections() {
  if (!currentId) return {};
  try { return JSON.parse(localStorage.getItem(sectionsKey(currentId))) || {}; } catch (e) { return {}; }
}
function saveOpenSections(map) {
  if (!currentId) return;
  try { localStorage.setItem(sectionsKey(currentId), JSON.stringify(map)); } catch (e) {}
}

const PHASE_LABEL = {
  hiragana: 'Hiragana — start here',
  katakana: 'Katakana & advanced kana',
  vocab: 'Vocabulary & phrases',
};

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
  const currentIdx = LESSONS.findIndex((l, i) => isUnlocked(i) && !isPassed(l.id));
  const currentLessonId = currentIdx >= 0 ? LESSONS[currentIdx].id : null;

  // Group lessons into collapsible sections keyed by phase + script, in first-seen order.
  const sections = [];
  const sectionIndexByKey = {};
  LESSONS.forEach((l, idx) => {
    const key = l.phase + '|' + l.script;
    if (!(key in sectionIndexByKey)) {
      sectionIndexByKey[key] = sections.length;
      sections.push({ id: key, phase: l.phase, script: l.script, lessons: [] });
    }
    sections[sectionIndexByKey[key]].lessons.push({ l, idx });
  });

  const openMap = loadOpenSections();

  function lessonBtn({ l, idx }) {
    const prog = state.progress[l.id];
    const unlocked = isUnlocked(idx);
    const dueCount = dueIn(l);
    let badge = `<span class="badge">${unlocked ? 'Start' : '🔒'}</span>`;
    if (prog && prog.passed) {
      badge = dueCount ? `<span class="badge due">${dueCount} due</span>` : `<span class="badge done">✓ ${Math.round(prog.best * 100)}%</span>`;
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
    const passed = sec.lessons.filter(({ l }) => isPassed(l.id)).length;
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

  const sectionsOfPhase = phase => sections.filter(s => s.phase === phase).map(sectionBlock).join('');

  html += `<div class="level-banner">${PHASE_LABEL.hiragana}</div>`;
  html += sectionsOfPhase('hiragana');

  html += `<div class="branch-banner">Hiragana done? Two paths open up — <b>Katakana</b> and <b>Vocabulary</b>. Do them in any order.</div>`;

  html += `<div class="track-cols">
    <section class="track-col">
      <div class="level-banner col">${PHASE_LABEL.katakana}</div>
      ${sectionsOfPhase('katakana')}
    </section>
    <section class="track-col">
      <div class="level-banner col">${PHASE_LABEL.vocab}</div>
      ${sectionsOfPhase('vocab')}
    </section>
  </div>`;

  app.innerHTML = html;

  app.querySelectorAll('[data-lesson]').forEach(el =>
    el.addEventListener('click', () => go(routeFor(lessonById(el.dataset.lesson)), el.dataset.lesson)));

  app.querySelectorAll('[data-toggle]').forEach(btn => btn.addEventListener('click', () => {
    const sec = btn.closest('.section');
    const nowOpen = !sec.classList.contains('open');
    sec.classList.toggle('open', nowOpen);
    const map = loadOpenSections();
    map[btn.dataset.toggle] = nowOpen;
    saveOpenSections(map);
  }));

  const reviewBtn = app.querySelector('[data-review]');
  if (reviewBtn) reviewBtn.addEventListener('click', () => go('review'));
};

/* ================================================================
   Screen: Flashcards
   ================================================================ */
routes.flash = function (lessonId) {
  const lesson = lessonById(lessonId);
  setHeader(`${lesson.script}: ${lesson.title}`, true);
  const last = lesson.cards.length - 1;
  let cardIdx = 0;
  let flipped = false;

  function render() {
    const card = lesson.cards[cardIdx];
    const word = isWord(card);
    flipped = false;
    app.innerHTML = `
      <div class="stage">
        <div class="progress"><i style="width:${(cardIdx / lesson.cards.length) * 100}%"></i></div>
        <div class="flashcard" id="fc">
          <div class="flip-inner">
            <div class="face front">
              <div class="kana${word ? ' word' : ''}">${card.kana}</div>
              <div class="hint">${word ? 'Tap to reveal the meaning' : 'Tap to reveal the sound'}</div>
            </div>
            <div class="face back">
              <div class="romaji${word ? ' word' : ''}">${escapeHtml(answerOf(card))}</div>
              ${word ? `<div class="hint">${escapeHtml(card.romaji)}</div>` : ''}
              <button class="speak" id="speakBtn">🔊 Hear it</button>
            </div>
          </div>
        </div>
        <div class="controls">
          <button class="btn ghost" id="prevBtn">Prev</button>
          <button class="btn primary" id="nextBtn">${cardIdx === last ? 'Start quiz →' : 'Next'}</button>
        </div>
      </div>`;

    const fc = document.getElementById('fc');
    fc.addEventListener('click', () => {
      flipped = !flipped;
      fc.classList.toggle('flipped', flipped);
      if (flipped) speak(card.kana);
    });
    document.getElementById('speakBtn').addEventListener('click', e => { e.stopPropagation(); speak(card.kana); });
    document.getElementById('prevBtn').addEventListener('click', () => { if (cardIdx > 0) { cardIdx--; render(); } });
    document.getElementById('nextBtn').addEventListener('click', () => {
      if (cardIdx === last) go('quiz', lessonId);
      else { cardIdx++; render(); }
    });
  }
  render();
};

/* ================================================================
   Screen: Quiz — Round 1 (multiple choice) + Round 2 (matching)
   ================================================================ */
routes.quiz = function (lessonId) {
  const lesson = lessonById(lessonId);
  const mcQuestions = shuffle(lesson.cards);
  const pairCount = lesson.cards.length;
  const total = mcQuestions.length + pairCount;   // combined denominator
  let mcCorrect = 0, matchCorrect = 0;

  /* ----- Round 1: multiple choice ----- */
  function startMC() {
    setHeader(`Multiple choice · ${lesson.title}`, true);
    let qIdx = 0, answered = false;

    function render() {
      const card = mcQuestions[qIdx];
      answered = false;
      const opts = buildOptions(card);
      app.innerHTML = `
        <div class="stage">
          <div class="round-tag">Round 1 of 2 · Multiple choice</div>
          <div class="progress"><i style="width:${(qIdx / mcQuestions.length) * 100}%"></i></div>
          <div class="quiz-prompt">
            <div class="kana${isWord(card) ? ' word' : ''}">${card.kana}</div>
            <div class="ask">${isWord(card) ? 'What does this mean?' : 'Which sound is this?'}</div>
          </div>
          <div class="options">
            ${optionButtons(opts)}
          </div>
          <div class="quiz-foot" id="foot">Question ${qIdx + 1} of ${mcQuestions.length}</div>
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
      revealOptions(btn, card);
      document.getElementById('foot').textContent = right ? 'Correct!' : `It was “${answerOf(card)}”`;
      afterDelay(() => {
        qIdx++;
        if (qIdx < mcQuestions.length) render();
        else startMatch();
      }, right ? 650 : 1150);
    }
    render();
  }

  /* ----- Round 2: matching (tap a character, then tap its sound) ----- */
  function startMatch() {
    setHeader(`Matching · ${lesson.title}`, true);
    const cards = lesson.cards;
    const wordsMode = lesson.mode === 'words';
    const answerByKana = Object.fromEntries(cards.map(c => [c.kana, answerOf(c)]));
    const leftCol = shuffle(cards.map(c => c.kana));
    const rightCol = shuffle(cards.map(answerOf));
    let solved = 0;

    // One interleaved grid (left, right, left, right…) so paired tiles share row height.
    app.innerHTML = `
      <div class="stage">
        <div class="round-tag">Round 2 of 2 · Matching</div>
        <p class="match-hint">${wordsMode ? 'Tap a word, then tap its meaning.' : 'Tap a character, then tap its sound.'}</p>
        <div class="match-grid${wordsMode ? ' words' : ''}">
          ${leftCol.map((k, i) => `<button class="match-item${wordsMode ? ' word' : ''}" data-kana="${escapeHtml(k)}">${escapeHtml(k)}</button><button class="match-item ans" data-romaji="${escapeHtml(rightCol[i])}">${escapeHtml(rightCol[i])}</button>`).join('')}
        </div>
        <div class="quiz-foot" id="foot">0 of ${cards.length} matched</div>
      </div>`;

    const cardOf = kana => cards.find(c => c.kana === kana);
    setupMatching('kana', 'romaji', {
      isPair: (kana, answer) => answerByKana[kana] === answer,
      onMatch: (kana, firstTry) => {
        if (firstTry) matchCorrect++;
        srsUpdate(cardOf(kana), firstTry);
        solved++;
        document.getElementById('foot').textContent = `${solved} of ${cards.length} matched`;
        if (solved === cards.length) afterDelay(finish, 550);
      },
      onMiss: kana => srsUpdate(cardOf(kana), false),
    });
  }

  /* ----- Combined result (both rounds gate advancement) ----- */
  function finish() {
    const correct = mcCorrect + matchCorrect;
    const passed = recordResult(lessonId, correct / total);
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
          : `${passNeeded()} across both rounds to advance. Review and try again.`}</p>
        <div class="actions">
          ${passed && next ? `<button class="btn primary" id="nextLesson">Next lesson →</button>` : ''}
          <button class="btn ${passed ? 'ghost' : 'primary'}" id="retry">${passed ? 'Practice again' : 'Try again'}</button>
          <button class="btn ghost" id="homeBtn">Back to lessons</button>
        </div>
      </div>`;
    bindResultActions(lessonId, 'flash', next, passed);
  }

  startMC();
};

/* ================================================================
   Screen: Cross-script bridge (Hiragana ↔ Katakana matching)
   ================================================================ */
routes.bridge = function (lessonId) {
  const lesson = lessonById(lessonId);
  const BATCH_SIZE = 5;
  const batches = [];
  for (let i = 0; i < lesson.pairs.length; i += BATCH_SIZE) batches.push(lesson.pairs.slice(i, i + BATCH_SIZE));
  const totalPairs = lesson.pairs.length;
  let correct = 0, batchIdx = 0;

  function renderBatch() {
    const batch = batches[batchIdx];
    setHeader(`Hira ↔ Kata · ${lesson.title}`, true);
    const left = shuffle(batch.map(p => p.hira));
    const right = shuffle(batch.map(p => p.kata));
    const pairByHira = Object.fromEntries(batch.map(p => [p.hira, p]));
    let solved = 0;

    app.innerHTML = `
      <div class="stage">
        <div class="round-tag">Batch ${batchIdx + 1} of ${batches.length} · Match the scripts</div>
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

    // A bridge pair trains both scripts' SRS cards.
    const hiraCard = pair => ({ kana: pair.hira, romaji: pair.romaji, script: 'Hiragana' });
    const kataCard = pair => ({ kana: pair.kata, romaji: pair.romaji, script: 'Katakana' });
    setupMatching('hira', 'kata', {
      isPair: (hira, kata) => pairByHira[hira].kata === kata,
      onMatch: (hira, firstTry) => {
        const pair = pairByHira[hira];
        if (firstTry) correct++;
        srsUpdate(hiraCard(pair), firstTry);
        srsUpdate(kataCard(pair), firstTry);
        solved++;
        document.getElementById('foot').textContent = `${solved} of ${batch.length} matched`;
        if (solved === batch.length) {
          batchIdx++;
          afterDelay(() => (batchIdx < batches.length ? renderBatch() : finish()), 550);
        }
      },
      onMiss: hira => srsUpdate(hiraCard(pairByHira[hira]), false),
    });
  }

  function finish() {
    const passed = recordResult(lessonId, correct / totalPairs);
    const next = nextLessonAfter(lessonId);
    setHeader('Results', true);
    app.innerHTML = `
      <div class="result">
        <div class="big">${passed ? '🎉' : '💪'}</div>
        <div class="score">${correct} / ${totalPairs} matched</div>
        <p>${passed
          ? (next ? 'Cleared! The next lesson is unlocked.' : 'You finished the final challenge — おめでとう!')
          : `${passNeeded()} to advance. Try again.`}</p>
        <div class="actions">
          ${passed && next ? `<button class="btn primary" id="nextLesson">Next →</button>` : ''}
          <button class="btn ghost" id="retry">Try again</button>
          <button class="btn ghost" id="homeBtn">Back to lessons</button>
        </div>
      </div>`;
    bindResultActions(lessonId, 'bridge', next, passed);
  }

  renderBatch();
};

/* ================================================================
   Screen: Build — spell the word from kana tiles
   ================================================================ */
// Small kana (ゃゅょ, っ, ー …) attach to the preceding character so combos
// like じょ stay a single tile.
const SMALL_KANA = new Set(['ゃ','ゅ','ょ','ぁ','ぃ','ぅ','ぇ','ぉ','っ','ャ','ュ','ョ','ァ','ィ','ゥ','ェ','ォ','ッ','ー']);
function kanaUnits(word) {
  const units = [];
  for (const ch of word) {
    if (SMALL_KANA.has(ch) && units.length) units[units.length - 1] += ch;
    else units.push(ch);
  }
  return units;
}

routes.build = function (lessonId) {
  const lesson = lessonById(lessonId);
  const queue = shuffle(lesson.cards);
  const total = queue.length;
  let qIdx = 0, correct = 0;

  // Distractor tiles are drawn from the kana the learner already knows.
  const baseKana = [...new Set(LESSONS.filter(l => !l.type && !l.mode).flatMap(l => l.cards.map(c => c.kana)))];

  function render() {
    const card = queue[qIdx];
    const target = kanaUnits(card.kana);
    const distractors = shuffle(baseKana.filter(k => !target.includes(k))).slice(0, Math.min(3, Math.max(1, 7 - target.length)));
    const tiles = shuffle([...target, ...distractors]);
    let built = [];   // tile indices, in tap order
    let done = false;

    setHeader(`Spell · ${lesson.title}`, true);
    app.innerHTML = `
      <div class="stage">
        <div class="round-tag">Spell it out</div>
        <div class="progress"><i style="width:${(qIdx / total) * 100}%"></i></div>
        <div class="quiz-prompt">
          <div class="romaji word">${escapeHtml(card.meaning)}</div>
          <div class="ask">${escapeHtml(card.romaji)}</div>
        </div>
        <div class="build-answer" id="answer"></div>
        <div class="build-tiles">
          ${tiles.map((t, i) => `<button class="build-tile" data-i="${i}">${escapeHtml(t)}</button>`).join('')}
        </div>
        <div class="controls"><button class="btn ghost" id="clearBtn">Clear</button></div>
        <div class="quiz-foot" id="foot">Word ${qIdx + 1} of ${total}</div>
      </div>`;

    const answerEl = document.getElementById('answer');
    const footEl = document.getElementById('foot');
    const tileBtns = [...app.querySelectorAll('.build-tile')];
    const spelled = () => built.map(i => tiles[i]).join('');
    const redraw = () => {
      answerEl.textContent = spelled();
      tileBtns.forEach((b, i) => b.classList.toggle('used', built.includes(i)));
    };

    function check() {
      done = true;
      const right = spelled() === card.kana;
      if (right) correct++;
      srsUpdate(card, right);
      answerEl.classList.add(right ? 'ok' : 'bad');
      footEl.textContent = right ? 'Correct!' : `It was ${card.kana}`;
      speak(card.kana);
      afterDelay(() => {
        qIdx++;
        if (qIdx < total) render();
        else finish();
      }, right ? 750 : 1500);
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
    const passed = recordResult(lessonId, correct / total);
    const next = nextLessonAfter(lessonId);
    setHeader('Results', true);
    app.innerHTML = `
      <div class="result">
        <div class="big">${passed ? '🎉' : '💪'}</div>
        <div class="score">${correct} / ${total} spelled</div>
        <p>${passed
          ? (next ? 'Cleared! The next lesson is unlocked.' : 'You finished — おめでとう!')
          : `${passNeeded()} to advance. Try again.`}</p>
        <div class="actions">
          ${passed && next ? `<button class="btn primary" id="nextLesson">Next →</button>` : ''}
          <button class="btn ghost" id="retry">Try again</button>
          <button class="btn ghost" id="homeBtn">Back to lessons</button>
        </div>
      </div>`;
    bindResultActions(lessonId, 'build', next, passed);
  }

  render();
};

/* ================================================================
   Screen: SRS review (due cards from every lesson)
   ================================================================ */
routes.review = function () {
  const queue = shuffle(dueCards());
  if (!queue.length) { toast('Nothing due right now'); go('home'); return; }
  setHeader('Review', true);
  let qIdx = 0, correct = 0, answered = false;

  function render() {
    const card = queue[qIdx];
    answered = false;
    const opts = buildOptions(card);
    app.innerHTML = `
      <div class="stage">
        <div class="progress"><i style="width:${(qIdx / queue.length) * 100}%"></i></div>
        <div class="quiz-prompt">
          <div class="kana${isWord(card) ? ' word' : ''}">${card.kana}</div>
          <div class="ask">${card.script} · ${isWord(card) ? 'meaning?' : 'which sound?'}</div>
        </div>
        <div class="options">
          ${optionButtons(opts)}
        </div>
        <div class="quiz-foot" id="foot">Card ${qIdx + 1} of ${queue.length}</div>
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
    revealOptions(btn, card);
    document.getElementById('foot').textContent = right ? 'Correct!' : `It was “${answerOf(card)}”`;
    afterDelay(() => {
      qIdx++;
      if (qIdx < queue.length) render();
      else finish();
    }, right ? 650 : 1150);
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

/* ================================================================
   Screen: Login / profile picker (list · password · create)
   ================================================================ */
routes.login = function () {
  setHeader('Japanese Basics', false);
  accountBtn.classList.add('hidden');
  let mode = loadProfiles().length ? 'list' : 'create';
  let selected = null;   // profile awaiting its password
  const showMode = m => { mode = m; render(); };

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
        const profile = getProfile(btn.dataset.id);
        if (profile.hash) { selected = profile; showMode('password'); }
        else activateProfile(profile.id);
      }));
      document.getElementById('newProfile').addEventListener('click', () => showMode('create'));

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
      document.getElementById('back').addEventListener('click', () => showMode('list'));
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
      if (back) back.addEventListener('click', () => showMode('list'));
      document.getElementById('createForm').addEventListener('submit', async e => {
        e.preventDefault();
        const name = document.getElementById('name').value.trim();
        const pw = document.getElementById('pw').value;
        const err = document.getElementById('err');
        if (!name) { err.textContent = 'Please enter a username.'; return; }
        if (nameTaken(name)) { err.textContent = 'That name is already taken on this device.'; return; }
        activateProfile(await createProfile(name, pw));
      });
    }
  }
  render();
};

/* ================================================================
   Screen: Account / log out
   ================================================================ */
routes.account = function () {
  const profile = getProfile(currentId);
  setHeader('Account', true);
  app.innerHTML = `
    <div class="account">
      <div class="acc-avatar">👤</div>
      <div class="acc-name">${profile ? escapeHtml(profile.name) : ''}</div>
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

/* ---------------- Top bar: install prompt ---------------- */
let deferredPrompt = null;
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

/* ---------------- Top bar: sound on/off toggle ---------------- */
function renderSoundBtn() {
  soundBtn.textContent = soundOn ? '🔊' : '🔇';
  soundBtn.setAttribute('aria-label', soundOn ? 'Sound on' : 'Sound off');
}
renderSoundBtn();
soundBtn.addEventListener('click', () => {
  soundOn = !soundOn;
  try { localStorage.setItem(SOUND_KEY, soundOn ? 'on' : 'off'); } catch (e) {}
  if (!soundOn && 'speechSynthesis' in window) speechSynthesis.cancel();
  renderSoundBtn();
});

/* ---------------- Top bar: account button ---------------- */
function updateAccountBtn() {
  const profile = currentId ? getProfile(currentId) : null;
  if (profile) { accountBtn.classList.remove('hidden'); accountBtn.title = profile.name; }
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
