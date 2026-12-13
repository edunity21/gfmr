/* FUTURE SOUND · 뒷부분 강화(2026-12-10)
   글이 긴 뒷부분, 특히 07 서·논술형 평가(귀명창) 장에서 내용을 그림처럼 보여 주는 움직임.
   글자는 쪼개지 않는다(붙여 둔 끝 글자가 벌어지지 않게). '움직임 줄이기' 판에서는 아무것도 하지 않는다. */
(function () {
  'use strict';
  var html = document.documentElement;
  if (!(html.classList.contains('m') && window.gsap && window.ScrollTrigger)) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var NS = 'http://www.w3.org/2000/svg';
  var mob = function () { return window.innerWidth < 760; };
  var hide = function (el) { el.setAttribute('aria-hidden', 'true'); return el; };
  // 원근은 미리 걸어 둔다(from 안에 넣으면 원근값이 0까지 줄며 끝무렵 일그러진다)
  var p3 = function (t, v) {
    ['rotation', 'rotationX', 'rotationY', 'rotationZ', 'skewX', 'skewY', 'transformOrigin'].forEach(function (k) { delete v[k]; });   // 글자는 기울이거나 눕히지 않는다
    if (v.z == null) delete v.transformPerspective;
    if (v.x == null && v.y == null && v.z == null && v.scale == null && v.yPercent == null && v.xPercent == null) v.y = 24;
    if (v.transformPerspective) { gsap.set(t, { transformPerspective: v.transformPerspective }); delete v.transformPerspective; }
    return gsap.from(t, v);
  };
  var trig = function (el, start) { return { trigger: el, start: start || 'top 80%', once: true }; };
  // 접힌 카드(details) 안에 있으면 펼쳐서 보일 때 시작한다. 그렇지 않으면 화면에 들어올 때 한 번.
  var closedOf = function (el) { var d = el.closest('details'); while (d) { if (!d.open) return d; d = d.parentElement && d.parentElement.closest('details'); } return null; };
  var whenSeen = function (el, fn, start) {
    var d = closedOf(el);
    if (d) { var h = function () { if (!d.open) return; d.removeEventListener('toggle', h); setTimeout(function () { whenSeen(el, fn, start); }, 90); }; d.addEventListener('toggle', h); return; }
    ScrollTrigger.create({ trigger: el, start: start || 'top 84%', once: true, onEnter: function () { fn(el); } });
  };
  var wrapIn = function (el, cls) { var sp = document.createElement('span'); sp.className = cls; while (el.firstChild) sp.appendChild(el.firstChild); el.appendChild(sp); return sp; };

  /* ── 숫자 굴리기: 01·02, 1차시 같은 번호가 잠깐 돌다가 멈춘다 ── */
  var roll = function (el, delay) {
    var nodes = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), x;
    while ((x = w.nextNode())) if (/\d/.test(x.nodeValue)) nodes.push([x, x.nodeValue]);
    if (!nodes.length) return;
    gsap.delayedCall(delay || 0, function () {
      var n = 0, iv = setInterval(function () {
        n++;
        nodes.forEach(function (p) { p[0].nodeValue = n < 13 ? p[1].replace(/\d/g, function () { return (Math.random() * 10) | 0; }) : p[1]; });
        if (n >= 13) clearInterval(iv);
      }, 42);
    });
  };
  var rollAll = function (els, gap) { els.forEach(function (el, i) { roll(el, i * (gap || .12)); }); };

  /* ── 세기: 18.3% 같은 수치는 0부터 센다 ── */
  var countUp = function (el, delay) {
    var t = el.firstChild; if (!t || t.nodeType !== 3) return;
    var m = t.nodeValue.match(/^(\D*)(\d+(?:\.\d+)?)(.*)$/); if (!m) return;
    var end = +m[2], dec = (m[2].split('.')[1] || '').length, o = { v: 0 };
    t.nodeValue = m[1] + (0).toFixed(dec) + m[3];
    gsap.to(o, { v: end, duration: 1.4, delay: delay || 0, ease: 'power2.out', onUpdate: function () { t.nodeValue = m[1] + o.v.toFixed(dec) + m[3]; },
      onComplete: function () { t.nodeValue = m[1] + m[2] + m[3]; } });
  };

  /* ───── 1. 소제목: 뒤에서 큰 윤곽 글자가 흐르고, 밑줄이 그어진다 ───── */
  $$('main .sub-title, .a3s .a3-ss').forEach(function (h) {
    if (h.closest('.op, .hero')) return;
    var src = h.classList.contains('a3-ss') ? $('.a3-t', h) : h; if (!src) return;
    var t = '';
    Array.prototype.forEach.call(src.childNodes, function (n) { if (n.nodeType === 3) t += n.nodeValue; else if (n.tagName !== 'SMALL' && n.tagName !== 'SPAN') t += n.textContent; else if (n.tagName === 'SPAN' && !h.classList.contains('a3-ss')) t += n.textContent; });
    t = t.replace(/\s+/g, ' ').replace(/[「」]/g, '').trim(); if (t.length < 2) return;
    h.setAttribute('data-ghost', t); h.classList.add('dz');
    gsap.fromTo(h, { '--gx': '14%' }, { '--gx': '-26%', ease: 'none', scrollTrigger: { trigger: h, start: 'top bottom', end: 'bottom top', scrub: true } });
    if (h.classList.contains('sub-title')) gsap.fromTo(h, { '--ul': 0 }, { '--ul': 1, ease: 'none', scrollTrigger: { trigger: h, start: 'top 92%', end: 'clamp(top 50%)', scrub: .6 } });
  });

  /* ───── 2. 줄 위 진행선 + 번호 굴리기 + 칸이 차례로 일어선다 ───── */
  var railed = function (ol, items, nums, start) {
    gsap.fromTo(ol, { '--rail': 0 }, { '--rail': 1, ease: 'none', scrollTrigger: { trigger: ol, start: start || 'top 85%', end: 'clamp(top 40%)', scrub: .6 } });
    p3(items, { rotationX: -62, y: 46, transformOrigin: '50% 100%', transformPerspective: 900, opacity: 0, duration: 1, stagger: .16, ease: 'expo.out', clearProps: 'transform,opacity',
      scrollTrigger: trig(ol, 'top 82%'), onStart: function () { rollAll(nums, .16); } });
  };
  $$('.why').forEach(function (ol) { var li = $$(':scope > li', ol); railed(ol, li, li.map(function (l) { return $(':scope > b', l); }).filter(Boolean)); });
  $$('.lessons').forEach(function (ol) {
    var li = $$(':scope > li', ol);
    railed(ol, li, li.map(function (l) { return $(':scope > b', l); }).filter(Boolean));
    var st = $$('.stage', ol);
    if (st.length) gsap.from(st, { scale: 0, opacity: 0, duration: .55, stagger: .16, delay: .55, ease: 'back.out(3)', clearProps: 'transform,opacity', scrollTrigger: trig(ol, 'top 82%') });
  });

  /* ───── 3. 세 개의 벽: 벽돌이 흔들리다 무너지고, 해결책이 올라온다 ───── */
  $$('.walls article').forEach(function (a, i) {
    var ov = hide(document.createElement('div')); ov.className = 'dz-brk';
    var R = 7, C = 4, out = '';
    for (var r = 0; r < R; r++) {
      var off = r % 2 ? -.5 : 0;
      for (var c = 0; c <= C; c++) {
        var l = (c + off) / C * 100;
        out += '<i style="left:' + l.toFixed(2) + '%;top:' + (r / R * 100).toFixed(2) + '%;width:' + (100 / C + .3).toFixed(2) + '%;height:' + (100 / R + .3).toFixed(2) + '%"></i>';
      }
    }
    var h = $('h3', a);
    ov.innerHTML = out + (h ? '<b>' + h.textContent + '</b>' : '');
    a.appendChild(ov);
    var bricks = $$('i', ov), lab = $('b', ov), fix = $('.fix', a);
    var tl = gsap.timeline({ scrollTrigger: trig(a, 'top 74%') });
    tl.to({}, { duration: .1 + i * .28 })
      .fromTo(lab, { x: 0 }, { x: function () { return rnd(-4, 4); }, duration: .08, repeat: 5, yoyo: true, ease: 'none' })
      .to(ov, { x: 5, duration: .045, repeat: 7, yoyo: true, ease: 'none' }, '<')
      .to(bricks, { y: function () { return rnd(240, 520); }, x: function () { return rnd(-70, 70); }, rotation: function () { return rnd(-95, 95); }, opacity: 0,
        duration: function () { return rnd(.7, 1.15); }, ease: 'power2.in', stagger: { each: .016, from: 'random' } }, '+=.05')
      .to(lab, { y: 420, opacity: 0, duration: .9, ease: 'power2.in' }, '<.15')
      .set(ov, { display: 'none' });
    if (fix) tl.from(fix, { yPercent: 100, opacity: 0, duration: .7, ease: 'back.out(1.5)', clearProps: 'transform,opacity' }, '-=.55');
  });

  /* ───── 4. 큰 인용: 형광펜이 그어지고, 소리 파형이 차오른다 ───── */
  var wave = function (amp, per, ph) {
    var d = 'M0 60', n = 240;
    for (var k = 1; k <= n; k++) { var xx = k / n * 2400; d += ' L' + xx.toFixed(1) + ' ' + (60 + Math.sin(xx / 2400 * Math.PI * 2 * per + ph) * amp * (0.55 + 0.45 * Math.sin(xx / 2400 * Math.PI * 4))).toFixed(1); }
    return d;
  };
  $$('.pull').forEach(function (q) {
    var p = $('p', q);
    if (p) { p.classList.add('dz-hl'); gsap.fromTo(p, { '--hl': '0%' }, { '--hl': '100%', ease: 'none', scrollTrigger: { trigger: q, start: 'top 80%', end: 'clamp(top 40%)', scrub: .6 } }); }
    var w = hide(document.createElement('div')); w.className = 'dz-wave';
    w.innerHTML = '<svg viewBox="0 0 2400 120" preserveAspectRatio="none"><path d="' + wave(34, 8, 0) + '"/><path class="b" d="' + wave(46, 6, 1.3) + '"/></svg>';
    if (mob()) { w.style.width = '100%'; w.style.opacity = '.45'; w.style.top = 'auto'; w.style.bottom = '-6px'; }
    q.appendChild(w);
    gsap.fromTo(w, { '--amp': .08, clipPath: 'inset(0% 100% 0% 0%)' }, { '--amp': 1, clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: q, start: 'top 88%', end: 'clamp(top 42%)', scrub: .7 } });
  });

  /* ───── 5. 귀 → 명 → 창 → ↻: 진행점이 칸을 건너며 차례로 불을 켠다 ───── */
  $$('.gmc').forEach(function (ol) {
    var li = $$(':scope > li', ol); if (li.length < 2) return;
    var dot = hide(document.createElement('i')); dot.className = 'dz-dot'; ol.appendChild(dot);
    var pts = [];
    var measure = function () {
      var row = Math.abs(li[0].offsetTop - li[li.length - 1].offsetTop) < 8;
      pts = li.map(function (l) { return row ? [l.offsetLeft, 0] : [0, l.offsetTop]; });
      var last = li[li.length - 1];
      pts.push(row ? [last.offsetLeft + last.offsetWidth, 0] : [0, last.offsetTop + last.offsetHeight]);
    };
    var at = function (p) {
      var segs = pts.length - 1, f = Math.min(segs - 1e-6, Math.max(0, p * segs)), k = Math.floor(f), u = f - k;
      return { x: pts[k][0] + (pts[k + 1][0] - pts[k][0]) * u, y: pts[k][1] + (pts[k + 1][1] - pts[k][1]) * u, k: k };
    };
    measure(); window.addEventListener('resize', measure);
    var lastK = -1;
    var paint = function (p) {
      var a = at(p);
      gsap.set(dot, { x: a.x, y: a.y, opacity: p > 0.002 ? 1 : 0 });
      if (a.k !== lastK) { lastK = a.k; li.forEach(function (l, j) { l.classList.toggle('dz-on', j === a.k && p > 0.002); }); }
    };
    paint(0);
    var o = { p: 0 };
    gsap.to(o, { p: 1, ease: 'none', onUpdate: function () { paint(o.p); }, scrollTrigger: { trigger: ol, start: 'top 72%', end: 'clamp(bottom 38%)', scrub: .8, onRefresh: measure } });
    gsap.fromTo(ol, { '--rail': 0 }, { '--rail': 1, ease: 'none', scrollTrigger: { trigger: ol, start: 'top 72%', end: 'clamp(bottom 38%)', scrub: .8 } });
    p3(li, { rotationY: -70, x: -30, transformOrigin: '0% 50%', transformPerspective: 1000, opacity: 0, duration: 1.05, stagger: .14, ease: 'expo.out', clearProps: 'transform,opacity', scrollTrigger: trig(ol, 'top 84%') });
  });

  /* ───── 6. K-DOT: 수준이 계단처럼 차오르고, 귀·명·창 도장이 찍힌다 ───── */
  $$('.kdot').forEach(function (k) {
    var li = $$('ol > li', k);
    li.forEach(function (l, j) { l.style.setProperty('--lv', j + 1); });
    var tl = gsap.timeline({ scrollTrigger: trig(k, 'top 80%') });
    tl.to(li, { '--k': 1, duration: .7, stagger: .17, ease: 'power3.out' }, 0)
      .add(function () { rollAll(li.map(function (l) { return $('b', l); }).filter(Boolean), .17); }, 0)
      .from($$('em', k), { scale: 2.6, opacity: 0, duration: .5, stagger: .2, ease: 'back.out(2.6)', clearProps: 'transform,opacity' }, .55);
  });

  /* ───── 7. 원칙 카드: 가운데 한 묶음에서 한 장씩 나눠 놓는다 ───── */
  $$('.fair').forEach(function (ol) {
    var li = $$(':scope > li', ol); if (!li.length) return;
    var off = function (el) {
      var r = ol.getBoundingClientRect(), b = el.getBoundingClientRect();
      return [(r.left + r.width / 2) - (b.left + b.width / 2), (r.top + r.height / 2) - (b.top + b.height / 2)];
    };
    gsap.from(li, { x: function (j, el) { return off(el)[0] * .92; }, y: function (j, el) { return off(el)[1] * .92 + 40; }, scale: .72, opacity: 0,
      duration: .95, stagger: .1, ease: 'back.out(1.25)', clearProps: 'transform,opacity', scrollTrigger: trig(ol, 'top 80%'),
      onStart: function () { rollAll(li.map(function (l) { return $(':scope > b', l); }).filter(Boolean), .1); } });
  });

  /* ───── 8. 시간 막대(45분 흐름 · 지도안 · 수업 비교): 재생 헤드가 지나가며 시간을 채운다 ───── */
  var fillBar = function (bar) {
    var segs = $$(':scope > div, :scope > i', bar).filter(function (x) { return !x.classList.contains('dz-head'); }); if (!segs.length) return;
    var fl = segs.map(function (x) { return +String(x.style.flex || getComputedStyle(x).flexGrow || 1).split(' ')[0] || 1; });
    var F = fl.reduce(function (a, b) { return a + b; }, 0), T = 2.2;
    var head = hide(document.createElement('i')); head.className = 'dz-head'; bar.appendChild(head);
    var nx = bar.nextElementSibling, cap = nx && nx.classList.contains('tl-cap') ? $$('span', nx)[1] : null;
    // 지도안 표가 바로 뒤에 있으면 단계 줄도 함께 깜빡인다
    var tw = nx && nx.classList.contains('a3-tw') ? nx : null;
    var rows = tw ? $$('tr', tw).filter(function (tr) { return $('td.a3-s', tr); }) : [];
    if (rows.length !== segs.length) rows = [];
    var tl = gsap.timeline();
    tl.set(head, { opacity: 1, left: '0%' }, 0).to(head, { left: '100%', duration: T, ease: 'none' }, 0).to(head, { opacity: 0, duration: .3 }, T);
    var t0 = 0;
    segs.forEach(function (x, j) {
      var d = T * fl[j] / F;
      tl.fromTo(x, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: d, ease: 'none', clearProps: 'clipPath' }, t0);
      if (x.children.length) tl.from(x.children, { y: 10, opacity: 0, duration: .35, stagger: .05, ease: 'back.out(2)', clearProps: 'transform,opacity' }, t0 + d * .5);
      if (rows[j]) tl.call(function (r) { r.classList.remove('dz-flash'); void r.offsetWidth; r.classList.add('dz-flash'); }, [rows[j]], t0);
      t0 += d;
    });
    if (cap && /\d/.test(cap.textContent)) {
      var tn = cap.firstChild, m = tn.nodeValue.match(/^(\D*)(\d+)(.*)$/);
      if (m) { var o = { v: 0 }; tl.fromTo(o, { v: 0 }, { v: +m[2], duration: T, ease: 'none', onUpdate: function () { tn.nodeValue = m[1] + Math.round(o.v) + m[3]; } }, 0); }
    }
  };
  $$('.tl, .a3w .a3-tl, .we-flow').forEach(function (bar) { whenSeen(bar, fillBar, 'top 86%'); });

  /* ───── 9. 답안지: 연필 글씨가 줄마다 써진다 ───── */
  var scribble = function (y0, wmax) {
    var x = 10 + rnd(0, 14), d = 'M' + x.toFixed(1) + ' ' + y0, end = wmax * rnd(.62, .94);
    while (x < end) {
      var word = rnd(40, 120), wx = x + word;
      while (x < wx && x < end) {
        var dx = rnd(7, 13), h = rnd(5, 13), loop = Math.random() < .32;
        if (loop) d += ' c' + (dx * .2).toFixed(1) + ' ' + (-h * 1.5).toFixed(1) + ' ' + (dx * 1.1).toFixed(1) + ' ' + (-h * 1.3).toFixed(1) + ' ' + (dx * .55).toFixed(1) + ' 0';
        else d += ' q' + (dx / 2).toFixed(1) + ' ' + (-h).toFixed(1) + ' ' + dx.toFixed(1) + ' 0';
        x += loop ? dx * .55 : dx;
      }
      x += rnd(12, 22); d += ' M' + x.toFixed(1) + ' ' + (y0 + rnd(-1.5, 1.5)).toFixed(1);
    }
    return d;
  };
  $$('.paper').forEach(function (pp) {
    var ws = $$('.write', pp); if (!ws.length) return;
    var paths = [];
    ws.forEach(function (w) {
      var W = Math.round(w.clientWidth || 640);   // 실제 너비로 그려야 획 길이와 그리는 속도가 맞는다
      var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'dz-pen'); svg.setAttribute('viewBox', '0 0 ' + W + ' 56'); svg.setAttribute('preserveAspectRatio', 'none'); hide(svg);
      [24, 52].forEach(function (y) { var p = document.createElementNS(NS, 'path'); p.setAttribute('d', scribble(y, W)); svg.appendChild(p); paths.push(p); });
      w.appendChild(svg);
    });
    paths.forEach(function (p) { var L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; p.__L = L; });
    var tl = gsap.timeline({ scrollTrigger: trig(pp, 'top 70%') });
    paths.forEach(function (p, j) { tl.to(p, { strokeDashoffset: 0, duration: Math.min(1.8, p.__L / 900), ease: 'none' }, j ? '>.12' : .3); });
  });
  // 활동지 빈칸 줄: 왼쪽에서 그어진다
  $$('.sheets .lines').forEach(function (ul) {
    var is = $$('li > i', ul); if (!is.length) return;
    gsap.fromTo(is, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: .7, stagger: .12, ease: 'power2.inOut', clearProps: 'clipPath', scrollTrigger: trig(ul, 'top 84%') });
  });

  /* ───── 10. 문항 탭: 고른 문항이 책장처럼 넘어오고, 배점이 굴러 멈춘다 ───── */
  var showPanel = function (p) {
    p3(p, { rotationY: -34, x: 70, transformOrigin: '0% 50%', transformPerspective: 1400, opacity: 0, duration: .85, ease: 'expo.out', clearProps: 'transform,opacity' });
    var ms = $$('.qmeta span', p);
    gsap.from(ms, { y: -22, opacity: 0, duration: .5, stagger: .06, delay: .15, ease: 'back.out(2.2)', clearProps: 'transform,opacity' });
    if (ms.length) roll(ms[ms.length - 1], .45);
    var rows = $$('table tr', p);
    if (rows.length) p3(rows, { rotationX: -70, transformOrigin: '50% 0%', transformPerspective: 900, opacity: 0, duration: .7, stagger: Math.min(.07, .8 / rows.length), delay: .3, ease: 'back.out(1.3)', clearProps: 'transform,opacity' });
  };
  $$('.qtabs [role="tab"]').forEach(function (b) {
    var go = function () { requestAnimationFrame(function () { var p = document.getElementById(b.getAttribute('aria-controls')); if (p && !p.hidden && !p.__dzOn) { p.__dzOn = 1; showPanel(p); } }); };
    b.addEventListener('click', go);
    b.addEventListener('focus', go);
  });
  $$('.qpanel').forEach(function (p) { if (!p.hidden) p.__dzOn = 1; new MutationObserver(function () { if (p.hidden) p.__dzOn = 0; }).observe(p, { attributes: true, attributeFilter: ['hidden'] }); });

  /* ───── 11. 문항 세트 펼치기: 자료가 책상 위로 놓이고, 배점 도장이 찍힌다 ───── */
  $$('details.qset').forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (!d.open) return;
      var src = $$('.src-box', d), pts = $$('.qi-h .pt', d), ex = $$('.ex .ex-h', d);
      if (src.length) p3(src, { y: -70, rotation: function () { return rnd(-7, 7); }, rotationX: -35, transformOrigin: '50% 0%', transformPerspective: 1000, opacity: 0,
        duration: .9, stagger: .13, delay: .25, ease: 'back.out(1.4)', clearProps: 'transform,opacity' });
      if (pts.length) gsap.from(pts, { scale: 2.8, opacity: 0, duration: .5, stagger: .22, delay: .7, ease: 'back.out(3)', clearProps: 'transform,opacity' });
      if (ex.length) gsap.fromTo(ex, { '--hl': '0%' }, { '--hl': '100%', duration: .8, stagger: .25, delay: .9, ease: 'power2.inOut' });
    });
  });
  // 세트 목록: 번호가 굴러 멈춘다
  var qs = $$('.qsets .qs-no');
  if (qs.length) ScrollTrigger.create({ trigger: $('.qsets'), start: 'top 82%', once: true, onEnter: function () {
    gsap.from(qs, { scale: 0, duration: .7, stagger: .12, ease: 'back.out(2.2)', clearProps: 'transform' });
  } });

  /* ───── 12. 수치: 퍼센트는 0부터 센다(WE 수업 장벽 등) ───── */
  $$('main b, main strong').forEach(function (b) {
    if (b.children.length || !/^\d+(\.\d+)?%$/.test(b.textContent.trim())) return;
    if (b.closest('.op, .hero, .mf, .stk, .yr, .nws, .scn, .cin, section.nm, .nums, .df-stats, .qk')) return;
    whenSeen(b, function () { countUp(b); }, 'top 88%');
  });

  /* ───── 13. 지도안·문항 세트 목록: 색인 카드가 위 모서리를 축으로 한 장씩 넘어온다 ───── */
  $$('.a3-list, .qsets').forEach(function (list) {
    var sm = $$(':scope > details > summary', list); if (!sm.length) return;
    p3(sm, { rotationX: -82, y: 26, transformOrigin: '50% 0%', transformPerspective: 900, opacity: 0, duration: .9, stagger: .1, ease: 'expo.out', clearProps: 'transform,opacity',
      scrollTrigger: trig(list, 'top 84%'), onStart: function () { rollAll($$(':scope > details > summary .no', list), .1); } });
  });

  /* ───── 14. 바로가기 QR: 스캔 빛줄기가 위아래로 훑는다 ───── */
  $$('.qh-grid').forEach(function (g) {
    var codes = $$('.qh-code', g); if (!codes.length) return;
    var lines = codes.map(function (c) { var i = hide(document.createElement('i')); i.className = 'dz-scan'; c.appendChild(i); return i; });
    gsap.timeline({ scrollTrigger: trig(g, 'top 80%') })
      .fromTo(lines, { top: '0%', opacity: 0 }, { top: '100%', opacity: 1, duration: .7, stagger: .06, ease: 'sine.inOut', yoyo: true, repeat: 1 })
      .to(lines, { opacity: 0, duration: .3 }, '>-.1');
  });

  /* ═════════════ A3 수업 설계 · A4 WE 수업 ═════════════ */

  // 이어 달리기: 진행점이 칸 위를 건너가며 차례로 불을 켠다(세 차시 흐름 · 채점 순서 · 장면 프레임)
  var relay = function (box, items, opt) {
    opt = opt || {};
    var dot = hide(document.createElement('i')); dot.className = 'dz-dot dz-dot2'; box.appendChild(dot);
    var tl = gsap.timeline({ delay: opt.delay || .25 });
    tl.set(dot, { x: items[0].offsetLeft, y: items[0].offsetTop, opacity: 1 });
    items.forEach(function (it, k) {
      var x = it.offsetLeft + it.offsetWidth / 2;
      tl.to(dot, { x: k ? x : it.offsetLeft + it.offsetWidth / 2, y: it.offsetTop, duration: k ? .55 : .35, ease: 'power2.inOut' })
        .call(function () { items.forEach(function (o) { o.classList.toggle('dz-on', o === it); }); if (opt.each) opt.each(it, k); });
    });
    tl.to(dot, { x: items[items.length - 1].offsetLeft + items[items.length - 1].offsetWidth, duration: .4, ease: 'power2.in' })
      .to(dot, { opacity: 0, duration: .25 })
      .call(function () { items.forEach(function (o) { o.classList.remove('dz-on'); }); if (opt.done) opt.done(); }, null, '+=.5');
    return tl;
  };
  var stamp = function (els, delay) { if (els.length) gsap.from(els, { scale: 2.5, opacity: 0, duration: .5, stagger: .14, delay: delay || 0, ease: 'back.out(3)', clearProps: 'transform,opacity' }); };
  var marker = function (el, dur, delay) {
    if (!el || el.__mk) return; el.__mk = 1;
    var sp = wrapIn(el, 'dz-mk');
    gsap.fromTo(sp, { '--hl': '0%' }, { '--hl': '100%', duration: dur || 1.4, delay: delay || 0, ease: 'power1.inOut' });
  };

  // A3 · 세 차시 흐름과 채점 순서
  $$('.a3w .a3-flow, .a3w .a3-ck').forEach(function (box) {
    var items = $$(':scope > div', box); if (items.length < 2) return;
    whenSeen(box, function () {
      p3(items, { rotationY: -55, x: -24, transformOrigin: '0% 50%', transformPerspective: 1000, opacity: 0, duration: .8, stagger: .12, ease: 'expo.out', clearProps: 'transform,opacity' });
      rollAll($$('.a3-h b, h5 b', box), .12);
      relay(box, items, { delay: .55, done: function () { stamp($$('.a3-ev b', box)); } });
    });
  });
  // A3 · 성취기준 배지, 평가 요소 배점은 도장으로
  $$('.a3w .a3-std').forEach(function (b) { whenSeen(b, function () { stamp($$('.a3-badge', b), .2); }); });
  $$('.a3w table.a3-el').forEach(function (t) {
    whenSeen(t, function () {
      stamp($$('td.a3-pt', t), .35);
      var hdr = t.closest('.a3-tw') && t.closest('.a3-tw').previousElementSibling;
      if (hdr && hdr.classList.contains('a3-ss')) roll($('.a3-r', hdr) || hdr, .2);
    });
  });
  // A3 · 핵심 질문과 학습 목표에 형광펜
  $$('.a3w .a3-kq .a3-t, .a3w .a3-goal .a3-v').forEach(function (el) { whenSeen(el, function () { marker(el, 1.5, .45); }, 'top 82%'); });
  // A3 · 과제 안내문: 띠가 일어서고 왼쪽 막대가 자란다
  $$('.a3w .a3-task').forEach(function (el) {
    whenSeen(el, function () {
      p3(el, { rotationX: -55, y: 36, transformOrigin: '50% 100%', transformPerspective: 1100, opacity: 0, duration: 1.1, ease: 'expo.out', clearProps: 'transform,opacity' });
      var bar = $('.a3-bar', el); if (bar) gsap.from(bar, { scaleY: 0, transformOrigin: '50% 0%', duration: .9, delay: .3, ease: 'expo.inOut', clearProps: 'transform' });
    });
  });
  // A3 · 차시 단계 칩: STEP 번호가 굴러 멈춘다
  $$('.a3w .a3-steps').forEach(function (el) { whenSeen(el, function () { rollAll($$('b', el), .15); gsap.from($$('b', el), { y: -14, opacity: 0, duration: .45, stagger: .15, ease: 'back.out(2.4)', clearProps: 'transform,opacity' }); }); });
  // A3 · 채점기준표: 5점 → 2점 수준이 왼쪽부터 물결처럼 채워진다
  $$('.a3w table.a3-rb').forEach(function (t) {
    whenSeen(t, function () {
      var trs = $$('tr', t), cols = trs[0] ? trs[0].children.length : 0, tl = gsap.timeline({ delay: .25 });
      for (var c = 0; c < cols; c++) {
        var cells = trs.map(function (tr) { return tr.children[c]; }).filter(Boolean);
        tl.from(cells, { opacity: 0, y: 16, duration: .45, stagger: .05, ease: 'power2.out', clearProps: 'transform,opacity' }, c * .22);
      }
    });
  });
  // A3 · '이유' 수준: 수준만큼 막대가 찬다
  $$('.a3w .a3-lv').forEach(function (lv) {
    var rows = $$(':scope > div', lv);
    rows.forEach(function (r) { var n = parseInt(($('b', r) || {}).textContent, 10) || 0; r.style.setProperty('--lw', Math.max(0, Math.min(1, n / 5))); });
    whenSeen(lv, function () { gsap.to(rows, { '--k': 1, duration: .8, stagger: .16, delay: .2, ease: 'power3.out' }); rollAll($$('b', lv), .16); });
  });
  // A3 · 자기·동료평가지: A·B·C 표시가 돌고, 동그라미와 별이 줄마다 켜진다
  $$('.a3w .a3-ws').forEach(function (ws) {
    whenSeen(ws, function () {
      gsap.from($$('.a3-wh i', ws), { scale: .3, duration: .9, stagger: .25, ease: 'back.out(1.8)', clearProps: 'transform' });
      var circ = $$('td.a3-c', ws).filter(function (td) { return /○/.test(td.textContent); });
      gsap.fromTo(circ, { scale: 0 }, { scale: 1, duration: .4, stagger: .035, delay: .3, ease: 'back.out(3)', clearProps: 'transform' });
      var stars = $$('td.a3-stars', ws);
      gsap.from(stars, { scale: .2, color: '#FF7A1A', duration: .7, stagger: .08, delay: .7, ease: 'back.out(2)', clearProps: 'transform,color' });
      var refl = $$('.a3-refl > div', ws);
      if (refl.length) p3(refl, { rotationX: -70, y: 30, transformOrigin: '50% 100%', transformPerspective: 900, opacity: 0, duration: .9, stagger: .14, delay: .9, ease: 'expo.out', clearProps: 'transform,opacity' });
    }, 'top 78%');
  });

  // A4 · 오늘 45분: 칸에 차례로 불이 들어오고 지금 할 일이 남는다
  $$('.we-today').forEach(function (bar) {
    var chips = $$(':scope > span', bar).filter(function (c) { return !c.classList.contains('we-tk'); }); if (!chips.length) return;
    whenSeen(bar, function () {
      var tl = gsap.timeline({ delay: .2 });
      gsap.from(chips, { y: 18, opacity: 0, duration: .45, stagger: .08, ease: 'back.out(2)', clearProps: 'transform,opacity' });
      chips.forEach(function (c) { tl.call(function () { chips.forEach(function (o) { o.classList.toggle('dz-lit', o === c); }); }, null, '+=.32'); });
      tl.call(function () { chips.forEach(function (o) { o.classList.remove('dz-lit'); }); }, null, '+=.5');
      rollAll($$('b', bar), .08);
    });
  });
  // A4 · 1학기 변화: 사전 → 사후 두 막대로 보여 준다
  $$('.we-g3 > div').forEach(function (d) {
    var em = $('em', d); if (!em) return;
    var m = em.textContent.match(/([\d.]+)%\s*→\s*([\d.]+)%/); if (!m) return;
    var a = +m[1], b = +m[2], mx = Math.max(a, b) * 1.25;
    var ba = hide(document.createElement('span')); ba.className = 'dz-ba';
    ba.innerHTML = '<span><small>사전</small><i style="--v:' + (a / mx).toFixed(3) + '"></i><em>' + m[1] + '%</em></span><span class="b"><small>사후</small><i style="--v:' + (b / mx).toFixed(3) + '"></i><em>' + m[2] + '%</em></span>';
    d.appendChild(ba);
    whenSeen(d, function () { gsap.to($$('i', ba), { '--k': 1, duration: 1.1, stagger: .35, ease: 'power3.out' }); });
  });
  // A4 · 넘어야 할 장벽: 긍정률을 막대로 채운다
  $$('.we-wp').forEach(function (w) {
    var b = $('b', w); if (!b) return;
    var v = parseFloat(b.textContent); if (!(v >= 0)) return;
    var pb = hide(document.createElement('span')); pb.className = 'dz-pb'; pb.innerHTML = '<i style="--v:' + (v / 100).toFixed(3) + '"></i>';
    b.insertAdjacentElement('afterend', pb);
    whenSeen(w, function () { gsap.to($('i', pb), { '--k': 1, duration: 1.4, ease: 'power2.out' }); });
  });
  // A4 · 예시 1막 장면: 재생 점이 프레임을 지나며 장면이 켜진다
  $$('.we-frames').forEach(function (fr) {
    var figs = $$(':scope > figure', fr); if (figs.length < 2) return;
    whenSeen(fr, function () { relay(fr, figs, { delay: .6, each: function (f) { roll($('figcaption b', f) || f); } }); }, 'top 78%');
  });
  // A4 · 모둠 폴더: 파일이 한 장씩 올라가고 확인 표시가 찍힌다
  $$('.we-folder').forEach(function (ol) {
    var li = $$(':scope > li', ol);
    li.forEach(function (l) { var u = hide(document.createElement('i')); u.className = 'dz-up'; l.appendChild(u); });
    whenSeen(ol, function () {
      var tl = gsap.timeline();
      li.forEach(function (l, k) {
        var u = $('.dz-up', l);
        tl.from(l, { y: -46, opacity: 0, duration: .45, ease: 'back.out(1.8)', clearProps: 'transform,opacity' }, k * .22)
          .fromTo(u, { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: .55, ease: 'power1.inOut' }, k * .22 + .3)
          .call(function (x) { x.classList.add('dz-done'); }, [l], k * .22 + .85)
          .call(function (x) { x.classList.remove('dz-done'); }, [l], k * .22 + 3.2)
          .to(u, { opacity: 0, duration: .3 }, k * .22 + .9);
      });
    });
  });
  // A4 · 이름 규칙: 파일 이름이 한 글자씩 쳐진다
  $$('.we-rules code').forEach(function (c) {
    var t = c.textContent;
    whenSeen(c, function () {
      var o = { n: 0 };
      c.style.minWidth = c.offsetWidth + 'px';
      gsap.to(o, { n: t.length, duration: Math.min(1.8, t.length * .05), delay: .3, ease: 'none', onUpdate: function () { c.textContent = t.slice(0, Math.round(o.n)) + (o.n < t.length ? '▍' : ''); }, onComplete: function () { c.textContent = t; c.style.minWidth = ''; } });
    });
  });
  // A4 · STEP 1–7: 왼쪽 진행선이 스크롤을 따라 내려가고, 닿는 STEP마다 번호가 켜진다
  $$('.we-steps').forEach(function (box) {
    gsap.fromTo(box, { '--rail': 0 }, { '--rail': 1, ease: 'none', scrollTrigger: { trigger: box, start: 'top 72%', end: 'bottom 60%', scrub: .6 } });
    $$(':scope > .we-step', box).forEach(function (st) {
      var sn = $('.we-sn', st);
      whenSeen(st, function () {
        if (sn) { gsap.from(sn, { scaleY: 0, transformOrigin: '50% 0%', duration: .55, ease: 'expo.out', clearProps: 'transform' }); roll($('b', sn), .15); }
        var lis = $$('.we-sb > ol > li', st);
        if (lis.length) gsap.from(lis, { x: 30, opacity: 0, duration: .5, stagger: .07, delay: .2, ease: 'power2.out', clearProps: 'transform,opacity' });
      }, 'top 72%');
    });
  });
  // A4 · 포스트잇 피드백: 위에서 떨어져 붙는다
  $$('.we-posts').forEach(function (w) {
    var ps = $$(':scope > p', w);
    whenSeen(w, function () { gsap.from(ps, { y: -70, opacity: 0, duration: 1.2, stagger: .2, ease: 'elastic.out(1,.55)', clearProps: 'transform,opacity' }); });
  });
  // A4 · 점검 목록: 칸마다 체크가 찍혔다 사라진다(빈 목록은 그대로)
  $$('.we-check').forEach(function (ul) {
    var li = $$(':scope > li', ul);
    whenSeen(ul, function () {
      li.forEach(function (l, k) {
        gsap.delayedCall(.25 + k * .18, function () { l.classList.add('dz-tick'); });
        gsap.delayedCall(2.2 + k * .06, function () { l.classList.remove('dz-tick'); });
      });
    });
  });
  // A4 · 등장인물: 이름이 조명처럼 켜진다
  $$('.we-cast').forEach(function (ul) {
    var li = $$(':scope > li', ul);
    whenSeen(ul, function () {
      gsap.from(li, { x: -26, opacity: 0, duration: .6, stagger: .1, ease: 'expo.out', clearProps: 'transform,opacity' });
      gsap.from($$('b', ul), { scale: 1.7, color: '#FF7A1A', transformOrigin: '0% 50%', duration: .6, stagger: .1, delay: .15, ease: 'back.out(2.4)', clearProps: 'transform,color' });
    });
  });
  // A4 · 예시 대본: 막을 고르면 장이 넘어오고, 가사가 노래방처럼 물든다
  var kara = function (panel) {
    $$('.we-ly p', panel).filter(function (p) { return !p.classList.contains('we-nt') && !p.classList.contains('we-who'); }).forEach(function (p, k) {
      var sp = p.__kara || (p.__kara = wrapIn(p, 'dz-kara'));
      var len = sp.textContent.length;
      gsap.fromTo(sp, { '--k': '0%' }, { '--k': '100%', duration: Math.min(16, Math.max(3, len / 11)), delay: .6 + k * .2, ease: 'none', overwrite: true });
    });
  };
  var turn = function (panel) {
    panel.classList.remove('in');   // 기존 CSS 등장 동작과 겹치지 않게
    p3(panel, { rotationY: -28, x: 60, transformOrigin: '0% 50%', transformPerspective: 1500, opacity: 0, duration: .8, ease: 'expo.out', clearProps: 'transform,opacity' });
    var nt = $$('.we-nt', panel); if (nt.length) gsap.from(nt, { x: -20, opacity: 0, duration: .5, delay: .3, ease: 'back.out(2)', clearProps: 'transform,opacity' });
    kara(panel);
  };
  $$('.we-acts [role="tab"]').forEach(function (b) {
    b.addEventListener('click', function () { requestAnimationFrame(function () { var p = $('.we-act[data-a="' + b.getAttribute('data-a') + '"]'); if (p && !p.hidden) turn(p); }); });
  });
  var firstAct = $('.we-act:not([hidden])');
  if (firstAct) whenSeen(firstAct, function () { kara(firstAct); }, 'top 70%');

  ScrollTrigger.sort(); ScrollTrigger.refresh();
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
