/* FUTURE SOUND 웹판 · 차례 지도(편곡 창) · 단축키 · 커튼콜 · 되감기 (2026-12-10) */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var hh = function () { var h = $('.header'); return h ? h.offsetHeight : 60; };
  var docH = function () { return document.documentElement.scrollHeight; };
  var reduce = !document.documentElement.classList.contains('m');

  /* ───── 장 목록 ───── */
  var COL = { cover: ['#8FB2FF', '#FFB37A', '#061A4D'], paper: ['#E9EFFB', '#DCE6FF', '#061A4D'], night: ['#2448A8', '#8FB2FF', '#fff'],
              cobalt: ['#0047AB', '#6E9BFF', '#fff'], tang: ['#FF7A1A', '#FF9A52', '#061A4D'], photo: ['#2F6B53', '#6FCF9C', '#fff'] };
  // 읽는 시간: 화면에 보이는 글(접힌 내용 제외) 기준, 1분에 650자
  var text = function (els) { return els.reduce(function (n, e) { return n + (e ? (e.innerText || e.textContent).replace(/\s+/g, '').length : 0); }, 0); };
  var oneLine = function (el) { return el ? (el.innerText || el.textContent).replace(/\s*\n\s*/g, ' ').trim() : ''; };
  var chaps = [];
  var build = function () {
    if (chaps.length) return;
    var cov = [$('#cover'), $('#cover-more'), $('#letter')];
    chaps.push({ el: cov[0], no: '00', title: '표지', h2: '교사는 플랫폼을 짓고, 학생은 노래를 짓는다', theme: 'cover', min: Math.max(1, Math.round(text(cov) / 650)), subs: [] });
    $$('#nav a').forEach(function (a) {
      var sec = $(a.getAttribute('href')); if (!sec) return;
      var op = $('.op', sec), h2 = $('.sec-title', sec);
      chaps.push({
        el: sec, no: a.querySelector('b').textContent, title: a.querySelector('span').textContent,
        h2: oneLine(h2), theme: op ? (op.getAttribute('data-theme') || 'paper') : 'paper',
        min: Math.max(1, Math.round(text([sec]) / 650)),
        subs: $$('h3', sec).filter(function (h) { return !h.closest('.op') && oneLine(h); })
      });
    });
  };
  var tops = function () {
    var y = window.scrollY;
    chaps.forEach(function (c, i) { c.top = i === 0 ? 0 : c.el.getBoundingClientRect().top + y; });
    chaps.forEach(function (c, i) { c.end = i + 1 < chaps.length ? chaps[i + 1].top : docH(); });
  };
  var curIdx = function () {
    var y = window.scrollY + window.innerHeight * .4, k = 0;
    chaps.forEach(function (c, i) { if (c.top <= y) k = i; });
    return k;
  };
  var go = function (t, flash) {
    var y = typeof t === 'number' ? t : t.getBoundingClientRect().top + window.scrollY - hh() + 1;
    y = Math.max(0, y);
    var far = Math.abs(y - window.scrollY);
    if (window.__lenis) window.__lenis.scrollTo(y, { duration: clamp(.7 + far / 14000, .7, 2.2), easing: function (x) { return x < .5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2; } });
    else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    if (flash && t.classList) setTimeout(function () { t.classList.remove('jumpflash'); void t.offsetWidth; t.classList.add('jumpflash'); }, Math.min(2200, 700 + far / 14));
  };

  /* ───── 차례 지도 ───── */
  var dlg = document.createElement('dialog');
  dlg.className = 'amap'; dlg.id = 'amap'; dlg.setAttribute('aria-label', '차례 지도'); dlg.setAttribute('data-lenis-prevent', '');
  document.body.appendChild(dlg);
  var wave = function (seed, n) {
    var h = '', s = seed * 9301 + 49297;
    for (var i = 0; i < n; i++) { s = (s * 9301 + 49297) % 233280; var v = .25 + .75 * Math.abs(Math.sin(i * .45 + seed)) * (.55 + .45 * s / 233280); h += '<rect x="' + (i * 100 / n + .6).toFixed(2) + '" y="' + (30 - v * 28).toFixed(1) + '" width="' + (100 / n * .55).toFixed(2) + '" height="' + (v * 28).toFixed(1) + '"/>'; }
    return h;
  };
  var paint = function () {
    build(); tops();
    var H = docH(), now = curIdx(), y = window.scrollY, view = window.innerHeight;
    var pct = Math.round(clamp(y / Math.max(1, H - view), 0, 1) * 100);
    var left = chaps.reduce(function (n, c, i) {
      if (i < now) return n;
      var f = i === now ? 1 - clamp((y + view * .4 - c.top) / Math.max(1, c.end - c.top), 0, 1) : 1;
      return n + c.min * f;
    }, 0);
    var h = '<div class="amap-in"><div class="amap-top"><p class="kicker">Arrangement · 이 호의 차례</p><h2>Future Sound Vol.01</h2>' +
      '<span class="amap-pos">지금 ' + pct + '% · 남은 읽기 약 ' + Math.max(1, Math.round(left)) + '분</span><button type="button" class="amap-x">닫기 ✕</button></div>';
    h += '<div class="amap-ruler" role="group" aria-label="전체 흐름 — 누르면 그 자리로">';
    chaps.forEach(function (c, i) {
      var col = COL[c.theme] || COL.paper;
      h += '<div class="amap-clip" data-i="' + i + '" title="' + c.no + ' ' + c.title + '" style="flex:' + Math.max(.004, (c.end - c.top) / H) + ' 1 0;background:' + col[0] + ';color:' + col[2] + '">' +
        '<b>' + c.no + '</b><svg viewBox="0 0 100 30" preserveAspectRatio="none" style="position:absolute;left:0;right:0;bottom:4px;width:100%;height:26px;fill:currentColor;opacity:.32" aria-hidden="true">' + wave(i + 1, 22) + '</svg></div>';
    });
    h += '<span class="amap-head" style="left:' + (y / Math.max(1, H) * 100).toFixed(2) + '%"></span></div>';
    h += '<div class="amap-scale"><span>처음</span><span>전체 약 ' + chaps.reduce(function (n, c) { return n + c.min; }, 0) + '분</span><span>끝</span></div>';
    h += '<ol class="amap-grid">';
    chaps.forEach(function (c, i) {
      var col = COL[c.theme] || COL.paper, prog = clamp((y + view * .4 - c.top) / Math.max(1, c.end - c.top), 0, 1);
      h += '<li class="amap-card' + (i === now ? ' now' : '') + '" style="--i:' + i + ';--c:' + col[0] + ';--c2:' + col[1] + '">' +
        '<button type="button" class="amap-go" data-i="' + i + '"><span class="amap-no">' + c.no + '</span><span class="amap-ti">' + c.title + '</span>' +
        (c.h2 ? '<span class="amap-h2">' + c.h2 + '</span>' : '') + '</button>' +
        '<div class="amap-meta"><span>약 ' + c.min + '분</span><span class="amap-bar"><span style="width:' + Math.round(prog * 100) + '%"></span></span><span>' + Math.round(prog * 100) + '%</span></div>';
      if (c.subs.length) {
        h += '<div class="amap-subs">';
        c.subs.slice(0, 5).forEach(function (s, k) { h += '<button type="button" data-i="' + i + '" data-s="' + k + '">' + oneLine(s).replace(/</g, '&lt;') + '</button>'; });
        if (c.subs.length > 5) h += '<em>외 ' + (c.subs.length - 5) + '개 꼭지</em>';
        h += '</div>';
      }
      h += '</li>';
    });
    h += '</ol><p class="amap-keys"><span><kbd>M</kbd>차례 지도</span><span><kbd>[</kbd><kbd>]</kbd>이전 · 다음 장</span><span><kbd>Esc</kbd>닫기</span></p>' +
      '<button type="button" class="amap-motion">' + (reduce ? '움직임 효과 켜기' : '움직임 효과 줄이기') + '</button></div>';
    dlg.innerHTML = h;
    return now;
  };
  var openMap = function () {
    if (typeof dlg.showModal !== 'function') return;
    var now = paint();
    dlg.showModal();
    var b = $('.amap-card.now .amap-go', dlg) || $('.amap-go', dlg);
    if (b) b.focus({ preventScroll: true });
    var card = $('.amap-card.now', dlg); if (card && card.scrollIntoView) card.scrollIntoView({ block: 'nearest' });
  };
  var closeMap = function () { if (dlg.open) dlg.close(); };
  dlg.addEventListener('click', function (e) {
    var t = e.target;
    if (t.closest('.amap-motion')) { try { localStorage.setItem('fs-motion', reduce ? 'on' : 'off'); } catch (err) {} location.reload(); return; }
    if (t === dlg || t.closest('.amap-x')) { closeMap(); return; }
    var g = t.closest('.amap-go, .amap-subs button');
    if (g) {
      var c = chaps[+g.getAttribute('data-i')], s = g.getAttribute('data-s');
      closeMap();
      // 다른 장으로 멀리 건너뛸 때는 휴대폰에서도 화면 전환 막을 쓴다
      var dest = s !== null ? c.subs[+s] : c.el, sec = c.el && c.el.matches && c.el.matches('section[data-nav]') ? c.el : null;
      if (sec && window.__screenTo && dest && Math.abs(dest.getBoundingClientRect().top) > window.innerHeight * 1.2) {
        window.__screenTo(sec, s !== null ? dest : null);
        if (s !== null && dest.classList) setTimeout(function () { dest.classList.remove('jumpflash'); void dest.offsetWidth; dest.classList.add('jumpflash'); }, 1500);
        return;
      }
      if (s !== null) go(c.subs[+s], true); else go(c.top === 0 ? 0 : c.el);
      return;
    }
    var r = t.closest('.amap-ruler');
    if (r) {
      var rc = r.getBoundingClientRect(), f = clamp((e.clientX - rc.left) / rc.width, 0, 1);
      closeMap(); go(f * docH() - window.innerHeight * .3);
    }
  });

  // 머리글 단추
  var hin = $('.header-in'), pdf = $('.tp-pdf');
  if (hin) {
    var mb = document.createElement('button');
    mb.type = 'button'; mb.className = 'tp-map'; mb.setAttribute('aria-haspopup', 'dialog'); mb.setAttribute('aria-controls', 'amap'); mb.title = '차례 지도 (M)';
    mb.innerHTML = '<svg viewBox="0 0 18 14" aria-hidden="true"><rect x="0" y="1" width="9" height="3" rx="1.2" fill="#0047AB"/><rect x="10" y="1" width="8" height="3" rx="1.2" fill="#8FB2FF"/><rect x="0" y="5.5" width="5" height="3" rx="1.2" fill="#FF7A1A"/><rect x="6" y="5.5" width="12" height="3" rx="1.2" fill="#0047AB"/><rect x="0" y="10" width="13" height="3" rx="1.2" fill="#8FB2FF"/><rect x="14" y="10" width="4" height="3" rx="1.2" fill="#FF7A1A"/></svg><span>차례</span><kbd>M</kbd>';
    if (pdf) hin.insertBefore(mb, pdf); else hin.appendChild(mb);
    mb.addEventListener('click', openMap);
  }

  // 단축키
  var typing = function (t) { return t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)); };
  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
    var z = $('#zoomDlg'); if (z && z.open) return;
    if (e.code === 'KeyM') { e.preventDefault(); if (dlg.open) closeMap(); else openMap(); return; }
    if (dlg.open) return;
    if (e.code === 'BracketLeft' || e.code === 'BracketRight') {
      build(); tops();
      var k = curIdx(), c = chaps[k], y = window.scrollY + hh() + 4;
      var to = e.code === 'BracketRight' ? k + 1 : (y - c.top > window.innerHeight * .5 ? k : k - 1);
      to = clamp(to, 0, chaps.length - 1);
      e.preventDefault(); go(to === 0 ? 0 : chaps[to].el);
    }
  });

  /* ───── A4 예시 대본: 막 고르기 ───── */
  var aTabs = $$('.we-acts [role="tab"]'), aPanels = $$('.we-act'), rT = 0;
  var showAct = function (b, focus) {
    aTabs.forEach(function (x) { var on = x === b; x.setAttribute('aria-selected', on ? 'true' : 'false'); x.tabIndex = on ? 0 : -1; });
    aPanels.forEach(function (p) {
      var on = p.getAttribute('data-a') === b.getAttribute('data-a');
      p.hidden = !on; if (on) { p.classList.remove('in'); void p.offsetWidth; p.classList.add('in'); }
    });
    if (focus) b.focus();
    clearTimeout(rT); rT = setTimeout(function () { if (window.ScrollTrigger) ScrollTrigger.refresh(); }, 150);
  };
  aTabs.forEach(function (b, i) {
    b.tabIndex = i ? -1 : 0;
    b.addEventListener('click', function () { showAct(b); });
    b.addEventListener('keydown', function (e) {
      var k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!k) return;
      e.preventDefault(); showAct(aTabs[(i + k + aTabs.length) % aTabs.length], true);
    });
  });
  window.addEventListener('beforeprint', function () { aPanels.forEach(function (p) { p.hidden = false; }); });
  window.addEventListener('afterprint', function () { var sel = $('.we-acts [aria-selected="true"]'); if (sel) showAct(sel); });

  /* ───── 커튼콜 ───── */
  var fin = $('#fin');
  if (fin) {
    var addTimes = function () {
      build();
      $$('.fin-side a', fin).forEach(function (a) {
        var c = chaps.filter(function (x) { return x.el && '#' + x.el.id === a.getAttribute('href'); })[0];
        if (c && !$('small', a)) { var sm = document.createElement('small'); sm.textContent = '약 ' + c.min + '분'; a.appendChild(sm); }
      });
    };
    if (document.readyState === 'complete') addTimes(); else window.addEventListener('load', addTimes);
    var spin = $('.fin-spin', fin), rot = 0;
    if (window.gsap && window.ScrollTrigger && !reduce) {
      gsap.to(spin, { rotation: 540, ease: 'none', scrollTrigger: { trigger: fin, start: 'top bottom', end: 'bottom top', scrub: .5 } });
      gsap.from($$('.fin-side li', fin), { x: -24, opacity: 0, duration: .6, stagger: .05, ease: 'power3.out', scrollTrigger: { trigger: $('.fin-sides', fin), start: 'top 85%', once: true } });
      gsap.from('.fin-vinyl', { xPercent: 30, rotation: -90, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: fin, start: 'top 70%', once: true } });
    }
    // 되감기
    var fx = document.createElement('div'); fx.className = 'rwfx'; fx.setAttribute('aria-hidden', 'true'); fx.innerHTML = '<b><span>◀◀</span>REWIND</b><i></i><small>처음으로 되감는 중</small>';
    document.body.appendChild(fx);
    var tc = $('i', fx), busy = false;
    var total = function () { build(); return chaps.reduce(function (n, c) { return n + c.min; }, 0) * 60; };
    var stamp = function (s) { s = Math.max(0, Math.round(s)); var m = Math.floor(s / 60), r = s % 60; return '00:' + (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r; };
    var rb = $('.fin-rw', fin);
    if (rb) rb.addEventListener('click', function () {
      if (busy) return; busy = true;
      var T = total(), H0 = Math.max(1, docH() - window.innerHeight), d = clamp(1 + window.scrollY / 26000, 1.2, 2.8);
      fin.classList.add('rw-on'); fx.classList.add('on');
      var lag = 260;
      if (window.gsap && !reduce) gsap.to(spin, { rotation: '-=1440', duration: d, ease: 'power2.inOut' });
      var raf, tickTc = function () { tc.textContent = stamp(window.scrollY / H0 * T); raf = requestAnimationFrame(tickTc); }; tickTc();
      var done = function () {
        if (!busy) return; busy = false; cancelAnimationFrame(raf); tc.textContent = stamp(0);
        setTimeout(function () { fx.classList.add('out'); fx.classList.remove('on'); fin.classList.remove('rw-on'); setTimeout(function () { fx.classList.remove('out'); }, 700); }, 200);
        if (window.__heroStrike) for (var i = 0; i < 7; i++) setTimeout(window.__heroStrike, 300 + i * 130);
        if (location.hash) history.replaceState(null, '', location.pathname + location.search);
      };
      setTimeout(function () {
        if (window.__lenis) window.__lenis.scrollTo(0, { duration: d, easing: function (x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }, onComplete: done });
        else window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      }, reduce ? 0 : lag);
      setTimeout(done, d * 1000 + lag + 500);
    });
    var sh = $('.fin-share', fin);
    if (sh) sh.addEventListener('click', function () {
      var data = { title: 'FUTURE SOUND Vol.01 — 교사가 짓는 음악 수업', text: '뮤지컬리너스에서 실시간 악보까지 · 디지털미래음악연구회', url: location.href.split('#')[0] };
      var o = sh.textContent, done = function (m) { sh.textContent = m; setTimeout(function () { sh.textContent = o; }, 1800); };
      if (navigator.share) { navigator.share(data).catch(function () {}); return; }
      if (navigator.clipboard) navigator.clipboard.writeText(data.url).then(function () { done('주소를 복사했습니다'); }, function () { done(data.url); });
      else done(data.url);
    });
  }
})();
