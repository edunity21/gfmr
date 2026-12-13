/* FUTURE SOUND · 기관 메인형 구성 (2026-12-10 4차) */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var M = document.documentElement.classList.contains('m') && window.gsap && window.ScrollTrigger;
  var hh = function () { var h = $('.header'); return h ? h.offsetHeight : 60; };
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* 소식 탭은 움직임이 없어도 동작해야 한다 */
  var nw = $('#news');
  var showTab = null;
  if (nw) {
    var tabs = $$('.nw-tabs button', nw), cards = $$('.nw-card', nw), track = $('.nw-track', nw);
    // 처음 보일 때 가운데 카드를 정면에 두어 왼쪽이 비어 보이지 않게 한다
    var mid = function () {
      var vis = cards.filter(function (c) { return !c.hidden; }); if (!vis.length) return;
      var c = vis[Math.floor(vis.length / 2)];
      var x = c.offsetParent === track ? c.offsetLeft : c.offsetLeft - track.offsetLeft;
      track.scrollLeft = Math.max(0, x + c.offsetWidth / 2 - track.clientWidth / 2);
    };
    var apply = function (k) {
      tabs.forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-tab') === k ? 'true' : 'false'); });
      cards.forEach(function (c) { c.hidden = c.getAttribute('data-tab') !== k; });
      mid();
    };
    showTab = function (k) {
      var vis = cards.filter(function (c) { return !c.hidden; });
      if (!M) { apply(k); return; }
      gsap.to(vis, { x: -30, opacity: 0, duration: .24, stagger: .04, ease: 'power2.in', onComplete: function () {
        apply(k);
        var now = cards.filter(function (c) { return !c.hidden; });
        gsap.fromTo(now, { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: .5, stagger: .06, ease: 'power3.out', clearProps: 'x,transform,opacity', onComplete: flow });
      } });
    };
    tabs.forEach(function (b) { b.addEventListener('click', function () { showTab(b.getAttribute('data-tab')); }); });
    $('.nw-prev', nw).addEventListener('click', function () { track.scrollBy({ left: -360, behavior: 'smooth' }); });
    $('.nw-next', nw).addEventListener('click', function () { track.scrollBy({ left: 360, behavior: 'smooth' }); });
    apply(tabs[0].getAttribute('data-tab'));
    // 3D 커버플로: 가운데에서 멀수록 돌아서 물러난다
    var flow = function () {
      if (!M) return;
      var r = track.getBoundingClientRect(), cx = r.left + r.width / 2;
      cards.forEach(function (c) {
        if (c.hidden) return;
        var b = c.getBoundingClientRect(), d = ((b.left + b.width / 2) - cx) / (r.width / 2), a = Math.max(-1.2, Math.min(1.2, d));
        c.style.transform = 'rotateY(' + (-a * 38).toFixed(2) + 'deg) translateZ(' + (-Math.abs(a) * 160).toFixed(1) + 'px) scale(' + (1 - Math.abs(a) * .06).toFixed(3) + ')';
        c.style.zIndex = String(100 - Math.round(Math.abs(a) * 50));
        c.style.filter = 'brightness(' + (1 - Math.abs(a) * .18).toFixed(3) + ')';
      });
    };
    track.addEventListener('scroll', function () { requestAnimationFrame(flow); }, { passive: true });
    window.addEventListener('resize', flow);
    setTimeout(function () { mid(); flow(); }, 60);
    new IntersectionObserver(function (es, ob) { es.forEach(function (e) { if (e.isIntersecting) { mid(); flow(); ob.disconnect(); } }); }).observe(track);
  }

  /* 장 안의 바로가기 칩: 소제목을 탭처럼 모아 위에 붙여 둔다 */
  $$('section[data-nav]').forEach(function (sec) {
    var wrap = null;
    for (var k = 0; k < sec.children.length; k++) { var ch = sec.children[k]; if (ch.classList.contains('wrap') && !ch.classList.contains('nx-wrap')) { wrap = ch; break; } }
    if (!wrap) return;
    var hs = $$('h3', wrap).filter(function (h) {
      if (h.closest('.work') && sec.id === 'works') return true;
      if (h.closest('.nx, .card, .work, .a3-card, figure, .yr-card, .nw-card, .stk-card, summary, .df-crew, .df-tr6, .df-phil, .df-pt6, .df-ev3, .pdf-box, .lsm, .act-info, .zoom, table')) return false;
      var t = h.textContent.replace(/\s+/g, ' ').trim(); return t.length > 1 && t.length <= 34;
    });
    if (hs.length < 3) {
      hs = $$('details.a3-card, details.a4-card', wrap).map(function (d) { var t = $('summary .tt', d) || $('summary', d); d.__lnbText = t ? t.textContent : ''; return d; });
      if (hs.length < 3) return;
    }
    var nav = document.createElement('nav'); nav.className = 'lnb'; nav.setAttribute('aria-label', '이 장 안에서');
    var inn = document.createElement('div'); inn.className = 'lnb-in'; nav.appendChild(inn);
    hs.forEach(function (h, i) {
      if (!h.id) h.id = sec.id + '-s' + (i + 1);
      var a = document.createElement('a'); a.href = '#' + h.id;
      a.textContent = (h.__lnbText || h.textContent).replace(/\s+/g, ' ').trim();
      if (h.tagName === 'DETAILS') a.addEventListener('click', function () { h.open = true; });
      inn.appendChild(a);
    });
    wrap.insertBefore(nav, wrap.firstChild);
    // 칩이 넘치면 양 끝에 둥근 화살표 단추(마우스로도 옆 칩에 닿도록)와 흐린 가장자리
    var mk = function (dir, label, d) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'lnb-ar ' + dir; b.setAttribute('aria-label', label);
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
      b.addEventListener('click', function () { inn.scrollBy({ left: (dir === 'prev' ? -1 : 1) * inn.clientWidth * .7, behavior: 'smooth' }); });
      nav.appendChild(b);
    };
    mk('prev', '앞쪽 항목 보기', 'M15 5l-7 7 7 7'); mk('next', '뒤쪽 항목 보기', 'M9 5l7 7-7 7');
    var edge = function () { var max = inn.scrollWidth - inn.clientWidth; nav.classList.toggle('can-l', inn.scrollLeft > 4); nav.classList.toggle('can-r', inn.scrollLeft < max - 4); };
    inn.addEventListener('scroll', edge, { passive: true }); window.addEventListener('resize', edge); edge();
    var links = $$('a', inn), cur = -1;
    var mark = function (i) {
      if (i === cur) return; cur = i;
      links.forEach(function (a, k) { a.classList.toggle('on', k === i); if (k === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      var a = links[i]; if (a) inn.scrollTo({ left: a.offsetLeft - inn.clientWidth / 2 + a.offsetWidth / 2, behavior: 'smooth' });
    };
    var onScroll = function () {
      var y = (document.querySelector('.header') || {}).offsetHeight || 60, i = -1;
      var o = nav.__pick ? nav.__pick() : null;   // 가로로 흐르는 장면 등이 지금 칸을 직접 알려 줄 때
      if (o != null) { mark(o); return; }
      hs.forEach(function (h, k) { if (h.getBoundingClientRect().top < y + 120) i = k; });
      mark(Math.max(0, i));
    };
    window.addEventListener('scroll', function () { requestAnimationFrame(onScroll); }, { passive: true });
    onScroll();
  });

  if (!M) return;
  gsap.registerPlugin(ScrollTrigger);

  /* ───── 1. 첫 소개: 문장 원통 ───── */
  (function () {
    var sec = $('#manifest'); if (!sec) return;
    var drum = $('.mf-drum', sec), lines = $$('.mf-line', sec), n = lines.length, STEP = 26, R = 0;
    var lay = function () {
      var fs = parseFloat(getComputedStyle(lines[0]).fontSize), lh = fs * 1.2;
      R = (lh / 2) / Math.tan(STEP / 2 * Math.PI / 180) * 1.05;
      lines.forEach(function (l, i) { l.style.transform = 'rotateX(' + (-i * STEP) + 'deg) translateZ(' + R.toFixed(1) + 'px)'; });
      gsap.set(drum, { z: -R });
    };
    lay(); window.addEventListener('resize', lay);
    var st = { a: -STEP * 1.2 };
    var paint = function () {
      gsap.set(drum, { rotationX: st.a });
      lines.forEach(function (l, i) {
        var d = (st.a - i * STEP), c = Math.cos(d * Math.PI / 180);
        l.style.opacity = c > 0 ? Math.pow(c, 4).toFixed(3) : 0;
      });
    };
    paint();
    gsap.timeline({ scrollTrigger: { trigger: sec, start: function () { return 'top ' + hh(); }, end: '+=' + (n * 45) + '%', pin: true, scrub: .9, anticipatePin: 1 } })
      .to(st, { a: (n - 1) * STEP + STEP * .4, ease: 'none', duration: 1, onUpdate: paint }, 0)
      .from($('.mf-sub', sec), { y: 40, opacity: 0, duration: .25 }, .7);
    if (false && fine) {   // 문장 원통을 손끝 따라 옆으로 기울이지 않는다
      var qy = gsap.quickTo(drum, 'rotationY', { duration: .9, ease: 'power3' });
      sec.addEventListener('pointermove', function (e) { qy(((e.clientX / window.innerWidth) - .5) * 14); });
    }
  })();

  /* ───── 2. 겹쳐 쌓이는 큰 판 ───── */
  (function () {
    var list = $('.stk-list'); if (!list) return;
    var cards = $$('.stk-card', list);
    cards.forEach(function (c, i) {
      c.style.top = 'calc(var(--hh) + ' + (18 + i * 18) + 'px)';
      var img = $('img', c);
      gsap.fromTo(img, { yPercent: -5, scale: 1.12 }, { yPercent: 5, scale: 1, ease: 'none', scrollTrigger: { trigger: c, start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.from($$('.stk-in > *', c), { y: 50, opacity: 0, duration: .9, stagger: .09, ease: 'expo.out', scrollTrigger: { trigger: c, start: 'top 70%', once: true } });
      var nx = cards[i + 1]; if (!nx) return;
      gsap.to(c, { scale: .9, filter: 'brightness(.5)', ease: 'none',
        scrollTrigger: { trigger: nx, start: 'top bottom', end: function () { return 'top ' + (hh() + 18 + (i + 1) * 18); }, scrub: true } });
    });
  })();

  /* ───── 3. 한 해 일정: 휘어진 3D 연대표 ───── */
  (function () {
    var sec = $('#year'); if (!sec) return;
    var stage = $('.yr-stage', sec), ring = $('.yr-ring', sec), cards = $$('.yr-card', sec), ticks = $$('.yr-ticks button', sec), run = $('.yr-run', sec);
    var n = cards.length, STEP = 0, R = 0, cur = Math.floor(n / 2), auto = true, timer = null; // 가운데 일정에서 시작
    var lay = function () {
      var yw = Math.min(330, Math.max(230, window.innerWidth * (window.innerWidth < 760 ? .66 : .24)));
      sec.style.setProperty('--yw', yw + 'px');
      STEP = window.innerWidth < 760 ? 30 : 21;
      R = Math.round((yw / 2 + 14) / Math.tan(STEP / 2 * Math.PI / 180));
      cards.forEach(function (c, i) { c.style.transform = 'rotateY(' + (i * STEP) + 'deg) translateZ(' + R + 'px)'; });
      gsap.set(ring, { z: -R, rotationY: -cur * STEP });
      tickRun();
    };
    var tickRun = function () {
      var t = ticks[cur]; if (!t || !run) return;
      var p = t.parentNode.getBoundingClientRect(), b = t.getBoundingClientRect();
      gsap.to(run, { width: (b.left + b.width / 2 - p.left), duration: .6, ease: 'power2.out' });
    };
    var mark = function () {
      cards.forEach(function (c, i) {
        var d = Math.abs(i - cur);
        c.classList.toggle('on', i === cur);
        c.style.opacity = d > 3 ? 0 : (1 - d * .18).toFixed(2);
        c.style.pointerEvents = d > 2 ? 'none' : 'auto';
      });
      ticks.forEach(function (t, i) { t.classList.toggle('on', i === cur); t.setAttribute('aria-current', i === cur ? 'step' : 'false'); });
      tickRun();
    };
    var go = function (i) {
      cur = Math.max(0, Math.min(n - 1, i)); mark();
      gsap.to(ring, { rotationY: -cur * STEP, duration: 1.1, ease: 'power3.inOut', overwrite: true });
      reset();
    };
    var reset = function () {
      if (timer) timer.kill();
      if (auto) timer = gsap.delayedCall(4.2, function () { go(cur + 1 >= n ? 0 : cur + 1); });
    };
    lay(); mark(); window.addEventListener('resize', lay);
    ticks.forEach(function (t, i) { t.addEventListener('click', function () { go(i); }); });
    $('.yr-prev', sec).addEventListener('click', function () { go(cur - 1); });
    $('.yr-next', sec).addEventListener('click', function () { go(cur + 1); });
    var pb = $('.yr-play', sec);
    pb.addEventListener('click', function () { auto = !auto; pb.textContent = auto ? '❚❚' : '▶'; pb.setAttribute('aria-label', auto ? '자동 넘김 멈추기' : '자동 넘김 시작'); reset(); });
    cards.forEach(function (c, i) { c.addEventListener('click', function (e) { if (i !== cur && !e.target.closest('a')) go(i); }); });
    var down = false, sx = 0, sr = 0, mv = 0;
    stage.addEventListener('pointerdown', function (e) { if (e.target.closest('a')) return; down = true; mv = 0; sx = e.clientX; sr = gsap.getProperty(ring, 'rotationY'); stage.classList.add('drag'); if (timer) timer.kill(); gsap.killTweensOf(ring); });
    window.addEventListener('pointermove', function (e) { if (!down) return; var dx = e.clientX - sx; mv = Math.max(mv, Math.abs(dx)); gsap.set(ring, { rotationY: sr + dx * .12 }); });
    window.addEventListener('pointerup', function () { if (!down) return; down = false; stage.classList.remove('drag'); go(Math.round(-gsap.getProperty(ring, 'rotationY') / STEP)); });
    gsap.to(ring, { y: -10, duration: 3, ease: 'sine.inOut', repeat: -1, yoyo: true });
    // 들어올 때: 카드가 하나씩 제자리로 날아든다
    gsap.from(cards, { z: 600, rotationX: -50, opacity: 0, duration: 1.2, stagger: .07, ease: 'expo.out', scrollTrigger: { trigger: sec, start: 'top 70%', once: true }, onComplete: function () { mark(); reset(); } });
    gsap.set(ring, { rotationY: -cur * STEP });
    new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting && timer) timer.pause(); else if (timer) timer.resume(); }); }).observe(sec);
  })();

  /* ───── 4. 소식: 들어올 때 카드가 뒤집히며 놓인다 ───── */
  if (nw) gsap.from($$('.nw-card:not([hidden])', nw), { rotationX: -80, y: 80, opacity: 0, transformPerspective: 900, transformOrigin: '50% 100%', duration: 1, stagger: .08, ease: 'expo.out', clearProps: 'rotationX,y,opacity', scrollTrigger: { trigger: nw, start: 'top 70%', once: true } });

  /* ───── 5. Numbers: 숫자 드럼이 굴러 멈춘다 ───── */
  (function () {
    var sec = $('#numbers'); if (!sec) return;
    var drums = [];
    $$('.nm-num', sec).forEach(function (el) {
      var v = el.getAttribute('data-n'), u = el.getAttribute('data-u') || '';
      el.innerHTML = '';
      v.split('').forEach(function (ch) {
        var dg = document.createElement('span'); dg.className = 'dg'; dg.setAttribute('aria-hidden', 'true');
        var dr = document.createElement('span'); dr.className = 'dg-drum';
        for (var k = 0; k < 10; k++) { var s = document.createElement('span'); s.textContent = k; dr.appendChild(s); }
        dg.appendChild(dr); el.appendChild(dg); drums.push({ dr: dr, d: +ch, dg: dg });
      });
      var us = document.createElement('span'); us.className = 'nm-u'; us.textContent = u; el.appendChild(us);
      var sr = document.createElement('span'); sr.className = 'sr-only'; sr.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)'; sr.textContent = v + u; el.appendChild(sr);
    });
    var lay = function () {
      drums.forEach(function (o) {
        var h = o.dg.getBoundingClientRect().height || 75, r = (h / 2) / Math.tan(18 * Math.PI / 180);
        $$('span', o.dr).forEach(function (s, k) { s.style.transform = 'rotateX(' + (k * 36) + 'deg) translateZ(' + r.toFixed(1) + 'px)'; });
        gsap.set(o.dr, { z: -r });
      });
    };
    lay(); window.addEventListener('resize', lay);
    var roll = function () {
      drums.forEach(function (o, i) {
        gsap.fromTo(o.dr, { rotationX: 0 }, { rotationX: -(o.d * 36 + 360 * (2 + (i % 3))), duration: 2.2 + (i % 4) * .25, ease: 'power3.out', delay: (i % 6) * .06 });
      });
      gsap.from($$('.nm-it', sec), { y: 30, opacity: 0, duration: 1, stagger: .07, ease: 'expo.out', clearProps: 'transform,opacity' });
    };
    ScrollTrigger.create({ trigger: sec, start: 'top 70%', once: true, onEnter: roll });
    $('.nm-again', sec).addEventListener('click', roll);
    $$('.nm-it', sec).forEach(function (it) {
      it.addEventListener('pointerenter', function () {
        $$('.dg-drum', it).forEach(function (dr, k) { var cur = gsap.getProperty(dr, 'rotationX'); gsap.to(dr, { rotationX: cur - 360, duration: 1 + k * .15, ease: 'power3.out' }); });
      });
      if (false && fine) {   // 손끝 따라 숫자 칸(글자)이 기우는 효과는 쓰지 않는다
        var rx = gsap.quickTo(it, 'rotationX', { duration: .5 }), ry = gsap.quickTo(it, 'rotationY', { duration: .5 });
        gsap.set(it, { transformPerspective: 700 });
        it.addEventListener('pointermove', function (e) { var b = it.getBoundingClientRect(); rx(-((e.clientY - b.top) / b.height - .5) * 16); ry(((e.clientX - b.left) / b.width - .5) * 20); });
        it.addEventListener('pointerleave', function () { rx(0); ry(0); });
      }
    });
  })();

  /* ───── 6. 떠 있는 바로가기 ───── */
  (function () {
    var qk = $('.qk'); if (!qk) return;
    gsap.set(qk, { autoAlpha: 0, x: 40 });
    ScrollTrigger.create({ start: function () { return window.innerHeight * .8; }, end: 'max', onToggle: function (s) { gsap.to(qk, { autoAlpha: s.isActive ? 1 : 0, x: s.isActive ? 0 : 40, duration: .45, ease: 'power3.out' }); qk.classList.toggle('hide', !s.isActive); } });
    $$('a, button', qk).forEach(function (b) {
      b.addEventListener('pointerenter', function () { gsap.fromTo(b, { y: 0 }, { y: -4, duration: .18, yoyo: true, repeat: 1, ease: 'power2.out' }); });
    });
    var sh = $('.qk-share', qk), sb = $('#shareBtn');
    if (sh) sh.addEventListener('click', function () { if (sb) sb.click(); });
    gsap.to($$('a, button', qk), { y: -4, duration: 1.6, ease: 'sine.inOut', repeat: -1, yoyo: true, stagger: { each: .2, repeat: -1, yoyo: true } });
  })();
})();
