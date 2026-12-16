/* 쿠팡 파트너스 배너 — 하루영어·오늘의 수학 페이지에만 푸터 위에 표시 (게임·개인정보·문의 페이지에는 표시 안 함) */
(function () {
  if (window.__coupang) return; window.__coupang = true;
  var p = location.pathname;
  var ok = /^\/(index\.html)?$/.test(p) || /^\/day-\d+\.html$/.test(p) || /^\/math\/(index\.html|g\d-\d\.html)?$/.test(p);
  if (!ok) return;
  var SRC = 'https://coupa.ng/crW6U0';
  var css = document.createElement('style');
  css.textContent =
    '#cp-box{box-sizing:border-box;width:calc(100% - 32px);max-width:720px;margin:28px auto;padding:14px 16px 12px;border:1px solid #e8ebf1;border-radius:14px;background:#fff;text-align:center;font-family:"Noto Sans KR",Arial,sans-serif}' +
    '#cp-box .cp-t{font-size:13px;font-weight:700;color:#202633;margin-bottom:10px}' +
    '#cp-box iframe{display:block;margin:0 auto;border:0;max-width:100%}' +
    '#cp-box .cp-n{margin:10px 0 0;font-size:11.5px;line-height:1.5;color:#7b8493}' +
    '@media print{#cp-box{display:none!important}}';
  document.head.appendChild(css);
  var box = document.createElement('aside');
  box.id = 'cp-box'; box.setAttribute('aria-label', '쿠팡 파트너스 광고');
  box.innerHTML = '<div class="cp-t">쿠팡 추천 상품</div><div class="cp-f" style="min-height:240px"></div>' +
    '<p class="cp-n">이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</p>';
  function load() {
    var f = box.querySelector('.cp-f'); if (f.firstChild) return;
    var i = document.createElement('iframe');
    i.src = SRC; i.width = 120; i.height = 240; i.setAttribute('frameborder', '0'); i.setAttribute('scrolling', 'no');
    i.setAttribute('referrerpolicy', 'unsafe-url'); i.setAttribute('title', '쿠팡 파트너스 상품 배너');
    f.appendChild(i);
  }
  function mount() {
    var foot = document.querySelector('footer');
    if (foot && foot.parentNode) foot.parentNode.insertBefore(box, foot); else document.body.appendChild(box);
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); load(); } }, { rootMargin: '300px' });
      io.observe(box);
    } else load();
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
