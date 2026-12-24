"""deals.json → index.html 에 딜 목록·TOP 5·날짜·개수를 미리 써 넣는다 (검색 로봇이 자바스크립트 없이 읽도록).
deals.json 을 고칠 때마다 실행: python hotdeal/build.py
화면의 탭·정렬·검색은 그대로 index.html 의 자바스크립트가 deals.json 을 읽어 다시 그린다.
shortcut: 카드 HTML 이 index.html 의 card() 와 두 벌이다. 카드 모양을 바꾸면 둘 다 고칠 것."""
import json, math, re, pathlib
from html import escape as e

HERE = pathlib.Path(__file__).parent
SHOW = 10  # 화면에 보일 딜 수: 가장 최근 10개. 오래된 딜은 deals.json 에 남지만 안 보인다
TINT = {'가전·디지털': '#DCE6F7', '생활·주방': '#E3F0E2', '식품·음료': '#F7E6D4', '건강·뷰티': '#F6DCE4', '취미·완구': '#EFE3F6', '패션·잡화': '#E6E4DE'}
OK_URL = re.compile(r'^https://(coupa\.ng|link\.coupang\.com|(www\.|m\.)?coupang\.com)/')
CHECK = ('<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0F6B4A" stroke-width="2.4" '
         'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>')


def pct(x):  # index.html 의 pct() 와 같은 규칙: 기존가 → 와우가
    return math.floor((1 - x['wow'] / x['was']) * 100 + 0.5) if x['was'] > 0 and 0 < x['wow'] < x['was'] else 0


def md(d):
    p = str(d).split('-')
    return f'{int(p[1])}/{int(p[2])}' if len(p) == 3 else d


def won(n):
    return f'{n:,}원'


def sell(x):  # index.html 의 sell() 과 같은 모양
    if not x.get('pitch'):
        return ''
    return (f'<div class="sell"><b class="hook">{e(x["pitch"])}</b><ul>' + ''.join(f'<li>{e(r)}</li>' for r in x.get('reasons', [])) + '</ul>'
            + (f'<p><b>이런 분께</b> {e(x["who"])}</p>' if x.get('who') else '')
            + (f'<p class="con"><b>알고 사세요</b> {e(x["con"])}</p>' if x.get('con') else '') + '</div>')


def card(x):
    p, ok = pct(x), bool(OK_URL.match(x.get('url') or ''))
    u = e(x.get('url') or '')
    title = f'<a href="{u}" target="_blank" rel="sponsored noopener">{e(x["title"])}</a>' if ok else e(x['title'])
    return (
        '<article class="deal card">'
        f'<div class="thumb" style="background:{TINT.get(x["cat"], "#EFEDE7")}" aria-hidden="true">{e(x["cat"])}</div>'
        '<div class="body"><div class="chips"><span class="chip st">쿠팡</span>'
        + (f'<span class="chip">{e(x["tag"])}</span>' if x.get('tag') else '') + '</div>'
        f'<h2>{title}</h2>{sell(x)}<div class="extra">{e(" · ".join(filter(None, ["근거: " + (x.get("why") or x.get("tag") or "확인 중"), x.get("extra")])))}</div>'
        f'<div class="chk"><span>{CHECK}가격 확인 {e(md(x["checked"]))}</span>'
        '<a href="/contact.html">정보가 다르면 알려주세요</a></div></div>'
        '<div class="price"><div>'
        + (f'<div class="was"><span class="sr">기존가 </span>{won(x["was"])}</div>' if x['was'] else '')
        + f'<div class="now">{won(x["wow"])}</div>'
        f'<div class="note">{e((x.get("cond") or "와우가") + " · 일반 " + won(x["normal"]) if x["normal"] else x.get("cond") or "핫딜가")}</div></div>'
        '<div class="act">' + (f'<span class="off">{p}%↓</span>' if p else '') + '<span class="pt">쿠팡 파트너스</span>'
        + (f'<a class="buy" href="{u}" target="_blank" rel="sponsored noopener">쿠팡에서 보기</a>' if ok
           else '<span class="buy" aria-disabled="true">링크 준비 중</span>')
        + '</div></div></article>'
    )


def build():
    data = json.loads((HERE / 'deals.json').read_text(encoding='utf-8'))
    every = [x for x in data['deals'] if x.get('title') and x.get('wow', 0) > 0]
    deals = sorted(every, key=lambda x: x.get('id', ''), reverse=True)[:SHOW]  # 최신순 10개만 (index.html 과 같은 규칙)
    missing = [x['title'] for x in deals if not (x.get('why') or x.get('tag'))]
    assert not missing, f'근거(why)가 없는 딜: {missing}'  # 사용자 지시: 근거는 항상 표시
    top = sorted([x for x in every if pct(x) and OK_URL.match(x.get('url') or '')], key=lambda x: -pct(x))[:5]  # TOP 5 는 숨긴 딜까지 전체에서
    top_html = ''.join(f'<li><a href="{e(x["url"])}" target="_blank" rel="sponsored noopener"><span class="k">{i + 1}</span><span class="t">{e(x["title"])}</span>'
                       f'<span class="p">{pct(x)}%↓</span></a></li>' for i, x in enumerate(top))
    page = HERE / 'index.html'
    s = page.read_text(encoding='utf-8')
    subs = [
        (r'<!--deals-->.*?<!--/deals-->', '<!--deals-->' + ''.join(map(card, deals)) + '<!--/deals-->'),
        (r'<!--top-->.*?<!--/top-->', '<!--top-->' + top_html + '<!--/top-->'),
        (r'(<b id="upd">).*?(</b>)', r'\g<1>' + md(data['updated']) + r'\g<2>'),
        (r'(<strong id="cnt">).*?(</strong>)', r'\g<1>' + str(len(deals)) + r'\g<2>'),
    ]
    for pat, rep in subs:
        s, n = re.subn(pat, lambda m, rep=rep: m.expand(rep) if '\\g<' in rep else rep, s, count=1, flags=re.S)
        assert n == 1, f'자리 표시를 못 찾음: {pat}'
    page.write_text(s, encoding='utf-8', newline='\n')
    print(f'{len(deals)}개 딜, TOP {len(top)} 반영')


assert pct({'was': 186330, 'wow': 44110}) == 76 and pct({'was': 0, 'wow': 9900}) == 0 and md('2026-12-18') == '12/18'

if __name__ == '__main__':
    build()
