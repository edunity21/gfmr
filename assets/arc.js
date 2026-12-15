/* 2026 아카이브 — 스크롤하면 카메라가 사진 사이로 걸어 들어간다.
   장면(스테이션)마다 잠시 머물고, 글자 카드는 늘 정면을 본다. 오디오 싱크 스크롤이 이 카메라를 함께 쓴다. */
(() => {
  const sec = document.getElementById('arc');
  if (!sec) return;
  const html = document.documentElement;
  const M = html.classList.contains('m');
  const track = sec.querySelector('.arc-track'), stage = sec.querySelector('.arc-stage');
  const sts = [...sec.querySelectorAll('.st')], N = sts.length;
  const lb = document.querySelector('.arc-lb');

  /* 사진 크게 보기 (움직임 줄이기 화면에서도) */
  const open = (src, cap) => { if (!lb) return; const im = lb.querySelector('img'); im.src = src; im.alt = cap; lb.querySelector('p').textContent = cap; lb.hidden = false; };
  const close = () => { if (lb) { lb.hidden = true; lb.querySelector('img').removeAttribute('src'); } };
  if (lb) { lb.addEventListener('click', close); addEventListener('keydown', e => { if (e.key === 'Escape' && !lb.hidden) close(); }); }
  sec.addEventListener('click', e => {
    const f = e.target.closest('.ph'); if (!f || f.classList.contains('nb')) return;
    const im = f.querySelector('img'); if (!im) return;
    const st = f.closest('.st'), k = st && st.querySelector('.st-t .mono');
    open(im.currentSrc && /-s\.webp/.test(im.currentSrc) ? im.currentSrc.replace('-s.webp', '.webp') : (im.currentSrc || im.src), k ? k.textContent.trim() : '');
  });

  /* 사진은 data-src로 두었다가 필요할 때 불러온다 */
  const load = im => { if (!im || !im.dataset.src) return; if (im.dataset.srcset) im.srcset = im.dataset.srcset; im.src = im.dataset.src; delete im.dataset.src; };
  if (!M) { sec.classList.add('flat'); sec.querySelectorAll('img[data-src]').forEach(im => { im.loading = 'lazy'; load(im); }); return; }

  const D = 2400;                         // 장면 사이 거리(px, 깊이)
  const U0 = -0.55, U1 = 0.45;            // 첫 장면 앞에서 출발, 마지막 장면을 조금 지나쳐 끝
  const SPAN = N - 1 - U0 + U1;
  const A = window.GFMRarc = { kick: 0, creep: 0, n: N, yOf: null };

  /* 깊이에 놓인 것들 */
  const items = [];
  sts.forEach((st, i) => st.querySelectorAll('[data-z]').forEach((el, j) => {
    const x = parseFloat(el.style.getPropertyValue('--x')) || 0, y = parseFloat(el.style.getPropertyValue('--y')) || 0;
    items.push({ el, i, im: el.querySelector('img[data-src]'), t: el.classList.contains('st-t'), wide: el.classList.contains('wide'), full: el.classList.contains('full'), wz: -i * D + (+el.dataset.z || 0), x, y, ph: (i * 7 + j * 13) % 10, vis: false, key: '' });
  }));

  const hud = { no: sec.querySelector('.arc-no'), lab: sec.querySelector('.arc-lab'), bar: sec.querySelector('.arc-bar i') };
  const labs = sts.map(st => { const m = st.querySelector('.st-t .mono'); return m ? m.textContent.replace(/^\s*\d+\s*/, '').trim() : ''; });
  const nos = sts.map(st => { const b = st.querySelector('.st-t .mono b'); return b ? b.textContent : ''; });
  const rail = [...sec.querySelectorAll('.arc-rail button')];

  /* 스크롤 위치 ↔ 장면 */
  // 문서 안 위치는 offsetTop으로 잰다: 오디오 싱크 스크롤이 화면을 확대·축소해도 흔들리지 않게
  const docTop = el => { let y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; };
  let geo = null;
  const measure = () => { geo = { top: docTop(track), span: Math.max(1, track.offsetHeight - innerHeight) }; };
  const yOf = i => { measure(); return Math.round(geo.top + geo.span * ((i - U0) / SPAN)); };
  A.yOf = yOf;
  sec.querySelectorAll('.mk').forEach(m => { const i = +m.dataset.st; m._y = () => yOf(i); });
  rail.forEach(b => b.addEventListener('click', () => { const i = +b.dataset.go; scrollTo({ top: yOf(i), behavior: 'smooth' }); }));

  /* 장면 근처에서는 천천히(머무름), 사이에서는 빠르게 */
  const dwell = u => { const f = Math.floor(u), s = u - f; return f + s - 0.82 * Math.sin(2 * Math.PI * s) / (2 * Math.PI); };

  /* 바닥 격자와 떠다니는 먼지는 캔버스 한 장에 그린다 (큰 3D 평면보다 가볍다) */
  const cv = sec.querySelector('.arc-bg'), cx = cv && cv.getContext('2d');
  const dust = []; for (let k = 0; k < 110; k++) dust.push([Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 7000, Math.random()]);
  let cw = 0, ch = 0, dpr = 1;
  const sizeCv = () => { if (!cv) return; dpr = 1; cw = stage.clientWidth; ch = stage.clientHeight; cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); };
  const P = () => innerWidth <= 700 ? 820 : 1000;
  const drawBg = (cz, tint) => {
    if (!cx) return;
    const p = P(), W = cw, H = ch, ox = W / 2, oy = H / 2 + (innerWidth <= 700 ? 20 : 26);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
    // 바닥: 눈높이 아래 FY에 놓인 격자. 가로줄은 카메라 쪽으로 다가온다
    const FY = H * 0.5, G = 240, ph = ((cz % G) + G) % G;
    cx.lineWidth = 1;
    for (let k = 0; k < 34; k++) {
      const rz = -k * G + ph - 40; if (rz > p * 0.7) continue;
      const s = p / (p - rz), y = oy + FY * s; if (y > H + 2) continue;
      const a = Math.min(1, (rz + 7800) / 5200) * Math.min(1, (p * 0.7 - rz) / 500) * 0.22;
      if (a <= 0.003) continue;
      cx.strokeStyle = `rgba(224,169,59,${a.toFixed(3)})`; cx.beginPath(); cx.moveTo(0, y); cx.lineTo(W, y); cx.stroke();
    }
    // 세로줄: 소실점으로 모인다
    const grad = cx.createLinearGradient(0, oy, 0, H); grad.addColorStop(0, 'rgba(111,168,255,0)'); grad.addColorStop(1, 'rgba(111,168,255,.16)');
    cx.strokeStyle = grad;
    for (let j = -12; j <= 12; j++) { const X = j * 300, s = p / (p - p * 0.6); cx.beginPath(); cx.moveTo(ox, oy); cx.lineTo(ox + X * s, oy + FY * s); cx.stroke(); }
    // 먼지: 깊이에 흩어진 점, 지나가면 다시 멀리
    for (const d of dust) {
      const rz = -(((d[2] - cz) % 7000) + 7000) % 7000 + 400; if (rz > p * 0.8) continue;
      const s = p / (p - rz), x = ox + d[0] * W * 1.2 * s, y = oy + d[1] * H * 0.9 * s;
      if (x < -4 || x > W + 4 || y < -4 || y > H + 4) continue;
      const a = Math.min(1, (rz + 6600) / 3000) * Math.min(1, (p * 0.8 - rz) / 300) * (0.35 + d[3] * 0.5);
      cx.fillStyle = d[3] > 0.7 ? `rgba(224,169,59,${a.toFixed(3)})` : `rgba(200,214,240,${(a * 0.8).toFixed(3)})`;
      cx.beginPath(); cx.arc(x, y, Math.max(0.6, 1.3 * s * (0.6 + d[3])), 0, 6.283); cx.fill();
    }
  };

  /* 매 프레임: 카메라 깊이를 정하고 보이는 것만 옮긴다 */
  let last = '', active = false, raf = 0, shownNo = -1;
  const frame = now => {
    raf = 0; if (!active) return;
    measure();
    const p = Math.min(1, Math.max(0, (scrollY - geo.top) / geo.span));
    const u = U0 + p * SPAN;
    const cz = dwell(u) * D + A.kick + A.creep;
    const vw = innerWidth, vh = innerHeight, port = vw / vh < 0.8, mob = vw <= 700;
    const kx = port ? 0.62 : 1, ky = port ? 1.22 : 1, persp = P();
    const bob = now / 1000;
    const key = cz.toFixed(1) + '|' + vw + 'x' + vh;
    // 장면 번호·진행
    const near = Math.max(0, Math.min(N - 1, Math.round(dwell(u))));
    if (near !== shownNo) { shownNo = near; if (hud.no) hud.no.textContent = nos[near]; if (hud.lab) hud.lab.textContent = labs[near]; rail.forEach((b, k) => b.classList.toggle('on', k === near)); }
    if (hud.bar) hud.bar.style.transform = `scaleX(${p.toFixed(4)})`;
    sec.classList.toggle('go', p > 0.015);
    if (key !== last) { drawBg(cz); }
    for (const it of items) {
      const rz = it.wz + cz;
      if (it.im && rz > -6000) { load(it.im); it.im = null; }      // 카메라가 두세 장면 앞까지 오면 불러오기
      let o;
      if (it.t) o = Math.min(1, (rz + 1900) / 900) * Math.min(1, (560 - rz) / 380);
      else if (it.full) o = Math.min(1, (rz + 800) / 260) * Math.min(1, (420 - rz) / 300);   // 화면 가득 보는 그림: 장면 제목이 물러난 뒤에 나타남(제목 판 뒤로 비치지 않게)
      else if (it.wide) o = Math.min(1, (rz + 2600) / 1100) * Math.min(1, (420 - rz) / 300);
      else o = Math.min(1, (rz + 2700) / 1100) * Math.min(1, (persp * 0.66 - rz) / 340);
      if (o <= 0.002) { if (it.vis) { it.el.style.visibility = 'hidden'; it.el.style.opacity = '0'; it.vis = false; } continue; }
      if (!it.vis) { it.el.style.visibility = 'visible'; it.vis = true; }
      const px = it.x * vw / 100 * kx, py = it.y * vh / 100 * ky + (it.t ? 0 : Math.sin(bob * 0.9 + it.ph) * 5);
      let tr = `translate(-50%,-50%) translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,${rz.toFixed(1)}px)`;
      if (!it.t && !it.wide && it.x) tr += ` rotateY(${(-Math.sign(it.x) * Math.min(mob ? 8 : 13, Math.abs(it.x) * 0.36)).toFixed(1)}deg)`;
      it.el.style.transform = tr;
      it.el.style.opacity = o >= 0.999 ? '1' : o.toFixed(3);
      it.el.style.pointerEvents = o > 0.6 ? 'auto' : 'none';
    }
    last = key;
    raf = requestAnimationFrame(frame);
  };
  const wake = () => { if (active && !raf) raf = requestAnimationFrame(frame); };
  const io = new IntersectionObserver(es => es.forEach(e => { active = e.isIntersecting; if (active) { measure(); wake(); } }), { rootMargin: '60% 0px 60% 0px' });
  io.observe(track);
  const re = () => { measure(); sizeCv(); last = ''; wake(); };
  addEventListener('resize', re);
  addEventListener('load', re);
  sizeCv();
})();
