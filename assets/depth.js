/* 입체 무대(공간 UI) — 텍스트 섹션 전체를 방 안에 떠 있는 판으로.
   글자는 기울이거나 뒤집지 않고, 제자리에서는 원래 크기 그대로 또렷하게 둔다(겹침·색 번짐 없음).
   깊이는 네 가지로 낸다.
   ① 방: 지평선으로 모이는 바닥 격자. 스크롤하면 가로 선이 다가와 앞으로 걷는 느낌
   ② 판: 카드·줄이 격자를 가리는 판이 되어, 아래에서는 멀리서(작고 흐리게) 다가오고 위로는 곁을 지나감
   ③ 층: 제목은 앞, 작은 글은 뒤. 카드도 깊이가 달라 스크롤할 때 다른 빠르기로 움직임
   ④ 보는 자리: PC는 마우스, 휴대폰은 기울기(센서가 없으면 제목만 천천히 떠다님)에 따라 층이 엇갈림
   3D 아카이브·지구본·장면 캐러셀·「무엇이 달라지나」 복도(walk.js)·참여 신청서에는 쓰지 않는다(따로 입체가 있거나, 입력 화면).
   적용 범위와 깊이는 아래 CFG 에서 고친다. */
(() => {
  const html = document.documentElement;
  if (!html.classList.contains('m')) return;              // 움직임 끔이면 아무것도 하지 않음
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const cl = (v, a = -1, b = 1) => Math.max(a, Math.min(b, v));

  /* ── 무대 구성 ──
     sec: 섹션 / panels: 다가오는 판 / stagger: 판마다 깊이를 엇갈리게 / soft: 다가오기를 약하게(목록이 늘 읽히게)
     enter: 0 이면 아래에서 다가오기 없음(첫 화면) / room: 방 격자 밝기 / arrive: 싱크 재생 때 판이 차례로 다가옴
     conv: 먼 판이 소실점 쪽으로 모이는 정도(기본 0.3 — 판끼리·글 위로 겹쳐 보이지 않게. 줄만 있는 섹션은 1)
     planes: [선택자, 깊이] — 음수는 앞(보는 쪽과 반대로 움직임), 양수는 뒤 */
  const HEAD = [['.w > .mono', 0.5], ['.w > h2', -1], ['.w > .ld', 0.3]];
  const CFG = [
    { sec: '.hero', panels: '.stats > div', stagger: 1, enter: 0, planes: [['.hero-k', 0.5], ['.ht', -1], ['.w > div > .ld', 0.3], ['.cta', -0.5], ['.dial', -1.3]] },
    { sec: '.part', planes: [['.w > .mono', 0.5], ['.w > h2', -1], ['.w > .d', 0.3]] },
    { sec: '.doc', room: 0.55, panels: '.card, .fig, .ba > div, .quote, .mstep', stagger: 1, planes: [['.doc-head > .mono', 0.5], ['.doc-head > h2', -1], ['.doc-head > .ld', 0.3], ['.art-h h3', -0.6]] },
    { sec: '#join', panels: '.req li, .join-cta', soft: 1, planes: HEAD },
    { sec: '#ci', panels: '.concept .card, .ci .cb', stagger: 1, planes: HEAD },
    { sec: '#links', panels: '.share, .qc', stagger: 1, planes: HEAD },
    { sec: '.ft', panels: '.logos .chip:not(.ce)', planes: [['.big', -0.8]] }
  ];
  const ZS = [0, 0.7, 1.3];                                       // 엇갈리는 판의 깊이
  const stages = [];
  CFG.forEach(cf => $$(cf.sec).forEach(sec => {
    if (sec.closest('.arc, .scn, .gd, .glb, .wk')) return;
    sec.classList.add('stg'); if (cf.arrive) sec.classList.add('stg-a');
    const objs = [], psel = cf.panels;
    if (psel) $$(psel, sec).forEach((el, i) => {
      if (el.parentElement.closest(psel) || getComputedStyle(el).filter !== 'none') return;   // 판 안의 판·이미 필터를 쓰는 요소는 건드리지 않음
      el.classList.add('stg-p');
      objs.push({ el, panel: 1, z: cf.stagger ? ZS[i % 3] : 0, i: objs.length });
    });
    (cf.planes || []).forEach(([s, z]) => $$(s, sec).forEach(el => objs.push({ el, z, inner: !!el.closest('.stg-p') })));   // 판 안의 앞·뒤판은 옆으로만 엇갈림(위아래로 겹치지 않게)
    stages.push({ sec, objs, conv: cf.conv == null ? 0.3 : cf.conv, room: cf.room || 1, enter: cf.enter !== 0, soft: !!cf.soft, arrive: !!cf.arrive, top: 0, h: 0 });
  }));
  const far = $$('.sec > .big, .doc > .big').map(el => ({ el, c: 0 }));   // 가장 먼 층: 큰 배경 글자

  /* 문서 안 위치(변형과 무관하게 offsetTop/offsetLeft 로) */
  const docTop = el => { let y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; };
  const docLeft = el => { let x = 0; while (el) { x += el.offsetLeft; el = el.offsetParent; } return x; };
  let dirty = true;
  const measure = () => {
    const vh = innerHeight, ymax = Math.max(0, document.documentElement.scrollHeight - vh);
    stages.forEach(st => {
      st.top = docTop(st.sec); st.h = st.sec.offsetHeight;
      st.objs.forEach(o => {
        o.c = docTop(o.el) + o.el.offsetHeight / 2; o.x = docLeft(o.el) + o.el.offsetWidth / 2;
        o.dm = Math.max(0, (o.c - ymax) / vh - 0.5 - 0.06);       // 맨 아래라 화면 가운데까지 못 올라오는 판은 그만큼 봐줌
      });
    });
    far.forEach(f => { f.c = docTop(f.el.parentElement) + 200; });
    dirty = true;
  };
  measure();
  addEventListener('load', measure); addEventListener('resize', measure);
  setInterval(measure, 2500);                                 // 늦게 뜨는 그림·글꼴로 자리가 바뀌어도

  /* ── 방: 한 번 그려 둔 바닥 그림(지평선 빛·깊이 방향 선)과, 스크롤할 때 그리는 먼지·가로 선 ── */
  const VPY = 0.44;                                               // 지평선 높이(화면 기준)
  const fld = document.createElement('canvas'); fld.className = 'ar-field'; fld.setAttribute('aria-hidden', 'true');
  const room = document.createElement('canvas'); room.className = 'ar-room'; room.setAttribute('aria-hidden', 'true');
  document.body.prepend(fld); document.body.prepend(room);
  const fx = fld.getContext('2d');
  let vx = 0, vy = 0, roomA = 0, roomKey = '';                    // 보는 자리(-1~1), 방 밝기
  const dots = []; for (let i = 0; i < 90; i++) dots.push([Math.random(), Math.random(), [0.12, 0.3, 0.6][i % 3], Math.random()]);
  const buildRoom = (W, H, vw) => {                              // 바닥만(지평선 아래): 화면의 절반 남짓이라 옮길 때 가볍다
    room.width = W; room.height = H; const g2 = room.getContext('2d'), hx = W / 2;
    g2.save(); g2.translate(hx, 0); g2.scale(1, 0.34);
    const g = g2.createRadialGradient(0, 0, 0, 0, 0, vw * 0.6);
    g.addColorStop(0, 'rgba(111,168,255,.26)'); g.addColorStop(0.45, 'rgba(47,179,179,.08)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    g2.fillStyle = g; g2.beginPath(); g2.arc(0, 0, vw * 0.6, 0, 6.283); g2.fill(); g2.restore();
    const lg = g2.createLinearGradient(0, 0, 0, H);
    lg.addColorStop(0, 'rgba(111,168,255,0)'); lg.addColorStop(0.2, 'rgba(111,168,255,.07)'); lg.addColorStop(1, 'rgba(120,180,255,.55)');
    g2.strokeStyle = lg; g2.lineWidth = 1; g2.beginPath();
    for (let n = -18; n <= 18; n++) { g2.moveTo(hx, 0); g2.lineTo(hx + n * H * 0.62, H); }
    g2.stroke();
  };
  const drawField = () => {
    const W = innerWidth, H = innerHeight;
    if (fld.width !== W || fld.height !== H) { fld.width = W; fld.height = H; }
    fx.clearRect(0, 0, W, H);
    for (const [x, y, z, c] of dots) {
      const yy = ((y * H * 3 - scrollY * z) % (H * 3) + H * 3) % (H * 3) - H;   // 깊을수록 느리게
      if (yy < -4 || yy > H + 4) continue;
      fx.fillStyle = c > 0.8 ? `rgba(224,169,59,${0.18 + z * 0.45})` : `rgba(170,200,255,${0.1 + z * 0.4})`;
      fx.beginPath(); fx.arc(x * W, yy, 0.6 + z * 1.6, 0, 6.283); fx.fill();
    }
    if (roomA < 0.01) return;
    const hy = Math.round(H * VPY), span = H - hy, key = W + 'x' + H;
    if (key !== roomKey) { buildRoom(Math.round(W * 1.16), span, W); roomKey = key; }   // 옆으로 옮겨도 가장자리가 비지 않게 넉넉한 너비
    const ph = ((scrollY / 260) % 1 + 1) % 1; fx.fillStyle = 'rgb(120,180,255)';
    for (let n = 0; n < 18; n++) { const f = 1 / (n + 1 - ph); if (f > 1.01) continue; fx.globalAlpha = roomA * (0.04 + 0.5 * f); fx.fillRect(0, Math.round(hy + span * f), W, 1); }   // 가로 선(스크롤하면 다가옴)
    fx.globalAlpha = 1;
  };

  /* 첫 화면 엠블럼: 원본 그대로 두고 아래에 받침 빛만 */
  const dial = $('.hero .dial'); if (dial && $('.emb', dial)) { const hb = document.createElement('div'); hb.className = 'holo-base'; hb.setAttribute('aria-hidden', 'true'); dial.appendChild(hb); }

  /* ── 보는 자리: 마우스 · 휴대폰 기울기 ── */
  let tpx = 0, tpy = 0, gyro = false, gx = 0, gy = 0, syncOn = false;
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; tpx = (e.clientX / innerWidth - 0.5) * 2; tpy = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });
  addEventListener('deviceorientation', e => { if (e.gamma == null) return; gyro = true; gx = cl(e.gamma / 20); gy = cl(((e.beta || 0) - 45) / 26); }, { passive: true });
  const coarse = matchMedia('(hover: none)').matches;

  /* ── 판·층 하나를 옮기기(바뀐 값만 씀) ── */
  const dpr = Math.max(1, Math.min(3, devicePixelRatio || 1)), px = v => Math.round(v * dpr) / dpr;   // 화면 점에 맞춰 글자가 번지지 않게
  const put = (o, tx, ty, sc, op, zi) => {
    const tr = tx || ty ? `${px(tx)}px ${px(ty)}px` : '', ss = sc === 1 ? '' : sc.toFixed(4), fs = op > 0.995 ? '' : `opacity(${op.toFixed(3)})`, zs = zi ? String(zi) : '';
    const s = o.el.style;
    if (tr !== o.tr) { o.tr = tr; s.translate = tr; }
    if (ss !== o.ss) { o.ss = ss; s.scale = ss; }
    if (fs !== o.fs) { o.fs = fs; s.filter = fs; }
    if (o.panel && zs !== o.zs) { o.zs = zs; s.zIndex = zs; }
  };
  const drop = o => { if (!o.on) return; o.on = false; put(o, 0, 0, 1, 1, 0); o.el.classList.remove('stg-live'); };

  /* ── 매 프레임 ── */
  let lastY = -1, lvx = 9, lvy = 9, lastTr = '';
  const frame = now => {
    const y = scrollY, vh = innerHeight, vw = innerWidth, mid = y + vh / 2, tt = now / 1000;
    // 보는 자리: PC는 마우스, 휴대폰은 기울기. 센서 없는 휴대폰은 천천히 떠다님(제목·앞뒤판만)
    // 오디오 싱크 스크롤 중에는 보는 자리를 가운데에 고정한다 — 카메라가 글을 크게 비추는 동안 제목이 따로 조금씩 움직이면 미세한 떨림으로 보인다
    const auto = !syncOn && coarse && !gyro;
    const wx = syncOn ? 0 : auto ? Math.sin(tt * 0.62) * 0.6 : gyro ? gx : tpx, wy = syncOn ? 0 : auto ? Math.cos(tt * 0.47) * 0.35 : gyro ? gy : tpy;
    vx += (wx - vx) * 0.07; vy += (wy - vy) * 0.07;
    const moved = Math.abs(vx - lvx) + Math.abs(vy - lvy) > 0.002, scrolled = y !== lastY || dirty;
    let ra = 0, busy = false;
    for (const st of stages) {
      const top = st.top - y, ov = Math.min(vh, top + st.h) - Math.max(0, top);
      st.near = ov > -vh * 0.6; const v = cl((ov / vh - 0.2) / 0.4, 0, 1) * st.room; if (v > ra) ra = v;
      if (st.left && now - st.left > 1600) { st.left = 0; st.hold = 0; }
      if ((st.hold && now - st.hold < 2200) || st.left) busy = true;
    }
    if (Math.abs(ra - roomA) > 0.004 || (ra === 0) !== (roomA === 0)) { roomA = ra; room.style.opacity = ra.toFixed(3); dirty = true; }
    if (scrolled || moved || busy) {
      const hx = vw / 2 + vx * vw * 0.06, hy = vh * VPY;
      for (const st of stages) {
        if (!st.near) { if (st.on) { st.on = false; st.objs.forEach(drop); } continue; }
        st.on = true;
        for (const o of st.objs) {
          const cy = o.c - y, d = (cy - vh * 0.5) / vh;
          if (d < -1.05 || d > 1.05) { drop(o); continue; }
          if (!o.on) { o.on = true; o.el.classList.add('stg-live'); }
          let tx = 0, ty = 0, sc = 1, op = 1;
          if (!o.panel) {                                          // 층(제목·앞판·뒤판): 뒤는 보는 쪽으로, 앞은 반대로
            if (!syncOn) { tx = vx * o.z * 12; ty = o.inner ? 0 : vy * o.z * 6 - d * o.z * 22; }           // 싱크 중에는 제목·앞뒤판도 제자리
          } else if (syncOn) {                                     // 싱크: 카메라가 직접 비추므로 판은 제자리. 도착 연출이 있는 섹션만 멀리서 차례로 다가옴
            if (st.arrive) { const a = st.left ? 1 : st.hold ? 1 - Math.pow(1 - cl((now - st.hold - o.i * 95) / 540, 0, 1), 3) : 0; sc = 0.72 + 0.28 * a; op = a; }
          } else {
            const de = d > 0 ? Math.max(0, d - o.dm) : d;
            if (st.enter && de > 0.18) { const e = Math.min(1, (de - 0.18) / 0.34), q = e * e; sc = 1 - (st.soft ? 0.1 : 0.3) * q; op = 1 - (st.soft ? 0.45 : 0.82) * q; }   // 멀리서 다가옴
            else if (d < -0.26) { const e = Math.min(1, (-d - 0.26) / 0.3); sc = 1 + 0.07 * e; op = 1 - 0.6 * e; }                                                      // 곁을 지나감
            ty = -d * o.z * 28;                                    // 깊은 판은 스크롤할 때 느리게
            if (!auto && o.z) { tx = vx * o.z * 12; ty += vy * o.z * 6; }
          }
          if (sc !== 1) { tx += (hx - (o.x || vw / 2)) * (1 - sc) * st.conv; ty += (hy - cy) * (1 - sc) * st.conv; }   // 소실점 쪽으로 모임
          put(o, tx, ty, sc, op, syncOn && !st.arrive ? 0 : cl(Math.round(5 - d * 8), 1, 9));   // 가까운 판이 먼 판 위로(머리말·목차보다는 아래)
        }
      }
      for (const f of far) { const d = (f.c - mid) / vh; if (d < -2 || d > 2) continue; f.el.style.translate = `${px(d * 60 + (syncOn ? 0 : vx * 26))}px ${px(d * 90)}px`; }
    }
    if (scrolled) drawField();
    if (moved) {                                                   // 방: 가장 먼 층이라 보는 쪽으로 따라옴(싱크 중엔 그대로 둠 — 화면 전체를 매번 다시 합성하지 않게)
      lvx = vx; lvy = vy; const tr = roomA > 0.01 && !syncOn ? `${(vx * vw * 0.06).toFixed(1)}px 0` : '';
      if (tr !== lastTr) { lastTr = tr; room.style.translate = tr; }
    }
    lastY = y; dirty = false;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  /* ── 오디오 싱크 스크롤과 잇기 ── */
  window.GFMRar = {
    sync(on) { syncOn = !!on; if (syncOn) { vx = 0; vy = 0; } html.classList.toggle('ar-sync', syncOn); stages.forEach(st => { st.hold = 0; st.left = 0; }); dirty = true; },
    focus(el) { if (!el) stages.forEach(st => { if (st.hold && !st.left) st.left = performance.now(); }); },   // 떠날 때는 판을 그대로 둠
    hold(el) { stages.forEach(st => { if (st.sec !== el || !st.arrive) return; st.hold = performance.now(); st.left = 0; st.objs.forEach(o => { if (o.panel) put(o, 0, 0, 1, 0, 0); }); }); },   // 제자리 크기로 되돌린 뒤 다가오기 시작
    scene() {}, hideFor() {}
  };
})();
