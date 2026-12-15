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
  const setMot = v => { try { localStorage.setItem('gfmr-mo', v); } catch (e) {} location.reload(); };
  if (mot) { mot.textContent = M ? 'MOTION ON' : 'MOTION OFF'; mot.setAttribute('aria-pressed', M ? 'true' : 'false'); mot.addEventListener('click', () => setMot(M ? 'off' : 'on')); }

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
      if (n >= steps) { clearInterval(el._t); if (to === 'GFMR') el.innerHTML = '<g-t>G</g-t>FMR'; else el.textContent = to; }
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
    once($$('.ci'), el => A.animate($$('.cb', el), { opacity: [0, 1], y: [40, 0], duration: 900, delay: A.stagger(100), ease: 'outExpo' }));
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

/* ───── 자세히 읽기: 목차·체크리스트·등장 움직임 ───── */
(() => {
  const html = document.documentElement;
  const A = window.anime;
  const M = html.classList.contains('m') && !!A;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const GL = '░▒▓█';
  const scr = (el, to, dur = 650) => {
    let n = 0; const steps = Math.max(8, Math.round(dur / 35));
    clearInterval(el._t);
    el._t = setInterval(() => {
      n++; const k = Math.floor(to.length * n / steps);
      el.textContent = to.slice(0, k) + to.slice(k).replace(/\S/g, () => GL[Math.floor(Math.random() * 4)]);
      if (n >= steps) { clearInterval(el._t); if (to === 'GFMR') el.innerHTML = '<g-t>G</g-t>FMR'; else el.textContent = to; }
    }, 35);
  };
  const once = (els, fn, margin = '0px 0px -10% 0px') => {
    if (!('IntersectionObserver' in window)) { els.forEach(fn); return; }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); } }), { rootMargin: margin });
    els.forEach(el => io.observe(el));
  };

  /* 체크리스트 */
  $$('.chk').forEach(box => {
    const n = $('.chk-n', box), ins = $$('input', box);
    const up = () => { n.textContent = ins.filter(i => i.checked).length + ' / ' + ins.length; };
    ins.forEach(i => i.addEventListener('change', () => { up(); if (M && i.checked) A.animate(i, { scale: [0.6, 1.15, 1], duration: 450, ease: 'outBack(3)' }); }));
    up();
  });

  /* 숫자 세기 */
  const count = el => {
    const end = +el.dataset.n; if (!M) { el.textContent = end; return; }
    const o = { v: 0 };
    A.animate(o, { v: end, duration: 1400, ease: 'outQuart', modifier: A.utils.round(0), onUpdate: () => { el.textContent = o.v; } });
  };
  once($$('.nums b'), count);

  /* 목차: 지금 읽는 장 표시 */
  const docs = $$('.doc').map(sec => {
    const toc = $('.toc', sec), nav = $('.toc nav', sec), links = $$('.toc a', sec), ind = $('.ind', sec);
    const arts = links.map(a => $(a.getAttribute('href')));
    return { sec, toc, nav, links, ind, arts, cur: -1 };
  });
  const tocTick = () => {
    const vh = innerHeight;
    docs.forEach(d => {
      let k = 0;
      d.arts.forEach((a, i) => { if (a && a.getBoundingClientRect().top < vh * 0.4) k = i; });
      if (k === d.cur) return;
      d.cur = k;
      d.links.forEach((a, i) => a.classList.toggle('on', i === k));
      const L = d.links[k];
      if (d.ind && L && getComputedStyle(d.ind).display !== 'none') {
        d.toc.style.setProperty('--y', (L.offsetTop) + 'px');
        d.toc.style.setProperty('--h', L.offsetHeight + 'px');
        d.ind.style.setProperty('--ic', getComputedStyle(L).getPropertyValue('--c'));
      }
      if (L && d.nav.scrollWidth > d.nav.clientWidth) {
        const x = L.offsetLeft - (d.nav.clientWidth - L.offsetWidth) / 2;
        d.nav.scrollTo({ left: Math.max(0, x), behavior: M ? 'smooth' : 'auto' });
      }
    });
  };
  let t = false;
  addEventListener('scroll', () => { if (!t) { t = true; requestAnimationFrame(() => { tocTick(); t = false; }); } }, { passive: true });
  addEventListener('resize', () => { docs.forEach(d => d.cur = -1); tocTick(); });
  tocTick();

  if (!M) return;

  /* 장 머리: 꼬리표 뒤섞기 + 제목 글자 솟기 */
  once($$('.art-h'), h => {
    const k = $('.k', h), t3 = $('h3', h), ld = $('.lead', h);
    if (k) { const to = k.textContent; scr(k, to, 700); }
    if (t3 && A.splitText) {
      const sp = A.splitText(t3, { chars: true });
      A.animate(sp.chars, { y: ['100%', '0%'], opacity: [0, 1], duration: 800, delay: A.stagger(18), ease: 'outExpo' });
    }
    if (ld) A.animate(ld, { opacity: [0, 1], y: [20, 0], duration: 900, delay: 250, ease: 'outQuart' });
  });

  /* 묶음 등장: 자식들이 차례로 */
  const stag = (sel, kids, opt = {}) => once($$(sel), el => {
    const items = kids ? $$(kids, el) : [el];
    A.animate(items, Object.assign({ opacity: [0, 1], y: [36, 0], duration: 800, delay: A.stagger(opt.gap || 80), ease: 'outExpo' }, opt.props || {}));
  });
  stag('.art .g2, .art .g3, .art .g4, .works, #ci .concept', ':scope > *');
  stag('.ba', ':scope > *', { gap: 140, props: { x: [-30, 0], y: 0 } });
  stag('.steps', ':scope > li', { gap: 70, props: { scale: [0.94, 1] } });
  once($$('.steps'), el => A.animate($$('li > b', el), { scale: [0, 1.2, 1], duration: 900, delay: A.stagger(70, { start: 150 }), ease: 'outBack(2)' }));
  stag('.lessons', ':scope > li', { gap: 110, props: { x: [-24, 0], y: 0 } });
  stag('.walls', ':scope > div', { gap: 130 });
  stag('.road ol, .next ol, .spread ol', ':scope > li', { gap: 110 });
  stag('.lgf', ':scope > a', { gap: 120, props: { scale: [0.9, 1] } });
  stag('.kw, .parts', ':scope > span', { gap: 45, props: { scale: [0.6, 1], y: [10, 0], ease: 'outBack(2)' } });
  stag('.nmt', ':scope > div', { gap: 70 });
  stag('.faq, .chk', 'details, label', { gap: 60, props: { x: [-16, 0], y: 0 } });
  stag('.dots-l', ':scope > li', { gap: 60, props: { x: [-14, 0], y: 0 } });
  stag('.ctrl', 'li', { gap: 90 });
  stag('.quote, .start, .flow .tag, .fl-one, .model .tx, .note', null, { props: { y: [24, 0] } });

  /* 그림: 확대에서 제자리로 */
  once($$('.fig img, .card.im img'), img => A.animate(img, { opacity: [0, 1], scale: [1.08, 1], duration: 1200, ease: 'outExpo' }));

  /* 뮤지컬리너스 흐름도 */
  once($$('.flow'), el => {
    A.animate($$('.fl-row span', el), { opacity: [0, 1], scale: [0.4, 1], duration: 600, delay: A.stagger(60, { start: 200 }), ease: 'outBack(2)' });
    A.animate($$('.fl-ar', el), { opacity: [0, 1], y: [-12, 0], duration: 600, delay: A.stagger(260, { start: 500 }), ease: 'outQuart' });
  });

  /* 귀명창 단계 원 */
  once($$('.model'), el => A.animate($$('.mstep b', el), { scale: [0, 1], duration: 900, delay: A.stagger(160), ease: 'outElastic(1, .6)' }));

  /* 수업 시간 막대, 비율 막대, 성장 막대 */
  once($$('.rupa'), el => A.animate($$('i', el), { scaleX: [0, 1], opacity: [0, 1], duration: 700, delay: A.stagger(110), ease: 'outQuart' }));
  once($$('.ratio'), el => A.animate($$('i', el), { scaleX: [0, 1], duration: 900, delay: A.stagger(150), ease: 'outExpo' }));
  once($$('.growth'), el => {
    A.animate($$('.bar2 .post', el), { scaleX: [0, 1], duration: 1300, delay: A.stagger(140, { start: 300 }), ease: 'outExpo' });
    A.animate($$('.bar2 .pre', el), { scaleX: [0, 1], duration: 900, delay: A.stagger(140), ease: 'outQuart' });
    A.animate($$('.gb p em', el), { opacity: [0, 1], x: [12, 0], duration: 600, delay: A.stagger(140, { start: 1000 }), ease: 'outQuart' });
  });

  /* 연구회 한 해: 선이 내려오고 점이 켜진다 */
  once($$('.tl ol'), el => {
    A.animate(el, { '--s': [0, 1], duration: 1600, ease: 'inOutQuad' });
    A.animate($$('li', el), { opacity: [0, 1], x: [20, 0], duration: 600, delay: A.stagger(120), ease: 'outQuart' });
  });

  /* DFMR 두 개의 설계도: 글자 뒤섞기 */
  once($$('.dn'), el => $$('b', el).forEach((b, i) => setTimeout(() => scr(b, b.textContent, 600), i * 120)));

  /* 디프머 → 지프머: D가 G로 */
  once($$('.morph'), el => {
    A.animate($$(':scope > div', el), { opacity: [0, 1], y: [30, 0], duration: 700, delay: A.stagger(90), ease: 'outExpo' });
    $$('b.chg', el).forEach((b, i) => {
      const to = b.textContent; b.textContent = b.dataset.from || to;
      setTimeout(() => { scr(b, to, 900); A.animate(b, { scale: [1, 1.25, 1], duration: 900, ease: 'outElastic(1, .5)' }); }, 700 + i * 300);
    });
  });
})();

