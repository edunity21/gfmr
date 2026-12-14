/* 오디오 싱크 스크롤 — 누르면 나레이션 문장과 노래 가사에 맞춰 화면이 해당 부분으로 따라간다.
   누르지 않으면 지금처럼 소리만 나온다. 직접 스크롤하거나 다시 누르면 멈춘다. */
(() => {
  const core = window.FutureSoundBGM;
  if (!core || !core.audio) return;
  const audio = core.audio;
  const html = document.documentElement;
  const M = html.classList.contains('m');

  /* 시각(초, 배경음악 파일 기준) → 이동할 곳. 앞 52초는 나레이션, 그 뒤는 시그니처송 */
  const CUES = [
    [0, '#top', '첫 화면'],
    [9.6, '.hero .stats', '27명 · 23개 학교'],
    [14.9, '#a1', '고쳐 쓰는 AI'],
    [20.0, '#a2', '교사가 지은 플랫폼'],
    [23.9, '#a3', '연주가 악보로'],
    [26.7, '#a5', '노래가 영상과 무대로'],
    [30.7, '#p2', '그리고 2027'],
    [32.9, '#b1', '디프머가 지프머로'],
    [38.1, '#b2', 'LOCAL'],
    [40.3, '#b3', 'GLOBAL'],
    [42.7, '#b4', 'FRONTIER'],
    [45.8, '#change', '지역에서 세계의 최전선으로'],
    [50.9, '#join', '열 가지 요건'],
    /* 시그니처송 「지역에서 세계로」 */
    [56.6, '#p1', '♪ 전주'],
    [58.6, '#a2', '♪ 작은 교실 창가에 건반 하나 놓고'],
    [64.8, '#a3', '♪ 흥얼거린 멜로디가 악보로 피어나'],
    [70.8, '#a4', '♪ 우리가 고친 음 하나, 우리가 지은 노래'],
    [77.1, '#a5', '♪ 남도의 바람 타고 멀리멀리 퍼져가'],
    [83.6, '#a6', '♪ 손끝에서 시작된 소리'],
    [91.1, '#a8', '♪ 이제 세상과 이어져'],
    [99.2, '#p2', '♪ 디지털로 여는 미래 음악교육'],
    [103.6, '#d2', '♪ 지역에서 세계의 최전선으로'],
    [108.1, '#b1', '♪ 지, 에프, 엠, 알, 함께 노래해'],
    [113.0, '#d2', '♪ 지프머, 우리가 여는 내일'],
    [121.1, '#b2', '♪ 다도해 파도 소리, 남도의 노랫가락'],
    [125.6, '#b3', '♪ 세계의 교실과 함께 하나의 곡을 지어'],
    [130.1, '#b4', '♪ 나누면 커지는 수업, 이어지면 빛나는 꿈'],
    [134.6, '#join', '♪ 너와 나의 교실이 무대가 되는 시간'],
    [139.1, '#ci', '♪ 디지털로 잇는 지역과 세계의 소리'],
    [144.3, '#ci .concept', '♪ 디지털로 여는 미래 음악교육'],
    [148.3, '#ci .cb@1', '♪ 지역에서 세계의 최전선으로'],
    [152.3, '#ci .cb@3', '♪ 지, 에프, 엠, 알, 함께 노래해'],
    [156.3, '#links', '♪ 지프머, 우리가 여는 내일'],
    [161.3, '#links .lg@2', '♪ 간주'],
    [165.0, '#links .lg@4', '♪ 간주'],
    [168.6, '#change', '♪ 디프머에서 지프머로'],
    [172.0, '#change .row@2', '♪ 디프머에서 지프머로'],
    [175.3, '#change .row@4', '♪ 어제의 노래가 내일의 길이 돼'],
    [181.8, '#p2', '♪ 간주'],
    [185.8, '#d2', '♪ 간주'],
    [189.8, '#join', '♪ 디지털로 여는 미래 음악교육'],
    [193.8, '#join .req', '♪ 지역에서 세계의 최전선으로'],
    [197.8, '#join .join-cta', '♪ 지, 에프, 엠, 알, 함께 노래해'],
    [201.8, '#ci', '♪ 지프머, 우리가 여는 내일'],
    [205.8, '#ci .concept', '♪ 디지털로 여는 미래 음악교육'],
    [209.8, '#ci .cb@3', '♪ 지역에서 세계의 최전선으로'],
    [213.8, '#links', '♪ 지, 에프, 엠, 알, 함께 노래해'],
    [217.8, '#links .share', '♪ 지프머, 우리가 여는 내일'],
    [221.8, '.ft', '♪ 지프머, 지역에서 세계로'],
    [226.6, '#top', '♪ 지프머, 지역에서 세계로']
  ];
  /* 시그니처송 박자(초): 킥 드럼을 따라가며 고르게 다듬은 박. 첫 박|이어지는 간격(1/100초) */
  const BEATS = (() => { const [a, b] = '5482|47,46,47,46,46,46,46,47,46,45,45,46,46,46,46,47,47,47,47,46,48,47,47,46,47,47,47,47,47,47,47,46,47,47,47,47,47,46,48,46,47,47,47,47,47,46,47,47,47,46,47,47,47,47,47,47,46,47,47,47,47,46,47,47,47,46,48,46,47,47,47,47,46,48,47,48,48,46,46,47,46,46,47,46,47,46,47,47,47,46,47,47,46,47,46,46,47,47,47,46,47,47,47,46,47,46,47,47,47,46,47,46,47,46,47,46,47,46,47,46,47,46,47,46,46,47,46,47,47,46,47,46,47,46,47,46,46,47,46,47,46,47,46,46,47,46,46,47,46,46,47,46,47,46,47,46,47,46,46,46,47,46,46,47,46,47,46,47,46,46,47,46,47,46,46,48,46,45,47,46,47,45,46,46,47,45,48,46,47,45,46,47,46,46,47,46,46,47,46,46,46,46,46,46,46,47,46,46,46,46,46,45,47,46,46,47,46,46,47,46,46,46,46,46,47,46,46,46,46,45,46,46,45,47,46,45,47,46,46,46,46,46,46,47,45,46,46,46,46,46,46,46,46,47,46,46,46,47,46,46,46,46,47,47,45,47,46,46,46,46,48,47,45,45,46,44,46,46,44,46,45,46,45,45,46,45,45,46,45,47,46,46,43,45,47,47,46,46,46,46,46,46,46,46,46,46,45,46,46,45,46,46,46,45,46,46,46,45,46,46,45,46,46,45,46,46,45,45,46,46,46,45,46,45,46,46,46,45,46,46,45,46,46,45,46,46,45,46,45,46,46,45,46,45,46,45,46,46,45,45,45,45,46,45,45,46,45,45,47,47,46,45,46,46,46,45,46,44'.split('|'); let t = +a; const out = [t / 100]; b.split(',').forEach(d => { t += +d; out.push(t / 100); }); return out; })();
  const LEAD = 0.45;   // 소리보다 조금 먼저 움직이기 시작

  /* 단추 */
  const css = document.createElement('style');
  css.textContent = [
    'html{overflow-x:hidden}',   /* 확대할 때 휴대폰 화면이 넓어지지 않게 */
    'html body .osb-float{right:68px!important}',
    '.sync{position:fixed;right:16px;bottom:20px;z-index:46;width:40px;height:40px;padding:0;display:grid;place-items:center;border-radius:50%;background:rgba(16,26,46,.92);color:#C6CEDC;border:1px solid #22304D;backdrop-filter:blur(10px);box-shadow:0 8px 22px rgba(0,0,0,.35);cursor:pointer;transition:background .25s,color .25s,transform .2s,border-color .25s}',
    '.sync:hover{transform:translateY(-2px);color:#fff;border-color:#3B4C6E}',
    '.sync svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
    '.sync[aria-pressed=true]{background:#E0A93B;color:#14284B;border-color:#E0A93B}',
    '.sync[aria-pressed=true]::after{content:"";position:absolute;inset:-5px;border-radius:50%;border:2px solid #E0A93B;opacity:0;animation:syping 1.8s ease-out infinite}',
    '@keyframes syping{0%{transform:scale(.85);opacity:.8}100%{transform:scale(1.35);opacity:0}}',
    '.sync[aria-pressed=true] .wv{animation:sywv 1.1s ease-in-out infinite}',
    '.sync[aria-pressed=true] .wv2{animation-delay:.2s}',
    '@keyframes sywv{0%,100%{opacity:.35}50%{opacity:1}}',
    '.sync-tip{position:fixed;right:16px;bottom:74px;z-index:46;max-width:min(340px,calc(100vw - 32px));padding:8px 12px;border-radius:10px;background:rgba(11,19,34,.94);color:#E8ECF4;border:1px solid #22304D;font:500 12.5px/1.45 "IBM Plex Sans KR",system-ui,sans-serif;opacity:0;transform:translateY(6px);transition:opacity .3s,transform .3s;pointer-events:none;text-align:right}',
    '.sync-tip.on{opacity:1;transform:none}',
    '.sync-tip b{color:#E0A93B;font-weight:600;margin-right:6px}',
    '@media(max-width:700px){html body .osb-float{right:58px!important}.sync{right:12px;bottom:15px;width:38px;height:38px}.sync-tip{right:12px;bottom:66px}}',
    'html.rm .sync[aria-pressed=true]::after,html.rm .sync .wv{animation:none}',
    '.sync-space{position:fixed;inset:0;z-index:-1;pointer-events:none;opacity:0;transition:opacity .35s;background:radial-gradient(circle at 1px 1px,rgba(111,168,255,.22) 1px,transparent 0) 0 0/26px 26px,radial-gradient(ellipse at 50% 50%,#0B1830,#03060C 70%)}',
    'html.sync-fly .sync-space{opacity:1}',
    'html.sync-fly main,html.sync-fly footer.ft{background:#0B1322;box-shadow:0 0 0 1px rgba(224,169,59,.5),0 0 36px rgba(224,169,59,.16);border-radius:28px}',
    '.sync-lens{position:fixed;inset:0;z-index:19;pointer-events:none;opacity:0;background:radial-gradient(ellipse 75% 70% at 50% 50%,transparent 40%,rgba(4,8,18,.78) 100%)}'
  ].join('\n');
  document.head.appendChild(css);
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'sync'; btn.setAttribute('aria-pressed', 'false');
  btn.title = '오디오 싱크 스크롤 — 나레이션과 가사에 맞춰 화면이 따라갑니다';
  btn.setAttribute('aria-label', '오디오 싱크 스크롤');
  btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16"/><path d="M4 7l3-3 3 3"/><path d="M4 17l3 3 3-3"/><path class="wv" d="M14 9.5a3.5 3.5 0 0 1 0 5"/><path class="wv wv2" d="M17 7a7 7 0 0 1 0 10"/></svg>';
  const tip = document.createElement('div'); tip.className = 'sync-tip'; tip.setAttribute('aria-live', 'polite');
  const lens = document.createElement('div'); lens.className = 'sync-lens'; lens.setAttribute('aria-hidden', 'true');
  const space = document.createElement('div'); space.className = 'sync-space'; space.setAttribute('aria-hidden', 'true');
  document.body.prepend(space);
  document.body.append(lens, btn, tip);

  /* 오른쪽 아래 음악 막대와 같은 줄, 그 오른쪽(화면 오른쪽 끝)에 놓기 — 막대는 그만큼 왼쪽으로 */
  const place = () => {
    const bar = document.querySelector('.osb-float');
    if (!bar || !bar.offsetWidth) return;
    const rb = bar.getBoundingClientRect(), w = btn.offsetWidth || 40;
    btn.style.bottom = Math.round(innerHeight - rb.bottom + (rb.height - w) / 2) + 'px';
    tip.style.bottom = Math.round(innerHeight - rb.top + 10) + 'px';
  };
  place(); setTimeout(place, 300); setTimeout(place, 1500);
  addEventListener('resize', place); addEventListener('orientationchange', () => setTimeout(place, 300));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);

  let on = false, cur = -1, tipT = 0;
  const say = (msg, label, ms) => {
    tip.innerHTML = ''; if (label) { const b = document.createElement('b'); b.textContent = label; tip.appendChild(b); }
    tip.appendChild(document.createTextNode(msg)); tip.classList.add('on');
    clearTimeout(tipT); tipT = setTimeout(() => tip.classList.remove('on'), ms || 2600);
  };
  /* 부드러운 오디오 시계: currentTime이 띄엄띄엄 바뀌어도 매 프레임 고르게 흐르게 */
  let anchor = 0, anchorOk = false;
  const clock = () => {
    const ct = audio.currentTime || 0, now = performance.now();
    if (audio.paused) { anchorOk = false; return ct; }
    if (!anchorOk) { anchor = now - ct * 1000; anchorOk = true; return ct; }
    const t = (now - anchor) / 1000, err = ct - t;
    if (Math.abs(err) > 0.15) { anchor = now - ct * 1000; return ct; }   // 건너뛰기(탐색) 했을 때
    anchor -= err * 1000 * 0.08;                                         // 조금씩만 따라잡기
    return t;
  };
  audio.addEventListener('seeked', () => { anchorOk = false; });
  /* 박자 맥박: 0~1 (박 직후 짧게 차오르고 천천히 가라앉음) */
  const beatEnv = () => {
    const t = clock();
    if (t < 56.6 || audio.paused || t < BEATS[0]) return 0;
    let lo = 0, hi = BEATS.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (BEATS[m] <= t) lo = m; else hi = m - 1; }
    const dt = t - BEATS[lo];
    if (dt > 0.42) return 0;
    const a = Math.min(1, dt / 0.035);                 // 짧은 차오름
    return a * a * (3 - 2 * a) * Math.exp(-Math.max(0, dt - 0.035) / 0.15);
  };
  const beatPulse = () => 0.018 * beatEnv();
  /* 노래가 나오는 동안 화면 가장자리가 박자마다 살짝 숨 쉬듯 */
  const thump = () => 0.2 * beatEnv();
  const idxAt = t => { let k = 0; for (let i = 0; i < CUES.length; i++) if (CUES[i][0] <= t + LEAD) k = i; return k; };
  /* 카메라 움직임: 화면 전체가 뒤로 물러나(줌아웃) 날아간 뒤, 도착한 곳으로 다가간다(줌인). 기울이거나 뒤집지 않음 */
  const pages = () => [document.querySelector('main'), document.querySelector('footer.ft')].filter(Boolean);
  const hd = document.querySelector('.hd');
  const targetY = el => {
    let o = (hd ? hd.offsetHeight : 60) + 16;
    const doc = el.closest && el.closest('.doc'), toc = doc && doc.querySelector('.toc');
    if (toc && innerWidth <= 1000 && !el.classList.contains('doc')) o += toc.offsetHeight;
    const t = el.matches('.part, .sec, .doc') ? (el.querySelector(':scope > .w > .mono, :scope > .w > p.mono') || el) : el;
    if (el.id === 'top') return 0;
    return Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, Math.round(t.getBoundingClientRect().top + scrollY - o)));
  };
  const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const easeOut = x => 1 - Math.pow(1 - x, 3);
  const lerp = (a, b, k) => a + (b - a) * k;
  let flying = false, pending = -1, tok = 0, flyTo = -1;
  /* 카메라 움직임은 언제나 하나만: 새 움직임이 시작되면 이전 것은 스스로 멈춘다 */
  const run = fn => { const my = ++tok; const f = now => { if (my !== tok) return; if (fn(now) !== false) requestAnimationFrame(f); }; requestAnimationFrame(f); return my; };
  const halt = () => { tok++; };

  /* 카메라 상태: 문서 좌표 d가 화면에서 (ax, ay) + s·d 로 보이게. s<1 물러남, s>1 해당 부분 확대 */
  const cam = { s: 1, ax: 0, ay: 0 };
  let offs = null;                                    // 페이지 위치는 한 번만 재서 매 프레임 레이아웃 계산을 피함
  const setCam = (sc, ax, ay, op = 1, oy = 0) => {
    cam.s = sc; cam.ax = ax; cam.ay = ay;
    const id = Math.abs(sc - 1) < 0.001 && Math.abs(ax) < 0.5 && Math.abs(ay) < 0.5 && op >= 0.999 && !oy;
    html.classList.toggle('sync-fly', sc < 0.999);
    const pgs = pages();
    if (!offs || offs.length !== pgs.length) offs = pgs.map(pg => [pg.offsetLeft, pg.offsetTop]);
    pgs.forEach((pg, i) => {
      if (id) { pg.style.transform = ''; pg.style.transformOrigin = ''; pg.style.willChange = ''; pg.style.opacity = ''; return; }
      pg.style.willChange = 'transform, opacity';
      pg.style.transformOrigin = '0 0';
      const tx = ax - (1 - sc) * offs[i][0], ty = ay + oy - (1 - sc) * offs[i][1];
      pg.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${sc.toFixed(4)})`;
      pg.style.opacity = op >= 0.999 ? '' : op.toFixed(3);
    });
  };
  addEventListener('resize', () => { offs = null; });
  const pullback = sc => [(1 - sc) * innerWidth / 2, (1 - sc) * (scrollY + innerHeight / 2)];  // 화면 가운데를 축으로
  const land = () => { setCam(1, 0, 0); lens.style.opacity = 0; offs = null; };

  /* 도착한 장면의 제목을 웹페이지 폭보다 크게 확대해 화면 가운데에 맞춘다 (렌즈·어둡게 하기 없음) */
  const focusOf = el => {
    if (el.id === 'top') return document.querySelector('.hero .ht') || el;
    if (el.matches('.part, .sec')) return el.querySelector(':scope > .w > h2') || el;
    if (el.matches('.art')) return el.querySelector('.art-h h3') || el;
    if (el.matches('.gd')) return el.querySelector('.gd-text h2, .gd-text h3') || el.querySelector('.gd-text') || el;
    if (el.matches('.ft')) return el.querySelector('.big') || el;
    return el;
  };
  const textBox = f => {               // 글자가 실제로 차지한 상자(변형이 걸린 화면 기준)
    let r = f.getBoundingClientRect();
    try { const rg = document.createRange(); rg.selectNodeContents(f); const rr = rg.getBoundingClientRect(); if (rr.width > 20 && rr.height > 10) r = rr; } catch (e) {}
    return r;
  };
  const zoomTo = (el, ms) => {
    const f = focusOf(el);
    const r0 = textBox(f);
    if (!r0.width || !r0.height) return;
    const hh = hd ? hd.offsetHeight : 60, vw = innerWidth, vh = innerHeight - hh;
    const w = r0.width / cam.s, h = r0.height / cam.s;                       // 변형 전 크기
    const sz = Math.min(vw <= 700 ? 1.7 : 2.1, (0.86 * vw) / w, (0.6 * vh) / h);   // 화면을 넘지 않을 만큼만
    if (sz < 1.06) return;                                                      // 이미 꽉 찬 제목은 확대하지 않음
    const t0 = performance.now(), lockAt = ms + 700;
    let C = null, Q = null;
    run(now => {                                                             // 다음 장면이 시작될 때까지 계속
      const t = now - t0, e = easeOut(Math.min(1, t / ms));
      if (t < lockAt || !C) {
        // 글자가 나타나는 애니메이션이 끝날 때까지만 위치를 다시 재고, 흔들리지 않게 부드럽게 따라감
        const r = textBox(f);
        const mx = (r.left + r.width / 2 - cam.ax) / cam.s, my = (r.top + scrollY + r.height / 2 - cam.ay) / cam.s;
        C = C ? [C[0] + (mx - C[0]) * 0.35, C[1] + (my - C[1]) * 0.35] : [mx, my];
        Q = [vw / 2, scrollY + hh + vh / 2];
      }
      const hold = Math.max(0, t - ms);
      const drift = 1 + 0.035 * ease(Math.min(1, hold / 7000));               // 머무는 동안 천천히 다가감
      const pulse = t > ms ? beatPulse() : 0;
      const sc = lerp(1, sz, e) * drift * (1 + pulse);
      const px = lerp(C[0], Q[0], e), py = lerp(C[1], Q[1], e);
      setCam(sc, px - sc * C[0], py - sc * C[1]);
      lens.style.opacity = thump().toFixed(3);
    });
  };

  const fly = (el, done, budget) => {
    halt();
    const y0 = scrollY, y1 = targetY(el), dist = Math.abs(y1 - y0);
    if (!M) { land(); if (window.GFMRgoTo) window.GFMRgoTo(el, false); else scrollTo({ top: y1, behavior: 'instant' }); done && done(); return; }
    // 다음 문장까지 남은 시간 안에: 날아가기(물러남·이동·다가감) + 남으면 제목 확대
    const room = Math.max(900, budget || 2600);
    const zoomMs = room >= 2300 ? Math.min(900, room * 0.3) : 0;
    const total = Math.max(800, Math.min((el.id === 'top' && (audio.currentTime || 0) > 200) ? 3200 : 2400, room - zoomMs));
    const finale = el.id === 'top' && (audio.currentTime || 0) > 200;
    const depth = finale ? 0.68 : (innerWidth <= 700 ? 0.28 : 0.38) * Math.min(1, total / 1900) * (dist < 4 ? 0.4 : 1);
    const S = 1 - depth;
    const TA = total * 0.27, TB = total * 0.36, TC = total * 0.37;
    const s0 = cam.s, ax0 = cam.ax, ay0 = cam.ay;
    const warp = dist > innerHeight * 2.5;
    const t0 = performance.now(); flying = true;
    run(now => {
      const t = now - t0;
      let sc, ax, ay, y = y0, ln, op = 1, oy = 0;
      if (t < TA) { const k = ease(t / TA); sc = lerp(s0, S, k); const [px, py] = pullback(S); ax = lerp(ax0, px, k); ay = lerp(ay0, py, k); ln = k; }
      else if (t < TA + TB) {
        const k = (t - TA) / TB; ln = 1;
        if (warp) {                                         // 먼 거리: 중간을 그리지 않고 건너뜀
          const dir = y1 > y0 ? -1 : 1, D = innerHeight * 0.45;
          if (k < 0.5) { const e = ease(k * 2); oy = dir * D * e; op = 1 - e; if (Math.abs(scrollY - y0) > 1) scrollTo({ top: y0, behavior: 'instant' }); }
          else { const e = ease((k - 0.5) * 2); if (Math.abs(scrollY - y1) > 1) scrollTo({ top: y1, behavior: 'instant' }); oy = -dir * D * (1 - e); op = e; }
          sc = S - 0.05 * Math.sin(Math.PI * k);
        } else { const e = ease(k); y = y0 + (y1 - y0) * e; scrollTo({ top: Math.round(y), behavior: 'instant' }); sc = S - 0.04 * Math.sin(Math.PI * e); }
        [ax, ay] = pullback(sc);
      }
      else if (t < TA + TB + TC) { const k = easeOut((t - TA - TB) / TC); if (Math.abs(scrollY - y1) > 1) scrollTo({ top: y1, behavior: 'instant' }); sc = lerp(S, 1, k); [ax, ay] = pullback(sc); ln = 1 - k; }
      else {
        land(); flying = false; scrollTo({ top: y1, behavior: 'instant' }); if (window.GFMRgoTo) window.GFMRgoTo(el, false);
        if (zoomMs && on && pending < 0) { const my = tok; setTimeout(() => { if (my === tok && on && pending < 0) zoomTo(el, zoomMs); }, 120); }
        done && done(); return false;
      }
      setCam(sc, ax, ay, op, oy);
      lens.style.opacity = Math.min(1, ln + thump()).toFixed(3);
    });
  };
  const pick = sel => { const m = sel.match(/^(.*)@(\d+)$/); return m ? document.querySelectorAll(m[1])[+m[2] - 1] : document.querySelector(sel); };
  const go = (k, first) => {
    const el = pick(CUES[k][1]); if (!el) return;
    cur = k;
    if (flying) { if (k !== flyTo) pending = k; return; }   // 날아가는 중이면 도착한 뒤 이어서
    flyTo = k;
    const next = CUES[k + 1] ? CUES[k + 1][0] - LEAD : Infinity;
    const budget = (next - (audio.currentTime || 0)) * 1000 * 0.8;
    fly(el, () => { if (on && pending >= 0 && pending !== k) { const n = pending; pending = -1; go(n); } else pending = -1; }, budget);
    if (first) say('오디오 싱크 스크롤', 'ON', 1600);
  };
  const tick = () => { if (!on) return; const k = idxAt(audio.currentTime || 0); if (k !== cur) go(k); };

  function start() {
    on = true; cur = -1; btn.setAttribute('aria-pressed', 'true');
    if (audio.ended || (!core.isPlaying() && audio.duration && audio.currentTime >= audio.duration - 0.5)) { try { audio.currentTime = 0; } catch (e) {} }
    if (!core.isPlaying()) core.play();
    const k = idxAt(audio.currentTime || 0); go(k, true);
  }
  function stop(msg) {
    on = false; cur = -1; btn.setAttribute('aria-pressed', 'false');
    flying = false; pending = -1; halt();
    if (M && (cam.s !== 1 || cam.ax || cam.ay)) {
      const s0 = cam.s, ax0 = cam.ax, ay0 = cam.ay, o0 = +lens.style.opacity || 0, t0 = performance.now();
      run(now => { const k = Math.min(1, (now - t0) / 380), e = easeOut(k); setCam(lerp(s0, 1, e), lerp(ax0, 0, e), lerp(ay0, 0, e)); lens.style.opacity = (o0 * (1 - e)).toFixed(3); if (k >= 1) { land(); return false; } });
    } else land();
    if (msg) say(msg, '', 2600);
  }
  btn.addEventListener('click', e => { e.stopPropagation(); on ? stop('오디오 싱크 스크롤을 껐습니다') : start(); });

  audio.addEventListener('timeupdate', tick);
  audio.addEventListener('seeked', () => { cur = -1; tick(); });
  audio.addEventListener('ended', () => { if (on) stop('음악이 끝나 오디오 싱크 스크롤을 마쳤습니다'); });

  /* 직접 스크롤하면 멈춤 (단추와 음악 막대를 누를 때는 제외) */
  const mine = e => e.target && e.target.closest && e.target.closest('.sync, .osb, .sync-tip');
  const KEYS = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '];
  const user = e => { if (!on || mine(e)) return; if (e.type === 'keydown' && !KEYS.includes(e.key)) return; stop('직접 스크롤해서 오디오 싱크 스크롤을 멈췄습니다'); };
  window.addEventListener('wheel', user, { passive: true });
  window.addEventListener('touchmove', user, { passive: true });
  window.addEventListener('keydown', user);
})();
