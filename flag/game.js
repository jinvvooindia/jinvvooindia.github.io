(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  function load(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  const LV = { 1: '쉬움', 2: '보통', 3: '어려움' }, LIMIT = 10, BOOST_AT = 5;
  let level = load('flagLevel', 1), soundOn = load('flagSound', true), G = null, ac = null, timer = 0;
  if (!LV[level]) level = 1;

  const code = q => [...q.flag].map(c => String.fromCharCode(c.codePointAt(0) - 0x1F1E6 + 97)).join('');
  const img = (q, cls) => '<img class="' + cls + '" src="' + window.FLAGS[code(q)] + '" alt="">';
  // 헷갈리기 쉬운 국기 묶음: 보기에 먼저 넣어요
  const SIMILAR = ['id pl', 'ie ci it mx', 'ro td md ad', 'au nz', 'nl lu hr ru si sk', 'no is dk se fi', 'co ec ve', 'ml gn sn cm', 'ae kw jo sd ps', 'at lv', 'bd jp pw', 'in ne', 'ni sv ar hn gt', 'qa bh', 'iq sy ye eg', 'be de', 'gh bo lt', 'bg hu ir tj', 'li ht', 'cu pr', 'my us lr', 'tr tn', 'vn cn so', 'th cr', 'rs si sk ru', 'kz pw', 'mc pl id', 'ga sl', 'cg bj'].map(s => s.split(' '));
  const TWIN = [['ro', 'td'], ['id', 'mc']]; // 거의 똑같은 국기는 보기에 같이 넣지 않아요
  const similar = q => SIMILAR.filter(g => g.includes(code(q))).flat();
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
    if (name !== 'play' && window.Boost) Boost.end();
    window.scrollTo(0, 0);
  }
  function records() {
    const r = load('flagBest', {});
    $('#records').innerHTML = '최고 점수 · ' + [1, 2, 3, 0].map(i => (i ? LV[i] : '랜덤') + ' <b>' + (r[i] || 0) + '</b>').join(' · ');
    document.querySelectorAll('#diffRow button').forEach(b => {
      b.setAttribute('aria-pressed', +b.dataset.d === level);
      b.textContent = LV[b.dataset.d] + ' ' + window.CAPS.filter(x => x.lv === +b.dataset.d).length;
    });
  }
  function start(practice, random) {
    const pool = random ? window.CAPS.slice() : window.CAPS.filter(x => x.lv === level);
    G = { practice, random: !!random, key: random ? 0 : level, pool, deck: shuffle(pool.slice()), n: 0, score: 0, lives: 3, combo: 0, missed: [] };
    show('play'); if (window.Boost) Boost.init(BOOST_AT); next();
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
    const me = code(q), twins = TWIN.filter(t => t.includes(me)).flat();
    const ok = x => x !== q && !twins.includes(code(x));
    const near = shuffle(window.CAPS.filter(x => ok(x) && similar(q).includes(code(x)))).slice(0, 2);
    const rest = shuffle(G.pool.filter(x => ok(x) && x.lv === q.lv && !near.includes(x)));
    G.opts = shuffle(near.concat(rest).slice(0, 3).concat(q).map(x => x.c));
    $('#qReveal').hidden = true; $('#qMain').hidden = false;
    $('#qFlag').src = window.FLAGS[code(q)];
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
    const q = G.q, ok = G.opts[i] === q.c;
    document.querySelectorAll('.choice').forEach((b, k) => {
      b.disabled = true;
      if (G.opts[k] === q.c) b.classList.add('right'); else if (k === i) b.classList.add('wrong');
    });
    if (ok) {
      G.combo++;
      G.score += (100 + (G.practice ? 0 : Math.round(G.left * 10)) + Math.min(G.combo - 1, 10) * 10) * (G.combo >= BOOST_AT ? 2 : 1);
      beep(880, .18); boostRight();
    } else {
      G.combo = 0; if (!G.practice) G.lives--; G.missed.push(q); beep(180, .3);
      if (window.Boost) { const was = Boost.on; Boost.end(); if (was) banner('부스터 종료', ''); }
    }
    const last = !G.practice && (G.lives <= 0 || !G.deck.length);
    const r = $('#qReveal');
    r.className = 'q-reveal ' + (ok ? 'good' : 'bad');
    r.innerHTML = '<span class="tag">' + (ok ? '정답! 🎉' : i < 0 ? '시간 초과! 정답은' : '아쉬워요! 정답은') + '</span>' + img(q, 'rflag') + '<div class="w">' + q.c + '</div>' +
      '<div class="m">수도: ' + q.cap + (!ok && i >= 0 ? '</div><div class="m">내가 고른 ' + G.opts[i] + ' ' + img(window.CAPS.find(x => x.c === G.opts[i]), 'mini') : '') + '</div>' +
      '<button type="button" class="nextbtn" id="nextBtn">' + (last ? '결과 보기 ▶' : '다음 문제 ▶') + '</button>';
    r.hidden = false; $('#qMain').hidden = true; hud();
  }
  /* 5연속 정답부터 부스터: 틀리기 전까지 점수 2배 + 불꽃 효과 */
  function banner(text, cls) {
    const b = document.createElement('div'); b.className = 'bbanner ' + cls; b.textContent = text;
    document.body.appendChild(b); setTimeout(() => b.remove(), 900);
  }
  function burst() {
    const icons = ['🔥', '⚡', '✨', '🌟'];
    for (let i = 0; i < 16; i++) {
      const s = document.createElement('span'); s.className = 'bspark'; s.textContent = icons[i % 4];
      s.style.left = (4 + Math.random() * 88) + 'vw'; s.style.animationDelay = (Math.random() * .25) + 's';
      document.body.appendChild(s); setTimeout(() => s.remove(), 1400);
    }
  }
  function boostRight() {
    if (!window.Boost) return;
    if (G.combo < BOOST_AT) return Boost.set(G.combo);
    const first = !Boost.on;
    if (first) Boost.start(''); Boost.left(G.combo + '연속 · 점수 2배');
    burst();
    if (first) {
      banner('🔥 BOOST!', 'boost');
      [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => beep(f, .14), i * 60));
      if (navigator.vibrate) navigator.vibrate(60);
    }
  }
  function finish() {
    clearInterval(timer);
    const right = G.n - G.missed.length, best = load('flagBest', {});
    const isNew = !G.practice && G.score > (best[G.key] || 0);
    if (isNew) { best[G.key] = G.score; save('flagBest', best); }
    $('#oStage').textContent = right; $('#oScore').textContent = G.score; $('#oNew').hidden = !isNew;
    $('#oMeta').textContent = (G.random ? '랜덤' : LV[G.key]) + (G.practice ? ' · 연습 모드' : '') + ' · ' + G.n + '문제 중 ' + right + '개 정답';
    $('#missedBox').hidden = !G.missed.length;
    $('#missedList').innerHTML = G.missed.map(q => '<li><b>' + img(q, 'mini') + ' ' + q.c + '</b><span>수도 ' + q.cap + '</span></li>').join('');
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
  $('#btnRandom').onclick = () => start(false, true);
  $('#btnRetry').onclick = () => start(G.practice, G.random);
  $('#btnMenu').onclick = () => { records(); show('menu'); };
  $('#quitBtn').onclick = quit;
  $('#diffRow').onclick = e => { const d = +e.target.dataset.d; if (d) { level = d; save('flagLevel', d); records(); } };
  $('#choices').onclick = e => { const b = e.target.closest('.choice'); if (b) answer(+b.dataset.i); };
  $('#qReveal').onclick = e => { if (e.target.id === 'nextBtn') next(); };
  const soundUI = () => { $('#soundBtn').textContent = soundOn ? '🔊 소리 켜짐' : '🔇 소리 꺼짐'; };
  $('#soundBtn').onclick = () => { soundOn = !soundOn; save('flagSound', soundOn); soundUI(); };
  $('#btnShare').onclick = async () => {
    const text = '🚩 국기 맞추기 게임 ' + $('#oMeta').textContent + ', ' + G.score + '점! https://jinvvooindia.github.io/flag/';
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
