/* 부스터: 연속으로 맞히면 켜지는 효과(게이지·불꽃 테두리·배너 색). 점수·시간 규칙은 각 게임이 정해요. */
(function () {
  var css = document.createElement('style');
  css.textContent =
    '.bgauge{display:flex;gap:4px;justify-content:center;align-items:center;height:16px;margin:0 auto 6px;max-width:260px}' +
    '.bgauge i{flex:1;max-width:22px;height:6px;border-radius:3px;background:rgba(255,255,255,.14);transition:background .15s}' +
    '.bgauge i.f{background:linear-gradient(90deg,#ffb020,#ff5a1f);box-shadow:0 0 6px #ff8a2a}' +
    '.bgauge.on{max-width:none;height:auto;min-height:22px;gap:2px 8px;flex-wrap:wrap}' +
    '.bgauge.on b{color:#ffb020;font-size:15px;font-weight:900;letter-spacing:.5px;animation:bgp .6s ease-in-out infinite alternate}' +
    '.bgauge.on span{color:#ffd9a0;font-size:13px;font-weight:700}' +
    '@keyframes bgp{from{transform:scale(1)}to{transform:scale(1.08)}}' +
    '@keyframes bgl{from{opacity:.55}to{opacity:1}}' +
    'body.boost::after{content:"";position:fixed;inset:0;pointer-events:none;z-index:2;box-shadow:inset 0 0 70px 10px rgba(255,140,30,.6);animation:bgl .8s ease-in-out infinite alternate}' +
    '.banner.boost{color:#ffb020;text-shadow:0 0 24px rgba(255,120,20,.9),0 4px 20px rgba(0,0,0,.7)}' +
    '@media (prefers-reduced-motion:reduce){body.boost::after,.bgauge.on b{animation:none}}' +
    '@media print{body.boost::after{display:none}}';
  document.head.appendChild(css);
  var g = null, need = 10, active = false;
  function mount() {
    if (g) return true;
    var c = document.getElementById('combo'); if (!c) return false;
    g = document.createElement('div'); g.className = 'bgauge'; g.id = 'bgauge'; g.setAttribute('aria-label', '부스터 게이지');
    c.parentNode.insertBefore(g, c.nextSibling); return true;
  }
  function pips(n) {
    if (!mount()) return;
    var h = ''; for (var i = 0; i < need; i++) h += '<i' + (i < n ? ' class="f"' : '') + '></i>';
    g.className = 'bgauge'; g.innerHTML = h;
  }
  window.Boost = {
    init: function (n) { need = n || 10; pips(0); },
    set: function (n) { if (!active) pips(Math.min(n, need)); },
    start: function (text) {
      if (!mount()) return; active = true;
      document.body.classList.add('boost'); g.className = 'bgauge on';
      g.innerHTML = '<b>🔥 BOOST ×2</b><span id="bleft">' + (text || '') + '</span>';
    },
    left: function (text) { var e = document.getElementById('bleft'); if (e) e.textContent = text; },
    end: function () { active = false; document.body.classList.remove('boost'); pips(0); },
    get on() { return active; }
  };
})();
