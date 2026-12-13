/* FUTURE SOUND · 입체 장면 (2026-12-10 3차) */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var M = document.documentElement.classList.contains('m') && window.gsap;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var hh = function () { var h = $('.header'); return h ? h.offsetHeight : 60; };
  if (!M) return;
  var ST = window.ScrollTrigger;

  /* ───── 1. 장면 고리: 여덟 장면이 원으로 둘러서 돈다 ───── */
  (function () {
    var sec = $('#scenes'); if (!sec) return;
    var stage = $('.scn-stage', sec), world = $('.scn-world', sec), ring = $('.scn-ring', sec), cards = $$('.scn-card', sec);
    var n = cards.length, step = 360 / n, cur = 0, rot = { y: 0 }, R = 0;
    var bar = $('.scn-bar i', sec), cnt = $('.scn-count b', sec), playBtn = $('.scn-play', sec);
    var layout = function () {
      var cw = Math.min(560, Math.max(250, window.innerWidth * (window.innerWidth < 760 ? .72 : .4)));
      sec.style.setProperty('--cw', cw + 'px');
      R = Math.round((cw / 2) / Math.tan(Math.PI / n) * 1.12);
      cards.forEach(function (c, i) { c.style.transform = 'rotateY(' + (i * step) + 'deg) translateZ(' + R + 'px)'; });
      gsap.set(ring, { z: -R, rotationY: rot.y });
    };
    layout(); window.addEventListener('resize', layout);
    var mark = function () {
      var k = ((cur % n) + n) % n;
      cards.forEach(function (c, i) { c.classList.toggle('on', i === k); c.setAttribute('aria-hidden', i === k ? 'false' : 'true'); c.tabIndex = i === k ? 0 : -1; });
      if (cnt) cnt.textContent = String(k + 1).padStart(2, '0');
    };
    var go = function (i, d) {
      cur = i; rot.y = -cur * step; mark();
      gsap.to(ring, { rotationY: rot.y, duration: d == null ? 1.2 : d, ease: 'power3.inOut', overwrite: true });
      gsap.fromTo(world, { rotationX: 0 }, { keyframes: [{ rotationX: -5, y: 10, duration: .5 }, { rotationX: 0, y: 0, duration: .7 }], ease: 'sine.inOut', overwrite: 'auto' });
      restart();
    };
    // 자동 넘김
    var auto = true, timer = null, prog = null, DUR = 5.2;
    var restart = function () {
      if (prog) prog.kill();
      gsap.set(bar, { scaleX: 0 });
      if (!auto) return;
      prog = gsap.to(bar, { scaleX: 1, duration: DUR, ease: 'none', onComplete: function () { go(cur + 1); } });
    };
    var hold = function (h) { if (prog) { if (h) prog.pause(); else if (auto) prog.resume(); } };
    $('.scn-next', sec).addEventListener('click', function () { go(cur + 1); });
    $('.scn-prev', sec).addEventListener('click', function () { go(cur - 1); });
    playBtn.addEventListener('click', function () {
      auto = !auto; playBtn.textContent = auto ? '❚❚' : '▶'; playBtn.setAttribute('aria-label', auto ? '자동 넘김 멈추기' : '자동 넘김 시작');
      restart();
    });
    stage.addEventListener('pointerenter', function () { hold(true); });
    stage.addEventListener('pointerleave', function () { hold(false); });
    sec.addEventListener('focusin', function () { hold(true); });
    sec.addEventListener('focusout', function () { hold(false); });
    sec.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { go(cur + 1); e.preventDefault(); } if (e.key === 'ArrowLeft') { go(cur - 1); e.preventDefault(); } });
    // 끌어서 돌리기
    var down = false, sx = 0, sr = 0, moved = 0, lastX = 0, v = 0, lt = 0;
    stage.addEventListener('pointerdown', function (e) {
      down = true; moved = 0; sx = lastX = e.clientX; sr = gsap.getProperty(ring, 'rotationY'); lt = performance.now(); v = 0;
      stage.classList.add('drag'); hold(true); gsap.killTweensOf(ring);
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - sx; moved = Math.max(moved, Math.abs(dx));
      var now = performance.now(); v = (e.clientX - lastX) / Math.max(1, now - lt); lastX = e.clientX; lt = now;
      gsap.set(ring, { rotationY: sr + dx * (180 / Math.max(320, stage.offsetWidth)) * 1.4 });
    });
    window.addEventListener('pointerup', function () {
      if (!down) return; down = false; stage.classList.remove('drag');
      if (moved < 6) { hold(false); return; }
      var r = gsap.getProperty(ring, 'rotationY') + v * 260;
      go(Math.round(-r / step), .9);
    });
    cards.forEach(function (c, i) {
      c.addEventListener('click', function (e) {
        if (moved > 6) { e.preventDefault(); return; }
        var k = ((cur % n) + n) % n;
        if (i !== k) { e.preventDefault(); var d = ((i - k + n + n / 2) % n) - n / 2; go(cur + d); }
      });
    });
    // 살아 숨 쉬는 무대: 가만히 있어도 흔들리고, 손끝을 따라 기운다
    gsap.to(world, { y: -8, duration: 3.6, ease: 'sine.inOut', repeat: -1, yoyo: true });
    if (fine) {
      var qx = gsap.quickTo(stage, 'rotationX', { duration: .8, ease: 'power3' }), qy = gsap.quickTo(stage, 'rotationY', { duration: .8, ease: 'power3' });
      gsap.set(stage, { transformPerspective: 2200 });
      sec.addEventListener('pointermove', function (e) {
        if (down) return;
        var r = sec.getBoundingClientRect();
        qx(((e.clientY - r.top) / r.height - .5) * -8); qy(((e.clientX - r.left) / r.width - .5) * 10);
      });
      sec.addEventListener('pointerleave', function () { qx(0); qy(0); });
    }
    // 들어올 때: 멀리서 한 바퀴 돌며 날아온다
    mark();
    gsap.set(ring, { rotationY: 180 });
    var started = false;
    var start = function () {
      if (started) return; started = true;
      gsap.fromTo(world, { z: -1400, rotationX: 28, opacity: 0 }, { z: 0, rotationX: 0, opacity: 1, duration: 1.8, ease: 'expo.out' });
      gsap.to(ring, { rotationY: 0, duration: 2.2, ease: 'expo.out', onComplete: restart });
      gsap.from($$('.scn-head > *', sec), { y: 40, opacity: 0, duration: .9, stagger: .12, ease: 'power3.out' });
    };
    if (ST) ST.create({ trigger: sec, start: 'top 75%', once: true, onEnter: start });
    else start();
    // 화면 밖이면 자동 넘김 쉬기
    new IntersectionObserver(function (es) { es.forEach(function (e) { hold(!e.isIntersecting); }); }).observe(sec);
  })();

  /* ───── 2. 영상 스크린: 비스듬히 떠 있다가 날아와 화면을 채운다 ───── */
  (function () {
    var sec = $('#cinema'); if (!sec) return;
    var stage = $('.cin-stage', sec), scr = $('.cin-screen', sec), vid = $('.cin-video', sec), shade = $('.cin-shade', sec), copy = $('.cin-copy', sec);
    var size = function () {
      var W = stage.clientWidth, H = stage.clientHeight, w = Math.max(W, H * 16 / 9), h = w * 9 / 16;
      if (h < H) { h = H; w = h * 16 / 9; }
      sec.style.setProperty('--sw', Math.ceil(w) + 'px'); sec.style.setProperty('--sh', Math.ceil(h) + 'px');
      return Math.min(.62, (W * (W < 760 ? .9 : .56)) / w);
    };
    var s0 = size();
    window.addEventListener('resize', function () { s0 = size(); if (ST) ST.refresh(); });
    var idle = gsap.to(scr, { y: -14, duration: 2.8, ease: 'sine.inOut', repeat: -1, yoyo: true });
    var tl = gsap.timeline({ scrollTrigger: { trigger: sec, start: function () { return 'top ' + hh(); }, end: '+=140%', pin: true, scrub: .8, anticipatePin: 1,
      onUpdate: function (self) { if (self.progress > .05) idle.pause(); else idle.play(); } } });
    tl.fromTo(scr, { scale: function () { return s0; }, rotationY: -34, rotationX: 16, z: -280, x: function () { return stage.clientWidth < 760 ? 0 : stage.clientWidth * .12; }, y: function () { return stage.clientWidth < 760 ? -stage.clientHeight * .14 : -20; }, borderRadius: 18 },
      { scale: 1, rotationY: 0, rotationX: 0, z: 0, x: 0, y: 0, borderRadius: 0, duration: 1, ease: 'power2.inOut' }, 0)
      .to(shade, { opacity: 1, duration: .5 }, .55)
      .fromTo(copy, { x: 0 }, { x: 0, duration: 1 }, 0)
      .from($$('.cin-copy > *', sec), { y: 50, opacity: 0, stagger: .08, duration: .4 }, .55);
    // 화면 가까이 오면 소리 없이 영상 재생
    var on = false;
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting || on) return; on = true;
        var id = vid.getAttribute('data-yt');
        var f = document.createElement('iframe');
        f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&mute=1&loop=1&playlist=' + id + '&controls=0&playsinline=1&modestbranding=1&rel=0&disablekb=1&iv_load_policy=3';
        f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.title = '2차 공개수업 영상(소리 없음)'; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true');
        f.style.opacity = 0; f.addEventListener('load', function () { gsap.to(f, { opacity: 1, duration: 1.2, delay: 1.2 }); });
        vid.appendChild(f);
      });
    }, { rootMargin: '300px' }).observe(sec);
  })();

  /* ───── 3. 입체 장 제목: 빛을 따라 두께가 움직인다 ───── */
  (function () {
    var vis = new Set(), mx = .4, my = .5, t0 = performance.now();
    var titles = $$('.op .op-t');
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) vis.add(e.target); else vis.delete(e.target); }); });
    titles.forEach(function (t) { io.observe(t); });
    if (fine) window.addEventListener('pointermove', function (e) { mx = e.clientX / window.innerWidth; my = e.clientY / window.innerHeight; }, { passive: true });
    var shadow = function (dx, dy) {
      var s = [], c = ['var(--x1)', 'var(--x1)', 'var(--x2)', 'var(--x2)', 'var(--x3)', 'var(--x3)', 'var(--x4)', 'var(--x4)'];
      for (var i = 1; i <= 8; i++) s.push((dx * i).toFixed(2) + 'px ' + (dy * i).toFixed(2) + 'px 0 ' + c[i - 1]);
      s.push((dx * 14).toFixed(1) + 'px ' + (dy * 18).toFixed(1) + 'px 28px var(--xs)');
      return s.join(',');
    };
    gsap.ticker.add(function () {
      if (!vis.size) return;
      var t = (performance.now() - t0) / 1000;
      var lx = fine ? (mx - .5) : Math.sin(t * .6) * .45, ly = fine ? (my - .5) : Math.cos(t * .45) * .35;
      var k = window.innerWidth < 760 ? .55 : 1, dx = (-lx * 2.4 + .4) * k, dy = (-ly * 2.2 + .9) * k;
      vis.forEach(function (el) {
        el.style.setProperty('--ts', shadow(dx, dy));
      });
    });
  })();

  /* ───── 4. 입체 책: 천천히 돌고, 끌면 돌려 볼 수 있다 ───── */
  (function () {
    var box = $('.book3d'); if (!box) return;
    var bk = $('.bk', box);
    var spin = gsap.fromTo(bk, { rotationY: -38 }, { rotationY: 32, duration: 4.5, ease: 'sine.inOut', repeat: -1, yoyo: true });
    gsap.to(bk, { y: -8, duration: 2.2, ease: 'sine.inOut', repeat: -1, yoyo: true });
    if (ST) gsap.from(bk, { rotationY: 520, z: -400, scale: .5, duration: 2, ease: 'expo.out', scrollTrigger: { trigger: box, start: 'top 85%', once: true }, onStart: function () { spin.pause(); }, onComplete: function () { spin.restart(); } });
    var down = false, sx = 0, sr = 0;
    box.addEventListener('pointerdown', function (e) { down = true; sx = e.clientX; sr = gsap.getProperty(bk, 'rotationY'); spin.pause(); box.style.cursor = 'grabbing'; });
    window.addEventListener('pointermove', function (e) { if (down) gsap.set(bk, { rotationY: sr + (e.clientX - sx) * .8 }); });
    window.addEventListener('pointerup', function () { if (!down) return; down = false; box.style.cursor = ''; gsap.delayedCall(2.5, function () { if (!down) spin.restart(true); }); });
  })();
})();
