/* 걸어 들어가는 텍스트 섹션 — 「무엇이 달라지나」를 2026 → 2027 복도로.
   화면을 고정해 두고 스크롤하면 카메라가 복도를 앞으로 걷는다. 다섯 관문마다 2026(뒤, 흐림)과 2027(앞, 금테) 판이 서 있고,
   멀리서 작게 보이다가 다가와 제자리(원래 크기)에서 잠깐 머문 뒤 양옆으로 스쳐 지나간다.
   글자는 늘 정면(기울이지 않음). 머무는 자리에서는 크기 1 그대로라 또렷하다.
   움직임을 끄면(MOTION OFF) 만들지 않고 원래의 표가 그대로 보인다. 문구는 index.html 의 #change .row 에서 읽어 온다. */
(() => {
  const html = document.documentElement;
  if (!html.classList.contains('m')) return;
  const sec = document.querySelector('#change'); if (!sec) return;
  const rows = [...sec.querySelectorAll('.cmp .row')]; if (!rows.length) return;
  const T = n => (n ? n.textContent.replace(/\s+/g, ' ').trim() : '');
  const KO = { name: '이름', focus: '연구의 축', members: '회원', share: '나눔', record: '기록' };
  const data = rows.map(r => ({ k: T(r.querySelector('.k')), was: T(r.querySelector('.was')), now: T(r.querySelector('.now')) }));
  const N = data.length, HOLD = 0.35, SEG = N + HOLD;           // 관문 수, 관문마다 머무는 비율, 전체 구간 수
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = x => x * x * (3 - 2 * x);
  const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  /* ── 뼈대 ── */
  sec.classList.add('wk');
  const track = mk('div', 'wk-track'), stage = mk('div', 'wk-stage'), cv = mk('canvas', 'wk-cv'), space = mk('div', 'wk-space'), dots = mk('div', 'wk-dots');
  stage.setAttribute('aria-hidden', 'true');                     // 읽기용 원문은 그대로 남겨 둠(화면에는 숨김)
  stage.append(cv, space, dots); track.appendChild(stage); sec.appendChild(track);
  const fx = cv.getContext('2d');
  const objs = [];
  const add = (cls, kind, st, build) => { const e = mk('div', 'wk-o ' + cls); build(e); space.appendChild(e); const o = { e, kind, st }; objs.push(o); return o; };
  const head = sec.querySelector(':scope > .w');
  add('wk-title', 'title', 0, e => {
    e.append(mk('p', 'mono', T(head && head.querySelector('.mono')) || 'Change log · 2026 → 2027'), mk('h2', '', T(head && head.querySelector('h2')) || '무엇이 달라지나'), mk('p', 'ld', T(head && head.querySelector('.ld'))), mk('p', 'wk-hint', '스크롤하면 2026에서 2027로 걸어 들어갑니다 ↓'));
  });
  data.forEach((d, i) => {
    const st = i + 1, no = String(st).padStart(2, '0');
    add('wk-was', 'was', st, e => e.append(mk('span', 'yr', '2026'), mk('p', '', d.was)));
    add('wk-ar', 'ar', st, e => e.append(mk('i', '', '→')));
    add('wk-now', 'now', st, e => e.append(mk('span', 'yr', '2027'), mk('p', '', d.now)));
    add('wk-tag', 'tag', st, e => e.append(mk('b', '', no), mk('span', '', ` / ${String(N).padStart(2, '0')} · ${d.k.toUpperCase()} · ${KO[d.k.toLowerCase()] || ''}`)));
  });
  for (let i = 0; i <= N; i++) {
    const b = mk('button'); b.type = 'button'; b.tabIndex = -1; b.addEventListener('click', () => scrollTo({ top: G.yOf(i), behavior: 'smooth' })); dots.appendChild(b);
    const m = mk('i', 'mk'); m.dataset.st = i; m._y = () => G.yOf(i); track.appendChild(m);              // 오디오 싱크 스크롤이 머무를 자리
  }

  /* ── 자리(문서 좌표) ── */
  const docTop = el => { let y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; };
  const G = window.GFMRwalk = { kick: 0, n: N + 1, yOf: st => Math.round(docTop(track) + (track.offsetHeight - innerHeight) * (st + HOLD / 2) / SEG) };
  sec._y = () => G.yOf(0);                                        // '#change' 로 오면 제목 자리에 섬

  /* ── 공간 배치(화면 크기에 맞춰) ── */
  let W = 0, H = 0, F = 900, D = 1300, vpx = 0, vpy = 0, YF = 0, YT = 0, XW = 0, L = null, dpr = 1;
  const layout = () => {
    W = stage.clientWidth; H = stage.clientHeight; if (!W || !H) return;
    const nar = W < 760; stage.classList.toggle('nar', nar);
    dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    F = nar ? 720 : 900; D = F * 1.45;                            // 초점 거리, 관문 사이 거리
    vpx = W / 2; vpy = H * (nar ? 0.3 : 0.36);                    // 소실점(멀리 있는 것이 모이는 자리)
    YF = H * (nar ? 0.6 : 0.52); YT = H * (nar ? 0.2 : 0.26); XW = W * (nar ? 0.66 : 0.58);   // 바닥, 관문 높이, 복도 반너비
    L = nar
      ? { title: [0, -H * 0.085, 0], was: [-W * 0.05, H * 0.17, 0.22], ar: [0, H * 0.283, 0.1], now: [W * 0.04, H * 0.4, 0], tag: [0, H * 0.4, 0] }
      : { title: [0, -H * 0.13, 0], was: [-W * 0.215, H * 0.26, 0.22], ar: [W * 0.005, H * 0.26, 0.1], now: [W * 0.215, H * 0.26, 0], tag: [0, H * 0.26, 0] };
    objs.forEach(o => { const p = L[o.kind]; o.X = p[0]; o.Y = p[1]; o.Z = o.st * D + p[2] * D; if (o.kind === 'ar') o.e.firstChild.textContent = nar ? '↓' : '→'; });
    // 이름표는 2027 판 바로 아래(판 높이는 글 길이에 따라 다름)
    objs.forEach(o => { if (o.kind !== 'tag') return; const now = objs.find(q => q.kind === 'now' && q.st === o.st); o.Y = L.now[1] + now.e.offsetHeight / 2 + (nar ? 26 : 34); });
    dirty = true;
  };
  let dirty = true;
  addEventListener('resize', layout); addEventListener('load', layout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);

  /* ── 보는 자리: 마우스 · 휴대폰 기울기 ── */
  let tx = 0, ty = 0, vx = 0, vy = 0, gyro = false;
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; tx = (e.clientX / innerWidth - 0.5) * 2; ty = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });
  addEventListener('deviceorientation', e => { if (e.gamma == null) return; gyro = true; tx = cl(e.gamma / 20, -1, 1); ty = cl(((e.beta || 0) - 45) / 26, -1, 1); }, { passive: true });

  /* ── 그리기 ── */
  const fog = rz => cl(1.12 - rz / (2.7 * D));                    // 멀수록 흐리게
  const px = v => Math.round(v * dpr) / dpr;
  const draw = (cam, cx, cy) => {
    // ① 판(글자): 원근에 맞춰 자리·크기만 바꿈(돌리지 않음)
    for (const o of objs) {
      const rz = o.Z - cam, den = F + rz;
      let a = 0, s = 0;
      if (den > F * 0.3 && rz < 3.2 * D) { s = F / den; a = fog(rz) * (s > 1.2 ? cl(1 - (s - 1.2) / 1.25) : 1); if (o.kind === 'title') a *= cl(1 - (s - 1.02) / 0.9); }
      if (a <= 0.012) { if (o.vis !== 0) { o.vis = 0; o.e.style.visibility = 'hidden'; } continue; }
      if (o.vis !== 1) { o.vis = 1; o.e.style.visibility = 'visible'; }
      const rest = Math.abs(s - 1) < 0.0005, x = vpx + (o.X - cx) * s, y = vpy + (o.Y - cy) * s;
      o.e.style.transform = `translate(-50%,-50%) translate(${rest ? px(x) : x.toFixed(2)}px,${rest ? px(y) : y.toFixed(2)}px) scale(${rest ? 1 : s.toFixed(4)})`;
      o.e.style.opacity = a.toFixed(3); o.e.style.zIndex = Math.round(s * 100);
      if (o.kind !== 'title') { const tv = cl((s - 0.46) / 0.3).toFixed(2); if (tv !== o.tv) { o.tv = tv; o.e.style.setProperty('--t', tv); } }   // 멀리 있는 판은 글자 없이 판만(작은 글자가 겹쳐 보이지 않게), 다가오면 글자가 떠오름
    }
    // ② 복도(바닥 격자와 관문)
    fx.setTransform(dpr, 0, 0, dpr, 0, 0); fx.clearRect(0, 0, W, H);
    const gl = fx.createRadialGradient(vpx - cx * 0.1, vpy, 0, vpx - cx * 0.1, vpy, W * 0.42);
    gl.addColorStop(0, 'rgba(111,168,255,.2)'); gl.addColorStop(0.5, 'rgba(47,179,179,.05)'); gl.addColorStop(1, 'rgba(0,0,0,0)');
    fx.fillStyle = gl; fx.fillRect(0, 0, W, H);
    const fy = YF - cy, step = D / 3, k0 = Math.ceil((cam - F * 0.72) / step);
    fx.lineWidth = 1;
    for (let k = k0; k < k0 + 22; k++) {                           // 가로 선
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
    const tf = cl(cam / (0.45 * D));                               // 제목 자리에서는 문틀을 흐리게, 걷기 시작하면 또렷하게
    for (let i = 1; i <= N + 1; i++) {                             // 관문: 지나갈 문틀(마지막 하나는 나가는 문)
      const rz = i * D - 0.42 * D - cam, den = F + rz; if (den < F * 0.26 || rz > 3.3 * D) continue;
      const s = F / den, a = fog(rz) * (s > 1.5 ? cl(1 - (s - 1.5) / 1.6) : 1) * (0.35 + 0.65 * tf); if (a <= 0.01) continue;
      const l = vpx + (-XW - cx) * s, r = vpx + (XW - cx) * s, t = vpy + (-YT - cy) * s, b = vpy + fy * s, gold = i <= N;
      fx.lineWidth = cl(1.6 * s, 1, 5); fx.strokeStyle = gold ? `rgba(224,169,59,${(a * 0.78).toFixed(3)})` : `rgba(47,179,179,${(a * 0.78).toFixed(3)})`;
      const g = (r - l) * 0.3;                                    // 문틀 위쪽 가운데는 비워 둠(뒤의 글자를 가로지르지 않게)
      fx.beginPath(); fx.moveTo(l, b); fx.lineTo(l, t); fx.lineTo(l + g, t); fx.moveTo(r - g, t); fx.lineTo(r, t); fx.lineTo(r, b); fx.stroke();
      if (s < 1.6 && tf > 0.05) { fx.fillStyle = gold ? `rgba(255,226,154,${(a * tf).toFixed(3)})` : `rgba(140,225,225,${(a * tf).toFixed(3)})`; fx.font = `600 ${Math.max(9, 15 * s).toFixed(1)}px 'IBM Plex Mono', monospace`; fx.fillText(gold ? `${String(i).padStart(2, '0')} · ${data[i - 1].k.toUpperCase()}` : '2027 · GFMR', (l + r) / 2, t - 5 * s); }
    }
  };

  /* ── 매 프레임: 스크롤 → 카메라 ── */
  let lastKey = '', curDot = -1;
  const frame = now => {
    requestAnimationFrame(frame);
    if (!L) { layout(); if (!L) return; }
    const top = docTop(track), len = track.offsetHeight - innerHeight, y = scrollY;
    if (y < top - innerHeight * 1.1 || y > top + len + innerHeight * 1.1) return;   // 화면 가까이 있을 때만
    const sync = html.classList.contains('ar-sync'), t = cl((y - top) / len) * SEG;
    let cam;
    if (sync) cam = cl(t - HOLD / 2, 0, N) * D;                   // 싱크 재생: 멈춤 없이 고르게 걸음(머무를 자리에서는 관문에 딱 섬)
    else { const i = Math.min(N, Math.floor(t)); cam = (i + ease(cl((t - i - HOLD) / (1 - HOLD)))) * D; }   // 관문마다 잠깐 머묾
    cam += (G.kick || 0) * D * 0.02;
    const wx = sync ? Math.sin(now / 1000 * 0.7) * 0.5 : tx, wy = sync ? Math.cos(now / 1000 * 0.5) * 0.3 : ty;
    vx += (wx - vx) * 0.08; vy += (wy - vy) * 0.08;
    const cx = vx * W * (W < 760 ? 0.035 : 0.05), cy = vy * H * 0.022;
    const key = cam.toFixed(1) + '|' + cx.toFixed(1) + '|' + cy.toFixed(1);
    if (key === lastKey && !dirty) return;
    lastKey = key; dirty = false;
    draw(cam, cx, cy);
    const di = Math.round(cam / D); if (di !== curDot) { curDot = di; [...dots.children].forEach((b, i) => b.classList.toggle('on', i === di)); }
  };
  layout(); requestAnimationFrame(frame);
})();
