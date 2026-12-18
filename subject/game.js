(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const SAVE = 'subjHunterRecords';
  const SITE_URL = 'https://jinvvooindia.github.io/subject/';
  const S = window.SENT || []; // {lv, sub, rest, words, end, why}
  const LVN = window.SENT_LV_NAME || [];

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
  let soundOn = load('subjHunterSound', true) !== false;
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
  // 맞힌 단어를 기기 음성으로 읽어 주기 (소리 켜짐일 때만, 실패하면 조용히 넘어감)
  function say(word) {
    if (!soundOn) return;
    try {
      const s = window.speechSynthesis; if (!s) return;
      s.cancel();
      const u = new SpeechSynthesisUtterance(word); u.lang = 'en-US'; u.rate = 0.9; u.volume = 1;
      window.__u = u; s.speak(u);
    } catch (e) {}
  }

  /* ---------- 문제 만들기 ---------- */
  const clean = w => w.replace(/[.,!?]/g, '');
  const WEAK = ['the', 'a', 'an', 'my', 'your', 'his', 'her', 'our', 'their', 'this', 'that', 'those', 'these', 'some', 'many', 'two'];
  const BASE_T = [0, 6, 6, 6.5, 7, 7, 7.5];
  const timeOf = (n, lv, len, boss) => (Math.max(5, BASE_T[lv] - n * 0.04) + len * 0.25) * (boss ? 0.85 : 1);
  function makeOpts(sn, r) {
    const W = sn.words, e = sn.end, txt = i => clean(W[i]).toLowerCase(), wrong = [];
    const add = i => { if (i < 0 || i >= W.length || i === e) return; if (txt(i) === txt(e) || wrong.some(j => txt(j) === txt(i))) return; wrong.push(i); };
    if (e > 0) {
      let cand = []; for (let i = 0; i < e; i++) if (WEAK.indexOf(txt(i)) < 0) cand.push(i);
      if (!cand.length) for (let i = 0; i < e; i++) cand.push(i);
      add(r.pick(cand));
    }
    add(e + 1);
    for (let t = 0; t < 40 && wrong.length < 2; t++) add(r.i(0, W.length - 1));
    const opts = [e].concat(wrong.slice(0, 2));
    for (let i = opts.length - 1; i > 0; i--) { const j = r.i(0, i); const t = opts[i]; opts[i] = opts[j]; opts[j] = t; }
    return opts;
  }
  function buildQ(n, qi, seed, used) {
    const r = makeRng(seed + '|' + qi);
    const boss = n % 10 === 0;
    let lv = Math.min(6, 1 + Math.floor((n - 1) / 4));
    if (boss) lv = 6; else { const x = r.f(); if (x < 0.2 && lv > 1) lv--; else if (x > 0.88 && lv < 6) lv++; }
    const all = S.map((s, i) => i);
    let pool = all.filter(i => S[i].lv === lv && !used.has(i));
    if (!pool.length) pool = all.filter(i => S[i].lv >= Math.max(1, lv - 1) && !used.has(i));
    if (!pool.length) { used.clear(); pool = all.filter(i => S[i].lv === lv); }
    const si = pool[r.i(0, pool.length - 1)], sn = S[si];
    const mode = sn.lv <= 2 ? 'choice' : 'tap';
    return { n, si, lv: sn.lv, words: sn.words, end: sn.end, mode, opts: mode === 'choice' ? makeOpts(sn, r) : null, T: timeOf(n, sn.lv, sn.words.length, boss), boss };
  }

  /* ---------- 상태 ---------- */
  const els = {
    menu: $('#menu'), play: $('#play'), over: $('#over'), rank: $('#rank'), timer: $('#timer'), bar: $('#timerBar'), num: $('#timerNum'),
    hStage: $('#hStage'), hScore: $('#hScore'), hLives: $('#hLives'), combo: $('#combo'), banner: $('#banner'),
    qcard: $('#qcard'), qLbl: $('#qLbl'), qSent: $('#qSent'), qMain: $('#qMain'), qReveal: $('#qReveal'), choices: $('#choices')
  };
  let G = null, raf = 0, lastTs = 0, lastSec = -1, lock = false, nextT = 0;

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
    document.body.classList.remove('danger');
    window.scrollTo(0, 0);
  }
  function recs() { return load(SAVE, { challenge: { score: 0, stage: 0 }, daily: {}, practice: { stage: 0 } }); }
  function renderRecords() {
    const r = recs(), d = todayKST(), dd = r.daily && r.daily[d];
    $('#dailyDate').textContent = d.replace(/-/g, '.') + ' · 모두가 같은 문제';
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
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function start(mode) {
    const date = todayKST();
    G = {
      mode, date, n: 1, qi: 0, lives: 3, score: 0, combo: 0, maxCombo: 0, streak: 0, boost: 0, stars: 0,
      seed: mode === 'daily' ? 'sub|' + date : 'rnd|' + Math.random().toString(36).slice(2) + Date.now(),
      used: new Set(), missed: [], q: null, remain: 0, running: false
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
    const q = buildQ(G.n, G.qi++, G.seed, G.used);
    G.q = q; G.used.add(q.si); G.remain = q.T; lock = false; lastSec = -1;
    els.qcard.className = 'qcard' + (q.boss ? ' boss' : '');
    els.qReveal.hidden = true; els.qMain.hidden = false;
    els.qLbl.textContent = 'LEVEL ' + q.lv + ' · 주어가 끝나는 단어는?';
    els.qSent.className = 'q-sent' + (q.mode === 'tap' ? ' tap' : '');
    els.qSent.innerHTML = q.words.map((w, i) => q.mode === 'tap'
      ? '<button class="wd" type="button" data-w="' + i + '">' + esc(w) + '</button>' : '<span class="wd plain">' + esc(w) + '</span>').join(' ');
    els.choices.hidden = q.mode !== 'choice';
    els.choices.innerHTML = q.mode === 'choice' ? q.opts.map((wi, i) =>
      '<button class="choice" type="button" data-w="' + wi + '"><span class="k">' + (i + 1) + '</span><span class="t">' + esc(clean(q.words[wi])) + '</span></button>').join('') : '';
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
    const parts = q.words.map((w, i) => i <= q.end
      ? '<span class="sw' + (i === 0 ? ' st' : '') + (i === q.end ? ' en' : '') + '">' + esc(w) + '</span>'
      : '<span class="rw">' + esc(w) + '</span>').join(' ');
    els.qReveal.className = 'q-reveal ' + (good ? 'good' : 'bad');
    els.qReveal.innerHTML = '<span class="tag">' + tag + '</span><div class="sent">' + parts + '</div><div class="why">' + esc(S[q.si].why) + '</div>';
    els.qReveal.hidden = false; els.qMain.hidden = true;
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

  // 해설을 충분히 읽도록: 버튼(또는 Enter/스페이스/→)을 눌러야 다음으로 넘어가요
  function later(fn, label) {
    G.after = () => { G.after = null; fn(); };
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'nextbtn'; b.textContent = label + ' ▶';
    b.onclick = () => { if (G && G.after) G.after(); };
    els.qReveal.appendChild(b);
    setTimeout(() => { try { b.focus({ preventScroll: true }); } catch (e) {} }, 50);
  }
  function markPick(pick, q) {
    els.qSent.querySelectorAll('.wd[data-w]').forEach(b => { b.disabled = true; if (+b.dataset.w === q.end) b.classList.add('right'); else if (+b.dataset.w === pick) b.classList.add('wrong'); });
    for (const b of els.choices.children) { b.disabled = true; if (+b.dataset.w === q.end) b.classList.add('right'); else if (+b.dataset.w === pick) b.classList.add('wrong'); }
  }
  // pick: 고른 단어의 번호(0부터), 시간 초과는 -1
  function resolve(pick, ev) {
    if (lock || !G || !G.q) return;
    lock = true; G.running = false; cancelAnimationFrame(raf); document.body.classList.remove('danger');
    const q = G.q, right = pick === q.end, text = q.words.join(' ');
    markPick(pick, q);
    if (right) {
      G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo);
      let pts = 100, stars = 3;
      if (G.mode !== 'practice') {
        const frac = clamp(G.remain / q.T, 0, 1);
        pts = (100 + Math.round(frac * 100)) * mult() * (q.boss ? 2 : 1);
        if (G.boost > 0) pts *= 2;
        pts = Math.min(2200, pts);
        stars = frac >= 0.5 ? 3 : (frac >= 0.2 ? 2 : 1);
      }
      G.stars += stars;
      G.score += pts; sfx.ok(G.combo);
      if (ev) { const r = els.qcard.getBoundingClientRect(); floatText('+' + pts.toLocaleString(), r.right - 54, r.top + 16); }
      els.hScore.textContent = G.score.toLocaleString();
      comboUI(); els.combo.classList.remove('pop'); void els.combo.offsetWidth; els.combo.classList.add('pop');
      boostRight();
      revealCard(q, true, '정답! ' + (G.mode === 'practice' ? '' : '⭐'.repeat(stars)));
      say(text);
      G.n++;
      later(nextQuestion, '다음 문제');
    } else {
      sfx.bad(); buzz(pick >= 0 ? 80 : 150);
      els.qcard.classList.remove('shake'); void els.qcard.offsetWidth; els.qcard.classList.add('shake');
      G.combo = 0; comboUI(); boostLost();
      if (!G.missed.some(m => m === q.si)) G.missed.push(q.si);
      revealCard(q, false, pick < 0 ? '시간 초과 ⏰ 주어는 여기까지예요' : '아쉬워요! 주어는 여기까지예요');
      if (G.mode === 'practice') { later(nextQuestion, '다음 문제'); return; }
      G.lives--; livesHTML();
      if (G.lives <= 0) { sfx.over(); buzz(250); later(finish, '결과 보기'); return; }
      later(nextQuestion, '다음 문제');
    }
  }
  function onWord(e) {
    const b = e.target.closest('[data-w]'); if (!b || b.disabled) return;
    resolve(+b.dataset.w, e);
  }

  function finish() {
    clearTimeout(nextT); document.body.classList.remove('danger');
    const stageReached = Math.max(0, G.n - 1);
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
    $('#oMeta').innerHTML = (G.mode === 'practice' ? '' : '⭐ ' + G.stars + '개 · 최대 콤보 ' + G.maxCombo + '<br>') +
      (stageReached >= 20 ? '문장 구조 박사님이시네요! 🔥' : stageReached >= 8 ? '꽤 탄탄한 문장 구조 실력이에요 👏' : '한 번 더 하면 더 멀리 갈 수 있어요!');
    const miss = G.missed.slice(0, 12);
    $('#missedBox').hidden = !miss.length;
    $('#missedList').innerHTML = miss.map(i => '<li><b>' + esc(S[i].words.join(' ')) + '</b><span>주어: ' + esc(S[i].sub) + '</span></li>').join('');
    $('#btnShare').hidden = G.mode === 'practice' && stageReached < 1;
    $('#shareHint').textContent = '문구와 링크가 복사돼요';
    setupRankBox();
  }

  function shareText() {
    const label = G.mode === 'daily' ? '오늘의 챌린지 ' + G.date.replace(/-/g, '.') : (G.mode === 'practice' ? '연습 모드' : '도전 모드');
    return '🔍 주어 찾기 게임 · ' + label + '\n' + G.final.stage + '단계 · ' + G.score.toLocaleString() + '점 · 최대 ' + G.maxCombo + '콤보\n나보다 멀리 갈 수 있어? ' + SITE_URL;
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
  const NICK_KEY = 'subjHunterNick';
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
  els.choices.addEventListener('pointerdown', onWord);
  els.qSent.addEventListener('pointerdown', onWord);
  document.addEventListener('keydown', e => {
    if (!G || els.play.hidden) return;
    if (G.after) { if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); G.after(); } return; }
    if (lock) return;
    const k = e.key >= '1' && e.key <= '3' ? +e.key - 1 : -1;
    if (k >= 0 && !els.choices.hidden && els.choices.children[k]) { e.preventDefault(); resolve(+els.choices.children[k].dataset.w); }
  });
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
    G.running = false; cancelAnimationFrame(raf); clearTimeout(nextT); G.after = null; lock = true;
    if (G.mode === 'practice' || G.n > 1) finish(); else { renderRecords(); show('menu'); }
  };
  function soundUI() { const b = $('#soundBtn'); b.textContent = soundOn ? '🔊 소리 켜짐' : '🔇 소리 꺼짐'; b.setAttribute('aria-pressed', String(soundOn)); }
  $('#soundBtn').onclick = () => { soundOn = !soundOn; save('subjHunterSound', soundOn); soundUI(); if (soundOn) sfx.start(); };
  window.addEventListener('resize', () => { if (G && !els.play.hidden) sideAds(true); });
  document.addEventListener('visibilitychange', () => { lastTs = 0; });

  soundUI(); renderRecords();
  window.SubjGame = { get state() { return G; }, build: buildQ, S }; // 점검용
})();
