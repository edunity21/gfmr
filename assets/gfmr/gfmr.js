/* GFMR 장 모션 — FUTURE SOUND 웹판의 모션 판(html.m)을 따라 켜진다 */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var html = document.documentElement;

  /* DFMR ↔ GFMR 글자 바꾸기: 모션과 상관없이 늘 돈다(짧고 작음) */
  var swap = $('.g-swap');
  if (swap && html.classList.contains('m')) {
    var a = $('.a', swap), b = $('.b', swap), chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    var scramble = function (el, to, done) {
      var n = 0, t = setInterval(function () {
        n++;
        el.textContent = to.split('').map(function (c, i) { return i < n / 3 ? c : chars[Math.floor(Math.random() * 26)]; }).join('');
        if (n / 3 >= to.length) { clearInterval(t); el.textContent = to; if (done) done(); }
      }, 40);
    };
    var cycle = function () { scramble(a, 'DFMR', function () { setTimeout(function () { scramble(b, 'GFMR', function () { setTimeout(cycle, 2600); }); }, 500); }); };
    setTimeout(cycle, 1200);
  }

  if (!html.classList.contains('m') || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  var SP = window.SplitText; if (SP) gsap.registerPlugin(SP);
  var ST = function (el, start) { return { trigger: el, start: start || 'top 85%' }; };

  /* 여는 띠 */
  var open = $('.g-open');
  if (open) {
    var ot = gsap.timeline({ scrollTrigger: ST(open, 'top 75%') });
    var oh = $('h2', open);
    if (SP && oh) { var so = SP.create(oh, { type: 'lines,chars', mask: 'lines' }); ot.from(so.chars, { yPercent: 115, duration: 0.8, stagger: 0.022, ease: 'power3.out' }, 0.1); }
    ot.from($('.g-k', open), { scale: 0, duration: 0.6, ease: 'back.out(2.4)' }, 0)
      .from($('.g-lead', open), { y: 24, opacity: 0, duration: 0.7 }, 0.5)
      .from($('.g-swap', open), { x: -30, opacity: 0, duration: 0.6 }, 0.7)
      .from($$('.g-route a', open), { x: -50, opacity: 0, stagger: 0.12, duration: 0.7, ease: 'power3.out' }, 0.8)
      .from($('.g-orb img', open), { scale: 0.5, rotation: -40, opacity: 0, duration: 1.6, ease: 'expo.out' }, 0)
      .from($$('.g-orb .ring', open), { scale: 0.3, opacity: 0, stagger: 0.15, duration: 1.2, ease: 'expo.out' }, 0.2);
    gsap.to($('.g-orb img', open), { y: -16, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    var dot = $('.g-orb .dot', open);
    if (dot) gsap.to(dot, { rotation: 360, transformOrigin: '50% ' + ($('.g-orb', open).offsetHeight / 2) + 'px', duration: 9, ease: 'none', repeat: -1 });
    gsap.to($('.g-orb', open), { yPercent: -12, ease: 'none', scrollTrigger: { trigger: open, start: 'top bottom', end: 'bottom top', scrub: true } });
    if (window.matchMedia('(pointer: fine)').matches) {
      var orb = $('.g-orb', open);
      gsap.set(orb, { transformPerspective: 900 });
      var qx = gsap.quickTo(orb, 'rotationY', { duration: 0.8 }), qy = gsap.quickTo(orb, 'rotationX', { duration: 0.8 });
      open.addEventListener('pointermove', function (e) { var r = open.getBoundingClientRect(); qx(((e.clientX - r.left) / r.width - 0.5) * 22); qy(-((e.clientY - r.top) / r.height - 0.5) * 14); });
      open.addEventListener('pointerleave', function () { qx(0); qy(0); });
    }
  }

  /* PART 띠: 거대한 외곽 글자가 스크롤에 맞춰 흐르고, 제목이 한 글자씩 */
  $$('.g-part').forEach(function (p, i) {
    var big = $('.big', p);
    if (big) gsap.fromTo(big, { xPercent: i % 2 ? -30 : 0 }, { xPercent: i % 2 ? 0 : -30, ease: 'none', scrollTrigger: { trigger: p, start: 'top bottom', end: 'bottom top', scrub: true } });
    var t = gsap.timeline({ scrollTrigger: ST(p, 'top 78%') });
    t.from($('.no', p), { y: 20, opacity: 0, duration: 0.5 });
    var h = $('h2', p);
    if (SP && h) { var s = SP.create(h, { type: 'chars', mask: 'chars' }); t.from(s.chars, { yPercent: 110, rotation: 8, duration: 0.7, stagger: 0.03 }, 0.1); }
    t.from($('p.d', p), { y: 20, opacity: 0, duration: 0.7 }, '-=0.3');
    var stat = $$('.g-stat div', p);
    if (stat.length) {
      t.from(stat, { y: 30, opacity: 0, stagger: 0.1, duration: 0.6 }, '-=0.3');
      $$('.g-stat b', p).forEach(function (b) {
        var end = +b.getAttribute('data-n'), o = { v: 0 };
        b.textContent = '0';
        t.to(o, { v: end, duration: 1.6, ease: 'power2.out', onUpdate: function () { b.textContent = Math.round(o.v); } }, '<');
      });
    }
  });

  /* 일반 절 제목과 리드 */
  $$('.g-sec h2').forEach(function (h) {
    if (SP) { var s = SP.create(h, { type: 'lines', mask: 'lines' }); gsap.from(s.lines, { yPercent: 105, duration: 1, stagger: 0.08, ease: 'power3.out', scrollTrigger: ST(h, 'top 88%') }); }
    else gsap.from(h, { y: 30, opacity: 0, scrollTrigger: ST(h) });
  });
  $$('.g-sec .g-lead').forEach(function (p) { gsap.from(p, { y: 24, opacity: 0, duration: 0.8, scrollTrigger: ST(p, 'top 90%') }); });

  /* DFMR → GFMR 글자판 뒤집기 */
  var morph = $('.g-morph');
  if (morph) {
    var mt = gsap.timeline({ scrollTrigger: ST(morph, 'top 80%') });
    mt.from($$('.yr', morph), { opacity: 0, x: -12, stagger: 0.35, duration: 0.5 }, 0)
      .from($$('.g-lt.old', morph), { y: 40, opacity: 0, stagger: 0.08, duration: 0.6, ease: 'power3.out' }, 0)
      .from($$('.g-lt.hot, .g-lt.new', morph), { rotationX: -100, transformOrigin: '50% 0%', opacity: 0, stagger: 0.14, duration: 1, ease: 'back.out(1.7)' }, 0.6)
      .fromTo($$('.g-lt.hot', morph), { boxShadow: '0 0 0 0 rgba(224,169,59,.8)' }, { boxShadow: '0 0 0 18px rgba(224,169,59,0)', duration: 1, stagger: 0.14 }, '-=0.5')
      .from($$('.g-read > div'), { y: 14, opacity: 0, stagger: 0.08, duration: 0.5 }, '-=0.6');
  }

  /* 달라지는 점: 2026 → 화살표 → 2027 */
  $$('.g-cmp .g-row:not(.hd)').forEach(function (r) {
    var t = gsap.timeline({ scrollTrigger: ST(r, 'top 90%') });
    t.from(r, { x: -60, opacity: 0, duration: 0.6, ease: 'power3.out' })
      .from($('.ar', r), { x: -30, opacity: 0, duration: 0.4, ease: 'power2.in' }, '-=0.15')
      .from($('.now', r), { x: 30, opacity: 0, color: '#E0A93B', duration: 0.7 }, '-=0.05');
  });

  /* 심벌 */
  var fg = $('.g-fig');
  if (fg) {
    gsap.from(fg, { clipPath: 'inset(50% 50% 50% 50% round 24px)', duration: 1.3, ease: 'expo.out', scrollTrigger: ST(fg, 'top 80%') });
    gsap.from($('img', fg), { rotation: -120, scale: 0.6, duration: 1.7, ease: 'expo.out', scrollTrigger: ST(fg, 'top 80%') });
    gsap.to($('img', fg), { rotation: 8, ease: 'none', scrollTrigger: { trigger: fg, start: 'top bottom', end: 'bottom top', scrub: true } });
  }
  if ($('.g-cc')) {
    gsap.from('.g-cc > div', { x: 50, opacity: 0, stagger: 0.15, duration: 0.8, scrollTrigger: ST('.g-cc', 'top 82%') });
    gsap.from('.g-cc svg', { scale: 0, rotation: -140, stagger: 0.15, duration: 0.9, ease: 'back.out(2)', scrollTrigger: ST('.g-cc', 'top 82%') });
  }

  /* 3대 과제: 부채처럼 펼쳐짐 */
  var tk = $('.g-tk');
  if (tk) {
    var kt = gsap.timeline({ scrollTrigger: ST(tk, 'top 82%') });
    kt.from($$('.g-t', tk), { y: 90, opacity: 0, rotation: function (i) { return [-6, 0, 6][i] || 0; }, stagger: 0.15, duration: 1.1, ease: 'power3.out' })
      .from($$('.g-t .lab', tk), { scale: 0, stagger: 0.15, duration: 0.6, ease: 'back.out(2.6)' }, 0.4)
      .from($$('.g-t li', tk), { x: 20, opacity: 0, stagger: 0.04, duration: 0.4 }, 0.7);
  }

  /* 회원 요건: 번호가 차례로 켜짐 */
  var req = $('.g-req');
  if (req) {
    gsap.from($$('li', req), { y: 30, opacity: 0, scale: 0.96, stagger: 0.07, duration: 0.55, ease: 'power3.out', scrollTrigger: ST(req) });
    var cta = $('.g-cta');
    if (cta) {
      gsap.from(cta, { y: 40, opacity: 0, duration: 0.9, scrollTrigger: ST(cta, 'top 92%') });
      gsap.fromTo($('.g-cta em'), { color: '#F7F4EC' }, { color: '#E0A93B', duration: 0.8, repeat: -1, yoyo: true, ease: 'sine.inOut' });
      var btn = $('.g-cta .g-btn');
      if (btn && window.matchMedia('(pointer: fine)').matches) {
        var bx = gsap.quickTo(btn, 'x', { duration: 0.4 }), by = gsap.quickTo(btn, 'y', { duration: 0.4 });
        btn.addEventListener('pointermove', function (e) { var r = btn.getBoundingClientRect(); bx((e.clientX - r.left - r.width / 2) * 0.35); by((e.clientY - r.top - r.height / 2) * 0.35); });
        btn.addEventListener('pointerleave', function () { bx(0); by(0); });
      }
    }
  }

  /* CI */
  if ($('.g-sig')) gsap.from('.g-sig img', { clipPath: 'inset(0 100% 0 0)', duration: 1.5, ease: 'power2.inOut', scrollTrigger: ST('.g-sig') });
  if ($('.g-mono')) gsap.from('.g-mono figure', { y: 30, opacity: 0, rotation: function (i) { return i ? 4 : -4; }, stagger: 0.12, duration: 0.8, scrollTrigger: ST('.g-mono', 'top 90%') });
  if ($('.g-sw')) gsap.from('.g-sw i', { scaleY: 0, transformOrigin: '50% 100%', stagger: 0.08, duration: 0.7, scrollTrigger: ST('.g-sw', 'top 92%') });
  if ($('.g-ty')) gsap.from('.g-ty .s', { yPercent: 60, opacity: 0, stagger: 0.12, duration: 0.8, scrollTrigger: ST('.g-ty', 'top 94%') });

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
