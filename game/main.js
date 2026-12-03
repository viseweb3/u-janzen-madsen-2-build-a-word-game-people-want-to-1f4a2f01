'use strict';
/* Portmanteau Pantry — game logic: title, rounds, reveal, results.
   Type the blend two ingredient words cook into. 10 rounds, 20 seconds
   each, 3 lives. Streaks earn bonus points; a hint reveals the next
   letter for 10 points. */

const $ = (id) => document.getElementById(id);
const ROUNDS = 10;
const ROUND_SECONDS = 20;
const START_LIVES = 3;
const HINT_COST = 10;

let deck = [];
let roundIndex = 0;
let score = 0;
let lives = START_LIVES;
let streak = 0;
let bestStreak = 0;
let correctCount = 0;
let hintsUsed = 0;
let typed = '';
let hinted = 0;
let timeLeft = ROUND_SECONDS;
let timerId = null;
let state = 'title'; // title | playing | reveal | over
let demo = false; // ?shot= states freeze the game for screenshots

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

function showScreen(id) {
  for (const s of ['screen-title', 'screen-game', 'screen-reveal', 'screen-over']) {
    $(s).classList.toggle('hidden', s !== id);
  }
}

function current() { return deck[roundIndex]; }

function renderHud() {
  $('hud-score').textContent = String(score);
  $('hud-round').textContent = (roundIndex + 1) + '/' + ROUNDS;
  $('hud-lives').textContent = '♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, START_LIVES - lives));
  $('hud-streak').textContent = streak + ' 🔥';
}

function renderTiles() {
  const word = current().blend;
  const box = $('answer-tiles');
  box.textContent = '';
  for (let i = 0; i < word.length; i++) {
    const t = document.createElement('span');
    t.className = 'tile' + (i < typed.length ? (i < hinted ? ' hint' : '') : ' empty');
    t.textContent = i < typed.length ? typed[i] : '';
    box.appendChild(t);
  }
}

function renderTimer() {
  const pct = Math.max(0, (timeLeft / ROUND_SECONDS) * 100);
  $('timer-fill').style.width = pct + '%';
  $('timer-fill').classList.toggle('low', timeLeft <= 5);
  $('timer-text').textContent = Math.ceil(timeLeft) + 's';
}

function renderRound() {
  const w = current();
  $('ing-a').textContent = w.a;
  $('ing-b').textContent = w.b;
  $('clue').textContent = w.def;
  $('feedback').textContent = '';
  $('feedback').className = 'feedback';
  renderHud();
  renderTiles();
  renderTimer();
}

function stopTimer() {
  if (timerId !== null) { clearInterval(timerId); timerId = null; }
}

function startTimer() {
  stopTimer();
  if (demo) return;
  timerId = setInterval(() => {
    timeLeft = Math.max(0, timeLeft - 0.1);
    renderTimer();
    if (timeLeft <= 0) timeUp();
  }, 100);
}

function startGame() {
  deck = shuffle(PANTRY_WORDS).slice(0, ROUNDS);
  roundIndex = 0;
  score = 0;
  lives = START_LIVES;
  streak = 0;
  bestStreak = 0;
  correctCount = 0;
  hintsUsed = 0;
  state = 'playing';
  startRound();
}

function startRound() {
  typed = '';
  hinted = 0;
  timeLeft = ROUND_SECONDS;
  state = 'playing';
  showScreen('screen-game');
  renderRound();
  startTimer();
}

function typeLetter(ch) {
  if (state !== 'playing') return;
  const word = current().blend;
  if (typed.length >= word.length) return;
  typed += ch;
  renderTiles();
}

function backspace() {
  if (state !== 'playing') return;
  typed = typed.slice(0, -1);
  if (typed.length < hinted) hinted = typed.length;
  renderTiles();
}

function useHint() {
  if (state !== 'playing') return;
  const word = current().blend;
  if (hinted >= word.length) return;
  score = Math.max(0, score - HINT_COST);
  hintsUsed++;
  hinted++;
  typed = word.slice(0, hinted);
  renderHud();
  renderTiles();
  const f = $('feedback');
  f.textContent = 'Hint: the blend starts with "' + typed + '" (−' + HINT_COST + ' pts)';
  f.className = 'feedback good';
}

function serve() {
  if (state !== 'playing') return;
  const word = current().blend;
  if (typed.length === 0) return;
  if (typed === word) {
    const pts = 100 + Math.round(timeLeft) * 5 + streak * 10;
    score += pts;
    streak++;
    bestStreak = Math.max(bestStreak, streak);
    correctCount++;
    showReveal(true, pts, '');
  } else {
    lives--;
    streak = 0;
    renderHud();
    const f = $('feedback');
    f.textContent = 'Not quite — that is not the blend. Fix it and serve again!';
    f.className = 'feedback';
    $('screen-game').classList.remove('shake');
    void $('screen-game').offsetWidth;
    $('screen-game').classList.add('shake');
    if (lives <= 0) showReveal(false, 0, 'out of lives');
  }
}

