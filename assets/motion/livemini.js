/* FUTURE SOUND 웹판 · 한 줄 지어 보기 — 실시간 악보 맛보기 (2026-12-10)
   예비박 네 번 → 두 마디 연주(막대) → 박 맞춤(음표) → 가사 붙이기.
   예비박 안에서 시작하면 못갖춘마디(여린내기)로 적는다. */
(function () {
  'use strict';
  var root = document.getElementById('lsm');
  if (!root) return;
  var $ = function (s) { return root.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(root.querySelectorAll(s)); };
  var NS = 'http://www.w3.org/2000/svg';
  // 높은음자리표·쉼표·꼬리·올림표 모양: Noto Music 글리프 윤곽(SIL Open Font License 1.1)
  var GL = {"clef":"M314 801Q300 854 291 906Q282 958 282 1012Q282 1059 288 1100Q295 1142 307 1177Q320 1217 341 1252Q362 1288 386 1311Q409 1334 427 1334Q451 1334 493 1249Q514 1206 524 1156Q534 1106 534 1049Q534 978 515 908Q496 837 460 775Q423 713 372 666L407 498Q422 500 432 501Q442 502 447 502Q508 502 556 468Q604 433 632 377Q661 321 661 254Q661 177 622 116Q582 54 503 25Q508 8 532 -117Q538 -147 541 -164Q544 -182 545 -195Q546 -208 546 -225Q546 -275 522 -314Q497 -354 456 -376Q414 -398 363 -398Q311 -398 271 -378Q231 -359 208 -324Q185 -290 185 -245Q185 -197 212 -165Q238 -133 287 -133Q329 -133 356 -164Q382 -194 382 -236Q382 -272 357 -299Q332 -326 292 -326H282Q308 -365 364 -365Q433 -365 472 -320Q511 -275 511 -205Q511 -188 507 -160Q503 -131 493 -91Q483 -51 478 -25Q472 1 470 12Q436 2 390 2Q304 2 222 52Q142 102 96 184Q50 266 50 361Q50 451 91 530Q132 609 192 675Q253 741 314 801ZM341 826Q364 838 390 870Q416 903 440 945Q464 987 479 1030Q494 1072 494 1106Q494 1142 483 1163Q472 1184 445 1184Q421 1184 398 1162Q376 1140 358 1104Q341 1067 331 1022Q321 977 321 930Q321 898 328 872Q334 846 341 826ZM495 55Q593 97 593 227Q593 270 571 306Q549 341 512 362Q475 383 429 383ZM398 379Q371 373 347 354Q323 334 308 306Q294 279 294 248Q294 223 307 196Q320 170 339 154Q352 142 365 136Q380 129 380 123Q380 120 370 117Q332 126 302 151Q271 176 254 212Q236 247 236 287Q236 330 254 370Q271 410 302 442Q334 474 374 490L345 641Q229 547 174 456Q120 366 120 277Q120 212 154 156Q188 100 247 66Q306 31 380 31Q400 31 420 35Q441 39 464 45Z","qrest":"M147 878 307 683Q257 624 230 581Q203 538 203 494Q203 457 227 416Q251 376 303 314L287 292Q243 320 205 320Q177 320 163 302Q149 283 149 257Q149 225 162 196Q176 168 199 142L186 123Q117 173 84 214Q51 255 51 303Q51 346 78 366Q105 386 143 386Q173 386 221 363V365L67 570Q168 659 168 736Q168 797 104 878Z","erest":"M155 269 251 609Q230 590 204 582Q177 574 151 574Q108 574 79 597Q50 620 50 663Q50 691 70 710Q90 730 121 730Q150 730 168 712Q187 693 187 662Q187 640 177 623Q177 617 189 617Q244 617 294 703H312L191 269Z","flag":"M0 1009H26Q33 968 42 936Q50 905 66 876Q83 846 112 812L152 765Q178 736 202 704Q274 611 274 511Q274 407 186 259H170Q199 318 221 378Q243 437 243 491Q243 518 235 546Q227 575 212 605Q181 666 125 704Q69 743 0 743Z","sharp":"M97 46V189L50 177V277L97 290V486H128V298L195 314V509H226V322L275 333V234L226 220V77L275 89V-14L226 -26V-214H195V-34L128 -52V-247H97V-59L50 -71V32ZM195 70V214L128 197V54Z","natural":"M226 316V-221H195V-9L50 -46V486H83V279ZM197 84V212L81 183V56Z"};

  /* ───── 음 이름 · 오선 자리 ───── */
  var SOL = ['도', '도♯', '레', '레♯', '미', '파', '파♯', '솔', '솔♯', '라', '라♯', '시'];
  var ABC = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  var LET = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
  var BLK = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
  var step = function (m) { return (Math.floor(m / 12) - 1) * 7 + LET[m % 12]; };   // 온음계 자리(C0=0)
  var pos = function (m) { return step(m) - 30; };                                   // E4(첫째 줄)=0
  var oct = function (m) { return Math.floor(m / 12) - 1; };
  var label = function (m) { return SOL[m % 12] + '(' + ABC[m % 12] + oct(m) + ')'; };

  /* ───── 상태 ───── */
  var S = {
    mode: 'idle',          // idle · count · rec · done · play
    tempo: 92, unit: 1,    // 박 맞춤 단위(8분음표 = 1)
    backing: true, click: true,
    lyric: '가방 메고 문을 나서',
    raw: [], q: [], bars: [], t0: 0, end: 24, held: {}
  };
  var CHORDS = [{ at: 8, n: 'C', v: [48, 52, 55], b: 36 }, { at: 12, n: 'G/B', v: [50, 55, 59], b: 35 },
                { at: 16, n: 'Am', v: [48, 52, 57], b: 33 }, { at: 20, n: 'Em', v: [47, 52, 55], b: 40 }];

  /* ───── 소리 ───── */
  var ac = null, master = null;
  var audio = function () {
    if (!ac) {
      var A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
      ac = new A();
      var comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3;
      master = ac.createGain(); master.gain.value = .7; master.connect(comp); comp.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  };
  var hz = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };
  var voice = function (m, t, dur, g) {
    var a = audio(); if (!a) return null;
    t = Math.max(t, a.currentTime);
    var o1 = a.createOscillator(), o2 = a.createOscillator(), f = a.createBiquadFilter(), v = a.createGain(), g2 = a.createGain();
    o1.type = 'triangle'; o2.type = 'sine'; o1.frequency.value = hz(m); o2.frequency.value = hz(m) * 2; g2.gain.value = .28;
    f.type = 'lowpass'; f.frequency.value = 3200; v.gain.value = 0;
    var pk = g || .26;
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(pk, t + .008); v.gain.setTargetAtTime(pk * .32, t + .02, .38);
    o1.connect(f); o2.connect(g2); g2.connect(f); f.connect(v); v.connect(master);
    o1.start(t); o2.start(t);
    var stop = function (tr) {
      tr = tr || a.currentTime;
      if (tr < t) { v.gain.cancelScheduledValues(0); v.gain.value = 0; try { o1.stop(t + .01); o2.stop(t + .01); } catch (e) {} return; }
      tr = Math.max(tr, t + .03);
      v.gain.cancelScheduledValues(tr); v.gain.setTargetAtTime(0, tr, .07);
      try { o1.stop(tr + .5); o2.stop(tr + .5); } catch (e) {}
    };
    if (dur) stop(t + dur);
    return { stop: stop };
  };
  var pad = function (c, t, dur) {
    var a = audio(); if (!a) return;
    c.v.concat([c.b]).forEach(function (m, i) {
      var o = a.createOscillator(), v = a.createGain();
      o.type = i === 3 ? 'sine' : 'triangle'; o.frequency.value = hz(m);
      var pk = i === 3 ? .13 : .045; v.gain.value = 0;
      v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(pk, t + .05);
      v.gain.setTargetAtTime(pk * .6, t + .1, .6); v.gain.setTargetAtTime(0, t + dur - .06, .06);
      o.connect(v); v.connect(master); o.start(t); o.stop(t + dur + .4);
      bag.push({ stop: function (tr) { if (tr >= t + dur) return; v.gain.cancelScheduledValues(tr); v.gain.setTargetAtTime(0, tr, .04); o.stop(tr + .3); } });
    });
  };
  var tick = function (t, hi) {
    var a = audio(); if (!a) return;
    var o = a.createOscillator(), v = a.createGain();
    o.type = 'sine'; o.frequency.value = hi ? 1760 : 1175; v.gain.value = 0;
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(hi ? .32 : .2, t + .002); v.gain.exponentialRampToValueAtTime(.0008, t + .06);
    o.connect(v); v.connect(master); o.start(t); o.stop(t + .08);
    bag.push({ stop: function (tr) { if (tr < t) { v.gain.cancelScheduledValues(0); v.gain.value = 0; } } });
  };
  var bag = [];
  var flush = function () { var a = ac ? ac.currentTime : 0; bag.splice(0).forEach(function (v) { try { v.stop(a); } catch (e) {} }); };
  var hushBGM = function () { try { if (window.FutureSoundBGM && window.FutureSoundBGM.pause) window.FutureSoundBGM.pause(); } catch (e) {} };

  /* ───── 건반 ───── */
  var kb = $('.lsm-keys'), keys = {}, kLo = 60, kHi = 79;
  // 한글 입력 상태에서도 되도록 글쇠 자리(code)로 받는다
  var PC = { KeyA: 60, KeyW: 61, KeyS: 62, KeyE: 63, KeyD: 64, KeyF: 65, KeyT: 66, KeyG: 67, KeyY: 68, KeyH: 69, KeyU: 70, KeyJ: 71, KeyK: 72, KeyO: 73, KeyL: 74, KeyP: 75, Semicolon: 76, Quote: 77 };
  var PCR = {}; Object.keys(PC).forEach(function (k) { PCR[PC[k]] = k === 'Semicolon' ? ';' : k === 'Quote' ? "'" : k.slice(3); });
  var buildKeys = function () {
    var w = root.clientWidth;
    kHi = w < 520 ? 74 : w < 820 ? 76 : 79;
    var whites = [];
    for (var m = kLo; m <= kHi; m++) if (!BLK[m % 12]) whites.push(m);
    var h = '', nW = whites.length;
    whites.forEach(function (m, i) {
      h += '<button type="button" class="lk w" data-m="' + m + '" style="left:' + (i / nW * 100) + '%;width:' + (100 / nW) + '%" aria-label="' + label(m) + '">' +
        (PCR[m] ? '<i>' + PCR[m] + '</i>' : '') + '<span' + (m % 12 === 0 ? ' class="c"' : '') + '>' + SOL[m % 12] + '</span></button>';
      if (m < kHi && BLK[(m + 1) % 12]) {
        h += '<button type="button" class="lk b" data-m="' + (m + 1) + '" style="left:' + ((i + 1) / nW * 100) + '%;width:' + (62 / nW) + '%" aria-label="' + label(m + 1) + '">' + (PCR[m + 1] ? '<i>' + PCR[m + 1] + '</i>' : '') + '</button>';
      }
    });
    kb.innerHTML = h; keys = {};
    $$('.lk').forEach(function (b) { keys[b.getAttribute('data-m')] = b; });
  };

  var live = {};
  var noteOn = function (m, src) {
    var a = audio(); if (!a) return;
    if (live[m]) live[m].stop();
    live[m] = voice(m, a.currentTime, 0, .24);
    if (keys[m]) keys[m].classList.add('on');
    if (S.mode === 'count' || S.mode === 'rec') {
      var p = (a.currentTime - S.t0) / S.e;
      if (p >= -0.6 && p < S.end) S.raw.push({ m: m, s: Math.max(0, p), e: null, k: S.raw.length });
    }
    ensureLoop();
  };
  var noteOff = function (m) {
    if (live[m]) { live[m].stop(); delete live[m]; }
    if (keys[m]) keys[m].classList.remove('on');
    if (S.mode === 'count' || S.mode === 'rec') {
      var p = (ac.currentTime - S.t0) / S.e;
      for (var i = S.raw.length - 1; i >= 0; i--) if (S.raw[i].m === m && S.raw[i].e === null) { S.raw[i].e = Math.max(S.raw[i].s + .05, Math.min(p, S.end)); break; }
    }
  };

  // 손가락 · 마우스: 누른 채 미끄러지면 옆 건반으로
  var ptr = {};
  var keyAt = function (x, y) { var el = document.elementFromPoint(x, y); el = el && el.closest ? el.closest('.lk') : null; return el && kb.contains(el) ? +el.getAttribute('data-m') : null; };
  kb.addEventListener('pointerdown', function (e) {
    var m = keyAt(e.clientX, e.clientY); if (m === null) return;
    e.preventDefault(); try { kb.setPointerCapture(e.pointerId); } catch (x) {}
    ptr[e.pointerId] = m; noteOn(m, 'p');
  });
  kb.addEventListener('pointermove', function (e) {
    if (!(e.pointerId in ptr)) return;
    var m = keyAt(e.clientX, e.clientY);
    if (m !== null && m !== ptr[e.pointerId]) { noteOff(ptr[e.pointerId]); ptr[e.pointerId] = m; noteOn(m, 'p'); }
  });
  var up = function (e) { if (e.pointerId in ptr) { noteOff(ptr[e.pointerId]); delete ptr[e.pointerId]; } };
  kb.addEventListener('pointerup', up); kb.addEventListener('pointercancel', up); kb.addEventListener('lostpointercapture', up);
  kb.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  // 컴퓨터 자판: 이 상자가 화면에 보일 때만
  var inView = false;
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { inView = es[0].isIntersecting; }, { threshold: .25 }).observe(root);
  var typing = function (t) { return t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)); };
  document.addEventListener('keydown', function (e) {
    if (!inView || e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
    var k = e.code;
    if (k in PC) { e.preventDefault(); if (!e.repeat && !S.held[k]) { S.held[k] = 1; noteOn(PC[k], 'k'); } }
  });
  document.addEventListener('keyup', function (e) {
    var k = e.code;
    if (S.held[k]) { delete S.held[k]; noteOff(PC[k]); }
  });
  window.addEventListener('blur', function () { Object.keys(S.held).forEach(function (k) { delete S.held[k]; noteOff(PC[k]); }); });

  // MIDI 건반
  var midiBtn = $('[data-act="midi"]');
  if (!navigator.requestMIDIAccess) midiBtn.hidden = true;
  midiBtn.addEventListener('click', function () {
    audio();
    navigator.requestMIDIAccess().then(function (acc) {
      var n = 0;
      acc.inputs.forEach(function (inp) {
        n++;
        inp.onmidimessage = function (ev) {
          var d = ev.data, c = d[0] & 0xf0;
          if (c === 0x90 && d[2] > 0) noteOn(d[1], 'midi'); else if (c === 0x80 || (c === 0x90 && d[2] === 0)) noteOff(d[1]);
        };
      });
      midiBtn.textContent = n ? 'MIDI 건반 ' + n + '대 연결됨' : 'MIDI 건반을 찾지 못함';
      midiBtn.classList.toggle('ok', !!n);
    }, function () { midiBtn.textContent = 'MIDI 권한이 거부됨'; });
  });

  /* ───── 녹음 · 박 맞춤 ───── */
  var cv = $('.lsm-roll'), cx = cv.getContext('2d'), sheet = $('.lsm-sheet'), msg = $('.lsm-msg');
  var bRec = $('[data-act="rec"]'), bPlay = $('[data-act="play"]'), bAgain = $('[data-act="again"]');
  var snap = null, loopOn = false;

  var startRec = function () {
    var a = audio(); if (!a) { say('이 브라우저에서는 소리를 낼 수 없습니다.'); return; }
    hushBGM(); stopPlay(); flush();
    S.raw = []; S.q = []; S.bars = []; snap = null;
    S.e = 60 / S.tempo / 2; S.t0 = a.currentTime + .25; S.end = 24;
    for (var b = 0; b < 12; b++) {
      var t = S.t0 + b * 2 * S.e;
      if (b < 4 || S.click) tick(t, b % 4 === 0);
    }
    if (S.backing) CHORDS.forEach(function (c) { pad(c, S.t0 + c.at * S.e, 4 * S.e); });
    var h0 = sheet.offsetHeight;
    S.mode = 'count'; sheet.classList.remove('show'); sheet.innerHTML = '';
    if (sheet.offsetHeight !== h0) relayout();
    root.classList.add('busy'); setBtns();
    say('예비박 <b>1 · 2 · 3 · 4</b> — 예비박 안에서 시작하면 <b>못갖춘마디</b>로 적힙니다.');
    ensureLoop();
  };
  var finishRec = function () {
    if (S.mode !== 'count' && S.mode !== 'rec') return;
    var p = Math.min(S.end, (ac.currentTime - S.t0) / S.e);
    flush();
    S.raw.forEach(function (n) { if (n.e === null) n.e = Math.max(n.s + .05, p); });
    S.raw = S.raw.filter(function (n) { return n.s < S.end - .25; });
    S.mode = 'done'; root.classList.remove('busy');
    quantize(true); setBtns();
  };

  var quantize = function (anim) {
    var u = S.unit, E = S.end, arr = S.raw.slice().sort(function (a, b) { return a.s - b.s || a.k - b.k; });
    var q = [];
    arr.forEach(function (n) {
      var s = Math.round(n.s / u) * u;
      if (s >= E) return;
      var last = q[q.length - 1];
      if (last && last.s === s) q[q.length - 1] = { m: n.m, s: s, re: n.e, src: n }; // 같은 자리는 나중 음
      else q.push({ m: n.m, s: s, re: n.e, src: n });
    });
    q.forEach(function (n, i) {
      var nx = q[i + 1], rel = Math.max(n.s + u, Math.round(n.re / u) * u);
      if (nx) n.e = nx.s - rel >= 2 ? rel : nx.s;    // 한 박 넘게 비면 쉼표, 아니면 다음 음까지 잇기
      else n.e = Math.min(E, rel);
      n.e = Math.min(n.e, E);
    });
    S.q = q.filter(function (n) { return n.e > n.s; });
    // 마디 나누기
    S.bars = [];
    if (S.q.length) {
      var f = S.q[0].s;
      if (f < 8) S.bars.push({ s: f > 0 ? f : 0, e: 8, n: 0, pick: f > 0 });
      S.bars.push({ s: 8, e: 16, n: 1 }, { s: 16, e: 24, n: 2 });
    }
    if (anim) snap = { t: performance.now(), d: 650 }; else snap = null;
    S.q.forEach(function (n) { n.src.q = n; });
    S.raw.forEach(function (n) { if (S.q.indexOf(n.q) < 0) n.q = null; });
    drawSheet(); report(); ensureLoop();
  };

  /* ───── 피아노롤(막대) ───── */
  var W = 0, H = 0, dpr = 1, FF = getComputedStyle(root).fontFamily;
  var size = function () {
    var r = cv.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  var ease = function (t) { return 1 - Math.pow(1 - t, 3); };
  var rr = function (x, y, w, h, r) { r = Math.min(r, h / 2, w / 2); cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); };
  var drawRoll = function (now) {
    if (!W) size();
    var lo = 60, hi = 72;
    S.raw.forEach(function (n) { lo = Math.min(lo, n.m); hi = Math.max(hi, n.m); });
    lo -= 1; hi += 1;
    var L = hi - lo + 1, lh = (H - 22) / L, top = 18, pl = 30, pw = W - pl - 8;
    var X = function (p) { return pl + p / 24 * pw; };
    var Y = function (m) { return top + (hi - m) * lh; };
    cx.clearRect(0, 0, W, H);
    // 칸
    for (var m = lo; m <= hi; m++) {
      if (BLK[m % 12]) { cx.fillStyle = 'rgba(0,0,0,.16)'; cx.fillRect(pl, Y(m), pw, lh); }
      if (m % 12 === 0) { cx.fillStyle = 'rgba(143,178,255,.55)'; cx.font = '600 10px ' + FF; cx.textAlign = 'right'; cx.fillText('도' + oct(m), pl - 6, Y(m) + lh * .8); cx.fillStyle = 'rgba(143,178,255,.16)'; cx.fillRect(pl, Y(m) + lh, pw, 1); }
    }
    // 예비박 마디
    var pk = S.bars.length && S.bars[0].pick;
    cx.fillStyle = pk ? 'rgba(255,122,26,.13)' : 'rgba(255,122,26,.06)';
    cx.fillRect(X(0), top, X(8) - X(0), H - top - 4);
    for (var b = 0; b <= 24; b += 2) {
      cx.fillStyle = b % 8 === 0 ? 'rgba(143,178,255,.38)' : 'rgba(143,178,255,.1)';
      cx.fillRect(Math.round(X(b)), top, 1, H - top - 4);
    }
    cx.font = '700 10.5px ' + FF; cx.textAlign = 'left';
    cx.fillStyle = 'rgba(255,170,110,.95)'; cx.fillText(pk ? '못갖춘마디' : '예비박', X(0) + 6, 12);
    cx.fillStyle = 'rgba(200,215,255,.8)'; cx.fillText('1마디', X(8) + 6, 12); cx.fillText('2마디', X(16) + 6, 12);
    if (S.backing) { cx.fillStyle = 'rgba(200,215,255,.42)'; cx.font = '700 10px ' + FF; CHORDS.forEach(function (c) { cx.fillText(c.n, X(c.at) + 5, H - 9); }); }
    // 막대
    var p = (S.mode === 'count' || S.mode === 'rec') ? (ac.currentTime - S.t0) / S.e : (S.mode === 'play' ? S.pp : -1);
    var k = snap ? ease(Math.min(1, (now - snap.t) / snap.d)) : 1;
    S.raw.forEach(function (n) {
      var s = n.s, e = n.e === null ? Math.max(n.s + .05, p) : n.e, al = 1;
      if (S.mode === 'done' || S.mode === 'play') {
        if (n.q) { s = n.s + (n.q.s - n.s) * k; e = n.e + (n.q.e - n.e) * k; }
        else al = 1 - k;
      }
      if (al <= 0) return;
      var x = X(s), w = Math.max(3, X(e) - x - 1), y = Y(n.m) + 1, h = Math.max(3, lh - 2);
      var playing = p >= s && p < e && (S.mode === 'play' || n.e === null);
      cx.globalAlpha = al;
      if (playing) { cx.shadowColor = 'rgba(255,122,26,.9)'; cx.shadowBlur = 14; cx.fillStyle = '#FF7A1A'; }
      else { cx.shadowBlur = 0; cx.fillStyle = n.q && k >= 1 ? '#DCE6FF' : '#8FB2FF'; }
      rr(x, y, w, h, 3); cx.fill(); cx.shadowBlur = 0;
      if (w > 22 && h >= 9) { cx.fillStyle = playing ? '#fff' : '#061A4D'; cx.font = '700 ' + Math.min(11, h - 2) + 'px ' + FF; cx.fillText(SOL[n.m % 12].replace('♯', '#'), x + 4, y + h * .78); }
      cx.globalAlpha = 1;
    });
    // 재생 헤드 · 예비박 숫자
    if (p >= -0.5 && p <= 24) {
      var hx = X(Math.max(0, p));
      cx.fillStyle = '#FF7A1A'; cx.fillRect(hx - 1, top - 4, 2, H - top);
      if (S.mode === 'count' || (S.mode === 'rec' && p < 8)) {
        var beat = Math.floor(Math.max(0, p) / 2) + 1, fr = (Math.max(0, p) / 2) % 1;
        if (beat <= 4) {
          cx.save(); cx.globalAlpha = .9 * (1 - fr * .7); cx.fillStyle = '#FF7A1A';
          cx.font = '900 ' + Math.round(H * .46 * (1.15 - fr * .15)) + 'px Archivo, ' + FF; cx.textAlign = 'center';
          cx.fillText(beat, (X(0) + X(8)) / 2, top + (H - top) * .68); cx.restore();
        }
      }
    }
  };
  var ensureLoop = function () {
    if (loopOn) return; loopOn = true;
    var f = function (now) {
      if (S.mode === 'count' || S.mode === 'rec') {
        var p = (ac.currentTime - S.t0) / S.e;
        if (S.mode === 'count' && p >= 8) { S.mode = 'rec'; say('<b>1마디 · 2마디</b> — 누르는 순간 기록됩니다. 노랫말을 속으로 부르며 쳐 보세요.'); }
        if (p >= S.end + .15) finishRec();
      }
      if (S.mode === 'play') playFrame();
      drawRoll(now);
      var busy = S.mode === 'count' || S.mode === 'rec' || S.mode === 'play' || (snap && now - snap.t < snap.d + 30) || Object.keys(live).length;
      if (busy) requestAnimationFrame(f); else loopOn = false;
    };
    requestAnimationFrame(f);
  };

  var strongAt = function (p) { return p % 8 === 0 && (p >= 8 || !!(S.bars[0] && !S.bars[0].pick && S.bars[0].s === 0)); };
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  /* ───── 오선 악보 ───── */
  var el = function (tag, a, txt) { var n = document.createElementNS(NS, tag); for (var k in a) n.setAttribute(k, a[k]); if (txt != null) n.textContent = txt; return n; };
  var syl = function () { return Array.from(S.lyric.replace(/\s+/g, '')); };
  var NOTE_OK = { 8: [0], 6: [0, 2], 4: [0, 2, 4], 3: [0, 1, 2, 4, 5], 2: [0, 1, 2, 4, 5, 6], 1: [0, 1, 2, 3, 4, 5, 6, 7] };
  var REST_OK = { 4: [0, 4], 2: [0, 2, 4, 6], 1: [0, 1, 2, 3, 4, 5, 6, 7] };
  var split = function (from, len, base, ok) {
    var out = [], c = from, left = len;
    while (left > 0) {
      var o = c - base, d = 0;
      [8, 6, 4, 3, 2, 1].some(function (v) { if (v <= left && ok[v] && ok[v].indexOf(o) > -1 && o + v <= 8) { d = v; return true; } return false; });
      if (!d) d = 1;
      out.push({ p: c, d: d }); c += d; left -= d;
    }
    return out;
  };
  var layout = null;
  var drawSheet = function () {
    sheet.innerHTML = '';
    if (!S.q.length) { sheet.classList.remove('show'); return; }
    var w = sheet.clientWidth || 600, sp = w < 520 ? 8 : 10, k = sp / 250;
    var y0 = sp * 5.2, yB = y0 + sp * 4;                // 맨 윗줄 · 맨 아랫줄
    var Yp = function (p) { return yB - p * sp / 2; };
    var head = sp * 7.4, right = 4, bars = S.bars;
    var units = bars.reduce(function (a, b) { return a + Math.max(.45, (b.e - b.s) / 8); }, 0);
    var bw = (w - head - right) / units, x = head;
    var hgt = yB + sp * 6.2;
    var svg = el('svg', { viewBox: '0 0 ' + w + ' ' + hgt, width: w, height: hgt, role: 'img', 'aria-label': '박에 맞춘 선율 악보' });
    var g = el('g', { 'class': 'st' }); svg.appendChild(g);
    for (var i = 0; i < 5; i++) g.appendChild(el('rect', { x: 0, y: y0 + i * sp - .5, width: w - right, height: 1, 'class': 'ln' }));
    g.appendChild(el('path', { d: GL.clef, transform: 'translate(' + sp * .3 + ',' + yB + ') scale(' + k + ',' + (-k) + ')', 'class': 'gl' }));
    g.appendChild(el('text', { x: sp * 5.3, y: y0 + sp * 1.86, 'class': 'ts', 'font-size': sp * 2.35 }, '4'));
    g.appendChild(el('text', { x: sp * 5.3, y: y0 + sp * 3.86, 'class': 'ts', 'font-size': sp * 2.35 }, '4'));
    var sy = syl(), si = 0, xs = [], items = [];
    layout = { bars: [], xs: xs };
    bars.forEach(function (b, bi) {
      var len = b.e - b.s, bwid = bw * Math.max(.45, len / 8), pin = sp * 1.4, pout = sp * 1.1, inner = bwid - pin - pout;
      var base = b.e - 8;
      var X = function (p) { return x + pin + (p - b.s) / len * inner; };
      layout.bars.push({ s: b.s, e: b.e, X: X, x0: x, x1: x + bwid });
      if (b.n) g.appendChild(el('text', { x: x + 2, y: y0 - sp * .9, 'class': 'mn' }, b.n));
      if (b.pick) g.appendChild(el('text', { x: x + bwid / 2, y: y0 - sp * 2.4, 'class': 'pk', 'text-anchor': 'middle' }, '못갖춘마디'));
      if (S.backing && b.n) CHORDS.forEach(function (c) { if (c.at >= b.s && c.at < b.e) g.appendChild(el('text', { x: X(c.at), y: y0 - sp * 2.4, 'class': 'cd' }, c.n)); });
      // 마디 안의 소리·쉼
      var c = b.s, acc = {}, list = [];
      S.q.forEach(function (n, ni) {
        if (n.e <= b.s || n.s >= b.e) return;
        var s = Math.max(n.s, b.s), e = Math.min(n.e, b.e);
        if (s > c) list.push({ rest: true, s: c, e: s });
        list.push({ n: n, ni: ni, s: s, e: e, cont: n.s < b.s, more: n.e > b.e });
        c = e;
      });
      if (c < b.e && !(b.pick && c === b.s)) list.push({ rest: true, s: c, e: b.e });
      var bItems = [];
      list.forEach(function (it) {
        if (it.rest) {
          if (it.s === b.s && it.e === b.e && len === 8) bItems.push({ rest: 1, p: it.s, d: 8, whole: 1 });
          else split(it.s, it.e - it.s, base, REST_OK).forEach(function (r) { bItems.push({ rest: 1, p: r.p, d: r.d }); });
        } else {
          var parts = split(it.s, it.e - it.s, base, NOTE_OK);
          parts.forEach(function (r, ri) {
            bItems.push({ n: it.n, ni: it.ni, p: r.p, d: r.d, first: !it.cont && ri === 0, tieIn: it.cont || ri > 0, tieOut: ri < parts.length - 1 || it.more });
          });
        }
      });
      // 꼬리 잇기(같은 박 안의 8분음표 둘)
      bItems.forEach(function (it, i) {
        var nx = bItems[i + 1];
        if (!it.rest && it.d === 1 && nx && !nx.rest && nx.d === 1 && (it.p - base) % 2 === 0 && nx.p === it.p + 1) { it.beam = nx; nx.beamed = 1; }
      });
      bItems.forEach(function (it) {
        var cxp = X(it.p) + (it.rest ? 0 : sp * .7);
        if (it.rest) {
          var rg;
          if (it.whole) rg = el('rect', { x: x + bwid / 2 - sp * .6, y: y0 + sp, width: sp * 1.2, height: sp * .5, 'class': 'gl' });
          else if (it.d === 4) rg = el('rect', { x: cxp, y: y0 + sp * 1.5, width: sp * 1.2, height: sp * .5, 'class': 'gl' });
          else rg = el('path', { d: it.d >= 2 ? GL.qrest : GL.erest, transform: 'translate(' + cxp + ',' + yB + ') scale(' + k + ',' + (-k) + ')', 'class': 'gl' });
          g.appendChild(rg);
          if (it.d === 3 || it.d === 6) g.appendChild(el('circle', { cx: cxp + sp * 1.5, cy: y0 + sp * 1.5, r: sp * .17, 'class': 'gl' }));
          return;
        }
        var n = it.n, pp = pos(n.m), y = Yp(pp), ng = el('g', { 'class': 'nt', 'data-i': it.ni });
        it.x = cxp; it.y = y; it.pp = pp;
        // 덧줄
        for (var l = -2; l >= pp; l -= 2) ng.appendChild(el('rect', { x: cxp - sp * 1, y: Yp(l) - .6, width: sp * 2, height: 1.2, 'class': 'gl' }));
        for (var l2 = 10; l2 <= pp; l2 += 2) ng.appendChild(el('rect', { x: cxp - sp * 1, y: Yp(l2) - .6, width: sp * 2, height: 1.2, 'class': 'gl' }));
        // 임시표
        var stp = step(n.m), sharp = BLK[n.m % 12];
        if (!it.tieIn) {
          if (sharp && !acc[stp]) { ng.appendChild(el('path', { d: GL.sharp, transform: 'translate(' + (cxp - sp * 2.05) + ',' + y + ') scale(' + k + ',' + (-k) + ') translate(0,-131)', 'class': 'gl' })); acc[stp] = 1; }
          else if (!sharp && acc[stp]) { ng.appendChild(el('path', { d: GL.natural, transform: 'translate(' + (cxp - sp * 1.8) + ',' + y + ') scale(' + k + ',' + (-k) + ') translate(0,-132)', 'class': 'gl' })); acc[stp] = 0; }
        }
        var hollow = it.d >= 4;
        ng.appendChild(el('ellipse', { cx: cxp, cy: y, rx: sp * .62, ry: sp * .44, transform: 'rotate(-20 ' + cxp + ' ' + y + ')', 'class': hollow ? 'hd o' : 'hd' }));
        if (it.d === 3 || it.d === 6) ng.appendChild(el('circle', { cx: cxp + sp * 1.05, cy: pp % 2 === 0 ? y - sp * .5 : y, r: sp * .17, 'class': 'gl' }));
        it.up = pp < 4; it.ng = ng;
        g.appendChild(ng);
        items.push(it);
      });
      // 기둥 · 꼬리 · 빔
      bItems.forEach(function (it) {
        if (it.rest || it.d === 8 || it.beamed) return;
        var sx, ty, b2 = it.beam;
        if (b2) {
          var up = (it.pp + b2.pp) / 2 < 4;
          var t1 = up ? it.y - sp * 3.5 : it.y + sp * 3.5, t2 = up ? b2.y - sp * 3.5 : b2.y + sp * 3.5, d = Math.max(-sp, Math.min(sp, t2 - t1));
          if (up) { if (t1 <= t2) t2 = t1 + d; else t1 = t2 - d; } else { if (t1 >= t2) t2 = t1 + d; else t1 = t2 - d; }
          var x1 = up ? it.x + sp * .56 : it.x - sp * .56, x2 = up ? b2.x + sp * .56 : b2.x - sp * .56;
          it.ng.appendChild(el('rect', { x: x1 - .6, y: Math.min(it.y, t1), width: 1.2, height: Math.abs(it.y - t1), 'class': 'gl' }));
          b2.ng.appendChild(el('rect', { x: x2 - .6, y: Math.min(b2.y, t2), width: 1.2, height: Math.abs(b2.y - t2), 'class': 'gl' }));
          var bh = sp * .48, o = up ? 0 : -bh;
          g.appendChild(el('path', { d: 'M' + (x1 - .6) + ' ' + (t1 + o) + 'L' + (x2 + .6) + ' ' + (t2 + o) + 'L' + (x2 + .6) + ' ' + (t2 + o + bh) + 'L' + (x1 - .6) + ' ' + (t1 + o + bh) + 'Z', 'class': 'gl' }));
          return;
        }
        var upS = it.up; sx = upS ? it.x + sp * .56 : it.x - sp * .56; ty = upS ? it.y - sp * 3.5 : it.y + sp * 3.5;
        it.ng.appendChild(el('rect', { x: sx - .6, y: Math.min(it.y, ty), width: 1.2, height: Math.abs(it.y - ty), 'class': 'gl' }));
        if (it.d === 1) it.ng.appendChild(el('path', { d: GL.flag, transform: upS ? 'translate(' + (sx - .6) + ',' + ty + ') scale(' + k + ',' + (-k) + ') translate(0,-1009)' : 'translate(' + (sx - .6) + ',' + ty + ') scale(' + k + ',' + k + ') translate(0,-1009)', 'class': 'gl' }));
      });
      // 마디줄
      x += bwid;
      var last = bi === bars.length - 1;
      g.appendChild(el('rect', { x: x - (last ? sp * .55 : 1), y: y0, width: last ? sp * .5 : 1.2, height: sp * 4, 'class': 'gl' }));
      if (last) g.appendChild(el('rect', { x: x - sp * 1.05, y: y0, width: 1.2, height: sp * 4, 'class': 'gl' }));
    });
    // 붙임줄
    items.forEach(function (it, i) {
      if (!it.tieOut) return;
      var nx = null; for (var j = i + 1; j < items.length; j++) if (items[j].n === it.n) { nx = items[j]; break; }
      if (!nx) return;
      var dn = it.up ? 1 : -1, ya = it.y + dn * sp * .7, xa = it.x + sp * .5, xb = nx.x - sp * .5, mid = (xa + xb) / 2;
      g.appendChild(el('path', { d: 'M' + xa + ' ' + ya + 'Q' + mid + ' ' + (ya + dn * sp * 1.1) + ' ' + xb + ' ' + ya + 'Q' + mid + ' ' + (ya + dn * sp * 1.45) + ' ' + xa + ' ' + ya + 'Z', 'class': 'gl' }));
    });
    // 가사
    var low = items.reduce(function (a, it) { return Math.max(a, it.up ? it.y + sp : it.y + sp * 3.7); }, yB + sp);
    var ly = Math.max(yB + sp * 3, low + sp * 1.7);
    items.forEach(function (it) {
      if (!it.first) return;
      var ch = sy[si++], strong = strongAt(it.p);
      var t = el('text', { x: it.x, y: ly, 'class': 'ly' + (ch ? '' : ' none') + (strong ? ' strong' : ''), 'text-anchor': 'middle', 'data-i': it.ni, 'font-size': sp * 1.45 }, ch || '·');
      g.appendChild(t);
      if (strong && ch) g.appendChild(el('circle', { cx: it.x, cy: ly + sp * .7, r: sp * .18, 'class': 'sd' }));
      it.n.syl = ch || '';
    });
    var nh = Math.max(hgt, ly + sp * 1.6);
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + nh); svg.setAttribute('height', nh);
    var ph = el('rect', { x: -10, y: y0 - sp * 1.5, width: 2, height: sp * 7, 'class': 'ph' }); svg.appendChild(ph);
    layout.ph = ph;
    var h0 = sheet.offsetHeight;
    sheet.appendChild(svg);
    requestAnimationFrame(function () { sheet.classList.add('show'); });
    if (sheet.offsetHeight !== h0) relayout();
  };
  // 악보 높이가 바뀌면 아래쪽 장면들의 스크롤 위치를 다시 잰다
  var rlT = 0;
  var relayout = function () { clearTimeout(rlT); rlT = setTimeout(function () { if (window.ScrollTrigger) window.ScrollTrigger.refresh(); }, 120); };
  var xAt = function (p) {
    if (!layout) return -10;
    for (var i = 0; i < layout.bars.length; i++) { var b = layout.bars[i]; if (p >= b.s && p <= b.e) return b.X(p); }
    return -10;
  };

  /* ───── 가사 맞춤 보고 ───── */
  var say = function (h) { msg.innerHTML = h; };
  var report = function () {
    var n = S.q.length, m = syl().length;
    if (!n) { say(S.raw.length ? '두 마디 안에 들어온 음이 없어요. <b>● 녹음</b>을 다시 눌러 보세요.' : '녹음된 음이 없어요. <b>● 녹음</b>을 누르고 예비박 네 번 뒤에 건반을 쳐 보세요.'); return; }
    var fit = n === m ? '<b class="ok">✓ 맞음</b>' : n > m ? '<b class="no">음표가 ' + (n - m) + '개 남아요</b> · 붙이거나 다시 쳐 보세요' : '<b class="no">글자가 ' + (m - n) + '개 남아요</b> · 음을 더 쳐 보세요';
    var strong = S.q.filter(function (q) { return strongAt(q.s) && q.syl; }).map(function (q) { return '「' + esc(q.syl) + '」'; });
    var pk = S.bars[0] && S.bars[0].pick ? ' · <b class="pk">못갖춘마디</b>로 시작(여린내기 ' + ((8 - S.bars[0].s) / 2) + '박)' : '';
    say('음표 <b>' + n + '</b> · 글자 <b>' + m + '</b> → ' + fit + pk + (strong.length ? '<br>센박(마디 첫 박)에 온 글자 ' + strong.join(' ') + ' — 힘주어 말하는 낱말과 맞나요?' : ''));
  };

  /* ───── 들어 보기 ───── */
  var playT = 0, playFrom = 0, playTo = 0;
  var startPlay = function () {
    if (!S.q.length) return;
    var a = audio(); if (!a) return;
    hushBGM();
    S.e = 60 / S.tempo / 2;
    playFrom = S.bars[0].s; playTo = S.bars[S.bars.length - 1].e;
    playT = a.currentTime + .12;
    flush();
    S.q.forEach(function (n) { var v = voice(n.m, playT + (n.s - playFrom) * S.e, (n.e - n.s) * S.e * .96, .24); if (v) bag.push(v); });
    if (S.backing) CHORDS.forEach(function (c) { if (c.at >= playFrom) pad(c, playT + (c.at - playFrom) * S.e, 4 * S.e); });
    S.mode = 'play'; S.pp = playFrom; setBtns(); ensureLoop();
  };
  var stopPlay = function () {
    if (S.mode !== 'play') return;
    S.mode = 'done'; flush();
    $$('.lsm-sheet .on').forEach(function (x) { x.classList.remove('on'); });
    if (layout && layout.ph) layout.ph.setAttribute('x', -10);
    setBtns();
  };
  var playFrame = function () {
    var p = playFrom + (ac.currentTime - playT) / S.e;
    S.pp = p;
    if (p >= playTo + .2) { stopPlay(); return; }
    if (layout && layout.ph) layout.ph.setAttribute('x', xAt(Math.max(playFrom, p)) - 1);
    var cur = -1; S.q.forEach(function (n, i) { if (p >= n.s && p < n.e) cur = i; });
    $$('.lsm-sheet [data-i]').forEach(function (x) { x.classList.toggle('on', +x.getAttribute('data-i') === cur); });
  };

  /* ───── 단추 ───── */
  var setBtns = function () {
    var rec = S.mode === 'count' || S.mode === 'rec';
    bRec.innerHTML = rec ? '<i class="sq"></i>멈춤' : '<i class="dot"></i>' + (S.q.length ? '다시 녹음' : '녹음');
    bRec.setAttribute('aria-pressed', rec ? 'true' : 'false');
    bPlay.disabled = !S.q.length || rec;
    bPlay.innerHTML = S.mode === 'play' ? '<i class="sq"></i>멈춤' : '▶ 들어 보기';
    bAgain.disabled = rec || (!S.q.length && !S.raw.length);
  };
  bRec.addEventListener('click', function () { if (S.mode === 'count' || S.mode === 'rec') finishRec(); else startRec(); });
  bPlay.addEventListener('click', function () { if (S.mode === 'play') stopPlay(); else startPlay(); });
  bAgain.addEventListener('click', function () {
    stopPlay(); S.raw = []; S.q = []; S.bars = []; snap = null; layout = null; S.mode = 'idle';
    var h0 = sheet.offsetHeight; sheet.classList.remove('show'); sheet.innerHTML = ''; setBtns(); drawRoll(performance.now()); intro();
    if (sheet.offsetHeight !== h0) relayout();
  });
  var seg = function (name, fn) {
    var bs = $$('[data-' + name + ']');
    bs.forEach(function (b) {
      b.addEventListener('click', function () {
        if (S.mode === 'count' || S.mode === 'rec') return;
        bs.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        fn(b.getAttribute('data-' + name));
      });
    });
  };
  seg('unit', function (v) { S.unit = +v; stopPlay(); if (S.raw.length) { S.mode = 'done'; quantize(true); } });
  seg('tempo', function (v) { S.tempo = +v; });
  var tg = function (sel, key) { var b = $(sel); b.addEventListener('click', function () { S[key] = !S[key]; b.setAttribute('aria-pressed', S[key] ? 'true' : 'false'); if (key === 'backing') { drawRoll(performance.now()); if (S.q.length) { drawSheet(); report(); } } }); };
  tg('[data-act="backing"]', 'backing'); tg('[data-act="click"]', 'click');
  // 노랫말 고르기 · 직접 쓰기
  var lin = $('.lsm-lyr input');
  $$('[data-lyric]').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('[data-lyric]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      S.lyric = b.getAttribute('data-lyric'); lin.value = S.lyric; lyricChanged();
    });
  });
  lin.addEventListener('input', function () {
    $$('[data-lyric]').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
    S.lyric = lin.value.slice(0, 24) || ' '; lyricChanged();
  });
  var lyricChanged = function () {
    $('.lsm-syl').textContent = syl().length + '글자';
    if (S.q.length) { drawSheet(); report(); } else intro();
  };
  var intro = function () {
    say('<b>● 녹음</b>을 누르면 예비박 네 번이 울립니다. 이어지는 <b>두 마디</b> 동안 노랫말 「' + esc(S.lyric.trim()) + '」(' + syl().length + '글자)를 떠올리며 건반을 쳐 보세요.' + (matchMedia('(pointer:fine)').matches ? ' 컴퓨터 자판 <kbd>A</kbd><kbd>S</kbd><kbd>D</kbd><kbd>F</kbd>…도 건반이 됩니다.' : ''));
  };

  /* ───── 시작 ───── */
  buildKeys(); size(); drawRoll(0); setBtns(); lyricChanged();
  var rw = root.clientWidth;
  window.addEventListener('resize', function () {
    if (Math.abs(root.clientWidth - rw) < 2) return; rw = root.clientWidth;
    buildKeys(); size(); drawRoll(performance.now()); if (S.q.length) drawSheet();
  });
  ['pointerdown', 'keydown'].forEach(function (t) { root.addEventListener(t, function () { audio(); }, { once: true, passive: true }); });
})();
