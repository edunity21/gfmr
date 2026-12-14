/* GFMR 참여 신청 — 사이트 디자인의 신청서, 응답은 대표 교사의 구글 설문지에 저장 */
{
  const html = document.documentElement;
  const A = window.anime;
  if (!A && html.classList.contains('m')) { html.classList.remove('m'); html.classList.add('rm'); }
  const M = html.classList.contains('m') && !!A;
  const NS = 'http://www.w3.org/2000/svg';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* 응답이 저장되는 구글 설문지 */
  const GF = 'https://docs.google.com/forms/d/e/1FAIpQLScjV4WkYJMRaavjcJi7LkfUpEjHlXGQnerNWdEJLwm4XJYGBg/';
  const E = { name: 'entry.1274981129', school: 'entry.1898988532', phone: 'entry.116398048', email: 'entry.350146974', req: 'entry.507321011', proof: 'entry.2109160253', plan: 'entry.931322016', agree: 'entry.530327153' };

  /* 계기판 */
  const ticks = $('#ticks'), arcsG = $('#arcs'), arcs = [];
  if (ticks) for (let t = 0; t < 120; t++) {
    const l = document.createElementNS(NS, 'line'), a = t * 3 * Math.PI / 180, lg = t % 5 === 0;
    l.setAttribute('x1', 250 + Math.cos(a) * 222); l.setAttribute('y1', 250 + Math.sin(a) * 222);
    l.setAttribute('x2', 250 + Math.cos(a) * (lg ? 238 : 231)); l.setAttribute('y2', 250 + Math.sin(a) * (lg ? 238 : 231));
    l.setAttribute('stroke', lg ? '#3B4C6E' : '#26344F'); l.setAttribute('stroke-width', lg ? 2 : 1.2);
    ticks.appendChild(l);
  }
  if (arcsG) {
    const C = ['#E0A93B', '#F2B544', '#2FB3B3', '#6FA8FF', '#7BD389'], n = C.length, r = 196;
    C.forEach((c, i) => {
      const s = (-90 + i * 360 / n + 5) * Math.PI / 180, e = (-90 + (i + 1) * 360 / n - 5) * Math.PI / 180;
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', `M${250 + Math.cos(s) * r} ${250 + Math.sin(s) * r} A${r} ${r} 0 0 1 ${250 + Math.cos(e) * r} ${250 + Math.sin(e) * r}`);
      p.setAttribute('class', 'arc'); p.setAttribute('stroke', c); p.style.color = c; arcsG.appendChild(p); arcs.push(p);
      const o = document.createElementNS(NS, 'circle'); o.setAttribute('cx', 250 + Math.cos(e + .06) * r); o.setAttribute('cy', 250 + Math.sin(e + .06) * r); o.setAttribute('r', 5); o.setAttribute('fill', c); arcsG.appendChild(o);
    });
  }

  /* 첫 화면 움직임 */
  if (M) {
    A.animate('.ap-hero .rv', { opacity: [0, 1], y: [28, 0], duration: 1000, delay: A.stagger(110, { start: 150 }), ease: 'outExpo' });
    A.animate('.ap-dial', { opacity: [0, 1], scale: [0.86, 1], duration: 1400, ease: 'outExpo' });
    A.animate(A.svg.createDrawable(arcs), { draw: ['0 0', '0 1'], duration: 1500, delay: A.stagger(150, { start: 300 }), ease: 'inOut(3)' });
    A.animate('.ap-dial .core', { scale: [0.6, 1], opacity: [0, 1], duration: 1100, delay: 500, ease: 'outElastic(1, .6)' });
    A.animate('.ap-meta i', { scale: [1, 1.6, 1], duration: 1600, delay: A.stagger(260), loop: true, loopDelay: 900, ease: 'inOutSine' });
  }

  /* 섹션이 보일 때 떠오르기 */
  const seen = new WeakSet();
  const NOFX = /[?&]demo=/.test(location.search);        // 작성 예시(시연): 커서가 정확히 맞도록 떠오르는 움직임 없이
  if (NOFX) document.documentElement.classList.add('nofx');
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting || seen.has(e.target)) return;
    seen.add(e.target); io.unobserve(e.target);
    const el = e.target;
    if (!M || NOFX) return;
    A.animate(el, { opacity: [0, 1], y: [28, 0], duration: 900, ease: 'outExpo' });
    A.animate($('.n', el), { opacity: [0, 1], y: [24, 0], duration: 900, delay: 150, ease: 'outBack(2)' });
    if (el.id === 's1') A.animate($$('.fld', el), { opacity: [0, 1], y: [22, 0], duration: 800, delay: A.stagger(90, { start: 200 }), ease: 'outQuart' });
    if (el.id === 's2') A.animate($$('.ck', el), { opacity: [0, 1], y: [26, 0], scale: [0.96, 1], duration: 700, delay: A.stagger(55, { start: 220 }), ease: 'outQuart' });
    if (el.id === 's3') A.animate($$('.tk', el), { opacity: [0, 1], scale: [0.8, 1], duration: 800, delay: A.stagger(120, { start: 300 }), ease: 'outElastic(1, .6)' });
    if (el.id === 's4') A.animate($$('.ap-agree dt, .ap-agree dd', el), { opacity: [0, 1], x: [-18, 0], duration: 700, delay: A.stagger(60, { start: 200 }), ease: 'outQuart' });
  }), { threshold: 0.12 });
  $$('.ap-main .rv').forEach(el => io.observe(el));

  /* 입력 도우미 */
  const form = $('#apf');
  const f = k => form.elements[k];
  const phoneFmt = v => {
    const d = v.replace(/\D/g, '').slice(0, 11);
    if (d.length < 4) return d;
    if (d.length < 8) return d.slice(0, 3) + '-' + d.slice(3);
    return d.slice(0, 3) + '-' + d.slice(3, d.length - 4) + '-' + d.slice(d.length - 4);
  };
  f('phone').addEventListener('input', e => { const p = e.target.selectionStart === e.target.value.length; e.target.value = phoneFmt(e.target.value); if (p) e.target.setSelectionRange(e.target.value.length, e.target.value.length); });

  const RULE = {
    name: v => v.trim().length >= 2,
    school: v => v.trim().length >= 2,
    phone: v => /^01[016789]-\d{3,4}-\d{4}$/.test(v.trim()),
    email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())
  };
  const fieldOk = k => RULE[k](f(k).value);
  const markField = k => { const box = f(k).closest('.fld'); box.classList.toggle('bad', !fieldOk(k)); return fieldOk(k); };
  Object.keys(RULE).forEach(k => {
    f(k).addEventListener('blur', () => { if (f(k).value.trim()) markField(k); });
    f(k).addEventListener('input', () => { const box = f(k).closest('.fld'); if (box.classList.contains('bad') && fieldOk(k)) box.classList.remove('bad'); prog(); });
  });

  const reqs = () => $$('input[name=req]:checked', form).map(i => i.value);
  const tasks = () => $$('input[name=task]:checked', form).map(i => i.value);
  const cnt = $('#cnt');
  $$('input[name=req]', form).forEach(i => i.addEventListener('change', () => {
    const n = reqs().length; cnt.textContent = n;
    if (M) A.animate(cnt, { scale: [1.5, 1], duration: 500, ease: 'outBack(3)' });
    const card = i.closest('.ck');
    if (i.checked) { card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash'); if (M) A.animate(card, { scale: [0.97, 1], duration: 450, ease: 'outBack(3)' }); }
    if (n) $('#s2').classList.remove('bad');
    prog();
  }));
  $$('input[name=task]', form).forEach(i => i.addEventListener('change', () => { if (i.checked && M) A.animate(i.closest('.tk'), { scale: [0.9, 1], duration: 500, ease: 'outBack(3)' }); prog(); }));
  ['proof', 'plan'].forEach(k => f(k).addEventListener('input', prog));
  f('agree').addEventListener('change', () => { if (f('agree').checked) $('#s4').classList.remove('bad'); prog(); });

  /* 증빙 파일 올리기: 성명·학교를 미리 채운 구글 설문지(파일 업로드)로 연결 */
  const UP = 'https://docs.google.com/forms/d/e/1FAIpQLSfg0NjmTxTJk4JqWRS69AtmWTEr8VhKS8xzwwAa_AnhfNB3zA/viewform';
  const upLink = () => {
    const q = new URLSearchParams({ usp: 'pp_url' });
    if (f('name').value.trim()) q.set('entry.1184851888', f('name').value.trim());
    if (f('school').value.trim()) q.set('entry.1477381808', f('school').value.trim());
    $$('[data-up]').forEach(a => { a.href = UP + '?' + q.toString(); });
  };
  ['name', 'school'].forEach(k => f(k).addEventListener('input', upLink)); upLink();

  /* 진행 막대 */
  const P = $$('.ap-prog a'), bar = $('.ap-prog');
  function prog() {
    const p1 = Object.keys(RULE).filter(fieldOk).length / 4;
    const p2 = reqs().length ? 1 : 0;
    const p3 = [f('proof').value.trim(), tasks().length, f('plan').value.trim()].filter(Boolean).length / 3;
    const p4 = f('agree').checked ? 1 : 0;
    [p1, p2, p3, p4].forEach((v, i) => { P[i].style.setProperty('--p', v); P[i].classList.toggle('ok', i === 2 ? v > 0 : v === 1); });
    bar.style.setProperty('--all', (p1 + p2 + p4) / 3);
  }
  const secIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const i = ['s1', 's2', 's3', 's4'].indexOf(e.target.id);
    P.forEach((a, j) => a.classList.toggle('on', j === i));
  }), { rootMargin: '-40% 0px -55% 0px' });
  ['s1', 's2', 's3', 's4'].forEach(id => secIO.observe($('#' + id)));
  prog();

  /* 보내기 */
  const go = $('#go'), fail = $('#fail');
  const stamp = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`; };
  const payload = () => {
    const t = tasks(), plan = f('plan').value.trim();
    return {
      [E.name]: f('name').value.trim(), [E.school]: f('school').value.trim(), [E.phone]: f('phone').value.trim(), [E.email]: f('email').value.trim(),
      [E.req]: reqs().join('\n'), [E.proof]: f('proof').value.trim(),
      [E.plan]: (t.length ? `[함께하고 싶은 과제] ${t.join(', ')}` : '') + (t.length && plan ? '\n' : '') + plan,
      [E.agree]: `동의함 (${stamp()})`
    };
  };
  function check() {
    let first = null;
    Object.keys(RULE).forEach(k => { if (!markField(k) && !first) first = f(k); });
    const s2 = !reqs().length; $('#s2').classList.toggle('bad', s2); if (s2 && !first) first = $('input[name=req]', form);
    const s4 = !f('agree').checked; $('#s4').classList.toggle('bad', s4); if (s4 && !first) first = f('agree');
    if (first) {
      const sec = first.closest('.ap-sec');
      sec.scrollIntoView({ behavior: M ? 'smooth' : 'auto', block: 'start' });
      setTimeout(() => first.focus({ preventScroll: true }), M ? 500 : 0);
      if (M) A.animate(sec, { x: [0, -10, 10, -6, 6, 0], duration: 500, ease: 'inOutSine' });
      return false;
    }
    return true;
  }
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    fail.classList.remove('on');
    if (!check()) return;
    const data = payload();
    if (f('website').value) { done(data); return; }      // 자동 입력 프로그램은 조용히 넘김
    if (window.GFMR_DEMO && window.GFMR_DEMO.active()) { $('#done').classList.add('demo'); done(data); return; }   // 작성 예시(시연)는 보내지 않음
    go.disabled = true; go.classList.add('busy'); $('.tx', go).textContent = '보내는 중';
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 15000);
    try {
      await fetch(GF + 'formResponse', { method: 'POST', mode: 'no-cors', body: new URLSearchParams(data), signal: ctl.signal });
      clearTimeout(tm);
      try { sessionStorage.setItem('gfmr-applied', '1'); } catch (e) {}
      done(data);
    } catch (e) {
      clearTimeout(tm);
      const q = new URLSearchParams({ usp: 'pp_url', ...data });
      $('#fallback').href = GF + 'viewform?' + q.toString();
      fail.classList.add('on');
      go.disabled = false; go.classList.remove('busy'); $('.tx', go).textContent = '다시 보내기';
    }
  });

  /* 접수 완료 화면 */
  function done(data) {
    upLink();
    const box = $('#done'), sum = $('#d-sum');
    $('#d-name').textContent = (f('name').value.trim() || '') + ' 선생님';
    const nums = reqs().map(v => v.split('.')[0].padStart(2, '0')).join(' · ');
    const rows = [['성명', data[E.name]], ['소속 학교', data[E.school]], ['연락처', `${data[E.phone]}\n${data[E.email]}`], ['해당 요건', nums ? `${nums} (${reqs().length}개)` : '-']];
    if (tasks().length) rows.push(['관심 과제', tasks().join(' · ')]);
    sum.innerHTML = '';
    rows.forEach(([k, v]) => { const d = document.createElement('div'), t = document.createElement('dt'), dd = document.createElement('dd'); t.textContent = k; dd.textContent = v; d.append(t, dd); sum.appendChild(d); });
    const show = () => {
      form.style.display = 'none'; bar.style.display = 'none';
      box.classList.add('on');
      box.scrollIntoView({ behavior: 'auto', block: 'start' });
      box.focus({ preventScroll: true });
      if (!M) return;
      A.animate(box, { opacity: [0, 1], scale: [0.96, 1], duration: 800, ease: 'outExpo' });
      A.animate($$('.mono, h2, .ld, .sum, .ap-next, .ap-acts', box), { opacity: [0, 1], y: [24, 0], duration: 800, delay: A.stagger(110, { start: 700 }), ease: 'outExpo' });
      A.animate($$('.sum div', box), { opacity: [0, 1], x: [-16, 0], duration: 600, delay: A.stagger(80, { start: 1100 }), ease: 'outQuart' });
      const burst = $('.burst', box), C = ['#E0A93B', '#F2B544', '#2FB3B3', '#6FA8FF', '#7BD389', '#FF7A6B'], dots = [];
      for (let i = 0; i < 36; i++) { const b = document.createElement('b'); b.style.background = C[i % C.length]; burst.appendChild(b); dots.push(b); }
      A.animate(dots, {
        x: () => A.utils.random(-260, 260), y: () => A.utils.random(-170, 210), scale: [{ to: 1.4, duration: 300 }, { to: 0, duration: 900 }],
        opacity: [1, 0], duration: 1400, delay: A.stagger(12, { start: 650 }), ease: 'outExpo',
        onComplete: () => dots.forEach(d => d.remove())
      });
    };
    if (M) A.animate(form, { opacity: [1, 0], y: [0, -20], duration: 450, ease: 'inQuad', onComplete: show }); else show();
  }

  /* 알리기 */
  $('#share').addEventListener('click', async e => {
    const url = 'https://edunity21.github.io/gfmr/apply.html', title = '지프머 2027 회원 참여 신청';
    if (navigator.share) { try { await navigator.share({ title, text: '글로컬선도음악연구회(GFMR·지프머)에서 함께할 음악 선생님을 찾습니다.', url }); } catch (x) {} return; }
    try { await navigator.clipboard.writeText(url); e.target.textContent = '신청 링크를 복사했습니다'; } catch (x) { location.href = url; }
  });
}
