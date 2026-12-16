/* 공통 사이트 메뉴 — 모든 페이지 맨 위에 붙는 얇은 바. 사이트를 추가하면 SITES만 고치면 됩니다. */
(function () {
  if (window.__sitenav) return; window.__sitenav = true;
  var SITES = [
    { path: '/', ico: '📘', name: '하루영어', grp: 'learn' },
    { path: '/math/', ico: '➗', name: '오늘의 수학', grp: 'learn' },
    { path: '/odd/', ico: '👀', name: '다른 하나 찾기', grp: 'game' },
    { path: '/suneung/', ico: '⚡', name: '수능 단어 번개', grp: 'game' },
    { path: '/snake/', ico: '🐛', name: '단어 지렁이', grp: 'game' },
    { path: '/subject/', ico: '🔍', name: '주어 수사대', grp: 'game' }
  ];
  var p = location.pathname.replace(/index\.html$/, '');
  var cur = '/';
  SITES.forEach(function (s) { if (s.path !== '/' && p.indexOf(s.path) === 0) cur = s.path; });

  var css = document.createElement('style');
  css.textContent =
    '#sitenav{position:relative;z-index:50;background:#14162a;border-bottom:1px solid rgba(255,255,255,.08);font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic",sans-serif}' +
    '#sitenav .sn-in{max-width:980px;margin:0 auto;display:flex;gap:6px;align-items:center;padding:7px 12px;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}' +
    '#sitenav .sn-in::-webkit-scrollbar{display:none}' +
    '#sitenav a{flex:0 0 auto;display:inline-flex;align-items:center;gap:5px;padding:7px 12px;border-radius:999px;color:#c9cde6;font-size:13.5px;font-weight:600;text-decoration:none;white-space:nowrap;line-height:1;border:1px solid transparent}' +
    '#sitenav a:hover{background:rgba(255,255,255,.08);color:#fff}' +
    '#sitenav a.on{background:#fff;color:#14162a;border-color:#fff}' +
    '#sitenav .sn-sep{flex:0 0 auto;width:1px;height:16px;background:rgba(255,255,255,.18);margin:0 2px}' +
    '#sitenav .sn-stat{max-width:980px;margin:0 auto;padding:0 14px 7px;color:#9aa1c9;font-size:11.5px;line-height:1.5;text-align:center}' +
    'body.playing #sitenav{display:none}' +
    '@media print{#sitenav{display:none!important}}';
  document.head.appendChild(css);

  var nav = document.createElement('nav');
  nav.id = 'sitenav'; nav.setAttribute('aria-label', '사이트 메뉴');
  var h = '<div class="sn-in">', last = '';
  SITES.forEach(function (s) {
    if (last && s.grp !== last) h += '<span class="sn-sep" aria-hidden="true"></span>';
    last = s.grp;
    h += '<a href="' + s.path + '"' + (s.path === cur ? ' class="on" aria-current="page"' : '') + '><span aria-hidden="true">' + s.ico + '</span>' + s.name + '</a>';
  });
  nav.innerHTML = h + '</div><div class="sn-stat" id="sn-stat" hidden></div>';

  function mount() {
    document.body.insertBefore(nav, document.body.firstChild);
    var vs = document.createElement('script'); vs.src = '/visits.js'; vs.async = true; document.head.appendChild(vs);
    var on = nav.querySelector('a.on'), box = nav.firstChild;
    if (on && box.scrollWidth > box.clientWidth) box.scrollLeft = Math.max(0, on.offsetLeft - 44);
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