/* ───── 여덟 장면: 입체 장면 고리 (FUTURE SOUND 방식, Anime.js로 옮김) ───── */
(() => {
  const html = document.documentElement;
  const A = window.anime;
  const M = html.classList.contains('m') && !!A;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const sec = $('.scn'); if (!sec) return;
  const stage = $('.scn-stage', sec), world = $('.scn-world', sec), ring = $('.scn-ring', sec), cards = $$('.scn-card', sec), infos = $$('.si', sec);
  const bar = $('.scn-bar i', sec), cnt = $('.scn-count b', sec), playBtn = $('.scn-play', sec);
  const n = cards.length, step = 360 / n;
  let cur = 0;
  const mark = () => {
    const k = ((cur % n) + n) % n;
    cards.forEach((c, i) => { c.classList.toggle('on', i === k); c.tabIndex = i === k ? 0 : -1; });
    infos.forEach((s, i) => s.classList.toggle('on', i === k));
    if (cnt) cnt.textContent = String(k + 1).padStart(2, '0');
  };
  mark();
  if (!M) return;

  /* 상태 하나로 그린다: 고리 회전, 무대 거리·기울기·떠오름 */
  const S = { rot: 180, z: -1400, rx: 28, op: 0, y: 0, by: 0 };
  let R = 0;
  const render = () => {
    ring.style.transform = `translateZ(${-R}px) rotateY(${S.rot}deg)`;
    world.style.transform = `translate3d(0, ${S.y + S.by}px, ${S.z}px) rotateX(${S.rx}deg)`;
    world.style.opacity = S.op;
  };
  const layout = () => {
    const W = innerWidth, cw = Math.min(560, Math.max(240, W * (W < 760 ? 0.72 : 0.4)));
    sec.style.setProperty('--cw', cw + 'px');
    R = Math.round((cw / 2) / Math.tan(Math.PI / n) * 1.12);
    cards.forEach((c, i) => { c.style.transform = `rotateY(${i * step}deg) translateZ(${R}px)`; });
    render();
  };
  layout(); addEventListener('resize', layout);

  /* 돌리기 */
  let spin = null, dip = null;
  const go = (i, d = 1200) => {
    cur = i; mark();
    if (spin) spin.pause();
    spin = A.animate(S, { rot: -cur * step, duration: d, ease: 'inOutCubic', onUpdate: render });
    if (dip) dip.pause();
    dip = A.animate(S, { rx: [{ to: -5, duration: 500, ease: 'inOutSine' }, { to: 0, duration: 700, ease: 'inOutSine' }], y: [{ to: 10, duration: 500 }, { to: 0, duration: 700 }], onUpdate: render });
    restart();
  };

  /* 자동 넘김과 진행 막대 */
  let auto = true, prog = null, held = false;
  const DUR = 5200;
  const restart = () => {
    if (prog) prog.pause();
    bar.style.transform = 'scaleX(0)';
    if (!auto) return;
    prog = A.animate(bar, { scaleX: [0, 1], duration: DUR, ease: 'linear', onComplete: () => go(cur + 1) });
    if (held) prog.pause();
  };
  const hold = h => { held = h; if (!prog) return; if (h) prog.pause(); else if (auto) prog.resume(); };
  $('.scn-next', sec).addEventListener('click', () => go(cur + 1));
  $('.scn-prev', sec).addEventListener('click', () => go(cur - 1));
  playBtn.addEventListener('click', () => {
    auto = !auto; playBtn.textContent = auto ? '❚❚' : '▶';
    playBtn.setAttribute('aria-label', auto ? '자동 넘김 멈추기' : '자동 넘김 시작');
    restart();
  });
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (fine) { stage.addEventListener('pointerenter', () => hold(true)); stage.addEventListener('pointerleave', () => hold(false)); }
  sec.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { go(cur + 1); e.preventDefault(); } if (e.key === 'ArrowLeft') { go(cur - 1); e.preventDefault(); } });

  /* 끌어서 돌리기: 휴대폰은 가로로 분명히 밀 때만, 한 번에 한 장씩 */
  const touchy = matchMedia('(pointer: coarse)').matches;
  let down = false, axis = null, sx = 0, sy = 0, sr = 0, moved = 0, lastX = 0, v = 0, lt = 0;
  stage.addEventListener('pointerdown', e => {
    down = true; axis = null; moved = 0; sx = lastX = e.clientX; sy = e.clientY; sr = S.rot; lt = performance.now(); v = 0;
  });
  addEventListener('pointermove', e => {
    if (!down) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (!axis) {
      const gate = touchy ? 18 : 6;
      if (Math.abs(dx) < gate && Math.abs(dy) < gate) return;
      axis = Math.abs(dx) > Math.abs(dy) * (touchy ? 1.6 : 1) ? 'x' : 'y';
      if (axis !== 'x') return;
      stage.classList.add('drag'); if (spin) spin.pause(); if (prog) prog.pause();
      sx = lastX = e.clientX; sr = S.rot; lt = performance.now();
    }
    if (axis !== 'x') return;
    const ddx = e.clientX - sx; moved = Math.max(moved, Math.abs(ddx) + 7);
    const now = performance.now(); v = (e.clientX - lastX) / Math.max(1, now - lt); lastX = e.clientX; lt = now;
    const k = touchy ? 0.85 * step / Math.max(300, stage.offsetWidth) : (180 / Math.max(320, stage.offsetWidth)) * 1.2;
    S.rot = sr + ddx * k; render();
  });
  const up = () => {
    if (!down) return; down = false; stage.classList.remove('drag');
    if (axis !== 'x') { axis = null; return; }
    axis = null;
    const dx = lastX - sx;
    if (touchy) {
      const dir = (Math.abs(dx) > stage.offsetWidth * 0.18 || (Math.abs(v) > 0.6 && Math.abs(dx) > 24)) ? (dx < 0 ? 1 : -1) : 0;
      go(cur + dir, 850);
    } else {
      go(Math.round(-(S.rot + v * 160) / step), 900);
    }
  };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  cards.forEach((c, i) => c.addEventListener('click', e => {
    if (moved > 6) { e.preventDefault(); return; }
    const k = ((cur % n) + n) % n;
    if (i !== k) { e.preventDefault(); const d = ((i - k + n + n / 2) % n) - n / 2; go(cur + d); }
  }));

  /* 살아 숨 쉬는 무대: 가만히 있어도 떠오르고, 손끝을 따라 기운다 */
  A.animate(S, { by: [0, -8], duration: 3600, ease: 'inOutSine', alternate: true, loop: true, onUpdate: render });
  if (fine) {
    sec.addEventListener('pointermove', e => {
      if (down) return;
      const r = sec.getBoundingClientRect();
      stage.style.transform = `perspective(2200px) rotateX(${((e.clientY - r.top) / r.height - 0.5) * -8}deg) rotateY(${((e.clientX - r.left) / r.width - 0.5) * 10}deg)`;
    });
    sec.addEventListener('pointerleave', () => { stage.style.transform = ''; });
  }

  /* 들어올 때: 멀리서 한 바퀴 돌며 날아온다 */
  render();
  let started = false;
  const start = () => {
    if (started) return; started = true;
    A.animate(S, { z: 0, rx: 0, op: 1, duration: 1800, ease: 'outExpo', onUpdate: render });
    spin = A.animate(S, { rot: 0, duration: 2200, ease: 'outExpo', onUpdate: render, onComplete: restart });
    A.animate($$('.scn-ctrl, .scn-hint, .scn-info', sec), { opacity: [0, 1], y: [30, 0], duration: 900, delay: A.stagger(120, { start: 600 }), ease: 'outQuart' });
  };
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting && e.intersectionRatio > 0) start();
    if (started) hold(!e.isIntersecting);
  }), { rootMargin: '0px 0px -20% 0px' });
  io.observe(sec);
})();

