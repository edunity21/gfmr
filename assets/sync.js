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
    '.sync{position:fixed;left:16px;bottom:16px;z-index:45;display:inline-flex;align-items:center;gap:10px;height:48px;padding:0 16px 0 12px;background:#111;color:#fff;border:2px solid #fff;outline:1px solid #111;box-shadow:0 6px 18px rgba(0,0,0,.3);font:600 13px/1 "IBM Plex Sans KR",system-ui,sans-serif;letter-spacing:.02em;cursor:pointer;transition:background .25s,color .25s,transform .2s}',
    '.sync:hover{transform:translateY(-2px)}',
    '.sync .eq{display:flex;align-items:flex-end;gap:2px;height:14px}',
    '.sync .eq i{width:3px;height:5px;background:currentColor;border-radius:1px}',
    '.sync .sw{position:relative;width:30px;height:16px;border-radius:9px;background:#3A4560;transition:background .25s;flex:none}',
    '.sync .sw::after{content:"";position:absolute;left:2px;top:2px;width:12px;height:12px;border-radius:50%;background:#fff;transition:transform .25s}',
    '.sync[aria-pressed=true]{background:#E0A93B;color:#14284B}',
    '.sync[aria-pressed=true] .sw{background:#14284B}',
    '.sync[aria-pressed=true] .sw::after{transform:translateX(14px);background:#E0A93B}',
    '.sync[aria-pressed=true] .eq i{animation:syeq .9s ease-in-out infinite}',
    '.sync[aria-pressed=true] .eq i:nth-child(2){animation-delay:.15s}.sync[aria-pressed=true] .eq i:nth-child(3){animation-delay:.3s}.sync[aria-pressed=true] .eq i:nth-child(4){animation-delay:.45s}',
    '@keyframes syeq{0%,100%{height:4px}50%{height:14px}}',
    '.sync-tip{position:fixed;left:16px;bottom:74px;z-index:45;max-width:min(360px,calc(100vw - 32px));padding:9px 14px;border-radius:10px;background:rgba(17,17,17,.92);color:#fff;border:1px solid rgba(255,255,255,.18);font:500 13px/1.45 "IBM Plex Sans KR",system-ui,sans-serif;opacity:0;transform:translateY(8px);transition:opacity .3s,transform .3s;pointer-events:none}',
    '.sync-tip.on{opacity:1;transform:none}',
    '.sync-tip b{color:#E0A93B;font-weight:600;margin-right:6px}',
    '@media(max-width:600px){.sync{left:12px;bottom:12px;height:44px;padding:0 12px 0 10px;gap:8px;font-size:12px}.sync .eq{display:none}.sync-tip{left:12px;bottom:66px;font-size:12.5px}}',
    'html.rm .sync[aria-pressed=true] .eq i{animation:none;height:10px}',
    '.sync-lens{position:fixed;inset:0;z-index:30;pointer-events:none;opacity:0;background:radial-gradient(ellipse 75% 70% at 50% 50%,transparent 40%,rgba(4,8,18,.78) 100%)}'
  ].join('\n');
  document.head.appendChild(css);
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'sync'; btn.setAttribute('aria-pressed', 'false');
  btn.title = '누르면 나레이션과 노래 가사에 맞춰 화면이 따라 움직입니다';
  btn.innerHTML = '<span class="sw" aria-hidden="true"></span><span class="tx">오디오 싱크 스크롤</span><span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
  const tip = document.createElement('div'); tip.className = 'sync-tip'; tip.setAttribute('aria-live', 'polite');
  const lens = document.createElement('div'); lens.className = 'sync-lens'; lens.setAttribute('aria-hidden', 'true');
  document.body.append(lens, btn, tip);

  let on = false, cur = -1, tipT = 0;
  const say = (msg, label, ms) => {
    tip.innerHTML = ''; if (label) { const b = document.createElement('b'); b.textContent = label; tip.appendChild(b); }
    tip.appendChild(document.createTextNode(msg)); tip.classList.add('on');
    clearTimeout(tipT); tipT = setTimeout(() => tip.classList.remove('on'), ms || 2600);
  };
  const idxAt = t => { let k = 0; for (let i = 0; i < CUES.length; i++) if (CUES[i][0] <= t + LEAD) k = i; return k; };
  /* 카메라 움직임: 떠나는 곳은 멀어지고(줌아웃), 도착한 곳은 다가온다(줌인). 기울이거나 뒤집지 않음 */
  const zb = el => {
    if (!el) return null;
    if (el.id === 'top') return document.querySelector('.hero > .w') || el;
    if (el.matches('.part, .sec, .doc, .ft')) return el.querySelector(':scope > .w') || el;
    if (el.matches('.gd')) return el.querySelector('.stage') || el;
    return el;
  };
  const EASE_IN = 'cubic-bezier(.55,0,.75,.2)', EASE_OUT = 'cubic-bezier(.16,1,.3,1)';
  let hold = null, token = 0, lastBlock = null;
  const camera = (fromEl, toEl) => {
    if (!M || !toEl.animate) return;
    const my = ++token, from = zb(fromEl), to = zb(toEl);
    if (hold) { try { hold.cancel(); } catch (e) {} hold = null; }
    lens.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: EASE_IN, fill: 'forwards' });
    if (from && from !== to && from.getBoundingClientRect().bottom > 0 && from.getBoundingClientRect().top < innerHeight) {
      const r = from.getBoundingClientRect(), oy = Math.min(r.height, Math.max(0, innerHeight / 2 - r.top));
      from.style.transformOrigin = `50% ${oy}px`;
      const z = from.animate([{ transform: 'scale(1)', opacity: 1, filter: 'blur(0)' }, { transform: 'scale(.9)', opacity: .35, filter: 'blur(3px)' }], { duration: 520, easing: EASE_IN });
      z.onfinish = z.oncancel = () => { if (from !== zb(lastBlock)) from.style.transformOrigin = ''; };
    }
    if (to) {
      to.style.transformOrigin = '50% 0';
      hold = to.animate([{ transform: 'scale(.86)', opacity: .25, filter: 'blur(8px)' }], { duration: 1, fill: 'forwards' });
    }
    // 화면이 멈추면 다가오기
    let last = -1, still = 0, n = 0;
    const wait = () => {
      if (my !== token) return;
      if (Math.abs(scrollY - last) < 1) still++; else still = 0;
      last = scrollY;
      if (still < 6 && n++ < 240) return requestAnimationFrame(wait);
      if (hold) { try { hold.cancel(); } catch (e) {} hold = null; }
      lens.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, easing: EASE_OUT, fill: 'forwards' });
      if (to) {
        const a = to.animate([{ transform: 'scale(.86)', opacity: .25, filter: 'blur(8px)' }, { transform: 'scale(1.015)', opacity: 1, filter: 'blur(0)', offset: .75 }, { transform: 'scale(1)', opacity: 1, filter: 'blur(0)' }],
          { duration: 1100, easing: EASE_OUT });
        a.onfinish = a.oncancel = () => { if (my === token) to.style.transformOrigin = ''; };
      }
    };
    requestAnimationFrame(wait);
  };
  const go = (k, first) => {
    const el = document.querySelector(CUES[k][1]); if (!el) return;
    cur = k;
    if (window.GFMRgoTo) window.GFMRgoTo(el, M); else el.scrollIntoView({ behavior: M ? 'smooth' : 'auto', block: 'start' });
    camera(lastBlock, el); lastBlock = el;
    if (first || CUES[k][2].charAt(0) === '♪' || k > 0) say(CUES[k][2], first ? 'SYNC' : '', 2400);
  };
  const tick = () => { if (!on) return; const k = idxAt(audio.currentTime || 0); if (k !== cur) go(k); };

  function start() {
    on = true; cur = -1; btn.setAttribute('aria-pressed', 'true');
    if (audio.ended || (!core.isPlaying() && audio.duration && audio.currentTime >= audio.duration - 0.5)) { try { audio.currentTime = 0; } catch (e) {} }
    if (!core.isPlaying()) core.play();
    lastBlock = null;
    const k = idxAt(audio.currentTime || 0); go(k, true);
  }
  function stop(msg) {
    on = false; cur = -1; btn.setAttribute('aria-pressed', 'false');
    token++; if (hold) { try { hold.cancel(); } catch (e) {} hold = null; }
    lens.getAnimations().forEach(a => a.cancel()); lastBlock = null;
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
