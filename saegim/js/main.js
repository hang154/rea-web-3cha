// 새김스튜디오: 원본 좌표 캔버스(템플릿)를 폭에 맞춰 하나만 꺼내 그린다. 캔버스 = 원본 실측 폭(REA 3차 33번 실측).
// 캔버스 사이 폭: 바로 아래 캔버스를 쓰고, 원본 sweep 높이(SWP)를 따라 배율 K로 줄인다(가로 가운데, 꽉 찬 바탕은 화면 끝까지).
// 화면 높이를 따르는 섹션(원본 100svh·핀 길이)은 data-va·data-vb로 높이 = a + b·innerHeight.
(() => {
  const root = document.documentElement; root.classList.add('js');
  const main = document.getElementById('main'); if (!main) return;
  const T = [...document.querySelectorAll('template.cv')].map((t) => ({ t, w: +t.dataset.w, h: +t.dataset.h })).sort((a, b) => b.w - a.w);
  const SW = Object.entries(window.SWP || {}).map(([w, h]) => [+w, +h]).sort((a, b) => a[0] - b[0]);
  const sh = (w) => { if (!SW.length) return null; if (w <= SW[0][0]) return SW[0][1]; if (w >= SW[SW.length - 1][0]) return SW[SW.length - 1][1]; let i = 0; while (SW[i + 1][0] <= w) i++; const a = SW[i], b = SW[i + 1]; return a[0] === w ? a[1] : a[1] + (b[1] - a[1]) * (w - a[0]) / (b[0] - a[0]); };
  let cur = null;
  const pick = (w) => { for (const c of T) if (c.w <= w) return c; return T[T.length - 1]; };
  const set = () => {
    const w = root.clientWidth, c = pick(w);
    if (c !== cur) { main.replaceChildren(c.t.content.cloneNode(true)); cur = c; main.dataset.cv = c.w; document.dispatchEvent(new CustomEvent('cv')); }
    let K = 1;
    if (w < c.w) K = w / c.w;
    else if (w > c.w) { /* s0: 캔버스 자기 높이(원본 실측) — sweep 보간은 계단 사이 점프를 섞는다 */ const s = sh(w), s0 = c.h; if (s != null && s0 != null) K = Math.max(.9, Math.min(1, (c.h + s - s0) / c.h)); }
    main.style.setProperty('--k', K.toFixed(5)); main.style.setProperty('--ext', `${Math.max(0, (w / K - c.w) / 2).toFixed(1)}px`);
    // 원본이 아래 캔버스보다 더 높아지는 사이 폭(K 1에 막힘): 모자란 높이를 섹션마다 높이 비율로 아래 여백에 더한다(내용 자리는 캔버스 그대로)
    const gs = [...main.querySelectorAll('.gs')], hs = gs.map((s) => (s.dataset.vb ? +s.dataset.va + +s.dataset.vb * innerHeight : +s.dataset.h));
    const tot = hs.reduce((a, b) => a + b, 0), tgt = w > c.w ? sh(w) : null;
    const extra = tgt != null ? Math.max(0, tgt - (c.h * K)) : 0;
    gs.forEach((s, i) => {
      const h = hs[i];
      s.style.height = (h * K + (tot ? extra * h / tot : 0)).toFixed(2) + 'px';
      s.firstElementChild.style.height = h + 'px';
    });
  };
  addEventListener('resize', set); set();
  window.SAEGIM = { set };
})();
// ── 머리글: 50px 넘게 내리면 알약 모양(원본 실측 40→60 사이), 메뉴 판(≥1024)·모바일 메뉴(<1024)·대화 틀·상담 예약 틀 ──
(() => {
  const hd = document.querySelector('[data-hd]'); if (!hd) return;
  const pg = (document.getElementById('main') || {}).dataset || {};
  const fx = () => hd.classList.toggle('sc', scrollY > 50);
  addEventListener('scroll', fx, { passive: true }); fx();
  const pick = (sel, w) => { const ts = [...document.querySelectorAll(sel)].sort((a, b) => b.dataset.w - a.dataset.w); return ts.find((t) => +t.dataset.w <= w) || ts[ts.length - 1]; };
  const panel = document.getElementById('hpanel'), dim = document.querySelector('.hdim');
  let open = null;
  const close = () => { if (!open) return; hd.querySelectorAll('.hn[data-p]').forEach((b) => b.setAttribute('aria-expanded', 'false')); panel.classList.remove('on'); dim.classList.remove('on'); const o = open; open = null; setTimeout(() => { if (!open) { panel.hidden = true; dim.hidden = true; } }, 300); };
  const show = (p) => {
    const t = pick(`template.hp[data-p="${p}"]`, document.documentElement.clientWidth); if (!t) return;
    panel.replaceChildren(t.content.cloneNode(true));
    const bg = [...panel.children].find((e) => e.classList.contains('gp') && e.classList.contains('fb')) || panel.firstElementChild;
    let hmax = 0; panel.querySelectorAll('.gp,.gl').forEach((e) => { hmax = Math.max(hmax, e.offsetTop + e.offsetHeight); });
    panel.style.height = hmax + 'px'; panel.hidden = false; dim.hidden = false; panel.offsetWidth;
    panel.classList.add('on'); dim.classList.add('on'); open = p;
    hd.querySelectorAll('.hn[data-p]').forEach((b) => b.setAttribute('aria-expanded', b.dataset.p === p ? 'true' : 'false'));
  };
  hd.querySelectorAll('.hn[data-p]').forEach((b) => b.addEventListener('click', () => (open === b.dataset.p ? close() : show(b.dataset.p))));
  dim.addEventListener('click', close);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { close(); mmc(); dmc(); } });
  addEventListener('resize', () => { if (open && document.documentElement.clientWidth < 1024) close(); });
  // 모바일 메뉴
  const mm = document.getElementById('hmm'), mb = hd.querySelector('.hmb');
  const mmc = () => { if (!mm.classList.contains('on')) return; mm.classList.remove('on'); mb.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; setTimeout(() => { if (!mm.classList.contains('on')) mm.hidden = true; }, 220); };
  const mmo = (sub) => {
    const t = sub ? document.querySelector('template.hmp') : pick('template.hm', document.documentElement.clientWidth);
    mm.replaceChildren(t.content.cloneNode(true)); mm.hidden = false; mm.offsetWidth; mm.classList.add('on'); mb.setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden';
    mm.querySelectorAll('.gl').forEach((g) => { if (/^(스튜디오|분야)$/.test(g.textContent.trim())) { g.style.cursor = 'pointer'; g.addEventListener('click', () => mmo(!sub)); } if (g.textContent.trim() === '상담 예약') { g.style.cursor = 'pointer'; g.addEventListener('click', dmo); } });
  };
  mb.addEventListener('click', () => (mm.classList.contains('on') ? mmc() : mmo(false)));
  // 지금 쪽 메뉴 표시
  const here = location.pathname.split('/').pop() || 'index.html';
  hd.querySelectorAll('a.hn').forEach((a) => { if (a.getAttribute('href') === here) a.classList.add('on'); });
  // 상담 예약 틀(시연, 전송 없음)
  const dm = document.querySelector('[data-demo]');
  const dmo = () => { mmc(); dm.hidden = false; };
  const dmc = () => { if (dm) dm.hidden = true; };
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-demo-open],[data-btn]'); if (t && (t.hasAttribute('data-demo-open') || /상담 예약|예약/.test(t.textContent))) { e.preventDefault(); dmo(); }
    if (e.target.closest('[data-demo-x]')) dmc();
  });
  // 대화 틀: 원본은 내려 읽기 시작하면 나타남(로드 8초까지 없음 실측) — 화면 한 번 넘게 내리면 보임, 닫기는 카드만 숨김
  const cw = document.querySelector('[data-chat]');
  if (cw) {
    const ap = () => { if (scrollY > innerHeight * .5) { cw.hidden = false; removeEventListener('scroll', ap); } };
    addEventListener('scroll', ap, { passive: true });
    cw.querySelector('.chx').addEventListener('click', () => cw.classList.add('x'));
    cw.querySelector('.chbub').addEventListener('click', () => cw.classList.toggle('x'));
  }
})();
// ── 움직임(원본 실측 motion/<pid>.json → window.MOT): rv 등장 한 번 · sc 스크롤 연동 · pin 고정 · loop 반복 ──
//  등장 시간·곡선은 원본 홈 실측(probe/timing.json): DUR·EASE. ?freeze 면 끝 상태로 바로.
(() => {
  const M = window.MOT || []; if (!M.length) return;
  const FZ = /[?&]freeze/.test(location.search) || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DUR = window.MOT_DUR || 600, EASE = window.MOT_EASE || 'cubic-bezier(.22,1,.36,1)';
  let io = null, groups = {}, pins = {}, scs = {}, loops = {};
  const base = (e) => { if (e._b == null) e._b = parseFloat(e.style.opacity || '1'); return e._b; };
  const tfs = (m, k) => { const a = m.tf0, b = m.tf1; const s = (a[0] / (b[0] || 1)); return `translate(${((a[4] - b[4]) * (1 - k)).toFixed(2)}px,${((a[5] - b[5]) * (1 - k)).toFixed(2)}px) scale(${(1 + (s - 1) * (1 - k)).toFixed(4)})`; };
  const opk = (m, k) => (m.op1 > 0 ? (m.op0 + (m.op1 - m.op0) * k) / m.op1 : 1);
  const docTop = (els) => Math.min(...els.map((e) => e.getBoundingClientRect().top + scrollY));
  const init = () => {
    const main = document.getElementById('main'); groups = {}; pins = {}; scs = {};
    if (io) io.disconnect();
    main.querySelectorAll('[data-m]').forEach((e) => { (groups[e.dataset.m] = groups[e.dataset.m] || []).push(e); });
    main.querySelectorAll('[data-pin]').forEach((e) => { (pins[e.dataset.pin] = pins[e.dataset.pin] || []).push(e); });
    io = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { const id = x.target.dataset.m; io.unobserve(x.target); show(id); } }), { rootMargin: '0px 0px -8% 0px' });
    for (const id in groups) {
      const m = M[id], els = groups[id]; if (!m) continue;
      if (m.k === 'rv') {
        els.forEach((e) => { const b = base(e); e.style.transition = 'none'; e.style.opacity = (b * opk(m, 0)).toFixed(3); e.style.transform = tfs(m, 0); });
        if (FZ) show(id); else io.observe(els[0]);
      } else if (m.k === 'sc') { scs[id] = { m, els, y: docTop(els) }; }
    }
    for (const id in pins) { const m = M[id]; if (m) pins[id] = { m, els: pins[id], y: docTop(pins[id]) }; }
    loops = {};
    main.querySelectorAll('[data-loop]').forEach((e) => { (loops[e.dataset.loop] = loops[e.dataset.loop] || []).push(e); });
    tick();
  };
  const show = (id) => { const m = M[id]; (groups[id] || []).forEach((e) => { e.style.transition = FZ ? 'none' : `opacity ${DUR}ms ${EASE},transform ${DUR}ms ${EASE}`; e.style.opacity = base(e).toFixed(3); e.style.transform = 'none'; }); };
  const tick = () => {
    const sy = scrollY, vk = innerHeight / 900;
    for (const id in scs) {
      const { m, els, y } = scs[id];
      // 원본 스크롤 칸별 불투명도(kf)를 선형 보간. 맨 위에서 숨은 칸(op0<.02)은 끝 상태로 드러내 잼(capall UNHIDE)
      const kf = m.kf || [[m.a, m.op0], [m.b, m.op1]]; const s = (sy - y) / vk;
      let v = kf[kf.length - 1][1];
      if (!FZ) { if (s <= kf[0][0]) v = kf[0][1]; else for (let i = 1; i < kf.length; i++) { if (s <= kf[i][0]) { const [a0, v0] = kf[i - 1], [a1, v1] = kf[i]; v = v0 + (v1 - v0) * (a1 > a0 ? (s - a0) / (a1 - a0) : 1); break; } } }
      const hid = m.op0 < .02, ref = hid ? 1 : m.op0, mx = Math.max(...kf.map((q) => q[1])) || 1;
      const k = hid ? v / mx : 1;
      els.forEach((e) => { e.style.opacity = Math.min(1, base(e) * v / ref).toFixed(3); if (hid) e.style.transform = k >= 1 ? 'none' : tfs(m, k); });
    }
    for (const id in pins) {
      const { m, els, y } = pins[id]; const s0 = y - m.top, L = m.L * vk;
      const t = Math.max(0, Math.min(L, sy - s0));
      els.forEach((e) => { e.style.translate = `0 ${t.toFixed(1)}px`; });
    }
  };
  addEventListener('scroll', () => requestAnimationFrame(tick), { passive: true });
  // 반복(원본 실측): 흐르는 띠 왼쪽 28px/s·한 벌 폭에서 되감기, 둥둥 아이콘 세로 ±4px 사인 6s(요소마다 처음 위상)
  const t0 = performance.now();
  const loopTick = (now) => {
    const t = FZ ? 0 : now - t0;
    for (const id in loops) {
      const m = M[id]; if (!m) continue;
      if (m.ax === 'x') { const dx = -((t * m.v / 1000) % m.wrap); loops[id].forEach((e) => { e.style.translate = `${dx.toFixed(2)}px 0`; }); }
      else { const amp = m.amp || 4, ph = Math.asin(Math.max(-1, Math.min(1, (m.ph || 0) / amp))); const dy = amp * Math.sin(ph + 2 * Math.PI * t / (m.T || 6000)); loops[id].forEach((e) => { e.style.translate = `0 ${dy.toFixed(2)}px`; }); }
    }
    if (!FZ) requestAnimationFrame(loopTick);
  };
  requestAnimationFrame(loopTick);
  document.addEventListener('cv', () => setTimeout(init, 0));
  init();
})();
// ── 마우스 올림(원본 실측 hover/<pid>.json → window.HOV): 그룹 칸 위에 마우스가 오면 칸마다 원본 전/후 값(자리·크기·글색·바탕·그림자·불투명·필터)으로, 원본 transition 시간·곡선 그대로 ──
(() => {
  const G = window.HOV || []; if (!G.length || !matchMedia('(hover:hover)').matches) return;
  let groups = [], on = new Set();
  const PR = ['transform', 'opacity', 'color', 'background-color', 'box-shadow', 'border-color', 'filter', 'clip-path'];
  const init = () => {
    groups.forEach((g) => g.adds.forEach((a) => a.remove()));
    on.clear(); groups = G.map((g) => ({ g, mem: [], adds: [] }));
    document.querySelectorAll('#main [data-hv]').forEach((e) => {
      e._hm = []; e._hk = ''; e._r0 = null; for (const t of e.dataset.hv.split(' ')) { const [gi, qi, ex] = t.split(':').map(Number); const o = groups[gi]; if (o) { const m = { e, qi, ex, gi }; o.mem.push(m); e._hm.push(m); } }
    });
    groups.forEach((o) => {
      if (!o.mem.length) return;
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const { e } of o.mem) { const r = e.getBoundingClientRect(); if (!e._r0) e._r0 = { left: r.left, width: r.width, ptop: r.top + scrollY }; if (r.width < 1 && r.height < 1) continue; x0 = Math.min(x0, r.left); y0 = Math.min(y0, r.top + scrollY); x1 = Math.max(x1, r.right); y1 = Math.max(y1, r.bottom + scrollY); }
      o.U = [x0, y0, x1 - x0, y1 - y0];
      // 원본 그룹 사각형 E = 구성 칸 합집합 U를 원본 1440 실측 비율(u0)로 되살림
      const u = o.g.u0 || [0, 0, 1, 1], ew = o.U[2] / u[2], eh = o.U[3] / u[3]; o.E = [o.U[0] - u[0] * ew, o.U[1] - u[1] * eh, ew, eh];
      const gc = o.mem[0].e.closest('.gc');
      for (const it of o.g.items) {
        if (!it.add || !gc) continue;
        const gr = gc.getBoundingClientRect(), K = gr.width / gc.offsetWidth || 1, E = o.E;
        const a = document.createElement('div'); a.className = 'hvadd';
        a.style.cssText = `position:absolute;left:${(E[0] + it.ra[0] * E[2] - gr.left) / K}px;top:${(E[1] + it.ra[1] * E[3] - (gr.top + scrollY)) / K}px;width:${it.ra[2] * E[2] / K}px;height:${it.ra[3] * E[3] / K}px;background:${it.bgA};border-radius:${it.rad};transform-origin:${it.to};pointer-events:none;z-index:4;transition:transform ${it.d}ms ${it.tt} ${it.dl}ms,opacity ${it.d}ms ${it.tt} ${it.dl}ms`;
        a._it = it; a.style.transform = it.tf ? it.tf[0] : 'none'; a.style.opacity = it.op ? it.op[0] : 0;
        gc.appendChild(a); o.adds.push(a);
      }
    });
  };
  const one = (o, m, st) => {
    const E = o.E; if (!E) return;
    {
      const e = m.e; const it = m.qi >= 0 ? o.g.items[m.qi] : null; if (!it) st = false;
      if (e._hv0 == null) e._hv0 = { cp: e.style.clipPath, tf: e.style.transform, tr: e.style.transition, to: e.style.transformOrigin, c: e.style.color, bg: e.style.backgroundColor, sh: e.style.boxShadow, bc: e.style.borderColor, op: e.style.opacity, f: e.style.filter };
      const z = e._hv0;
      if (!st) { e._hvt = null; const d0 = it || m.last || { d: 150, tt: 'ease', dl: 0 }; e.style.transition = PR.map((p) => `${p} ${d0.d}ms ${d0.tt} ${d0.dl}ms`).join(','); e.style.transform = z.tf; e.style.transformOrigin = z.to; e.style.color = z.c; e.style.backgroundColor = z.bg; e.style.boxShadow = z.sh; e.style.borderColor = z.bc; e.style.opacity = z.op; e.style.filter = z.f; e.style.clipPath = z.cp; return; }
      m.last = it; e.style.transition = PR.map((p) => `${p} ${it.d}ms ${it.tt} ${it.dl}ms`).join(',');
      if (it.rb && it.ra) {
        const qb = [E[0] + it.rb[0] * E[2], E[1] + it.rb[1] * E[3], it.rb[2] * E[2], it.rb[3] * E[3]], qa = [E[0] + it.ra[0] * E[2], E[1] + it.ra[1] * E[3], it.ra[2] * E[2], it.ra[3] * E[3]];
        const sx = it.tfx && qb[2] > .5 ? qa[2] / qb[2] : 1, sy = it.tfx && qb[3] > .5 ? qa[3] / qb[3] : 1;
        let dx = it.tfx ? qa[0] + qa[2] / 2 - (qb[0] + qb[2] / 2) : qa[0] - qb[0], dy = it.tfx ? qa[1] + qa[3] / 2 - (qb[1] + qb[3] / 2) : qa[1] - qb[1];
        e._hvt = { dx, dy, lay: !it.tfx };
        /* 레이아웃 이동은 조상 칸도 같이 옮겨지므로 조상이 이미 옮긴 만큼은 빼서 두 번 밀리지 않게 */
        const an = e.parentElement && e.parentElement.closest('[data-hv]');
        if (an && an._hvt && an._hvt.lay) { dx -= an._hvt.dx; dy -= an._hvt.dy; }
        const r = e._r0 || (() => { const q = e.getBoundingClientRect(); return { left: q.left, width: q.width, ptop: q.top + scrollY }; })(), K = r.width / (e.offsetWidth || r.width) || 1;
        e.style.transformOrigin = `${(qb[0] + qb[2] / 2 - r.left) / K}px ${(qb[1] + qb[3] / 2 - r.ptop) / K}px`;
        e.style.transform = `translate(${(dx / K).toFixed(2)}px,${(dy / K).toFixed(2)}px) scale(${sx.toFixed(4)},${sy.toFixed(4)})`;
        // 원본은 조상 칸(overflow)이 커진 칸을 잘라 낸다 → 우리 칸의 clip-path를 변환의 역으로 옮겨 같은 자리만 보이게
        const cm = /inset\(([-\d.]+)px ([-\d.]+)px ([-\d.]+)px ([-\d.]+)px\)/.exec(z.cp || '');
        if (cm) {
          const [t0, r0, b0, l0] = cm.slice(1).map(Number), w = e.offsetWidth, h = e.offsetHeight;
          const ox = (qb[0] + qb[2] / 2 - r.left) / K, oy = (qb[1] + qb[3] / 2 - r.ptop) / K, tx = dx / K, ty = dy / K;
          const L = (v, o, d, s) => o + (v - o - d) / s;
          const x0 = L(l0, ox, tx, sx), x1 = L(w - r0, ox, tx, sx), y0 = L(t0, oy, ty, sy), y1 = L(h - b0, oy, ty, sy);
          e.style.clipPath = `inset(${y0.toFixed(2)}px ${(w - x1).toFixed(2)}px ${(h - y1).toFixed(2)}px ${x0.toFixed(2)}px)`;
        }
      }
      if (it.c && e.classList.contains('gl')) e.style.color = it.c[1];
      if (m.ex) { if (it.bg) e.style.backgroundColor = it.bg[1]; if (it.sh) e.style.boxShadow = it.sh[1]; if (it.bc) e.style.borderColor = it.bc[1]; }
      if (it.op && it.op[0] > .02) e.style.opacity = (parseFloat(z.op || '1') * it.op[1] / it.op[0]).toFixed(3);
      if (it.flt) e.style.filter = it.flt[1] === 'none' ? '' : it.flt[1];
    }
  };
  // 칸마다 '켜진 그룹 중 가장 깊은 것'의 실측 값 하나만 쓴다(원본 안쪽 그룹 실측은 바깥 그룹이 올려진 상태까지 포함)
  const apply = (o, st) => {
    for (const a of o.adds) { const it = a._it; a.style.transform = it.tf ? it.tf[st ? 1 : 0] : 'none'; a.style.opacity = it.op ? it.op[st ? 1 : 0] : (st ? 1 : 0); }
    for (const m of o.mem) {
      const e = m.e; let best = null, bo = null;
      for (const q of e._hm || []) if (on.has(q.gi) && (!best || q.gi > best.gi)) { best = q; bo = groups[q.gi]; }
      const key = best ? best.gi + ':' + best.qi : '';
      if (e._hk === key) continue; e._hk = key;
      if (best && best.qi >= 0) one(bo, best, true); else if (e._hv0 != null) one(o, m, false);
    }
  };
  let px = -1, py = -1, raf = 0;
  const test = () => {
    raf = 0; const X = px, Y = py + scrollY;
    groups.forEach((o, i) => { const E = o.E; const inn = !!E && X >= E[0] && X <= E[0] + E[2] && Y >= E[1] && Y <= E[1] + E[3]; if (inn !== on.has(i)) { inn ? on.add(i) : on.delete(i); apply(o, inn); } });
  };
  addEventListener('mousemove', (ev) => { px = ev.clientX; py = ev.clientY; if (dirty) { dirty = false; init(); } if (!raf) raf = requestAnimationFrame(test); }, { passive: true });
  addEventListener('scroll', () => { if (px >= 0 && !raf) raf = requestAnimationFrame(test); }, { passive: true });
  /* 스크롤로 드러나는 칸(나타남·스크롤 연동)이 자리를 옮긴 뒤에도 마우스 판정 사각형이 실제 자리와 맞게: 스크롤이 멈추면 올리지 않은 그룹만 다시 잰다 */
  let sto = 0, sto2 = 0;
  const regeo = () => {
    groups.forEach((o, i) => {
      if (!o.mem.length || on.has(i) || o.mem.some(({ e }) => e._hk)) return;
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const { e } of o.mem) { const r = e.getBoundingClientRect(); e._r0 = { left: r.left, width: r.width, ptop: r.top + scrollY }; if (r.width < 1 && r.height < 1) continue; x0 = Math.min(x0, r.left); y0 = Math.min(y0, r.top + scrollY); x1 = Math.max(x1, r.right); y1 = Math.max(y1, r.bottom + scrollY); }
      if (x1 < x0) return;
      o.U = [x0, y0, x1 - x0, y1 - y0]; const u = o.g.u0 || [0, 0, 1, 1], ew = o.U[2] / u[2], eh = o.U[3] / u[3]; o.E = [o.U[0] - u[0] * ew, o.U[1] - u[1] * eh, ew, eh];
    });
  };
  addEventListener('scroll', () => { clearTimeout(sto); const f = () => { if (!dirty) { regeo(); if (px >= 0 && !raf) raf = requestAnimationFrame(test); } }; clearTimeout(sto2); sto = setTimeout(f, 900); sto2 = setTimeout(f, 2600); }, { passive: true });
  let dirty = true;   // 무거운 준비(칸 자리 재기)는 마우스가 처음 움직일 때·화면이 바뀐 뒤 첫 움직임에만
  document.addEventListener('cv', () => { dirty = true; }); addEventListener('resize', () => { dirty = true; });
  window.__hov = () => groups;
})();
// ── 차례 재생(원본 실측 probe/seq → window.SQ): 카드 속 작은 화면이 원본 주기(P ms)·순서대로 켜지고(불투명), 도는 표시(transform)·바탕·글색이 바뀐다 ──
(() => {
  const S = window.SQ || []; if (!S.length) return;
  if (/[?&]freeze/.test(location.search) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let mem = [];
  const init = () => { mem = []; document.querySelectorAll('#main [data-sq]').forEach((e) => { const [i, ex] = e.dataset.sq.split(':').map(Number); if (S[i]) mem.push({ e, s: S[i], ex, gl: e.classList.contains('gl') }); }); };
  const t0 = performance.now();
  const at = (kf, t) => { let i = 0; while (i + 1 < kf.length && kf[i + 1][0] <= t) i++; return i; };
  const tick = (now) => {
    const cache = new Map();
    for (const m of mem) {
      const s = m.s; let v = cache.get(s);
      if (!v) { const t = (now - t0) % s.P, kf = s.kf, i = at(kf, t), a = kf[i], b = kf[i + 1] || kf[0]; const span = (b[0] > a[0] ? b[0] - a[0] : 1); const k = Math.min(1, Math.max(0, (t - a[0]) / span)); v = { op: a[1] + (b[1] - a[1]) * k, tf: a[2], bg: a[3], c: a[4] }; cache.set(s, v); }
      if (s.ov) m.e.style.opacity = v.op.toFixed(3);
      if (m.e._hk) continue;   // 마우스가 올라간 칸은 올림 값이 먼저
      if (m.gl) { if (v.c) m.e.style.color = v.c; }
      else if (m.ex) { if (v.bg) m.e.style.backgroundColor = v.bg; if (s.tv) m.e.style.transform = v.tf || ''; }
    }
    requestAnimationFrame(tick);
  };
  document.addEventListener('cv', () => setTimeout(init, 0)); init(); requestAnimationFrame(tick);
})();
