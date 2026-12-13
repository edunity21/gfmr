/* FUTURE SOUND 웹판 · 앞 장들의 전용 장면 (2026-12-10)
   01 스토리 · 02 플랫폼 · 04 악보 · 05 작품 · 06 적용 장에 앞부분(표지·장면 고리·연대표)과 같은 무게의 장면을 둔다.
   글자는 쪼개지 않는다(붙여 둔 끝 글자가 벌어지지 않게). 평가·A3·A4 장은 deep.js가 맡는다. */
(function () {
  'use strict';
  var html = document.documentElement;
  // 03장 고정 그림은 장 안 바로가기 칩 줄 아래에 붙는다(칩 줄이 그림 윗부분을 가리지 않게)
  var demoSec = document.getElementById('demo');
  var setL = function () { var l = demoSec && demoSec.querySelector('.lnb'); if (l) demoSec.style.setProperty('--lnbh', l.offsetHeight + 'px'); };
  setL(); window.addEventListener('resize', setL);
  if (!html.classList.contains('m') || !window.gsap || !window.ScrollTrigger) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var hh = function () { var h = $('.header'); return h ? h.offsetHeight : 60; };
  var lnbH = function (sec) { var l = sec && $('.lnb', sec); return l ? l.offsetHeight : 0; };
  var mm = gsap.matchMedia();

  // 다른 등장 동작이 이미 걸어 둔 움직임을 끝 상태로 보내고 걷어 낸다(한 요소를 두 장면이 동시에 움직이지 않게)
  var release = function (els) {
    ScrollTrigger.getAll().forEach(function (st) {
      var a = st.animation; if (!a || !a.targets) return;
      var hit = a.targets().some(function (t) { return t && t.nodeType === 1 && els.some(function (e) { return e === t || e.contains(t); }); });
      if (hit) { a.progress(1); st.kill(); a.kill(); }
    });
    gsap.set(els, { clearProps: 'transform,opacity' });
  };

  /* ───── 01 · 받아 쓰는 수업 → 고쳐 쓰는 수업: 지워 쓰고 고쳐 쓴다 ───── */
  var ba = $('#story .ba');
  if (ba) {
    var bl = $$('.ba-col:not(.after) li', ba), al = $$('.ba-col.after li', ba), arr = $('.ba-arrow', ba);
    ba.classList.add('cx-ba');
    var t1 = gsap.timeline({ scrollTrigger: { trigger: ba, start: 'top 80%', end: 'bottom 42%', scrub: .7 } });
    t1.fromTo(arr, { '--cx-a': 0 }, { '--cx-a': 1, duration: bl.length + .6, ease: 'none' }, 0);
    bl.forEach(function (li, i) {
      t1.fromTo(li, { '--cx-s': 0 }, { '--cx-s': 1, duration: .7, ease: 'power1.inOut' }, i)
        .to(li, { opacity: .42, duration: .3 }, i + .55);
      if (al[i]) t1.fromTo(al[i], { x: -36, opacity: 0 }, { x: 0, opacity: 1, duration: .6, ease: 'power2.out' }, i + .45)
        .fromTo(al[i], { '--cx-c': 0 }, { '--cx-c': 1, duration: .3, ease: 'back.out(3)' }, i + .9);
    });
  }

  /* ───── 02 · 칸이 모이면 대본, 대본이 이어지면 뮤지컬: 흩어진 칸이 모여 막이 된다 ───── */
  var fl = $('#platform .flow');
  if (fl) {
    var r5 = $$('.r5 > span', fl), r6 = $$('.r6 > span', fl), sc = $('.scene', fl), fin = $('.final', fl), ar = $$('.flow-arrow', fl), lab = $('.flow-lab', fl);
    release([fl].concat($$(':scope > *', fl)));
    fl.classList.add('cx-flow');
    var P5 = [[-40, 70, -16], [-20, 150, 12], [10, 40, -8], [30, 130, 18], [60, 60, -14]];
    var build = function (pin) {
      var wrap = fl.closest('.flow-wrap') || fl;
      var t = gsap.timeline({ scrollTrigger: pin
        ? { trigger: wrap, start: function () { return 'top ' + (hh() + lnbH($('#platform')) + 28); }, end: '+=110%', pin: wrap, scrub: .8, anticipatePin: 1 }
        : { trigger: fl, start: 'top 78%', end: 'bottom 55%', scrub: .8 } });
      if (lab) t.from(lab, { opacity: 0, y: -10, duration: .3 }, 0);
      t.from(r5, { x: function (k) { return P5[k % 5][0]; }, y: function (k) { return P5[k % 5][1]; }, 
                   scale: .92, opacity: 1, duration: 1, stagger: .06, ease: 'power3.out' }, .1)
       .from(ar[0], { scaleY: 0, opacity: 0, transformOrigin: '50% 0%', duration: .3 })
       .fromTo(r5, { '--cx-m': 0 }, { '--cx-m': 1, duration: .3, stagger: .04 }, '<')
       .from(sc, { scale: 1.5, opacity: 0, duration: .45, ease: 'back.out(2.2)' })
       .fromTo(sc, { '--cx-st': 0 }, { '--cx-st': 1, duration: .25 })
       .from(ar[1], { scaleY: 0, opacity: 0, transformOrigin: '50% 0%', duration: .3 })
       .from(r6, { y: 34, opacity: 0, duration: .55, stagger: .09, ease: 'power3.out' })
       .from(ar[2], { scaleY: 0, opacity: 0, transformOrigin: '50% 0%', duration: .3 })
       .from(fin, { y: 40, scale: .86, opacity: 0, duration: .5, ease: 'back.out(1.7)' })
       .fromTo(fin, { '--cx-g': 0 }, { '--cx-g': 1, duration: .35 });
      return t;
    };
    mm.add('(min-width: 900px)', function () { build(true); });
    mm.add('(max-width: 899px)', function () { build(false); });
  }

  /* ───── 03 · 여덟 화면 따라가기: 단계가 바뀌면 화면이 책장처럼 넘어오고, 단계 번호가 굴러 바뀐다 ───── */
  var sfig = $('#demo .scrolly-fig'), simg = $('#stepImg'), steps = $$('#demo .step');
  if (sfig && simg && steps.length) {
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var badge = document.createElement('div'); badge.className = 'cx-stepno'; badge.setAttribute('aria-hidden', 'true');
    badge.innerHTML = '<span class="cx-sn"><b>01</b></span><small>/ ' + pad(steps.length) + '</small>';
    sfig.appendChild(badge);
    var bn = $('b', badge), lastI = 0;
    var mo = new MutationObserver(function () {
      var i = -1; steps.forEach(function (st, k) { if (st.classList.contains('on')) i = k; });
      if (i < 0 || i === lastI) return;
      var dir = i > lastI ? 1 : -1; lastI = i;
      gsap.fromTo(simg, { rotationY: dir * -22, x: dir * 26, transformPerspective: 1300, transformOrigin: dir > 0 ? '0% 50%' : '100% 50%' },
        { rotationY: 0, x: 0, duration: .75, delay: .14, ease: 'expo.out', clearProps: 'transform' });
      gsap.timeline().to(bn, { yPercent: -dir * 100, opacity: 0, duration: .18, ease: 'power2.in' })
        .add(function () { bn.textContent = pad(i + 1); })
        .fromTo(bn, { yPercent: dir * 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .32, ease: 'back.out(2)' });
    });
    steps.forEach(function (st) { mo.observe(st, { attributes: true, attributeFilter: ['class'] }); });
  }

  /* ───── 04 · 악보 한 장: 빠르기대로 뛰는 박, 노래방처럼 물드는 노랫말, 박에 맞춰 켜지는 코드 ───── */
  var side = $('#score .score-side');
  if (side) {
    $$('.score-meta span', side).forEach(function (s) {
      var m = s.textContent.match(/♩\s*=\s*(\d+)/);
      if (m) { s.classList.add('cx-tempo'); s.style.setProperty('--beat', (60 / +m[1]).toFixed(3) + 's'); s.insertAdjacentHTML('afterbegin', '<i aria-hidden="true"></i>'); }
    });
    var lp = $('.lyrics p:last-child', side);
    if (lp && !lp.querySelector('.cx-ln')) {
      var lines = lp.innerHTML.split(/<br\s*\/?>/i);
      lp.innerHTML = lines.map(function (l) { return '<span class="cx-ln">' + l.trim() + '</span>'; }).join('<br>');
      var ln = $$('.cx-ln', lp);
      lp.classList.add('cx-ly');
      var t4 = gsap.timeline({ scrollTrigger: { trigger: lp, start: 'top 78%', end: '+=420', scrub: .6 } });
      ln.forEach(function (s, i) { t4.fromTo(s, { '--p': '0%' }, { '--p': '100%', duration: 1, ease: 'none' }, i); });
    }
    $$('.chords code', side).forEach(function (c) {
      if (c.querySelector('.cx-ch')) return;
      c.innerHTML = c.textContent.split(/(\s+│\s+|\s+)/).map(function (p) {
        if (!p.trim()) return p; if (p.indexOf('│') >= 0) return '<span class="cx-bar">' + p + '</span>';
        return '<span class="cx-ch">' + p + '</span>';
      }).join('');
    });
    var chs = $$('.chords .cx-ch', side);
    var beat = 60 / 92;
    if (chs.length) gsap.from(chs, { scale: .5, y: 8, opacity: 0, duration: .35, ease: 'back.out(3)', stagger: beat / 4,
      scrollTrigger: { trigger: $('.chords', side), start: 'top 82%', once: true },
      onStart: function () { side.classList.add('cx-play'); }, onComplete: function () { side.classList.remove('cx-play'); } });
  }

  /* ───── 05 · 작품: 큰 화면에서는 가로로 흐르는 전시 벽 ───── */
  var works = $('#works .works');
  if (works) {
    mm.add('(min-width: 1100px) and (min-height: 620px)', function () {
      var cards = $$('.work', works);
      // 고정은 바깥 틀(본문 폭)에 걸고, 안쪽 띠만 화면 끝까지 넓힌다(고정된 틀이 본문 폭으로 잘리지 않게)
      var out = document.createElement('div'); out.className = 'cx-hz-o';
      var pin = document.createElement('div'); pin.className = 'cx-hz';
      works.parentNode.insertBefore(out, works); out.appendChild(pin); pin.appendChild(works);
      var bar = document.createElement('div'); bar.className = 'cx-hz-bar'; bar.setAttribute('aria-hidden', 'true');
      bar.innerHTML = '<span class="cx-hz-n"><b>01</b> / ' + String(cards.length).padStart(2, '0') + '</span><span class="cx-hz-t"><i></i></span><span class="cx-hz-h">스크롤하면 작품이 옆으로 흐릅니다</span>';
      out.appendChild(bar);
      var fillEl = $('.cx-hz-t i', bar), nEl = $('.cx-hz-n b', bar);
      // 고정된 동안 카드와 진행 막대가 한 화면에 다 들어오는 가장 넓은 카드 폭을 찾는다(글꼴이 늦게 와도 다시 잰다)
      var room = function () { return window.innerHeight - hh() - lnbH($('#works')) - 36; };
      var need = function () { return pin.offsetHeight + bar.offsetHeight + 24; };   // 고정된 바깥 틀은 높이가 묶이므로 안쪽 띠와 막대로 잰다
      var fits = function (w) { pin.style.setProperty('--cx-w', w + 'px'); return need() <= room(); };
      var fit = function () { var lo = 300, hi = 640; if (fits(hi)) lo = hi; else for (var q = 0; q < 8; q++) { var mid = Math.round((lo + hi) / 2); if (fits(mid)) lo = mid; else hi = mid; } fits(lo); return need() <= room(); };
      if (!fit()) { out.parentNode.insertBefore(works, out); out.remove(); return; }
      release(cards);
      ScrollTrigger.addEventListener('refreshInit', fit);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
      var dist = function () { var cs = getComputedStyle(pin); return Math.max(0, works.scrollWidth - (pin.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight))); };
      var tw = gsap.to(works, { x: function () { return -dist(); }, ease: 'none',
        scrollTrigger: { trigger: out, start: function () { return 'top ' + (hh() + lnbH($('#works')) + 18); }, end: function () { return '+=' + dist(); },
          pin: out, scrub: .7, anticipatePin: 1, invalidateOnRefresh: true,
          onUpdate: function (s) {
            fillEl.style.transform = 'scaleX(' + s.progress.toFixed(3) + ')';
            var k = Math.min(cards.length - 1, Math.round(s.progress * (cards.length - 1)));
            nEl.textContent = String(k + 1).padStart(2, '0');
            curK = k;
            cards.forEach(function (c, j) { c.classList.toggle('cx-on', j === k); });
          } } });
      // 장 안 바로가기 칩: 고정된 동안에는 지금 보이는 작품을 켜고, 누르면 그 작품이 오도록 가로 위치로 보낸다
      var lnav = $('#works .lnb'), curK = 0, wst = tw.scrollTrigger;
      if (lnav) {
        lnav.__pick = function () { return wst.isActive ? curK : (wst.progress >= 1 ? cards.length - 1 : null); };
        var onChip = function (e) {
          var a = e.target.closest && e.target.closest('#works .lnb a'); if (!a) return;
          var k = $$('#works .lnb a').indexOf(a); if (k < 0) return;
          e.preventDefault(); e.stopPropagation();
          var y = wst.start + (wst.end - wst.start) * (k / Math.max(1, cards.length - 1)) + 2;
          if (window.__lenis) window.__lenis.scrollTo(y, { duration: 1.2 }); else window.scrollTo({ top: y, behavior: 'smooth' });
        };
        window.addEventListener('click', onChip, true);
      }
      // 카드 안 그림은 흐르는 방향과 반대로 조금 밀려 깊이가 생긴다
      cards.forEach(function (c) {
        var im = $$('.yt img, .gal img', c)[0]; if (!im) return;
        gsap.fromTo(im, { xPercent: 6, scale: 1.12 }, { xPercent: -6, scale: 1.12, ease: 'none',
          scrollTrigger: { trigger: c, containerAnimation: tw, start: 'left right', end: 'right left', scrub: true } });
      });
      return function () {
        ScrollTrigger.removeEventListener('refreshInit', fit);
        if (lnav) { lnav.__pick = null; window.removeEventListener('click', onChip, true); }
        out.parentNode.insertBefore(works, out); out.remove();
        gsap.set(works, { clearProps: 'transform' });
        cards.forEach(function (c) { c.classList.remove('cx-on'); });
      };
    });
  }

  /* ───── 06 · 준비물: 노트북 → 건반 → 태블릿 → 계정이 한 줄로 이어진다 ───── */
  var kit = $('#apply .kit');
  if (kit) {
    var kd = $$(':scope > div', kit);
    kit.classList.add('cx-kit');
    var t6 = gsap.timeline({ scrollTrigger: { trigger: kit, start: 'top 78%', end: 'bottom 50%', scrub: .6 } });
    t6.fromTo(kit, { '--cx-k': 0 }, { '--cx-k': 1, duration: kd.length, ease: 'none' }, 0);
    kd.forEach(function (d, i) { t6.fromTo(d, { '--cx-on': 0 }, { '--cx-on': 1, duration: .25 }, i + .3); });
  }

  /* ───── 06 · 시작 체크리스트: 다 채우면 음표가 터지고 '준비 끝' ───── */
  var cl = $('#apply .checklist'), boxes = $$('#checklist input');
  if (cl && boxes.length) {
    var ready = document.createElement('p'); ready.className = 'cx-ready'; ready.setAttribute('role', 'status');
    ready.textContent = '준비 끝! 이제 첫 차시를 시작해 보세요.';
    cl.appendChild(ready);
    var cnt = $('#checkCount');
    var allOn = function () { return boxes.every(function (b) { return b.checked; }); };
    var sync = function () { cl.classList.toggle('cx-done', allOn()); };
    var burst = function () {
      var r = cl.getBoundingClientRect(), G = ['♪', '♫', '♩', '♬'], C = ['#0047AB', '#FF7A1A', '#2F6FDE', '#FFB37A'];
      for (var i = 0; i < 18; i++) {
        var n = document.createElement('span'); n.className = 'cx-note'; n.textContent = G[i % 4]; n.style.color = C[i % 4];
        cl.appendChild(n);
        var a = (i / 18) * Math.PI * 2 + Math.random() * .3, d = 90 + Math.random() * Math.min(260, r.width * .45);
        gsap.fromTo(n, { x: r.width * .5, y: r.height * .55, scale: .4, opacity: 1, rotation: 0 },
          { x: r.width * .5 + Math.cos(a) * d, y: r.height * .55 + Math.sin(a) * d * .7 - 40, scale: 1 + Math.random() * .6, rotation: (Math.random() - .5) * 120,
            opacity: 0, duration: 1.3 + Math.random() * .5, ease: 'power3.out', onComplete: function () { this.targets()[0].remove(); } });
      }
    };
    boxes.forEach(function (b) {
      b.addEventListener('change', function () {
        if (cnt) gsap.fromTo(cnt, { scale: 1.35, color: '#FF7A1A' }, { scale: 1, color: '', duration: .45, ease: 'back.out(3)', clearProps: 'color,transform' });
        var was = cl.classList.contains('cx-done'); sync();
        if (!was && allOn()) burst();
      });
    });
    sync();
  }

  /* ───── 본문 높이가 바뀌면(펼치기·탭·늦게 오는 그림) 장면들의 시작 위치를 다시 잰다 ─────
     다시 재지 않으면 아래 장의 첫 화면이 예전 위치에서 고정되어 펼친 본문과 겹친다. */
  if ('ResizeObserver' in window) {
    var roT = 0, seen = new WeakMap(), lastR = 0;
    ScrollTrigger.addEventListener('refresh', function () { lastR = performance.now(); });
    var ro = new ResizeObserver(function (es) {
      var changed = es.some(function (e) {
        var h = Math.round(e.contentRect.height), was = seen.get(e.target); seen.set(e.target, h);
        return was !== undefined && Math.abs(h - was) > 2;
      });
      // 방금(같은 순간) 다시 잰 변화라면 또 재지 않는다(느린 휴대폰에서 두 번 재며 멈칫하지 않게)
      if (!changed || performance.now() - lastR < 200) return;
      clearTimeout(roT);
      roT = setTimeout(function () { if (!ScrollTrigger.isRefreshing) ScrollTrigger.refresh(); }, 220);
    });
    $$('main section > .wrap').forEach(function (w) { ro.observe(w); });
  }

  ScrollTrigger.sort();
  ScrollTrigger.refresh();
})();
