/*
  FLIP MATCH (Game Zone) - old-TV-safe version (no React, no build step).
  Written in plain ES5 (var, function, XMLHttpRequest) so it runs on very
  old Android TV Chrome / WebView. Do not add ?. ?? async/await, classes,
  arrow functions etc. unless you've checked the TV supports them.

  OLD SCORE (hidden): timeLeft * 100 per match + clear bonus. Now hidden.
  NEW SCORE: score is just pairs matched (0 to 8). No time bonus.
*/
(function () {
  'use strict';

  // ----------------------------------------
  // CONFIG - edit here
  // ----------------------------------------
  // Time limit in seconds.
  var GAME_TIME = 15.0;

  // --- EDIT THIS: game ends straight away when this many pairs are matched.
  var PAIRS_TO_WIN = 4;

  // --- EDIT THIS: how long the "MATCH!" wordmark stays up (milliseconds).
  var MATCH_SHOW_MS = 3000;

  // --- EDIT THIS: prize tiers. The first row whose "min" the score reaches
  // (checking from the top) is used. Text is JJ's wording - keep it exact.
  var PRIZES = [
    { min: 4, name: 'PREMIUM',  emoji: '🏆💎🏆' },
    { min: 2, name: 'MID TIER', emoji: '🎉🎁🎉' },
    { min: 0, name: 'MINOR',    emoji: '🎁' }
  ];
  // Shown as two lines: "CONGRATULATIONS!" / "YOU WON A [x] PRIZE!"
  function prizeHtml(name) {
    return '<span class="pl">CONGRATULATIONS!</span> <span class="pl">YOU WON A ' + name + ' PRIZE!</span>';
  }

  // --- EDIT THIS: HIDE LEADERBOARD? ---
  // true  = hide leaderboard (default for client)
  // false = show leaderboard again
  var HIDE_LEADERBOARD = true;

  // --- EDIT THIS: HIDE RESET BUTTON? ---
  // true = hide reset button in game (default for client)
  // false = show reset button again
  var HIDE_RESET = true;

  // --- EDIT THIS: SAVE / LOAD HIGH SCORES? ---
  // false = high scores and leaderboard switched off: no calls to the
  //         scores server at all. The end screen still shows pairs matched.
  // true  = save scores to the "actions" records API again (needs the
  //         original host). Also set HIDE_LEADERBOARD = false to show them.
  var SAVE_SCORES = false;

  // --- EDIT THIS: SHOW SCORE DURING THE GAME? ---
  // false = only the timer shows while playing; pairs matched shows at the end
  // true  = show the star score pill next to the timer again
  var SHOW_LIVE_SCORE = false;

  // EDIT THIS: 8 emojis, one per pair.
  // Each pair is ONE emoji - match by emoji only, no rank letters.
  var CARDS = [
    { emoji: '♥', color: 'red' },        // heart suit
    { emoji: '♠', color: 'black' },      // spade suit
    { emoji: '♦', color: 'red' },        // diamond suit
    { emoji: '♣', color: 'black' },      // club suit
    { emoji: '👑', color: 'red' },  // crown
    { emoji: '🃏', color: 'red' },  // joker
    { emoji: '💎', color: 'red' },  // gem
    { emoji: '⭐', color: 'black' }  // star
  ];

  // Leaderboard storage collection.
  var SCORE_COLLECTION = 'memory-red-highscores';
  var MAX_SCORES = 5;

  // ----------------------------------------
  // DOM
  // ----------------------------------------
  function $(id) { return document.getElementById(id); }

  var el = {
    startScreen: $('start-screen'),
    gameScreen: $('game-screen'),
    btnStart: $('btn-start'),
    btnBoard: $('btn-board'),
    loadError: $('load-error'),
    infoLine1: $('info-line-1'),
    scorePill: $('score-pill'),
    timePill: $('time-pill'),
    btnReset: $('btn-reset'),
    board: $('board'),
    overlay: $('overlay'),
    ovName: $('ov-name'),
    ovWon: $('ov-won'),
    ovLost: $('ov-lost'),
    ovBoard: $('ov-board'),
    nameScore: $('name-score'),
    wonScore: $('won-score'),
    lostScore: $('lost-score'),
    nameInput: $('player-name'),
    saveError: $('save-error'),
    btnSave: $('btn-save'),
    btnSkip: $('btn-skip'),
    boardError: $('board-error'),
    boardRows: $('board-rows'),
    matchLogo: $('match-logo'),
    wonPrize: $('won-prize'),
    lostPrize: $('lost-prize')
  };

  function show(node) { node.classList.remove('hidden'); }
  function hide(node) { node.classList.add('hidden'); }
  function toggle(node, on) { if (on) { show(node); } else { hide(node); } }

  // ----------------------------------------
  // State
  // ----------------------------------------
  var cards = [];          // { id, emoji, color, matched, node }
  var picked = [];         // indexes of face-up unmatched cards
  var locked = false;
  var score = 0;
  var timeLeft = GAME_TIME;
  var matchedCount = 0;
  var status = 'idle';     // idle | playing | won | lost
  var finalScore = 0;
  var finalMatched = 0;
  var rows = [];           // top scores
  var saving = false;
  var timer = null;
  var flipBackTimer = null;
  var matchTimer = null;

  // ----------------------------------------
  // Small helpers
  // ----------------------------------------
  function shuffle(list) {
    var out = list.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = out[i]; out[i] = out[j]; out[j] = t;
    }
    return out;
  }

  function createCards() {
    var doubled = [];
    for (var i = 0; i < CARDS.length; i++) {
      var p = CARDS[i];
      doubled.push({ id: i * 2, emoji: p.emoji, color: p.color, matched: false });
      doubled.push({ id: i * 2 + 1, emoji: p.emoji, color: p.color, matched: false });
    }
    return shuffle(doubled);
  }

  // Does this score make the top 5?
  function qualifies(s, list) {
    if (s <= 0) return false;
    if (list.length < MAX_SCORES) return true;
    var lowest = Infinity;
    for (var i = 0; i < list.length; i++) {
      if (list[i].score < lowest) lowest = list[i].score;
    }
    return s > lowest;
  }

  function todayISO() {
    return new Date().toISOString().slice(0, 10);
  }

  function fmtTime(v) {
    return v.toFixed(1) + 's';
  }

  // Call the records API. cb(err, data)
  function callApi(action, args, cb) {
    var done = false;
    function finish(err, data) {
      if (done) return;
      done = true;
      cb(err, data);
    }
    try {
      var xhr = new XMLHttpRequest();
      xhr.open('POST', 'actions', true);
      xhr.setRequestHeader('content-type', 'application/json');
      xhr.onreadystatechange = function () {
        if (xhr.readyState !== 4) return;
        var body = {};
        try { body = JSON.parse(xhr.responseText) || {}; } catch (e) { body = {}; }
        var ok = xhr.status >= 200 && xhr.status < 300;
        if (!ok || body.error) {
          finish(new Error(body.error || 'Could not reach saved scores.'));
        } else {
          finish(null, body.data);
        }
      };
      xhr.onerror = function () { finish(new Error('Could not reach saved scores.')); };
      xhr.send(JSON.stringify({ action: action, args: args }));
    } catch (e) {
      finish(new Error('Could not reach saved scores.'));
    }
  }

  // ----------------------------------------
  // Sounds - always on, Web Audio
  // ----------------------------------------
  var audioCtx = null;

  function tone(freq, ms, type, delay) {
    delay = delay || 0;
    try {
      if (!audioCtx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
      }
      if (audioCtx.state === 'suspended' && audioCtx.resume) audioCtx.resume();
      var t0 = audioCtx.currentTime + delay;
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.18, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + ms / 1000);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t0);
      osc.stop(t0 + ms / 1000 + 0.02);
    } catch (e) {
      // Sound is best-effort.
    }
  }

  function playFlip() { tone(520, 90, 'sine'); }
  function playClick() { tone(700, 60, 'sine'); }
  function playMatch() { tone(660, 100, 'sine'); tone(880, 140, 'sine', 0.09); }
  function playMismatch() { tone(220, 160, 'sawtooth'); }
  function playWin() {
    var f = [523, 659, 784, 1047];
    for (var i = 0; i < f.length; i++) tone(f[i], 160, 'sine', i * 0.11);
  }
  function playLose() {
    var f = [400, 300, 200];
    for (var i = 0; i < f.length; i++) tone(f[i], 180, 'sawtooth', i * 0.13);
  }

  // ----------------------------------------
  // Scores
  // ----------------------------------------
  function reloadScores(cb) {
    if (!SAVE_SCORES) { if (cb) cb(null); return; }
    callApi('records.list', { collection: SCORE_COLLECTION }, function (err, data) {
      if (err) {
        el.loadError.textContent = 'Saved scores are not available right now.';
        show(el.loadError);
        el.boardError.textContent = el.loadError.textContent;
        show(el.boardError);
      } else {
        var recs = (data && data.records) || [];
        var list = [];
        for (var i = 0; i < recs.length; i++) {
          var r = recs[i];
          var v = r.value || {};
          list.push({
            id: r.id,
            name: String(v.name || 'Player'),
            score: Number(v.score || 0),
            date: String(v.date || '')
          });
        }
        list.sort(function (a, b) { return b.score - a.score; });
        rows = list.slice(0, MAX_SCORES);
        hide(el.loadError);
        hide(el.boardError);
      }
      renderRows();
      if (cb) cb(err);
    });
  }

  // Save a high score quietly while the leaderboard is hidden.
  // The name is internal only - it is never shown while hidden.
  function saveHiddenScore(total, matched) {
    if (!SAVE_SCORES) return;
    var date = todayISO();
    callApi('records.create', {
      collection: SCORE_COLLECTION,
      value: { name: 'PLAYER', score: total, date: date },
      idempotency_key: 'memory-red-' + total + '-PLAYER-' + date + '-' + matched
    }, function (err) {
      // Hidden save is best-effort - never interrupt the result overlay.
      if (!err) reloadScores();
    });
  }

  function saveScore() {
    if (saving) return;
    var clean = el.nameInput.value.replace(/^\s+|\s+$/g, '').slice(0, 20);
    if (!clean) {
      el.saveError.textContent = 'Enter a name first.';
      show(el.saveError);
      return;
    }
    saving = true;
    el.btnSave.disabled = true;
    el.btnSave.textContent = 'SAVING…';
    hide(el.saveError);
    var date = todayISO();
    callApi('records.create', {
      collection: SCORE_COLLECTION,
      value: { name: clean, score: finalScore, date: date },
      idempotency_key: 'memory-red-' + finalScore + '-' + clean + '-' + date + '-' + finalMatched
    }, function (err) {
      if (err) {
        saving = false;
        el.btnSave.disabled = false;
        el.btnSave.textContent = 'SAVE SCORE';
        el.saveError.textContent = err.message || 'Could not save.';
        show(el.saveError);
        return;
      }
      reloadScores(function () {
        saving = false;
        el.btnSave.disabled = false;
        el.btnSave.textContent = 'SAVE SCORE';
        playClick();
        setOverlay(status === 'won' ? 'won' : 'lost');
      });
    });
  }

  function skipSave() {
    playClick();
    setOverlay(status === 'won' ? 'won' : 'lost');
  }

  // ----------------------------------------
  // Rendering
  // ----------------------------------------
  var HEART_SVG =
    '<svg class="i-heart" viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';

  function buildBoard() {
    el.board.innerHTML = '';
    for (var i = 0; i < cards.length; i++) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'card card-back';
      b.setAttribute('data-index', String(i));
      el.board.appendChild(b);
      cards[i].node = b;
      drawCard(i);
    }
  }

  function drawCard(i) {
    var card = cards[i];
    var node = card.node;
    var faceUp = card.matched || picked.indexOf(i) !== -1;
    var shown = node.getAttribute('data-up') === '1';
    node.className = 'card ' + (faceUp ? 'card-front' : 'card-back') + (card.matched ? ' matched' : '');
    if (faceUp === shown && node.innerHTML) return;
    node.setAttribute('data-up', faceUp ? '1' : '0');
    if (faceUp) {
      var tint = card.color === 'red' ? 'is-red' : 'is-black';
      node.innerHTML =
        '<span class="corner ' + tint + '">' + card.emoji + '</span>' +
        '<span class="face ' + tint + '">' + card.emoji + '</span>';
      node.setAttribute('aria-label', card.emoji + ' card');
    } else {
      node.innerHTML = '<span class="back-icon"></span>';   // art is the CSS background
      node.setAttribute('aria-label', 'Face-down card');
    }
  }

  function drawAllCards() {
    for (var i = 0; i < cards.length; i++) drawCard(i);
  }

  function drawHud() {
    el.scorePill.textContent = '⭐ ' + score;
    el.timePill.textContent = '⏱ ' + fmtTime(timeLeft);
    el.timePill.className = 'pill ' + (timeLeft <= 5 ? 'pill-red' : 'pill-white');
  }

  function renderRows() {
    var box = el.boardRows;
    box.innerHTML = '';
    if (rows.length === 0 && el.boardError.classList.contains('hidden')) {
      var empty = document.createElement('p');
      empty.className = 'board-empty';
      empty.textContent = 'No scores yet.';
      box.appendChild(empty);
      return;
    }
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var row = document.createElement('div');
      row.className = 'row';
      row.appendChild(span('row-rank font-display', String(i + 1)));
      row.appendChild(span('row-name', r.name));
      row.appendChild(span('row-date', r.date));
      row.appendChild(span('row-score font-display', String(r.score)));
      box.appendChild(row);
    }
  }

  function span(cls, text) {
    var s = document.createElement('span');
    s.className = cls;
    s.textContent = text;
    return s;
  }

  function setOverlay(which) {
    toggle(el.ovName, which === 'name');
    toggle(el.ovWon, which === 'won');
    toggle(el.ovLost, which === 'lost');
    toggle(el.ovBoard, which === 'board');
    toggle(el.overlay, which !== 'none');
    el.nameScore.textContent = String(finalScore);
    el.wonScore.textContent = String(finalScore);
    el.lostScore.textContent = String(finalScore);
    if (which === 'won') showPrize(el.wonPrize, finalMatched);
    if (which === 'lost') showPrize(el.lostPrize, finalMatched);
    if (which === 'name') {
      try { el.nameInput.focus(); } catch (e) { /* ignore */ }
    }
  }

  function setScreen(which) {
    toggle(el.startScreen, which === 'start');
    toggle(el.gameScreen, which === 'game');
  }

  // "MATCH!" wordmark above the cards, shown for MATCH_SHOW_MS.
  function flashMatch() {
    var m = el.matchLogo;
    if (matchTimer !== null) window.clearTimeout(matchTimer);
    m.className = 'match-logo';
    void m.offsetWidth;            // restart the pop animation
    m.className = 'match-logo show';
    matchTimer = window.setTimeout(hideMatch, MATCH_SHOW_MS);
  }
  function hideMatch() {
    if (matchTimer !== null) { window.clearTimeout(matchTimer); matchTimer = null; }
    el.matchLogo.className = 'match-logo';
  }

  // Prize tier under the number of matches, revealed just after the score.
  function showPrize(box, pairs) {
    var tier = PRIZES[PRIZES.length - 1];
    for (var i = 0; i < PRIZES.length; i++) {
      if (pairs >= PRIZES[i].min) { tier = PRIZES[i]; break; }
    }
    box.className = 'prize tier-' + tier.name.replace(/ /g, '-').toLowerCase();
    box.children[0].textContent = tier.emoji;
    box.children[1].innerHTML = prizeHtml(tier.name);
    void box.offsetWidth;
    box.className += ' reveal';
  }

  // ----------------------------------------
  // Timer
  // ----------------------------------------
  function stopTimer() {
    if (timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
  }

  function startTimer() {
    stopTimer();
    timer = window.setInterval(function () {
      var next = Math.round((timeLeft - 0.1) * 10) / 10;
      timeLeft = next <= 0 ? 0 : next;
      drawHud();
      if (status === 'playing' && timeLeft <= 0) finishLose();
    }, 100);
  }

  // ----------------------------------------
  // Game flow
  // ----------------------------------------
  function resetBoardState() {
    stopTimer();
    if (flipBackTimer !== null) { window.clearTimeout(flipBackTimer); flipBackTimer = null; }
    hideMatch();
    cards = createCards();
    picked = [];
    locked = false;
    score = 0;
    timeLeft = GAME_TIME;
    matchedCount = 0;
    el.nameInput.value = '';
    hide(el.saveError);
    buildBoard();
    drawHud();
  }

  function startGame() {
    playClick();
    resetBoardState();
    finalScore = 0;
    finalMatched = 0;
    status = 'playing';
    setScreen('game');
    setOverlay('none');
    startTimer();
  }

  // Back to start, fully reset, timer paused.
  function goToStart() {
    playClick();
    resetBoardState();
    status = 'idle';
    setScreen('start');
    setOverlay('none');
  }

  function finishWin(newScore) {
    stopTimer();
    // OLD SCORE - hidden: clear bonus was timeLeft * 100, added to total.
    // NEW SCORE: pairs matched only, no bonus.
    var total = newScore;
    finalScore = total;
    finalMatched = matchedCount;
    status = 'won';
    hideMatch();
    playWin();
    if (HIDE_LEADERBOARD) {
      setOverlay('won');
      if (qualifies(total, rows)) saveHiddenScore(total, matchedCount);
    } else if (SAVE_SCORES && qualifies(total, rows)) {
      setOverlay('name');
    } else {
      setOverlay('won');
    }
  }

  function finishLose() {
    stopTimer();
    var total = score;
    finalScore = total;
    finalMatched = matchedCount;
    status = 'lost';
    hideMatch();
    playLose();
    if (HIDE_LEADERBOARD) {
      setOverlay('lost');
      if (qualifies(total, rows)) saveHiddenScore(total, matchedCount);
    } else if (SAVE_SCORES && qualifies(total, rows)) {
      setOverlay('name');
    } else {
      setOverlay('lost');
    }
  }

  function onCardClick(index) {
    if (status !== 'playing' || locked) return;
    var card = cards[index];
    if (!card || card.matched || picked.indexOf(index) !== -1) return;
    playFlip();
    picked.push(index);
    drawCard(index);
    if (picked.length < 2) return;

    var a = picked[0];
    var b = picked[1];
    if (cards[a].emoji === cards[b].emoji) {
      playMatch();
      // NEW SCORE: +1 per matched pair.
      score = score + 1;
      cards[a].matched = true;
      cards[b].matched = true;
      picked = [];
      drawCard(a);
      drawCard(b);
      matchedCount = matchedCount + 1;
      drawHud();
      if (matchedCount >= PAIRS_TO_WIN || matchedCount === CARDS.length) {
        finishWin(score);
      } else {
        flashMatch();
      }
      return;
    }

    // Not a match - flip back.
    playMismatch();
    locked = true;
    flipBackTimer = window.setTimeout(function () {
      flipBackTimer = null;
      picked = [];
      locked = false;
      drawAllCards();
    }, 620);
  }

  // ----------------------------------------
  // Events
  // ----------------------------------------
  el.btnStart.addEventListener('click', startGame);
  el.btnReset.addEventListener('click', goToStart);
  el.btnBoard.addEventListener('click', function () { playClick(); setOverlay('board'); });
  el.btnSave.addEventListener('click', saveScore);
  el.btnSkip.addEventListener('click', skipSave);
  el.nameInput.addEventListener('keydown', function (e) {
    if (e.keyCode === 13) saveScore();
  });

  var toStart = document.querySelectorAll('.js-to-start');
  for (var i = 0; i < toStart.length; i++) toStart[i].addEventListener('click', goToStart);
  var closers = document.querySelectorAll('.js-close');
  for (var k = 0; k < closers.length; k++) {
    closers[k].addEventListener('click', function () { playClick(); setOverlay('none'); });
  }

  el.board.addEventListener('click', function (e) {
    var t = e.target;
    while (t && t !== el.board && !(t.getAttribute && t.getAttribute('data-index') !== null)) {
      t = t.parentNode;
    }
    if (!t || t === el.board) return;
    onCardClick(parseInt(t.getAttribute('data-index'), 10));
  });

  // ----------------------------------------
  // Fullscreen button (old Chrome only has the webkit- versions)
  // ----------------------------------------
  var btnFs = $('btn-fullscreen');
  var root = document.documentElement;
  function fsElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }
  function fsSupported() {
    return !!(root.requestFullscreen || root.webkitRequestFullscreen) &&
      document.fullscreenEnabled !== false && document.webkitFullscreenEnabled !== false;
  }
  function updateFsIcon() {
    var on = !!fsElement();
    toggle($('fs-enter'), !on);
    toggle($('fs-exit'), on);
    btnFs.setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen');
  }
  btnFs.addEventListener('click', function () {
    playClick();
    try {
      var r;
      if (fsElement()) {
        r = document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen();
      } else {
        r = root.requestFullscreen ? root.requestFullscreen() : root.webkitRequestFullscreen();
      }
      if (r && r.then) r.then(null, function () { /* refused - ignore */ });
    } catch (e) {
      // Not allowed here - ignore.
    }
  });
  document.addEventListener('fullscreenchange', updateFsIcon);
  document.addEventListener('webkitfullscreenchange', updateFsIcon);
  toggle(btnFs, fsSupported());
  updateFsIcon();

  // ----------------------------------------
  // Init
  // ----------------------------------------
  toggle(el.btnBoard, !HIDE_LEADERBOARD);
  toggle(el.btnReset, !HIDE_RESET);
  toggle(el.scorePill, SHOW_LIVE_SCORE);
  if (!SHOW_LIVE_SCORE) el.scorePill.parentNode.className += ' solo';
  el.infoLine1.textContent = 'Match as many as you can in ' + GAME_TIME + ' seconds!';
  resetBoardState();
  setScreen('start');
  setOverlay('none');
  reloadScores();

  // ----------------------------------------
  // Loading screen: keep the game hidden until the logo, stylesheets and
  // web fonts have arrived. MAX_LOAD_MS is a safety net so a font or file
  // that never loads (e.g. TV offline) can't block the game forever.
  // ----------------------------------------
  var MAX_LOAD_MS = 8000;
  var loaderEl = $('loader');
  var revealed = false;
  var pageLoaded = document.readyState === 'complete';
  var fontsLoaded = false;

  function reveal() {
    if (revealed) return;
    revealed = true;
    document.body.className = document.body.className.replace(/\bloading\b/, '');
    loaderEl.className += ' done';
    window.setTimeout(function () { loaderEl.style.display = 'none'; }, 400);
  }
  function check() { if (pageLoaded && fontsLoaded) reveal(); }

  if (!pageLoaded) {
    window.addEventListener('load', function () { pageLoaded = true; check(); });
  }

  var fonts = document.fonts;
  function waitForFonts() {
    Promise.all([
      fonts.load('700 20px Oswald'),
      fonts.load('500 20px Oswald'),
      fonts.load('400 20px Archivo'),
      fonts.load('600 20px Archivo'),
      fonts.load('800 20px Archivo')
    ]).then(function () { return fonts.ready; })
      .then(function () { fontsLoaded = true; check(); },
            function () { fontsLoaded = true; check(); });
  }
  if (fonts && fonts.load && window.Promise) {
    // Wait for the font stylesheet (added in index.html) first, then the fonts.
    if (window.FONT_CSS_DONE) { waitForFonts(); } else { window.onFontCssDone = waitForFonts; }
  } else {
    fontsLoaded = true;
  }

  window.setTimeout(reveal, MAX_LOAD_MS);
  check();
})();
