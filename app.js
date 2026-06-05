/* ===========================================================
   Kana Quest — core app
   Modes: Flashcards (learn) -> Quiz (gates advancement) -> SRS review
   State persists in localStorage. Audio via Web Speech API.
   =========================================================== */

'use strict';

const PASS_THRESHOLD = 0.8;   // % correct needed to clear a lesson
const STORE_KEY = 'kanaquest.v1';
const DAY = 24 * 60 * 60 * 1000;

const app = document.getElementById('app');
const titleEl = document.getElementById('title');
const backBtn = document.getElementById('backBtn');

/* ---------------- State ---------------- */
function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* ignore corrupt store */ }
  return { progress: {}, srs: {} };
}
function saveState() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
}
let state = loadState();

// Sound on/off preference (persisted separately from progress).
let soundOn = true;
try { soundOn = localStorage.getItem('kanaquest.sound') !== 'off'; } catch (e) {}

const lessonById = id => LESSONS.find(l => l.id === id);
const lessonIndex = id => LESSONS.findIndex(l => l.id === id);

// A lesson is unlocked if it's the first, or the previous lesson was passed.
function isUnlocked(idx) {
  if (idx === 0) return true;
  const prev = LESSONS[idx - 1];
  return !!(state.progress[prev.id] && state.progress[prev.id].passed);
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
  LESSONS.forEach(l => l.cards.forEach(c => map.set(c.kana, { ...c })));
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
function go(name, arg) {
  window.scrollTo(0, 0);
  routes[name](arg);
}
backBtn.addEventListener('click', () => go('home'));

/* ---------------- Home / lesson list ---------------- */
routes.home = function () {
  setHeader('Japanese Basics 1', false);
  const due = dueCards();
  let html = `<p class="intro">Learn hiragana &amp; katakana one row at a time. Study the flashcards, then pass the quiz to unlock the next lesson.</p>`;

  if (due.length) {
    html += `<button class="review-cta" data-review="1">
      <span><b>Review due</b><small>${due.length} card${due.length > 1 ? 's' : ''} ready to refresh</small></span>
      <span style="font-size:1.6rem">↻</span></button>`;
  }

  let currentScript = '';
  LESSONS.forEach((l, idx) => {
    if (l.script !== currentScript) {
      currentScript = l.script;
      html += `<div class="section-label">${l.script}</div>`;
    }
    const prog = state.progress[l.id];
    const unlocked = isUnlocked(idx);
    const dueInLesson = l.cards.filter(c => {
      const s = state.srs[c.kana];
      return s && s.due && s.due <= Date.now();
    }).length;

    let badge = `<span class="badge">${unlocked ? 'Start' : '🔒'}</span>`;
    if (prog && prog.passed) {
      badge = dueInLesson
        ? `<span class="badge due">${dueInLesson} due</span>`
        : `<span class="badge done">✓ ${Math.round(prog.best * 100)}%</span>`;
    }
    const isBridge = l.type === 'bridge';
    const glyphs = isBridge
      ? l.pairs.slice(0, 3).map(p => `${p.hira}${p.kata}`).join(' ')
      : l.cards.slice(0, 3).map(c => c.kana).join(' ');
    const sub = isBridge ? `${l.pairs.length} pairs` : `${l.cards.length} characters`;
    html += `<button class="lesson" data-lesson="${l.id}" ${unlocked ? '' : 'disabled'}>
      <span class="glyphs">${glyphs}</span>
      <span class="meta"><span class="name">${l.title}</span><span class="sub">${sub}</span></span>
      ${badge}
    </button>`;
  });

  app.innerHTML = html;
  app.querySelectorAll('[data-lesson]').forEach(el =>
    el.addEventListener('click', () => {
      const l = lessonById(el.dataset.lesson);
      go(l.type === 'bridge' ? 'bridge' : 'flash', el.dataset.lesson);
    }));
  const rev = app.querySelector('[data-review]');
  if (rev) rev.addEventListener('click', () => go('review'));
};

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
              <div class="kana">${card.kana}</div>
              <div class="hint">Tap to reveal the sound</div>
            </div>
            <div class="face back">
              <div class="romaji">${card.romaji}</div>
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

    const buildOptions = card => {
      const distractors = shuffle(ALL_ROMAJI.filter(r => r !== card.romaji)).slice(0, 3);
      return shuffle([card.romaji, ...distractors]);
    };

    function render() {
      const card = mcQuestions[qi];
      answered = false;
      const opts = buildOptions(card);
      app.innerHTML = `
        <div class="stage">
          <div class="round-tag">Round 1 of 2 · Multiple choice</div>
          <div class="progress"><i style="width:${(qi / mcQuestions.length) * 100}%"></i></div>
          <div class="quiz-prompt">
            <div class="kana">${card.kana}</div>
            <div class="ask">Which sound is this?</div>
          </div>
          <div class="options">
            ${opts.map(o => `<button class="option" data-r="${o}">${o}</button>`).join('')}
          </div>
          <div class="quiz-foot" id="foot">Question ${qi + 1} of ${mcQuestions.length}</div>
        </div>`;
      app.querySelectorAll('.option').forEach(btn => btn.addEventListener('click', () => choose(btn, card)));
      // (no auto audio in the multiple-choice round)
    }

    function choose(btn, card) {
      if (answered) return;
      answered = true;
      const right = btn.dataset.r === card.romaji;
      if (right) mcCorrect++;
      srsUpdate(card, right);
      app.querySelectorAll('.option').forEach(b => {
        b.disabled = true;
        if (b.dataset.r === card.romaji) b.classList.add('correct');
        else if (b === btn) b.classList.add('wrong');
      });
      document.getElementById('foot').textContent = right ? 'Correct!' : `It was “${card.romaji}”`;
      setTimeout(() => {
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
    const romajiOf = Object.fromEntries(pairs.map(c => [c.kana, c.romaji]));
    const leftCol = shuffle(pairs.map(c => c.kana));
    const rightCol = shuffle(pairs.map(c => c.romaji));
    let selected = null;          // currently selected kana button
    let solved = 0;
    const erred = new Set();      // kana that had a wrong attempt (lose the point)

    app.innerHTML = `
      <div class="stage">
        <div class="round-tag">Round 2 of 2 · Matching</div>
        <p class="match-hint">Tap a character, then tap its sound.</p>
        <div class="match-grid">
          <div class="match-col">
            ${leftCol.map(k => `<button class="match-item" data-kana="${k}">${k}</button>`).join('')}
          </div>
          <div class="match-col">
            ${rightCol.map(r => `<button class="match-item" data-romaji="${r}">${r}</button>`).join('')}
          </div>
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
      speak(btn.dataset.kana);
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
        if (solved === pairs.length) setTimeout(finish, 550);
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

    const idx = lessonIndex(lessonId);
    const next = LESSONS[idx + 1];
    setHeader('Results', true);
    app.innerHTML = `
      <div class="result">
        <div class="big">${passed ? '🎉' : '💪'}</div>
        <div class="score">${correct} / ${total} correct</div>
        <p class="subscore">Multiple choice ${mcCorrect}/${mcQuestions.length} · Matching ${matchCorrect}/${pairCount}</p>
        <p>${passed
          ? (next ? 'Lesson cleared! The next lesson is unlocked.' : 'You cleared the final lesson — nicely done!')
          : `You need ${Math.round(PASS_THRESHOLD * 100)}% across both rounds to advance. Review and try again.`}</p>
        <div class="actions">
          ${passed && next ? `<button class="btn primary" id="nextLesson">Next lesson →</button>` : ''}
          <button class="btn ${passed ? 'ghost' : 'primary'}" id="retry">${passed ? 'Practice again' : 'Try again'}</button>
          <button class="btn ghost" id="homeBtn">Back to lessons</button>
        </div>
      </div>`;
    if (passed && next) document.getElementById('nextLesson').addEventListener('click', () => go(next.type === 'bridge' ? 'bridge' : 'flash', next.id));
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
      speak(btn.dataset.hira);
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
          setTimeout(() => (bi < batches.length ? renderBatch() : finish()), 550);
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

    const idx = lessonIndex(lessonId);
    const next = LESSONS[idx + 1];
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
    if (passed && next) document.getElementById('nextLesson').addEventListener('click', () => go(next.type === 'bridge' ? 'bridge' : 'flash', next.id));
    document.getElementById('retry').addEventListener('click', () => go('bridge', lessonId));
    document.getElementById('homeBtn').addEventListener('click', () => go('home'));
  }

  renderBatch();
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
    const distractors = shuffle(ALL_ROMAJI.filter(r => r !== card.romaji)).slice(0, 3);
    const opts = shuffle([card.romaji, ...distractors]);
    app.innerHTML = `
      <div class="stage">
        <div class="progress"><i style="width:${(qi / queue.length) * 100}%"></i></div>
        <div class="quiz-prompt">
          <div class="kana">${card.kana}</div>
          <div class="ask">${card.script} · which sound?</div>
        </div>
        <div class="options">
          ${opts.map(o => `<button class="option" data-r="${o}">${o}</button>`).join('')}
        </div>
        <div class="quiz-foot" id="foot">Card ${qi + 1} of ${queue.length}</div>
      </div>`;
    app.querySelectorAll('.option').forEach(btn => btn.addEventListener('click', () => choose(btn, card)));
    speak(card.kana);
  }

  function choose(btn, card) {
    if (answered) return;
    answered = true;
    const right = btn.dataset.r === card.romaji;
    if (right) correct++;
    srsUpdate(card, right);
    app.querySelectorAll('.option').forEach(b => {
      b.disabled = true;
      if (b.dataset.r === card.romaji) b.classList.add('correct');
      else if (b === btn) b.classList.add('wrong');
    });
    document.getElementById('foot').textContent = right ? 'Correct!' : `It was “${card.romaji}”`;
    setTimeout(() => { qi++; qi < queue.length ? render() : finish(); }, right ? 650 : 1150);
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

/* ---------------- Service worker ---------------- */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

/* ---------------- Boot ---------------- */
go('home');
