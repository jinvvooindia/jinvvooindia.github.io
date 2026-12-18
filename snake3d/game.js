(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const SAVE = 'wormWordRecords';
  const SITE_URL = 'https://jinvvooindia.github.io/snake3d/';
  const fx = (kind, at, extra) => { try { window.Worm3D && window.Worm3D.fx(kind, at, extra); } catch (e) {} };   // 3D 종이 판 효과
  const V = window.VOCAB || []; // [영어, 한글발음, 강세, 뜻]
  const NV = V.length;
  const WORLD = 80, R_HEAD = 3.5, R_SEG = 3.1, R_ITEM = 3.4, SEG = 7, MAXHEART = 5, TURN = 4.6;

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
    boost: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .12, 'sawtooth', .1, i * .06)); },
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
  const speedOf = n => Math.min(42, 17 + 1.3 * (n - 1));          // 지렁이 속도 (칸/초 아닌 월드 단위/초)
  const wanderSpeedOf = n => Math.min(17, 5.5 + 0.65 * (n - 1));   // 떠다니는 글자 속도
  const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
  const hue = ch => (ch.charCodeAt(0) * 47) % 360;

  /* ---------- 화면 요소 ---------- */
  const els = {
    menu: $('#menu'), play: $('#play'), over: $('#over'), rank: $('#rank'),
    hStage: $('#hStage'), hScore: $('#hScore'), hLives: $('#hLives'), combo: $('#combo'), banner: $('#banner'),
    qcard: $('#qcard'), qMean: $('#qMean'), qSlots: $('#qSlots'), qReveal: $('#qReveal'), cv: $('#cv'), ready: $('#ready')
  };
  const ctx = els.cv.getContext('2d');
  let G = null, raf = 0, lastTs = 0, scale = 4, speedMul = 1;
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
    if (name !== 'play' && window.Boost) Boost.end();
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
    const below = (pad ? pad.offsetHeight + 10 : 0) + ((document.querySelector('.ctl') || {}).offsetHeight || 40) + 28;
    const lim = Math.floor(window.innerHeight - (par.getBoundingClientRect().top + window.scrollY) - below);
    if (lim > 200 && lim < w) { par.style.maxWidth = lim + 'px'; par.style.margin = '0 auto'; w = lim; }
    if (pad) { pad.style.maxWidth = par.offsetWidth + 'px'; stickIdle(); }
    const dpr = window.devicePixelRatio || 1;
    els.cv.style.width = w + 'px'; els.cv.style.height = w + 'px';
    els.cv.width = Math.round(w * dpr); els.cv.height = Math.round(w * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scale = w / WORLD;
    draw();
  }

  /* ---------- 게임 시작 / 단어 시작 ---------- */
  function start(mode) {
    const date = todayKST();
    G = {
      mode, date, n: 1, lives: 3, score: 0, combo: 0, maxCombo: 0, streak: 0, boostT: 0,
      seed: mode === 'daily' ? 'wm|' + date : 'rnd|' + Math.random().toString(36).slice(2) + Date.now(),
      used: new Set(), missed: [], w: null, running: false, waiting: true, hurt: false
    };
    show('play');
    if (window.Boost) Boost.init(BOOST_AT);
    els.hLives.style.visibility = mode === 'practice' ? 'hidden' : 'visible';
    sfx.start();
    startWord(true);
  }

  const rndAng = () => Math.random() * Math.PI * 2;
  function freePos(minHead) {
    const w = G.w, h = w.head;
    for (let t = 0; t < 200; t++) {
      const x = 6 + Math.random() * (WORLD - 12), y = 6 + Math.random() * (WORLD - 12);
      if (Math.hypot(x - h.x, y - h.y) < (minHead || 24)) continue;
      if (w.items.some(i => Math.hypot(i.x - x, i.y - y) < 9)) continue;
      return { x, y };
    }
    return { x: 6 + Math.random() * (WORLD - 12), y: 6 + Math.random() * (WORLD - 12) };
  }
  function newItem(o) { return Object.assign({ a: rndAng(), da: 0, dt: 0, spd: 1, age: 0 }, o); }
  function spawnLetter(ch) {
    const p = freePos(24);
    G.w.items.push(newItem({ x: p.x, y: p.y, ch, spd: 0.7 + Math.random() * 0.6, chase: Math.random() < Math.min(0.3, 0.04 + G.n * 0.01) }));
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
    const a0 = rndAng();
    G.w = {
      idx, word, got: 1, boss, hit: false, head: { x: WORLD / 2, y: WORLD / 2 }, ang: a0, tang: a0, path: [],
      items: [], heartCd: 9 + Math.random() * 5, safeUntil: first ? 0 : 1300, now: 0, growAt: -999
    };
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

  /* ---------- 입력 (자유 이동: 손가락·마우스가 가리키는 쪽으로 몸을 틀어요) ---------- */
  const keys = new Set(), stick = { on: false, ang: 0, mag: 0 };
  let padVec = null;
  const DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  function begin() { if (G && G.waiting) { G.waiting = false; G.running = true; els.ready.hidden = true; } }
  function setDir(d) { // 방향 이름 또는 각도(라디안)로 조향 (키보드·점검용)
    if (!G || els.play.hidden || G.paused || !G.w) return;
    G.w.tang = typeof d === 'number' ? d : Math.atan2(DIRV[d][1], DIRV[d][0]);
    begin();
  }
  const KEYS = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r', w: 'u', s: 'd', a: 'l', d: 'r', W: 'u', S: 'd', A: 'l', D: 'r' };
  document.addEventListener('keydown', e => {
    if (!G || els.play.hidden) return;
    const k = KEYS[e.key];
    if (k) { e.preventDefault(); if (!G.paused) { keys.add(k); begin(); } }
    else if (e.key === ' ' || e.key === 'p') { e.preventDefault(); togglePause(); }
  });
  document.addEventListener('keyup', e => { const k = KEYS[e.key]; if (k) keys.delete(k); });
  window.addEventListener('blur', () => keys.clear());

  /* 가상 조이스틱: 아래 패드 어디든 누르면 그 자리에 스틱이 생겨요. 손을 떼면 마지막 방향으로 계속 가요. */
  const pad = $('#pad'), sbase = $('#sbase'), sknob = $('#sknob'), STICK_R = 44, DEAD = 9;
  let sOx = 0, sOy = 0, sId = null;
  function stickSet(cx, cy, dx, dy) {
    sbase.style.left = cx + 'px'; sbase.style.top = cy + 'px';
    sknob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
  }
  function stickIdle() {
    stick.on = false; sId = null; pad.classList.remove('on');
    stickSet(pad.clientWidth / 2, pad.clientHeight / 2, 0, 0);
  }
  pad.addEventListener('pointerdown', e => {
    if (!G || !G.w || G.paused || sId !== null) return;
    e.preventDefault(); sId = e.pointerId;
    try { pad.setPointerCapture(e.pointerId); } catch (x) {}
    const r = pad.getBoundingClientRect();
    sOx = e.clientX - r.left; sOy = e.clientY - r.top;
    pad.classList.add('on'); stickSet(sOx, sOy, 0, 0); stick.on = false; begin();
  });
  pad.addEventListener('pointermove', e => {
    if (e.pointerId !== sId) return;
    const r = pad.getBoundingClientRect();
    let dx = e.clientX - r.left - sOx, dy = e.clientY - r.top - sOy;
    const d = Math.hypot(dx, dy);
    if (d > STICK_R) { dx = dx / d * STICK_R; dy = dy / d * STICK_R; }
    stickSet(sOx, sOy, dx, dy);
    if (d > DEAD) { stick.on = true; stick.ang = Math.atan2(dy, dx); } else stick.on = false;
  });
  const endStick = e => { if (e.pointerId === sId) stickIdle(); };
  pad.addEventListener('pointerup', endStick); pad.addEventListener('pointercancel', endStick);
  stickIdle();

  /* 게임패드(Xbox·PS 컨트롤러 등): 왼쪽 스틱 또는 십자키, A/시작 버튼 */
  let gpWas = false;
  function pollGamepad() {
    padVec = null;
    const list = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const g of list) {
      if (!g || !g.connected) continue;
      let x = g.axes[0] || 0, y = g.axes[1] || 0;
      if (Math.hypot(x, y) < 0.35) {
        x = 0; y = 0;
        const b = i => g.buttons[i] && g.buttons[i].pressed;
        if (b(14)) x -= 1; if (b(15)) x += 1; if (b(12)) y -= 1; if (b(13)) y += 1;
      }
      if (x || y) { padVec = { x, y }; if (G && G.waiting) begin(); }
      const press = (g.buttons[0] && g.buttons[0].pressed) || (g.buttons[9] && g.buttons[9].pressed);
      if (press && !gpWas) { if (G && G.waiting) begin(); else togglePause(); }
      gpWas = !!press;
      return;
    }
  }
  const READY_HTML = '아래 🕹️ 조이스틱 영역을 누르고 끌어서 시작!<br><small>PC: 방향키 · WASD · 게임패드 · 마우스로 패드 끌기</small>';
  function togglePause() {
    if (!G || !G.w || G.waiting || G.over) return;
    G.paused = !G.paused;
    $('#pauseBtn').textContent = G.paused ? '▶ 계속' : '⏸ 일시정지';
    els.ready.hidden = !G.paused; if (G.paused) els.ready.textContent = '일시정지 중 · 눌러서 계속'; else els.ready.innerHTML = READY_HTML;
  }
  els.ready.addEventListener('pointerdown', () => { if (G && G.paused) togglePause(); });

  /* ---------- 게임 진행 ---------- */
  function pointAt(pts, dist) {
    let rem = dist;
    for (let k = 0; k < pts.length - 1; k++) {
      const a = pts[k], b = pts[k + 1], l = Math.hypot(b.x - a.x, b.y - a.y);
      if (l >= rem) { const t = l ? rem / l : 0; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; }
      rem -= l;
    }
    const e = pts[pts.length - 1]; return { x: e.x, y: e.y };
  }
  // 몸통 마디 위치: 머리가 지나온 길을 따라 일정 간격으로 이어져요
  function segPositions(w) {
    const out = [{ x: w.head.x, y: w.head.y }], pts = [w.head].concat(w.path);
    for (let i = 1; i < w.got; i++) {
      let dist = i * SEG;
      if (i === w.got - 1) { const a = (w.now - w.growAt) / 240; if (a < 1) dist = (i - 1) * SEG + SEG * Math.max(0, a); }
      out.push(pointAt(pts, dist));
    }
    return out;
  }
  function touch(it) {
    const w = G.w;
    if (it.heart) {
      w.items.splice(w.items.indexOf(it), 1);
      if (G.lives < MAXHEART) { G.lives++; livesHTML(); }
      sfx.heart(); float('♥ +1', w.head); fx('heart', w.head);
      return;
    }
    if (it.ch === w.word[w.got]) {
      w.items.splice(w.items.indexOf(it), 1);
      w.got++; w.growAt = w.now;
      sfx.eat(w.got); buzz(15); fx('eat', it);
      boostEat();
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
    if (G.boostT > 0) { // 부스터 중엔 틀린 글자가 튕겨 나가요
      const dx = it.x - w.head.x, dy = it.y - w.head.y, d = Math.hypot(dx, dy) || 1;
      it.a = Math.atan2(dy, dx); it.x += dx / d * 9; it.y += dy / d * 9;
      it.x = clamp(it.x, R_ITEM, WORLD - R_ITEM); it.y = clamp(it.y, R_ITEM, WORLD - R_ITEM);
      float('💥', w.head); tone(300, .08, 'square', .1); fx('bounce', it); return;
    }
    G.streak = 0; if (window.Boost) Boost.set(0);
    w.hit = true; G.combo = 0; comboUI();
    sfx.hit(); buzz(120); fx('hit', it);
    els.qcard.classList.remove('shake'); void els.qcard.offsetWidth; els.qcard.classList.add('shake');
    // 부딪힌 글자는 다른 곳에서 다시 나타나요
    const ch = it.ch; w.items.splice(w.items.indexOf(it), 1); spawnLetter(ch);
    w.safeUntil = w.now + 1200;
    if (G.mode === 'practice') return;
    G.lives--; livesHTML();
    if (G.lives <= 0) gameOver();
  }
  function float(text, at) {
    const r = els.cv.getBoundingClientRect(), p3 = window.Worm3D ? window.Worm3D.project(at) : null;
    const f = document.createElement('div'); f.className = 'float'; f.textContent = text;
    f.style.left = ((p3 ? p3.x : r.left + at.x * scale) - 20) + 'px'; f.style.top = ((p3 ? p3.y : r.top + at.y * scale) - 26) + 'px';
    document.body.appendChild(f); setTimeout(() => f.remove(), 850);
  }

  const BOOST_AT = 5, BOOST_SEC = 7;
  function boostEat() {
    if (G.mode === 'practice' || !window.Boost) return;
    if (G.boostT > 0) return;
    G.streak++; Boost.set(G.streak);
    if (G.streak >= BOOST_AT) {
      G.streak = 0; G.boostT = BOOST_SEC;
      Boost.start('남은 ' + BOOST_SEC + '초 · 무적 · 점수 2배 · 글자가 끌려와요');
      banner('🔥 BOOST!', 'boost', sfx.boost); buzz(60);
    }
  }

  function stepWorld(dt) {
    const w = G.w, h = w.head, v = speedOf(G.n) * (G.boostT > 0 ? 1.2 : 1);
    w.now += dt * 1000;
    if (G.boostT > 0) {
      const before = Math.ceil(G.boostT); G.boostT -= dt;
      if (G.boostT <= 0) { G.boostT = 0; if (window.Boost) Boost.end(); banner('부스터 종료', ''); }
      else if (Math.ceil(G.boostT) !== before && window.Boost) Boost.left('남은 ' + Math.ceil(G.boostT) + '초');
    }
    // 조향: 키보드 > 손가락/마우스 방향
    let want = null;
    if (keys.size) {
      let vx = 0, vy = 0;
      if (keys.has('l')) vx--; if (keys.has('r')) vx++; if (keys.has('u')) vy--; if (keys.has('d')) vy++;
      if (vx || vy) want = Math.atan2(vy, vx);
    } else if (stick.on) {
      want = stick.ang;
    } else if (padVec) {
      want = Math.atan2(padVec.y, padVec.x);
    }
    if (want !== null) w.tang = want;
    const mt = TURN * dt;
    w.ang += Math.max(-mt, Math.min(mt, angDiff(w.tang, w.ang)));
    h.x = clamp(h.x + Math.cos(w.ang) * v * dt, R_HEAD, WORLD - R_HEAD);
    h.y = clamp(h.y + Math.sin(w.ang) * v * dt, R_HEAD, WORLD - R_HEAD);
    const last = w.path[0];
    if (!last || Math.hypot(h.x - last.x, h.y - last.y) >= 0.5) { w.path.unshift({ x: h.x, y: h.y }); if (w.path.length > 420) w.path.length = 420; }
    const segs = segPositions(w);
    // 떠다니는 글자
    const base = wanderSpeedOf(G.n);
    w.items.forEach(it => {
      it.age += dt;
      const sp = it.heart ? 4 : base * it.spd;
      it.dt -= dt;
      if (it.dt <= 0) { it.da = (Math.random() - 0.5) * 2.4; it.dt = 0.8 + Math.random() * 1.6; }
      let turn = it.da;
      if (it.chase && !it.heart && it.ch !== w.word[w.got]) { // 몇몇 글자는 머리 쪽으로 슬금슬금 다가와요
        const dx = h.x - it.x, dy = h.y - it.y;
        if (Math.hypot(dx, dy) < 34) turn = clamp(angDiff(Math.atan2(dy, dx), it.a) * 2, -1.4, 1.4);
      }
      if (G.boostT > 0 && !it.heart && it.ch === w.word[w.got]) { // 부스터: 다음 글자가 끌려와요
        const dx = h.x - it.x, dy = h.y - it.y;
        if (Math.hypot(dx, dy) < 30) turn = clamp(angDiff(Math.atan2(dy, dx), it.a) * 3, -2.2, 2.2);
      }
      it.a += turn * dt;
      it.x += Math.cos(it.a) * sp * dt; it.y += Math.sin(it.a) * sp * dt;
      if (it.x < R_ITEM) { it.x = R_ITEM; it.a = Math.PI - it.a; } else if (it.x > WORLD - R_ITEM) { it.x = WORLD - R_ITEM; it.a = Math.PI - it.a; }
      if (it.y < R_ITEM) { it.y = R_ITEM; it.a = -it.a; } else if (it.y > WORLD - R_ITEM) { it.y = WORLD - R_ITEM; it.a = -it.a; }
      for (let i = 1; i < segs.length; i++) { // 몸통은 통과하지 못하고 밀어내요
        const dx = it.x - segs[i].x, dy = it.y - segs[i].y, d = Math.hypot(dx, dy) || 0.01, m = R_ITEM + R_SEG;
        if (d < m) { it.x += dx / d * (m - d); it.y += dy / d * (m - d); }
      }
    });
    // 머리와 닿은 글자
    for (const it of w.items.slice()) {
      if (!G.running) break;
      if (Math.hypot(it.x - h.x, it.y - h.y) < R_HEAD + R_ITEM - 0.4) touch(it);
    }
  }

  function heartLogic(dt) {
    const w = G.w;
    if (G.mode === 'practice') return;
    const h = w.items.find(i => i.heart);
    if (h) { if (h.age > 9) w.items.splice(w.items.indexOf(h), 1); return; }
    if (G.lives >= MAXHEART) return;
    w.heartCd -= dt;
    if (w.heartCd <= 0) {
      const p = freePos(22);
      w.items.push(newItem({ x: p.x, y: p.y, heart: true }));
      w.heartCd = 14 + Math.random() * 8;
    }
  }

  function loop(ts) {
    if (!G || !G.w) return;
    raf = requestAnimationFrame(loop);
    if (!els.play.hidden) pollGamepad();
    if (lastTs) {
      const dt = Math.min(0.1, (ts - lastTs) / 1000) * speedMul;
      if (G.running && !G.paused && !document.hidden) {
        const n = Math.max(1, Math.ceil(dt / 0.02));
        for (let i = 0; i < n && G.running; i++) stepWorld(dt / n);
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
    const pts = G.mode === 'practice' ? 100 : wordPoints(w.word.length, G.combo, w.boss) * (G.boostT > 0 ? 2 : 1);
    G.score += pts; sfx.word(); say(w.word);
    els.hScore.textContent = G.score.toLocaleString(); comboUI();
    float('+' + pts.toLocaleString(), w.head); fx('word', w.head);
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
  function tile(x, y, r, ch, fill, stroke, alpha) {
    const S = scale, px = (x - r) * S, py = (y - r) * S, sz = r * 2 * S;
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    rr(px, py, sz, sz, sz * 0.26); ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.lineWidth = Math.max(1.5, sz * 0.07); ctx.strokeStyle = stroke; ctx.stroke(); }
    ctx.fillStyle = '#fff'; ctx.font = '800 ' + Math.round(sz * 0.6) + 'px "Noto Sans KR",system-ui,sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(ch.toUpperCase(), x * S, y * S + sz * 0.04);
    ctx.globalAlpha = 1;
  }
  function draw() {
    const S = scale, W = S * WORLD;
    ctx.clearRect(0, 0, W, W);
    if (window.Worm3D) return;   // 3D 종이 판이 대신 그려요
    ctx.fillStyle = '#10142b'; ctx.fillRect(0, 0, W, W);
    ctx.fillStyle = 'rgba(255,255,255,.05)';
    for (let x = 5; x < WORLD; x += 10) for (let y = 5; y < WORLD; y += 10) ctx.fillRect(x * S - 1, y * S - 1, 2, 2);
    if (!G || !G.w) return;
    const w = G.w, t = performance.now();
    const hintNext = G.mode === 'practice' ? w.word[w.got] : null;
    w.items.forEach(it => {
      const pop = Math.min(1, it.age / 0.25), bob = 1 + 0.04 * Math.sin(t / 220 + it.x);
      if (it.heart) {
        if (it.age > 6 && Math.floor(t / 150) % 2 === 0) return;
        ctx.font = Math.round(R_ITEM * 2.1 * S * pop * bob) + 'px system-ui,"Apple Color Emoji","Segoe UI Emoji",sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('❤️', it.x * S, it.y * S + R_ITEM * 0.1 * S);
        return;
      }
      const h = hue(it.ch);
      tile(it.x, it.y, R_ITEM * pop * bob, it.ch, 'hsl(' + h + ',55%,36%)', 'hsl(' + h + ',70%,62%)');
      if (hintNext && it.ch === hintNext) {
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,200,61,' + (0.5 + 0.5 * Math.sin(t / 150)) + ')';
        ctx.beginPath(); ctx.arc(it.x * S, it.y * S, (R_ITEM + 1.4) * S, 0, Math.PI * 2); ctx.stroke();
      }
    });
    const segs = segPositions(w), blink = w.now < w.safeUntil && Math.floor(t / 90) % 2 === 0, al = blink ? 0.4 : 1;
    // 몸통 연결선
    if (segs.length > 1) {
      ctx.globalAlpha = al; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = '#0e5b3b'; ctx.lineWidth = R_SEG * 1.5 * S;
      ctx.beginPath(); ctx.moveTo(segs[0].x * S, segs[0].y * S);
      const pts = [w.head].concat(w.path), tailD = (w.got - 1) * SEG; let acc = 0;
      for (let k = 1; k < pts.length && acc < tailD; k++) {
        acc += Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y);
        ctx.lineTo(pts[k].x * S, pts[k].y * S);
      }
      const e = segs[segs.length - 1]; ctx.lineTo(e.x * S, e.y * S); ctx.stroke(); ctx.globalAlpha = 1;
    }
    for (let i = segs.length - 1; i >= 0; i--) {
      const s = segs[i], ch = w.word[Math.max(0, w.got - 1 - i)];
      if (i === 0) tile(s.x, s.y, R_HEAD, ch, '#1fa96b', '#ffe27a', al);
      else tile(s.x, s.y, R_SEG, ch, '#157a4f', '#3ddc97', al);
    }
    // 머리 방향 표시
    const hx = w.head.x * S + Math.cos(w.ang) * (R_HEAD + 1.3) * S, hy = w.head.y * S + Math.sin(w.ang) * (R_HEAD + 1.3) * S;
    ctx.globalAlpha = al; ctx.fillStyle = '#ffe27a'; ctx.beginPath();
    ctx.arc(hx, hy, 0.9 * S, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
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
  window.SnakeGame = { get state() { return G; }, WORLD, R_HEAD, R_SEG, R_ITEM, hue, setDir, aim: (x, y) => { if (G && G.w) { G.w.tang = Math.atan2(y - G.w.head.y, x - G.w.head.x); begin(); } }, segs: () => segPositions(G.w), setSpeed: v => { speedMul = v; }, V }; // 점검용
})();
