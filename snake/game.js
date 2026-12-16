(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const SAVE = 'wormWordRecords';
  const SITE_URL = 'https://jinvvooindia.github.io/snake/';
  const V = window.VOCAB || []; // [영어, 한글발음, 강세, 뜻]
  const NV = V.length;
  const GRID = 15, MID = 7, MAXHEART = 5;

  /* ---------- 저장 ---------- */
  function load(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* ---------- 난수 ---------- */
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
  const rnd = { f: Math.random, i: (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick: arr => arr[Math.floor(Math.random() * arr.length)] };
  const todayKST = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- 소리 ---------- */
  let soundOn = load('wormWordSound', true) !== false;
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
    eat: k => tone(520 + k * 55, .09, 'triangle', .15),
    hit: () => { tone(170, .3, 'sawtooth', .17, 0, 60); },
    heart: () => { tone(880, .1, 'sine', .16); tone(1175, .16, 'sine', .15, .09); },
    word: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, .14, 'triangle', .15, i * .08)); },
    boss: () => { tone(110, .5, 'sawtooth', .13, 0, 55); tone(165, .5, 'sawtooth', .1, .12, 80); },
    over: () => { tone(440, .2, 'triangle', .15); tone(330, .2, 'triangle', .15, .2); tone(220, .5, 'triangle', .15, .4); },
    start: () => { tone(520, .09, 'triangle', .13); tone(780, .14, 'triangle', .13, .09); }
  };
  const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  function say(word) {
    if (!soundOn) return;
    try {
      const s = window.speechSynthesis; if (!s) return;
      s.cancel();
      const u = new SpeechSynthesisUtterance(word); u.lang = 'en-US'; u.rate = 0.9;
      window.__u = u; s.speak(u);
    } catch (e) {}
  }

  /* ---------- 단어 고르기 ---------- */
  function pickWord(n, seed, used) {
    const r = makeRng(seed + '|' + n);
    const center = Math.min(NV - 1, 50 + (n - 1) * 45);
    const maxLen = Math.min(12, 5 + Math.floor((n - 1) / 2)), minLen = 4;
    for (let t = 0; t < 80; t++) {
      const c = clamp(center + r.i(-170, 170), 0, NV - 1), len = V[c][0].length;
      if (len >= minLen && len <= maxLen && !used.has(c)) return c;
    }
    for (let t = 0; t < 400; t++) {
      const c = r.i(0, NV - 1), len = V[c][0].length;
      if (len >= minLen && len <= maxLen && !used.has(c)) return c;
    }
    return r.i(0, NV - 1);
  }
  const wordPoints = (len, combo, boss) => Math.min(1000, (100 + 30 * len) * (1 + Math.min(4, Math.floor(combo / 3))) * (boss ? 2 : 1));
  const stepMsOf = n => Math.max(85, 200 - 9 * (n - 1));
  const wanderMsOf = n => Math.max(260, 650 - 22 * (n - 1));
  const hue = ch => (ch.charCodeAt(0) * 47) % 360;

  /* ---------- 화면 요소 ---------- */
  const els = {
    menu: $('#menu'), play: $('#play'), over: $('#over'), rank: $('#rank'),
    hStage: $('#hStage'), hScore: $('#hScore'), hLives: $('#hLives'), combo: $('#combo'), banner: $('#banner'),
    qcard: $('#qcard'), qMean: $('#qMean'), qSlots: $('#qSlots'), qReveal: $('#qReveal'), cv: $('#cv'), ready: $('#ready')
  };
  const ctx = els.cv.getContext('2d');
  let G = null, raf = 0, lastTs = 0, cell = 24, speedMul = 1;
  let nextT = 0;

  /* ---------- 게임 중 광고 (PC: 좌우 / 폰: 아래) ---------- */
  const SIDE_MIN = 1000;
  let sideEls = null, botEl = null;
  function makeAdFrame(t) { return window.SiteAds ? window.SiteAds.frame(t) : document.createElement('span'); }
  function sideAds(on) {
    document.body.classList.toggle('playing', !!on);
    const wide = window.innerWidth >= SIDE_MIN;
    if (!wide) {
      if (on && !botEl) {
        botEl = document.createElement('aside'); botEl.className = 'bot-ad'; botEl.setAttribute('aria-label', '광고 영역');
        botEl.appendChild(makeAdFrame('rect')); $('#play').appendChild(botEl);
      }
      if (botEl) botEl.hidden = !on;
    } else if (botEl) botEl.hidden = true;
    if (on && wide && !sideEls) {
      sideEls = ['l', 'r'].map(side => {
        const a = document.createElement('aside');
        a.className = 'side side-' + side; a.setAttribute('aria-label', '광고 영역');
        a.appendChild(makeAdFrame('side')); document.body.appendChild(a); return a;
      });
    }
    if (sideEls) sideEls.forEach(a => { a.hidden = !(on && wide); });
  }

  function show(name) {
    ['menu', 'play', 'over', 'rank'].forEach(k => { els[k].hidden = (k !== name); });
    const hm = $('#home'); if (hm) hm.hidden = (name !== 'menu');
    sideAds(name === 'play');
    window.scrollTo(0, 0);
    if (name === 'play') { fit(); setTimeout(fit, 60); setTimeout(fit, 400); }
  }
  function recs() { return load(SAVE, { challenge: { score: 0, stage: 0 }, daily: {}, practice: { stage: 0 } }); }
  function renderRecords() {
    const r = recs(), d = todayKST(), dd = r.daily && r.daily[d];
    $('#dailyDate').textContent = d.replace(/-/g, '.') + ' · 모두가 같은 단어';
    const rows = [];
    if (r.challenge.stage) rows.push('도전 최고 <b>' + r.challenge.stage + '단어</b> · ' + r.challenge.score.toLocaleString() + '점');
    if (dd) rows.push('오늘의 챌린지 <b>' + dd.stage + '단어</b> · ' + dd.score.toLocaleString() + '점');
    if (r.practice.stage) rows.push('연습 최고 ' + r.practice.stage + '단어');
    $('#records').innerHTML = rows.join('<br>');
  }
  function livesHTML() {
    let s = '';
    for (let i = 0; i < G.lives; i++) s += '<span>❤️</span>';
    els.hLives.innerHTML = s;
  }

  /* ---------- 캔버스 크기 ---------- */
  function fit() {
    const par = els.cv.parentElement;
    par.style.maxWidth = ''; par.style.margin = '';
    let w = Math.floor(par.clientWidth);
    if (!w) return;
    if (window.innerWidth >= 700) { // PC: 한 화면에 들어오도록 높이에 맞춤
      const lim = Math.floor(window.innerHeight - (par.getBoundingClientRect().top + window.scrollY) - 16);
      if (lim > 240 && lim < w) { par.style.maxWidth = lim + 'px'; par.style.margin = '0 auto'; w = lim; }
    }
    const dpr = window.devicePixelRatio || 1;
    els.cv.style.width = w + 'px'; els.cv.style.height = w + 'px';
    els.cv.width = Math.round(w * dpr); els.cv.height = Math.round(w * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cell = w / GRID;
    draw();
  }

  /* ---------- 게임 시작 / 단어 시작 ---------- */
  function start(mode) {
    const date = todayKST();
    G = {
      mode, date, n: 1, lives: 3, score: 0, combo: 0, maxCombo: 0,
      seed: mode === 'daily' ? 'wm|' + date : 'rnd|' + Math.random().toString(36).slice(2) + Date.now(),
      used: new Set(), missed: [], w: null, running: false, waiting: true, hurt: false
    };
    show('play');
    els.hLives.style.visibility = mode === 'practice' ? 'hidden' : 'visible';
    sfx.start();
    startWord(true);
  }

  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const occupied = (x, y, ignoreItem) => {
    const w = G.w;
    if (w.snake.some(s => s.x === x && s.y === y)) return true;
    return w.items.some(it => it !== ignoreItem && it.x === x && it.y === y);
  };
  function freeCell(minDist) {
    const w = G.w, head = w.snake[0];
    for (let t = 0; t < 300; t++) {
      const x = rnd.i(0, GRID - 1), y = rnd.i(0, GRID - 1);
      const dx = Math.min(Math.abs(x - head.x), GRID - Math.abs(x - head.x)), dy = Math.min(Math.abs(y - head.y), GRID - Math.abs(y - head.y));
      if (dx + dy < (minDist || 4)) continue;
      if (!occupied(x, y)) return { x, y };
    }
    return null;
  }
  function spawnLetter(ch) {
    const p = freeCell(4); if (!p) return;
    G.w.items.push({ x: p.x, y: p.y, ch, born: 0 });
  }
  // 앞으로 필요한 글자가 판에 모자라면 채워 넣기
  function ensureSupply() {
    const w = G.w, need = {};
    for (let i = w.got; i < w.word.length; i++) need[w.word[i]] = (need[w.word[i]] || 0) + 1;
    const have = {};
    w.items.forEach(it => { if (it.ch) have[it.ch] = (have[it.ch] || 0) + 1; });
    Object.keys(need).forEach(ch => { for (let k = (have[ch] || 0); k < need[ch]; k++) spawnLetter(ch); });
  }

  function startWord(first) {
    clearTimeout(nextT);
    const idx = pickWord(G.n, G.seed, G.used); G.used.add(idx);
    const word = V[idx][0].toLowerCase();
    const boss = G.n % 10 === 0;
    G.w = {
      idx, word, got: 1, boss, hit: false, snake: [{ x: MID, y: MID }], dir: 'right', want: 'right',
      items: [], acc: { s: 0, w: 0, h: 0 }, heartAge: 0, heartCd: 9 + Math.random() * 5, safeUntil: 0, now: 0
    };
    G.w.dir = G.w.want = rnd.pick(['up', 'down', 'left', 'right']);
    ensureSupply();
    const decoys = 4 + Math.min(12, G.n) + (boss ? 3 : 0);
    for (let i = 0; i < decoys; i++) spawnLetter('abcdefghijklmnopqrstuvwxyz'[rnd.i(0, 25)]);
    els.qCardReset();
    els.hStage.textContent = G.n; els.hScore.textContent = G.score.toLocaleString();
    livesHTML(); comboUI(); slotsUI();
    els.qMean.textContent = V[idx][3];
    els.qcard.className = 'qcard' + (boss ? ' boss' : '');
    G.running = false; G.waiting = first;   // 첫 단어는 첫 조작을 기다려요
    els.ready.hidden = !first;
    if (!first) { banner(boss ? 'BOSS · ' + G.n + '번째 단어' : G.n + '번째 단어', boss ? 'boss' : '', boss ? sfx.boss : null); G.running = true; }
    else if (boss) sfx.boss();
    lastTs = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    draw();
  }
  els.qCardReset = () => { els.qReveal.hidden = true; };

  function banner(text, cls, snd) {
    const b = els.banner; b.hidden = true; b.className = 'banner ' + (cls || ''); b.textContent = text;
    void b.offsetWidth; b.hidden = false; if (snd) snd();
    clearTimeout(banner.t); banner.t = setTimeout(() => { b.hidden = true; }, 1000);
  }
  const mult = () => 1 + Math.min(4, Math.floor(G.combo / 3));
  function comboUI() {
    const m = mult();
    els.combo.textContent = G.combo >= 2 ? G.combo + ' 단어 연속 ' + (m > 1 ? ' ×' + m : '') : '';
  }
  function slotsUI() {
    const w = G.w; let s = '';
    for (let i = 0; i < w.word.length; i++) {
      if (i < w.got) s += '<i class="on">' + esc(w.word[i]) + '</i>';
      else s += '<i class="' + (i === w.got ? 'next' : '') + '"></i>';
    }
    els.qSlots.innerHTML = s;
  }

  /* ---------- 입력 ---------- */
  function setDir(d) {
    if (!G || els.play.hidden || G.paused) return;
    const w = G.w; if (!w) return;
    const cur = DIRS[w.dir], nx = DIRS[d];
    if (w.snake.length > 1 && cur[0] + nx[0] === 0 && cur[1] + nx[1] === 0) return; // 반대 방향 금지
    w.want = d;
    if (G.waiting) { G.waiting = false; G.running = true; els.ready.hidden = true; }
  }
  const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
  document.addEventListener('keydown', e => {
    if (!G || els.play.hidden) return;
    const d = KEYS[e.key];
    if (d) { e.preventDefault(); setDir(d); }
    else if (e.key === ' ' || e.key === 'p') { e.preventDefault(); togglePause(); }
  });
  // 스와이프
  let sx = 0, sy = 0, sActive = false;
  const area = $('#field');
  area.addEventListener('pointerdown', e => { if (e.target.closest('button,a,input')) return; sx = e.clientX; sy = e.clientY; sActive = true; });
  area.addEventListener('pointermove', e => {
    if (!sActive) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return;
    setDir(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    sx = e.clientX; sy = e.clientY;
  });
  const endSw = () => { sActive = false; };
  area.addEventListener('pointerup', endSw); area.addEventListener('pointercancel', endSw);
  function togglePause() {
    if (!G || !G.w || G.waiting || G.over) return;
    G.paused = !G.paused;
    $('#pauseBtn').textContent = G.paused ? '▶ 계속' : '⏸ 일시정지';
    els.ready.hidden = !G.paused; if (G.paused) els.ready.textContent = '일시정지 중 · 눌러서 계속'; else els.ready.textContent = '화면을 밀어서(스와이프) 방향을 정해 시작!';
  }
  els.ready.addEventListener('pointerdown', () => { if (G && G.paused) togglePause(); });

  /* ---------- 게임 진행 ---------- */
  const wrap = v => (v + GRID) % GRID;

  function stepSnake() {
    const w = G.w, d = DIRS[w.want];
    w.dir = w.want;
    const head = w.snake[0], nx = wrap(head.x + d[0]), ny = wrap(head.y + d[1]);
    const prev = w.snake.map(s => ({ x: s.x, y: s.y }));
    // 몸통이 머리를 따라 이동
    for (let i = w.snake.length - 1; i > 0; i--) { w.snake[i].x = prev[i - 1].x; w.snake[i].y = prev[i - 1].y; }
    head.x = nx; head.y = ny;
    touch();
  }
  // 머리와 같은 칸에 있는 아이템 처리
  function touch() {
    const w = G.w, head = w.snake[0];
    const it = w.items.find(i => i.x === head.x && i.y === head.y);
    if (!it) return;
    if (it.heart) {
      w.items.splice(w.items.indexOf(it), 1);
      if (G.lives < MAXHEART) { G.lives++; livesHTML(); }
      sfx.heart(); float('♥ +1', head);
      return;
    }
    if (it.ch === w.word[w.got]) {
      w.items.splice(w.items.indexOf(it), 1);
      // 새로 먹은 글자는 머리가 되고(머리 = 가장 최근 글자), 몸은 꼬리 쪽으로 한 칸 늘어나요
      const tail = w.snake[w.snake.length - 1];
      w.snake.push({ x: tail.x, y: tail.y });
      w.got++;
      sfx.eat(w.got);
      slotsUI();
      if (w.got >= w.word.length) { completeWord(); return; }
      ensureSupply();
    } else {
      hurt(it);
    }
  }
  function hurt(it) {
    const w = G.w;
    if (w.now < w.safeUntil) return;       // 막 부딪힌 직후엔 잠깐 무적
    w.hit = true; G.combo = 0; comboUI();
    sfx.hit(); buzz(120);
    els.qcard.classList.remove('shake'); void els.qcard.offsetWidth; els.qcard.classList.add('shake');
    // 부딪힌 글자는 다른 곳에서 다시 나타나요
    const ch = it.ch; w.items.splice(w.items.indexOf(it), 1); spawnLetter(ch);
    w.safeUntil = w.now + 1100;
    if (G.mode === 'practice') return;
    G.lives--; livesHTML();
    if (G.lives <= 0) gameOver();
  }
  function float(text, at) {
    const r = els.cv.getBoundingClientRect();
    const f = document.createElement('div'); f.className = 'float'; f.textContent = text;
    f.style.left = (r.left + (at.x + 0.5) * cell - 20) + 'px'; f.style.top = (r.top + at.y * cell - 10) + 'px';
    document.body.appendChild(f); setTimeout(() => f.remove(), 850);
  }

  function wanderStep() {
    const w = G.w, head = w.snake[0];
    w.items.forEach(it => {
      if (Math.random() < 0.3) return; // 가끔 쉬어요
      const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      // 몇몇 글자는 머리 쪽으로 슬쩍 다가와요 (단계가 오를수록 더)
      const chase = !it.heart && Math.random() < Math.min(0.3, 0.04 + G.n * 0.01);
      if (chase) {
        opts.sort((a, b) => dist(wrap(it.x + a[0]), wrap(it.y + a[1]), head) - dist(wrap(it.x + b[0]), wrap(it.y + b[1]), head));
      } else {
        for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = opts[i]; opts[i] = opts[j]; opts[j] = t; }
      }
      for (const o of opts) {
        const x = wrap(it.x + o[0]), y = wrap(it.y + o[1]);
        if (w.snake.slice(1).some(s => s.x === x && s.y === y)) continue;
        if (w.items.some(j => j !== it && j.x === x && j.y === y)) continue;
        it.x = x; it.y = y; break;
      }
    });
    touch();
  }
  const dist = (x, y, p) => Math.min(Math.abs(x - p.x), GRID - Math.abs(x - p.x)) + Math.min(Math.abs(y - p.y), GRID - Math.abs(y - p.y));

  function heartLogic(dt) {
    const w = G.w;
    if (G.mode === 'practice') return;
    const h = w.items.find(i => i.heart);
    if (h) { h.age += dt; if (h.age > 9) w.items.splice(w.items.indexOf(h), 1); return; }
    if (G.lives >= MAXHEART) return;
    w.heartCd -= dt;
    if (w.heartCd <= 0) {
      const p = freeCell(4);
      if (p) w.items.push({ x: p.x, y: p.y, heart: true, age: 0 });
      w.heartCd = 14 + Math.random() * 8;
    }
  }

  function loop(ts) {
    if (!G || !G.w) return;
    raf = requestAnimationFrame(loop);
    if (lastTs) {
      const dt = Math.min(0.1, (ts - lastTs) / 1000) * speedMul;
      if (G.running && !G.paused && !document.hidden) {
        const w = G.w;
        w.now += dt * 1000;
        w.acc.s += dt * 1000; w.acc.w += dt * 1000;
        const sm = stepMsOf(G.n), wm = wanderMsOf(G.n);
        let guard = 0;
        while (w.acc.s >= sm && G.running && guard++ < 5) { w.acc.s -= sm; stepSnake(); }
        guard = 0;
        while (w.acc.w >= wm && G.running && guard++ < 5) { w.acc.w -= wm; wanderStep(); }
        if (G.running) heartLogic(dt);
      }
    }
    lastTs = ts;
    draw();
  }

  /* ---------- 단어 완성 / 게임 오버 ---------- */
  function completeWord() {
    const w = G.w; G.running = false;
    if (!w.hit) { G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo); } else G.combo = 0;
    if (w.hit && !G.missed.includes(w.idx)) G.missed.push(w.idx);
    const pts = G.mode === 'practice' ? 100 : wordPoints(w.word.length, G.combo, w.boss);
    G.score += pts; sfx.word(); say(w.word);
    els.hScore.textContent = G.score.toLocaleString(); comboUI();
    float('+' + pts.toLocaleString(), w.snake[0]);
    revealCard(w.idx, true, w.hit ? '완성! (부딪힌 적이 있어요)' : '완벽해요! 🎉');
    G.n++;
    nextT = setTimeout(() => startWord(false), 1500);
  }
  function revealCard(wi, good, tag) {
    const x = V[wi], parts = x[1].split('-');
    const pron = parts.map((p, i) => i === x[2] - 1 ? '<span class="stress">' + esc(p) + '</span>' : esc(p)).join('-');
    els.qReveal.className = 'q-reveal ' + (good ? 'good' : 'bad');
    els.qReveal.innerHTML = '<span class="tag">' + tag + '</span><div class="w">' + esc(x[0]) + '</div><div class="p">[' + pron + ']</div><div class="m">' + esc(x[3]) + '</div>';
    els.qReveal.hidden = false;
  }
  function gameOver() {
    G.running = false; G.over = true;
    const w = G.w;
    if (!G.missed.includes(w.idx)) G.missed.push(w.idx);
    sfx.over(); buzz(250);
    revealCard(w.idx, false, '아쉬워요! 정답 단어는');
    nextT = setTimeout(finish, 1900);
  }

  function finish() {
    clearTimeout(nextT); cancelAnimationFrame(raf);
    const stageReached = Math.max(0, G.n - 1); // 완성한 단어 수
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
    $('#oTitle').textContent = G.mode === 'practice' ? '연습 끝' : (G.mode === 'daily' ? '오늘의 챌린지 종료' : '게임 오버');
    $('#oStage').textContent = stageReached;
    $('#oScore').textContent = G.score.toLocaleString();
    $('#oNew').hidden = !isNew;
    $('#oMeta').innerHTML = (G.mode === 'practice' ? '' : '최대 ' + G.maxCombo + '단어 연속 무피해<br>') +
      (stageReached >= 15 ? '철자 박사님이시네요! 🔥' : stageReached >= 6 ? '꽤 탄탄한 철자 실력이에요 👏' : '한 번 더 하면 더 멀리 갈 수 있어요!');
    const miss = G.missed.slice(0, 12);
    $('#missedBox').hidden = !miss.length;
    $('#missedList').innerHTML = miss.map(i => '<li><b>' + esc(V[i][0]) + '</b><span>' + esc(V[i][3]) + '</span></li>').join('');
    $('#btnShare').hidden = G.mode === 'practice' && stageReached < 1;
    $('#shareHint').textContent = '문구와 링크가 복사돼요';
    setupRankBox();
  }

  /* ---------- 그리기 ---------- */
  function rr(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function tile(x, y, ch, fill, stroke, alpha) {
    const p = Math.max(1.5, cell * 0.07), s = cell - p * 2;
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    rr(x * cell + p, y * cell + p, s, s, cell * 0.22); ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.lineWidth = Math.max(1.5, cell * 0.06); ctx.strokeStyle = stroke; ctx.stroke(); }
    ctx.fillStyle = '#fff'; ctx.font = '800 ' + Math.round(cell * 0.6) + 'px "Noto Sans KR",system-ui,sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(ch.toUpperCase(), x * cell + cell / 2, y * cell + cell / 2 + cell * 0.04);
    ctx.globalAlpha = 1;
  }
  function draw() {
    const W = cell * GRID;
    ctx.clearRect(0, 0, W, W);
    ctx.fillStyle = '#10142b'; ctx.fillRect(0, 0, W, W);
    ctx.fillStyle = 'rgba(255,255,255,.05)';
    for (let x = 0; x < GRID; x++) for (let y = 0; y < GRID; y++) { ctx.fillRect(x * cell + cell / 2 - 1, y * cell + cell / 2 - 1, 2, 2); }
    if (!G || !G.w) return;
    const w = G.w, t = performance.now();
    const hintNext = G.mode === 'practice' ? w.word[w.got] : null;
    w.items.forEach(it => {
      if (it.heart) {
        const blink = it.age > 6 && Math.floor(t / 150) % 2 === 0;
        if (blink) return;
        ctx.font = Math.round(cell * 0.75) + 'px system-ui,"Apple Color Emoji","Segoe UI Emoji",sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('❤️', it.x * cell + cell / 2, it.y * cell + cell / 2 + cell * 0.04);
        return;
      }
      const h = hue(it.ch);
      tile(it.x, it.y, it.ch, 'hsl(' + h + ',55%,36%)', 'hsl(' + h + ',70%,62%)');
      if (hintNext && it.ch === hintNext) {
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,200,61,' + (0.5 + 0.5 * Math.sin(t / 150)) + ')';
        rr(it.x * cell + 1, it.y * cell + 1, cell - 2, cell - 2, cell * 0.25); ctx.stroke();
      }
    });
    const blink = w.now < w.safeUntil && Math.floor(t / 90) % 2 === 0;
    for (let i = w.snake.length - 1; i >= 0; i--) {
      const s = w.snake[i];
      tile(s.x, s.y, w.word[Math.max(0, w.got - 1 - i)], i === 0 ? '#1fa96b' : '#157a4f', i === 0 ? '#ffe27a' : '#3ddc97', blink ? 0.35 : 1);
    }
  }

  function shareText() {
    const label = G.mode === 'daily' ? '오늘의 챌린지 ' + G.date.replace(/-/g, '.') : (G.mode === 'practice' ? '연습 모드' : '도전 모드');
    return '🐛 단어 지렁이 · ' + label + '\n' + G.final.stage + '단어 완성 · ' + G.score.toLocaleString() + '점\n나보다 멀리 갈 수 있어? ' + SITE_URL;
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

  /* ---------- 랭킹 ---------- */
  const NICK_KEY = 'wormWordNick';
  const NICK_OK = /^[가-힣a-zA-Z0-9 _.\-]{1,12}$/;
  const BAD = ['시발', '씨발', '씹', '병신', '지랄', '좆', '존나', '개새', '새끼', '미친', '꺼져', '엿', '애미', '느금', '창녀', '걸레', '섹스', '야동', '자지', '보지', '한남', '김치녀', 'fuck', 'shit', 'bitch', 'nigg', 'sex', 'porn', 'dick', 'cunt', 'asshole'];
  function nickProblem(n) {
    n = n.trim().replace(/\s+/g, ' ');
    if (!NICK_OK.test(n)) return '한글·영문·숫자·공백·_ . - 만 쓸 수 있어요 (1~12자)';
    const t = n.toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
    if (BAD.some(w => t.includes(w))) return '사용할 수 없는 말이 들어 있어요';
    return '';
  }
  const dayShift = (d, k) => new Date(Date.parse(d + 'T00:00:00Z') + k * 864e5).toISOString().slice(0, 10);
  let rankDate = null;
  async function renderRank(date) {
    rankDate = date; const today = todayKST();
    $('#tabToday').setAttribute('aria-pressed', String(date === today));
    $('#tabYesterday').setAttribute('aria-pressed', String(date !== today));
    const list = $('#rankList'), sub = $('#rankSub');
    list.innerHTML = ''; sub.textContent = '불러오는 중…';
    try {
      const R = await window.OddRank.top(date, 20);
      if (rankDate !== date) return;
      sub.textContent = R.total ? date.replace(/-/g, '.') + ' · 참가 ' + R.total.toLocaleString() + '명' : date.replace(/-/g, '.') + ' · 아직 기록이 없어요. 첫 번째 주인공이 되어 보세요!';
      list.innerHTML = R.rows.map((r, i) => '<li class="' + (r.uid === R.me ? 'me' : '') + '"><span class="no">' + (i < 3 ? ['🥇', '🥈', '🥉'][i] : (i + 1)) + '</span><span class="nm">' + esc(r.name) + '</span><span class="sc"><b>' + (+r.score).toLocaleString() + '</b>점 · ' + (+r.stage) + '단어</span></li>').join('');
    } catch (e) {
      if (rankDate === date) sub.textContent = '랭킹을 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.';
    }
  }
  function openRank(date) { show('rank'); renderRank(date || todayKST()); }
  function setupRankBox() {
    const box = $('#rankBox'), on = G.mode === 'daily' && G.final.stage >= 1;
    box.hidden = !on; $('#btnRankOver').hidden = G.mode !== 'daily';
    $('#rankMsg').textContent = ''; $('#rankMsg').className = 'rankmsg';
    $('#btnSubmit').disabled = false; $('#btnSubmit').textContent = '등록';
    if (on) { let n = ''; try { n = localStorage.getItem(NICK_KEY) || ''; } catch (e) {} $('#nick').value = n; }
  }
  async function submitRank() {
    const msg = $('#rankMsg'), nick = $('#nick').value.trim().replace(/\s+/g, ' ');
    const bad = nickProblem(nick);
    if (bad) { msg.textContent = bad; msg.className = 'rankmsg err'; return; }
    try { localStorage.setItem(NICK_KEY, nick); } catch (e) {}
    const btn = $('#btnSubmit'); btn.disabled = true; btn.textContent = '등록 중…'; msg.className = 'rankmsg'; msg.textContent = '';
    try {
      const r = await window.OddRank.submit(G.date, nick, G.score, G.final.stage, G.maxCombo);
      msg.className = 'rankmsg ok';
      msg.textContent = (r.saved ? '등록 완료! ' : '오늘 이미 더 높은 기록(' + r.best.toLocaleString() + '점)이 있어요. ') + '현재 ' + r.total.toLocaleString() + '명 중 ' + r.rank + '위예요.';
      btn.textContent = '등록됨';
    } catch (e) {
      btn.disabled = false; btn.textContent = '다시 등록';
      msg.className = 'rankmsg err'; msg.textContent = '등록하지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.';
    }
  }

  /* ---------- 이벤트 ---------- */
  $('#btnChallenge').onclick = () => start('challenge');
  $('#btnDaily').onclick = () => start('daily');
  $('#btnPractice').onclick = () => start('practice');
  $('#btnRetry').onclick = () => start(G.mode);
  $('#btnMenu').onclick = () => { renderRecords(); show('menu'); };
  $('#btnShare').onclick = share;
  $('#btnRank').onclick = () => openRank(todayKST());
  $('#btnRankOver').onclick = () => openRank(G.date);
  $('#btnSubmit').onclick = submitRank;
  $('#nick').addEventListener('keydown', e => { if (e.key === 'Enter') submitRank(); });
  $('#tabToday').onclick = () => renderRank(todayKST());
  $('#tabYesterday').onclick = () => renderRank(dayShift(todayKST(), -1));
  $('#btnRankPlay').onclick = () => start('daily');
  $('#btnRankBack').onclick = () => { renderRecords(); show('menu'); };
  $('#pauseBtn').onclick = togglePause;
  $('#quitBtn').onclick = () => {
    if (!G) return;
    G.running = false; G.over = true; cancelAnimationFrame(raf); clearTimeout(nextT);
    if (G.mode === 'practice' || G.n > 1) finish(); else { renderRecords(); show('menu'); }
  };
  function soundUI() { const b = $('#soundBtn'); b.textContent = soundOn ? '🔊 소리 켜짐' : '🔇 소리 꺼짐'; b.setAttribute('aria-pressed', String(soundOn)); }
  $('#soundBtn').onclick = () => { soundOn = !soundOn; save('wormWordSound', soundOn); soundUI(); if (soundOn) sfx.start(); };
  window.addEventListener('resize', () => { fit(); if (G && !els.play.hidden) sideAds(true); });
  document.addEventListener('visibilitychange', () => { lastTs = 0; });

  soundUI(); renderRecords();
  window.SnakeGame = { get state() { return G; }, GRID, setDir, setSpeed: v => { speedMul = v; }, V }; // 점검용
})();
