/* 공통 사이트 메뉴 — 얇은 바(현재 위치 + 전체 사이트 버튼) + 한 화면에 다 보이는 아이콘 창. 사이트를 추가하면 SITES만 고치면 됩니다. */
(function () {
  if (window.__sitenav) return; window.__sitenav = true;
  var GROUPS = [['🎮 게임', ['game']], ['📚 공부 · 블로그 · 쇼핑', ['learn', 'blog', 'shop']]];
  var SITES = [
    { path: '/', ico: '📘', name: '하루영어 20', grp: 'learn' },
    { path: '/talk/', ico: '🧳', name: '장소별 영어회화', grp: 'learn' },
    { path: '/math/', ico: '➗', name: '오늘의 수학', grp: 'learn' },
    { path: '/odd/', ico: '👀', name: '다른 하나 찾기', grp: 'game' },
    { path: '/suneung/', ico: '⚡', name: '영어 단어 게임', grp: 'game' },
    { path: '/snake3d/', ico: '🐛', name: '단어 지렁이', grp: 'game' },
    { path: '/subject/', ico: '🔍', name: '주어 찾기 게임', grp: 'game' },
    { path: '/history/', ico: '🏯', name: '한국사 퀴즈', grp: 'game' },
    { path: '/modal/', ico: '⚖️', name: '조동사 찾기 게임', grp: 'game' },
    { path: '/calc/', ico: '🧮', name: '사칙연산 게임', grp: 'game' },
    { path: '/capital/', ico: '🌍', name: '수도 찾기 게임', grp: 'game' },
    { path: '/flag/', ico: '🚩', name: '국기 맞추기 게임', grp: 'game' },
    { path: '/expression/', ico: '💬', name: '영어 표현 찾기 게임', grp: 'game' },
    { path: '/papercraft-roadtrip/game.html', ico: '🚐', name: '웅덩이 피하기', grp: 'game' },
    { path: '/fridge/', ico: '🐭', name: '쥐가 가져갔어!', grp: 'game' },
    { path: '/amoeba/', ico: '🦠', name: '아메바 키우기', grp: 'game' },
    { path: '/mallang/', ico: '🍡', name: '조물조물 말랑이', grp: 'game' },
    { path: '/earth/', ico: '✈️', name: '지구동네', grp: 'game' },
    { path: '/earth-mini/', ico: '🏘️', name: '지구동네 미니어처', grp: 'game' },
    { path: '/blog/', ico: '📝', name: '운영자 블로그', grp: 'blog' },
    { path: '/hotdeal/', ico: '🔥', name: '쿠팡 핫딜 소개소', grp: 'shop' }
  ];
  var p = location.pathname.replace(/index\.html$/, '');
  var cur = SITES[0];
  SITES.forEach(function (s) { if (s.path !== '/' && p.indexOf(s.path) === 0) cur = s; });

  var css = document.createElement('style');
  css.textContent =
    '#sitenav{position:relative;z-index:50;background:#14162a;border-bottom:1px solid rgba(255,255,255,.08);font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic",sans-serif}' +
    '#sitenav .sn-bar{max-width:980px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 12px}' +
    '#sitenav .sn-cur{display:flex;align-items:center;gap:8px;color:#fff;font-size:16px;font-weight:800;text-decoration:none;min-width:0}' +
    '#sitenav .sn-cur span:last-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '#sitenav .sn-btn{flex:0 0 auto;display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 14px;border-radius:999px;border:0;background:#ffd60a;color:#14162a;font:800 14px/1 inherit;font-family:inherit;cursor:pointer;animation:sn-pulse 2s ease-out infinite}' +
    '@keyframes sn-pulse{0%{box-shadow:0 0 0 0 rgba(255,214,10,.7)}70%{box-shadow:0 0 0 10px rgba(255,214,10,0)}100%{box-shadow:0 0 0 0 rgba(255,214,10,0)}}' +
    '@media (prefers-reduced-motion:reduce){#sitenav .sn-btn{animation:none}}' +
    '#sitenav .sn-btn:hover{background:#ffe55c}' +
    '#sitenav .sn-panel{box-sizing:border-box;width:min(560px,calc(100vw - 16px));max-width:none;max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px);margin:auto;padding:0;border:1px solid rgba(255,255,255,.16);border-radius:20px;background:#14162a;color:#fff;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}' +
    '#sitenav .sn-panel::backdrop{background:rgba(0,0,0,.6)}' +
    'html:has(#sn-panel[open]){overflow:hidden}' +
    '#sitenav .sn-pin{padding:0 10px 12px}' +
    '#sitenav .sn-top{position:sticky;top:0;display:flex;align-items:center;justify-content:space-between;padding:8px 0 4px 4px;background:#14162a;font-size:16px;font-weight:800}' +
    '#sitenav .sn-x{min-width:44px;min-height:44px;border:0;border-radius:12px;background:rgba(255,255,255,.1);color:#fff;font:800 18px/1 sans-serif;cursor:pointer}' +
    '#sitenav h3{margin:8px 4px 6px;color:#9aa1c9;font-size:12.5px;font-weight:700}' +
    '#sitenav .sn-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}' +
    '#sitenav .sn-grid a{display:flex;flex-direction:column;align-items:center;gap:4px;min-height:72px;box-sizing:border-box;padding:8px 2px 6px;border-radius:12px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.05);color:#fff;text-decoration:none;text-align:center}' +
    '#sitenav .sn-grid a:hover{background:rgba(255,255,255,.14)}' +
    '#sitenav .sn-grid a.on{border-color:#ffd60a;background:rgba(255,214,10,.14)}' +
    '#sitenav .sn-ico{font-size:24px;line-height:1.1}' +
    '#sitenav .sn-t{font-size:12px;font-weight:700;line-height:1.25;word-break:keep-all}' +
    '#sitenav .sn-stat{max-width:980px;margin:0 auto;padding:0 14px 7px;color:#9aa1c9;font-size:11.5px;line-height:1.5;text-align:center}' +
    'body.playing #sitenav{display:none}' +
    '#sn-stat.sn-bottom{background:#14162a;color:#9aa1c9;font-size:11.5px;line-height:1.5;text-align:center;padding:12px 14px calc(12px + env(safe-area-inset-bottom));font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic",sans-serif}' +
    '#sn-quick{display:block;background:#f6f7fb;border-top:1px solid #e8ebf1;border-bottom:1px solid #e8ebf1;padding:14px 12px 16px;font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic",sans-serif}' +
    '#sn-quick .sq-in{max-width:980px;margin:0 auto}' +
    '#sn-quick .sq-h{display:flex;justify-content:space-between;align-items:baseline;margin:0 2px 10px;color:#202633;font-size:15px;font-weight:800}' +
    '#sn-quick .sq-h small{font-size:12px;font-weight:700;color:#3157f6}' +
    '#sn-quick .sq-grid{display:flex;gap:8px;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none;padding-bottom:2px}' +
    '#sn-quick .sq-grid::-webkit-scrollbar{display:none}' +
    '#sn-quick a{flex:0 0 auto;display:flex;align-items:center;gap:6px;min-height:44px;padding:9px 14px;border:1px solid #e2e6ef;border-radius:14px;background:#fff;color:#202633;text-decoration:none;scroll-snap-align:start}' +
    '#sn-quick a:active{transform:translateY(1px)}' +
    '#sn-quick .sq-i{font-size:19px;line-height:1}' +
    '#sn-quick .sq-n{font-size:13px;font-weight:700;white-space:nowrap}' +
    '@media (min-width:720px){#sn-quick .sq-h small{display:none}#sn-quick .sq-grid{display:grid;grid-template-columns:repeat(5,1fr);overflow:visible}#sn-quick a{flex-direction:column;justify-content:center;min-height:76px;padding:8px 3px;text-align:center}#sn-quick .sq-i{font-size:26px}#sn-quick .sq-n{font-size:12px;white-space:normal;word-break:keep-all}}' +
    '#sn-cp{max-width:680px;min-height:140px;margin:14px auto 0;overflow:hidden;text-align:center}' +
    '#sn-cp iframe{max-width:100%}' +
    '#sn-quick p.sq-ad{margin:6px 0 0;text-align:center;color:#7b8493;font-size:11px;font-weight:400}' +
    '@media print{#sitenav,#sn-quick,#sn-stat{display:none!important}}';
  document.head.appendChild(css);

  var nav = document.createElement('nav');
  nav.id = 'sitenav'; nav.setAttribute('aria-label', '사이트 메뉴');
  var h = '<div class="sn-bar"><a class="sn-cur" href="' + cur.path + '"><span aria-hidden="true">' + cur.ico + '</span><span>' + cur.name + '</span></a>' +
    '<button type="button" class="sn-btn" id="sn-btn" aria-haspopup="dialog" aria-controls="sn-panel">☰ 전체 사이트</button></div>' +
    '<dialog class="sn-panel" id="sn-panel" aria-label="전체 사이트"><div class="sn-pin"><div class="sn-top">전체 사이트<button type="button" class="sn-x" aria-label="닫기">✕</button></div>';
  GROUPS.forEach(function (g) {
    h += '<h3>' + g[0] + '</h3><div class="sn-grid">';
    SITES.forEach(function (s) {
      if (g[1].indexOf(s.grp) < 0) return;
      h += '<a href="' + s.path + '"' + (s === cur ? ' class="on" aria-current="page"' : '') + '><span class="sn-ico" aria-hidden="true">' + s.ico + '</span><span class="sn-t">' + s.name + '</span></a>';
    });
    h += '</div>';
  });
  nav.innerHTML = h + '</div></dialog><div class="sn-stat" id="sn-stat" hidden></div>';

  function mount() {
    document.body.insertBefore(nav, document.body.firstChild);
    if (cur.path === '/') {
      var quick = document.createElement('nav');
      quick.id = 'sn-quick'; quick.setAttribute('aria-label', '다른 사이트 바로가기');
      quick.innerHTML = '<div class="sq-in"><p class="sq-h">공부 끝! 쉬어가기 <small>옆으로 밀어 보세요 ›</small></p><div class="sq-grid">' + SITES.slice(1).map(function (s) {
        return '<a href="' + s.path + '"><span class="sq-i" aria-hidden="true">' + s.ico + '</span><span class="sq-n">' + s.name + '</span></a>';
      }).join('') + '</div><div id="sn-cp" role="complementary" aria-label="쿠팡 파트너스 광고"></div>' +
        '<p class="sq-ad">이 배너는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</p></div>';
      // 수정안 2: 바로가기 줄과 배너는 하루영어 첫 화면(.hero) 아래에. hero 가 없으면 메뉴 바로 아래
      var hero = document.querySelector('main .hero');
      if (hero) hero.parentNode.insertBefore(quick, hero.nextSibling); else nav.parentNode.insertBefore(quick, nav.nextSibling);
      // 쿠팡 파트너스 다이나믹 배너 (홈 메뉴 아래). g.js 의 container 옵션으로 #sn-cp 안에 넣는다
      var gs = document.createElement('script'); gs.src = 'https://ads-partners.coupang.com/g.js'; gs.async = true;
      gs.onload = function () { new PartnersCoupang.G({ id: 1069554, template: 'carousel', trackingCode: 'AF1293721', width: '680', height: '140', tsource: '', container: '#sn-cp' }); };
      document.head.appendChild(gs);
      var stat = nav.querySelector('#sn-stat'); stat.className = 'sn-bottom';
      var place = function () { document.body.appendChild(stat); };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', place); else place();
    }
    var panel = nav.querySelector('#sn-panel');
    nav.querySelector('#sn-btn').addEventListener('click', function () { panel.showModal(); });
    // 바깥 어두운 곳, ✕, 링크를 누르면 닫힘 (Esc는 dialog 기본 동작)
    panel.addEventListener('click', function (e) { if (e.target === panel || e.target.closest('.sn-x, a')) panel.close(); });
    // 창이 열린 동안 누른 키가 게임으로 전달되지 않게
    panel.addEventListener('keydown', function (e) { e.stopPropagation(); });
    var vs = document.createElement('script'); vs.src = '/visits.js'; vs.async = true; document.head.appendChild(vs);
    if (cur.grp === 'learn' || cur.path === '/') { var cp = document.createElement('script'); cp.src = '/coupang.js'; cp.async = true; document.head.appendChild(cp); }
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
