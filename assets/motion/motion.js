/* FUTURE SOUND 웹판 · 모션 판 — 스크롤이 곧 재생 헤드 (2026-12-10) */
(function () {
  'use strict';
  var html = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var M = html.classList.contains('m') && window.gsap && window.ScrollTrigger && window.SplitText;
  var intro = $('.intro');
  var hh = function () { var hd = $('.header'); return hd ? hd.offsetHeight : 60; };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var vel = 0;

  /* ───── 1. 트랜스포트: 지금 어디를 읽는지 재생 헤드로 ───── */
  var nav = $('#nav'), links = $$('#nav a'), head = $('.tp-head'), fill = $('.tp-fill'), now = $('.tp-now');
  var secs = links.map(function (a) { return $(a.getAttribute('href')); });
  var tops = [];
  var cache = function () {
    tops = secs.map(function (s) { return s ? s.getBoundingClientRect().top + window.scrollY : 1e9; });
  };
  var lastI = -2;
  var updateHead = function () {
    if (!nav || !head) return;
    if (!tops.length) cache();
    var y = window.scrollY + window.innerHeight * 0.42, n = secs.length, i = -1, k;
    for (k = 0; k < n; k++) if (tops[k] <= y) i = k;
    var x;
    if (i < 0) x = links[0].offsetLeft * clamp(y / Math.max(1, tops[0]), 0, 1);
    else {
      var s = tops[i], e = i + 1 < n ? tops[i + 1] : document.documentElement.scrollHeight;
      var f = clamp((y - s) / Math.max(1, e - s), 0, 1);
      x = links[i].offsetLeft + f * links[i].offsetWidth;
    }
    head.style.transform = 'translateX(' + x + 'px)';
    fill.style.width = x + 'px';
    if (now && i !== lastI) {
      lastI = i;
      now.innerHTML = i < 0 ? '' : '<b>' + links[i].querySelector('b').textContent + '</b>' + links[i].querySelector('span').textContent;
    }
  };
  window.addEventListener('resize', function () { cache(); updateHead(); });
  window.addEventListener('load', function () { cache(); updateHead(); });

  if (!M) {
    if (intro) intro.remove();
    var tick = false;
    window.addEventListener('scroll', function () {
      if (!tick) { tick = true; requestAnimationFrame(function () { updateHead(); tick = false; }); }
    }, { passive: true });
    cache(); updateHead();
    drawRoll($('.hero-roll'), true);
    if (html.classList.contains('rm')) soft();
    return;
  }

  gsap.registerPlugin(ScrollTrigger, SplitText);
  ScrollTrigger.config({ ignoreMobileResize: true });
  gsap.defaults({ ease: 'power3.out' });

  /* ───── 2. 부드러운 스크롤 ───── */
  var lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 1, smoothWheel: true, allowNestedScroll: true }); window.__lenis = lenis;
    lenis.on('scroll', function (e) { ScrollTrigger.update(); vel = e.velocity || 0; window.__scrollVel = vel; });
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    $$('.a3-tw, .df-tw, .tw, [class*="scroll"]').forEach(function (el) { el.setAttribute('data-lenis-prevent-wheel', ''); });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href');
    if (id === '#' || id.length < 2) return;
    var t = id === '#top' ? 0 : $(id);
    if (t === null) return;
    e.preventDefault(); e.stopPropagation();
    if (t !== 0 && t.matches && t.matches('section[data-nav]') && window.__screenTo && (a.classList.contains('nx') || a.closest('#nav, .stk, .scn, .nws, .qk') || Math.abs(t.getBoundingClientRect().top) > window.innerHeight * 1.2)) { window.__screenTo(t); history.replaceState(null, '', id); return; }
    var lnb = t !== 0 && !t.matches('section') && t.closest && t.closest('section[data-nav]') ? $('.lnb', t.closest('section[data-nav]')) : null;
    if (lenis) lenis.scrollTo(t, { offset: t === 0 ? 0 : -hh() + 1 - (lnb ? lnb.offsetHeight + 16 : 0), duration: 1.4 });
    else window.scrollTo({ top: t === 0 ? 0 : t.getBoundingClientRect().top + scrollY - hh(), behavior: 'smooth' });
    if (t === 0 && location.hash) history.replaceState(null, '', location.pathname + location.search);
    else if (t !== 0) history.replaceState(null, '', id);
  }, true);

  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: updateHead, onRefresh: function () { cache(); updateHead(); } });

  /* ───── 화면 전환: 장으로 건너뛸 때 막이 덮였다 걷힌다 ───── */
  (function () {
    var sx = document.createElement('div'); sx.className = 'sx'; sx.setAttribute('aria-hidden', 'true');
    sx.innerHTML = '<i></i><i></i><i></i><i></i><i></i><div class="sx-c"><b class="sx-n"></b><p class="sx-t"></p><span class="sx-l"><span></span></span></div>';
    document.body.appendChild(sx);
    var cols = $$('i', sx), c = $('.sx-c', sx), busy = false;
    gsap.set(cols, { scaleY: 0 }); gsap.set(c, { autoAlpha: 0 });
    window.__screenTo = function (sec, dest) {
      if (busy) return; busy = true;
      var no = $('.op-k b', sec) || $('.chap .no', sec), tt = $('.op-t', sec);
      $('.sx-n', sx).textContent = no ? no.textContent : '';
      var cl = tt ? tt.cloneNode(true) : null;
      if (cl) { $$('br', cl).forEach(function (br) { br.replaceWith(' '); }); $$('.caret', cl).forEach(function (x) { x.remove(); }); }
      $('.sx-t', sx).textContent = cl ? cl.textContent.replace(/\s+/g, ' ').trim() : '';
      sx.classList.add('on');
      var land = function () {
        var op = $('.op', sec), sp = op && op.parentNode.classList.contains('pin-spacer') ? op.parentNode : null;
        var y = sec.getBoundingClientRect().top + window.scrollY - hh() + 1 + (sp ? (sp.offsetHeight - op.offsetHeight) * .92 : 0);
        if (dest && dest !== sec) { var lb = $('.lnb', sec); y = dest.getBoundingClientRect().top + window.scrollY - hh() + 1 - (lb ? lb.offsetHeight + 16 : 0); }
        if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y);
        ScrollTrigger.update();
      };
      gsap.timeline({ onComplete: function () { busy = false; sx.classList.remove('on'); } })
        .set(cols, { transformOrigin: '50% 100%' })
        .to(cols, { scaleY: 1, duration: .5, stagger: .06, ease: 'power3.inOut' })
        .fromTo(c, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: .35, ease: 'power3.out' }, '-=.15')
        .fromTo($('.sx-l span', sx), { scaleX: 0 }, { scaleX: 1, duration: .55, ease: 'power2.inOut' }, '<')
        .add(land)
        .to(c, { autoAlpha: 0, y: -24, duration: .3, ease: 'power2.in' }, '+=.1')
        .set(cols, { transformOrigin: '50% 0%' })
        .to(cols, { scaleY: 0, duration: .55, stagger: .06, ease: 'power3.inOut' }, '-=.05');
    };
  })();

  // 다음 장 막대: 다가오면 앞으로 기울며 떠오른다
  $$('.nx').forEach(function (a) {
    gsap.from(a, { y: 50, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: a, start: 'top 92%', once: true } });
  });

  var split = function (el, type, extra) {
    var o = { type: type, wordsClass: 'w', charsClass: 'ch', linesClass: 'ln' };
    if (extra) for (var k in extra) o[k] = extra[k];
    return new SplitText(el, o);
  };
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  // 원근은 미리 걸어 두고 움직인다. from 안에 넣으면 원근값 자체가 0까지 줄어들며 끝무렵 그림이 일그러진다.
  var from3d = function (t, v) {
    // 글자가 든 요소는 기울이거나 눕히지 않는다: 돌림·비틀기 값을 빼고, 움직임이 남지 않으면 살짝 떠오르게 한다
    ['rotation', 'rotationX', 'rotationY', 'rotationZ', 'skewX', 'skewY', 'transformOrigin'].forEach(function (k) { delete v[k]; });
    if (v.z == null) delete v.transformPerspective;
    if (v.x == null && v.y == null && v.z == null && v.scale == null && v.yPercent == null && v.xPercent == null) v.y = 24;
    if (v.transformPerspective) { gsap.set(t, { transformPerspective: v.transformPerspective }); delete v.transformPerspective; }
    return gsap.from(t, v);
  };

  /* ───── 3. 표지: 인트로 막 → 피아노롤 무대 ───── */
  var heroTl = gsap.timeline({ paused: true });
  var wm = $$('.hero-wm span'), line = $('.hero-line');
  var wmChars = [];
  wm.forEach(function (s) {
    s.style.overflow = 'hidden'; s.style.paddingBottom = '.04em';
    wmChars = wmChars.concat(split(s, 'chars').chars);
  });
  var lineSp = line ? split(line, 'words,chars') : null;
  heroTl
    .from('.hero-k', { y: 18, opacity: 0, duration: .6 }, 0)
    .from(wmChars, { yPercent: 115, fontVariationSettings: "'wdth' 62", duration: 1.1, stagger: .045, ease: 'expo.out' }, .05)
    .to(lineSp ? lineSp.chars : [], { keyframes: [{ color: '#FF7A1A', duration: .1 }, { color: '#ffffff', duration: .35 }], stagger: .045, ease: 'none' }, .55)
    .from('.hero-dek', { y: 20, opacity: 0, duration: .7 }, 1.4)
    .from('.hero .btns > *', { y: 24, opacity: 0, duration: .6, stagger: .07 }, 1.5)
    .from('.hero-down', { opacity: 0, duration: .8 }, 1.9);
  if (!lineSp) heroTl.progress(1);

  var runHero = function () { heroTl.play(0); };
  if (intro && !(location.hash && location.hash.length > 1)) {
    var p = $('.intro-w path'), pts = [], n = 90;
    for (var i = 0; i <= n; i++) {
      var x = i / n * 600, env = Math.sin(Math.PI * i / n);
      var y = 60 + env * (Math.sin(i * .55) * 34 + Math.sin(i * 1.7) * 14 + rnd(-10, 10));
      pts.push((i ? 'L' : 'M') + x.toFixed(1) + ',' + y.toFixed(1));
    }
    p.setAttribute('d', pts.join(' '));
    var len = p.getTotalLength();
    gsap.set('.intro-b', { y: 0, yPercent: 100 });
    gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
    if (lenis) lenis.stop();
    gsap.timeline({ onComplete: function () { intro.remove(); if (lenis) lenis.start(); } })
      .to(p, { strokeDashoffset: 0, duration: 1.05, ease: 'power2.inOut' })
      .to('.intro-t', { opacity: 1, letterSpacing: '.6em', duration: .6 }, .35)
      .to('.intro-b', { yPercent: 0, duration: .55, ease: 'power4.inOut' }, 1.05)
      .to(['.intro-w', '.intro-t'], { opacity: 0, duration: .2 }, 1.2)
      .to('.intro-a', { yPercent: -100, duration: .01 }, 1.6)
      .to('.intro-b', { yPercent: -100, duration: .7, ease: 'power4.inOut' }, 1.62)
      .add(runHero, 1.75);
  } else { if (intro) intro.remove(); runHero(); }

  // 표지에서 내려갈 때: 글씨가 흩어지며 물러남
  gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: .6 } })
    .to('.hero-in', { yPercent: -14, opacity: .15, ease: 'none' }, 0)
    .to('.hero-wm span:first-child', { xPercent: -8, ease: 'none' }, 0)
    .to('.hero-wm span:last-child', { xPercent: 10, ease: 'none' }, 0);

  drawRoll($('.hero-roll'), false);
  (function () {
    var s3 = document.createElement('script'); s3.src = 'assets/motion/hero3d.js?v=20261210m2'; s3.async = true; document.body.appendChild(s3);
  })();
  ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom top', onUpdate: function (self) { window.__heroDive = self.progress; } });

  // 표지 둘째 면: 악보가 책상 위로 눕혀졌다 일어선다
  gsap.from('.cover2 .relic', { rotationX: 38, transformPerspective: 1300, y: 90, scale: .9, opacity: .2, ease: 'none',
    scrollTrigger: { trigger: '.cover2', start: 'top 95%', end: 'top 25%', scrub: .8 } });
  gsap.from('.c2-say', { opacity: 0, x: 60, duration: 1, scrollTrigger: { trigger: '.c2-say', start: 'top 85%', once: true } });

  /* ───── 4. 장 오프너: 장마다 다른 트랜지션 ───── */
  // 장 첫 화면 소개글: 글자를 쪼개지 않고 통째로 떠오른다(쪼개면 붙여 둔 끝 글자 사이가 벌어지고, 스크롤 중간에 흐리게 멈춘다)
  var leadFill = function (l) {
    if (!l) return;
    var op = l.closest('.op, .df-hero') || l;
    gsap.from(l, { opacity: 0, y: 18, duration: .9, delay: .45, ease: 'power2.out', clearProps: 'opacity,transform',
      scrollTrigger: { trigger: op, start: function () { return 'top ' + (hh() + window.innerHeight * .25); }, toggleActions: 'play none none none' } });
  };
  var pinned = function (op, len) {
    return { trigger: op, start: function () { return 'top ' + hh(); }, end: '+=' + (len || 90) + '%', pin: true, scrub: .7, anticipatePin: 1 };
  };
  var triggered = function (op) { return { trigger: op, start: 'top 70%', toggleActions: 'play none none none' }; };
  var titleIn = function (op, els, vars, at) {
    vars.scrollTrigger = { trigger: op, start: at || function () { return 'top ' + (hh() + window.innerHeight * .25); }, toggleActions: 'play none none none' };
    return gsap.from(els, vars);
  };

  var V = {
    curtain: function (op, o) {
      o.fx.style.zIndex = 3;
      o.fx.innerHTML = '<div class="fx-cur l"></div><div class="fx-cur r"></div>';
      var s = split(o.t, 'words,chars');
      titleIn(op, s.chars, { yPercent: 70, opacity: 0, duration: .8, stagger: .022, ease: 'expo.out' });
      var tl = gsap.timeline({ scrollTrigger: pinned(op, 110) });
      tl.to($('.fx-cur.l', op), { xPercent: -101, duration: 1, ease: 'power2.inOut' }, 0)
        .to($('.fx-cur.r', op), { xPercent: 101, duration: 1, ease: 'power2.inOut' }, 0)
        .from(o.no, { xPercent: 45, opacity: 0, duration: 1 }, .2)
        .from(o.k, { y: 30, opacity: 0, duration: .4 }, .45);
      leadFill(o.l, tl, 1.0, true);
    },
    iris: function (op, o) {
      var s = split(o.t, 'words,chars');
      var tl = gsap.timeline({ scrollTrigger: pinned(op, 90) });
      tl.fromTo(o.bg, { clipPath: 'circle(0% at 50% 55%)' }, { clipPath: 'circle(85% at 50% 55%)', duration: .9, ease: 'power2.in' }, 0)
        .from(o.no, { scale: .3, opacity: 0, duration: .8 }, .3)
        .from(o.k, { scale: .6, opacity: 0, duration: .4 }, .55);
      titleIn(op, s.chars, { scale: 0, opacity: 0, transformOrigin: '50% 100%', duration: .6, stagger: { each: .02, from: 'center' }, ease: 'back.out(2)' }, function () { return 'top ' + (hh() + 2); });
      leadFill(o.l, tl, 1.0, true);
    },
    eq: function (op, o) {
      o.fx.style.zIndex = 3;
      var nb = window.innerWidth < 760 ? 14 : 30, h = '';
      for (var i = 0; i < nb; i++) h += '<i class="fx-bar" style="left:' + (i / nb * 100) + '%;width:' + (100 / nb + .2) + '%;top:0;background:' + (i % 3 === 1 ? '#FF7A1A' : i % 3 === 2 ? '#FFB066' : '#061A4D') + '"></i>';
      o.fx.innerHTML = h;
      var s = split(o.t, 'words,chars');
      var tl = gsap.timeline({ scrollTrigger: triggered(op) });
      tl.to($$('.fx-bar', op), { keyframes: [{ scaleY: function () { return rnd(.35, .95); }, duration: .25 }, { scaleY: function () { return rnd(.6, 1); }, duration: .2 }, { scaleY: 0, duration: .45 }], stagger: { each: .025, from: 'random' }, ease: 'power2.inOut' }, 0)
        .from(o.k, { x: -40, opacity: 0, duration: .5 }, .6)
        .from(s.chars, { y: -160, opacity: 0, duration: .9, stagger: .028, ease: 'bounce.out' }, .65)
        .from(o.no, { scaleY: 0, transformOrigin: '50% 100%', duration: .8, ease: 'elastic.out(1,.5)' }, .8);
      leadFill(o.l, tl, 1.4, false);
    },
    staff: function (op, o) {
      var h = '';
      for (var i = 0; i < 5; i++) h += '<i class="fx-staff" style="top:' + (30 + i * 10) + '%"></i>';
      o.fx.innerHTML = h;
      var s = split(o.t, 'words,chars');
      titleIn(op, s.chars, { y: function () { return rnd(-90, 90); }, scale: .4, opacity: 0, duration: .9, stagger: { each: .025, from: 'random' }, ease: 'back.out(1.6)' });
      var tl = gsap.timeline({ scrollTrigger: pinned(op, 100) });
      tl.from($$('.fx-staff', op), { scaleX: 0, duration: .6, stagger: .08, ease: 'power2.inOut' }, 0)
        .from(o.no, { x: -200, opacity: 0, duration: .8 }, .1)
        .from(o.k, { y: -20, opacity: 0, duration: .3 }, .4)
        .to($$('.fx-staff', op), { opacity: .08, duration: .4 }, 1.1);
      leadFill(o.l, tl, 1.05, true);
    },
    zoom: function (op, o) {
      var s = split(o.t, 'words');
      var tl = gsap.timeline({ scrollTrigger: pinned(op, 100) });
      tl.from(o.no, { scale: 9, opacity: 0, transformOrigin: '70% 60%', duration: 1, ease: 'power2.out' }, 0)
        .from(o.bg, { scale: 1.25, duration: 1 }, 0)
        .from(o.k, { opacity: 0, y: 20, duration: .3 }, .5);
      titleIn(op, s.words, { x: function (i) { return i % 2 ? 200 : -200; }, opacity: 0, duration: .9, stagger: .08, ease: 'expo.out' });
      leadFill(o.l, tl, 1.05, true);
    },
    diagonal: function (op, o) {
      var s = split(o.t, 'lines', { mask: 'lines' });
      var tl = gsap.timeline({ scrollTrigger: triggered(op) });
      tl.fromTo(o.bg, { clipPath: 'polygon(0% 0%, 0% 0%, -45% 100%, -45% 100%)' }, { clipPath: 'polygon(0% 0%, 145% 0%, 100% 100%, -45% 100%)', duration: 1.1, ease: 'power3.inOut' }, 0)
        .from(o.no, { x: -120, opacity: 0, duration: 1 }, .45)
        .from(o.k, { x: 40, opacity: 0, duration: .5 }, .6)
        .from(s.lines, { yPercent: 105, duration: .9, stagger: .14, ease: 'expo.out' }, .7);
      leadFill(o.l);
      tl.eventCallback('onComplete', function () { s.revert(); });
    },
    flap: function (op, o) {
      var s = split(o.t, 'words,chars');
      s.chars.forEach(function (c) { c.classList.add('tile'); });
      var tl = gsap.timeline({ scrollTrigger: triggered(op) });
      tl.from(o.k, { y: 20, opacity: 0, duration: .4 }, 0)
        .from(s.chars, { rotationX: -100, transformPerspective: 500, transformOrigin: '50% 50% -6px', opacity: 0, duration: .7, stagger: { each: .035, from: 'random' }, ease: 'back.out(1.8)' }, .1)
        .to(s.chars, { backgroundColor: 'rgba(0,0,0,0)', color: '#0E1630', duration: .5, stagger: .015 }, '+=.25')
        .from(o.no, { rotationX: 90, transformPerspective: 800, opacity: 0, duration: .9 }, .3);
      leadFill(o.l, tl, 1.2, false);
    },
    blinds: function (op, o) {
      o.fx.style.zIndex = 3;
      var nsl = 12, h = '';
      for (var i = 0; i < nsl; i++) h += '<i class="fx-slat" style="top:' + (i / nsl * 100) + '%;height:' + (100 / nsl + .3) + '%;transform-origin:50% ' + (i % 2 ? '100%' : '0') + ';background:' + (i % 2 ? '#F6F8FC' : '#FF7A1A') + '"></i>';
      o.fx.innerHTML = h;
      var s = split(o.t, 'words,chars');
      var tl = gsap.timeline({ scrollTrigger: triggered(op) });
      tl.to($$('.fx-slat', op), { scaleY: 0, duration: .6, stagger: .045, ease: 'power3.inOut' }, 0)
        .from(o.k, { opacity: 0, x: -30, duration: .4 }, .5)
        .from(s.chars, { rotationX: -80, transformPerspective: 600, transformOrigin: '50% 100%', opacity: 0, duration: .7, stagger: .03, ease: 'back.out(1.6)' }, .55)
        .from(o.no, { yPercent: 40, opacity: 0, duration: 1 }, .6);
      leadFill(o.l, tl, 1.3, false);
    },
    type: function (op, o) {
      var s = split(o.t, 'words,chars');
      var caret = document.createElement('span'); caret.className = 'caret'; caret.setAttribute('aria-hidden', 'true'); o.t.appendChild(caret);
      gsap.set(s.chars, { opacity: 0 });
      var tl = gsap.timeline({ scrollTrigger: triggered(op) });
      tl.from(o.k, { opacity: 0, duration: .3 }, 0)
        .to(s.chars, { opacity: 1, duration: .01, stagger: .07, ease: 'none' }, .2)
        .from(o.no, { scale: .4, opacity: 0, duration: 1.2, ease: 'expo.out' }, .2);
      gsap.to(caret, { opacity: 0, repeat: -1, yoyo: true, duration: .45, ease: 'steps(1)' });
      leadFill(o.l, tl, '>-.2', false);
    },
    spot: function (op, o) {   // 막이 오르고 조명이 무대를 훑다 제목 위에 멎는다
      o.fx.innerHTML = '<div class="fx-spot"></div><div class="fx-boards"></div>';
      var sp = $('.fx-spot', op), s = split(o.t, 'words,chars');
      var tl = gsap.timeline({ scrollTrigger: pinned(op, 100) });
      tl.fromTo(sp, { '--sx': '-12%', '--sy': '8%', '--sr': '12%' }, { '--sx': '26%', '--sy': '48%', '--sr': '52%', duration: 1.1, ease: 'power2.inOut' }, 0)
        .from(o.no, { scale: .55, opacity: 0, transformOrigin: '100% 100%', duration: .9 }, .4);
      titleIn(op, [o.k], { opacity: 0, y: 20, duration: .5, ease: 'power2.out' });
      titleIn(op, s.chars, { opacity: .05, y: 26, duration: .6, stagger: .025, ease: 'power2.out', delay: .2 });
      leadFill(o.l, tl, 1.1, true);
    },
    mosaic: function (op, o) {
      var img = $('.df-hero-bg', op);
      var fx = document.createElement('div'); fx.className = 'op-fx'; fx.setAttribute('aria-hidden', 'true');
      img.insertAdjacentElement('afterend', fx);
      var shade = document.createElement('div'); shade.className = 'op-shade'; shade.setAttribute('aria-hidden', 'true'); fx.insertAdjacentElement('afterend', shade);
      var C = window.innerWidth < 760 ? 5 : 9, R = window.innerWidth < 760 ? 7 : 5, tiles = [];
      var build = function () {
        var w = op.offsetWidth, h = op.offsetHeight, iw = 850, ih = 637, sc = Math.max(w / iw, h / ih), bw = iw * sc, bh = ih * sc, ox = (w - bw) / 2, oy = (h - bh) / 2;
        var src = img.currentSrc || img.src, out = '';
        for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) {
          var l = c * w / C, t = r * h / R;
          out += '<i class="fx-tile" style="left:' + l + 'px;top:' + t + 'px;width:' + (w / C + 1) + 'px;height:' + (h / R + 1) + 'px;background-image:url(' + src + ');--bw:' + bw + 'px;--bh:' + bh + 'px;background-position:' + (ox - l) + 'px ' + (oy - t) + 'px;opacity:.34"></i>';
        }
        fx.innerHTML = out; tiles = $$('.fx-tile', fx);
      };
      img.loading = 'eager'; build(); img.style.opacity = 0;
      titleIn(op, o.t, { filter: 'blur(14px)', opacity: 0, scale: 1.06, duration: 1.1, ease: 'expo.out' }, 'top 65%');
      var tl = gsap.timeline({ scrollTrigger: window.innerWidth < 760 ? triggered(op) : pinned(op, 80) });
      tl.from(tiles, { x: function () { return rnd(-420, 420); }, y: function () { return rnd(-320, 320); }, rotation: function () { return rnd(-120, 120); }, scale: function () { return rnd(.1, .6); }, opacity: 0, duration: .9, stagger: { each: .012, from: 'random' }, ease: 'power3.out' }, 0)
        .from('.df-seal', { scale: 0, duration: .8, ease: 'back.out(1.5)' }, .5)
        .from($$('.df-stats > div', op), { y: 40, opacity: 0, duration: .5, stagger: .06 }, .7);
      leadFill(o.l, tl, .8, window.innerWidth >= 760);
    }
  };
  $$('.op').forEach(function (op) {
    var o = { t: $('.op-t', op), l: $('.op-l', op), no: $('.op-no', op) || $('.chap .no', op), k: $('.op-k', op) || $('.chap', op), fx: $('.op-fx', op), bg: $('.op-bg', op) };
    var f = V[op.getAttribute('data-tr')];
    if (f && o.t) { try { f(op, o); } catch (err) { console.warn('op', err); } }
  });

  // 발간사: 줄마다 가려진 틈에서 솟는다
  $$('.letter > .wrap > .lead').forEach(function (el, i) {
    gsap.from(el, { y: 26, opacity: 0, duration: 1, ease: 'power2.out', delay: .3 + i * .15, clearProps: 'opacity,transform', scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
  });
  $$('.letter .sec-title').forEach(function (el, i) {
    var s = split(el, 'lines', { mask: 'lines' });
    gsap.from(s.lines, { yPercent: 105, duration: 1, stagger: .1, ease: 'expo.out', delay: i * .15, scrollTrigger: { trigger: el, start: 'top 85%', once: true }, onComplete: function () { s.revert(); } });
  });
  gsap.from('.letter .kicker', { letterSpacing: '1em', opacity: 0, duration: 1.2, scrollTrigger: { trigger: '.letter', start: 'top 80%', once: true } });

  /* ───── 5. 본문 그림: 판이 일어서고 장막이 걷힌다 ───── */
  var skipImg = '.hero, .op, .intro, .hs, .header, .footer, .qr-link, .mobile-qr, .zoom, .df-hero, .lsm, .scn, .cin, .book3d, .mf, .stk, .yr, .nws, section.nm, .qk';
  var imgs = $$('main img').filter(function (im) {
    if (im.closest(skipImg)) return false;
    if (/logo|qr|icon/i.test(im.getAttribute('src') || '')) return false;
    var w = +(im.getAttribute('width') || 0);
    return !(w && w < 140);
  });
  // 앞부분(표지 악보·작품 판)과 같은 말씨: 그림 판은 누워 있다가 스크롤을 따라 일어서고, 그림은 장막이 걷히듯 열린다.
  // 그림 자체의 크기는 건드리지 않는다(넓은 그림의 시차 확대와 부딪히지 않게).
  var IV = ['rise', 'wipeL', 'inset', 'wipeR', 'circle', 'diamond'];
  imgs.forEach(function (im, i) {
    var v = IV[i % IV.length], host = im.parentElement, st = { trigger: host, start: 'top 88%', once: true };
    var wide = im.closest('.fig.wide');
    if (wide) {
      gsap.fromTo(im, { yPercent: -6, scale: 1.14 }, { yPercent: 6, scale: 1.14, ease: 'none', scrollTrigger: { trigger: host, start: 'top bottom', end: 'bottom top', scrub: true } });
    }
    if (!host.closest('.works, .gal-thumbs, .lsm, .qh')) {
      host.__stand = 1;
      // 화면 그림에도 글자가 많아, 눕혔다 세우지 않고 아래에서 떠오르기만 한다
      gsap.fromTo(host, { y: wide ? 40 : 64 },
        { y: 0, ease: 'none', scrollTrigger: { trigger: host, start: 'top bottom', end: 'clamp(top 58%)', scrub: .7 } });
    }
    var clip = function (a, b, d, e) { gsap.fromTo(im, { clipPath: a }, { clipPath: b, duration: d, ease: e, clearProps: 'clipPath', scrollTrigger: st }); };
    if (v === 'rise') { clip('polygon(0% 100%, 100% 100%, 100% 100%, 0% 100%)', 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)', 1.2, 'power4.inOut'); return; }
    if (v === 'wipeL') { clip('inset(0% 100% 0% 0%)', 'inset(0% 0% 0% 0%)', 1.25, 'expo.inOut'); return; }
    if (v === 'wipeR') { clip('inset(0% 0% 0% 100%)', 'inset(0% 0% 0% 0%)', 1.25, 'expo.inOut'); return; }
    if (v === 'inset') { clip('inset(45% 45% 45% 45%)', 'inset(0% 0% 0% 0%)', 1.15, 'expo.inOut'); return; }
    if (v === 'circle') { clip('circle(0% at 50% 50%)', 'circle(75% at 50% 50%)', 1.3, 'power3.inOut'); return; }
    if (v === 'diamond') { clip('polygon(50% 50%, 50% 50%, 50% 50%, 50% 50%)', 'polygon(50% -60%, 160% 50%, 50% 160%, -60% 50%)', 1.3, 'power3.inOut'); return; }
  });

  /* ───── 6. 소제목: 통째로 입체 등장(글자를 쪼개지 않아 붙여 둔 끝 글자가 벌어지지 않는다) ───── */
  var HV = [
    { y: 26 },                 // 아래에서 떠오른다
    { x: -48 },                // 왼쪽에서 미끄러져 든다(기울지 않는다)
    { y: 14, scale: .97 }      // 살짝 작게 있다가 제자리로
  ];
  $$('main h3, main h4.df-title, .df-head h3, .a3s .a3-ss, .a3s .a3-sh').filter(function (h) { return !h.closest('.op, .hero, .zoom, .stk, .scn, .cin, .nws, .yr, .walls'); }).forEach(function (h, i) {
    if (h.__sp) return; h.__sp = 1;
    var v = HV[i % HV.length], st = { trigger: h, start: 'top 88%', once: true };
    var from = { opacity: 0, duration: 1.05, ease: 'expo.out', clearProps: 'transform,opacity', scrollTrigger: st };
    for (var k in v) from[k] = v[k];
    from3d(h, from);
  });

  /* ───── 7. 묶음: 카드가 입체로 뒤집히며 놓인다(소식 카드·한 해 연대표와 같은 말씨) ───── */
  var BV = [
    { y: 50 },                                                           // 아래에서 떠오른다
    { x: -40 },                                                          // 왼쪽에서 들어온다
    { z: -320, scale: .82, y: 30, transformPerspective: 900 },           // 깊은 곳에서 날아온다(기울지 않는다)
    { y: -36 },                                                          // 위에서 내려온다
    { x: function (k) { return k % 2 ? 90 : -90; } }                     // 양옆에서 모여든다
  ];
  var skipBox = '.hero, .op, .intro, .header, .zoom, .hs, .tp, .rv-eq, table, .btns, .a3-tl, .df-fb, .tl, .deck, .works, .lsm, .scn, .cin, .mf, .stk, .yr, .nws, section.nm, .qk, .pdf-box, .nx, .lnb, .walls, .why, .gmc, .kdot, .fair, .lessons';   // 뒤의 묶음들은 deep.js가 저마다의 장면으로 움직인다
  var boxes = [];
  $$('main .wrap *, footer .wrap *').forEach(function (el) {
    if (el.children.length < 3 || el.closest(skipBox)) return;
    if (/^(P|SPAN|B|A|BUTTON|H\d|TR|TBODY|THEAD|SUMMARY|SELECT|svg|DT|DD|SMALL|EM|I|LABEL|FIGCAPTION)$/i.test(el.tagName)) return;
    for (var q = 0; q < boxes.length; q++) if (boxes[q].contains(el)) return;
    if (el.querySelector('.hs, .cards, .works, .op, .df-album')) return;
    var d = getComputedStyle(el).display;
    if (d.indexOf('grid') < 0 && d.indexOf('flex') < 0 && !/^(UL|OL)$/.test(el.tagName)) return;
    boxes.push(el);
  });
  boxes.forEach(function (b, i) {
    var kids = Array.prototype.slice.call(b.children).filter(function (k) { return k.tagName !== 'SCRIPT' && k.tagName !== 'BR'; });
    if (kids.length < 3) return;
    kids = kids.filter(function (k) { return !k.__stand; });   // 스스로 일어서는 그림 판은 따로 움직인다
    if (!kids.length) return;
    var from = { opacity: 0 }, base = BV[i % BV.length]; for (var k in base) from[k] = base[k];
    from.duration = 1.05; from.ease = 'expo.out'; from.stagger = i % 3 === 2 ? { each: Math.min(.09, 1 / kids.length), from: 'center' } : Math.min(.09, 1 / kids.length);
    from.scrollTrigger = { trigger: b, start: 'top 86%', once: true }; from.clearProps = 'transform,opacity,transition';
    gsap.set(kids, { transition: 'none' });   // 손을 대면 움직이는 카드의 CSS 전환이 등장 동작을 끌지 않게
    from3d(kids, from);
  });

  // 표: 줄마다 위 모서리를 축으로 접혀 내려온다(짝수 줄은 반대쪽에서 비껴 든다)
  $$('main table').forEach(function (t) {
    var rows = $$('tbody tr', t); if (!rows.length) rows = $$('tr', t);
    from3d(rows, { rotationX: -72, x: function (k) { return k % 2 ? 26 : -26; }, transformOrigin: '50% 0%', transformPerspective: 900, opacity: 0, duration: .8, ease: 'back.out(1.3)',
      stagger: Math.min(.07, .9 / rows.length), clearProps: 'transform,opacity', scrollTrigger: { trigger: t, start: 'top 88%', once: true } });
  });

  // 본문 리드: 통째로 기울어 있다가 일어선다(줄로 쪼개면 끝 글자 묶음 앞이 벌어졌다가 되돌아가며 글이 흔들린다)
  $$('main .wrap > .lead, main .wrap .df-head > p, main .wrap > .read').forEach(function (p) {
    if (p.closest('.op')) return;
    from3d(p, { y: 40, rotationX: -24, transformOrigin: '50% 100%', transformPerspective: 900, opacity: 0, duration: 1.1, ease: 'expo.out', clearProps: 'opacity,transform', scrollTrigger: { trigger: p, start: 'top 88%', once: true } });
  });

  // 큰 인용·핵심 질문 띠: 무대 바닥에서 몸을 세우며 다가온다
  $$('main .pull, main .a3-kq').forEach(function (el) {
    from3d(el, { rotationX: -62, y: 50, scale: .92, transformOrigin: '50% 100%', transformPerspective: 1100, opacity: 0, duration: 1.25, ease: 'expo.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: el, start: 'top 86%', once: true } });
    var bar = $('.a3-bar', el);
    if (bar) gsap.from(bar, { scaleY: 0, transformOrigin: '50% 0%', duration: .9, delay: .35, ease: 'expo.inOut', clearProps: 'transform', scrollTrigger: { trigger: el, start: 'top 86%', once: true } });
  });

  /* ───── 8. 숫자는 세면서 ───── */
  $$('.nums b, .df-stats dd').forEach(function (el) {
    var tn = null, w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), x;
    while ((x = w.nextNode())) if (/\d/.test(x.nodeValue)) { tn = x; break; }
    if (!tn) return;
    var m = tn.nodeValue.match(/(\d+)/), end = +m[1], obj = { v: 0 }, pre = tn.nodeValue.slice(0, m.index), post = tn.nodeValue.slice(m.index + m[1].length);
    tn.nodeValue = pre + '0' + post;
    gsap.to(obj, { v: end, duration: 1.6, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true },
      onUpdate: function () { tn.nodeValue = pre + Math.round(obj.v) + post; } });
  });

  /* ───── 9. 앨범: 사진이 감긴 3D 나선 ───── */
  (function () {
    var hs = $('.hs'), al = hs && $('.df-album', hs); if (!al) return;
    var figs = $$('figure', al), N = figs.length, mob = window.innerWidth < 760;
    var FW = mob ? 150 : 240, FH = mob ? 110 : 172, R = mob ? 230 : 470, STEP = 24, DY = mob ? 46 : 64;
    hs.classList.add('helix-on'); al.classList.add('helix');
    figs.forEach(function (f, i) {
      f.style.width = FW + 'px'; f.style.height = FH + 'px';
      f.style.transform = 'translate(-50%,-50%) translateY(' + (i * DY) + 'px) rotateY(' + (i * STEP) + 'deg) translateZ(' + R + 'px)';
    });
    var st = { r: 0 };
    var paint = function () {
      figs.forEach(function (f, i) {
        var a = ((i * STEP + st.r) % 360 + 540) % 360 - 180, c = Math.cos(a * Math.PI / 180);
        f.style.opacity = c > 0 ? (0.22 + 0.78 * Math.pow(c, 3)).toFixed(3) : '0.1';
        f.style.pointerEvents = Math.abs(a) < 30 ? 'auto' : 'none';
        f.classList.toggle('front', Math.abs(a) < STEP / 2);
      });
    };
    paint();
    gsap.timeline({ scrollTrigger: { trigger: hs, start: function () { return 'top ' + hh(); }, end: '+=' + (N * (mob ? 22 : 16)) + '%', pin: true, scrub: .8, anticipatePin: 1 } })
      .to(st, { r: -(N - 1) * STEP, duration: 1, ease: 'none', onUpdate: function () { gsap.set(al, { rotationY: st.r, y: st.r / STEP * DY }); paint(); } }, 0)
      .fromTo(al, { rotationX: 14 }, { rotationX: -6, duration: 1, ease: 'none' }, 0);
  })();

  /* ───── 9-3. 작품: 책상에서 일어서는 판 ───── */
  $$('.works .work').forEach(function (w, i) {
    gsap.fromTo(w, { y: 60, opacity: .15 },
      { y: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: w, start: 'top bottom', end: 'top 50%', scrub: .6 } });
  });

  /* ───── 9-5. 손끝을 따라 기우는 카드 ───── */
  if (false && matchMedia('(hover: hover) and (pointer: fine)').matches) {   // 손끝 따라 카드(글자)가 기우는 효과는 쓰지 않는다
    $$('.work, .df-crew li, .df-tr6 li, .df-phil li, .df-ev3 article, .df-pt6 li, .relic, .df-guide > div, .a3-card, .card, .walls article, .why li, .gmc li, .a3-flow > .a3-c, .a3-ck > div, .we-goals > div, .we-two > div').forEach(function (el) {
      if (el.closest('.deck')) return;
      gsap.set(el, { transformPerspective: 900 });
      var rx = gsap.quickTo(el, 'rotationX', { duration: .5, ease: 'power3' }), ry = gsap.quickTo(el, 'rotationY', { duration: .5, ease: 'power3' });
      el.addEventListener('pointerenter', function () { gsap.set(el, { transformPerspective: 900 }); });   // 등장 동작이 지운 원근을 다시 건다
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        var k = Math.min(1, 420 / Math.max(r.width, r.height));
        rx(-y * 14 * k); ry(x * 18 * k);
      });
      el.addEventListener('pointerleave', function () { rx(0); ry(0); });
    });
  }

  /* ───── 10. 흐르는 띠: 스크롤 방향과 속도를 따라 ───── */
  $$('.mq-row').forEach(function (r, i) {
    r.innerHTML += r.innerHTML;
    var tw = gsap.fromTo(r, { xPercent: i % 2 ? -50 : 0 }, { xPercent: i % 2 ? 0 : -50, duration: 38, ease: 'none', repeat: -1 });
    tw.totalTime(38 * 400);
    ScrollTrigger.create({ trigger: r.parentNode, start: 'top bottom', end: 'bottom top', onUpdate: function (self) {
      tw.reversed(self.direction < 0);
      gsap.to(tw, { timeScale: 1 + Math.min(6, Math.abs(self.getVelocity()) / 400), duration: .4, overwrite: true });
    } });
    // 띠는 옆으로만 흐른다(눕히거나 기울이는 효과는 글자가 비스듬히 일그러져 보여 뺐다)
  });

  /* ───── 11. 접힌 내용은 펼칠 때 부드럽게 ───── */
  $$('details').forEach(function (d) {
    d.addEventListener('toggle', function () {
      // 펼치고 접는 그 순간 높이가 바로 정해지게 하고(높이를 늘리는 효과는 쓰지 않는다), 곧바로 아래 장면들의 시작 위치를 다시 잰다.
      // 높이를 서서히 늘리면 그동안 다음 장 첫 화면이 예전 위치에서 고정되어, 휴대폰에서 빠르게 쓸어 내리면 펼친 본문과 겹친다.
      ScrollTrigger.refresh();
      if (!d.open) return;
      var kids = Array.prototype.slice.call(d.children).filter(function (k) { return k.tagName !== 'SUMMARY'; });
      gsap.from(kids, { opacity: 0, y: -10, duration: .45, ease: 'power2.out', clearProps: 'opacity,transform' });
      // 펼친 안쪽 덩어리들이 위에서부터 한 장씩 접혀 내려온다
      var inner = kids.length === 1 && kids[0].children.length > 1 ? Array.prototype.slice.call(kids[0].children, 0, 14) : kids;
      from3d(inner, { rotationX: -55, y: -22, transformOrigin: '50% 0%', transformPerspective: 900, opacity: 0, duration: .85, stagger: .055, delay: .05, ease: 'expo.out', clearProps: 'transform,opacity' });
    });
  });

  /* ───── 12. 바닥글 워드마크: 스크롤로 늘었다 줄었다 ───── */
  var fwm = $('.footer .wm');
  if (fwm) gsap.fromTo(fwm, { fontVariationSettings: "'wdth' 62", letterSpacing: '-.02em' }, { fontVariationSettings: "'wdth' 125", letterSpacing: '.02em', ease: 'none',
    scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });

  /* ───── 13. 커서 ───── */
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var cur = document.createElement('div'); cur.className = 'cur'; cur.innerHTML = '<span></span>'; cur.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cur);
    var qx = gsap.quickTo(cur, 'x', { duration: .35, ease: 'power3' }), qy = gsap.quickTo(cur, 'y', { duration: .35, ease: 'power3' });
    var lab = cur.firstChild;
    window.addEventListener('pointermove', function (e) {
      qx(e.clientX); qy(e.clientY);
      var t = e.target.closest ? e.target.closest('[data-zoom], .yt, a, button, summary') : null;
      var big = t && (t.hasAttribute('data-zoom') || t.classList.contains('yt'));
      cur.classList.toggle('big', !!big);
      cur.classList.toggle('link', !!t && !big);
      if (big) lab.textContent = t.classList.contains('yt') ? '재생' : '크게';
    }, { passive: true });
    document.addEventListener('pointerleave', function () { gsap.to(cur, { opacity: 0, duration: .2 }); });
    document.addEventListener('pointerenter', function () { gsap.to(cur, { opacity: 1, duration: .2 }); });
  }

  // 고정 장면(카드 덱·앨범 나선)은 뒤늦게 만들어지므로, 위에서 아래 순서로 다시 줄 세운 뒤 위치를 잰다.
  // 이 정렬이 없으면 02장 아래의 장 오프너가 두세 화면 일찍 멈춰 앞 내용을 가린다.
  ScrollTrigger.sort(); ScrollTrigger.refresh();
  window.addEventListener('load', function () { ScrollTrigger.sort(); ScrollTrigger.refresh(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });

  /* ───── 피아노롤 ───── */
  function drawRoll(cv, still) {
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = 1, lanes = 30, notes = [], rip = [], last = 0, on = true, my = 0, off = 0;
    var scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26];
    var walk = 5, nextX = 0;
    var size = function () {
      var r = cv.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    var unit = function () { return Math.max(26, W / 26); };
    var spawn = function (x) {
      walk = clamp(walk + [-2, -1, -1, 0, 1, 1, 2][(Math.random() * 7) | 0], 0, scale.length - 1);
      var lane = lanes - 3 - scale[walk];
      var beats = [1, 1, .5, .5, 2, 1.5][(Math.random() * 6) | 0];
      notes.push({ lane: lane, x: x, w: beats * unit() - 4, hit: false });
      if (Math.random() < .28) notes.push({ lane: clamp(lane + (Math.random() < .5 ? 4 : 7), 0, lanes - 1), x: x, w: beats * unit() - 4, hit: false, ch: 1 });
      return x + beats * unit();
    };
    var fill = function () { while (nextX < W + 200) nextX = spawn(nextX); };
    var rr = function (x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
    var frame = function (t) {
      if (window.__hero3d) return;
      var dt = last ? Math.min(.05, (t - last) / 1000) : .016; last = t;
      var lh = H / lanes, ph = W * .66, sp = (W / 13) * (1 + Math.min(4, Math.abs(vel) / 18));
      vel *= .92;
      ctx.clearRect(0, 0, W, H);
      var oy = my * .04;
      // 칸
      for (var i = 0; i <= lanes; i++) {
        ctx.fillStyle = (lanes - i) % 12 === 0 ? 'rgba(143,178,255,.10)' : 'rgba(143,178,255,.045)';
        ctx.fillRect(0, i * lh + oy, W, 1);
      }
      off = (off + sp * dt) % (unit() * 4);
      for (var bx = -off; bx < W; bx += unit()) {
        var bar = Math.round((bx + off) / unit()) % 4 === 0;
        ctx.fillStyle = bar ? 'rgba(143,178,255,.10)' : 'rgba(143,178,255,.04)';
        ctx.fillRect(bx, 0, 1, H);
      }
      // 음표
      for (var k = notes.length - 1; k >= 0; k--) {
        var n = notes[k]; n.x -= sp * dt;
        if (n.x + n.w < -20) { notes.splice(k, 1); continue; }
        var y = n.lane * lh + lh * .16 + oy, h = lh * .68, playing = n.x <= ph && n.x + n.w >= ph;
        if (playing && !n.hit) { n.hit = true; rip.push({ x: ph, y: y + h / 2, r: 4, a: .9 }); }
        if (playing) { ctx.shadowColor = 'rgba(255,122,26,.9)'; ctx.shadowBlur = 18; ctx.fillStyle = '#FF7A1A'; }
        else if (n.x + n.w < ph) { ctx.shadowBlur = 0; ctx.fillStyle = n.ch ? 'rgba(143,178,255,.32)' : 'rgba(143,178,255,.55)'; }
        else { ctx.shadowBlur = 0; ctx.fillStyle = n.ch ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.24)'; }
        rr(n.x, y, Math.max(4, n.w), h, Math.min(5, h / 2)); ctx.fill();
      }
      ctx.shadowBlur = 0;
      nextX -= sp * dt; fill();
      // 재생 헤드
      var g = ctx.createLinearGradient(ph - 40, 0, ph + 2, 0);
      g.addColorStop(0, 'rgba(255,122,26,0)'); g.addColorStop(1, 'rgba(255,122,26,.18)');
      ctx.fillStyle = g; ctx.fillRect(ph - 40, 0, 42, H);
      ctx.fillStyle = '#FF7A1A'; ctx.fillRect(ph - 1, 0, 2, H);
      for (var q = rip.length - 1; q >= 0; q--) {
        var p = rip[q]; p.r += 70 * dt; p.a -= 1.3 * dt;
        if (p.a <= 0) { rip.splice(q, 1); continue; }
        ctx.strokeStyle = 'rgba(255,122,26,' + p.a.toFixed(3) + ')'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
      }
      if (on && !still) requestAnimationFrame(frame);
    };
    size(); nextX = 0; fill();
    if (still) { frame(16); return; }
    window.addEventListener('resize', function () { size(); fill(); });
    cv.parentNode.addEventListener('pointermove', function (e) { var r = cv.getBoundingClientRect(); my = (e.clientY - r.top - r.height / 2); }, { passive: true });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) {
      es.forEach(function (e) { var was = on; on = e.isIntersecting; if (on && !was) { last = 0; requestAnimationFrame(frame); } });
    }).observe(cv);
    requestAnimationFrame(frame);
  }

  /* ───── 부드러운 판: '동작 줄이기'가 켜진 기기 ─────
     미끄러지거나 기울거나 확대되는 움직임은 빼고, 서서히 나타나고 사라지는 것만 남긴다.
     장으로 건너뛸 때는 남색 막이 장 번호와 제목을 띄운 채 서서히 덮였다 걷힌다. */
  function soft() {
    var sx = document.createElement('div'); sx.className = 'sx sx-soft'; sx.setAttribute('aria-hidden', 'true');
    sx.innerHTML = '<div class="sx-c"><b class="sx-n"></b><p class="sx-t"></p><span class="sx-l"><span></span></span></div>';
    document.body.appendChild(sx);
    var busy = false;
    var landY = function (sec, dest) {
      var lb = dest && dest !== sec ? $('.lnb', sec) : null, t = dest || sec;
      return t.getBoundingClientRect().top + window.scrollY - hh() + 1 - (lb ? lb.offsetHeight + 16 : 0);
    };
    window.__screenTo = function (sec, dest) {
      if (busy) return; busy = true;
      var no = $('.op-k b', sec) || $('.chap .no', sec), tt = $('.op-t', sec);
      $('.sx-n', sx).textContent = no ? no.textContent : '';
      var cl = tt ? tt.cloneNode(true) : null;
      if (cl) { $$('br', cl).forEach(function (br) { br.replaceWith(' '); }); }
      $('.sx-t', sx).textContent = cl ? cl.textContent.replace(/\s+/g, ' ').trim() : '';
      sx.classList.add('on');
      requestAnimationFrame(function () { sx.classList.add('show'); });
      setTimeout(function () {
        window.scrollTo(0, landY(sec, dest));
        setTimeout(function () {
          sx.classList.remove('show');
          setTimeout(function () { sx.classList.remove('on'); busy = false; }, 500);
        }, 380);
      }, 460);
    };
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = a.getAttribute('href'), t = id.length > 1 ? $(id) : null;
      if (!t || !t.matches('section[data-nav]')) return;
      if (!(a.classList.contains('nx') || a.closest('#nav, .stk, .scn, .nws, .qk') || Math.abs(t.getBoundingClientRect().top) > window.innerHeight * 1.2)) return;
      e.preventDefault(); e.stopPropagation();
      window.__screenTo(t); history.replaceState(null, '', id);
    }, true);
    // 기기가 움직임 줄이기를 요청해 부드러운 판이 되었을 때, 한 번만 알리고 켤 수 있게 한다
    var dev = false, seen = null;
    try { dev = matchMedia('(prefers-reduced-motion: reduce)').matches; seen = localStorage.getItem('fs-motion') || localStorage.getItem('fs-motion-tip'); } catch (err) {}
    if (dev && !seen) setTimeout(function () {
      var tip = document.createElement('div'); tip.className = 'mtip'; tip.setAttribute('role', 'status');
      tip.innerHTML = '<p>이 기기는 <b>움직임 줄이기</b>가 켜져 있어 화면 효과를 줄여 보여 드립니다.</p><div><button type="button" class="mtip-on">움직임 효과 켜기</button><button type="button" class="mtip-no">이대로 보기</button></div>';
      document.body.appendChild(tip);
      requestAnimationFrame(function () { tip.classList.add('show'); });
      tip.addEventListener('click', function (e) {
        if (e.target.closest('.mtip-on')) { try { localStorage.setItem('fs-motion', 'on'); } catch (err) {} location.reload(); }
        else if (e.target.closest('.mtip-no')) { try { localStorage.setItem('fs-motion-tip', '1'); } catch (err) {} tip.classList.remove('show'); setTimeout(function () { tip.remove(); }, 450); }
      });
    }, 1800);
    // 장 첫 화면 제목과 소개글은 화면에 들어올 때 서서히 나타난다
    if ('IntersectionObserver' in window) {
      html.classList.add('rm-io');
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
      }, { rootMargin: '0px 0px -12% 0px' });
      $$('.op, .df-hero').forEach(function (op) { io.observe(op); });
    }
  }
})();
