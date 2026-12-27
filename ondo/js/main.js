/* 온도랩(포트폴리오용 가상 브랜드) — 움직임·상태. 원본을 화면에서 잰 값(시간·간격·곡선)만 따르고 코드는 새로 씀.
   · 부드러운 휠 스크롤(프레임당 0.1 보간)   · 제목 드러남(아래 20px→0, 0.4초, 0.1초 간격, 화면 아래가 글 가운데를 지나면)
   · 자주 묻는 질문 펼침(펼친 높이만큼 뒤 칸을 민다)   · 슬라이드(가로 450ms·5초 / 세로 450ms·1.5초 / 흐르는 띠 / 겹친 카드)
   · 바닥 고정 띠 접기·펼치기(브라우저에 기억)   ?freeze = 판정용(움직임 끔) */
(function () {
  var D = document, H = D.documentElement, FZ = H.classList.contains('fz');
  function $$(s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); }
  function shown(el) { return !!(el && el.getClientRects().length); }

  /* ── 바닥 고정 띠 ── */
  var bf = D.getElementById('bf');
  if (bf) {
    try { if (localStorage.getItem('ondo-bf') === '0') bf.classList.add('min'); } catch (e) {}
    var setMin = function (m) { bf.classList.toggle('min', m); D.getElementById('bf-x').setAttribute('aria-expanded', m ? 'false' : 'true'); try { localStorage.setItem('ondo-bf', m ? '0' : '1'); } catch (e) {} };
    D.getElementById('bf-x').addEventListener('click', function () { setMin(!bf.classList.contains('min')); });
    D.getElementById('bf-open').addEventListener('click', function () { setMin(false); });
  }

  /* ── 자주 묻는 질문 ── */
  var moved = [];
  function kids(par) { var o = []; $$(':scope>*', par).forEach(function (c) { if (c.classList.contains('tv')) o = o.concat($$(':scope>.tl', c)); else o.push(c); }); return o; }
  function grow(el, dh) {
    var x = el;
    while (x) {
      var oh = x.offsetHeight, top = x.offsetTop;
      x.style.height = (oh + dh) + 'px'; moved.push(x);
      if (x.classList.contains('gs')) break;
      var par = x.parentElement; if (!par || par.classList.contains('L')) break;
      kids(par).forEach(function (s) { if (s !== x && s.offsetTop >= top + oh - 1) { s.style.top = (s.offsetTop + dh) + 'px'; moved.push(s); } });
      x = par;
    }
  }
  function arrow(li) { var a = $$('svg.pv', li).filter(function (s) { return !s.closest('.fa'); }); return a[a.length - 1]; }
  $$('[data-faq]').forEach(function (li) {
    var fa = li.querySelector(':scope>.fa');
    li.addEventListener('click', function (ev) {
      if (ev.target.closest('.fa a')) return;
      if (ev.target.closest('.fa')) return;
      var open = li.classList.contains('open');
      var dh = open ? -li._dh : (fa.offsetHeight - li.offsetHeight);
      if (!open) li._dh = dh;
      li.classList.toggle('open', !open); grow(li, dh);
      var ar = arrow(li); if (ar) { ar.style.transition = 'transform .15s cubic-bezier(.4,0,.2,1)'; ar.style.transform = open ? '' : 'rotate(-180deg)'; }
    });
  });
  var lastW = innerWidth;
  addEventListener('resize', function () {
    if (innerWidth === lastW) return; lastW = innerWidth;
    moved.forEach(function (m) { m.style.height = ''; m.style.top = ''; }); moved = [];
    $$('[data-faq].open').forEach(function (li) { li.classList.remove('open'); var ar = arrow(li); if (ar) ar.style.transform = ''; });
  });

  if (FZ) return;

  /* ── 부드러운 휠 스크롤: 원본 Lenis 설정(new Lenis({autoRaf:true}) = 기본값)과 같은 값
     lerp 0.1(→ 감쇠 1-exp(-0.1*60*dt), 초당 6), duration·easing 없음(lerp 방식), smoothWheel true, wheelMultiplier 1,
     syncTouch false(터치는 기본 스크롤), deltaMode 1 → ×100/6, 2 → ×창 높이, 반올림 값이 같아지면 멈춤 ── */
  if (!matchMedia('(pointer:coarse)').matches) {
    var LERP = 0.1, WM = 1, target = scrollY, cur = scrollY, raf = 0, last = 0;
    var maxY = function () { return H.scrollHeight - innerHeight; };
    var tick = function (t) {
      var dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60; last = t;
      cur += (target - cur) * (1 - Math.exp(-LERP * 60 * dt));
      if (Math.round(cur) === Math.round(target)) { cur = target; scrollTo(0, cur); raf = 0; last = 0; return; }
      scrollTo(0, cur); raf = requestAnimationFrame(tick);
    };
    addEventListener('wheel', function (e) {
      if (e.ctrlKey || D.getElementById('hd-menu').checked) return;
      e.preventDefault();
      if (!raf) { cur = scrollY; target = scrollY; }
      target = Math.max(0, Math.min(maxY(), target + e.deltaY * (e.deltaMode === 1 ? 100 / 6 : e.deltaMode === 2 ? innerHeight : 1) * WM));
      if (!raf) raf = requestAnimationFrame(tick);
    }, { passive: false });
  }

  /* ── 제목 드러남 ── */
  var groups = {};
  $$('.tv[data-ag]').forEach(function (t) { var k = t.closest('.L').className + '|' + t.dataset.ag; (groups[k] = groups[k] || []).push(t); });
  var G = Object.keys(groups).map(function (k) { var a = groups[k].sort(function (x, y) { return x.dataset.ai - y.dataset.ai; }); return { items: a, on: false, an: [] }; });
  function hide(g) { g.an.forEach(function (a) { a.cancel(); }); g.an = []; g.items.forEach(function (t) { $$('.tl', t).forEach(function (l) { l.style.opacity = '0'; l.style.transform = 'translateY(20px)'; }); }); }
  function play(g) {
    g.items.forEach(function (t, i) { $$('.tl', t).forEach(function (l) {
      l.style.opacity = ''; l.style.transform = '';
      g.an.push(l.animate([{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 400, delay: i * 100, easing: 'cubic-bezier(.25,.46,.45,.94)', fill: 'backwards' }));
    }); });
  }
  G.forEach(hide);
  function check() {
    G.forEach(function (g) {
      var f = g.items[0].querySelector('.tl'); if (!shown(f)) return;
      var r = f.getBoundingClientRect(), c = r.top + r.height / 2;
      if (!g.on && c <= innerHeight) { g.on = true; play(g); }
      else if (g.on && c > innerHeight) { g.on = false; hide(g); }
    });
  }
  addEventListener('scroll', check, { passive: true }); addEventListener('resize', check); check();

  /* ── 슬라이드 ── */
  $$('[data-swp]').forEach(function (c) {
    var p = JSON.parse(c.dataset.swp), wr = c.querySelector('[data-sw="swiper-wrapper"]'); if (!wr) return;
    var sl = $$(':scope>[data-sw="swiper-slide"]', wr); if (sl.length < 2) return;
    var Lr = c.closest('.L'), ci = c.id.replace(/^e[a-z]{2}/, '');
    var speed = p.speed || 300, delay = p.delay || 3000, n = sl.length, k = 0, timer = 0;
    var step = function () { return p.dir === 'vertical' ? sl[1].offsetTop - sl[0].offsetTop : sl[1].offsetLeft - sl[0].offsetLeft; };
    if (p.free) {   /* 흐르는 띠: 한 칸(폭+간격)을 speed ms에 */
      c.style.overflow = 'hidden';
      var x = 0, lt = 0, per = (p.n && sl.length >= 2 * p.n) ? p.n : n;
      var run = function (t) {
        if (shown(c)) {
          var dt = lt ? t - lt : 16, s = step(), tot = (per < n) ? sl[per].offsetLeft - sl[0].offsetLeft : sl[n - 1].offsetLeft + sl[n - 1].offsetWidth + (p.sb || 0) - sl[0].offsetLeft;
          x = (x + s * dt / speed) % tot; wr.style.transform = 'translateX(' + (-x) + 'px)';
        }
        lt = t; requestAnimationFrame(run);
      };
      requestAnimationFrame(run); return;
    }
    var effect = p.dir !== 'vertical' && step() < c.offsetWidth * 0.8;
    if (effect) {   /* 겹친 카드 — 원본 Swiper cards 효과 값 그대로(rotate:false, perSlideRotate 0, perSlideOffset 11, slideShadows false, loop, speed 300, 자동 넘김 없음)
       칸마다 d = 칸 차이(±4에서 멈춤): translate3d(±(11-0.75|d|)·|d| %, 0, -100|d| px), 원근 1200px(상자 가운데), z = 칸 수 - |d|
       활성 칸만 내용·배경 그림, 나머지는 위 8px·높이 80%(최소 386px)·단색, 불투명도 활성 1 · 이웃(1024↑) .5 · 맨 끝 두 칸(1024↑) .1 · 그 밖 0 */
      var A = null, a0 = 0, SL = [];
      var init = function () {
        sl.forEach(function (s) { s.style.cssText = ''; $$(':scope>.cc', s).forEach(function (x) { x.remove(); }); $$('*', s).forEach(function (x) { x.style.opacity = ''; }); });
        var zs = sl.map(function (s) { return +getComputedStyle(s).zIndex || 0; }); a0 = zs.indexOf(Math.max.apply(null, zs));
        var S = sl[a0]; A = { l: S.offsetLeft, t: S.offsetTop, w: S.offsetWidth, h: S.offsetHeight };
        var cs0 = getComputedStyle(S);
        A.bg = { bi: cs0.backgroundImage, bc: cs0.backgroundColor };
        SL = sl.map(function (s, j) {
          var cs = getComputedStyle(s), r = j - a0, d = Math.max(-4, Math.min(4, r));
          var kids = $$('*', s).filter(function (x) { return x.parentElement === s || x.parentElement.parentElement === s; });
          return { r: r, sc: 1200 / (1200 + 100 * Math.abs(d)), l: s.offsetLeft, t: s.offsetTop, w: s.offsetWidth, h: s.offsetHeight,
            bc: cs.backgroundColor, kids: $$('*', s), ko: $$('*', s).map(function (x) { return getComputedStyle(x).opacity; }) };
        });
        /* 짝 칸(목록이 5장 × 2라 j와 j±5가 같은 종류) — 활성으로 잡힌 칸의 단색 = 짝의 단색 */
        SL.forEach(function (q, j) { var tw = SL[(j + n / 2) % n]; if (j === a0) q.bc = tw.bc; });
        /* 원본 실측은 보이던 활성 칸 글만 있다 → 다른 칸에 활성 칸 글줄을 같은 자리·글꼴로 옮겨 적는다(배율 q.sc). 분류 낱말만 칸마다 다르게 */
        var rel = function (el) { var x = 0, y = 0; while (el && el !== S) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; } return [x, y]; };   /* 변환(나타남 효과 배율) 영향 없는 배치 좌표 */
        var TAG = ['청사 냉방 점검', '병원 야간 운전', '캠퍼스 환기', '창고 온도 관리', '상가 피크 전력'];
        var lines = $$('.tl', S).filter(function (l) { return l.offsetWidth > 0; }).map(function (l) {
          var p0 = rel(l), cs = getComputedStyle(l);
          return { x: p0[0], y: p0[1], w: l.offsetWidth, h: l.offsetHeight, t: l.textContent, fs: parseFloat(cs.fontSize), fw: cs.fontWeight, ff: cs.fontFamily, col: cs.color, lh: parseFloat(cs.lineHeight) || l.offsetHeight, jc: cs.justifyContent, ls: cs.letterSpacing };
        });
        var tagLine = lines.filter(function (l) { return TAG.indexOf(l.t.trim()) >= 0; })[0] || (lines.length ? lines.reduce(function (m, l) { return l.fs < m.fs ? l : m; }, lines[0]) : null);
        sl.forEach(function (s2, j) {
          if (j === a0) return; var q = SL[j];
          var old = s2.querySelector(':scope>.cc'); if (old) old.remove();
          var wv = document.createElement('div'); wv.className = 'cc'; wv.setAttribute('aria-hidden', 'true');
          wv.style.cssText = 'position:absolute;left:0;top:0;width:' + A.w + 'px;height:' + A.h + 'px;transform-origin:0 0;transform:scale(' + q.sc + ');pointer-events:none;opacity:0';
          lines.forEach(function (l) {
            var e = document.createElement('span'); e.className = 'tl';
            e.style.cssText = 'left:' + l.x + 'px;top:' + l.y + 'px;width:' + l.w + 'px;height:' + l.h + 'px;line-height:' + l.lh + 'px;font-size:' + l.fs + 'px;font-weight:' + l.fw + ';font-family:' + l.ff + ';color:' + l.col + ';justify-content:' + l.jc + (l.ls !== 'normal' ? ';letter-spacing:' + l.ls : '');
            e.textContent = (l === tagLine && j % (n / 2) !== a0 % (n / 2)) ? TAG[((j - a0) % 5 + 5) % 5] : l.t;
            wv.appendChild(e);
          });
          s2.appendChild(wv); q.cc = wv;
        });
      };
      var lg = function () { return innerWidth >= 1024; };
      var Ox = function () { return c.offsetWidth / 2 - wr.offsetLeft; }, Oy = function () { return c.offsetHeight / 2 - wr.offsetTop; };
      var place = function (anim) {
        var H0 = A.h, Hn = Math.max(0.8 * H0, Math.min(386, H0)), ox = Ox(), oy = Oy();
        wr.style.perspective = '1200px'; wr.style.perspectiveOrigin = ox + 'px ' + oy + 'px';
        sl.forEach(function (s, j) {
          var q = SL[j], r = ((j - a0 - k) % n + n) % n; if (r > n - 4) r -= n;   /* 칸 차이: 원본 고리 배치처럼 -3…+6 */
          if (r < -3) r += n;
          var d = Math.max(-4, Math.min(4, r)), sc = 1200 / (1200 + 100 * Math.abs(d)), v = 11 - 0.75 * Math.abs(d);
          var act = r === 0, top = A.t + (act ? 0 : 8), H = act ? H0 : Hn;
          var tx = (r > 0 ? 1 : r < 0 ? -1 : 0) * v * Math.abs(d);   /* % (칸 폭 기준) */
          /* 실측 상자(q, 배율 q.sc) → 펼친 상자(A 자리, 높이 H)로 되돌린 뒤 원본 효과 translate3d를 원근 1200px로 */
          var prevR = q.cur; q.cur = r;
          var jump = prevR !== undefined && Math.abs(prevR - r) > 1;
          s.style.transition = (anim && !jump) ? 'transform ' + speed + 'ms ease' : 'none';
          s.style.transformOrigin = '0 0';
          s.style.height = (H * q.sc) + 'px';
          s.style.transform = 'translate3d(' + (tx / 100 * A.w) + 'px,0,' + (-100 * Math.abs(d)) + 'px) translate(' + (A.l - q.l) + 'px,' + (top - q.t) + 'px) scale(' + (1 / q.sc) + ')';
          s.style.zIndex = n - Math.abs(r);
          var op = act ? 1 : (lg() && Math.abs(r) === 1) ? 0.5 : (lg() && (r === -3 || r === n - 4)) ? 0.1 : 0;
          s.style.opacity = op;
          s.style.backgroundImage = act ? A.bg.bi : 'none';
          s.style.backgroundColor = act ? A.bg.bc : q.bc;
          q.kids.forEach(function (x, i) { var o0 = +q.ko[i]; if (j === a0) { if (!act) x.style.opacity = '0'; else x.style.opacity = ''; } else { x.style.opacity = act ? (o0 === 0 ? '1' : '') : ''; } });
          if (q.cc) { q.cc.style.opacity = act ? '1' : '0'; $$('.tl', s).forEach(function (l) { if (!q.cc.contains(l)) l.style.opacity = act ? '0' : (q.kids.indexOf(l) >= 0 ? l.style.opacity : ''); }); }
        });
        $$('[data-cdot="' + ci + '"]', Lr).sort(function (x, y) { return x.dataset.ci - y.dataset.ci; }).forEach(function (dt, i, all) {
          if (!dt._b) dt._b = { l: dt.offsetLeft, w: dt.offsetWidth, on: getComputedStyle(dt).backgroundColor };
          if (i === 0) all.forEach(function (e) { if (!e._b) e._b = { l: e.offsetLeft, w: e.offsetWidth, on: getComputedStyle(e).backgroundColor }; });
          var on = all[0]._b.on, off = all[1]._b.on, x0 = all[0]._b.l, wa = all[0]._b.w, wb = all[1]._b.w, gap = all[1]._b.l - x0 - wa;
          var cur = ((k % 5) + 5) % 5, x = x0;
          for (var t = 0; t < i; t++) x += (t === cur ? wa : wb) + gap;
          dt.style.transition = anim ? 'all 300ms cubic-bezier(.4,0,.2,1)' : 'none';
          dt.style.left = x + 'px'; dt.style.width = (i === cur ? wa : wb) + 'px'; dt.style.backgroundColor = i === cur ? on : off;
        });
      };
      init(); place(false);
      $$('[data-cnav="' + ci + '"][data-dir="-1"] svg', Lr).forEach(function (g) { g.style.rotate = '180deg'; });   /* 원본 이전 단추 화살표 rotate-180(속성 rotate라 실측 transform에 안 잡힘) */
      $$('[data-cnav="' + ci + '"]', Lr).forEach(function (b) { b.style.cursor = 'pointer'; b.addEventListener('click', function (e) { e.preventDefault(); k += +b.dataset.dir; place(true); }); });
      $$('[data-cdot="' + ci + '"]', Lr).forEach(function (b) { b.style.cursor = 'pointer'; b.addEventListener('click', function () { var cur = ((k % 5) + 5) % 5, to = +b.dataset.ci; k += to - cur; place(true); }); });
      var rw = innerWidth; addEventListener('resize', function () { if (innerWidth === rw) return; rw = innerWidth; k = 0; SL.forEach(function (q) { q.cur = undefined; }); $$('[data-cdot="' + ci + '"]', Lr).forEach(function (dt) { dt.style.cssText = ''; dt._b = null; }); init(); place(false); });
      return;
    }
    c.style.overflow = 'hidden';
    var tabs = $$('[data-tab="' + ci + '"]', Lr).sort(function (a, b) { return a.dataset.ti - b.dataset.ti; });
    var buls = $$('[data-bul="' + ci + '"]', Lr).sort(function (a, b) { return a.dataset.bi - b.dataset.bi; });
    var look = function (el) { var s = getComputedStyle(el), l = el.querySelector('.tl'); return { bg: s.backgroundColor, bc: s.borderTopColor, op: s.opacity, col: l ? getComputedStyle(l).color : '' }; };
    var TA = tabs.length > 1 ? [look(tabs[0]), look(tabs[1])] : null, BA = buls.length > 1 ? [look(buls[0]), look(buls[1])] : null;
    var paint = function (els, A, idx) { if (!A) return; els.forEach(function (el, j) { var s = A[j === idx ? 0 : 1]; el.style.backgroundColor = s.bg; el.style.borderColor = s.bc; el.style.opacity = s.op; $$('.tl', el).forEach(function (l) { l.style.color = s.col; }); }); };
    var go = function (to, anim) {
      if (p.dir === 'vertical' || p.loop) {   /* 돌림: 칸마다 자리 이동, 위로 빠진 칸은 아래로 */
        var st = step(), old = k; k = ((to % n) + n) % n;
        sl.forEach(function (s, j) { var po = ((j - old) % n + n) % n, pn = ((j - k) % n + n) % n;
          s.style.transition = (anim && pn <= po) ? 'transform ' + speed + 'ms ease' : 'none';
          s.style.transform = (p.dir === 'vertical' ? 'translateY(' : 'translateX(') + ((pn - j) * st) + 'px)'; });
      } else {
        k = Math.max(0, Math.min(n - 1, to));
        wr.style.transition = anim ? 'transform ' + speed + 'ms ease' : 'none';
        wr.style.transform = 'translateX(' + (-(sl[k].offsetLeft - sl[0].offsetLeft)) + 'px)';
      }
      paint(tabs, TA, k); paint(buls, BA, k);
    };
    var auto = function () { clearInterval(timer); timer = setInterval(function () { if (shown(c)) go(p.loop || p.dir === 'vertical' ? k + 1 : (k + 1) % n, true); }, delay); };
    tabs.forEach(function (t, j) { t.addEventListener('click', function () { go(j, true); auto(); }); });
    buls.forEach(function (b, j) { b.style.cursor = 'pointer'; b.addEventListener('click', function () { go(j, true); auto(); }); });
    addEventListener('resize', function () { go(k, false); });
    auto();
  });
})();
