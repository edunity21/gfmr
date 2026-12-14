/* AR · 깊이 레이어 — 사진 말고도 웹페이지 전체가 입체 공간·증강현실처럼 보이게.
   글자는 기울이거나 뒤집지 않는다: 깊이에 따른 시차(위치·크기)만 쓴다.
   ① 카드마다 깊이가 달라 스크롤할 때 서로 다른 빠르기로 떠 움직인다(시차)
   ② 화면 가운데 가장 가까운 카드에 AR 추적 표시(모서리 괄호·이름표)가 따라붙는다
   ③ 뒤 공간에 깊이를 가진 먼지가 떠 있다
   ④ 오디오 싱크 스크롤 중에는 뷰파인더(화면 모서리·시간·장면 이름)가 켜지고, 추적 표시가 화면이 확대한 곳에 고정된다
   참여 신청서(apply.html)와 신청서 작성 예시 창에는 쓰지 않는다. */
(() => {
  const html = document.documentElement;
  if (!html.classList.contains('m')) return;              // 움직임 끔이면 아무것도 하지 않음
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* ── 입체 무대(공간 UI): 텍스트 섹션을 방 안에 떠 있는 유리판으로 ──
     글자는 늘 정면(기울이지 않음)·겹침 없이 또렷하게. 깊이는
     ① 원근 격자 바닥·천장(방) ② 유리판이 격자를 가림 ③ 앞판·뒤판이 보는 자리(마우스·휴대폰 기울기)에 따라 엇갈림
     ④ 멀리서 다가오는 크기·밝기 로 낸다. 적용할 섹션은 STAGE_SEL 에 적는다. */
  const STAGE_SEL = '#change';
  const stages = $$(STAGE_SEL).map(sec => {
    sec.classList.add('sp');
    const P = (sel, z) => $$(sel, sec).map(el => ({ el, z }));
    return { sec, vis: 0, rows: $$('.row', sec).map(el => ({ el, c: 0 })),
      planes: [...P('.w > .mono', 0.5), ...P('.w > h2', -1), ...P('.w > .ld', 0.3), ...P('.row .was', 1.1), ...P('.row .now', -1.7)] };
  });

  /* ── 대상 카드 ── */
  const SEL = [
    ['.hero .stats > div', '첫 화면'], ['.doc .card', ''], ['.doc .fig', ''], ['#change .row', '달라지는 점'],
    ['#join .req li', '참여 요건', 1], ['#join .join-cta', '회원 모집'], ['#ci .cb', 'CI'], ['#ci .card', 'CI'], ['#ci .concept', 'CI'],
    ['#links .lg', '링크'], ['#links .share', '공유'], ['.ft .logos .chip:not(.ce)', '로고']
  ];
  const DEPTH = [0.55, 1, 1.45];
  const items = [];
  SEL.forEach(([s, sec, fk]) => $$(s).forEach((el, i) => {
    if (el.closest('.arc, .scn, .gd, .sp')) return;
    el.classList.add('ar-it');
    items.push({ el, k: fk || DEPTH[(items.length + i) % 3], sec, c: 0, h: 0, on: false });
  }));
  const far = $$('.sec > .big, .doc > .big').map(el => ({ el, c: 0 }));
  const nameOf = it => {
    const h = it.el.querySelector('h3, h4, strong, .nm, .k, figcaption, b, span');
    let t = (h ? [...h.childNodes].map(n => n.nodeName === 'BR' ? ' ' : n.textContent).join('') : it.el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!t) { const im = it.el.querySelector('img[alt]'); t = im ? im.alt : ''; }
    if (t.length > 26) t = t.slice(0, 25) + '…';
    const sec = it.el.closest('section'), sl = sec && (sec.getAttribute('aria-label') || '').split('·')[0].trim();
    return [sl || it.sec, t];
  };

  /* 문서 안 위치(변형과 무관하게 offsetTop으로) */
  const docTop = el => { let y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; };
  const measure = () => { stages.forEach(st => st.rows.forEach(r => { r.c = docTop(r.el) + r.el.offsetHeight / 2; })); items.forEach(it => { it.c = docTop(it.el) + it.el.offsetHeight / 2; it.h = it.el.offsetHeight; }); far.forEach(f => { f.c = docTop(f.el.parentElement) + 200; }); };
  measure();
  addEventListener('load', measure); addEventListener('resize', () => { measure(); dirty = true; });
  setInterval(measure, 2500);                                 // 늦게 뜨는 그림·글꼴로 자리가 바뀌어도

  /* ── 뒤 공간의 먼지(깊이 3단) ── */
  const fld = document.createElement('canvas'); fld.className = 'ar-field'; fld.setAttribute('aria-hidden', 'true');
  document.body.prepend(fld);
  const fx = fld.getContext('2d');
  let vx = 0, vy = 0, roomA = 0;                                 // 보는 자리(-1~1), 방 격자 밝기
  const dots = []; for (let i = 0; i < 90; i++) dots.push([Math.random(), Math.random(), [0.12, 0.3, 0.6][i % 3], Math.random()]);
  const drawField = () => {
    const W = Math.round(innerWidth * 1.16), H = Math.round(innerHeight * 1.12);   // 보는 자리만큼 옮겨도 가장자리가 비지 않게 넉넉히
    if (fld.width !== W || fld.height !== H) { fld.width = W; fld.height = H; }
    fx.clearRect(0, 0, W, H);
    for (const [x, y, z, c] of dots) {
      const yy = ((y * H * 3 - scrollY * z) % (H * 3) + H * 3) % (H * 3) - H;   // 깊을수록 느리게
      if (yy < -4 || yy > H + 4) continue;
      fx.fillStyle = c > 0.8 ? `rgba(224,169,59,${0.18 + z * 0.45})` : `rgba(170,200,255,${0.1 + z * 0.4})`;
      fx.beginPath(); fx.arc(x * W, yy, 0.6 + z * 1.6, 0, 6.283); fx.fill();
    }
    if (roomA > 0.01) drawRoom(roomA);
  };

  /* 방: 지평선으로 모이는 바닥·천장 격자. 스크롤하면 가로 선이 다가와 앞으로 걷는 느낌.
     깊이 방향 선·지평선 빛은 한 번만 그려 두고(roomImg), 보는 자리가 바뀌면 캔버스째 옮긴다(다시 그리지 않음). */
  const VPY = 0.44;                                               // 지평선 높이(화면 기준)
  const room = document.createElement('canvas'); room.className = 'ar-room'; room.setAttribute('aria-hidden', 'true'); document.body.prepend(room);
  let roomKey = '';
  const buildRoom = (W, H, hx, hy, vw) => {
    room.width = W; room.height = H; const g2 = room.getContext('2d');
    g2.save(); g2.translate(hx, hy); g2.scale(1, 0.34);
    const g = g2.createRadialGradient(0, 0, 0, 0, 0, vw * 0.6);
    g.addColorStop(0, 'rgba(111,168,255,.2)'); g.addColorStop(0.45, 'rgba(47,179,179,.06)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    g2.fillStyle = g; g2.beginPath(); g2.arc(0, 0, vw * 0.6, 0, 6.283); g2.fill(); g2.restore();
    for (const dir of [1, -1]) {
      const edge = dir > 0 ? H : 0, span = Math.abs(edge - hy), k = dir > 0 ? 1 : 0.5;
      const lg = g2.createLinearGradient(0, hy, 0, edge);
      lg.addColorStop(0, 'rgba(111,168,255,0)'); lg.addColorStop(0.2, `rgba(111,168,255,${0.05 * k})`); lg.addColorStop(1, `rgba(120,180,255,${0.44 * k})`);
      g2.strokeStyle = lg; g2.lineWidth = 1; g2.beginPath();
      for (let n = -18; n <= 18; n++) { g2.moveTo(hx, hy); g2.lineTo(hx + n * span * 0.62, edge); }
      g2.stroke();
    }
  };
  const drawRoom = a => {
    const W = fld.width, H = fld.height, vh = innerHeight, hy = (H - vh) / 2 + vh * VPY;
    const key = W + 'x' + H; if (key !== roomKey) { buildRoom(W, H, W / 2, hy, innerWidth); roomKey = key; }
    const ph = ((scrollY / 260) % 1 + 1) % 1; fx.fillStyle = 'rgb(120,180,255)';
    for (const dir of [1, -1]) {                                   // 가로 선(스크롤하면 다가옴)
      const edge = dir > 0 ? H : 0, span = Math.abs(edge - hy), k = dir > 0 ? 1 : 0.5;
      for (let n = 0; n < 18; n++) { const f = 1 / (n + 1 - ph); if (f > 1.01) continue; fx.globalAlpha = a * k * (0.03 + 0.41 * f); fx.fillRect(0, Math.round(hy + dir * span * f), W, 1); }
    }
    fx.globalAlpha = 1;
  };

  let over = null, overName = null;                              // 추적 네모칸은 쓰지 않음(보기에 걸리적거림)

  /* ── 싱크 뷰파인더 ── */
  let syncOn = false;                                            // 싱크 뷰파인더도 쓰지 않음

  /* ── 입체 엠블럼: 같은 그림을 깊이로 겹쳐 두께를 만들고, 보는 자리(원근 기준점)를 움직여 옆면이 드러나게 ── */
  const emb = $('.hero .emb'), embImg = emb && $('img', emb), layers = [];
  if (emb && embImg) {
    const dial = emb.closest('.dial'); if (dial) { const hb = document.createElement('div'); hb.className = 'holo-base'; hb.setAttribute('aria-hidden', 'true'); dial.appendChild(hb); }
  }
  let px = 0, py = 0, tpx = 0, tpy = 0;                           // 마우스가 있으면 그쪽에서 보는 것처럼
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; tpx = (e.clientX / innerWidth - 0.5) * 2; tpy = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });
  let gyro = false, gx = 0, gy = 0;
  const cl = v => Math.max(-1, Math.min(1, v));
  addEventListener('deviceorientation', e => { if (e.gamma == null) return; gyro = true; gx = cl(e.gamma / 20); gy = cl(((e.beta || 0) - 45) / 26); }, { passive: true });
  const coarse = matchMedia('(hover: none)').matches;
  const drawEmb = now => {
    return;
    const r = emb.getBoundingClientRect(); if (r.bottom < -50 || r.top > innerHeight + 50) return;
    const t = now / 1000, auto = !tpx && !tpy;
    px += ((auto ? Math.cos(t * 0.6) * 0.7 : tpx) - px) * 0.06;
    py += ((auto ? Math.sin(t * 0.6) * 0.5 : tpy) - py) * 0.06;
    emb.style.perspectiveOrigin = `${(50 - px * 90).toFixed(1)}% ${(50 - py * 90 - (scrollY / innerHeight) * 40).toFixed(1)}%`;
    const tr = embImg.style.transform || '';                       // 떠오르는 움직임을 겹친 층에도 똑같이
    for (const im of layers) im.style.transform = `${tr} translateZ(${im.dataset.z}px)`;
  };

  /* ── 매 프레임 ── */
  let dirty = true, lastY = -1, lvx = 9, lvy = 9, lastTr = '';
  const frame = now => {
    const y = scrollY, vh = innerHeight, mid = y + vh / 2;
    // 보는 자리: 싱크 재생 중·기울기 센서 없는 휴대폰은 천천히 떠다니고, PC는 마우스, 휴대폰은 기울기를 따름
    const tt = now / 1000, auto = syncOn || (coarse && !gyro);
    const wx = auto ? Math.sin(tt * 0.62) * 0.6 : gyro ? gx : tpx, wy = auto ? Math.cos(tt * 0.47) * 0.35 : gyro ? gy : tpy;
    vx += (wx - vx) * 0.07; vy += (wy - vy) * 0.07;
    let ra = 0;
    for (const st of stages) { const top = docTop(st.sec) - y, ov = Math.min(vh, top + st.sec.offsetHeight) - Math.max(0, top); st.vis = Math.max(0, Math.min(1, (ov / vh - 0.2) / 0.4)); st.near = ov > -vh * 0.4; if (st.vis > ra) ra = st.vis; }
    const moved = Math.abs(vx - lvx) + Math.abs(vy - lvy) > 0.002, scrolled = y !== lastY || dirty;
    if (ra !== roomA) { roomA = ra; dirty = true; room.style.opacity = ra.toFixed(3); }
    for (const st of stages) {
      if (!st.near || !(scrolled || moved || (st.hold && now - st.hold < 2200) || st.left)) continue;
      const hy = vh * (VPY + vy * 0.035), hx = innerWidth / 2 + vx * innerWidth * 0.06, cx = innerWidth / 2;
      let ri = -1;
      for (const r of st.rows) { ri++;                             // 줄(유리판): 아래에서는 멀리서 다가오고, 위로는 곁을 지나감
        const cy = r.c - y, d = (cy - vh * 0.5) / vh; let sc = 1, op = 1;
        if (d > 0.2) { const e = Math.min(1, (d - 0.2) / 0.36); sc = 1 - 0.22 * e * e; op = 1 - 0.8 * e * e; }
        else if (d < -0.26) { const e = Math.min(1, (-d - 0.26) / 0.3); sc = 1 + 0.05 * e; op = 1 - 0.6 * e; }
        if (syncOn) { if (st.left && now - st.left > 1600) { st.left = 0; st.hold = 0; } const a = st.left ? 1 : st.hold ? 1 - Math.pow(1 - Math.max(0, Math.min(1, (now - st.hold - ri * 95) / 540)), 3) : 0; sc = 0.72 + 0.28 * a; op = a; }   // 싱크: 도착하면 판이 멀리서 차례로 다가옴
        r.el.style.translate = `${((hx - cx) * (1 - sc)).toFixed(1)}px ${((hy - cy) * (1 - sc)).toFixed(1)}px`; r.el.style.scale = sc.toFixed(4); r.el.style.opacity = op.toFixed(3); r.el.style.zIndex = Math.round(60 - d * 100);   // 먼 판은 가까운 판 뒤로
      }
      for (const pl of st.planes) {                                // 뒤판은 보는 쪽으로, 앞판은 반대로
        if (syncOn && pl.z > -1) { if (!pl.f) { pl.f = 1; pl.el.style.translate = ''; } continue; }   // 싱크 중엔 앞판만 움직임(층 수를 줄여 가볍게)
        pl.f = 0; pl.el.style.translate = `${(vx * pl.z * 9).toFixed(1)}px ${(vy * pl.z * 5).toFixed(1)}px`;
      }
      // (유리 반사·그림자 방향은 고정: 판을 다시 그리지 않고 옮기기만 함)
    }
    if (scrolled) drawField();
    if (moved) { lvx = vx; lvy = vy; const k = roomA > 0.01 && !syncOn ? 1 : 0, tr = `${(vx * innerWidth * 0.06 * k).toFixed(1)}px ${(vy * innerHeight * 0.035 * k).toFixed(1)}px`; if (tr !== lastTr) { lastTr = tr; fld.style.translate = tr; room.style.translate = tr; } }   // 방·먼지: 가장 먼 층(싱크 중엔 그대로 둠)
    if (y !== lastY || dirty) {
      lastY = y; dirty = false;
      // ① 시차: 화면 가운데에서 멀수록 깊이만큼 밀리고 살짝 작아짐(가까울수록 크게, 빨리)
      for (const it of items) {
        const d = (it.c - mid) / vh;
        if (d < -1.4 || d > 1.4) { if (it.on) { it.el.style.translate = ''; it.el.style.scale = ''; it.on = false; } continue; }
        it.on = true;
        const a = Math.max(-1, Math.min(1, d));
        it.el.style.translate = `0 ${(-a * it.k * 34).toFixed(1)}px`;
        it.el.style.scale = (1 - Math.abs(a) * 0.045 * it.k).toFixed(4);
      }
      for (const f of far) { const d = (f.c - mid) / vh; if (d < -2 || d > 2) continue; f.el.style.translate = `${(d * 60).toFixed(1)}px ${(d * 90).toFixed(1)}px`; }   // 가장 먼 층: 크게 엇갈려 흐름
    }
    drawEmb(now);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  /* 왼쪽 위 로고 빛 훑기 */


  /* ── 오디오 싱크 스크롤과 잇기 ── */
  window.GFMRar = {
    sync(on) { syncOn = !!on; html.classList.toggle('ar-sync', syncOn); if (!on) { over = null; overName = null; stages.forEach(st => { st.hold = 0; st.left = 0; }); dirty = true; } },
    focus(el, name) { over = el || null; overName = el ? (name || ['LOCK', '']) : null; if (!el) stages.forEach(st => { if (st.hold && !st.left) st.left = performance.now(); }); },   // 떠날 때는 판을 그대로 둠
    hold(el) { stages.forEach(st => { if (st.sec !== el) return; st.hold = performance.now(); st.left = 0; st.rows.forEach(r => { r.el.style.translate = ''; r.el.style.scale = ''; }); }); },
    scene() {},
    hideFor(ms) { over = null; overName = null; }
  };
})();