/* ───── 바로가기: 머리 바로 아래에 장 첫 줄이 걸리도록, 다 내려간 뒤 한 번 더 맞춤 ───── */
(() => {
  const $ = (s, r) => (r || document).querySelector(s);
  const M = document.documentElement.classList.contains('m');
  const hd = $('.hd');
  const offset = el => {
    let o = (hd ? hd.offsetHeight : 60) + 16;
    const doc = el.closest && el.closest('.doc'), toc = doc && $('.toc', doc);
    if (toc && innerWidth <= 1000 && !el.classList.contains('doc')) o += toc.offsetHeight;
    return o;
  };
  const pick = el => (el.matches('.part, .sec, .doc') ? ($(':scope > .w > .mono, :scope > .w > p.mono', el) || el) : el);
  const goTo = (el, smooth) => {
    const t = pick(el), o = offset(el);
    const y = () => Math.max(0, Math.round(t.getBoundingClientRect().top + scrollY - o));
    scrollTo({ top: y(), behavior: smooth ? 'smooth' : 'auto' });
    let last = -1, still = 0, tries = 0;
    const chk = () => {
      if (Math.abs(scrollY - last) < 1) still++; else still = 0;
      last = scrollY;
      if (still < 4 && tries++ < 200) return requestAnimationFrame(chk);
      const ty = y();
      if (Math.abs(scrollY - ty) > 3) scrollTo({ top: ty, behavior: 'auto' });
    };
    requestAnimationFrame(chk);
  };
  window.GFMRgoTo = goTo;   // 오디오 싱크 스크롤이 같은 방식으로 이동
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey) return;
    const a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
    const id = a.getAttribute('href'); if (id.length < 2) return;
    const el = document.getElementById(id.slice(1)); if (!el) return;
    e.preventDefault();
    try { history.pushState(null, '', id); } catch (err) {}
    goTo(el, M);
  });
  /* 주소에 #이 붙어 열렸을 때도 같은 자리에 */
  if (location.hash.length > 1) {
    const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (el) addEventListener('load', () => setTimeout(() => goTo(el, false), 60));
  }
})();

