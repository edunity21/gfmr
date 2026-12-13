/* FUTURE SOUND Vol.01 — 웹판 동작 */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* 1. 단락 마지막 줄에 한 글자만 남지 않도록 끝 세 글자를 붙여 둔다 */
  $$('p, li, dd, figcaption, .cap').forEach(function (el) {
    if (el.querySelector('p, li, dd')) return;
    var d = getComputedStyle(el).display;
    if (d.indexOf('flex') > -1 || d.indexOf('grid') > -1) return;
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), last = null, n;
    while ((n = w.nextNode())) { if (n.nodeValue.trim()) last = n; }
    if (!last) return;
    var t = last.nodeValue, m = t.match(/\S{1,3}\s*$/);
    if (!m || el.textContent.trim().length < 8) return;
    var cut = t.length - m[0].length, span = document.createElement('span');
    span.className = 'nw'; span.textContent = t.slice(cut);
    last.nodeValue = t.slice(0, cut);
    last.parentNode.insertBefore(span, last.nextSibling);
  });

  /* 2. 장 메뉴: 지금 읽는 장 표시 */
  var nav = $('#nav'), links = $$('#nav a');
  var setActive = function (id) {
    links.forEach(function (a) {
      var on = a.getAttribute('href') === '#' + id;
      a.classList.toggle('on', on);
      if (on && nav.scrollWidth > nav.clientWidth) {
        var x = a.offsetLeft - nav.clientWidth / 2 + a.clientWidth / 2;
        nav.scrollTo({ left: x, behavior: 'smooth' });
      }
    });
  };
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) setActive(e.target.id); });
    }, { rootMargin: '-40% 0px -55% 0px' });
    $$('[data-nav]').forEach(function (s) { spy.observe(s); });
    var coverIo = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) setActive('cover'); });
    }, { rootMargin: '-40% 0px -55% 0px' });
    coverIo.observe($('#cover'));
  }

  /* 3. (고정 버튼 자리 — 배경음악 SOUND SHELTER) */

  /* 3-1. 왼쪽 위 FUTURE SOUND 로고: 누르면 맨 첫 화면(표지)으로 — 머리글이 sticky라 #top 앵커로는 움직이지 않음 */
  var logo = $('.header .logo');
  if (logo) logo.addEventListener('click', function (e) {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  });

  /* 4. 실시간 악보 스크롤텔링 */
  var stepImg = $('#stepImg'), stepCap = $('#stepCap'), dots = $$('#stepDots i'), steps = $$('.step');
  var cur = -1;
  var showStep = function (i) {
    if (i === cur) return; cur = i;
    var s = steps[i];
    steps.forEach(function (x, k) { x.classList.toggle('on', k === i); });
    dots.forEach(function (x, k) { x.classList.toggle('on', k === i); });
    stepImg.classList.add('fade');
    setTimeout(function () {
      stepImg.src = s.getAttribute('data-img');
      stepImg.alt = s.getAttribute('data-cap') + ' 화면';
      stepCap.textContent = s.getAttribute('data-cap');
      stepImg.classList.remove('fade');
    }, 160);
  };
  steps.forEach(function (s) { var im = new Image(); im.src = s.getAttribute('data-img'); });
  if ('IntersectionObserver' in window && steps.length) {
    var so = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) showStep(steps.indexOf(e.target)); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach(function (s) { so.observe(s); });
  }
  if (steps.length) { steps[0].classList.add('on'); dots[0] && dots[0].classList.add('on'); cur = 0; }

  /* 5. 누르면 재생되는 영상 — 영상이 시작되면 배경 음악은 잠시 멈춘다 */
  var hushBGM = function () {
    try { if (window.FutureSoundBGM && window.FutureSoundBGM.pause) window.FutureSoundBGM.pause(); } catch (e) {}
  };
  var embed = function (b, id, label) {
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&playsinline=1';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true; f.title = label || '영상';
    b.innerHTML = ''; b.appendChild(f); b.style.cursor = 'default';
    b.classList.add('playing'); hushBGM();
  };
  $$('.yt:not([data-act-player])').forEach(function (b) {
    b.addEventListener('click', function () {
      embed(b, b.getAttribute('data-yt'), b.getAttribute('aria-label'));
    }, { once: true });
  });

  /* 5-1. 고화질 썸네일이 아직 없는 영상은 기본 썸네일로 바꾼다 */
  var thumbFix = function (img) {
    var swap = function () {
      if (!/maxres/.test(img.src)) return;
      img.src = img.src.replace(/maxres[^/]*\.jpg/, 'hqdefault.jpg');
    };
    var check = function () { if (img.naturalWidth && img.naturalWidth <= 120) swap(); };
    img.addEventListener('load', check); img.addEventListener('error', swap);
    if (img.complete) check();
  };
  $$('.yt img').forEach(thumbFix);

  /* 5-2. 뮤지컬리너스 6막 전편 — 막을 고르면 같은 화면에서 바뀐다 */
  var actsBox = $('#acts');
  if (actsBox) {
    var aPlayer = $('[data-act-player]', actsBox), aList = $$('.act', actsBox);
    var aInfo = $('.act-info', actsBox), aPrev = $('#actPrev'), aNext = $('#actNext');
    var aCur = 0;
    var glue = function (el, t) {   // 마지막 두 낱말을 붙여 한 글자 줄을 막는다
      var k = t.lastIndexOf(' ');
      el.textContent = k > 0 ? t.slice(0, k) + ' ' + t.slice(k + 1) : t;
    };
    var cover = function (d) {
      aPlayer.classList.remove('playing'); aPlayer.style.cursor = '';
      var src = d.thumb || ('https://i.ytimg.com/vi/' + d.yt + '/maxresdefault.jpg');   // 유튜브 썸네일이 아직 없는 막은 직접 만든 장면 사진
      aPlayer.innerHTML = '<img src="' + src + '" alt="뮤지컬리너스 ' + d.no + '막 「' + d.title + '」 영상 장면" decoding="async"><span class="play" aria-hidden="true"></span><span class="yt-label">눌러서 재생</span>';
      thumbFix($('img', aPlayer));
    };
    var setAct = function (i, keepPlaying) {
      i = Math.max(0, Math.min(aList.length - 1, i));
      var d = aList[i].dataset, wasPlaying = aPlayer.classList.contains('playing');
      aCur = i;
      aList.forEach(function (a, k) { a.setAttribute('aria-current', k === i ? 'true' : 'false'); });
      aPlayer.setAttribute('data-yt', d.yt);
      aPlayer.setAttribute('aria-label', '뮤지컬리너스 ' + d.no + '막 「' + d.title + '」 재생');
      $('#actNo').textContent = d.no; $('#actTime').textContent = d.time;
      $('#actTitle').textContent = '「' + d.title + '」';
      glue($('#actScene'), d.scene); glue($('#actBeat'), d.beat);
      $('#actGenre').textContent = d.genre; $('#actYt').href = 'https://youtu.be/' + d.yt;
      aPrev.disabled = i === 0; aNext.disabled = i === aList.length - 1;
      aInfo.classList.remove('swap'); void aInfo.offsetWidth; aInfo.classList.add('swap');
      if (wasPlaying && keepPlaying) embed(aPlayer, d.yt, aPlayer.getAttribute('aria-label'));
      else cover(d);
    };
    aPlayer.addEventListener('click', function () {
      if (!aPlayer.classList.contains('playing')) embed(aPlayer, aPlayer.getAttribute('data-yt'), aPlayer.getAttribute('aria-label'));
    });
    aList.forEach(function (a, k) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        if (k === aCur) { if (!aPlayer.classList.contains('playing')) aPlayer.click(); return; }
        setAct(k, true);
        if (window.innerWidth <= 760) aPlayer.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });
    aPrev.addEventListener('click', function () { setAct(aCur - 1, true); });
    aNext.addEventListener('click', function () { setAct(aCur + 1, true); });
    aPrev.disabled = true;
  }

  /* 6. 작품 장면 바꿔 보기 */
  $$('.gal').forEach(function (g) {
    var main = $('.gal-main', g), bs = $$('.gal-thumbs button', g);
    bs.forEach(function (b) {
      b.addEventListener('click', function () {
        main.src = b.getAttribute('data-src');
        bs.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      });
    });
  });

  /* 7. 크게 보기 — 그림을 누르면 화면 가득, 같은 묶음의 그림은 넘겨 보기 */
  var dlg = $('#zoomDlg'), zImg = $('#zoomImg'), zTog = $('#zoomToggle');
  var capOf = function (el) {
    var f = el.closest('figure'), c = f && f.querySelector('figcaption');
    var t = el.getAttribute('data-title') || (c ? c.textContent : '') || el.getAttribute('alt') || '';
    return t.replace(/\s+/g, ' ').trim();
  };
  // 본문 그림에 크게 보기를 붙인다(링크·단추 안의 그림, 로고·QR, 표지·장 오프너는 빼고)
  $$('main img').forEach(function (im) {
    if (im.hasAttribute('data-zoom') || im.closest('a, button, .hero, .op, .df-hero, .yt, .gal-thumbs, .lsm, .scn, .cin, .book3d, .mf, .stk, .yr, .nws, section.nm, .act-th, .qs-img, .about-mark, .mobile-qr, .foot-logos')) return;
    var src = im.getAttribute('src') || '', w = +(im.getAttribute('width') || 999);
    if (/logo|qr|icon|\.svg/i.test(src) || w < 140) return;
    im.setAttribute('data-zoom', src); im.setAttribute('data-title', capOf(im));
    im.setAttribute('tabindex', '0'); im.setAttribute('role', 'button');
    im.setAttribute('aria-label', '그림 크게 보기 — ' + (im.getAttribute('alt') || ''));
  });
  var groupOf = function (b) {
    if (b.id === 'stepImg') return $$('.step').map(function (s) { return { src: s.getAttribute('data-img'), title: '실시간 악보 · ' + s.getAttribute('data-cap') }; });
    var gal = b.closest('.gal');
    if (gal) return $$('.gal-thumbs button', gal).map(function (t) { var i = t.querySelector('img'); return { src: t.getAttribute('data-src'), title: capOf(b) || (i && i.alt) || '' }; });
    var host = b.closest('.df-album') || b.closest('section[id]') || document.body;
    return $$('[data-zoom]', host).filter(function (x) { return !x.closest('.gal') && x.id !== 'stepImg' && (host.classList.contains('df-album') || !x.closest('.df-album')); })
      .map(function (x) { var sc = !x.getAttribute('data-title') && x.tagName === 'BUTTON'; return { src: x.getAttribute('data-zoom'), title: x.getAttribute('data-title') || (sc ? '「우리들의 아침」 밴드 총보' : capOf(x)), score: sc, el: x }; });
  };
  var LB = { list: [], i: 0 };
  var reduceM = !document.documentElement.classList.contains('m');
  if (dlg) {
    var bar = $('.zoom-bar', dlg), zt = $('.zoom-bar span', dlg), zBody = $('.zoom-body', dlg);
    var zNav = document.createElement('div'); zNav.className = 'zoom-nav';
    zNav.innerHTML = '<button type="button" class="zp" aria-label="이전 그림">‹</button><b class="zc" aria-live="polite"></b><button type="button" class="zn" aria-label="다음 그림">›</button>';
    bar.insertBefore(zNav, bar.lastElementChild);
    var zCap = document.createElement('p'); zCap.className = 'zoom-cap'; dlg.appendChild(zCap);
    var show = function (i, dir, from) {
      var n = LB.list.length; LB.i = (i + n) % n;
      var it = LB.list[LB.i];
      zt.textContent = it.title || '크게 보기';
      zCap.textContent = n > 1 && it.title ? it.title : '';
      zNav.hidden = n < 2; $('.zc', zNav).textContent = (LB.i + 1) + ' / ' + n;
      zImg.classList.remove('big'); dlg.classList.remove('big-on'); zTog.textContent = '더 크게';
      zImg.classList.toggle('photo', !it.score);
      zImg.alt = (it.title || '그림') + ' 확대';
      var go = function () {
        if (reduceM || !zImg.animate) return;
        if (from) {
          var a = from.getBoundingClientRect(), b = zImg.getBoundingClientRect();
          if (a.width && b.width) zImg.animate([{ transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px) scale(' + (a.width / b.width) + ',' + (a.height / b.height) + ')', opacity: .6 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.2,.7,.1,1)' });
        } else if (dir) zImg.animate([{ transform: 'translateX(' + (dir * 46) + 'px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 360, easing: 'cubic-bezier(.2,.7,.1,1)' });
      };
      if (zImg.getAttribute('src') === it.src && zImg.complete) { requestAnimationFrame(go); return; }
      zImg.style.opacity = 0;
      zImg.onload = function () { zImg.style.opacity = ''; zBody.scrollTop = 0; zBody.scrollLeft = 0; go(); };
      zImg.src = it.src;
      [LB.i + 1, LB.i - 1].forEach(function (k) { var nx = LB.list[(k + n) % n]; if (nx) { var pi = new Image(); pi.src = nx.src; } });
    };
    var open = function (b) {
      if (typeof dlg.showModal !== 'function') { window.open(b.getAttribute('data-zoom'), '_blank'); return; }
      LB.list = groupOf(b);
      var src = b.id === 'stepImg' ? b.getAttribute('src') : b.getAttribute('data-zoom'), k = 0;
      LB.list.forEach(function (x, j) { if (x.src === src || x.el === b) k = j; });
      if (!LB.list.length) LB.list = [{ src: src, title: capOf(b) }];
      dlg.showModal();
      show(k, 0, b.querySelector('img') || b);
    };
    $$('[data-zoom]').forEach(function (b) {
      b.addEventListener('click', function () { open(b); });
      if (b.tagName === 'IMG') b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(b); } });
    });
    $('.zp', zNav).addEventListener('click', function () { show(LB.i - 1, -1); });
    $('.zn', zNav).addEventListener('click', function () { show(LB.i + 1, 1); });
    dlg.addEventListener('keydown', function (e) {
      if (LB.list.length < 2) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); show(LB.i + 1, 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); show(LB.i - 1, -1); }
    });
    // 밀어서 넘기기
    var sx = null, sy = 0, swiped = false;
    zBody.addEventListener('pointerdown', function (e) { swiped = false; if (!zImg.classList.contains('big')) { sx = e.clientX; sy = e.clientY; } });
    zBody.addEventListener('pointerup', function (e) {
      if (sx === null) return;
      var dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
      if (Math.abs(dx) > 10 || Math.abs(dy) > 10) swiped = true;
      if (LB.list.length < 2) return;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) show(LB.i + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    });
    zTog.addEventListener('click', function () {
      var big = zImg.classList.toggle('big'); zTog.textContent = big ? '화면에 맞춤' : '더 크게'; dlg.classList.toggle('big-on', big);
    });
    $('#zoomClose').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (swiped) { swiped = false; return; } if (e.target === dlg || e.target === zBody) dlg.close(); });
  }

  /* 8. 파트별 역할 */
  var partText = $('#partText');
  $$('.part-chips button').forEach(function (b, i, all) {
    b.addEventListener('click', function () {
      all.forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
      partText.textContent = b.getAttribute('data-part');
    });
  });


  /* 10. 시작 체크리스트 (이 기기에만 저장) */
  var store = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
                set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  var boxes = $$('#checklist input'), cnt = $('#checkCount');
  var count = function () { cnt.textContent = boxes.filter(function (b) { return b.checked; }).length + ' / ' + boxes.length; };
  boxes.forEach(function (b) {
    b.checked = store.get('futuresound-' + b.getAttribute('data-k')) === '1';
    b.addEventListener('change', function () { store.set('futuresound-' + b.getAttribute('data-k'), b.checked ? '1' : '0'); count(); });
  });
  count();

  /* 11. 공유하기 */
  var sb = $('#shareBtn');
  if (sb) sb.addEventListener('click', function () {
    var data = { title: 'FUTURE SOUND Vol.01 — 교사가 짓는 음악 수업', text: '뮤지컬리너스에서 실시간 악보까지 · 디지털미래음악연구회', url: location.href.split('#')[0] };
    var done = function (msg) { var o = sb.textContent; sb.textContent = msg; setTimeout(function () { sb.textContent = o; }, 1800); };
    if (navigator.share) { navigator.share(data).catch(function () {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(data.url).then(function () { done('주소를 복사했습니다'); }, function () { done(data.url); });
    else done(data.url);
  });
  /* 12. 서·논술형 문항 탭 */
  var qtabs = $$('.qtabs [role="tab"]');
  var showQ = function (b) {
    qtabs.forEach(function (x) {
      var on = x === b;
      x.setAttribute('aria-selected', on ? 'true' : 'false');
      x.tabIndex = on ? 0 : -1;
      var p = document.getElementById(x.getAttribute('aria-controls'));
      if (p) p.hidden = !on;
    });
  };
  qtabs.forEach(function (b, i) {
    b.addEventListener('click', function () { showQ(b); });
    b.addEventListener('keydown', function (e) {
      var k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!k) return;
      var n = qtabs[(i + k + qtabs.length) % qtabs.length]; n.focus(); showQ(n);
    });
  });
  if (qtabs.length) showQ(qtabs[0]);

  /* 13. 문항 세트 표에서 고르면 해당 카드를 펼친다 */
  var openSet = function (id) {
    var d = document.getElementById(id);
    if (d && d.tagName === 'DETAILS') d.open = true;
  };
  $$('a[href^="#set-"]').forEach(function (a) {
    a.addEventListener('click', function () { openSet(a.getAttribute('href').slice(1)); });
  });
  if (/^#set-/.test(location.hash)) openSet(location.hash.slice(1));

  /* 14. 인쇄할 때는 접힌 내용과 다른 문항 탭을 모두 편다 */
  window.addEventListener('beforeprint', function () {
    $$('details').forEach(function (d) { d.setAttribute('data-was', d.open ? '1' : '0'); d.open = true; });
    $$('.qpanel').forEach(function (p) { p.hidden = false; });
  });
  window.addEventListener('afterprint', function () {
    $$('details[data-was]').forEach(function (d) { d.open = d.getAttribute('data-was') === '1'; d.removeAttribute('data-was'); });
    var sel = $('.qtabs [aria-selected="true"]'); if (sel) showQ(sel);
  });
})();
