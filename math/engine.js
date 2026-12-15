/* 오늘의 수학 - 문제 생성 엔진
 * 날짜 + 학년 + 학기를 시드로 사용하므로 같은 입력이면 항상 같은 문제와 정답이 만들어집니다.
 * 모든 계산은 정수 분수(Frac)로 정확하게 하며, 소수·분수 오차가 생기지 않습니다. */
(function (root) {
  'use strict';

  /* ---------- 난수 (시드 고정) ---------- */
  function hashStr(str) {
    let h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
    for (let i = 0; i < str.length; i++) {
      const k = str.charCodeAt(i);
      h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
      h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
      h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
      h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
    }
    h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
    h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
    h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
    h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
    return (h1 ^ h2 ^ h3 ^ h4) >>> 0;
  }
  function makeRng(seedStr) {
    let a = hashStr(seedStr);
    const next = () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const g = {
      next,
      ri: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
      pick: arr => arr[Math.floor(next() * arr.length)],
      chance: p => next() < p,
      shuffle(arr) {
        const r = arr.slice();
        for (let i = r.length - 1; i > 0; i--) {
          const j = Math.floor(next() * (i + 1));
          [r[i], r[j]] = [r[j], r[i]];
        }
        return r;
      }
    };
    return g;
  }

  /* ---------- 분수 ---------- */
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a || 1; };
  const lcm = (a, b) => a / gcd(a, b) * b;
  class Frac {
    constructor(n, d = 1) {
      if (d < 0) { n = -n; d = -d; }
      const g = gcd(n, d);
      this.n = n / g; this.d = d / g;
    }
    add(o) { return new Frac(this.n * o.d + o.n * this.d, this.d * o.d); }
    sub(o) { return new Frac(this.n * o.d - o.n * this.d, this.d * o.d); }
    mul(o) { return new Frac(this.n * o.n, this.d * o.d); }
    div(o) { return new Frac(this.n * o.d, this.d * o.n); }
    cmp(o) { return this.n * o.d - o.n * this.d; }
    isInt() { return this.d === 1; }
  }
  const idOf = f => (f.d === 1 ? String(f.n) : f.n + '/' + f.d);

  /* ---------- 표시용 HTML ---------- */
  const fracHTML = (n, d) => '<span class="fr"><span class="n">' + n + '</span><span class="d">' + d + '</span></span>';
  const mixHTML = (w, n, d) => '<span class="mx">' + w + fracHTML(n, d) + '</span>';
  const BOX = '<span class="box"></span>';
  const BLANK_S = '<span class="blank s"></span>';
  const SYM = { '+': '+', '-': '−', '*': '×', '/': '÷' };

  function decStr(v, s) {
    const neg = v < 0; v = Math.abs(v);
    let str = String(v);
    if (s > 0) {
      while (str.length <= s) str = '0' + str;
      const ip = str.slice(0, str.length - s);
      const fp = str.slice(str.length - s).replace(/0+$/, '');
      str = fp ? ip + '.' + fp : ip;
    }
    return (neg ? '-' : '') + str;
  }
  // 유한소수로 나타낼 수 있으면 소수 문자열, 아니면 null
  function fracToDec(f) {
    for (let k = 0; k <= 6; k++) {
      const m = f.n * Math.pow(10, k);
      if (m % f.d === 0) return { str: decStr(m / f.d, k), k };
    }
    return null;
  }
  function fmtAns(f, mode) {
    if (mode === 'int') return String(f.n);
    if (mode === 'dec') { const r = fracToDec(f); return r ? r.str : null; }
    if (mode === 'imp') return f.d === 1 ? String(f.n) : fracHTML(f.n, f.d);
    // frac: 대분수 우선
    if (f.d === 1) return String(f.n);
    if (f.n > f.d) return mixHTML(Math.floor(f.n / f.d), f.n % f.d, f.d);
    return fracHTML(f.n, f.d);
  }
  function unitFor(f, mode) {
    if (mode === 'int' || mode === 'dec' && f.d === 1) return new Frac(1);
    if (mode === 'dec') { const r = fracToDec(f); return new Frac(1, Math.pow(10, Math.max(1, r ? r.k : 1))); }
    return new Frac(1, f.d === 1 ? 2 : f.d);
  }

  /* ---------- 식 트리 ---------- */
  const N = (v, h, s) => ({ t: 'n', v, h, s });
  const I = n => N(new Frac(n), String(n), String(n));
  const D = str => {
    const p = str.split('.');
    const s = p[1] ? p[1].length : 0;
    return N(new Frac(parseInt(p.join(''), 10), Math.pow(10, s)), str, str);
  };
  const F = (n, d) => N(new Frac(n, d), fracHTML(n, d), '(' + n + '/' + d + ')');
  const M = (w, n, d) => N(new Frac(w * d + n, d), mixHTML(w, n, d), '(' + w + '+' + n + '/' + d + ')');
  const HOLE = { t: 'h', h: BOX, s: 'x' };
  const B = (op, l, r, force) => ({ t: 'b', op, l, r, force: !!force });
  const PREC = { '+': 1, '-': 1, '*': 2, '/': 2 };

  function ev(node) {
    if (node.t === 'n') return node.v;
    const a = ev(node.l), b = ev(node.r);
    if (node.op === '+') return a.add(b);
    if (node.op === '-') return a.sub(b);
    if (node.op === '*') return a.mul(b);
    if (b.n === 0) throw new Error('div0');
    return a.div(b);
  }
  function render(node, parentOp, side) {
    if (node.t !== 'b') return { h: node.h, s: node.s };
    const L = render(node.l, node.op, 'l'), R = render(node.r, node.op, 'r');
    let h = L.h + ' ' + SYM[node.op] + ' ' + R.h;
    let s = L.s + node.op + R.s;
    let need = false;
    if (parentOp) {
      const pp = PREC[parentOp], cp = PREC[node.op];
      if (cp < pp) need = true;
      else if (cp === pp && side === 'r' && (parentOp === '-' || parentOp === '/')) need = true;
    }
    if (node.force) need = true;
    if (need) { h = '(' + h + ')'; s = '(' + s + ')'; }
    return { h, s };
  }

  // 숫자를 읽을 때 마지막 글자에 받침이 있는지 (영·일·삼·육·칠·팔·십·백)
  const hasBatchim = n => '013678'.indexOf(String(n).slice(-1)) >= 0;
  const gwa = n => (hasBatchim(n) ? '과' : '와');
  const eun = n => (hasBatchim(n) ? '은' : '는');

  /* ---------- 문제 만들기 ---------- */
  function mk(q, a, id, chk, fv, unit, extra) {
    return Object.assign({ q, a, id, chk, fv, unit, elig: true, inbox: false }, extra || {});
  }
  function exprP(tree, mode) {
    const v = ev(tree);
    const a = fmtAns(v, mode || 'int');
    if (a === null) throw new Error('not-terminating');
    if (mode === 'int' && !v.isInt()) throw new Error('not-int');
    const r = render(tree);
    return mk(r.h + ' =', a, idOf(v), { k: 'eval', e: r.s, v: idOf(v) }, v, unitFor(v, mode || 'int'));
  }
  // □ 문제 (정수): op 에 대해 a op b = c
  function eqP(op, a, b, c, pos) {
    const A = pos === 0 ? HOLE : I(a), Bn = pos === 1 ? HOLE : I(b);
    const L = render(B(op, A, Bn));
    const ans = pos === 0 ? a : b;
    return mk(L.h + ' = ' + c, String(ans), String(ans),
      { k: 'eq', l: L.s, r: String(c), v: String(ans) }, new Frac(ans), new Frac(1), { inbox: true });
  }
  function cmpP(l, r) {
    const a = render(l), b = render(r);
    const c = ev(l).cmp(ev(r));
    const sym = c > 0 ? '&gt;' : c < 0 ? '&lt;' : '=';
    return mk(a.h + ' <span class="circ"></span> ' + b.h, sym, 'cmp',
      { k: 'cmp', l: a.s, r: b.s, v: c > 0 ? '>' : c < 0 ? '<' : '=' }, null, null, { elig: false, inbox: true });
  }
  function remP(a, b) {
    const q = Math.floor(a / b), r = a % b;
    return mk(a + ' ÷ ' + b + ' = 몫 ' + BLANK_S + ' 나머지 ' + BLANK_S,
      '몫 ' + q + ', 나머지 ' + r, q + '…' + r,
      { k: 'rem', a, b, q, r }, new Frac(q), new Frac(1), { inbox: true });
  }
  function gcdP(a, b, which) {
    const v = which === 'gcd' ? gcd(a, b) : lcm(a, b);
    return mk(a + gwa(a) + ' ' + b + '의 ' + (which === 'gcd' ? '최대공약수' : '최소공배수') + ' =',
      String(v), String(v), { k: which, a, b, v }, new Frac(v), new Frac(1));
  }
  function reduceP(n, d) {
    const v = new Frac(n, d);
    return mk('기약분수로 : ' + fracHTML(n, d) + ' =', fmtAns(v, 'frac'), idOf(v),
      { k: 'eval', e: '(' + n + '/' + d + ')', v: idOf(v) }, v, unitFor(v, 'frac'));
  }
  function toMixedP(n, d) {
    const v = new Frac(n, d);
    return mk('대분수로 : ' + fracHTML(n, d) + ' =', fmtAns(v, 'frac'), idOf(v),
      { k: 'eval', e: '(' + n + '/' + d + ')', v: idOf(v) }, v, unitFor(v, 'frac'));
  }
  function toImproperP(w, n, d) {
    const v = new Frac(w * d + n, d);
    return mk('가분수로 : ' + mixHTML(w, n, d) + ' =', fmtAns(v, 'imp'), idOf(v),
      { k: 'eval', e: '(' + w + '+' + n + '/' + d + ')', v: idOf(v) }, v, unitFor(v, 'frac'));
  }
  function unitCountP(n, d) { // n/d 는 1/d 이 □개
    return mk(fracHTML(n, d) + eun(n) + ' ' + fracHTML(1, d) + '이 ' + BOX + '개', String(n), String(n),
      { k: 'eq', l: '(1/' + d + ')*x', r: '(' + n + '/' + d + ')', v: String(n) }, new Frac(n), new Frac(1), { inbox: true });
  }
  function tenthsP(tenths) { // 0.7은 0.1이 □개
    const s = decStr(tenths, 1);
    return mk(s + eun(tenths) + ' 0.1이 ' + BOX + '개', String(tenths), String(tenths),
      { k: 'eq', l: '0.1*x', r: s, v: String(tenths) }, new Frac(tenths), new Frac(1), { inbox: true });
  }
  function ratioP(a, b, k) { // a : b = ka : □
    const ans = k * b;
    return mk(a + ' : ' + b + ' = ' + (k * a) + ' : ' + BOX, String(ans), String(ans),
      { k: 'eq', l: '(' + a + '/' + b + ')', r: '(' + (k * a) + '/x)', v: String(ans) }, new Frac(ans), new Frac(1), { inbox: true });
  }
  function rateP(a, b) {
    const v = new Frac(a, b);
    return mk(a + ' : ' + b + '의 비율을 분수로 =', fmtAns(v, 'frac'), idOf(v),
      { k: 'eval', e: '(' + a + '/' + b + ')', v: idOf(v) }, v, unitFor(v, 'frac'));
  }

  // 조건에 맞을 때까지 재시도
  function attempt(g, fn, tries) {
    let err;
    for (let i = 0; i < (tries || 80); i++) {
      try { return fn(g); } catch (e) { err = e; }
    }
    throw err || new Error('attempt failed');
  }
  const mustInt = v => { if (!v.isInt() || v.n < 0) throw new Error('x'); return v; };

  /* ---------- 학기별 생성기 ---------- */
  const T = {};
  const ri = (g, a, b) => g.ri(a, b);

  // ----- 1학년 1학기: 9까지의 덧셈·뺄셈 -----
  T['1-1'] = {
    t0: [
      g => { const a = ri(g, 1, 8), b = ri(g, 1, 9 - a); return exprP(B('+', I(a), I(b))); },
      g => { const a = ri(g, 2, 9), b = ri(g, 1, a - 1); return exprP(B('-', I(a), I(b))); }
    ],
    t1: [
      g => { const a = ri(g, 1, 8), b = ri(g, 1, 9 - a); return eqP('+', a, b, a + b, ri(g, 0, 1)); },
      g => { const a = ri(g, 3, 9), b = ri(g, 1, a - 1); return eqP('-', a, b, a - b, ri(g, 0, 1)); },
      g => { const a = ri(g, 1, 7), b = ri(g, 1, 8 - a); return exprP(B('+', I(a), I(b))); }
    ],
    t2: [
      g => { const a = ri(g, 1, 4), b = ri(g, 1, 4), c = ri(g, 1, 4), d = ri(g, 1, 4); return cmpP(B('+', I(a), I(b)), B('+', I(c), I(d))); },
      g => { const a = ri(g, 3, 9), b = ri(g, 1, a - 1); return eqP('-', a, b, a - b, 1); },
      g => { const a = ri(g, 2, 7), b = ri(g, 1, 8 - a); return cmpP(B('+', I(a), I(b)), I(ri(g, 2, 9))); }
    ]
  };

  // ----- 1학년 2학기 -----
  T['1-2'] = {
    t0: [
      g => { const a = ri(g, 2, 9), b = ri(g, 11 - a > 1 ? 11 - a : 2, 9); return exprP(B('+', I(a), I(b))); },
      g => { const a = ri(g, 11, 18), b = ri(g, a - 10 + 1, 9); return exprP(B('-', I(a), I(b))); }
    ],
    t1: [
      g => { const o = ri(g, 0, 8), t = ri(g, 1, 8); return exprP(B('+', I(t * 10 + o), I(ri(g, 1, 9 - o)))); },
      g => { const o = ri(g, 1, 9), t = ri(g, 1, 9); return exprP(B('-', I(t * 10 + o), I(ri(g, 1, o)))); },
      g => { const a = ri(g, 2, 9), b = ri(g, 2, 9), c = ri(g, 1, Math.min(9, a + b)); return exprP(B('-', B('+', I(a), I(b)), I(c))); }
    ],
    t2: [
      g => { const t1 = ri(g, 1, 4), t2 = ri(g, 1, 4), o1 = ri(g, 0, 4), o2 = ri(g, 0, 5); return exprP(B('+', I(t1 * 10 + o1), I(t2 * 10 + o2))); },
      g => { const t1 = ri(g, 3, 9), t2 = ri(g, 1, t1 - 1), o1 = ri(g, 4, 9), o2 = ri(g, 0, o1); return exprP(B('-', I(t1 * 10 + o1), I(t2 * 10 + o2))); },
      g => { const a = ri(g, 11, 60), b = ri(g, 11, 30); return eqP('+', a, b, a + b, ri(g, 0, 1)); }
    ]
  };

  // ----- 2학년 1학기: 받아올림·내림, 세 자리 수, 곱셈 시작 -----
  T['2-1'] = {
    t0: [
      g => { const o1 = ri(g, 3, 9), o2 = ri(g, 10 - o1, 9), t1 = ri(g, 1, 4), t2 = ri(g, 1, 4); return exprP(B('+', I(t1 * 10 + o1), I(t2 * 10 + o2))); },
      g => { const o1 = ri(g, 0, 7), o2 = ri(g, o1 + 1, 9), t1 = ri(g, 3, 9), t2 = ri(g, 1, t1 - 1); return exprP(B('-', I(t1 * 10 + o1), I(t2 * 10 + o2))); }
    ],
    t1: [
      g => { const a = ri(g, 2, 6), b = ri(g, 2, 9); return exprP(B('*', I(a), I(b))); },
      g => { const a = ri(g, 11, 50), b = ri(g, 11, 40), c = ri(g, 2, 20); return exprP(B('-', B('+', I(a), I(b)), I(c))); },
      g => { const a = ri(g, 25, 70), b = ri(g, 11, 24), c = ri(g, 11, 30); return exprP(B('+', B('-', I(a), I(b)), I(c))); }
    ],
    t2: [
      g => { const a = ri(g, 55, 99), b = ri(g, 45, 99); return exprP(B('+', I(a), I(b))); },
      g => { const a = ri(g, 101, 190), b = ri(g, 15, 99); return exprP(B('-', I(a), I(b))); },
      g => { const a = ri(g, 20, 70), b = ri(g, 11, 40); return eqP('+', a, b, a + b, ri(g, 0, 1)); },
      g => { const a = ri(g, 2, 6), b = ri(g, 2, 9); return eqP('*', a, b, a * b, ri(g, 0, 1)); }
    ]
  };

  // ----- 2학년 2학기: 곱셈구구 -----
  T['2-2'] = {
    t0: [
      g => { const a = ri(g, 2, 9), b = ri(g, 2, 9); return exprP(B('*', I(a), I(b))); }
    ],
    t1: [
      g => { const a = ri(g, 2, 9), b = ri(g, 2, 9); return eqP('*', a, b, a * b, ri(g, 0, 1)); },
      g => { const a = ri(g, 2, 9), b = ri(g, 2, 9), c = ri(g, 1, 20); return exprP(B('+', B('*', I(a), I(b)), I(c))); },
      g => { const a = ri(g, 100, 600), b = ri(g, 100, 300); return exprP(B('+', I(a), I(b))); }
    ],
    t2: [
      g => attempt(g, g => { const a = ri(g, 200, 900), b = ri(g, 100, 600); if (a <= b) throw 0; return exprP(B('-', I(a), I(b))); }),
      g => { const a = ri(g, 2, 9), b = ri(g, 2, 9), c = ri(g, 1, a * b - 1); return exprP(B('-', B('*', I(a), I(b)), I(c))); },
      g => { const a = ri(g, 2, 9), b = ri(g, 2, 9), c = ri(g, 2, 9), d = ri(g, 2, 9); return cmpP(B('*', I(a), I(b)), B('*', I(c), I(d))); }
    ]
  };

  // ----- 3학년 1학기 -----
  T['3-1'] = {
    t0: [
      g => { const a = ri(g, 150, 799), b = ri(g, 150, 199) + ri(g, 0, 300); return exprP(B('+', I(a), I(b))); },
      g => attempt(g, g => { const a = ri(g, 300, 999), b = ri(g, 120, 700); if (a <= b) throw 0; return exprP(B('-', I(a), I(b))); }),
      g => { const b = ri(g, 2, 9), q = ri(g, 2, 9); return exprP(B('/', I(b * q), I(b))); }
    ],
    t1: [
      g => { const a = ri(g, 12, 99), b = ri(g, 2, 9); return exprP(B('*', I(a), I(b))); },
      g => { const d = ri(g, 5, 12), a = ri(g, 1, d - 1), b = ri(g, 1, d - 1); return cmpP(F(a, d), F(b, d)); },
      g => { return tenthsP(ri(g, 2, 19)); },
      g => { const b = ri(g, 2, 9), q = ri(g, 3, 9); return eqP('/', b * q, b, q, 0); }
    ],
    t2: [
      g => { const a = ri(g, 36, 99), b = ri(g, 3, 9); return exprP(B('*', I(a), I(b))); },
      g => { const a = ri(g, 10, 99), b = ri(g, 2, 9); return eqP('*', a, b, a * b, 0); },
      g => { const d = ri(g, 5, 12), n = ri(g, 2, d - 1); return unitCountP(n, d); },
      g => attempt(g, g => { const a = ri(g, 11, 99) / 10, b = ri(g, 11, 99) / 10; if (a === b) throw 0; return cmpP(D(a.toFixed(1)), D(b.toFixed(1))); })
    ]
  };

  // ----- 3학년 2학기 -----
  T['3-2'] = {
    t0: [
      g => { const a = ri(g, 12, 99), b = ri(g, 2, 9); return exprP(B('*', I(a), I(b))); },
      g => { const b = ri(g, 2, 9), q = ri(g, 11, 60); return exprP(B('/', I(b * q), I(b))); },
      g => { const a = ri(g, 101, 399), b = ri(g, 2, 4); return exprP(B('*', I(a), I(b))); }
    ],
    t1: [
      g => { const a = ri(g, 12, 49), b = ri(g, 11, 30); return exprP(B('*', I(a), I(b))); },
      g => { const b = ri(g, 3, 9), q = ri(g, 5, 20), r = ri(g, 1, b - 1); return remP(b * q + r, b); },
      g => { const d = ri(g, 3, 9), w = ri(g, 1, 5), r = ri(g, 1, d - 1); return toMixedP(w * d + r, d); }
    ],
    t2: [
      g => { const a = ri(g, 150, 499), b = ri(g, 3, 9); return exprP(B('*', I(a), I(b))); },
      g => { const b = ri(g, 4, 9), q = ri(g, 20, 99), r = ri(g, 1, b - 1); return remP(b * q + r, b); },
      g => { const d = ri(g, 3, 9), w = ri(g, 1, 5), n = ri(g, 1, d - 1); return toImproperP(w, n, d); },
      g => { const a = ri(g, 21, 59), b = ri(g, 21, 49); return exprP(B('*', I(a), I(b))); }
    ]
  };

  // ----- 4학년 1학기 -----
  T['4-1'] = {
    t0: [
      g => { const a = ri(g, 100, 999), b = ri(g, 2, 9); return exprP(B('*', I(a), I(b))); },
      g => { const a = ri(g, 11, 99), b = ri(g, 11, 99); return exprP(B('*', I(a), I(b))); },
      g => { const a = ri(g, 11000, 59999), b = ri(g, 11000, 39999); return exprP(B('+', I(a), I(b))); }
    ],
    t1: [
      g => { const a = ri(g, 101, 499), b = ri(g, 11, 49); return exprP(B('*', I(a), I(b))); },
      g => { const b = ri(g, 11, 49), q = ri(g, 3, 20); return exprP(B('/', I(b * q), I(b))); },
      g => attempt(g, g => { const a = ri(g, 20000, 99999), b = ri(g, 11000, 59999); if (a <= b) throw 0; return exprP(B('-', I(a), I(b))); })
    ],
    t2: [
      g => { const b = ri(g, 12, 49), q = ri(g, 10, 40), r = ri(g, 1, b - 1); return remP(b * q + r, b); },
      g => { const a = ri(g, 201, 899), b = ri(g, 21, 59); return exprP(B('*', I(a), I(b))); },
      g => { const b = ri(g, 12, 49), q = ri(g, 3, 20); return eqP('/', b * q, b, q, 0); },
      g => { const a = ri(g, 11, 59), b = ri(g, 11, 59); return eqP('*', a, b, a * b, 1); }
    ]
  };

  // ----- 4학년 2학기: 분모가 같은 분수, 소수 덧셈·뺄셈 -----
  const fd = g => g.ri(4, 12);
  T['4-2'] = {
    t0: [
      g => { const d = fd(g), a = ri(g, 1, d - 2), b = ri(g, 1, d - 1 - a); return exprP(B('+', F(a, d), F(b, d)), 'frac'); },
      g => { const d = fd(g), a = ri(g, 2, d - 1), b = ri(g, 1, a - 1); return exprP(B('-', F(a, d), F(b, d)), 'frac'); },
      g => { const a = ri(g, 11, 59), b = ri(g, 11, 39); return exprP(B('+', D(decStr(a, 1)), D(decStr(b, 1))), 'dec'); }
    ],
    t1: [
      g => { const d = fd(g), a = ri(g, 2, d - 1), b = ri(g, d - a + 1, d - 1); return exprP(B('+', F(a, d), F(b, d)), 'frac'); },
      g => { const d = fd(g), w1 = ri(g, 1, 4), w2 = ri(g, 1, 4), a = ri(g, 1, d - 1), b = ri(g, 1, d - 1);
             return exprP(B('+', M(w1, a, d), M(w2, b, d)), 'frac'); },
      g => attempt(g, g => { const a = ri(g, 31, 99), b = ri(g, 11, 70); if (a <= b) throw 0; return exprP(B('-', D(decStr(a, 1)), D(decStr(b, 1))), 'dec'); }),
      g => { const d = fd(g), k = ri(g, 2, 6), n = ri(g, 1, d - 1); return exprP(B('-', I(k), F(n, d)), 'frac'); }
    ],
    t2: [
      g => attempt(g, g => { const d = fd(g), w1 = ri(g, 3, 6), w2 = ri(g, 1, w1 - 1), a = ri(g, 1, d - 2), b = ri(g, a + 1, d - 1);
             return exprP(B('-', M(w1, a, d), M(w2, b, d)), 'frac'); }),
      g => { const a = ri(g, 111, 599), b = ri(g, 11, 399); return exprP(B('+', D(decStr(a, 2)), D(decStr(b, 1))), 'dec'); },
      g => attempt(g, g => { const a = ri(g, 2, 9); const b = ri(g, 101, 799); if (a * 100 <= b) throw 0; return exprP(B('-', I(a), D(decStr(b, 2))), 'dec'); }),
      g => { const d = fd(g), a = ri(g, 1, d - 1), b = ri(g, 1, d - 1), c = ri(g, 1, d - 1); return exprP(B('+', B('+', F(a, d), F(b, d)), F(c, d)), 'frac'); }
    ]
  };

  // ----- 5학년 1학기: 혼합 계산, 약수와 배수, 약분과 통분 -----
  const mixedCalc = (g, kinds) => attempt(g, g => {
    const k = g.pick(kinds);
    let t;
    if (k === 0) t = B('+', I(ri(g, 5, 60)), B('*', I(ri(g, 2, 9)), I(ri(g, 2, 9))));
    else if (k === 1) t = B('-', B('*', I(ri(g, 3, 12)), I(ri(g, 3, 9))), I(ri(g, 2, 30)));
    else if (k === 2) t = B('+', B('/', I(ri(g, 20, 99)), I(ri(g, 2, 9))), I(ri(g, 2, 30)));
    else if (k === 3) t = B('*', B('+', I(ri(g, 3, 30)), I(ri(g, 3, 30))), I(ri(g, 2, 9)));
    else if (k === 4) t = B('*', I(ri(g, 2, 9)), B('-', I(ri(g, 10, 40)), I(ri(g, 2, 9))));
    else if (k === 5) t = B('/', B('+', I(ri(g, 10, 60)), I(ri(g, 10, 60))), I(ri(g, 2, 9)));
    else if (k === 6) t = B('-', I(ri(g, 40, 99)), B('+', I(ri(g, 3, 30)), I(ri(g, 3, 30))));
    else if (k === 7) t = B('-', B('+', I(ri(g, 10, 50)), B('*', I(ri(g, 2, 9)), I(ri(g, 2, 9)))), B('/', I(ri(g, 12, 80)), I(ri(g, 2, 8))));
    else if (k === 8) t = B('+', B('*', B('-', I(ri(g, 20, 60)), I(ri(g, 3, 19)), true), I(ri(g, 2, 9))), I(ri(g, 3, 40)));
    else t = B('/', B('*', I(ri(g, 4, 20)), I(ri(g, 4, 20))), B('+', I(ri(g, 2, 9)), I(ri(g, 2, 9)), true));
    const v = ev(t);
    if (!v.isInt() || v.n < 0 || v.n > 900) throw new Error('bad');
    // 중간 결과가 음수인 뺄셈 방지
    (function chk(n) { if (n.t !== 'b') return; chk(n.l); chk(n.r); if (n.op === '-' && ev(n.l).cmp(ev(n.r)) < 0) throw new Error('neg'); })(t);
    return exprP(t);
  });
  const diffDen = g => { const p = [[2, 3], [2, 5], [3, 4], [3, 5], [4, 5], [2, 7], [3, 7], [4, 6], [6, 9], [2, 9], [5, 6], [3, 8], [4, 9], [6, 8]]; return g.pick(p); };
  T['5-1'] = {
    t0: [
      g => mixedCalc(g, [0, 1, 2]),
      g => mixedCalc(g, [0, 1, 2]),
      g => mixedCalc(g, [0, 1, 2]),
      g => attempt(g, g => { const a = ri(g, 2, 9) * ri(g, 2, 6), b = ri(g, 2, 9) * ri(g, 2, 6);
             if (a === b || a % b === 0 || b % a === 0 || gcd(a, b) === 1) throw 0; return gcdP(a, b, 'gcd'); })
    ],
    t1: [
      g => mixedCalc(g, [3, 4, 5, 6]),
      g => mixedCalc(g, [3, 4, 5, 6]),
      g => attempt(g, g => { const a = ri(g, 3, 15), b = ri(g, 3, 15); if (a === b || a % b === 0 || b % a === 0) throw 0; return gcdP(a, b, 'lcm'); }),
      g => attempt(g, g => { const k = ri(g, 2, 6), n = ri(g, 1, 6), d = ri(g, n + 1, 9); if (gcd(n, d) !== 1) throw 0; return reduceP(n * k, d * k); })
    ],
    t2: [
      g => { const [d1, d2] = diffDen(g); const a = ri(g, 1, d1 - 1), b = ri(g, 1, d2 - 1); return exprP(B('+', F(a, d1), F(b, d2)), 'frac'); },
      g => attempt(g, g => { const [d1, d2] = diffDen(g); const a = ri(g, 1, d1 - 1), b = ri(g, 1, d2 - 1); if (a / d1 <= b / d2) throw 0; return exprP(B('-', F(a, d1), F(b, d2)), 'frac'); }),
      g => mixedCalc(g, [7, 8, 9]),
      g => { const [d1, d2] = diffDen(g); const a = ri(g, 1, d1 - 1), b = ri(g, 1, d2 - 1); return exprP(B('+', M(ri(g, 1, 3), a, d1), M(ri(g, 1, 3), b, d2)), 'frac'); }
    ]
  };

  // ----- 5학년 2학기: 분수·소수의 곱셈 -----
  T['5-2'] = {
    t0: [
      g => { const d = ri(g, 3, 9), n = ri(g, 1, d - 1), k = ri(g, 2, 9); return exprP(B('*', F(n, d), I(k)), 'frac'); },
      g => { const d = ri(g, 3, 9), n = ri(g, 1, d - 1), k = ri(g, 2, 9); return exprP(B('*', I(k), F(n, d)), 'frac'); },
      g => { const a = ri(g, 2, 9), k = ri(g, 2, 9); return exprP(B('*', D(decStr(a, 1)), I(k)), 'dec'); }
    ],
    t1: [
      g => { const d1 = ri(g, 3, 9), d2 = ri(g, 3, 9), a = ri(g, 1, d1 - 1), b = ri(g, 1, d2 - 1); return exprP(B('*', F(a, d1), F(b, d2)), 'frac'); },
      g => { const a = ri(g, 11, 49), k = ri(g, 11, 59); return exprP(B('*', D(decStr(a, 1)), I(k)), 'dec'); },
      g => { const d = ri(g, 3, 8), a = ri(g, 1, d - 1), w = ri(g, 1, 4); return exprP(B('*', M(w, a, d), I(ri(g, 2, 8))), 'frac'); }
    ],
    t2: [
      g => { const a = ri(g, 11, 59), b = ri(g, 11, 59); return exprP(B('*', D(decStr(a, 1)), D(decStr(b, 1))), 'dec'); },
      g => { const d1 = ri(g, 3, 8), d2 = ri(g, 3, 8), a = ri(g, 1, d1 - 1), b = ri(g, 1, d2 - 1); return exprP(B('*', M(ri(g, 1, 3), a, d1), M(ri(g, 1, 3), b, d2)), 'frac'); },
      g => { const a = ri(g, 101, 399), b = ri(g, 11, 59); return exprP(B('*', D(decStr(a, 2)), D(decStr(b, 1))), 'dec'); },
      g => { const d = ri(g, 3, 8), n = ri(g, 1, d - 1), d2 = ri(g, 3, 8), n2 = ri(g, 1, d2 - 1), d3 = ri(g, 2, 6), n3 = ri(g, 1, d3 - 1);
             return exprP(B('*', B('*', F(n, d), F(n2, d2)), F(n3, d3)), 'frac'); }
    ]
  };

  // ----- 6학년 1학기: 분수·소수의 나눗셈, 비와 비율 -----
  const decDivide = (g, quoTenths) => attempt(g, g => {
    const y = ri(g, 2, 25);                 // 나누는 수 (소수 한 자리)
    const q = quoTenths ? ri(g, 6, 49) : ri(g, 2, 15) * 10; // 몫(소수 한 자리 단위)
    const x = new Frac(y * q, 100);         // 나누어지는 수 = y/10 * q/10
    const dx = fracToDec(x);
    if (!dx || dx.k > 2) throw new Error('x');
    return exprP(B('/', D(dx.str), D(decStr(y, 1))), 'dec');
  });
  T['6-1'] = {
    t0: [
      g => { const d = ri(g, 3, 9), n = ri(g, 1, d - 1), k = ri(g, 2, 9); return exprP(B('/', F(n, d), I(k)), 'frac'); },
      g => { const k = ri(g, 2, 9), d = ri(g, 2, 9), n = ri(g, 1, d - 1); return exprP(B('/', I(k * 2), F(n, d)), 'frac'); },
      g => { const b = ri(g, 2, 9), q = ri(g, 11, 99); return exprP(B('/', D(decStr(b * q, 1)), I(b)), 'dec'); }
    ],
    t1: [
      g => { const d = ri(g, 3, 9), a = ri(g, 1, d - 1), b = ri(g, 1, d - 1); return exprP(B('/', F(a, d), F(b, d)), 'frac'); },
      g => { const d1 = ri(g, 3, 9), d2 = ri(g, 3, 9), a = ri(g, 1, d1 - 1), b = ri(g, 1, d2 - 1); return exprP(B('/', F(a, d1), F(b, d2)), 'frac'); },
      g => decDivide(g, false),
      g => attempt(g, g => { const a = ri(g, 2, 9), b = ri(g, 2, 9); if (a === b) throw 0; return rateP(a, b); })
    ],
    t2: [
      g => { const d = ri(g, 3, 8), a = ri(g, 1, d - 1), d2 = ri(g, 3, 8), b = ri(g, 1, d2 - 1); return exprP(B('/', M(ri(g, 1, 4), a, d), F(b, d2)), 'frac'); },
      g => decDivide(g, true),
      g => attempt(g, g => { const y = g.pick([2, 4, 5, 8, 25]); const k = ri(g, 3, 40); return exprP(B('/', I(k), D(decStr(y, 1))), 'dec'); }),
      g => { const d1 = ri(g, 3, 9), d2 = ri(g, 3, 9), d3 = ri(g, 2, 9);
             return exprP(B('*', B('/', F(ri(g, 1, d1 - 1), d1), F(ri(g, 1, d2 - 1), d2)), F(ri(g, 1, d3 - 1), d3)), 'frac'); }
    ]
  };

  // ----- 6학년 2학기: 비례식, 분수·소수 혼합 계산 -----
  T['6-2'] = {
    t0: [
      g => attempt(g, g => { const a = ri(g, 2, 9), b = ri(g, 2, 9); if (a === b) throw 0; return ratioP(a, b, ri(g, 2, 9)); }),
      g => { const d = ri(g, 3, 9), n = ri(g, 1, d - 1), k = ri(g, 2, 9); return exprP(B('/', F(n, d), I(k)), 'frac'); },
      g => decDivide(g, false)
    ],
    t1: [
      g => attempt(g, g => { const a = ri(g, 2, 9), b = ri(g, 2, 9); if (a === b) throw 0; return ratioP(a, b, ri(g, 3, 12)); }),
      g => attempt(g, g => { const d1 = ri(g, 2, 6), d2 = ri(g, 2, 6), a = ri(g, 1, d1 - 1), b = ri(g, 1, d2 - 1), c = ri(g, 1, 4);
             return exprP(B('/', B('+', F(a, d1), F(b, d2), true), F(c, ri(g, 2, 6))), 'frac'); }),
      g => attempt(g, g => { const a = ri(g, 11, 59), b = ri(g, 11, 49), c = ri(g, 2, 9);
             return exprP(B('*', B('+', D(decStr(a, 1)), D(decStr(b, 1)), true), I(c)), 'dec'); })
    ],
    t2: [
      g => attempt(g, g => { const a = ri(g, 11, 49), b = ri(g, 2, 9), c = ri(g, 2, 9);
             return exprP(B('+', D(decStr(a, 1)), B('*', D(decStr(b, 1)), I(c))), 'dec'); }),
      g => attempt(g, g => { const d1 = ri(g, 2, 8), d2 = ri(g, 2, 8), d3 = ri(g, 2, 8);
             const t = B('+', F(ri(g, 1, d1 - 1), d1), B('*', F(ri(g, 1, d2 - 1), d2), F(ri(g, 1, d3 - 1), d3)));
             return exprP(t, 'frac'); }),
      g => decDivide(g, true),
      g => attempt(g, g => { const a = ri(g, 11, 59), b = ri(g, 11, 59), c = ri(g, 2, 25);
             const t = B('/', B('+', D(decStr(a, 1)), D(decStr(b, 1)), true), D(decStr(c, 1)));
             return exprP(t, 'dec'); })
    ]
  };

  /* ---------- 학년·학기 정보 ---------- */
  const SEMESTERS = [];
  for (let gr = 1; gr <= 6; gr++) for (let se = 1; se <= 2; se++) SEMESTERS.push({ grade: gr, sem: se, key: gr + '-' + se, label: '초등 ' + gr + '학년 ' + se + '학기' });
  const TOPIC = {
    '1-1': '9까지의 수 덧셈과 뺄셈', '1-2': '받아올림·받아내림 덧셈과 뺄셈, 세 수 계산',
    '2-1': '두 자리 수 덧셈·뺄셈, 곱셈 시작', '2-2': '곱셈구구와 세 자리 수 계산',
    '3-1': '세 자리 수 덧뺄셈, 나눗셈, 곱셈, 분수와 소수', '3-2': '곱셈, 나눗셈(몫과 나머지), 분수',
    '4-1': '큰 수, 곱셈과 나눗셈', '4-2': '분수·소수의 덧셈과 뺄셈',
    '5-1': '혼합 계산(괄호), 약수와 배수, 약분과 통분', '5-2': '분수·소수의 곱셈',
    '6-1': '분수·소수의 나눗셈, 비와 비율', '6-2': '비례식, 분수·소수 혼합 계산'
  };

  /* ---------- 오늘의 수학 미션 ---------- */
  const MISSIONS = [
    ['우주 정거장 연료 충전 대작전', '우주 정거장의 연료가 바닥났어요! 계산을 모두 마치면 연료가 가득 찹니다.'],
    ['해적 보물섬 암호 해독', '보물 상자를 열려면 암호가 필요해요. 문제를 풀어 비밀 글자를 모아 보세요.'],
    ['깊은 바다 탐험대', '잠수함을 타고 바닷속으로 출발! 정답이 나침반이 됩니다.'],
    ['마법 학교 입학시험', '마법 학교에 들어가려면 수학 시험을 통과해야 해요.'],
    ['공룡 시대 시간 여행', '타임머신이 공룡 시대에 도착했어요. 계산으로 돌아올 길을 찾아요.'],
    ['도깨비 시장 흥정왕', '도깨비 시장에서 흥정하려면 계산이 빨라야 해요.'],
    ['로봇 공장 부품 점검', '로봇 부품이 제대로 만들어졌는지 계산으로 확인해요.'],
    ['북극 얼음 도시 탈출', '얼음 도시에서 탈출하려면 퀴즈를 모두 풀어야 해요.'],
    ['열기구 세계 일주', '열기구를 타고 세계를 돌아요. 정답이 바람이 됩니다.'],
    ['정글 탐험 비밀 지도', '정글 깊은 곳에 비밀 지도가 숨겨져 있어요.'],
    ['베이커리 주문 폭주', '빵집에 주문이 몰려왔어요! 정확하게 세어 주세요.'],
    ['별자리 마을 축제', '밤하늘 별자리 마을에서 축제가 열려요.'],
    ['슈퍼 히어로 훈련 캠프', '수학 힘을 키워 슈퍼 히어로가 되어 봐요.'],
    ['사막 오아시스 찾기', '사막에서 오아시스를 찾으려면 계산이 필요해요.'],
    ['탐정 수학 사건 파일', '사건의 열쇠는 숫자 속에 숨어 있어요.'],
    ['동물 올림픽 개막', '동물 친구들의 올림픽! 점수를 정확히 계산해 주세요.'],
    ['구름 위 하늘 도서관', '구름 위 도서관에서 책을 찾는 열쇠는 정답이에요.'],
    ['요리왕 비밀 레시피', '요리왕의 레시피를 완성하려면 계산을 해야 해요.'],
    ['미니 열차 대모험', '미니 열차가 출발해요. 역마다 문제를 풀어요.'],
    ['무지개 섬 보물 찾기', '무지개 섬의 보물은 색깔마다 문제가 숨어 있어요.'],
    ['달나라 토끼 방앗간', '달나라 토끼들이 방아를 찧어요. 도와줄 수 있나요?'],
    ['인어 마을 바다 상점', '인어 마을 상점에서 계산 도우미가 되어 주세요.'],
    ['닌자 마을 수련', '닌자처럼 빠르고 정확하게 계산해요.'],
    ['번개 배달부 하루', '번개 배달부가 되어 빠르게 계산해요.'],
    ['과일 나라 대축제', '과일 나라 축제에 오신 걸 환영해요!'],
    ['눈사람 마을 겨울 파티', '눈사람 마을에서 파티 준비를 도와줘요.'],
    ['꿀벌 마을 꿀 수확', '꿀벌들이 꿀을 모아요. 정답이 꿀단지에 담겨요.'],
    ['시간 도둑을 잡아라', '시간 도둑이 문제 속에 숨어 있어요. 찾아 주세요.'],
    ['미래 도시 건설 현장', '미래 도시를 짓는 데 계산이 꼭 필요해요.'],
    ['비밀 요원 암호 임무', '비밀 요원이 되어 암호를 풀어요.']
  ];

  /* ---------- 날짜 도우미 ---------- */
  const LAUNCH = '2026-12-16'; // 1회차
  function dayNumber(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  }
  const roundOf = dateStr => dayNumber(dateStr) - dayNumber(LAUNCH) + 1;
  const todayKST = () => {
    const k = new Date(Date.now() + 9 * 3600 * 1000);
    return k.getUTCFullYear() + '-' + String(k.getUTCMonth() + 1).padStart(2, '0') + '-' + String(k.getUTCDate()).padStart(2, '0');
  };

  /* ---------- 20문제 만들기 ---------- */
  function generate(opts) {
    const date = opts.date, grade = opts.grade, sem = opts.sem;
    const key = grade + '-' + sem;
    const spec = T[key];
    if (!spec) throw new Error('unknown semester ' + key);
    const g = makeRng(date + '|' + key + '|v1');
    const problems = [];
    const seen = new Set();
    const tiers = [['t0', 10], ['t1', 6], ['t2', 4]];
    tiers.forEach(([tk, count], ti) => {
      const list = spec[tk];
      let order = [];
      for (let i = 0; i < count; i++) {
        if (!order.length) order = g.shuffle(list.map((_, idx) => idx));
        const fn = list[order.shift()];
        let p = null;
        for (let tries = 0; tries < 60; tries++) {
          const cand = fn(g);
          if (!seen.has(cand.q)) { p = cand; break; }
        }
        if (!p) p = fn(g);
        seen.add(p.q);
        p.tier = ti;
        problems.push(p);
      }
    });
    problems.forEach((p, i) => { p.no = i + 1; });
    const m = MISSIONS[hashStr('mission|' + date) % MISSIONS.length];
    return {
      date, grade, sem, key,
      label: '초등 ' + grade + '학년 ' + sem + '학기',
      topic: TOPIC[key],
      round: roundOf(date),
      mission: { title: m[0], intro: m[1] },
      problems
    };
  }

  root.MathEngine = { generate, SEMESTERS, TOPIC, roundOf, todayKST, LAUNCH, Frac, hashStr, makeRng, dayNumber };
  if (typeof module !== 'undefined') module.exports = root.MathEngine;
})(typeof window !== 'undefined' ? window : globalThis);