/* ───── 링크와 QR: 주소 복사·공유, 카드 등장 ───── */
(() => {
  const A = window.anime, M = document.documentElement.classList.contains('m') && !!A;
  const coarse = matchMedia('(pointer: coarse)').matches, canShare = !!navigator.share && coarse;
  const label = () => (canShare ? '공유하기' : '주소 복사');
  const textBtn = document.querySelector('.share .lk[data-share]');
  if (textBtn) textBtn.textContent = label();
  document.querySelectorAll('[data-share]').forEach(b => {
    const url = b.dataset.share;
    b.addEventListener('click', async () => {
      const say = t => { if (textBtn) { textBtn.textContent = t; clearTimeout(textBtn._t); textBtn._t = setTimeout(() => { textBtn.textContent = label(); }, 2200); } };
      try {
        if (canShare) { await navigator.share({ title: '글로컬선도음악연구회 GFMR', url }); return; }
        await navigator.clipboard.writeText(url); say('복사했어요 ✓');
      } catch (e) { say(url); }
    });
  });
  if (!M || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; io.unobserve(e.target);
    const el = e.target;
    if (el.classList.contains('qg')) A.animate(el.querySelectorAll('.qc'), { opacity: [0, 1], y: [30, 0], scale: [0.96, 1], duration: 700, delay: A.stagger(60), ease: 'outExpo' });
    else if (el.classList.contains('share')) { A.animate(el, { opacity: [0, 1], y: [30, 0], duration: 900, ease: 'outExpo' }); A.animate(el.querySelector('img'), { rotate: [-90, 0], scale: [0.4, 1], duration: 1200, ease: 'outElastic(1, .6)' }); }
    else A.animate(el.querySelectorAll('.lk'), { opacity: [0, 1], x: [-12, 0], duration: 500, delay: A.stagger(50), ease: 'outQuart' });
  }), { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('.qg, .share, .lks').forEach(el => io.observe(el));
})();

