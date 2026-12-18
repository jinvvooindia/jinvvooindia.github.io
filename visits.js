/* 방문자 수: 사이트별로 브라우저당 하루 1회만 세고(개인정보 없음), 메뉴 바 아래에 보여줘요. */
(function () {
  var P = 'odd-one-out-da5b2', K = 'AIzaSyB8F_J3GXKMmBbI3nktvjGdkOtIuaOQQhc';
  var DOC = 'projects/' + P + '/databases/(default)/documents/';
  var API = 'https://firestore.googleapis.com/v1/' + DOC;
  var p = location.pathname, site = 'root', label = '하루영어';
  if (p.indexOf('/math/') === 0) { site = 'math'; label = '오늘의 수학'; }
  else if (p.indexOf('/odd/') === 0) { site = 'odd'; label = '다른 하나 찾기'; }
  else if (p.indexOf('/suneung/') === 0) { site = 'suneung'; label = '영어 단어 게임'; }
  else if (p.indexOf('/snake/') === 0 || p.indexOf('/snake3d/') === 0) { site = 'snake'; label = '단어 지렁이'; }
  else if (p.indexOf('/subject/') === 0) { site = 'subject'; label = '주어 찾기 게임'; }
  else if (p.indexOf('/history/') === 0) { site = 'history'; label = '한국사 퀴즈'; }
  else if (p.indexOf('/modal/') === 0) { site = 'modal'; label = '조동사 찾기 게임'; }
  else if (p.indexOf('/calc/') === 0) { site = 'calc'; label = '사칙연산 게임'; }
  else if (p.indexOf('/capital/') === 0) { site = 'capital'; label = '수도 찾기 게임'; }
  else if (p.indexOf('/flag/') === 0) { site = 'flag'; label = '국기 맞추기 게임'; }
  else if (p.indexOf('/expression/') === 0) { site = 'expression'; label = '영어 표현 찾기 게임'; }
  var live = location.hostname === 'jinvvooindia.github.io' || window.__VZ_TEST;
  if (!live) return;
  var today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  var flag = 'vz:' + site + ':' + today;
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function commit(id) {
    var ft = [{ fieldPath: 'all', increment: { integerValue: '1' } }, { fieldPath: site, increment: { integerValue: '1' } }];
    return fetch(API.replace(DOC, '') + DOC.replace(/\/$/, '') + ':commit?key=' + K, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ writes: [{ transform: { document: DOC + 'visits/' + id, fieldTransforms: ft } }] })
    }).then(function (r) { if (!r.ok) throw new Error('x'); });
  }
  function read(id) {
    return fetch(API + 'visits/' + id + '?key=' + K).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  var num = function (d, f) { return d && d.fields && d.fields[f] ? (+d.fields[f].integerValue || 0) : 0; };
  var fmt = function (n) { return n.toLocaleString('ko-KR'); };
  function show() {
    Promise.all([read('total'), read('d-' + today)]).then(function (r) {
      var t = r[0], d = r[1];
      if (!t && !d) return;
      var box = document.getElementById('sn-stat'); if (!box) return;
      box.textContent = '👥 전체 오늘 ' + fmt(num(d, 'all')) + ' · 누적 ' + fmt(num(t, 'all')) +
        ' | ' + label + ' 오늘 ' + fmt(num(d, site)) + ' · 누적 ' + fmt(num(t, site));
      box.hidden = false;
    });
  }
  function run() {
    if (lsGet(flag)) { show(); return; }
    Promise.all([commit('total'), commit('d-' + today)]).then(function () { lsSet(flag, '1'); }).catch(function () {}).then(show);
  }
  setTimeout(run, 1200);
})();
