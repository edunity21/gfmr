/* 걸어 들어가는 텍스트 섹션(복도).
   화면을 고정해 두고 스크롤하면 카메라가 복도를 앞으로 걷는다. 관문마다 판이 서 있고,
   멀리서 작게(글자 없이) 보이다가 다가오면 글자가 떠오르고, 제자리에서 잠깐 머문 뒤 양옆으로 스쳐 지나간다.
   글자는 늘 정면(기울이지 않음). 판은 따로 띄운 층이 아니라 매번 그 크기로 그려서 언제나 또렷하다.
   - 「무엇이 달라지나」(#change): 관문마다 2026 판이 먼저 다가와 서고, 한 걸음 더 가면 2026은 왼쪽 뒤로 물러나며 2027 판이 앞으로 나온다.
   - 「회원 모집」(#join): 열 가지 요건이 둘씩 다섯 관문으로 지나간 뒤, 아래에서 열 가지를 한눈에 모아 보여 준다(원래 목록).
   움직임을 끄면(MOTION OFF) 만들지 않고 원래 화면이 그대로 보인다. 문구는 index.html 에서 읽어 온다. */
(() => {
  const html = document.documentElement;
  if (!html.classList.contains('m')) return;
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = x => x * x * (3 - 2 * x);
  const T = n => (n ? n.textContent.replace(/\s+/g, ' ').trim() : '');
  const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const docTop = el => { let y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; };
  const p2 = n => String(n).padStart(2, '0');

  /* 보는 자리: 마우스 · 휴대폰 기울기(모든 복도가 같이 씀) */
  let tx = 0, ty = 0;
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; tx = (e.clientX / innerWidth - 0.5) * 2; ty = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });
  addEventListener('deviceorientation', e => { if (e.gamma == null) return; tx = cl(e.gamma / 20, -1, 1); ty = cl(((e.beta || 0) - 45) / 26, -1, 1); }, { passive: true });

  const walks = window.GFMRwalks = [];
  const UNIT = 0.62, TRAVEL = 0.52;                               // 시간 1칸의 스크롤 길이(화면 높이의 배수), 관문 하나 거리를 걷는 시간

  /* cfg: { only, title:{mono,h2,ld,hint}, stations:[{gate, objs:[{kind, cls, build, rz, al, past}]}], exit, pre, holdA, holdB, pos(nar,W,H), after(objs,nar,P) } */
  const makeWalk = (sec, cfg) => {
    const N = cfg.stations.length, PRE = cfg.pre || 0;           // PRE: 관문 앞에서 한 번 더 서는 자리(관문 거리의 배수)
    sec.classList.add('wk'); if (cfg.only) sec.classList.add('wk-only');
    const track = mk('div', 'wk-track'), stage = mk('div', 'wk-stage'), cv = mk('canvas', 'wk-cv'), space = mk('div', 'wk-space'), dots = mk('div', 'wk-dots');
    stage.setAttribute('aria-hidden', 'true');                   // 읽기용 원문은 그대로 남겨 둠
    stage.append(cv, space, dots); track.appendChild(stage);
    if (cfg.only) sec.appendChild(track); else sec.insertBefore(track, sec.querySelector(':scope > .w'));
    const fx = cv.getContext('2d'), objs = [];
    const add = (kind, cls, st, build, extra) => { const e = mk('div', 'wk-o ' + cls); build(e); space.appendChild(e); const o = Object.assign({}, extra || {}, { e, kind, st }); objs.push(o); return o; };
    add('title', 'wk-title', 0, e => e.append(mk('p', 'mono', cfg.title.mono), mk('h2', '', cfg.title.h2), mk('p', 'ld', cfg.title.ld), mk('p', 'wk-hint', cfg.title.hint)));
    cfg.stations.forEach((s, i) => s.objs.forEach(o => add(o.kind, o.cls, i + 1, o.build, o)));

    /* 시간표: 제목 → (관문 앞 → ) 관문 … 머무는 시간과 걷는 시간 */
    const stops = [{ z: 0, hold: 0.3, st: 0 }];
    const hasPre = i => PRE && i > 0 && !cfg.stations[i - 1].noPre;   // 관문 앞에서 한 번 더 서는 관문인가
    for (let i = 1; i <= N; i++) { if (hasPre(i)) stops.push({ z: i - PRE, hold: cfg.holdA || 0.2 }); stops.push({ z: i, hold: cfg.holdB || 0.32, st: i }); }
    let tt = 0; stops.forEach((s, k) => { if (k) tt += (s.z - stops[k - 1].z) * TRAVEL; s.t0 = tt; tt += s.hold; s.t1 = tt; });
    const TT = tt, mids = stops.filter(s => s.st != null).map(s => (s.t0 + s.t1) / 2);   // 관문마다 머무는 한가운데(싱크가 서는 자리)
    track.style.height = (100 + TT * UNIT * 100).toFixed(0) + 'vh';
    const camAt = t => {                                           // 스크롤 → 카메라(관문 거리의 배수). 머무는 자리에서는 딱 멈춤
      for (let k = 0; k < stops.length; k++) { const s = stops[k]; if (t <= s.t1) return k && t < s.t0 ? stops[k - 1].z + (s.z - stops[k - 1].z) * ease((t - stops[k - 1].t1) / (s.t0 - stops[k - 1].t1)) : s.z; }
      return N;
    };
    const camLin = t => {                                          // 싱크 재생: 멈춤 없이 고르게(서는 자리에서는 관문에 딱 맞음)
      if (t <= mids[0]) return 0;
      for (let k = 1; k < mids.length; k++) if (t <= mids[k]) return k - 1 + (t - mids[k - 1]) / (mids[k] - mids[k - 1]);
      return N;
    };
    const G = { kick: 0, n: N + 1, sec, yOf: st => Math.round(docTop(track) + (track.offsetHeight - innerHeight) * mids[cl(st, 0, N)] / TT) };
    // 오디오 싱크 스크롤이 걸을 때 들를 자리(y0 → y1 사이, 끝 포함). 관문 앞(먼저 나오는 판이 혼자 서는 자리)과 관문을 따로 주어, 두 자리 모두에서 느리게 머문다.
    // w: 그 자리까지 가는 데 쓰는 시간의 몫(관문 하나 = 1)
    G.way = (y0, y1) => {
      const lo = Math.min(y0, y1) + 2, hi = Math.max(y0, y1) + 2, pts = [];
      for (let i = 0; i <= N; i++) {
        const yg = G.yOf(i);
        if (hasPre(i)) { const yp = Math.round(G.yOf(i - 1) + (yg - G.yOf(i - 1)) * (1 - PRE)); pts.push({ y: yp, w: 0.43 }); pts.push({ y: yg, w: 0.57 }); }
        else pts.push({ y: yg, w: (i && cfg.stations[i - 1].w) || 1 });
      }
      const r = pts.filter(q => q.y > lo && q.y < hi); return y1 >= y0 ? r : r.reverse();
    };
    sec._wk = G; sec._y = () => G.yOf(0); walks.push(G);          // 섹션으로 오면 제목 자리에 섬
    for (let i = 0; i <= N; i++) {
      const b = mk('button'); b.type = 'button'; b.tabIndex = -1; b.addEventListener('click', () => scrollTo({ top: G.yOf(i), behavior: 'smooth' })); dots.appendChild(b);
      const m = mk('i', 'mk'); m.dataset.st = i; m._y = () => G.yOf(i); track.appendChild(m);          // 오디오 싱크 스크롤이 머무를 자리
    }

    /* 공간 배치(화면 크기에 맞춰) */
    let W = 0, H = 0, F = 900, D = 1300, vpx = 0, vpy = 0, YF = 0, YT = 0, XW = 0, dpr = 1, ready = false, dirty = true;
    const layout = () => {
      W = stage.clientWidth; H = stage.clientHeight; if (!W || !H) return;
      const nar = W < 760; stage.classList.toggle('nar', nar);
      dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      F = nar ? 720 : 900; D = F * 1.45;                          // 초점 거리, 관문 사이 거리
      vpx = W / 2; vpy = H * (nar ? 0.3 : 0.36);                  // 소실점(멀리 있는 것이 모이는 자리)
      YF = H * (nar ? 0.6 : 0.52); YT = H * (nar ? 0.2 : 0.26); XW = W * (nar ? 0.66 : 0.58);   // 바닥, 관문 높이, 복도 반너비
      const P = cfg.pos(nar, W, H);
      objs.forEach(o => { const q = P[o.kind]; o.X = q[0]; o.Y = q[1]; o.dz = q[2] || 0; });
      if (cfg.after) cfg.after(objs, nar, P);
      // 제목: 제자리 높이(h0)와, 위에 붙었을 때 글이 차지하는 높이(hp)
      const T0 = objs[0], te = T0.e, ld = te.querySelector('.ld');
      te.style.setProperty('--k', nar ? '0.16' : '0.22');         // 걷는 동안 제목이 줄어드는 정도(조금만)
      te.style.setProperty('--q', '0'); T0.h0 = te.offsetHeight;
      te.style.setProperty('--q', '1'); T0.hp = ld ? ld.offsetTop + ld.offsetHeight : te.offsetHeight;
      const tw = el => { if (!el) return 0; const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().width; };
      T0.bw = Math.min(W, Math.max(tw(te.querySelector('h2')), tw(ld), tw(te.querySelector('.mono'))) + 60);   // 제목 글이 차지하는 너비(그 뒤로는 문틀을 그리지 않음)
      te.style.setProperty('--q', T0.qs || '0');
      // 걷는 동안 제목이 서는 자리: 멀리 물리지 않고, 머리말과 카드 위 끝 사이(문틀 안) 한가운데. 처음 자리에서 너무 내려가지도 않게 함
      let cardTop = H; objs.forEach(o => { if (o.kind !== 'title' && o.kind !== 'tag' && o.kind !== 'ar' && o.e.offsetHeight) cardTop = Math.min(cardTop, vpy + o.Y - o.e.offsetHeight / 2); });
      const hdr = 73, top0 = vpy + T0.Y - T0.h0 / 2;
      T0.top1 = Math.round(Math.max(hdr, Math.min(top0 + 60, (hdr + cardTop - 14) / 2 - T0.hp / 2)));
      ready = true; dirty = true;
    };
    addEventListener('resize', layout); addEventListener('load', layout);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);

    const fog = rz => cl(1.12 - rz / (2.7 * D));                  // 멀수록 흐리게
    const px = v => Math.round(v * dpr) / dpr;
    let pinQ = 0, titleB = 0, titleT = 0;
    const draw = (cam, cx, cy) => {
      // ① 판(글자): 원근에 맞춰 자리·크기만 바꿈(돌리지 않음)
      for (const o of objs) {
        if (o.kind === 'title') {                                  // 제목은 지나쳐 사라지지 않는다: 걷기 시작하면 조금 작아져 위에 붙고 마지막 카드까지 남음
          const q0 = cl(cam / (0.42 * D), 0, 1), q = q0 * q0 * (3 - 2 * q0), qs = q.toFixed(3);
          if (qs !== o.qs) { o.qs = qs; o.e.style.setProperty('--q', qs); }
          pinQ = q;
          const top0 = vpy + (o.Y - cy) - o.h0 / 2, x = vpx + (o.X - cx) * (1 - q), y = top0 + (o.top1 - top0) * q;   // 위에 붙으면 흔들리지 않게 가운데 고정
          titleT = y; titleB = y + o.h0 + (o.hp - o.h0) * q + 8;    // 제목 글의 위·아래 끝(지금)
          if (o.vis !== 1) { o.vis = 1; o.e.style.visibility = 'visible'; }
          o.e.style.transform = `translate(-50%,0) translate(${px(x)}px,${px(y)}px)`;
          o.e.style.opacity = '1'; o.e.style.zIndex = 150;
          continue;
        }
        const c = cam - o.st * D, rz = o.rz ? o.rz(c, D) : o.st * D + o.dz * D - cam, den = F + rz;   // c: 이 관문까지 남은 거리(음수) / 지난 거리(양수)
        let a = 0, s = 0;
        if (den > F * 0.3 && rz < 3.2 * D) { s = F / den; a = fog(rz) * (s > 1.2 ? cl(1 - (s - 1.2) / 0.75) : 1) * (o.al ? o.al(c, D) : 1); /* 스쳐 지나가는 판은 다음 자리에 서기 전에 다 사라짐(잔상 없음) */ }
        if (a <= 0.012) { if (o.vis !== 0) { o.vis = 0; o.e.style.visibility = 'hidden'; } continue; }
        if (o.vis !== 1) { o.vis = 1; o.e.style.visibility = 'visible'; }
        const rest = Math.abs(s - 1) < 0.0005, x = vpx + (o.X - cx) * s, y = vpy + (o.Y - cy) * s;
        o.e.style.transform = `translate(-50%,-50%) translate(${rest ? px(x) : x.toFixed(2)}px,${rest ? px(y) : y.toFixed(2)}px) scale(${rest ? 1 : s.toFixed(4)})`;
        o.e.style.opacity = a.toFixed(3); o.e.style.zIndex = Math.round(s * 100);
        { const tv = cl((s - (o.tmin || 0.46)) / 0.3).toFixed(2); if (tv !== o.tv) { o.tv = tv; o.e.style.setProperty('--t', tv); } }   // 멀리 있는 판은 글자 없이 판만, 다가오면 글자가 떠오름
        if (o.past) { const pv = o.past(c, D); if (pv !== o.pv) { o.pv = pv; o.e.classList.toggle('past', pv); } }
      }
      // ② 복도(바닥 격자와 관문)
      fx.setTransform(dpr, 0, 0, dpr, 0, 0); fx.clearRect(0, 0, W, H);
      const gl = fx.createRadialGradient(vpx - cx * 0.1, vpy, 0, vpx - cx * 0.1, vpy, W * 0.42);
      gl.addColorStop(0, 'rgba(111,168,255,.2)'); gl.addColorStop(0.5, 'rgba(47,179,179,.05)'); gl.addColorStop(1, 'rgba(0,0,0,0)');
      fx.fillStyle = gl; fx.fillRect(0, 0, W, H);
      const fy = YF - cy, step = D / 3, k0 = Math.ceil((cam - F * 0.72) / step);
      fx.lineWidth = 1;
      for (let k = k0; k < k0 + 22; k++) {                         // 가로 선
        const rz = k * step - cam, s = F / (F + rz), y = vpy + fy * s; if (y > H + 2) continue;
        const a = fog(rz) * 0.42; if (a <= 0.01) break;
        fx.strokeStyle = k % 3 === 0 ? `rgba(224,169,59,${(a * 1.25).toFixed(3)})` : `rgba(120,180,255,${a.toFixed(3)})`;
        fx.beginPath(); fx.moveTo(vpx + (-XW - cx) * s, y); fx.lineTo(vpx + (XW - cx) * s, y); fx.stroke();
      }
      const sN = 3.4, lg = fx.createLinearGradient(0, vpy, 0, vpy + fy * sN);
      lg.addColorStop(0, 'rgba(120,180,255,0)'); lg.addColorStop(0.12, 'rgba(120,180,255,.1)'); lg.addColorStop(0.45, 'rgba(120,180,255,.42)'); lg.addColorStop(1, 'rgba(120,180,255,.5)');
      fx.strokeStyle = lg; fx.beginPath();
      for (let j = -3; j <= 3; j++) { const X = j * XW / 3 - cx; fx.moveTo(vpx + X * 0.02, vpy + fy * 0.02); fx.lineTo(vpx + X * sN, vpy + fy * sN); }   // 깊이 방향 선
      fx.stroke();
      fx.textAlign = 'center'; fx.textBaseline = 'bottom';
      const tf = cl(cam / (0.45 * D));                             // 제목 자리에서는 문틀을 흐리게, 걷기 시작하면 또렷하게
      // 제목 글 뒤(가운데 칸)로는 문틀·이름표를 그리지 않는다 — 문틀은 제목을 둘러싸고 그대로 보임
      const bw = objs[0].bw || 0, bx = vpx - bw / 2, by = titleT - 8, bh = titleB - titleT + 10, clipY = bw > 0;
      if (clipY) { fx.save(); fx.beginPath(); fx.rect(0, 0, W, H); fx.rect(bx, by, bw, bh); fx.clip('evenodd'); }
      for (let i = 1; i <= N + 1; i++) {                           // 관문: 지나갈 문틀(마지막 하나는 나가는 문)
        const rz = i * D - (0.42 + PRE) * D - cam, den = F + rz; if (den < F * 0.26 || rz > 3.3 * D) continue;
        const s = F / den, a = fog(rz) * (s > 1.5 ? cl(1 - (s - 1.5) / 1.6) : 1) * (0.35 + 0.65 * tf); if (a <= 0.01) continue;
        const l = vpx + (-XW - cx) * s, r = vpx + (XW - cx) * s, t = vpy + (-YT - cy) * s, b = vpy + fy * s, gold = i <= N;
        fx.lineWidth = cl(1.6 * s, 1, 5); fx.strokeStyle = gold ? `rgba(224,169,59,${(a * 0.78).toFixed(3)})` : `rgba(47,179,179,${(a * 0.78).toFixed(3)})`;
        const g = (r - l) * 0.3;                                   // 문틀 위쪽 가운데는 비워 둠(뒤의 글자를 가로지르지 않게)
        fx.beginPath(); fx.moveTo(l, b); fx.lineTo(l, t); fx.lineTo(l + g, t); fx.moveTo(r - g, t); fx.lineTo(r, t); fx.lineTo(r, b); fx.stroke();
        if (s < 1.6 && tf > 0.05 && (t - 23 * s > titleB || t + 4 < titleT - 8)) { fx.fillStyle = gold ? `rgba(255,226,154,${(a * tf).toFixed(3)})` : `rgba(140,225,225,${(a * tf).toFixed(3)})`; fx.font = `600 ${Math.max(9, 15 * s).toFixed(1)}px 'IBM Plex Mono', monospace`; fx.fillText(gold ? cfg.stations[i - 1].gate : cfg.exit, (l + r) / 2, t - 5 * s); }
      }
      if (clipY) fx.restore();
    };

    /* 매 프레임: 스크롤 → 카메라 */
    let lastKey = '', curDot = -1, vx = 0, vy = 0;
    const frame = now => {
      requestAnimationFrame(frame);
      if (!ready) { layout(); if (!ready) return; }
      const top = docTop(track), len = track.offsetHeight - innerHeight, y = scrollY;
      if (y < top - innerHeight * 1.1 || y > top + len + innerHeight * 1.1) return;   // 화면 가까이 있을 때만
      const sync = html.classList.contains('ar-sync'), t = cl((y - top) / len) * TT;
      const cam = ((sync ? camLin(t) : camAt(t)) + (G.kick || 0) * 0.02) * D;
      const wx = sync ? Math.sin(now / 1000 * 0.7) * 0.5 : tx, wy = sync ? Math.cos(now / 1000 * 0.5) * 0.3 : ty;
      vx += (wx - vx) * 0.08; vy += (wy - vy) * 0.08;
      const cx = vx * W * (W < 760 ? 0.035 : 0.05), cy = vy * H * 0.022;
      const key = cam.toFixed(1) + '|' + cx.toFixed(1) + '|' + cy.toFixed(1);
      if (key === lastKey && !dirty) return;
      lastKey = key; dirty = false;
      draw(cam, cx, cy);
      const di = cl(Math.round(cam / D + PRE * 0.5), 0, N); if (di !== curDot) { curDot = di; [...dots.children].forEach((b, i) => b.classList.toggle('on', i === di)); }
    };
    layout(); requestAnimationFrame(frame);
    return G;
  };

  /* ── 「무엇이 달라지나」: 2026이 먼저, 그다음 2027 ── */
  (() => {
    const sec = document.querySelector('#change'); if (!sec) return;
    const rows = [...sec.querySelectorAll('.cmp .row')]; if (!rows.length) return;
    const head = sec.querySelector(':scope > .w');
    const KO = { name: '이름', focus: '연구의 축', members: '회원', share: '나눔', record: '기록' };
    const data = rows.map(r => ({ k: T(r.querySelector('.k')), was: T(r.querySelector('.was')), now: T(r.querySelector('.now')) }));
    const N = data.length, PRE = 0.42, BACK = 0.22;                // 2026이 먼저 서는 자리(관문 앞), 2027이 나오면 2026이 물러나는 깊이
    makeWalk(sec, {
      only: true, pre: PRE, holdA: 0.22, holdB: 0.32, exit: '2027 · GFMR',
      title: { mono: T(head && head.querySelector('.mono')) || 'Change log · 2026 → 2027', h2: T(head && head.querySelector('h2')) || '무엇이 달라지나', ld: T(head && head.querySelector('.ld')), hint: '스크롤하면 2026을 먼저 만나고, 한 걸음 더 가면 2027이 나옵니다 ↓' },
      stations: data.map((d, i) => ({
        gate: `${p2(i + 1)} · ${d.k.toUpperCase()}`,
        objs: [
          { kind: 'was', cls: 'wk-was', build: e => e.append(mk('span', 'yr', '2026'), mk('p', '', d.was)),
            // 관문 앞(c = -PRE)에서 2026이 제 크기로 먼저 서고, 관문(c = 0)까지 가는 동안 왼쪽 뒤로 물러남. 그 뒤로는 그 자리에 서 있다가 스쳐 지나감
            rz: (c, D) => (c <= -PRE * D ? -PRE * D - c : c <= 0 ? BACK * D * ease((c + PRE * D) / (PRE * D)) : BACK * D - c),
            past: (c, D) => c > -PRE * D * 0.55 },
          { kind: 'ar', cls: 'wk-ar', build: e => e.append(mk('i', '', '→')), al: (c, D) => cl((c + PRE * D * 0.7) / (PRE * D * 0.5)) },
          { kind: 'now', cls: 'wk-now', tmin: 0.66, build: e => e.append(mk('span', 'yr', '2027'), mk('p', '', d.now)) },   // 2026이 서 있는 동안 2027은 글자 없는 판으로만, 한 걸음 더 가면 글자가 떠오름
          { kind: 'tag', cls: 'wk-tag', build: e => e.append(mk('b', '', p2(i + 1)), mk('span', '', ` / ${p2(N)} · ${d.k.toUpperCase()} · ${KO[d.k.toLowerCase()] || ''}`)) }
        ]
      })).concat([{
        // 마지막: 다섯 가지 변화를 한 장에 모아 다시 보여 줌(걸어오며 본 것을 한눈에 새김)
        gate: 'ALL · 한눈에', noPre: true, w: 0.7,                    // 싱크에서는 조금 빨리 다가가 그 앞에 머묾
        objs: [{ kind: 'sum', cls: 'wk-sum', build: e => {
          e.append(mk('p', 'wk-sum-h', '한눈에 보기 · 2026 → 2027'));
          data.forEach((d, i) => { const r = mk('div', 'r'); r.append(mk('b', 'k', KO[d.k.toLowerCase()] || d.k), mk('span', 'a', d.was), mk('i', '', '→'), mk('strong', 'b', d.now)); e.append(r); });
        } }]
      }]),
      pos: (nar, W, H) => nar
        ? { title: [0, -H * 0.085], was: [0, H * 0.2], ar: [0, H * 0.295, 0.1], now: [0, H * 0.39], tag: [0, H * 0.39], sum: [0, H * 0.31] }
        : { title: [0, -H * 0.13], was: [-W * 0.222, H * 0.26], ar: [0, H * 0.26, 0.1], now: [W * 0.222, H * 0.26], tag: [0, H * 0.26], sum: [0, H * 0.27] },
      after: (objs, nar, P) => {
        // 2026·2027 글은 모두 한 줄·가운데: 관문마다 두 판 가운데 긴 글이 판 너비에 들어가는 크기로 글자 크기를 똑같이 맞춤
        const base = nar ? 20 : 25;
        for (let st = 1; st <= N; st++) {
          const pr = objs.filter(o => o.st === st && (o.kind === 'was' || o.kind === 'now'));
          pr.forEach(o => o.e.style.setProperty('--cf', base + 'px'));
          let k = 1; pr.forEach(o => { const t = o.e.lastChild, cs = getComputedStyle(o.e), room = o.e.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); k = Math.min(k, room / Math.max(1, t.scrollWidth)); });
          const f = Math.max(10.5, Math.floor(base * k * 10) / 10) + 'px'; pr.forEach(o => o.e.style.setProperty('--cf', f));
        }
        objs.forEach(o => {
          if (o.kind === 'ar') o.e.firstChild.textContent = nar ? '↓' : '→';
          if (o.kind === 'tag') { const now = objs.find(q => q.kind === 'now' && q.st === o.st); o.Y = P.now[1] + now.e.offsetHeight / 2 + (nar ? 26 : 34); }   // 이름표는 2027 판 바로 아래
        });
      }
    });
  })();

  /* ── 「회원 모집」: 열 가지 요건이 둘씩 다섯 관문으로 ── */
  (() => {
    const sec = document.querySelector('#join'); if (!sec) return;
    const lis = [...sec.querySelectorAll('.req li')].map(T); if (lis.length < 2) return;
    const N = Math.ceil(lis.length / 2), total = lis.length;
    const card = (n, txt) => e => e.append(mk('b', 'no', p2(n)), mk('p', '', txt));
    makeWalk(sec, {
      only: false, holdB: 0.36, exit: `${total} / ${total} · JOIN`,
      title: { mono: 'Join · 회원 모집', h2: `${['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'][total] || total} 가지 요건`, ld: '이 가운데 하나라도 해당하면 지원할 수 있습니다.', hint: '스크롤하면 요건이 둘씩 차례로 지나가고, 끝에서 한눈에 모아 보여 드립니다 ↓' },
      stations: Array.from({ length: N }, (_, i) => {
        const a = i * 2 + 1, b = i * 2 + 2, objs = [{ kind: 'ra', cls: 'wk-req', build: card(a, lis[a - 1]) }];
        if (lis[b - 1]) objs.push({ kind: 'rb', cls: 'wk-req', build: card(b, lis[b - 1]) });
        objs.push({ kind: 'tag', cls: 'wk-tag', build: e => e.append(mk('b', '', lis[b - 1] ? `${p2(a)}–${p2(b)}` : p2(a)), mk('span', '', ` / ${p2(total)} · 참여 요건`)) });
        return { gate: lis[b - 1] ? `${p2(a)} · ${p2(b)}` : p2(a), objs };
      }),
      pos: (nar, W, H) => nar
        ? { title: [0, -H * 0.085], ra: [0, H * 0.19], rb: [0, H * 0.41], tag: [0, H * 0.41] }   // 위아래로 세울 때는 읽는 순서대로: 홀수 번호(01)가 위, 짝수 번호(02)가 아래
        : { title: [0, -H * 0.13], ra: [-W * 0.212, H * 0.26], rb: [W * 0.212, H * 0.26], tag: [0, H * 0.26] },
      after: (objs, nar, P) => {
        const cards = objs.filter(o => o.kind === 'ra' || o.kind === 'rb'), box = cards[0].e.parentElement;
        // 요건 글은 모두 한 줄·가운데: 가장 긴 글이 판 너비에 들어가는 크기로 글자 크기를 똑같이 맞춤
        const base = nar ? 19 : 23; box.style.setProperty('--rf', base + 'px');
        let k = 1; cards.forEach(o => { const t = o.e.lastChild, cs = getComputedStyle(o.e), room = o.e.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); k = Math.min(k, room / Math.max(1, t.scrollWidth)); });
        box.style.setProperty('--rf', Math.max(10.5, Math.floor(base * k * 10) / 10) + 'px');
        objs.forEach(o => { if (o.kind !== 'tag') return; const pr = cards.filter(q => q.st === o.st), low = pr[pr.length - 1]; o.Y = P[nar ? low.kind : 'ra'][1] + low.e.offsetHeight / 2 + (nar ? 26 : 34); });   // 이름표는 아래쪽 판 바로 밑
      }
    });
  })();
})();