/* ───── 뒷부분 움직임: 장마다 다른 등장, 배경 글자 띠, 손끝 빛, 끌리는 단추 ───── */
(() => {
  const A = window.anime, M = document.documentElement.classList.contains('m') && !!A;
  if (!M) return;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const once = (els, fn, margin = '0px 0px -12% 0px') => {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); } }), { rootMargin: margin });
    els.forEach(el => el && io.observe(el));
  };
  const GL = '░▒▓█';
  const scr = (el, dur = 700) => { const to = el.textContent; let n = 0; const st = Math.max(8, Math.round(dur / 35)); clearInterval(el._t); el._t = setInterval(() => { n++; const k = Math.floor(to.length * n / st); el.textContent = to.slice(0, k) + to.slice(k).replace(/\S/g, () => GL[Math.floor(Math.random() * 4)]); if (n >= st) { clearInterval(el._t); el.textContent = to; } }, 35); };
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* 1. 장 제목: 장마다 다른 등장 */
  const FX = {
    rise: c => ({ y: ['110%', '0%'], opacity: [0, 1], duration: 900, delay: A.stagger(26, { from: 'center' }), ease: 'outExpo' }),
    drop: c => ({ y: [-90, 0], opacity: [0, 1], duration: 1100, delay: A.stagger(45), ease: 'outBounce' }),
    pop: c => ({ scale: [0, 1], opacity: [0, 1], duration: 1100, delay: A.stagger(40, { from: 'center' }), ease: 'outElastic(1, .55)' }),
    blur: c => ({ opacity: [0, 1], filter: ['blur(14px)', 'blur(0px)'], scale: [1.4, 1], duration: 1100, delay: A.stagger(55, { from: 'random' }), ease: 'outQuart' }),
    slide: c => ({ x: [70, 0], opacity: [0, 1], duration: 900, delay: A.stagger(35, { from: 'last' }), ease: 'outExpo' })
  };
  once($$('h2.fx'), h => {
    const sp = A.splitText(h, { chars: true });
    A.animate(sp.chars, FX[h.dataset.fx] ? FX[h.dataset.fx]() : FX.rise());
    const k = h.previousElementSibling; if (k && k.classList.contains('mono')) scr(k, 650);
    const ld = h.nextElementSibling; if (ld) A.animate(ld, { opacity: [0, 1], y: [24, 0], duration: 900, delay: 350, ease: 'outQuart' });
  });

  /* 2. 배경 외곽 글자 띠: 스크롤 따라 흐른다 */
  const bands = $$('.sec > .big, .doc > .big');
  const flow = () => {
    const vh = innerHeight;
    bands.forEach((b, i) => {
      const r = b.parentElement.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      const f = (vh - r.top) / (vh + r.height);
      b.style.transform = `translate3d(${(i % 2 ? 1 : -1) * (f * 34 - 8)}%,0,0)`;
    });
  };
  let tk = false; addEventListener('scroll', () => { if (!tk) { tk = true; requestAnimationFrame(() => { flow(); tk = false; }); } }, { passive: true }); flow();

  /* 3. 2027 기획: 글자 조각이 흩어진 곳에서 모이고, 과제 막대가 자란다 */
  once($$('.kw'), el => A.animate($$('span', el), { x: { from: () => rnd(-160, 160), to: 0 }, y: { from: () => rnd(-90, 90), to: 0 }, scale: [0.3, 1], opacity: [0, 1], duration: 1200, delay: A.stagger(55), ease: 'outExpo' }));
  once($$('.task'), el => {
    A.animate($$('.ti', el), { opacity: [0, 1], y: [40, 0], duration: 900, delay: A.stagger(150), ease: 'outExpo' });
    A.animate($$('.ti', el), { '--s': [0, 1], duration: 1100, delay: A.stagger(150, { start: 250 }), ease: 'outQuart' });
  });
  once($$('.nmt'), el => A.animate($$(':scope > div', el), { x: { from: (t, i) => (i % 2 ? 60 : -60), to: 0 }, opacity: [0, 1], duration: 900, delay: A.stagger(90), ease: 'outExpo' }));
  once($$('.lgf'), el => {
    A.animate($$('a', el), { y: [80, 0], opacity: [0, 1], duration: 1000, delay: A.stagger(140), ease: 'outBack(1.6)' });
    $$('a b', el).forEach((b, i) => A.animate(b, { y: [0, -10], duration: 1800 + i * 300, alternate: true, loop: true, ease: 'inOutSine', delay: 900 + i * 200 }));
  });
  once($$('.morph'), el => $$('div', el).forEach((d, i) => A.animate($('b', d), { textShadow: ['0 0 0px rgba(224,169,59,0)', '0 0 24px rgba(224,169,59,.6)'], duration: 1400, alternate: true, loop: true, delay: 1600 + i * 250, ease: 'inOutSine' })));

  /* 4. 달라지는 점: 줄마다 빛이 지나가며 2026이 물러나고 2027이 밑줄을 긋는다 */
  once($$('.cmp'), el => $$('.row', el).forEach((r, i) => setTimeout(() => { r.classList.add('go'); scr($('.now', r), 700); }, 250 + i * 260)));

  /* 5. 회원 모집: 요건이 가운데서 퍼지고, 불빛이 차례로 돈다 */
  once($$('.req'), el => {
    const li = $$('li', el);
    A.animate(li, { scale: [0.7, 1], opacity: [0, 1], y: [40, 0], duration: 900, delay: A.stagger(70, { grid: [2, 5], from: 'center' }), ease: 'outElastic(1, .7)' });
    let k = 0;
    setTimeout(() => setInterval(() => { if (document.documentElement.classList.contains('sync-req')) return; li.forEach(x => x.classList.remove('lit')); li[k % li.length].classList.add('lit'); k++; }, 900), 1400);
  });
  once($$('.join-cta'), el => {
    const em = $('strong em', el), burst = $('.burst', el), st = $('strong', el);
    const r = el.getBoundingClientRect(), s = em.getBoundingClientRect();
    burst.style.left = (s.left - r.left + s.width / 2) + 'px'; burst.style.top = (s.top - r.top + s.height / 2) + 'px';
    const dots = Array.from({ length: 18 }, (_, i) => { const d = document.createElement('b'); d.style.background = ['#E0A93B', '#2FB3B3', '#6FA8FF', '#FF7A6B', '#7BD389'][i % 5]; burst.appendChild(d); return d; });
    setTimeout(() => A.animate(dots, { x: () => rnd(-170, 170), y: () => rnd(-110, 90), scale: [{ to: 1.4, duration: 200 }, { to: 0, duration: 900 }], duration: 1100, ease: 'outExpo', delay: A.stagger(12) }), 700);
    A.animate(em, { scale: [1, 1.18, 1], duration: 900, loop: true, loopDelay: 1800, delay: 700, ease: 'inOutSine' });
  });

  /* 6. CI: 지구본 아이콘이 돌며 들어오고, 시그니처는 닦아 내듯 드러난다 */
  once($$('#ci .concept'), el => A.animate($$('i', el), { rotate: [-180, 0], scale: [0, 1], duration: 1100, delay: A.stagger(160), ease: 'outBack(2)' }));
  once($$('#ci .cb.w7 img'), img => A.animate(img, { clipPath: ['inset(0 100% 0 0)', 'inset(0 0% 0 0)'], duration: 1400, ease: 'inOutQuart' }));
  once($$('#ci .monos'), el => A.animate($$('div', el), { scale: [0.5, 1], opacity: [0, 1], duration: 1000, delay: A.stagger(180), ease: 'outElastic(1, .6)' }));
  once($$('#ci .sw'), el => A.animate($$(':scope > div', el), { y: [50, 0], opacity: [0, 1], duration: 800, delay: A.stagger(110), ease: 'outExpo' }));
  once($$('#ci dl.nm'), el => A.animate($$('dt, dd', el), { opacity: [0, 1], x: { from: (t, i) => (i % 2 ? 24 : -24), to: 0 }, duration: 700, delay: A.stagger(45), ease: 'outQuart' }));

  /* 7. QR 모음: 묶음 이름이 뒤섞이고, QR이 위에서부터 그려진다 */
  once($$('.lg .tag'), t => scr(t, 600));
  once($$('.qg'), el => A.animate($$('.qc img', el), { clipPath: ['inset(0 0 100% 0)', 'inset(0 0 0% 0)'], duration: 900, delay: A.stagger(70, { start: 200 }), ease: 'outQuart' }));

  /* 8. 바닥: 큰 글자가 파도치고, 로고가 튀어 오른다 */
  $$('.ft .big').forEach(b => { b._orig = b.innerHTML; });
  once($$('.ft .big'), b => {
    setTimeout(() => {
      // 뒤섞기 효과가 아직 끝나지 않았어도(느린 휴대폰) 원래 글자로 되돌린 뒤 나눈다
      b.innerHTML = b._orig;
      const sp = A.splitText(b, { chars: true });
      A.animate(sp.chars, { y: [0, -14, 0], duration: 1600, delay: A.stagger(60), loop: true, loopDelay: 1200, ease: 'inOutSine' });
      // 물결이 지나갈 때 다른 글자는 흰색 → 금색, 첫 글자 G만 흰색 → 청록으로 바뀐다(박자는 같음)
      const gch = sp.chars.find(c => c.closest('g-t')) || sp.chars[0];
      // G는 금빛 물결이 낱말을 다 지나갈 때까지 청록에 머문다: 물들기 0.45초 → 머물기 1.35초 → 돌아오기 0.6초 → 쉬기 0.4초(한 바퀴 2.8초로 다른 글자와 같음)
      A.animate(gch, { color: [{ to: '#2FB3B3', duration: 450, ease: 'outSine' }, { to: '#2FB3B3', duration: 1350 }, { to: '#E8ECF4', duration: 600, ease: 'inOutSine' }], loop: true, loopDelay: 400 });
      A.animate(sp.chars.filter(c => c !== gch), { color: ['#E8ECF4', '#E0A93B', '#E8ECF4'], duration: 1600, delay: A.stagger(60, { start: 60 }), loop: true, loopDelay: 1200, ease: 'inOutSine' });
    }, 1000);
  });
  once($$('.ft .logos'), el => A.animate($$('.chip', el), { scale: [0.6, 1], y: [30, 0], opacity: [0, 1], duration: 900, delay: A.stagger(140), ease: 'outElastic(1, .6)' }));

  /* 9. 손끝 반응(마우스가 있는 화면): 카드 위 빛이 따라오고, 단추가 끌려온다 */
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const spot = $$('.card, .qc, .req li, .cb:not(.w7), .task .ti, .nmt div:not(.sl), .road li, .next li, .spread li, .lgf a');
    spot.forEach(el => el.classList.add('sp'));
    document.addEventListener('pointermove', e => {
      const el = e.target.closest && e.target.closest('.sp'); if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
    $$('.btn, .lk, .scn-ctrl button, .ch .more, .si .more').forEach(b => {
      b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.22}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`; });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }
})();