function skipRound() {
  if (state !== 'playing') return;
  lives--;
  streak = 0;
  showReveal(false, 0, 'skipped');
}

function timeUp() {
  stopTimer();
  if (state !== 'playing') return;
  lives--;
  streak = 0;
  showReveal(false, 0, 'time');
}

function showReveal(won, pts, reason) {
  stopTimer();
  state = 'reveal';
  const w = current();
  const last = roundIndex >= ROUNDS - 1 || lives <= 0;
  $('reveal-emoji').textContent = won ? '🍽️' : '🔥';
  const title = $('reveal-title');
  if (won) {
    title.textContent = 'SERVED!';
    title.classList.remove('burnt');
  } else {
    title.textContent = reason === 'time' ? 'OUT OF TIME!' : reason === 'skipped' ? 'SKIPPED!' : 'BURNT OUT!';
    title.classList.add('burnt');
  }
  $('reveal-word').textContent = w.blend;
  $('reveal-def').textContent = w.def;
  $('reveal-from').textContent = 'Cooked from ' + w.a + ' + ' + w.b + (won ? '' : ' — the blend was ' + w.blend);
  $('reveal-points').textContent = won ? '+' + pts + ' points' : '+0 points';
  $('btn-next').textContent = last ? 'See results →' : 'Next round →';
  showScreen('screen-reveal');
}

function nextRound() {
  if (state !== 'reveal') return;
  if (roundIndex >= ROUNDS - 1 || lives <= 0) {
    showResults();
  } else {
    roundIndex++;
    startRound();
  }
}

function gradeFor(n) {
  if (n >= 10) return ['HEAD CHEF', 'A flawless service — every blend served hot.'];
  if (n >= 8) return ['SOUS CHEF', 'Nearly flawless — the pantry is proud of you.'];
  if (n >= 6) return ['LINE COOK', 'Solid cooking — a few dishes came back, but the crowd ate well.'];
  if (n >= 4) return ['PREP COOK', 'You can chop it — now learn to serve it.'];
  return ['DISHWASHER', 'The pantry burned a little today. Cook again!'];
}

function showResults() {
  stopTimer();
  state = 'over';
  const g = gradeFor(correctCount);
  $('final-grade').textContent = g[0];
  $('final-score').textContent = String(score);
  $('stat-correct').textContent = correctCount + '/' + ROUNDS;
  $('stat-streak').textContent = String(bestStreak);
  $('stat-hints').textContent = String(hintsUsed);
  $('final-line').textContent = g[1];
  showScreen('screen-over');
}

/* ---- demo states for screenshots: ?shot=title|round|reveal|over ---- */
function demoShot(kind) {
  demo = true;
  deck = [PANTRY_WORDS[0]];
  roundIndex = 0;
  if (kind === 'round') {
    score = 250; lives = 3; streak = 2; bestStreak = 2;
    typed = 'SMO'; hinted = 0; timeLeft = 14;
    state = 'playing';
    showScreen('screen-game');
    renderRound();
  } else if (kind === 'reveal') {
    score = 465; lives = 3; streak = 3; bestStreak = 3; correctCount = 3;
    showReveal(true, 215, '');
  } else if (kind === 'over') {
    score = 1620; correctCount = 10; bestStreak = 6; hintsUsed = 1;
    showResults();
  } else {
    showScreen('screen-title');
  }
}

/* ---- wiring ---- */
function buildAlphabet() {
  const box = $('alphabet');
  for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
    const b = document.createElement('button');
    b.className = 'key';
    b.textContent = ch;
    b.addEventListener('click', () => typeLetter(ch));
    box.appendChild(b);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  buildAlphabet();
  $('btn-start').addEventListener('click', startGame);
  $('btn-again').addEventListener('click', startGame);
  $('btn-serve').addEventListener('click', serve);
  $('btn-hint').addEventListener('click', useHint);
  $('btn-skip').addEventListener('click', skipRound);
  $('btn-back').addEventListener('click', backspace);
  $('btn-next').addEventListener('click', nextRound);
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (state === 'title' && e.key === 'Enter') { startGame(); return; }
    if (state === 'reveal' && e.key === 'Enter') { nextRound(); return; }
    if (state === 'over' && e.key === 'Enter') { startGame(); return; }
    if (state !== 'playing') return;
    if (/^[a-zA-Z]$/.test(e.key)) typeLetter(e.key.toUpperCase());
    else if (e.key === 'Backspace') backspace();
    else if (e.key === 'Enter') serve();
    else if (e.key === 'h' || e.key === 'H') useHint();
  });
  const shot = new URLSearchParams(location.search).get('shot');
  if (shot) demoShot(shot);
  else showScreen('screen-title');
});
