(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const SAVE = 'calcRecords';
  const SITE_URL = 'https://jinvvooindia.github.io/calc/';

  /* ---------- 저장 ---------- */
  function load(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* ---------- 난수 (같은 씨앗 = 같은 문제) ---------- */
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
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- 소리 ---------- */
  let soundOn = load('calcSound', true) !== false;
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
    ok: combo => { const b = 660 + Math.min(combo, 8) * 40; tone(b, .1, 'triangle', .16); tone(b * 1.5, .16, 'triangle', .14, .08); },
    bad: () => { tone(180, .28, 'sawtooth', .16, 0, 70); },
    tick: s => { tone(s <= 2 ? 1100 : 880, .06, 'square', .08); },
    boss: () => { tone(110, .5, 'sawtooth', .13, 0, 55); tone(165, .5, 'sawtooth', .1, .12, 80); },
    over: () => { tone(440, .2, 'triangle', .15); tone(330, .2, 'triangle', .15, .2); tone(220, .5, 'triangle', .15, .4); },
    start: () => { tone(520, .09, 'triangle', .13); tone(780, .14, 'triangle', .13, .09); }
  };
  const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  /* ---------- 문제 만들기 ---------- */
  const DIFF = { easy: { name: '쉬움', off: -2 }, normal: { name: '보통', off: 0 }, hard: { name: '어려움', off: 2 } };
  const BASE_T = [0, 4.5, 5, 5.5, 6, 7, 8, 9, 10];
  const levelOf = (n, diff) => clamp(1 + Math.floor((n - 1) / 3) + DIFF[diff].off, 1, 8);
  const timeOf = (n, L, boss) => Math.max(3, BASE_T[L] - n * 0.03) * (boss ? 0.85 : 1);
  function genExpr(L, r) {
    const I = r.i; let a, b, c, d, x;
    switch (L) {
      case 1:
        a = I(1, 9); b = I(1, 9);
        return r.f() < 0.5 ? [a + ' + ' + b, a + b] : (a < b ? [b + ' − ' + a, b - a] : [a + ' − ' + b, a - b]);
      case 2:
        if (r.f() < 0.65) { a = I(5, 20); b = I(2, 15); return r.f() < 0.5 ? [a + ' + ' + b, a + b] : [(a + b) + ' − ' + b, a]; }
        a = I(2, 5); b = I(2, 5); return [a + ' × ' + b, a * b];
      case 3:
        if (r.f() < 0.5) { a = I(12, 50); b = I(5, 40); return r.f() < 0.5 ? [a + ' + ' + b, a + b] : [(a + b) + ' − ' + b, a]; }
        a = I(2, 9); b = I(2, 9); return [a + ' × ' + b, a * b];
      case 4:
        if (r.f() < 0.5) { b = I(2, 9); c = I(2, 9); return [(b * c) + ' ÷ ' + b, c]; }
        a = I(3, 9); b = I(3, 9); return [a + ' × ' + b, a * b];
      case 5:
        x = r.f();
        if (x < 0.4) { a = I(35, 99); b = I(15, 90); return r.f() < 0.5 ? [a + ' + ' + b, a + b] : [(a + b) + ' − ' + b, a]; }
        if (x < 0.75) { a = I(11, 30); b = I(3, 9); return [a + ' × ' + b, a * b]; }
        b = I(3, 9); c = I(5, 15); return [(b * c) + ' ÷ ' + b, c];
      case 6:
        if (r.f() < 0.5) { a = I(20, 80); b = I(10, 40); c = I(5, 30); return [a + ' + ' + b + ' − ' + c, a + b - c]; }
        a = I(3, 9); b = I(3, 9); c = I(5, 30); return [a + ' × ' + b + ' + ' + c, a * b + c];
      case 7:
        x = r.f();
        if (x < 0.34) { a = I(2, 9); b = I(2, 9); c = I(2, 9); return ['(' + a + ' + ' + b + ') × ' + c, (a + b) * c]; }
        if (x < 0.67) { b = I(4, 9); c = I(11, 25); return [(b * c) + ' ÷ ' + b, c]; }
        a = I(11, 19); b = I(11, 15); return [a + ' × ' + b, a * b];
      default:
        x = r.f();
        if (x < 0.34) { a = I(2, 9); b = I(2, 9); c = I(5, 12); d = I(2, 4); return ['(' + a + ' + ' + b + ') × (' + c + ' − ' + d + ')', (a + b) * (c - d)]; }
        if (x < 0.67) { a = I(120, 899); b = I(110, 480); return r.f() < 0.5 ? [a + ' + ' + b, a + b] : [(a + b) + ' − ' + b, a]; }
        a = I(3, 9); b = I(3, 9); c = I(3, 9); d = I(3, 9); return [a + ' × ' + b + ' + ' + c + ' × ' + d, a * b + c * d];
    }
  }
  function distractors(ans, r) {
    const set = new Set(), out = [];
    const cands = [ans + 1, ans - 1, ans + 2, ans - 2, ans + 10, ans - 10, ans + 5, ans - 5, ans + 11, ans - 11, ans + 20, ans - 20, ans + 100, ans - 100];
    const big = Math.abs(ans) >= 100;
    for (let t = 0; t < 60 && out.length < 3; t++) {
      let v;
      const k = r.f();
      if (k < 0.45) v = ans + (r.f() < 0.5 ? 1 : -1) * r.i(1, big ? 12 : 4);
      else if (k < 0.8) v = ans + (r.f() < 0.5 ? 1 : -1) * 10 * r.i(1, big ? 5 : 3);
      else v = r.pick(cands);
      if (v < 0 || v === ans || set.has(v)) continue;
      set.add(v); out.push(v);
    }
    for (let v = ans + 1; out.length < 3; v++) if (v !== ans && !set.has(v)) { set.add(v); out.push(v); }
    return out;
  }
  function buildQ(n, qi, seed, diff) {
    const r = makeRng(seed + '|' + qi);
    const boss = n % 10 === 0;
    const L = boss ? clamp(levelOf(n, diff) + 1, 1, 8) : levelOf(n, diff);
    const e = genExpr(L, r), ans = e[1];
    const order = [ans].concat(distractors(ans, r));
    for (let i = order.length - 1; i > 0; i--) { const j = r.i(0, i); const t = order[i]; order[i] = order[j]; order[j] = t; }
    return { n, L, text: e[0], ans, order, correctPos: order.indexOf(ans), T: timeOf(n, L, boss), boss };
  }

  /* ---------- 상태 ---------- */
  const els = {
    menu: $('#menu'), play: $('#play'), over: $('#over'), rank: $('#rank'), timer: $('#timer'), bar: $('#timerBar'), num: $('#timerNum'),
    hStage: $('#hStage'), hScore: $('#hScore'), hLives: $('#hLives'), combo: $('#combo'), banner: $('#banner'),
    qcard: $('#qcard'), qMean: $('#qMean'), qLbl: $('#qLbl'), qMain: $('#qMain'), qReveal: $('#qReveal'), choices: $('#choices')
  };
  let G = null, raf = 0, lastTs = 0, lastSec = -1, lock = false, nextT = 0;

  /* ---------- 게임 중 광고 (PC: 좌우 / 폰: 아래) ---------- */
  const SIDE_MIN = 1000;
  let sideEls = null, botEl = null;
  function makeAdFrame(t) { return window.SiteAds ? window.SiteAds.frame(t) : document.createElement('span'); }
  function sideAds(on) {
    document.body.classList.toggle('playing', !!on);
    if (!window.SiteAds) return; // 광고 없음: 빈 광고 칸을 만들지 않음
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
    document.body.classList.remove('danger');
    window.scrollTo(0, 0);
  }
  function recs() {
    const r = load(SAVE, null) || {};
    r.challenge = r.challenge || {};
    ['easy', 'normal', 'hard'].forEach(k => { r.challenge[k] = r.challenge[k] || { score: 0, stage: 0 }; });
    r.daily = r.daily || {}; r.practice = r.practice || { stage: 0 };
    return r;
  }
  let diff = load('calcDiff', 'normal'); if (!DIFF[diff]) diff = 'normal';
  function diffUI() {
    document.querySelectorAll('#diffRow button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.d === diff)));
  }
  function renderRecords() {
    const r = recs(), d = todayKST(), dd = r.daily && r.daily[d];
    $('#dailyDate').textContent = d.replace(/-/g, '.') + ' · 모두가 같은 문제';
    const rows = [];
    ['easy', 'normal', 'hard'].forEach(k => { const c = r.challenge[k]; if (c.stage) rows.push('도전 ' + DIFF[k].name + ' 최고 <b>' + c.stage + '단계</b> · ' + c.score.toLocaleString() + '점'); });
    if (dd) rows.push('오늘의 챌린지 <b>' + dd.stage + '단계</b> · ' + dd.score.toLocaleString() + '점');
    if (r.practice.stage) rows.push('연습 최고 ' + r.practice.stage + '단계');
    $('#records').innerHTML = rows.join('<br>');
  }
  function livesHTML() {
    let s = '';
    for (let i = 0; i < 3; i++) s += '<span class="' + (i < G.lives ? '' : 'dead') + '">❤️</span>';
    els.hLives.innerHTML = s;
  }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function start(mode) {
    const date = todayKST();
    G = {
      mode, date, n: 1, qi: 0, lives: 3, score: 0, combo: 0, maxCombo: 0, streak: 0, boost: 0,
      diff: mode === 'daily' ? 'normal' : diff, seed: mode === 'daily' ? 'cal|' + date : 'rnd|' + Math.random().toString(36).slice(2) + Date.now(),
      missed: [], q: null, remain: 0, running: false
    };
    show('play');
    if (window.Boost) { Boost.init(BOOST_AT); }
    els.timer.classList.toggle('off', mode === 'practice');
    els.hLives.style.visibility = mode === 'practice' ? 'hidden' : 'visible';
    sfx.start();
    nextQuestion();
  }

  function nextQuestion() {
    clearTimeout(nextT);
    const q = buildQ(G.n, G.qi++, G.seed, G.diff);
    G.q = q; G.remain = q.T; lock = false; lastSec = -1;
    els.qcard.className = 'qcard' + (q.boss ? ' boss' : '');
    els.qReveal.hidden = true; els.qMain.hidden = false;
    els.qLbl.textContent = 'LEVEL ' + q.L;
    els.qMean.textContent = q.text + ' = ?';
    els.choices.innerHTML = q.order.map((v, i) =>
      '<button class="choice" type="button" data-i="' + i + '"><span class="k">' + (i + 1) + '</span><span class="t">' + v.toLocaleString() + '</span></button>').join('');
    els.hStage.textContent = G.n; els.hScore.textContent = G.score.toLocaleString();
    livesHTML(); comboUI();
    els.timer.classList.remove('warn', 'crit'); document.body.classList.remove('danger');
    if (q.boss) banner('BOSS ' + G.n + '단계', 'boss', sfx.boss);
    else if (G.mode !== 'practice' && G.n > 1 && G.n % 5 === 1 && G.q.n === G.n) banner(G.n + '단계', '');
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
  const mult = () => 1 + Math.min(4, Math.floor(G.combo / 3));
  function comboUI() {
    const m = mult();
    els.combo.textContent = G.combo >= 2 ? G.combo + ' COMBO' + (m > 1 ? '  ×' + m : '') : '';
  }
  function timerUI() {
    const q = G.q; if (!q || G.mode === 'practice') return;
    const p = clamp(G.remain / q.T, 0, 1);
    els.bar.style.width = (p * 100) + '%';
    els.num.textContent = Math.max(0, G.remain).toFixed(1);
    els.timer.classList.toggle('warn', G.remain <= 3 && G.remain > 2);
    els.timer.classList.toggle('crit', G.remain <= 2);
    document.body.classList.toggle('danger', G.remain <= 2 && G.running);
  }
  function loop(ts) {
    if (!G || !G.running) return;
    if (lastTs) {
      const dt = Math.min(0.1, (ts - lastTs) / 1000);
      if (!document.hidden) G.remain -= dt * (G.boost > 0 ? 0.5 : 1); // 부스터: 시간이 천천히 흘러요
      const sec = Math.ceil(G.remain);
      if (G.remain <= 3 && sec !== lastSec && sec > 0) sfx.tick(sec);
      lastSec = sec;
    }
    lastTs = ts;
    timerUI();
    if (G.remain <= 0) { G.remain = 0; timerUI(); resolve(-1); return; }
    raf = requestAnimationFrame(loop);
  }

  function floatText(text, x, y) {
    const f = document.createElement('div'); f.className = 'float'; f.textContent = text;
    f.style.left = (x - 20) + 'px'; f.style.top = (y - 20) + 'px';
    document.body.appendChild(f); setTimeout(() => f.remove(), 850);
  }
  function revealCard(q, good, tag) {
    els.qReveal.className = 'q-reveal ' + (good ? 'good' : 'bad');
    els.qReveal.innerHTML = '<span class="tag">' + tag + '</span><div class="w">' + q.ans.toLocaleString() + '</div><div class="m">' + esc(q.text) + ' = ' + q.ans.toLocaleString() + '</div>';
    els.qReveal.hidden = false;
  }

  const BOOST_AT = 10, BOOST_Q = 5;
  function boostRight() {
    if (G.mode === 'practice' || !window.Boost) return;
    if (G.boost > 0) {
      G.boost--;
      if (G.boost > 0) Boost.left('남은 ' + G.boost + '문제'); else { Boost.end(); banner('부스터 종료', ''); }
    } else {
      G.streak++; Boost.set(G.streak);
      if (G.streak >= BOOST_AT) { G.streak = 0; G.boost = BOOST_Q; Boost.start('남은 ' + BOOST_Q + '문제 · 점수 2배 · 시간 느리게'); banner('🔥 BOOST!', 'boost', sfx.boost); buzz(60); }
    }
  }
  function boostLost() { G.streak = 0; G.boost = 0; if (window.Boost) Boost.end(); }

  // pick: 고른 보기 번호(0~3), 시간 초과는 -1
  function resolve(pick, ev) {
    if (lock || !G || !G.q) return;
    lock = true; G.running = false; cancelAnimationFrame(raf); document.body.classList.remove('danger');
    const q = G.q, right = pick === q.correctPos;
    const btns = els.choices.children;
    for (const b of btns) b.disabled = true;
    if (btns[q.correctPos]) btns[q.correctPos].classList.add('right');
    if (right) {
      G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo);
      let pts = 100;
      if (G.mode !== 'practice') {
        const frac = clamp(G.remain / q.T, 0, 1);
        pts = (100 + Math.round(frac * 100)) * mult() * (q.boss ? 2 : 1);
        if (G.boost > 0) pts *= 2;
        pts = Math.min(2200, pts);
      }
      G.score += pts; sfx.ok(G.combo);
      if (ev) { const r = els.qcard.getBoundingClientRect(); floatText('+' + pts.toLocaleString(), r.right - 54, r.top + 16); }
      els.hScore.textContent = G.score.toLocaleString();
      comboUI(); els.combo.classList.remove('pop'); void els.combo.offsetWidth; els.combo.classList.add('pop');
      boostRight();
      revealCard(q, true, '정답! 🎉');
      G.n++;
      nextT = setTimeout(nextQuestion, 800);
    } else {
      if (pick >= 0 && btns[pick]) btns[pick].classList.add('wrong');
      sfx.bad(); buzz(pick >= 0 ? 80 : 150);
      els.qcard.classList.remove('shake'); void els.qcard.offsetWidth; els.qcard.classList.add('shake');
      G.combo = 0; comboUI(); boostLost();
      G.missed.push({ q: q.text, a: q.ans });
      revealCard(q, false, pick < 0 ? '시간 초과 ⏰' : '아쉬워요! 정답은');
      if (G.mode === 'practice') { nextT = setTimeout(nextQuestion, 1500); return; }
      G.lives--; livesHTML();
      if (G.lives <= 0) { sfx.over(); buzz(250); nextT = setTimeout(finish, 1700); return; }
      nextT = setTimeout(nextQuestion, 1500);
    }
  }

  function onChoice(e) {
    const b = e.target.closest('.choice'); if (!b) return;
    resolve(+b.dataset.i, e);
  }

  function finish() {
    clearTimeout(nextT); document.body.classList.remove('danger');
    const stageReached = Math.max(0, G.n - 1);
    const r = recs(); let isNew = false;
    if (G.mode === 'challenge') {
      const c = r.challenge[G.diff]; if (G.score > c.score) { r.challenge[G.diff] = { score: G.score, stage: stageReached }; isNew = true; }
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
    $('#oMeta').innerHTML = (G.mode === 'practice' ? '' : '최대 콤보 ' + G.maxCombo + '<br>') +
      (stageReached >= 20 ? '계산 박사님이시네요! 🔥' : stageReached >= 8 ? '꽤 빠른 계산 실력이에요 👏' : '한 번 더 하면 더 멀리 갈 수 있어요!');
    const miss = G.missed.slice(0, 12);
    $('#missedBox').hidden = !miss.length;
    $('#missedList').innerHTML = miss.map(m => '<li><b>' + esc(m.q) + ' = ' + m.a.toLocaleString() + '</b></li>').join('');
    $('#btnShare').hidden = G.mode === 'practice' && stageReached < 1;
    $('#shareHint').textContent = '문구와 링크가 복사돼요';
    setupRankBox();
  }

  function shareText() {
    const label = G.mode === 'daily' ? '오늘의 챌린지 ' + G.date.replace(/-/g, '.') : (G.mode === 'practice' ? '연습 모드' : '도전 모드 · ' + DIFF[G.diff].name);
    return '🧮 사칙연산 게임 · ' + label + '\n' + G.final.stage + '단계 · ' + G.score.toLocaleString() + '점 · 최대 ' + G.maxCombo + '콤보\n나보다 멀리 갈 수 있어? ' + SITE_URL;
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
  const NICK_KEY = 'calcNick';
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
      list.innerHTML = R.rows.map((r, i) => '<li class="' + (r.uid === R.me ? 'me' : '') + '"><span class="no">' + (i < 3 ? ['🥇', '🥈', '🥉'][i] : (i + 1)) + '</span><span class="nm">' + esc(r.name) + '</span><span class="sc"><b>' + (+r.score).toLocaleString() + '</b>점 · ' + (+r.stage) + '단계</span></li>').join('');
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
  els.choices.addEventListener('pointerdown', onChoice);
  document.addEventListener('keydown', e => {
    if (!G || els.play.hidden || lock) return;
    const k = e.key >= '1' && e.key <= '4' ? +e.key - 1 : -1;
    if (k >= 0 && els.choices.children[k]) { e.preventDefault(); resolve(k); }
  });
  document.querySelectorAll('#diffRow button').forEach(b => b.addEventListener('click', () => { diff = b.dataset.d; save('calcDiff', diff); diffUI(); }));
  diffUI();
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
  $('#quitBtn').onclick = () => {
    if (!G) return;
    G.running = false; cancelAnimationFrame(raf); clearTimeout(nextT); lock = true;
    if (G.mode === 'practice' || G.n > 1) finish(); else { renderRecords(); show('menu'); }
  };
  function soundUI() { const b = $('#soundBtn'); b.textContent = soundOn ? '🔊 소리 켜짐' : '🔇 소리 꺼짐'; b.setAttribute('aria-pressed', String(soundOn)); }
  $('#soundBtn').onclick = () => { soundOn = !soundOn; save('calcSound', soundOn); soundUI(); if (soundOn) sfx.start(); };
  window.addEventListener('resize', () => { if (G && !els.play.hidden) sideAds(true); });
  document.addEventListener('visibilitychange', () => { lastTs = 0; });

  soundUI(); renderRecords();
  window.CalcGame = { get state() { return G; }, build: buildQ, genExpr, DIFF }; // 점검용
})();
