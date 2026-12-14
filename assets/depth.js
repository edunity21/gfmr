/* AR · 깊이 레이어 — 사진 말고도 웹페이지 전체가 입체 공간·증강현실처럼 보이게.
   글자는 기울이거나 뒤집지 않는다: 깊이에 따른 시차(위치·크기)와 AR 추적 표시만 쓴다.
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

  /* ── 대상 카드 ── */
  const SEL = [
    ['.hero .stats > div', '첫 화면'], ['.doc .card', ''], ['.doc .fig', ''], ['#change .row', '달라지는 점'],
    ['#join .req li', '참여 요건', 1], ['#join .join-cta', '회원 모집'], ['#ci .cb', 'CI'], ['#ci .card', 'CI'], ['#ci .concept', 'CI'],
    ['#links .lg', '링크'], ['#links .share', '공유'], ['.ft .logos .chip:not(.ce)', '로고']
  ];
  const DEPTH = [0.55, 1, 1.45];
  const items = [];
  SEL.forEach(([s, sec, fk]) => $$(s).forEach((el, i) => {
    if (el.closest('.arc, .scn, .gd')) return;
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
  const measure = () => { items.forEach(it => { it.c = docTop(it.el) + it.el.offsetHeight / 2; it.h = it.el.offsetHeight; }); far.forEach(f => { f.c = docTop(f.el.parentElement) + 200; }); };
  measure();
  addEventListener('load', measure); addEventListener('resize', () => { measure(); dirty = true; });
  setInterval(measure, 2500);                                 // 늦게 뜨는 그림·글꼴로 자리가 바뀌어도

  /* ── 뒤 공간의 먼지(깊이 3단) ── */
  const fld = document.createElement('canvas'); fld.className = 'ar-field'; fld.setAttribute('aria-hidden', 'true');
  document.body.prepend(fld);
  const fx = fld.getContext('2d');
  const dots = []; for (let i = 0; i < 90; i++) dots.push([Math.random(), Math.random(), [0.12, 0.3, 0.6][i % 3], Math.random()]);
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
  let dirty = true, lastY = -1;
  const frame = now => {
    const y = scrollY, vh = innerHeight, mid = y + vh / 2;
    if (y !== lastY || dirty) {
      lastY = y; dirty = false;
      drawField();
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
    sync(on) { syncOn = !!on; html.classList.toggle('ar-sync', syncOn); if (!on) { over = null; overName = null; } },
    focus(el, name) { over = el || null; overName = el ? (name || ['LOCK', '']) : null; },
    scene() {},
    hideFor(ms) { over = null; overName = null; }
  };
})();
