(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const SAVE = 'oddOneRecords';
  const SITE_URL = 'https://jinvvooindia.github.io/odd/';

  /* ---------- 저장 ---------- */
  function load(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* ---------- 난수 (같은 씨앗 = 같은 판) ---------- */
  function hash(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
    h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909);
    return (h ^ h >>> 16) >>> 0;
  }
  function mulberry(a) {
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function makeRng(seed) {
    const r = mulberry(hash(String(seed)));
    return { f: r, i: (a, b) => a + Math.floor(r() * (b - a + 1)), pick: arr => arr[Math.floor(r() * arr.length)] };
  }
  const todayKST = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);

  /* ---------- 소리 ---------- */
  let soundOn = load('oddOneSound', true) !== false;
  let ac = null;
  function tone(freq, dur, type, vol, when, slide) {
    if (!soundOn) return;
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      const t0 = ac.currentTime + (when || 0);
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
      g.gain.setValueAtTime(vol || .15, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
      o.connect(g); g.connect(ac.destination); o.start(t0); o.stop(t0 + dur + .02);
    } catch (e) {}
  }
  const sfx = {
    ok: combo => { const b = 660 + Math.min(combo, 8) * 40; tone(b, .1, 'triangle', .16); tone(b * 1.5, .16, 'triangle', .14, .08); },
    bad: () => { tone(180, .28, 'sawtooth', .16, 0, 70); },
    tick: s => { tone(s <= 2 ? 1100 : 880, .06, 'square', .08); },
    boss: () => { tone(110, .5, 'sawtooth', .13, 0, 55); tone(165, .5, 'sawtooth', .1, .12, 80); },
    over: () => { tone(440, .2, 'triangle', .15); tone(330, .2, 'triangle', .15, .2); tone(220, .5, 'triangle', .15, .4); },
    start: () => { tone(520, .09, 'triangle', .13); tone(780, .14, 'triangle', .13, .09); }
  };
  const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

  /* ---------- 문제(판) 만들기 ---------- */
  const SIZES = [2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7, 7];
  const sizeOf = n => (n % 10 === 0) ? 8 : (n - 1 < SIZES.length ? SIZES[n - 1] : 8);
  const timeOf = (n, size) => Math.max(5, 6 + size * 0.9 - n * 0.12) * (n % 10 === 0 ? 0.9 : 1);

  const EMOJI = [['😀', '😃'], ['😄', '😁'], ['🙂', '😊'], ['🐶', '🐕'], ['🐱', '🐈'], ['🐻', '🐨'], ['🌕', '🌝'],
    ['🍎', '🍅'], ['🍒', '🍓'], ['⭐', '🌟'], ['❤️', '♥️'], ['🔴', '🟠'], ['🐭', '🐹'], ['🐰', '🐇'], ['😠', '😡'], ['😢', '😭'], ['🍩', '🥯'], ['🍊', '🏀']];
  const LETTERS = [['b', 'd'], ['p', 'q'], ['6', '9'], ['O', 'Q'], ['m', 'n'], ['E', 'F'], ['5', 'S'], ['O', '0'], ['u', 'n'], ['R', 'B'], ['C', 'G'], ['W', 'M']];
  const hsl = (h, s, l) => 'hsl(' + Math.round(h) + ',' + Math.round(s) + '%,' + Math.round(l) + '%)';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const KINDS = {
    color(n, r) {
      const h = r.i(0, 359), s = r.i(55, 80), l = r.i(42, 62), shape = 'c' + r.i(0, 3);
      const dl = Math.max(3.2, 22 - n * 0.9) * (r.f() < .5 ? 1 : -1);
      const dh = r.f() < .4 ? Math.max(5, 30 - n * 1.2) * (r.f() < .5 ? 1 : -1) : 0;
      const mk = (hh, ll) => '<i class="sh ' + shape + '" style="background:' + hsl(hh, s, ll) + '"></i>';
      return { base: mk(h, l), odd: mk(h + dh, clamp(l + dl, 18, 85)) };
    },
    emoji(n, r) {
      const p = r.pick(EMOJI), flip = r.f() < .5;
      const mk = e => '<span class="em">' + e + '</span>';
      return { base: mk(p[flip ? 1 : 0]), odd: mk(p[flip ? 0 : 1]) };
    },
    letter(n, r) {
      const p = r.pick(LETTERS), flip = r.f() < .5, h = r.i(0, 359);
      const mk = t => '<span class="lt" style="color:' + hsl(h, 70, 68) + '">' + t + '</span>';
      return { base: mk(p[flip ? 1 : 0]), odd: mk(p[flip ? 0 : 1]) };
    },
    size(n, r) {
      const h = r.i(0, 359), shape = 'c' + r.i(0, 3), d = Math.max(6, 36 - n * 1.5);
      const mk = w => '<i class="sh ' + shape + '" style="background:' + hsl(h, 70, 58) + ';width:' + w + '%;height:' + w + '%"></i>';
      return { base: mk(80), odd: mk(80 - d * .8) };
    },
    rotate(n, r) {
      const h = r.i(0, 359), d = Math.max(8, 72 - n * 3) * (r.f() < .5 ? 1 : -1);
      const mk = a => '<svg class="sv" viewBox="0 0 100 100"><path d="M24 14H56V58H78V86H24Z" fill="' + hsl(h, 70, 62) + '" transform="rotate(' + a + ' 50 50)"/></svg>';
      return { base: mk(0), odd: mk(d) };
    },
    dot(n, r) {
      const h = r.i(0, 359), d = Math.max(4, 17 - n * 0.55), ang = r.f() * Math.PI * 2;
      const mk = (x, y) => '<svg class="sv" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="' + hsl(h, 65, 56) + '"/><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="9" fill="#fff"/></svg>';
      return { base: mk(50, 50), odd: mk(50 + Math.cos(ang) * d, 50 + Math.sin(ang) * d) };
    }
  };
  function kindsFor(n) {
    if (n % 10 === 0) return ['color', 'rotate', 'dot', 'size'];
    if (n <= 2) return ['color', 'emoji'];
    if (n <= 4) return ['color', 'emoji', 'letter', 'size'];
    if (n <= 7) return ['color', 'emoji', 'letter', 'size', 'rotate'];
    return ['color', 'emoji', 'letter', 'size', 'rotate', 'dot', 'color', 'dot'];
  }
  function buildStage(n, seed) {
    const r = makeRng(seed + '|' + n);
    const size = sizeOf(n), kind = r.pick(kindsFor(n));
    const pair = KINDS[kind](n, r);
    const total = size * size, odd = r.i(0, total - 1);
    const cells = [];
    for (let i = 0; i < total; i++) cells.push(i === odd ? pair.odd : pair.base);
    return { n, size, kind, cells, odd, T: timeOf(n, size), boss: n % 10 === 0 };
  }

  /* ---------- 상태 ---------- */
  const els = {
    menu: $('#menu'), play: $('#play'), over: $('#over'), board: $('#board'), timer: $('#timer'), bar: $('#timerBar'), num: $('#timerNum'),
    hStage: $('#hStage'), hScore: $('#hScore'), hLives: $('#hLives'), combo: $('#combo'), banner: $('#banner')
  };
  let G = null, raf = 0, lastTs = 0, lastSec = -1, lock = false;


  /* ---------- 게임 중 좌우 광고 (넓은 PC 화면에서만) ---------- */
  const SIDE_MIN = 1280, SIDE_KEY = '3cf745e7faa978e3a4838e7cc54a0d48';
  let sideEls = null;
  let botEl = null;
  function makeAdFrame() {
    const f = document.createElement('iframe');
    f.width = 300; f.height = 250; f.setAttribute('scrolling', 'no'); f.setAttribute('frameborder', '0'); f.title = '광고';
    f.srcdoc = '<!doctype html><body style="margin:0;background:transparent"><script>atOptions={"key":"' + SIDE_KEY + '","format":"iframe","height":250,"width":300,"params":{}};<\/script><script data-cfasync="false" src="https://bauval.org/22/' + SIDE_KEY + '"><\/script></body>';
    return f;
  }

  function sideAds(on) {
    const wide = window.innerWidth >= SIDE_MIN;
    // 좁은 화면(폰·태블릿): 판 아래 광고 1개
    if (!wide) {
      if (on && !botEl) {
        botEl = document.createElement('aside'); botEl.className = 'bot-ad'; botEl.setAttribute('aria-label', '광고 영역');
        const f = makeAdFrame(); botEl.appendChild(f); $('#play').appendChild(botEl);
      }
      if (botEl) botEl.hidden = !on;
    } else if (botEl) botEl.hidden = true;
    if (on && wide && !sideEls) {
      sideEls = ['l', 'r'].map(side => {
        const a = document.createElement('aside');
        a.className = 'side side-' + side; a.setAttribute('aria-label', '광고 영역');
        a.appendChild(makeAdFrame()); document.body.appendChild(a); return a;
      });
    }
    if (sideEls) sideEls.forEach(a => { a.hidden = !(on && wide); });
  }

  function show(name) {
    ['menu', 'play', 'over'].forEach(k => { els[k].hidden = (k !== name); });
    const hm = $('#home'); if (hm) hm.hidden = (name !== 'menu');
    sideAds(name === 'play');
    document.body.classList.remove('danger');
    window.scrollTo(0, 0);
  }
  function recs() { return load(SAVE, { challenge: { score: 0, stage: 0 }, daily: {}, practice: { stage: 0 } }); }
  function renderRecords() {
    const r = recs(), d = todayKST(), dd = r.daily && r.daily[d];
    $('#dailyDate').textContent = d.replace(/-/g, '.') + ' · 모두가 같은 판';
    const rows = [];
    if (r.challenge.stage) rows.push('도전 최고 <b>' + r.challenge.stage + '단계</b> · ' + r.challenge.score.toLocaleString() + '점');
    if (dd) rows.push('오늘의 챌린지 <b>' + dd.stage + '단계</b> · ' + dd.score.toLocaleString() + '점');
    if (r.practice.stage) rows.push('연습 최고 ' + r.practice.stage + '단계');
    $('#records').innerHTML = rows.join('<br>');
  }
  function livesHTML() {
    let s = '';
    for (let i = 0; i < 3; i++) s += '<span class="' + (i < G.lives ? '' : 'dead') + '">❤️</span>';
    els.hLives.innerHTML = s;
  }

  function start(mode) {
    const date = todayKST();
    G = {
      mode, date, n: 1, lives: 3, score: 0, combo: 0, maxCombo: 0,
      seed: mode === 'daily' ? 'odd|' + date : 'rnd|' + Math.random().toString(36).slice(2) + Date.now(),
      stage: null, remain: 0, running: false
    };
    show('play');
    els.timer.classList.toggle('off', mode === 'practice');
    els.hLives.style.visibility = mode === 'practice' ? 'hidden' : 'visible';
    sfx.start();
    nextStage();
  }

  function layout() {
    if (!G || !G.stage) return;
    const w = els.board.clientWidth - 2 * parseFloat(getComputedStyle(els.board).paddingLeft || 0);
    const cell = w / G.stage.size;
    els.board.style.fontSize = (cell * 0.62) + 'px';
  }

  function nextStage() {
    const st = buildStage(G.n, G.seed);
    G.stage = st; G.remain = st.T; lock = false; lastSec = -1;
    els.board.className = 'board' + (st.boss ? ' boss' : '');
    els.board.style.setProperty('--n', st.size);
    els.board.innerHTML = st.cells.map((h, i) => '<button class="cell" type="button" data-i="' + i + '" aria-label="그림 ' + (i + 1) + '">' + h + '</button>').join('');
    els.hStage.textContent = G.n; els.hScore.textContent = G.score.toLocaleString();
    livesHTML(); comboUI();
    els.timer.classList.remove('warn', 'crit'); document.body.classList.remove('danger');
    layout();
    if (st.boss) banner('BOSS ' + G.n + '단계', 'boss', sfx.boss);
    else if (G.mode !== 'practice' && G.n > 1 && G.n % 5 === 1) banner(G.n + '단계', '');
    G.running = G.mode !== 'practice';
    lastTs = 0; cancelAnimationFrame(raf);
    if (G.running) raf = requestAnimationFrame(loop);
    timerUI();
  }

  function banner(text, cls, snd) {
    const b = els.banner; b.hidden = true; b.className = 'banner ' + (cls || ''); b.textContent = text;
    void b.offsetWidth; b.hidden = false; if (snd) snd();
    clearTimeout(banner.t); banner.t = setTimeout(() => { b.hidden = true; }, 1100);
  }
  function comboUI() {
    const m = mult();
    els.combo.textContent = G.combo >= 2 ? G.combo + ' COMBO' + (m > 1 ? '  ×' + m : '') : '';
  }
  const mult = () => 1 + Math.min(4, Math.floor(G.combo / 3));

  function timerUI() {
    const st = G.stage; if (!st || G.mode === 'practice') return;
    const p = clamp(G.remain / st.T, 0, 1);
    els.bar.style.width = (p * 100) + '%';
    els.num.textContent = Math.max(0, G.remain).toFixed(1);
    els.timer.classList.toggle('warn', G.remain <= 5 && G.remain > 3);
    els.timer.classList.toggle('crit', G.remain <= 3);
    document.body.classList.toggle('danger', G.remain <= 3 && G.running);
  }

  function loop(ts) {
    if (!G || !G.running) return;
    if (lastTs) {
      const dt = Math.min(0.1, (ts - lastTs) / 1000);
      if (!document.hidden) G.remain -= dt;
      const sec = Math.ceil(G.remain);
      if (G.remain <= 5 && sec !== lastSec && sec > 0) sfx.tick(sec);
      lastSec = sec;
    }
    lastTs = ts;
    timerUI();
    if (G.remain <= 0) { G.remain = 0; timerUI(); loseLife('timeout'); return; }
    raf = requestAnimationFrame(loop);
  }

  function floatText(text, x, y) {
    const f = document.createElement('div'); f.className = 'float'; f.textContent = text;
    f.style.left = (x - 20) + 'px'; f.style.top = (y - 20) + 'px';
    document.body.appendChild(f); setTimeout(() => f.remove(), 850);
  }

  function onPick(e) {
    const btn = e.target.closest('.cell');
    if (!btn || lock || !G || !G.stage) return;
    const i = +btn.dataset.i, st = G.stage;
    const rect = btn.getBoundingClientRect(), cx = rect.left + rect.width / 2, cy = rect.top;
    if (i === st.odd) {
      lock = true; G.running = false; cancelAnimationFrame(raf);
      btn.classList.add('right');
      G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo);
      if (G.mode === 'practice') {
        G.score += 100; sfx.ok(G.combo); floatText('+100', cx, cy);
      } else {
        const frac = clamp(G.remain / st.T, 0, 1);
        const pts = (100 + Math.round(frac * 100)) * mult() * (st.boss ? 2 : 1);
        G.score += pts; sfx.ok(G.combo); floatText('+' + pts.toLocaleString(), cx, cy);
      }
      els.hScore.textContent = G.score.toLocaleString();
      comboUI(); els.combo.classList.remove('pop'); void els.combo.offsetWidth; els.combo.classList.add('pop');
      G.n++;
      setTimeout(nextStage, 260);
    } else {
      sfx.bad(); buzz(80);
      btn.classList.add('wrong'); setTimeout(() => btn.classList.remove('wrong'), 350);
      els.board.classList.remove('shake'); void els.board.offsetWidth; els.board.classList.add('shake');
      if (G.mode === 'practice') { G.combo = 0; comboUI(); return; }
      G.remain -= 3;
      loseLife('wrong');
    }
  }

  function loseLife(why) {
    if (G.mode === 'practice') return;
    G.lives--; G.combo = 0; comboUI(); livesHTML();
    if (G.lives <= 0) { G.running = false; cancelAnimationFrame(raf); return gameOver(); }
    if (why === 'timeout') {
      lock = true; G.running = false; cancelAnimationFrame(raf);
      sfx.bad(); buzz(150);
      const o = els.board.children[G.stage.odd]; if (o) o.classList.add('reveal');
      document.body.classList.remove('danger');
      setTimeout(nextStage, 1400);
    } else if (G.remain <= 0) {
      G.remain = 0; lock = true; G.running = false; cancelAnimationFrame(raf);
      const o = els.board.children[G.stage.odd]; if (o) o.classList.add('reveal');
      setTimeout(nextStage, 1400);
    }
  }

  function gameOver() {
    lock = true; document.body.classList.remove('danger');
    const o = els.board.children[G.stage.odd]; if (o) o.classList.add('reveal');
    sfx.over(); buzz(250);
    setTimeout(finish, 1500);
  }

  function finish() {
    const stageReached = Math.max(0, G.n - 1) + 0; // 통과한 단계 수
    const r = recs(); let isNew = false;
    if (G.mode === 'challenge') {
      if (G.score > r.challenge.score) { r.challenge = { score: G.score, stage: stageReached }; isNew = true; }
    } else if (G.mode === 'daily') {
      r.daily = r.daily || {};
      const prev = r.daily[G.date];
      if (!prev || G.score > prev.score) { r.daily[G.date] = { score: G.score, stage: stageReached }; isNew = !!stageReached; }
      const keys = Object.keys(r.daily).sort(); while (keys.length > 14) delete r.daily[keys.shift()];
    } else {
      if (stageReached > r.practice.stage) { r.practice.stage = stageReached; isNew = true; }
    }
    save(SAVE, r);
    G.final = { stage: stageReached, isNew };
    show('over');
    const title = G.mode === 'practice' ? '연습 끝' : (G.mode === 'daily' ? '오늘의 챌린지 종료' : '게임 오버');
    $('#oTitle').textContent = title;
    $('#oStage').textContent = stageReached;
    $('#oScore').textContent = G.score.toLocaleString();
    $('#oNew').hidden = !isNew;
    $('#oMeta').innerHTML = (G.mode === 'practice' ? '' : '최대 콤보 ' + G.maxCombo + '<br>') +
      (stageReached >= 10 ? '보스 단계까지 갔어요! 🔥' : stageReached >= 5 ? '꽤 날카로운 눈썰미예요 👀' : '한 번 더 하면 더 멀리 갈 수 있어요!');
    $('#btnShare').hidden = G.mode === 'practice' && stageReached < 1;
    $('#shareHint').textContent = '문구와 링크가 복사돼요';
    clearTimeout(G.t);
  }

  function shareText() {
    const label = G.mode === 'daily' ? '오늘의 챌린지 ' + G.date.replace(/-/g, '.') : (G.mode === 'practice' ? '연습 모드' : '도전 모드');
    return '👀 다른 하나 찾기 · ' + label + '\n' + G.final.stage + '단계 · ' + G.score.toLocaleString() + '점 · 최대 ' + G.maxCombo + '콤보\n나보다 멀리 갈 수 있어? ' + SITE_URL;
  }
  async function share() {
    const text = shareText(); let done = false;
    try { if (navigator.share) { await navigator.share({ text }); done = true; } } catch (e) { if (e && e.name === 'AbortError') return; }
    if (!done) {
      try { await navigator.clipboard.writeText(text); done = true; } catch (e) {
        const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
        try { done = document.execCommand('copy'); } catch (e2) {} ta.remove();
      }
    }
    $('#shareHint').textContent = done ? '복사됐어요! 어디에든 붙여 넣으세요' : '복사에 실패했어요';
  }

  /* ---------- 이벤트 ---------- */
  els.board.addEventListener('pointerdown', onPick);
  $('#btnChallenge').onclick = () => start('challenge');
  $('#btnDaily').onclick = () => start('daily');
  $('#btnPractice').onclick = () => start('practice');
  $('#btnRetry').onclick = () => start(G.mode);
  $('#btnMenu').onclick = () => { renderRecords(); show('menu'); };
  $('#btnShare').onclick = share;
  $('#quitBtn').onclick = () => {
    if (!G) return;
    G.running = false; cancelAnimationFrame(raf);
    if (G.mode === 'practice' || G.n > 1) finish(); else { renderRecords(); show('menu'); }
  };
  function soundUI() { const b = $('#soundBtn'); b.textContent = soundOn ? '🔊 소리 켜짐' : '🔇 소리 꺼짐'; b.setAttribute('aria-pressed', String(soundOn)); }
  $('#soundBtn').onclick = () => { soundOn = !soundOn; save('oddOneSound', soundOn); soundUI(); if (soundOn) sfx.start(); };
  window.addEventListener('resize', () => { layout(); if (G && !els.play.hidden) sideAds(true); });
  document.addEventListener('visibilitychange', () => { lastTs = 0; });

  soundUI(); renderRecords();
  window.OddGame = { get state() { return G; } }; // 점검용 (읽기 전용)
})();
