// 들녘데이터(#31): 원본 좌표 캔버스를 폭에 맞춰 고르고, 사이 폭은 원본 sweep 높이 모양으로 배율 보간(js/bands.js).
// 움직임은 원본 실측 값(GSAP 코드는 쓰지 않고 같은 수치로 새로 씀): 첫 화면 사진 확대·글 위로(스크럽 1초 따라잡기), 제목 글자 치기 1.2초,
// 나타남 .5초, 붙어 따라오는 상자(sticky)와 세 단계 상태(item1·2·3, 화면 70% 지점), 협력사 띠(목록 폭×10ms), 가로 밀기 목록(쪽 단위 이동).
(() => {
  const root = document.documentElement; root.classList.add('js');
  const FREEZE = /[?&]freeze/.test(location.search);
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PG = (document.body.className.match(/\bp-([\w-]+)/) || [])[1] || '';
  const B = (window.BANDS || {})[PG] || { c: [], sw: [] };
  const CS = B.c, SW = B.sw;
  const HT = {};
  document.querySelectorAll('.gs').forEach((s) => { const c = s.className.match(/\bv(\d+)\b/); if (c) HT[c[1]] = (HT[c[1]] || 0) + parseFloat(s.style.getPropertyValue('--h')); });
  const SH = (w) => { if (!SW.length || w < SW[0][0] || w > SW[SW.length - 1][0]) return null; let i = 0; while (i + 1 < SW.length && SW[i + 1][0] <= w) i++; const a = SW[i], b = SW[i + 1]; return !b || a[0] === w ? a[1] : a[1] + (b[1] - a[1]) * (w - a[0]) / (b[0] - a[0]); };
  // 캔버스 고르기: [캔버스 폭, 내용 배율 K, 높이 배율 KH]. 높이는 원본 sweep 높이 모양을 따르고(KH), 내용은 폭에 맞게만 줄인다(K)
  const pick = (w) => {
    if (!CS.length) return [0, 1, 1];
    if (w < CS[0]) { const sw = SH(w), s0 = SH(CS[0]); const kh = sw == null || s0 == null ? w / CS[0] : (HT[CS[0]] + sw - s0) / HT[CS[0]]; return [CS[0], w / CS[0], kh]; }
    let k = 0; while (k + 1 < CS.length && CS[k + 1] <= w) k++;
    const c0 = CS[k], c1 = CS[k + 1];
    if (w === c0) return [c0, 1, 1];
    const sw = SH(w), s0 = SH(c0);
    if (!c1) { const kh = sw == null || s0 == null ? 1 : (HT[c0] + sw - s0) / HT[c0]; return [c0, Math.max(Math.min(kh, w / c0), .9), kh]; }
    const s1 = SH(c1), f = (w - c0) / (c1 - c0);
    const t = sw == null || s0 == null || s1 == null ? HT[c0] + (HT[c1] - HT[c0]) * f : HT[c0] + (sw - s0) + ((HT[c1] - HT[c0]) - (s1 - s0)) * f;
    return [c0, Math.max(Math.min(t / HT[c0], w / c0), .9), t / HT[c0]];
  };
  let VC = '', K = 1, KH = 1, CUR = [];
  const listeners = [];
  const set = () => {
    const w = root.clientWidth; const [can, k, kh] = pick(w); const nv = 'v' + can; const changed = nv !== VC; VC = nv; K = k; KH = kh;
    document.querySelectorAll('.gs').forEach((s) => { s.style.display = s.classList.contains(VC) ? 'block' : 'none'; });
    CUR = [...document.querySelectorAll(`.gs.${VC}`)];
    CUR.forEach((s) => {
      s.style.setProperty('--k', K.toFixed(5));
      s.style.setProperty('--ext', `${Math.max(0, (w / K - can) / 2)}px`);
      s.style.height = `calc(var(--h) * ${KH.toFixed(5)})`;
    });
    listeners.forEach((f) => f(changed));
  };
  const onSet = (f) => listeners.push(f);
  // 캔버스 안 요소의 문서 y(변형 전 자리, 화면 px)
  const gcOf = (el) => el.closest('.gc');
  const docTop = (el) => { let y = 0, e = el; const gc = gcOf(el); while (e && e !== gc) { y += e.offsetTop; e = e.offsetParent; } return gc.getBoundingClientRect().top + scrollY + y * K; };
  const visible = (el) => el.closest('.gs').style.display !== 'none';

  // ── 붙어 따라오는 상자(sticky): 이동량 = clamp(scrollY + top − 자연 위치, 0, 부모 끝까지) ──
  let ST = [];
  const stInit = () => {
    ST = [...document.querySelectorAll(`.gs.${VC} .gst`)].map((el) => {
      const o = { el, top: +el.dataset.top, lim: +el.dataset.lim, x0: parseFloat(el.style.left), y0: parseFloat(el.style.top), st: {} };
      for (let j = 0; j < 4; j++) { const v = el.dataset['s' + j]; if (v) { const a = v.split(',').map(Number); o.st[j] = { dx: a[0], dy: a[1], w: a[2], h: a[3], top: a[4], lim: a[5], op: a[6] }; } }
      el.style.transform = ''; o.nat = docTop(el); return o;
    });
  };
  let SGS = 0;
  const stApply = () => {
    ST.forEach((o) => {
      let top = o.top, lim = o.lim, dy = 0;
      const s = o.st[SGS];
      if (s) { top = s.top; lim = s.lim; dy = s.dy; }
      const nat = o.nat + dy * K;
      const t = Math.max(0, Math.min((scrollY + top - nat) / K, lim));
      o.el.style.transform = t ? `translateY(${t.toFixed(2)}px)` : '';
    });
  };
  const sgSet = (n, anim) => {
    if (n === SGS && !anim) return; SGS = n;
    ST.forEach((o) => {
      const s = o.st[n]; if (!s) return;
      o.el.classList.toggle('sgx', !!anim && !FREEZE);
      o.el.style.left = (o.x0 + s.dx) + 'px'; o.el.style.top = (o.y0 + s.dy) + 'px'; o.el.style.width = s.w + 'px'; o.el.style.height = s.h + 'px';
      const im = o.el.querySelector('.gsimg'); if (im) im.style.opacity = s.op;
    });
    document.querySelectorAll(`.gs.${VC} .gsgt`).forEach((l) => { const v = (l.dataset['c' + n] || l.dataset.c0 || '').split('|'); if (v[0]) l.querySelectorAll('span').forEach((sp) => { sp.style.color = v[0]; sp.style.fontWeight = v[1]; }); });
    stApply();
  };
  // 세 단계: 설명 묶음 n 의 위가 화면 70%에 오면 item n(되돌아 올라가면 해제)
  const sgTick = () => {
    const gg = [...document.querySelectorAll(`.gs.${VC} .gsgg`)].sort((a, b) => a.dataset.k - b.dataset.k);
    if (!gg.length || !ST.some((o) => o.st[1])) return;
    let n = 0; gg.forEach((g, i) => { if (scrollY + innerHeight * .7 >= docTop(g)) n = i + 1; });
    if (FREEZE) n = 0;
    sgSet(n, true);
  };

  // ── 첫 화면: 사진 확대 1→1.15, 글 0→−15%(사진 위 = 화면 위 ~ 사진 가운데 = 화면 가운데, 스크럽 1초 따라잡기) ──
  let FX = [];
  const fxInit = () => {
    FX = [...document.querySelectorAll(`.gs.${VC} .gfx`)].map((el) => ({ el, kind: el.dataset.kind, top: docTop(el), h: el.offsetHeight * K, p: 0, q: 0 }));
    const med = FX.find((o) => o.kind === 'med'); FX.forEach((o) => { if (o.kind === 'txt' && med) { o.top = med.top; o.h = med.h; } });
    FX.forEach((o) => {
      const sec = o.el.closest('.gs');
      if (o.kind === 'acp') { o.top = sec.getBoundingClientRect().top + scrollY; o.imgs = [...o.el.querySelectorAll('.gacpi')]; if (!o.imgs.length) o.imgs = [o.el]; }
      if (o.kind === 'acpt') o.top += o.el.offsetHeight * K;   // 원본 시작점은 글 묶음이 100% 내려간 자리에서 잼(실측 1440: 4786 = 글 위 + 글 높이)
      if (o.kind === 'ait') { o.top = sec.getBoundingClientRect().top + scrollY; o.sh = 2400 * K; o.ls = [...(o.el.querySelector('.gl') ? o.el : (sec.querySelector('.gst') || sec)).querySelectorAll('.gl')].map((l) => ({ l, n: (l.textContent || '').length })); o.tot = o.ls.reduce((a, b) => a + b.n, 0) || 1; }
    });
  };
  const fxTarget = () => FX.forEach((o) => {
    if (o.kind === 'med' || o.kind === 'txt') { /* 원본: start top top, end center(사진 가운데가 화면 위) */ const s = o.top, e = o.top + o.h / 2; o.p = Math.max(0, Math.min(1, (scrollY - s) / Math.max(1, e - s))); }
    else if (o.kind === 'acp') { const s = o.top - innerHeight, e = o.top - innerHeight * .3; o.p = FREEZE ? 1 : Math.max(0, Math.min(1, (scrollY - s) / Math.max(1, e - s))); }
    else if (o.kind === 'acpt') { const s = o.top - innerHeight, e = o.top; o.p = FREEZE ? .5 : Math.max(0, Math.min(1, (scrollY - s) / Math.max(1, e - s))); }
    else if (o.kind === 'ait') { const s = o.top, e = o.top + o.sh * .45; o.p = FREEZE ? 1 : Math.max(0, Math.min(1, (scrollY - s) / Math.max(1, e - s))); }
  });
  const fxDraw = () => FX.forEach((o) => {
    if (o.kind === 'med') o.el.style.transform = `scale(${(1 + .15 * o.q).toFixed(4)})`;
    if (o.kind === 'txt') o.el.style.transform = `translateY(${(-15 * o.q).toFixed(3)}%)`;
    if (o.kind === 'acp') o.imgs.forEach((m) => { m.style.transform = `scale(${(.7 + .3 * o.q).toFixed(4)})`; m.style.opacity = (.5 + .5 * o.q).toFixed(3); });
    if (o.kind === 'acpt') o.el.style.transform = `translateY(${(100 - 200 * o.q).toFixed(3)}%)`;
    if (o.kind === 'ait') { let c = o.q * o.tot; o.ls.forEach(({ l, n }) => { const f = Math.max(0, Math.min(1, c / (n || 1))); c -= n; l.style.clipPath = f >= 1 ? '' : `inset(0 ${((1 - f) * 100).toFixed(2)}% 0 0)`; }); }
  });
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    fxTarget(); FX.forEach((o) => { const tau = o.kind === 'acpt' ? .07 : o.kind === 'ait' ? 0 : .22; o.q = FREEZE || RM || !tau ? o.p : o.q + (o.p - o.q) * (1 - Math.exp(-dt / tau)); });   // scrub 1: 약 1초에 따라잡음
    fxDraw(); requestAnimationFrame(loop);
  };

  // ── 글자 치기 ──
  const TY = new Map();
  const tyInit = () => {
    document.querySelectorAll(`.gs.${VC} .gty`).forEach((l) => {
      const k = l.closest('.gs').className.match(/\bv(\d+)/)[1] + ':' + l.dataset.ty;
      if (!TY.has(k)) TY.set(k, { lines: [], done: false, run: false });
      const o = TY.get(k); if (o.lines.includes(l)) return; o.lines.push(l);
      l.querySelectorAll('span').forEach((sp) => { if (sp.dataset.t == null) sp.dataset.t = sp.textContent; });
    });
    TY.forEach((o) => { if (!o.cur) { o.cur = document.createElement('i'); o.cur.className = 'gcur'; } if (!o.done && !o.run) draw(o, FREEZE || RM ? 1 : 0); });
  };
  const draw = (o, p) => {
    const sp = o.lines.flatMap((l) => [...l.querySelectorAll('span')]); const tot = sp.reduce((a, s) => a + s.dataset.t.length, 0);
    let n = Math.round(tot * p), lastSp = sp[0];
    sp.forEach((s) => { const t = s.dataset.t; const m = Math.max(0, Math.min(t.length, n)); s.textContent = t.slice(0, m); n -= t.length; if (m > 0) lastSp = s; });
    if (lastSp) lastSp.after(o.cur);
  };
  const tyTick = () => TY.forEach((o) => {
    if (o.run || o.done || !o.lines.length || !visible(o.lines[0])) return;
    if (docTop(o.lines[0]) <= scrollY + innerHeight) {
      o.run = true; const t0 = performance.now();
      const st = (now) => { const p = Math.min(1, (now - t0) / 1200); draw(o, p); if (p < 1) requestAnimationFrame(st); else { o.run = false; o.done = true; } };
      requestAnimationFrame(st);
    }
  });

  // ── 나타남 ──
  const rvTick = () => document.querySelectorAll(`.gs.${VC} .grv.pre`).forEach((el) => {
    if (docTop(el) <= scrollY + innerHeight * .9) { el.classList.add('go'); el.classList.remove('pre'); }
  });

  // ── 협력사 띠 ──
  const mqInit = () => document.querySelectorAll(`.gs.${VC} .gmq`).forEach((m) => {
    const t = m.querySelector('.gmqt'); if (!t || t.dataset.on) return; t.dataset.on = 1;
    const sw = +m.dataset.sw, gap = +m.dataset.gap, cw = +m.dataset.cw;
    const kids = [...t.children]; const one = kids.length / 2;
    const single = (sw - gap) / 2;
    if (FREEZE || RM || single <= cw) return;
    t.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-(single + gap)}px)` }], { duration: single * 10, iterations: Infinity });
  });

  // ── 가로 밀기 목록(쪽 단위) ──
  const hsInit = () => document.querySelectorAll(`.gs.${VC} .ghs`).forEach((v) => {
    if (v.dataset.on) return; v.dataset.on = 1;
    const sec = v.closest('.gc'); const prev = sec.querySelector('[data-hs=prev]'), next = sec.querySelector('[data-hs=next]');
    const items = [...v.querySelectorAll(':scope > .ghst > .gp')].filter((e) => e.offsetWidth > 100 && e.offsetHeight > 60 && Math.abs(e.offsetTop) < 4);
    const ind = [...sec.querySelectorAll('.gl')].find((l) => /^\s*\d+\s*\/\s*\d+\s*$/.test(l.textContent));
    const gap = 16;
    const full = () => (items[0] ? items[0].offsetWidth : v.clientWidth) + gap;
    const vis = () => Math.max(1, Math.floor(v.clientWidth / full()));
    const pages = () => Math.max(1, Math.ceil((items.length || 1) / vis()), 1 + Math.ceil((v.scrollWidth - v.clientWidth - 2) / (vis() * full())));
    const ui = () => {
      const last = v.scrollLeft + v.clientWidth >= v.scrollWidth - 1;
      const first = items.findIndex((it) => it.offsetLeft + it.offsetWidth > v.scrollLeft + 1);
      const pg = last ? pages() : Math.floor(first / vis()) + 1;
      if (ind) { const sp = ind.querySelectorAll('span'); if (sp.length >= 3) { sp[0].textContent = pg + ' '; sp[sp.length - 1].textContent = pages(); } else if (sp[0]) sp[0].textContent = `${pg} / ${pages()}`; }
      v.style.setProperty('--lm', v.scrollLeft > 10 ? 0 : 1); v.style.setProperty('--rm', last ? 1 : 0);
      if (prev) prev.disabled = v.scrollLeft <= 1; if (next) next.disabled = last;
    };
    const go = (d) => { const last = v.scrollLeft + v.clientWidth >= v.scrollWidth - 1; let p = (last ? pages() - 1 : Math.floor(Math.max(0, items.findIndex((it) => it.offsetLeft + it.offsetWidth > v.scrollLeft + 1)) / vis())) + 1 + d;
      p = Math.max(1, Math.min(pages(), p)); v.scrollTo({ left: (p - 1) * vis() * full(), behavior: FREEZE ? 'auto' : 'smooth' }); };
    if (prev) prev.addEventListener('click', () => go(-1)); if (next) next.addEventListener('click', () => go(1));
    v.addEventListener('scroll', () => requestAnimationFrame(ui)); ui();
  });

  const tick = () => { stApply(); sgTick(); tyTick(); rvTick(); };
  onSet((changed) => {
    if (changed) {
      document.querySelectorAll(`.gs.${VC} .grv`).forEach((el) => { if (!FREEZE && !RM && !el.classList.contains('go')) el.classList.add('pre'); });
      SGS = -1;
    }
    stInit(); fxInit(); tyInit(); mqInit(); hsInit(); sgSet(0, false); tick();
  });
  addEventListener('resize', set); addEventListener('scroll', tick, { passive: true });
  // 단계 글: 원본 캡처 때 흐렸던 글(.gdim)은 화면 가운데(35–65%)에 오면 진하게
  const dimTick = () => { if (FREEZE) return; document.querySelectorAll(`.gs.${VC} .gdim`).forEach((l) => { const r = l.getBoundingClientRect(); const c = r.top + r.height / 2; l.classList.toggle('on', c > innerHeight * .35 && c < innerHeight * .65); }); };
  addEventListener('scroll', () => requestAnimationFrame(dimTick), { passive: true });
  set(); requestAnimationFrame(loop);
  addEventListener('load', () => { set(); });

  // ── 머리글: 넓은 화면은 마우스 올리고 100ms 뒤 하위 메뉴, 좁은 화면은 펼침 단추 ──
  const gnb = document.querySelector('[data-gnb]');
  if (gnb) {
    const lis = [...gnb.querySelectorAll('.hd-nav > ul > li')]; let tm;
    const wide = () => matchMedia('(min-width: 860px)').matches;
    lis.forEach((li) => {
      const b = li.querySelector('button');
      b.addEventListener('click', () => { if (li.classList.contains('open')) { if (!wide()) li.classList.remove('open'); } else { lis.forEach((x) => x !== li && x.classList.remove('open')); li.classList.add('open'); } });
      li.addEventListener('mouseenter', () => { if (!wide()) return; clearTimeout(tm); tm = setTimeout(() => { lis.forEach((x) => x !== li && x.classList.remove('open')); li.classList.add('open'); }, 100); });
      li.addEventListener('mouseleave', () => { if (!wide()) return; clearTimeout(tm); li.classList.remove('open'); });
    });
    const tg = gnb.querySelector('[data-tog]'); if (tg) tg.addEventListener('click', () => { gnb.classList.toggle('open'); tg.setAttribute('aria-expanded', gnb.classList.contains('open')); });
    document.addEventListener('click', (e) => { if (!gnb.contains(e.target)) gnb.classList.remove('open'); });
  }
  document.querySelectorAll('[data-drop]').forEach((c) => { const b = c.querySelector('button'); b.addEventListener('click', () => c.classList.toggle('open')); document.addEventListener('click', (e) => { if (!c.contains(e.target)) c.classList.remove('open'); }); });
  // 검색: 우리 쪽 이름에서 찾기
  const srch = document.querySelector('[data-search]');
  if (srch) {
    const inp = srch.querySelector('input'), ul = srch.querySelector('ul'); const L = JSON.parse(srch.dataset.pages || '[]');
    srch.querySelector('button').addEventListener('click', () => { srch.classList.toggle('open'); if (srch.classList.contains('open')) inp.focus(); });
    inp.addEventListener('input', () => { const q = inp.value.trim(); ul.innerHTML = q ? L.filter((p) => p[1].includes(q)).slice(0, 8).map((p) => `<li><a href="${p[0]}">${p[1]}</a></li>`).join('') || '<li>찾는 쪽이 없습니다</li>' : ''; });
    document.addEventListener('click', (e) => { if (!srch.contains(e.target)) srch.classList.remove('open'); });
  }
  // 쿠키 안내
  const ck = document.querySelector('[data-ck]');
  if (ck && !FREEZE && !localStorage.getItem('dn-ck')) { ck.hidden = false; ck.querySelector('[data-ck-ok]').addEventListener('click', () => { ck.hidden = true; localStorage.setItem('dn-ck', '1'); }); ck.querySelector('[data-ck-x]').addEventListener('click', () => { ck.hidden = true; }); }
  // 보내지 않는 폼
  let tt;
  const toast = (m) => { let t = document.querySelector('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); } t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2200); };
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-demo], .gs button:not([data-hs]):not([data-tab])'); if (b) { e.preventDefault(); toast('포트폴리오 화면이라 실제로 전송되지 않습니다.'); } });
})();
