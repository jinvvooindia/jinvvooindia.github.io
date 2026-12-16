/* 공통 광고 — 자리 종류별로 화면 크기에 맞는 배너를 고릅니다. (iframe 안에서 불러와 서로 간섭 없음, 화면에 가까워질 때 불러옴)
   top : PC 728x90 / 폰 320x50        strip: 폭 520 이상 468x60 / 그 미만 320x50
   rect : 300x250                      side : 160x600 (화면 높이 700 미만이면 160x300) */
(function () {
  var AD = {
    '728x90': '12bf72cc78b828f94133d421df6ad411',
    '468x60': 'ab34514140c0556a2a6af8d583d7ffc2',
    '300x250': '3cf745e7faa978e3a4838e7cc54a0d48',
    '160x600': 'fd59f375370a092703969b4af04c0cdb',
    '160x300': '17e6b502f73632b4a375b5d76a1c4cdd',
    '320x50': '6546ba0f00d8dae571be5eb748344f7f'
  };
  function size(type) {
    var w = window.innerWidth, h = window.innerHeight;
    if (type === 'top') return w >= 768 ? '728x90' : '320x50';
    if (type === 'strip') return w >= 520 ? '468x60' : '320x50';
    if (type === 'side') return h >= 700 ? '160x600' : '160x300';
    return '300x250';
  }
  function frame(type) {
    var s = size(type), k = AD[s], d = s.split('x'), W = +d[0], H = +d[1];
    var f = document.createElement('iframe');
    f.width = W; f.height = H; f.title = '광고'; f.setAttribute('scrolling', 'no'); f.setAttribute('frameborder', '0');
    f.setAttribute('loading', 'lazy'); f.style.cssText = 'display:block;border:0;width:' + W + 'px;height:' + H + 'px;max-width:100%';
    f.srcdoc = '<!doctype html><body style="margin:0;background:transparent"><script>atOptions={"key":"' + k + '","format":"iframe","height":' + H + ',"width":' + W + ',"params":{}};<\/script><script data-cfasync="false" src="https://bauval.org/22/' + k + '"><\/script></body>';
    f.__size = [W, H];
    return f;
  }
  var css = document.createElement('style');
  css.textContent = '.adbox{display:flex;justify-content:center;align-items:center;margin:16px auto;max-width:100%;overflow:hidden}.adbox[hidden]{display:none}@media print{.adbox{display:none!important}}';
  document.head.appendChild(css);

  function fill(el) {
    if (el.__filled) return; el.__filled = true;
    var f = frame(el.getAttribute('data-ad') || 'rect');
    el.style.minHeight = f.__size[1] + 'px'; el.appendChild(f);
  }
  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); fill(e.target); } });
  }, { rootMargin: '300px' }) : null;
  function scan() {
    var list = document.querySelectorAll('.adbox[data-ad]');
    for (var i = 0; i < list.length; i++) {
      var el = list[i]; if (el.__seen) continue; el.__seen = true;
      var h = +(size(el.getAttribute('data-ad')).split('x')[1]); el.style.minHeight = h + 'px';
      if (io) io.observe(el); else fill(el);
    }
  }
  window.SiteAds = { frame: frame, size: size, scan: scan };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan); else scan();
})();
