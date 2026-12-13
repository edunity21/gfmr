/* GFMR 소개 페이지 모션 — FUTURE SOUND 웹판의 GSAP·ScrollTrigger·SplitText·Lenis 구성을 따름 */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* 읽는 위치를 보여 주는 진행 막대 */
  var bar = $('.prog i');
  var prog = function () {
    var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? window.scrollY / max : 0) + ')';
  };
  window.addEventListener('scroll', prog, { passive: true });
  prog();

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !window.gsap || !window.ScrollTrigger) return;

  gsap.registerPlugin(ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(SplitText);
  gsap.defaults({ ease: 'power3.out', duration: 0.9 });
  var ST = function (el, start) { return { trigger: el, start: start || 'top 85%' }; };

  /* 부드러운 스크롤과 메뉴 이동 */
  if (window.Lenis) {
    var lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', function () { ScrollTrigger.update(); prog(); });
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = a.getAttribute('href');
      var t = id === '#top' ? 0 : $(id);
      if (t === null) return;
      e.preventDefault();
      var nav = $('.nav');
      var off = nav && getComputedStyle(nav).position === 'sticky' ? -nav.offsetHeight : 0;
      lenis.scrollTo(t, { offset: off, duration: 1.3 });
      history.replaceState(null, '', id);
    });
  }

  /* 첫 화면: 제목이 한 글자씩 올라오고 엠블럼이 돌며 들어옴 */
  var hero = $('.hero'), h1 = $('.hero h1'), fig = $('.hero figure'), emb = $('.hero figure img');
  var tl = gsap.timeline({ delay: 0.1 });
  if (window.SplitText && h1) {
    var sh = SplitText.create(h1, { type: 'lines,chars', mask: 'lines' });
    tl.from(sh.chars, { yPercent: 115, duration: 0.8, stagger: 0.028 }, 0.2);
  }
  tl.from('.hero .tag', { y: 16, opacity: 0, duration: 0.6 }, 0)
    .from('.hero .slogan', { y: 20, opacity: 0 }, '-=0.4')
    .from('.hero .cta a', { y: 16, opacity: 0, stagger: 0.1 }, '-=0.5')
    .from(emb, { scale: 0.55, rotation: -30, opacity: 0, duration: 1.6, ease: 'expo.out' }, 0.1);
  gsap.to(emb, { y: -14, duration: 3, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1.8 });
  if (fig && hero) {
    gsap.to(fig, { yPercent: 16, rotation: 6, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    if (window.matchMedia('(pointer: fine)').matches) {
      gsap.set(fig, { transformPerspective: 900 });
      var rx = gsap.quickTo(fig, 'rotationY', { duration: 0.8 }), ry = gsap.quickTo(fig, 'rotationX', { duration: 0.8 });
      hero.addEventListener('pointermove', function (e) {
        var r = hero.getBoundingClientRect();
        rx(((e.clientX - r.left) / r.width - 0.5) * 18);
        ry(-((e.clientY - r.top) / r.height - 0.5) * 12);
      });
      hero.addEventListener('pointerleave', function () { rx(0); ry(0); });
    }
  }

  /* 띠 글자: 스크롤 속도에 따라 빨라짐 */
  var mq = $('.mq-t');
  if (mq) {
    var anim = mq.getAnimations ? mq.getAnimations()[0] : null;
    if (anim) ScrollTrigger.create({ start: 0, end: 'max', onUpdate: function (s) {
      anim.playbackRate = 1 + Math.min(4, Math.abs(s.getVelocity()) / 600);
      clearTimeout(mq._t); mq._t = setTimeout(function () { anim.playbackRate = 1; }, 180);
    } });
  }

  /* 절 제목: 줄 단위로 가림막 아래에서 올라옴 */
  $$('section h2').forEach(function (h) {
    if (window.SplitText) {
      var s = SplitText.create(h, { type: 'lines', mask: 'lines' });
      gsap.from(s.lines, { yPercent: 105, duration: 1, stagger: 0.08, scrollTrigger: ST(h, 'top 88%') });
    } else gsap.from(h, { y: 30, opacity: 0, scrollTrigger: ST(h) });
  });
  $$('section .lead').forEach(function (p) { gsap.from(p, { y: 24, opacity: 0, scrollTrigger: ST(p, 'top 90%') }); });

  /* DFMR → GFMR: 2026 줄이 깔리고, 2027 글자판이 뒤집혀 내려옴 */
  var morph = $('.morph');
  if (morph) {
    gsap.set(morph, { perspective: 800 });
    var mt = gsap.timeline({ scrollTrigger: ST(morph, 'top 80%') });
    mt.from($$('.yr', morph), { opacity: 0, x: -12, stagger: 0.35, duration: 0.5 }, 0)
      .from($$('.lt:not(.hot):not(.new)', morph), { y: 30, opacity: 0, stagger: 0.08, duration: 0.6 }, 0)
      .from($$('.lt.hot, .lt.new', morph), { rotationX: -95, transformOrigin: '50% 0%', opacity: 0, stagger: 0.14, duration: 0.9, ease: 'back.out(1.6)' }, 0.55)
      .fromTo($$('.lt.hot', morph), { boxShadow: '0 0 0 0 rgba(224,169,59,.75)' }, { boxShadow: '0 0 0 16px rgba(224,169,59,0)', duration: 1, stagger: 0.14 }, '-=0.5')
      .from($$('.read > div', morph.parentNode), { y: 12, opacity: 0, stagger: 0.1, duration: 0.5 }, '-=0.6');
  }

  /* 2026 숫자: 0부터 세어 올라감 */
  var nums = $('.nums');
  if (nums) gsap.from($$('.num', nums), { y: 34, opacity: 0, stagger: 0.08, scrollTrigger: ST(nums) });
  $$('.num b').forEach(function (b) {
    var m = b.textContent.match(/^(\d+)(.*)$/);
    if (!m) return;
    var end = +m[1], suf = m[2], o = { v: 0 };
    b.textContent = '0' + suf;
    gsap.to(o, { v: end, duration: 1.8, ease: 'power2.out', scrollTrigger: ST(b, 'top 92%'),
      onUpdate: function () { b.textContent = Math.round(o.v) + suf; } });
  });

  /* 일정: 선이 그어지며 점이 차례로 켜짐 */
  var tli = $('.tl');
  if (tli) {
    var tt = gsap.timeline({ scrollTrigger: ST(tli, 'top 88%') });
    tt.fromTo(tli, { '--p': 0 }, { '--p': 1, duration: 1.6, ease: 'power2.inOut' }, 0)
      .from($$('li', tli), { opacity: 0, y: 14, stagger: 0.18, duration: 0.5 }, 0.1);
  }
  gsap.from('.book img', { rotationY: -40, x: 50, opacity: 0, duration: 1.3, scrollTrigger: ST('.book') });
  gsap.from('.plat a', { scale: 0.8, opacity: 0, stagger: 0.06, duration: 0.45, ease: 'back.out(2)', scrollTrigger: ST('.plat', 'top 94%') });

  /* 달라지는 점: 2026이 들어오고, 화살표를 지나 2027이 켜짐 */
  $$('.cmp .row:not(.hd)').forEach(function (r) {
    var t = gsap.timeline({ scrollTrigger: ST(r, 'top 90%') });
    t.from(r, { x: -40, opacity: 0, duration: 0.6 })
      .from($('.ar', r), { x: -24, opacity: 0, duration: 0.4, ease: 'power2.in' }, '-=0.15')
      .from($('.now', r), { x: 24, opacity: 0, color: '#E0A93B', duration: 0.6 }, '-=0.05');
  });

  /* 심벌: 가운데서 열리며 엠블럼이 돌아 들어옴 */
  var fg = $('.fig');
  if (fg) {
    gsap.from(fg, { clipPath: 'inset(50% 50% 50% 50% round 24px)', duration: 1.3, ease: 'expo.out', scrollTrigger: ST(fg, 'top 80%') });
    gsap.from($('img', fg), { rotation: -100, scale: 0.7, duration: 1.6, ease: 'expo.out', scrollTrigger: ST(fg, 'top 80%') });
  }
  gsap.from('.cc > div', { x: 40, opacity: 0, stagger: 0.15, scrollTrigger: ST('.cc', 'top 82%') });
  gsap.from('.cc svg', { scale: 0, rotation: -120, stagger: 0.15, duration: 0.8, ease: 'back.out(2)', scrollTrigger: ST('.cc', 'top 82%') });

  /* 3대 과제: 카드가 부채처럼 펼쳐짐 */
  var tk = $('.tk');
  if (tk) {
    var kt = gsap.timeline({ scrollTrigger: ST(tk, 'top 82%') });
    kt.from($$('.t', tk), { y: 70, opacity: 0, rotation: function (i) { return [-4, 0, 4][i] || 0; }, stagger: 0.15, duration: 1 })
      .from($$('.t .lab', tk), { scale: 0, stagger: 0.15, duration: 0.6, ease: 'back.out(2.6)' }, 0.35)
      .from($$('.t li', tk), { x: 16, opacity: 0, stagger: 0.04, duration: 0.4 }, 0.6);
  }

  /* 회원 요건: 번호 카드가 차례로 */
  gsap.from('.req li', { y: 26, opacity: 0, stagger: 0.06, duration: 0.5, scrollTrigger: ST('.req') });
  gsap.from('.note', { opacity: 0, y: 12, scrollTrigger: ST('.note', 'top 95%') });

  /* CI: 시그니처가 왼쪽부터 그려지고 색 견본이 솟아오름 */
  gsap.from('.sig img', { clipPath: 'inset(0 100% 0 0)', duration: 1.5, ease: 'power2.inOut', scrollTrigger: ST('.sig') });
  gsap.from('.mono figure', { y: 30, opacity: 0, stagger: 0.12, scrollTrigger: ST('.mono', 'top 90%') });
  gsap.from('.sw i', { scaleY: 0, transformOrigin: '50% 100%', stagger: 0.08, duration: 0.7, scrollTrigger: ST('.sw', 'top 92%') });
  gsap.from('.ty .s', { yPercent: 60, opacity: 0, stagger: 0.12, scrollTrigger: ST('.ty', 'top 94%') });
  gsap.from('.foot .who img', { rotation: -180, scale: 0.4, opacity: 0, duration: 1.2, scrollTrigger: ST('.foot', 'top 95%') });

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
