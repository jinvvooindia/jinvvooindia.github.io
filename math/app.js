/* 오늘의 수학 - 화면 (문제지 / 정답지 공용) */
(function () {
  'use strict';
  const E = window.MathEngine;
  const $ = (s, r) => (r || document).querySelector(s);
  const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  const BOX = '<span class="box"></span>';
  const CIRC = '<span class="circ"></span>';
  const BLANK_S = '<span class="blank s"></span>';
  const PREF_KEY = 'dailyMathPrefs';
  const PROG_KEY = 'dailyMathProgress';
  const STAMPS = ['🌟', '🚀', '🦄', '🍀', '🐳', '🍩', '🎈', '🐯', '🍎', '🌈'];

  const page = document.body.dataset.page;
  const today = E.todayKST();

  /* ---- 저장소 (실패해도 동작) ---- */
  const load = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) || def; } catch (e) { return def; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 무시 */ } };

  /* ---- 날짜 ---- */
  function validDate(d) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) return false;
    const t = new Date(d + 'T00:00:00Z');
    return !isNaN(t) && t.toISOString().slice(0, 10) === d;
  }
  const fmtDate = d => d.replace(/-/g, '.') + ' (' + WEEK[new Date(d + 'T00:00:00Z').getUTCDay()] + ')';
  const addDays = (d, n) => new Date(new Date(d + 'T00:00:00Z').getTime() + n * 86400000).toISOString().slice(0, 10);

  /* ---- 파라미터 ---- */
  function readParams() {
    const qs = new URLSearchParams(location.search);
    const prefs = load(PREF_KEY, {});
    const bd = document.body.dataset;
    let g = parseInt(qs.get('g') || bd.g || prefs.g, 10);
    let s = parseInt(qs.get('s') || bd.s || prefs.s, 10);
    let d = qs.get('d');
    const invalid = (qs.get('g') !== null && !(g >= 1 && g <= 6)) || (qs.get('s') !== null && !(s === 1 || s === 2)) ||
      (qs.get('d') !== null && !validDate(d));
    if (!(g >= 1 && g <= 6)) g = 3;
    if (!(s === 1 || s === 2)) s = 1;
    if (!validDate(d)) d = today;
    return { g, s, d, invalid };
  }

  /* ---- 문제 표시 ---- */
  function problemQ(p) {
    return '<div class="pq">' + p.q + (p.inbox ? '' : '<span class="blank"></span>') + '</div>';
  }
  function problemA(p) {
    const k = p.chk.k;
    let h;
    if (k === 'eval' || k === 'gcd' || k === 'lcm') h = p.q + ' <span class="ans">' + p.a + '</span>';
    else if (k === 'eq') h = p.q.replace(BOX, '<span class="ans">' + p.a + '</span>');
    else if (k === 'cmp') h = p.q.replace(CIRC, '<span class="circ">' + p.a + '</span>');
    else if (k === 'rem') h = p.q.replace(BLANK_S, '<span class="ans">' + p.chk.q + '</span>').replace(BLANK_S, '<span class="ans">' + p.chk.r + '</span>');
    else h = p.q + ' ' + p.a;
    return '<div class="pq ans-line">' + h + '</div>';
  }
  const TIER = [['기본 문제', ''], ['응용 문제', 't1'], ['도전 문제', 't2']];
  function problemsHTML(r, answers) {
    let out = '', lastTier = -1;
    r.problems.forEach(p => {
      if (p.tier !== lastTier) {
        lastTier = p.tier;
        out += '<li class="tier-label ' + TIER[p.tier][1] + '">' + TIER[p.tier][0] + '</li>';
      }
      out += '<li class="prob"><span class="no">' + p.no + '</span>' + (answers ? problemA(p) : problemQ(p)) + '</li>';
    });
    return '<ol class="problems">' + out + '</ol>';
  }
  /* ---- 오늘의 영어 문장 / 오늘의 천자문 ---- */
  function sentenceHTML(date) {
    const list = window.DAILY_SENTENCES;
    if (!list || !list.length) return '';
    const it = list[E.dayNumber(date) % list.length];
    return '<div class="mission sentence"><div class="tag">오늘의 영어 문장</div><p class="en">' + it[0] + '</p><p class="ko">' + it[1] + '</p></div>';
  }
  function cheonjaHTML(round) {
    const data = window.CHEONJA;
    if (!data || !data.length) return '';
    const idx = (((round - 1) % data.length) + data.length) % data.length;
    const cur = data[idx];
    const start = Math.floor(idx / 4) * 4;
    let phrase = '', sound = '';
    for (let i = start; i < start + 4; i++) {
      phrase += '<span class="' + (i === idx ? 'now' : '') + '">' + data[i][0] + '</span>';
      sound += data[i][2];
    }
    const boxes = '<i></i><i></i><i></i><i></i>';
    return '<section class="cheonja"><div class="cj-char">' + cur[0] + '</div>' +
      '<div class="cj-info"><div class="tag">오늘의 천자문 · ' + (idx + 1) + '번째 글자 (전체 ' + data.length + '자)</div>' +
      '<div class="cj-hun">' + cur[1] + ' <b>' + cur[2] + '</b></div>' +
      '<div class="cj-phrase">' + phrase + ' <small>' + sound + '</small></div></div>' +
      '<div class="cj-write"><span>따라 써 보세요</span><div class="cj-boxes">' + boxes + '</div></div></section>';
  }

  /* ---- QR ---- */
  function qrSVG(text) {
    try {
      const qr = qrcode(0, 'M');
      qr.addData(text);
      qr.make();
      return qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
    } catch (e) { return ''; }
  }
  const answerURL = (g, s, d) => new URL('answer.html?d=' + d + '&g=' + g + '&s=' + s, location.href).href;
  const sheetURL = (g, s, d) => new URL('./?d=' + d + '&g=' + g + '&s=' + s, location.href).href;

  /* ---- 문제지 / 정답지 ---- */
  function sheetHTML(r, answers) {
    const aUrl = answerURL(r.grade, r.sem, r.date);
    const head = '<header class="sheet-head"><div class="sheet-title">오늘의 수학<small>제 ' + r.round + '회' + (answers ? ' · 정답' : '') + '</small></div>' +
      '<div class="sheet-meta"><b>' + r.label + '</b><br>' + fmtDate(r.date) + '<br>' + r.topic + '</div></header>';
    const name = answers ? '' : '<div class="sheet-name">이름 <span></span> 걸린 시간 <span style="min-width:70px"></span> 맞은 개수 <span style="min-width:50px"></span> / 20</div>';
    const top = answers ? '' : sentenceHTML(r.date);
    let foot;
    if (answers) {
      foot = '<div class="sheet-foot"><p><b>채점 방법</b> 틀린 문제는 다시 풀어 보고, 모두 맞았다면 스티커를 붙여 보세요.<br><small>문제는 날짜·학년·학기에 따라 자동으로 만들어져요. · ' + location.host + '</small></p></div>';
    } else {
      foot = '<div class="sheet-foot"><div class="qr" aria-label="정답 확인 QR코드">' + qrSVG(aUrl) + '</div>' +
        '<p><b>정답은 QR로 확인!</b> 다 풀었다면 스마트폰으로 QR코드를 찍어 정답을 확인하세요.<br><small>' + aUrl + '</small></p></div>';
    }
    return head + name + top + problemsHTML(r, answers) + (answers ? '' : cheonjaHTML(r.round)) + foot;
  }

  /* ---- 스티커 ---- */
  const stampOf = d => STAMPS[E.hashStr('stamp|' + d) % STAMPS.length];
  function progress() { return load(PROG_KEY, {}); }
  function renderStickers(g, s, d) {
    const box = $('#stickers'); if (!box) return;
    const key = g + '-' + s, done = new Set((progress()[key]) || []);
    let streak = 0, cur = done.has(d) ? d : addDays(d, -1);
    while (done.has(cur)) { streak++; cur = addDays(cur, -1); }
    $('#stickerStats').innerHTML = '푼 회차 <b>' + done.size + '</b>개 · 연속 <b>' + streak + '</b>일';
    let h = '';
    for (let i = 13; i >= 0; i--) {
      const day = addDays(d, -i);
      const on = done.has(day);
      h += '<div class="stk' + (on ? ' on' : '') + (i === 0 ? ' cur' : '') + '" title="' + day + '">' + (on ? stampOf(day) : '·') + '<small>' + day.slice(5).replace('-', '/') + '</small></div>';
    }
    box.innerHTML = h;
    const b = $('#doneBtn');
    const isDone = done.has(d);
    b.classList.toggle('done', isDone);
    b.textContent = isDone ? '✅ 오늘 다 풀었어요! (누르면 취소)' : '⭐ 다 풀었어요! 스티커 붙이기';
  }
  function toggleDone(g, s, d) {
    const all = progress(), key = g + '-' + s;
    const set = new Set(all[key] || []);
    set.has(d) ? set.delete(d) : set.add(d);
    all[key] = Array.from(set).sort();
    save(PROG_KEY, all);
    renderStickers(g, s, d);
  }

  /* ---- 첫 화면(문제지) ---- */
  function initWorksheet() {
    const p = readParams();
    let state = { g: p.g, s: p.s, d: p.d };
    const dateInput = $('#dateInput');
    dateInput.min = E.LAUNCH; dateInput.max = today;
    if (state.d < E.LAUNCH) state.d = E.LAUNCH;
    if (state.d > today) state.d = today;

    const gradeBtns = $('#gradeBtns'), semBtns = $('#semBtns');
    for (let i = 1; i <= 6; i++) gradeBtns.insertAdjacentHTML('beforeend', '<button type="button" data-g="' + i + '">' + i + '학년</button>');
    semBtns.innerHTML = '<button type="button" data-s="1">1학기</button><button type="button" data-s="2">2학기</button>';

    function draw() {
      gradeBtns.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.g === state.g)));
      semBtns.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.s === state.s)));
      dateInput.value = state.d;
      const r = E.generate({ date: state.d, grade: state.g, sem: state.s });
      $('#sheet').innerHTML = sheetHTML(r, false);
      $('#answerLink').href = answerURL(state.g, state.s, state.d);
      document.title = '오늘의 수학 제' + r.round + '회 · ' + r.label + ' 사칙연산 문제지 (' + state.d + ')';
      save(PREF_KEY, { g: state.g, s: state.s });
      try { history.replaceState(null, '', '?d=' + state.d + '&g=' + state.g + '&s=' + state.s); } catch (e) { /* 무시 */ }
      renderStickers(state.g, state.s, state.d);
    }
    gradeBtns.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { state.g = +b.dataset.g; draw(); } });
    semBtns.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { state.s = +b.dataset.s; draw(); } });
    dateInput.addEventListener('change', () => {
      let v = dateInput.value;
      if (!validDate(v)) v = today;
      if (v < E.LAUNCH) v = E.LAUNCH;
      if (v > today) v = today;
      state.d = v; draw();
    });
    $('#todayBtn').addEventListener('click', () => { state.d = today; draw(); });
    $('#prevBtn').addEventListener('click', () => { const v = addDays(state.d, -1); if (v >= E.LAUNCH) { state.d = v; draw(); } });
    $('#printBtn').addEventListener('click', () => window.print());
    $('#doneBtn').addEventListener('click', () => toggleDone(state.g, state.s, state.d));
    $('#copyBtn').addEventListener('click', () => {
      const url = sheetURL(state.g, state.s, state.d);
      const ok = () => { const b = $('#copyBtn'); const t = b.textContent; b.textContent = '✅ 복사했어요'; setTimeout(() => { b.textContent = t; }, 1500); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, () => window.prompt('이 주소를 복사하세요', url));
      else window.prompt('이 주소를 복사하세요', url);
    });
    draw();
  }

  /* ---- 정답 페이지 ---- */
  function initAnswer() {
    const p = readParams();
    const box = $('#sheet');
    const qs = new URLSearchParams(location.search);
    if (p.invalid || !qs.get('d') || !qs.get('g') || !qs.get('s') || p.d > addDays(today, 1) || p.d < E.LAUNCH) {
      box.className = 'invalid';
      box.innerHTML = '<h2>정답 주소를 확인해 주세요</h2><p>문제지에 있는 QR코드를 다시 찍거나, 아래 버튼으로 문제지 화면에서 정답 보기를 눌러 주세요.</p>' +
        '<p><a class="btn primary" href="./">문제지로 가기</a></p>';
      return;
    }
    const r = E.generate({ date: p.d, grade: p.g, sem: p.s });
    box.innerHTML = sheetHTML(r, true);
    $('#backLink').href = sheetURL(p.g, p.s, p.d);
    document.title = '정답 · 오늘의 수학 제' + r.round + '회 · ' + r.label + ' (' + p.d + ')';
    $('#printBtn').addEventListener('click', () => window.print());
  }

  if (page === 'answer') initAnswer(); else initWorksheet();
})();
