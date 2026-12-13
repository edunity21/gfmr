/* GFMR 한 페이지 — 고정 계기판(다이얼) 장면과 Anime.js 움직임 */
{
  const html = document.documentElement;
  const A = window.anime;
  const M = html.classList.contains('m') && !!A;
  const NS = 'http://www.w3.org/2000/svg';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* 움직임 켜고 끄기 */
  const mot = $('#mot');
  const setMot = v => { try { localStorage.setItem('gfmr-motion', v); } catch (e) {} location.reload(); };
  if (mot) { mot.textContent = M ? 'MOTION ON' : 'MOTION OFF'; mot.setAttribute('aria-pressed', M ? 'true' : 'false'); mot.addEventListener('click', () => setMot(M ? 'off' : 'on')); }
  const tip = $('#mtip');
  if (tip && html.classList.contains('ask')) {
    tip.hidden = false;
    $('.on', tip).addEventListener('click', () => setMot('on'));
    $('.no', tip).addEventListener('click', () => { try { localStorage.setItem('gfmr-motion', 'off'); } catch (e) {} tip.hidden = true; });
  }

  /* 글자 뒤섞기 */
  const GL = '░▒▓█';
  const scramble = (el, to, dur = 700) => {
    if (!el) return;
    let n = 0; const steps = Math.max(8, Math.round(dur / 35));
    clearInterval(el._t);
    el._t = setInterval(() => {
      n++;
      const k = Math.floor(to.length * n / steps);
      el.textContent = to.slice(0, k) + to.slice(k).replace(/\S/g, () => GL[Math.floor(Math.random() * 4)]);
      if (n >= steps) { clearInterval(el._t); el.textContent = to; }
    }, 35);
  };
  const scrambleNodes = (root, dur) => {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = []; while (w.nextNode()) if (w.currentNode.textContent.trim()) nodes.push(w.currentNode);
    nodes.forEach(t => { const to = t.textContent; scramble({ set textContent(v) { t.textContent = v; }, get textContent() { return t.textContent; }, _t: 0 }, to, dur); });
  };

  /* 계기판 그리기 */
  const buildRing = (dial, colors) => {
    const ticks = $('.ticks', dial), arcs = $('.arcs', dial), out = [];
    for (let t = 0; t < 120; t++) {
      const l = document.createElementNS(NS, 'line'), a = t * 3 * Math.PI / 180, lg = t % 5 === 0;
      l.setAttribute('x1', 250 + Math.cos(a) * 226); l.setAttribute('y1', 250 + Math.sin(a) * 226);
      l.setAttribute('x2', 250 + Math.cos(a) * (lg ? 240 : 234)); l.setAttribute('y2', 250 + Math.sin(a) * (lg ? 240 : 234));
      l.setAttribute('stroke', lg ? '#3B4C6E' : '#26344F'); l.setAttribute('stroke-width', lg ? 2 : 1.2);
      ticks.appendChild(l);
    }
    const n = colors.length, gap = n > 6 ? 2.5 : 4;
    colors.forEach((c, i) => {
      const s = (-90 + i * 360 / n + gap) * Math.PI / 180, e = (-90 + (i + 1) * 360 / n - gap) * Math.PI / 180, r = 196;
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', `M${250 + Math.cos(s) * r} ${250 + Math.sin(s) * r} A${r} ${r} 0 0 1 ${250 + Math.cos(e) * r} ${250 + Math.sin(e) * r}`);
      p.setAttribute('class', 'arc'); p.setAttribute('stroke', c); p.style.color = c;
      arcs.appendChild(p); out.push(p);
    });
    return out;
  };

  /* 첫 화면 */
  const heroDial = $('.hero .dial');
  const heroArcs = buildRing(heroDial, ['#E0A93B', '#2FB3B3', '#6FA8FF', '#7BD389', '#FF7A6B']);
  if (M) {
    const ht = $('.ht');
    const sp = A.splitText(ht, { chars: true });
    A.animate(sp.chars, { y: ['110%', '0%'], opacity: [0, 1], duration: 900, delay: A.stagger(28, { start: 200 }), ease: 'outExpo' });
    A.animate(['.hero-k', '.hero .ld', '.hero .cta'], { opacity: [0, 1], y: [24, 0], duration: 900, delay: A.stagger(150, { start: 700 }), ease: 'outQuart' });
    A.animate(A.svg.createDrawable(heroArcs), { draw: ['0 0', '0 1'], duration: 1600, delay: A.stagger(160, { start: 300 }), ease: 'inOut(3)' });
    A.animate($$('.ticks line', heroDial), { opacity: [0, 1], duration: 400, delay: A.stagger(6, { from: 'first' }) });
    A.animate('.hero .emb', { scale: [0.4, 1], rotate: [-40, 0], opacity: [0, 1], duration: 1800, ease: 'outExpo', delay: 200 });
    A.animate('.hero .emb img', { y: [-8, 8], duration: 3200, alternate: true, loop: true, ease: 'inOutSine' });
    A.animate('.stats div', { opacity: [0, 1], y: [30, 0], duration: 700, delay: A.stagger(80, { start: 1100 }), ease: 'outQuart' });
    if (matchMedia('(pointer: fine)').matches) {
      const hero = $('.hero');
      hero.addEventListener('pointermove', e => {
        const r = hero.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        heroDial.style.transform = `perspective(900px) rotateY(${x * 14}deg) rotateX(${-y * 10}deg)`;
      });
    }
  }
  const countUp = el => {
    const end = +el.dataset.n;
    if (!M) { el.textContent = end; return; }
    const o = { v: 0 };
    A.animate(o, { v: end, duration: 1600, ease: 'outQuart', modifier: A.utils.round(0), onUpdate: () => { el.textContent = o.v; } });
  };

  /* 화면에 들어올 때 한 번 */
  const once = (els, fn, margin = '0px 0px -12% 0px') => {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); } }), { rootMargin: margin });
    els.forEach(el => io.observe(el));
  };
  once($$('.stats b'), countUp);
  once($$('.sc'), el => { if (!M) return; scrambleNodes(el, 800); A.animate(el, { opacity: [0, 1], y: [30, 0], duration: 900, ease: 'outExpo' }); });
  if (M) {
    once($$('.part .d, .sec .ld'), el => A.animate(el, { opacity: [0, 1], y: [24, 0], duration: 900, ease: 'outQuart' }));
    once($$('.cmp'), el => A.animate($$('.row', el), { opacity: [0, 1], x: [-50, 0], duration: 800, delay: A.stagger(110), ease: 'outExpo' }));
    once($$('.req'), el => A.animate($$('li', el), { opacity: [0, 1], y: [30, 0], scale: [0.96, 1], duration: 700, delay: A.stagger(60, { grid: [2, 5], from: 'first' }), ease: 'outQuart' }));
    once($$('.join-cta'), el => A.animate(el, { opacity: [0, 1], y: [40, 0], duration: 900, ease: 'outExpo' }));
    once($$('.ci'), el => A.animate($$('.cb', el), { opacity: [0, 1], y: [40, 0], rotate: [() => A.utils.random(-3, 3), 0], duration: 900, delay: A.stagger(100), ease: 'outExpo' }));
    once($$('.sw i'), el => A.animate(el, { scaleY: [0, 1], duration: 700, ease: 'outBack(2)' }));
    once($$('.ft .big'), el => scrambleNodes(el, 900));
  }

  /* PART 띠: 거대한 외곽 글자가 스크롤로 흐름 */
  const parts = $$('.part');

  /* 다이얼 장면 */
  const dials = $$('.gd').map(sec => {
    const chs = $$('.ch', sec), layers = $$('.layer', sec), codes = $$('.code', sec), n = chs.length;
    const track = $('.track', sec), dial = $('.dial', sec), scrub = $('.scrub', sec), mark = $('.scrub b', sec), idx = $('.idx', sec);
    track.style.height = (n * 85 + 15) + 'vh';
    const arcs = buildRing(dial, chs.map(c => getComputedStyle(c).getPropertyValue('--c').trim() || '#E0A93B'));
    for (let q = 0; q < 60; q++) scrub && scrub.appendChild(document.createElement('i'));
    const st = { cur: -1, running: [], timers: [] };

    /* 장면별 내부 */
    const dots = $('.dots', sec); if (dots) for (let d = 0; d < 169; d++) dots.appendChild(document.createElement('i'));
    const mx = $('.mx', sec), WORDS = ['SHARE', 'TEACH', 'LEAD', '나눔', '보급', '선도', 'GFMR'];
    const drawMx = () => { if (!mx) return; let h = ''; for (let k = 0; k < 11; k++) { const w = WORDS[k % WORDS.length], pos = Math.floor(Math.random() * (22 - w.length)); for (let c = 0; c < 22; c++) h += c >= pos && c < pos + w.length ? '<em>' + w[c - pos] + '</em>' : (Math.random() < .55 ? '░▒▓█▌▐ABCDEFGHJKLMNPQRSTUVWXYZ0123456789'[Math.floor(Math.random() * 38)] : ' '); h += '\n'; } mx.innerHTML = h; };
    drawMx();
    const join = $('.join', sec), nums = [];
    if (join) for (let k = 0; k < 10; k++) { const el = document.createElement('i'), a = (-90 + k * 36) * Math.PI / 180; el.textContent = k + 1; el.style.left = (50 + Math.cos(a) * 38) + '%'; el.style.top = (50 + Math.sin(a) * 38) + '%'; join.appendChild(el); nums.push(el); }

    const scenes = {
      img: L => { if (M) st.running.push(A.animate($('img', L), { scale: [1.35, 1], rotate: [-8, 0], duration: 1600, ease: 'outExpo' })); },
      name: L => { const b = $('.scr', L); let f = false; scramble(b, 'GFMR', 900); if (M) st.timers.push(setInterval(() => { f = !f; scramble(b, f ? 'DFMR' : 'GFMR', 900); }, 2600)); },
      dots: L => { if (M) st.running.push(A.animate($$('.dots i', L), { scale: [{ to: 1.25, duration: 500 }, { to: 0.45, duration: 700 }], opacity: [{ to: 1, duration: 500 }, { to: 0.35, duration: 700 }], delay: A.stagger(70, { grid: [13, 13], from: 'center' }), ease: 'inOutQuad', loop: true })); },
      globe: L => { if (!M) return; st.running.push(A.animate(A.svg.createDrawable($$('.globe circle:not(.p), .globe ellipse, .globe path', L)), { draw: ['0 0', '0 1'], duration: 1400, delay: A.stagger(110), ease: 'inOut(3)' })); st.running.push(A.animate($$('.globe .p', L), { scale: [0, 1.4, 1], duration: 900, delay: A.stagger(200, { start: 1200 }), ease: 'outElastic(1, .5)' })); st.running.push(A.animate($('.globe', L), { rotate: [0, 360], duration: 40000, ease: 'linear', loop: true })); },
      matrix: () => { drawMx(); if (M) st.timers.push(setInterval(drawMx, 160)); },
      join: L => { nums.forEach(x => x.classList.remove('lit')); if (!M) { nums.forEach(x => x.classList.add('lit')); return; } nums.forEach((x, k) => st.timers.push(setTimeout(() => x.classList.add('lit'), 150 + k * 140))); st.running.push(A.animate(nums, { scale: [0.3, 1], duration: 700, delay: A.stagger(140), ease: 'outBack(2)' })); st.running.push(A.animate($('strong', L), { opacity: [0, 1], scale: [0.8, 1], duration: 900, delay: 1500, ease: 'outExpo' })); }
    };
    const set = k => {
      if (k === st.cur) return;
      st.cur = k;
      st.running.forEach(a => { try { a.pause(); } catch (e) {} }); st.running = [];
      st.timers.forEach(t => { clearInterval(t); clearTimeout(t); }); st.timers = [];
      chs.forEach((x, j) => x.classList.toggle('on', j === k));
      layers.forEach((x, j) => x.classList.toggle('on', j === k));
      codes.forEach((x, j) => x.classList.toggle('on', j === k));
      arcs.forEach((x, j) => x.classList.toggle('on', j === k));
      if (idx) idx.textContent = String(k + 1).padStart(2, '0');
      const h = $('h3', chs[k]);
      if (M && h && !h._d) { h._d = 1; const t = h.firstChild; if (t && t.nodeType === 3) { const to = t.textContent; scramble({ set textContent(v) { t.textContent = v; }, get textContent() { return t.textContent; } }, to, 600); } }
      if (M) st.running.push(A.animate($$('li', chs[k]), { opacity: [0, 1], x: [-14, 0], duration: 500, delay: A.stagger(70, { start: 200 }), ease: 'outQuart' }));
      const L = layers[k]; (scenes[L.dataset.s] || (() => {}))(L);
    };
    return { sec, track, n, set, mark };
  });

  /* 스크롤 하나로 모두 갱신 */
  const bar = $('.bar'), navs = $$('.nav a');
  const onScroll = () => {
    const vh = innerHeight, d = document.documentElement;
    if (bar) bar.style.transform = `scaleX(${scrollY / Math.max(1, d.scrollHeight - vh)})`;
    dials.forEach(o => {
      const r = o.track.getBoundingClientRect(), span = o.track.offsetHeight - vh;
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, span)));
      o.set(Math.min(o.n - 1, Math.floor(p * o.n)));
      if (o.mark) o.mark.style.left = `calc(14px + ${p * 100}% - ${p * 28}px)`;
    });
    if (M) parts.forEach((p, i) => { const r = p.getBoundingClientRect(), b = $('.big', p); const f = (vh - r.top) / (vh + r.height); b.style.transform = `translateX(${(i % 2 ? -1 : 1) * (f * -30)}%)`; });
    let on = -1; navs.forEach((a, i) => { const t = $(a.getAttribute('href')); if (t && t.getBoundingClientRect().top < vh * 0.4) on = i; });
    navs.forEach((a, i) => a.classList.toggle('on', i === on));
  };
  let tick = false;
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(() => { onScroll(); tick = false; }); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();
}
