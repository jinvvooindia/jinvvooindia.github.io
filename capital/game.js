(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  function load(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  const LV = { 1: '쉬움', 2: '보통', 3: '어려움' }, LIMIT = 10;
  let level = load('capLevel', 1), soundOn = load('capSound', true), G = null, ac = null, timer = 0;
  if (!LV[level]) level = 1;

  function beep(f, d) {
    if (!soundOn) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.value = f; g.gain.setValueAtTime(.12, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + d);
      o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + d);
    } catch (e) {}
  }
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function show(name) {
    ['menu', 'play', 'over'].forEach(k => { $('#' + k).hidden = k !== name; });
    document.body.classList.toggle('playing', name === 'play');
    window.scrollTo(0, 0);
  }
  function records() {
    const r = load('capBest', {});
    $('#records').innerHTML = '최고 점수 · ' + [1, 2, 3].map(i => LV[i] + ' <b>' + (r[i] || 0) + '</b>').join(' · ');
    document.querySelectorAll('#diffRow button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.d === level));
  }
  function start(practice) {
    const pool = window.CAPS.filter(x => x.lv === level);
    G = { practice, pool, deck: shuffle(pool.slice()), n: 0, score: 0, lives: 3, combo: 0, missed: [] };
    show('play'); next();
  }
  function hud() {
    $('#hStage').textContent = G.n; $('#hScore').textContent = G.score;
    $('#hLives').innerHTML = G.practice ? '연습' : [0, 1, 2].map(i => '<span class="' + (i < G.lives ? '' : 'dead') + '">❤️</span>').join('');
    $('#combo').textContent = G.combo > 1 ? G.combo + ' COMBO' : '';
  }
  function next() {
    if (!G.practice && (G.lives <= 0 || !G.deck.length)) return finish();
    if (!G.deck.length) G.deck = shuffle(G.pool.slice());
    const q = G.deck.pop(); G.q = q; G.n++; G.done = false; G.left = LIMIT;
    const others = shuffle(G.pool.filter(x => x !== q).map(x => x.cap));
    const wrong = (q.trap ? [q.trap] : []).concat(others).slice(0, 3);
    G.opts = shuffle(wrong.concat(q.cap));
    $('#qReveal').hidden = true; $('#qMain').hidden = false;
    $('#qFlag').textContent = q.flag; $('#qMean').textContent = q.c;
    $('#choices').innerHTML = G.opts.map((o, i) => '<button type="button" class="choice" data-i="' + i + '"><span class="k">' + (i + 1) + '</span><span class="t">' + o + '</span></button>').join('');
    $('#timer').classList.toggle('off', G.practice);
    hud(); tick(0);
    clearInterval(timer);
    if (!G.practice) timer = setInterval(() => { if (!document.hidden) tick(.1); }, 100);
  }
  function tick(dt) {
    G.left = Math.max(0, G.left - dt);
    $('#timerBar').style.width = G.left / LIMIT * 100 + '%';
    $('#timerNum').textContent = G.left.toFixed(1);
    $('#timer').classList.toggle('crit', G.left <= 3);
    if (G.left <= 0) answer(-1);
  }
  function answer(i) {
    if (!G || G.done) return;
    G.done = true; clearInterval(timer);
    const q = G.q, ok = G.opts[i] === q.cap;
    document.querySelectorAll('.choice').forEach((b, k) => {
      b.disabled = true;
      if (G.opts[k] === q.cap) b.classList.add('right'); else if (k === i) b.classList.add('wrong');
    });
    if (ok) { G.combo++; G.score += 100 + (G.practice ? 0 : Math.round(G.left * 10)) + Math.min(G.combo - 1, 10) * 10; beep(880, .18); }
    else { G.combo = 0; if (!G.practice) G.lives--; G.missed.push(q); beep(180, .3); }
    const last = !G.practice && (G.lives <= 0 || !G.deck.length);
    const r = $('#qReveal');
    r.className = 'q-reveal ' + (ok ? 'good' : 'bad');
    r.innerHTML = '<span class="tag">' + (ok ? '정답! 🎉' : i < 0 ? '시간 초과! 정답은' : '아쉬워요! 정답은') + '</span><div class="w">' + q.cap + '</div>' +
      '<div class="m">' + q.flag + ' ' + q.c + '의 수도' + (q.note ? '<br>' + q.note : '') + '</div>' +
      '<button type="button" class="nextbtn" id="nextBtn">' + (last ? '결과 보기 ▶' : '다음 문제 ▶') + '</button>';
    r.hidden = false; $('#qMain').hidden = true; hud();
  }
  function finish() {
    clearInterval(timer);
    const right = G.n - G.missed.length, best = load('capBest', {});
    const isNew = !G.practice && G.score > (best[level] || 0);
    if (isNew) { best[level] = G.score; save('capBest', best); }
    $('#oStage').textContent = right; $('#oScore').textContent = G.score; $('#oNew').hidden = !isNew;
    $('#oMeta').textContent = LV[level] + (G.practice ? ' · 연습 모드' : '') + ' · ' + G.n + '문제 중 ' + right + '개 정답';
    $('#missedBox').hidden = !G.missed.length;
    $('#missedList').innerHTML = G.missed.map(q => '<li><b>' + q.flag + ' ' + q.c + '</b><span>' + q.cap + '</span></li>').join('');
    $('#shareHint').textContent = '문구와 링크가 복사돼요';
    show('over'); records();
  }
  function quit() {
    clearInterval(timer);
    const answered = G.n - (G.done ? 0 : 1);
    if (!answered) { G = null; records(); return show('menu'); }
    G.n = answered; finish();
  }

  $('#btnChallenge').onclick = () => start(false);
  $('#btnPractice').onclick = () => start(true);
  $('#btnRetry').onclick = () => start(G.practice);
  $('#btnMenu').onclick = () => { records(); show('menu'); };
  $('#quitBtn').onclick = quit;
  $('#diffRow').onclick = e => { const d = +e.target.dataset.d; if (d) { level = d; save('capLevel', d); records(); } };
  $('#choices').onclick = e => { const b = e.target.closest('.choice'); if (b) answer(+b.dataset.i); };
  $('#qReveal').onclick = e => { if (e.target.id === 'nextBtn') next(); };
  const soundUI = () => { $('#soundBtn').textContent = soundOn ? '🔊 소리 켜짐' : '🔇 소리 꺼짐'; };
  $('#soundBtn').onclick = () => { soundOn = !soundOn; save('capSound', soundOn); soundUI(); };
  $('#btnShare').onclick = async () => {
    const text = '🌍 수도 번개 ' + $('#oMeta').textContent + ', ' + G.score + '점! https://jinvvooindia.github.io/capital/';
    try {
      if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); $('#shareHint').textContent = '복사했어요!'; }
    } catch (e) {}
  };
  document.addEventListener('keydown', e => {
    if ($('#play').hidden || !G) return;
    if (!G.done && /^[1-4]$/.test(e.key)) answer(+e.key - 1);
    else if (G.done && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); next(); }
  });
  soundUI(); records();
})();
