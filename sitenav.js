/* 공통 사이트 메뉴 — 얇은 바(현재 위치 + 전체 사이트 버튼) + 펼침 카드 목록. 사이트를 추가하면 SITES만 고치면 됩니다. */
(function () {
  if (window.__sitenav) return; window.__sitenav = true;
  var GROUPS = { learn: '📚 공부', game: '🎮 게임', blog: '📝 블로그', shop: '🛒 쇼핑' };
  var SITES = [
    { path: '/', ico: '📘', name: '하루영어 20', desc: '하루 20개, 120일 영어 단어', grp: 'learn' },
    { path: '/math/', ico: '➗', name: '오늘의 수학', desc: '매일 새 초등 연산 문제지', grp: 'learn' },
    { path: '/odd/', ico: '👀', name: '다른 하나 찾기', desc: '다른 그림 딱 하나 찾기', grp: 'game' },
    { path: '/suneung/', ico: '⚡', name: '영어 단어 게임', desc: '뜻 보고 영어 단어 고르기', grp: 'game' },
    { path: '/snake3d/', ico: '🐛', name: '단어 지렁이', desc: '알파벳 먹어 철자 완성', grp: 'game' },
    { path: '/subject/', ico: '🔍', name: '주어 찾기 게임', desc: '영어 문장의 주어 찾기', grp: 'game' },
    { path: '/history/', ico: '🏯', name: '한국사 퀴즈', desc: '한국사 키워드 4지선다', grp: 'game' },
    { path: '/modal/', ico: '⚖️', name: '조동사 찾기 게임', desc: 'would·could·should 구분', grp: 'game' },
    { path: '/calc/', ico: '🧮', name: '사칙연산 게임', desc: '사칙연산 4지선다 스피드', grp: 'game' },
    { path: '/capital/', ico: '🌍', name: '수도 찾기 게임', desc: '세계 수도 4지선다', grp: 'game' },
    { path: '/flag/', ico: '🚩', name: '국기 맞추기 게임', desc: '국기 보고 나라 맞히기', grp: 'game' },
    { path: '/expression/', ico: '💬', name: '영어 표현 찾기 게임', desc: '원어민 일상 표현 빈칸 퀴즈', grp: 'game' },
    { path: '/papercraft-roadtrip/game.html', ico: '🚐', name: '웅덩이 피하기', desc: '종이 세상 운전, 돌·웅덩이 피하기', grp: 'game' },
    { path: '/fridge/', ico: '🐭', name: '쥐가 가져갔어!', desc: '냉장고에서 달라진 칸 찾기', grp: 'game' },
    { path: '/amoeba/', ico: '🦠', name: '아메바 키우기', desc: '먹고 크고 둘로 나뉘는 현미경 게임', grp: 'game' },
    { path: '/mallang/', ico: '🍡', name: '조물조물 말랑이', desc: '누르고 늘이는 촉감 게임', grp: 'game' },
    { path: '/blog/', ico: '📝', name: '운영자 블로그', desc: '생활 정보·육아·상식 최신 글', grp: 'blog' },
    { path: '/hotdeal/', ico: '🔥', name: '쿠팡 핫딜 소개소', desc: '지금 살 만한 쿠팡 딜 모음', grp: 'shop' }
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
    '#sitenav .sn-btn .sn-car{display:inline-block;animation:sn-bob 1.2s ease-in-out infinite}' +
    '@keyframes sn-pulse{0%{box-shadow:0 0 0 0 rgba(255,214,10,.7)}70%{box-shadow:0 0 0 10px rgba(255,214,10,0)}100%{box-shadow:0 0 0 0 rgba(255,214,10,0)}}' +
    '@keyframes sn-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(3px)}}' +
    '@media (prefers-reduced-motion:reduce){#sitenav .sn-btn,#sitenav .sn-btn .sn-car{animation:none}}' +
    '#sitenav .sn-btn:hover{background:#ffe55c}' +
    '#sitenav .sn-btn[aria-expanded="true"]{background:#fff;color:#14162a;animation:none}' +
    '#sitenav .sn-panel{position:absolute;left:0;right:0;top:100%;background:#14162a;border-bottom:1px solid rgba(255,255,255,.14);box-shadow:0 14px 30px rgba(0,0,0,.45);max-height:calc(100vh - 56px);overflow-y:auto}' +
    '#sitenav .sn-panel[hidden]{display:none}' +
    '#sitenav .sn-pin{max-width:980px;margin:0 auto;padding:6px 12px 14px}' +
    '#sitenav h3{margin:12px 2px 8px;color:#9aa1c9;font-size:12.5px;font-weight:700;letter-spacing:.3px}' +
    '#sitenav .sn-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}' +
    '@media (max-width:420px){#sitenav .sn-grid{grid-template-columns:1fr}}' +
    '#sitenav .sn-grid a{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:#fff;text-decoration:none;min-height:52px}' +
    '#sitenav .sn-grid a:hover{background:rgba(255,255,255,.12)}' +
    '#sitenav .sn-grid a.on{border-color:#ffd60a;background:rgba(255,214,10,.12)}' +
    '#sitenav .sn-ico{font-size:24px;flex:0 0 auto}' +
    '#sitenav .sn-t{display:block;font-size:15px;font-weight:800;line-height:1.25}' +
    '#sitenav .sn-d{display:block;font-size:12px;color:#aeb4d8;line-height:1.35;margin-top:1px}' +
    '#sitenav .sn-now{margin-left:auto;font-size:11px;font-weight:800;color:#ffd60a;flex:0 0 auto}' +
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
    '<button type="button" class="sn-btn" id="sn-btn" aria-expanded="false" aria-controls="sn-panel">☰ 전체 사이트 펼치기 <span class="sn-car" aria-hidden="true">▾</span></button></div>' +
    '<div class="sn-panel" id="sn-panel" hidden><div class="sn-pin">';
  Object.keys(GROUPS).forEach(function (g) {
    h += '<h3>' + GROUPS[g] + '</h3><div class="sn-grid">';
    SITES.forEach(function (s) {
      if (s.grp !== g) return;
      var on = s === cur;
      h += '<a href="' + s.path + '"' + (on ? ' class="on" aria-current="page"' : '') + '><span class="sn-ico" aria-hidden="true">' + s.ico + '</span><span><span class="sn-t">' + s.name + '</span><span class="sn-d">' + s.desc + '</span></span>' + (on ? '<span class="sn-now">현재</span>' : '') + '</a>';
    });
    h += '</div>';
  });
  nav.innerHTML = h + '</div></div><div class="sn-stat" id="sn-stat" hidden></div>';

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
    var btn = nav.querySelector('#sn-btn'), panel = nav.querySelector('#sn-panel');
    function set(open) { panel.hidden = !open; btn.setAttribute('aria-expanded', open ? 'true' : 'false'); btn.innerHTML = open ? '✕ 닫기' : '☰ 전체 사이트 펼치기 <span class="sn-car" aria-hidden="true">▾</span>'; }
    btn.addEventListener('click', function (e) { e.stopPropagation(); set(panel.hidden); });
    document.addEventListener('click', function (e) { if (!panel.hidden && !nav.contains(e.target)) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
    var vs = document.createElement('script'); vs.src = '/visits.js'; vs.async = true; document.head.appendChild(vs);
    if (cur.grp === 'learn' || cur.path === '/') { var cp = document.createElement('script'); cp.src = '/coupang.js'; cp.async = true; document.head.appendChild(cp); }
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
