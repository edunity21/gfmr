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
    [121.1, '#b2', '♪ 다도해 파도 소리, 남도의 노랫가락'],
    [125.6, '#b3', '♪ 세계의 교실과 함께 하나의 곡을 지어'],
    [130.1, '#b4', '♪ 나누면 커지는 수업, 이어지면 빛나는 꿈'],
    [134.6, '#join', '♪ 너와 나의 교실이 무대가 되는 시간'],
    [139.1, '#ci', '♪ 디지털로 잇는 지역과 세계의 소리'],
    [152.1, '#links', '♪ 지프머, 우리가 여는 내일'],
    [168.4, '#change', '♪ 디프머에서 지프머로'],
    [189.6, '#join', '♪ 디지털로 여는 미래 음악교육'],
    [205.6, '#ci', '♪ 지, 에프, 엠, 알, 함께 노래해'],
    [221.6, '.ft', '♪ 지프머, 지역에서 세계로']
  ];
  const LEAD = 0.45;   // 소리보다 조금 먼저 움직이기 시작

  /* 단추 */
  const css = document.createElement('style');
  css.textContent = [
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
    '@media(max-width:700px){.sync-loupe{border-width:1.5px}}',
    'html.sync-fly body{background:radial-gradient(circle at 1px 1px,rgba(111,168,255,.22) 1px,transparent 0) 0 0/26px 26px,radial-gradient(ellipse at 50% 50%,#0B1830,#03060C 70%) fixed}',
    'html.sync-fly main,html.sync-fly footer.ft{background:#0B1322;box-shadow:0 0 0 1px rgba(224,169,59,.45),0 0 60px rgba(224,169,59,.18),0 50px 140px rgba(0,0,0,.75);border-radius:28px}',
    '.sync-loupe{position:fixed;left:0;top:0;z-index:19;pointer-events:none;border-radius:50%;border:2px solid rgba(224,169,59,.9);box-shadow:0 0 0 200vmax rgba(4,8,18,.58),0 0 0 6px rgba(224,169,59,.12),0 0 46px rgba(224,169,59,.4),inset 0 0 36px rgba(224,169,59,.18);opacity:0;will-change:transform,opacity}',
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
  const loupe = document.createElement('div'); loupe.className = 'sync-loupe'; loupe.setAttribute('aria-hidden', 'true');
  document.body.append(lens, loupe, btn, tip);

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
  let flying = false, pending = -1, tok = 0;
  /* 카메라 움직임은 언제나 하나만: 새 움직임이 시작되면 이전 것은 스스로 멈춘다 */
  const run = fn => { const my = ++tok; const f = now => { if (my !== tok) return; if (fn(now) !== false) requestAnimationFrame(f); }; requestAnimationFrame(f); return my; };
  const halt = () => { tok++; };

  /* 카메라 상태: 문서 좌표 d가 화면에서 (ax, ay) + s·d 로 보이게. s<1 물러남, s>1 해당 부분 확대 */
  const cam = { s: 1, ax: 0, ay: 0 };
  const setCam = (sc, ax, ay) => {
    cam.s = sc; cam.ax = ax; cam.ay = ay;
    const id = Math.abs(sc - 1) < 0.001 && Math.abs(ax) < 0.5 && Math.abs(ay) < 0.5;
    html.classList.toggle('sync-fly', sc < 0.999);
    pages().forEach(pg => {
      if (id) { pg.style.transform = ''; pg.style.transformOrigin = ''; pg.style.willChange = ''; return; }
      pg.style.willChange = 'transform';
      pg.style.transformOrigin = '0 0';
      const tx = ax - (1 - sc) * pg.offsetLeft, ty = ay - (1 - sc) * pg.offsetTop;
      pg.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${sc.toFixed(4)})`;
    });
  };
  const pullback = sc => [(1 - sc) * innerWidth / 2, (1 - sc) * (scrollY + innerHeight / 2)];  // 화면 가운데를 축으로
  const land = () => { setCam(1, 0, 0); lens.style.opacity = 0; loupe.style.opacity = 0; };

  /* 확대해서 강조할 부분: 각 장면의 제목 */
  const focusOf = el => {
    if (el.id === 'top') return document.querySelector('.hero .ht') || el;
    if (el.matches('.part, .sec')) return el.querySelector(':scope > .w > h2') || el;
    if (el.matches('.art')) return el.querySelector('.art-h h3') || el;
    if (el.matches('.gd')) return el.querySelector('.gd-text h2, .gd-text h3, .gd-text') || el;
    if (el.matches('.ft')) return el.querySelector('.big') || el;
    return el;
  };
  const zoomTo = (el, ms) => {
    const f = focusOf(el);
    let r = f.getBoundingClientRect();
    try { const rg = document.createRange(); rg.selectNodeContents(f); const rr = rg.getBoundingClientRect(); if (rr.width > 20 && rr.height > 10) r = rr; } catch (e) {}   // 글자가 차지한 만큼만
    if (!r.width || !r.height) return;
    const hh = hd ? hd.offsetHeight : 60, vw = innerWidth, vh = innerHeight - hh;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2 + scrollY;          // 문서 좌표의 가운데
    const max = vw <= 700 ? 1.7 : 2.1;
    const sz = Math.max(1.15, Math.min(max, (0.88 * vw) / r.width, (0.6 * vh) / r.height));
    const qx = vw / 2, qy = scrollY + hh + vh / 2;                                 // 화면 가운데로
    // 돋보기 렌즈: 확대된 제목을 감싸는 금빛 테두리, 바깥은 어둡게
    const lw = Math.min(vw * 0.97, r.width * sz * 1.14 + 30), lh = Math.min(vh * 0.92, r.height * sz * 1.45 + 44);
    loupe.style.width = lw + 'px'; loupe.style.height = lh + 'px';
    const lx = qx - lw / 2, ly = hh + vh / 2 - lh / 2;
    const t0 = performance.now();
    run(now => {
      const k = Math.min(1, (now - t0) / ms), e = easeOut(k);
      const sc = lerp(1, sz, e), px = lerp(cx, qx, e), py = lerp(cy, qy, e);
      setCam(sc, px - sc * cx, py - sc * cy);
      lens.style.opacity = 0;
      loupe.style.opacity = e.toFixed(3);
      loupe.style.transform = `translate(${lx}px, ${ly}px) scale(${lerp(0.7, 1, e).toFixed(3)})`;
      return k < 1;
    });
  };

  const fly = (el, done, budget) => {
    halt();
    const y0 = scrollY, y1 = targetY(el), dist = Math.abs(y1 - y0);
    if (!M) { land(); if (window.GFMRgoTo) window.GFMRgoTo(el, false); else scrollTo({ top: y1, behavior: 'instant' }); done && done(); return; }
    // 다음 문장까지 남은 시간 안에: 날아가기(물러남·이동·다가감) + 남으면 제목 확대
    const room = Math.max(900, budget || 2600);
    const zoomMs = room >= 2300 ? Math.min(900, room * 0.3) : 0;
    const total = Math.max(800, Math.min(2400, room - zoomMs));
    const depth = (innerWidth <= 700 ? 0.28 : 0.38) * Math.min(1, total / 1900) * (dist < 4 ? 0.4 : 1);
    const S = 1 - depth;
    const TA = total * 0.27, TB = total * 0.36, TC = total * 0.37;
    const s0 = cam.s, ax0 = cam.ax, ay0 = cam.ay, lo0 = +loupe.style.opacity || 0;   // 확대된 상태에서도 자연스럽게 출발
    const t0 = performance.now(); flying = true;
    run(now => {
      const t = now - t0;
      let sc, ax, ay, y = y0, ln;
      if (t < TA) { const k = ease(t / TA); sc = lerp(s0, S, k); const [px, py] = pullback(S); ax = lerp(ax0, px, k); ay = lerp(ay0, py, k); ln = k; loupe.style.opacity = (lo0 * (1 - Math.min(1, k * 2))).toFixed(3); }
      else if (t < TA + TB) { const k = ease((t - TA) / TB); y = y0 + (y1 - y0) * k; scrollTo({ top: Math.round(y), behavior: 'instant' }); sc = S - 0.04 * Math.sin(Math.PI * k); [ax, ay] = pullback(sc); ln = 1; }
      else if (t < TA + TB + TC) { const k = easeOut((t - TA - TB) / TC); if (Math.abs(scrollY - y1) > 1) scrollTo({ top: y1, behavior: 'instant' }); sc = lerp(S, 1, k); [ax, ay] = pullback(sc); ln = 1 - k; }
      else {
        land(); flying = false; scrollTo({ top: y1, behavior: 'instant' }); if (window.GFMRgoTo) window.GFMRgoTo(el, false);
        if (zoomMs && on && pending < 0) { const my = tok; setTimeout(() => { if (my === tok && on && pending < 0) zoomTo(el, zoomMs); }, 60); }
        done && done(); return false;
      }
      setCam(sc, ax, ay);
      lens.style.opacity = ln.toFixed(3);
    });
  };
  const go = (k, first) => {
    const el = document.querySelector(CUES[k][1]); if (!el) return;
    cur = k;
    if (flying) { pending = k; return; }                 // 날아가는 중이면 도착한 뒤 이어서
    const next = CUES[k + 1] ? CUES[k + 1][0] - LEAD : Infinity;
    const budget = (next - (audio.currentTime || 0)) * 1000 * 0.8;
    fly(el, () => { if (on && pending >= 0 && pending !== k) { const n = pending; pending = -1; go(n); } else pending = -1; }, budget);
    if (first || CUES[k][2].charAt(0) === '♪' || k > 0) say(CUES[k][2], first ? 'SYNC' : '', 2400);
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
    if (M && (cam.s !== 1 || cam.ax || cam.ay || +loupe.style.opacity)) {
      const s0 = cam.s, ax0 = cam.ax, ay0 = cam.ay, o0 = +lens.style.opacity || 0, l0 = +loupe.style.opacity || 0, t0 = performance.now();
      run(now => { const k = Math.min(1, (now - t0) / 380), e = easeOut(k); setCam(lerp(s0, 1, e), lerp(ax0, 0, e), lerp(ay0, 0, e)); lens.style.opacity = (o0 * (1 - e)).toFixed(3); loupe.style.opacity = (l0 * (1 - e)).toFixed(3); if (k >= 1) { land(); return false; } });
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
