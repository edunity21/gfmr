/* 신청서 작성 예시(시연) — 화면 속 커서가 신청서를 직접 채워 보이고, 실제로는 아무것도 보내지 않는다.
   apply.html?demo=1 로 열거나 '작성 예시 보기' 단추를 누르면 시작한다. */
(() => {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const form = $('#apf');
  if (!form) return;
  const touch = matchMedia('(pointer: coarse)').matches;
  const reduce = document.documentElement.classList.contains('rm');

  /* 예시 값: 실제 사람이 아닌 가상의 값 */
  const V = {
    name: '김지프', school: '예시중학교', phone: '01012345678', email: 'demo@example.com',
    req: [3, 9],
    proof: '2026 디지털·AI 활용 역량 강화 심화 과정 이수\n2026 에듀테크 실증 전문가 양성과정(심화) 이수',
    task: ['LOCAL', 'FRONTIER'],
    plan: '우리 지역 민요를 AI로 다시 편곡해 학생들과 함께 부르는 수업을 지프머 선생님들과 만들고 싶습니다.'
  };

  /* 화면 요소: 커서, 안내 막대 */
  const css = document.createElement('style');
  css.textContent = `
  .dm-cur{position:fixed;left:0;top:0;z-index:90;pointer-events:none;width:30px;height:30px;transform:translate(-100px,-100px);transition:opacity .3s;filter:drop-shadow(0 4px 10px rgba(0,0,0,.5))}
  .dm-cur svg{width:30px;height:30px;display:block}
  .dm-cur.tap svg{display:none}
  .dm-cur.tap::before{content:"";position:absolute;left:-14px;top:-14px;width:28px;height:28px;border-radius:50%;background:rgba(224,169,59,.45);border:2px solid #E0A93B}
  .dm-ring{position:fixed;z-index:89;pointer-events:none;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;border:2px solid #E0A93B;opacity:0}
  .dm-ring.go{animation:dmRing .55s ease-out}
  @keyframes dmRing{0%{transform:scale(.3);opacity:1}100%{transform:scale(1.6);opacity:0}}
  .dm-bar{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:91;width:min(720px,calc(100vw - 24px));display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:14px;align-items:center;padding:14px 16px;border-radius:18px;background:rgba(11,19,34,.96);border:1px solid #E0A93B;box-shadow:0 18px 50px rgba(0,0,0,.55);color:#E8ECF4;font:500 15px/1.5 'IBM Plex Sans KR',system-ui,sans-serif}
  .dm-bar .st{font:600 12px/1 'IBM Plex Mono',monospace;letter-spacing:.1em;color:#14284B;background:#E0A93B;border-radius:999px;padding:7px 10px;white-space:nowrap}
  .dm-bar .tx{word-break:keep-all}
  .dm-bar .tx small{display:block;color:#8A96AD;font-size:12px;margin-top:2px}
  .dm-bar .bt{display:flex;gap:6px}
  .dm-bar button{border:1px solid #3B4C6E;background:#152038;color:#E8ECF4;border-radius:10px;padding:8px 11px;font:500 13px/1 'IBM Plex Sans KR',sans-serif;cursor:pointer;white-space:nowrap}
  .dm-bar button.y{background:#E0A93B;color:#14284B;border-color:#E0A93B}
  .dm-bar::before{content:"시연 · 실제로 보내지 않습니다";position:absolute;left:16px;top:-12px;padding:3px 10px;border-radius:999px;background:#FF7A6B;color:#14284B;font:700 11px/1.4 'IBM Plex Sans KR',sans-serif;letter-spacing:.02em}
  .dm-bar.fin::before{content:"시연 끝"}
  .ap-done.demo::after{content:"시연 화면입니다 · 실제로 접수되지 않았습니다";position:absolute;top:14px;left:50%;transform:translateX(-50%);padding:5px 12px;border-radius:999px;background:#FF7A6B;color:#14284B;font:700 12px/1.4 'IBM Plex Sans KR',sans-serif;white-space:nowrap}
  .dm-hl{outline:3px solid #E0A93B!important;outline-offset:4px;border-radius:12px}
  @media(max-width:700px){.dm-bar{grid-template-columns:minmax(0,1fr) auto;bottom:10px;padding:16px 12px 12px;gap:8px 10px;font-size:14px}.dm-bar .st{grid-column:1/-1;justify-self:start}.dm-bar .bt{flex-direction:column}}
  `;
  document.head.appendChild(css);

  let cur, ring, bar, on = false, paused = false, stopped = false, pos = [innerWidth / 2, innerHeight * 0.7];
  let S = 1, SYNC = false;                       // S: 시간 배율(싱크 모드에서 빠르게)
  const build = () => {
    cur = document.createElement('div'); cur.className = 'dm-cur' + (touch ? ' tap' : '');
    cur.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 2l15 9.5-6.6 1.4L9.6 20z" fill="#fff" stroke="#14284B" stroke-width="1.4" stroke-linejoin="round"/></svg>';
    ring = document.createElement('div'); ring.className = 'dm-ring';
    bar = document.createElement('div'); bar.className = 'dm-bar'; bar.setAttribute('role', 'status'); bar.setAttribute('aria-live', 'polite');
    bar.innerHTML = '<span class="st">작성 예시</span><span class="tx"></span><span class="bt">' + (SYNC ? '' : '<button type="button" data-a="p">일시정지</button><button type="button" class="y" data-a="x">직접 쓰기</button>') + '</span>';
    if (SYNC) bar.style.gridTemplateColumns = 'auto minmax(0,1fr)';
    document.body.append(cur, ring, bar);
    bar.addEventListener('click', e => {
      const a = e.target.closest('button'); if (!a) return;
      if (a.dataset.a === 'p') { paused = !paused; a.textContent = paused ? '계속' : '일시정지'; }
      if (a.dataset.a === 'x') quit();
      if (a.dataset.a === 'r') location.href = 'apply.html?demo=1';
      if (a.dataset.a === 'w') quit();
    });
  };
  const say = (t, sub) => { bar.querySelector('.tx').innerHTML = ''; const b = document.createElement('span'); b.textContent = t; bar.querySelector('.tx').appendChild(b); if (sub) { const s = document.createElement('small'); s.textContent = sub; bar.querySelector('.tx').appendChild(s); } };
  const step = n => { bar.querySelector('.st').textContent = n; };
  /* 직접 쓰기: 예시 값을 지운 깨끗한 신청서로 */
  const quit = () => { stopped = true; location.href = 'apply.html#s1'; };

  /* 기다리기(일시정지를 따름) */
  const wait = ms => new Promise((res, rej) => {
    let left = ms * S, t0 = performance.now();
    const f = now => { if (stopped) return rej(new Error('stop')); if (!paused) left -= now - t0; t0 = now; if (left <= 0) res(); else requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
  const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const setPos = (x, y) => { pos = [x, y]; cur.style.transform = `translate(${x - (touch ? 0 : 4)}px,${y - (touch ? 0 : 2)}px)`; };
  /* 목표(tg)는 [x, y] 또는 그 자리를 돌려주는 함수: 요소가 움직여도 매 프레임 다시 재서 정확히 도착 */
  const moveTo = (tg, ms) => new Promise((res, rej) => {
    const at = () => typeof tg === 'function' ? tg() : tg;
    const [x0, y0] = pos, [x1, y1] = at(), d = Math.hypot(x1 - x0, y1 - y0), T = (ms || Math.min(900, 320 + d * 0.7)) * Math.max(SYNC ? 0.35 : 0.55, S);
    let t = 0, last = performance.now();
    const f = now => { if (stopped) return rej(new Error('stop')); if (!paused) t += now - last; last = now; const k = Math.min(1, t / T), e = ease(k), [x, y] = at(); setPos(x0 + (x - x0) * e, y0 + (y - y0) * e); if (k < 1) requestAnimationFrame(f); else res(); };
    requestAnimationFrame(f);
  });
  /* 요소를 화면 가운데로 굴린 뒤 그 위로 커서 이동 */
  /* 화면에서 가리지 않는 곳: 위쪽 단계 표시줄 아래 ~ 아래쪽 안내 막대 위 */
  const safe = () => {
    const pg = document.querySelector('.ap-prog'), pr = pg && getComputedStyle(pg).display !== 'none' ? pg.getBoundingClientRect() : null;
    const top = Math.max(70, pr && pr.bottom > 0 && pr.bottom < innerHeight / 2 ? pr.bottom + 8 : 70);
    const bot = bar ? Math.min(innerHeight - 8, bar.getBoundingClientRect().top - 10) : innerHeight - 8;
    return [top, Math.max(top + 80, bot)];
  };
  const bring = async (el, block) => {
    const r = el.getBoundingClientRect(), [t0, b0] = safe();
    const top = block === 'start' ? r.top + scrollY - t0 - 6 : r.top + scrollY - ((t0 + b0) / 2 - Math.min(r.height, b0 - t0) / 2);
    if (SYNC) {                                  // 싱크 모드: 짧고 일정한 시간에 굴리기
      const y0 = scrollY, y1 = Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, top)), T = reduce ? 0 : 380;
      if (Math.abs(y1 - y0) < 2) return;
      await new Promise(res => { const t0 = performance.now(); const f = now => { const k = T ? Math.min(1, (now - t0) / T) : 1; scrollTo(0, y0 + (y1 - y0) * ease(k)); if (k < 1 && !stopped) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
      return;
    }
    scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' });
    let last = -1, still = 0;
    while (still < 6) { await wait(50); if (Math.abs(scrollY - last) < 1) still++; else still = 0; last = scrollY; }
  };
  const spot = (el, fx = 0.5, fy = 0.5) => () => { const r = el.getBoundingClientRect(); return [r.left + r.width * fx, r.top + r.height * fy]; };
  const pointAt = async (el, fx, fy) => {
    const r = el.getBoundingClientRect(), [t0, b0] = safe();
    if (r.top < t0 || r.bottom > b0) await bring(el);         // 가려져 있으면 먼저 보이는 곳으로
    await moveTo(spot(el, fx, fy)); setPos(...spot(el, fx, fy)());
  };
  const click = async () => {
    try { const h = document.elementFromPoint(pos[0], pos[1]); (window.__dmClicks = window.__dmClicks || []).push([Math.round(pos[0]), Math.round(pos[1]), h ? (h.id || h.className || h.tagName).toString().slice(0, 30) : '-']); } catch (e) {}
    ring.style.left = pos[0] + 'px'; ring.style.top = pos[1] + 'px'; ring.classList.remove('go'); void ring.offsetWidth; ring.classList.add('go'); await wait(260); };
  const fire = (el, type) => el.dispatchEvent(new Event(type, { bubbles: true }));
  /* 글자를 한 자씩 */
  const type = (el, text, per) => new Promise((res, rej) => {   // 화면 빠르기와 상관없이 시간에 맞춰 한 자씩
    el.focus({ preventScroll: true }); el.value = '';
    const chars = Array.from(text), step = (per || 55) * S;
    let t = 0, last = performance.now(), n = 0;
    const f = now => {
      if (stopped) return rej(new Error('stop'));
      if (!paused) t += now - last; last = now;
      const m = Math.min(chars.length, Math.floor(t / step) + 1);
      if (m !== n) { n = m; el.value = chars.slice(0, n).join(''); fire(el, 'input'); }
      if (n < chars.length) requestAnimationFrame(f); else { fire(el, 'change'); setTimeout(res, step); }
    };
    requestAnimationFrame(f);
  });
  const field = k => form.elements[k];
  const tick = async input => {                          // 네모 칸(.bx)이 있으면 그 칸을, 없으면 칩 가운데를 누름
    const lab = input.closest('label'), box = lab.querySelector('.bx') || lab;
    await bring(lab); await pointAt(box); await click();
    if (!input.checked) { input.checked = true; fire(input, 'change'); }
    await wait(350);
  };

  async function run(opts) {
    if (on) return; on = true; stopped = false; paused = false;
    opts = opts || {}; SYNC = !!opts.sync; S = opts.scale || 1;
    if (SYNC) { V.proof = '2026 디지털·AI 활용 역량 강화 심화 과정 이수'; V.plan = '지역 민요를 AI로 편곡하는 수업을 함께 만들고 싶어요.'; }
    build(); setPos(innerWidth * 0.5, innerHeight * 0.6);
    if (SYNC || /[?&]demo=/.test(location.search)) document.documentElement.classList.add('nofx');
    try {
      if (!SYNC) {
        step('시작'); say('신청서를 작성하는 예시를 보여 드립니다.', '화면 속 커서가 대신 채웁니다. 실제로는 아무것도 보내지 않습니다.');
        scrollTo({ top: 0, behavior: 'auto' }); await wait(2200);
        const startBtn = $('.ap-cta .btn.y');
        step('준비'); say('‘신청서 작성하기’를 누르면 첫 단계로 내려갑니다.');
        await bring(startBtn); await pointAt(startBtn); await click();
      }

      step('01 기본 정보'); say('성명과 소속 학교를 적습니다.');
      await bring(field('name').closest('.fld'));
      await pointAt(field('name'), 0.2); await click(); await type(field('name'), V.name, 160);
      await pointAt(field('school'), 0.2); await click(); await type(field('school'), V.school, 120);
      say('휴대전화는 숫자만 눌러도 ‘-’가 저절로 들어갑니다.', '이메일까지 적으면 첫 단계가 끝납니다.');
      await pointAt(field('phone'), 0.2); await click(); await type(field('phone'), V.phone, 70);
      await pointAt(field('email'), 0.2); await click(); await type(field('email'), V.email, 45);
      field('email').blur(); await wait(700);

      step('02 해당 요건'); say('해당하는 요건을 모두 고릅니다.', '열 가지 가운데 하나만 해당해도 신청할 수 있어요.');
      await bring($('#s2 .ap-h'), 'start'); await wait(900);
      for (const n of V.req) await tick($$('input[name=req]', form)[n - 1]);
      if (!SYNC) { const cnt = $('.ap-count'); await bring(cnt); await pointAt(cnt, 0.3); cnt.classList.add('dm-hl'); say(`고른 요건이 ${V.req.length}개로 세어집니다.`); await wait(1500); cnt.classList.remove('dm-hl'); }

      step('03 활동과 자료'); say('고른 요건을 뒷받침할 실적을 적습니다.');
      await bring(field('proof')); await pointAt(field('proof'), 0.2, 0.3); await click(); await type(field('proof'), V.proof, 38);
      const up = $('.ap-up'); await bring(up); await pointAt($('.go-up', up) || up);
      up.classList.add('dm-hl');
      say('이수증·상장 같은 증빙 파일은 ‘증빙 파일 올리기’로 따로 올립니다.', '구글 계정 로그인이 필요합니다. 시연에서는 누르지 않아요.');
      await wait(3200); up.classList.remove('dm-hl');
      say('함께하고 싶은 과제를 고르고, 해 보고 싶은 활동을 적습니다.', '이 칸들은 선택입니다.');
      for (const t of V.task) await tick($(`input[name=task][value=${t}]`, form));
      await bring(field('plan')); await pointAt(field('plan'), 0.2, 0.3); await click(); await type(field('plan'), V.plan, 34);

      step('04 동의와 제출'); say('개인정보 수집·이용 안내를 읽고 동의합니다.');
      await bring($('#s4 .ap-h'), 'start'); await wait(1200);
      const agree = field('agree'); const yes = agree.closest('label'); await bring(yes); await pointAt(yes.querySelector('.bx') || yes); await click();
      if (!agree.checked) { agree.checked = true; fire(agree, 'change'); }
      await wait(600);
      say('‘참여 신청하기’를 누르면 신청이 접수됩니다.', '시연에서는 실제로 보내지 않고 접수 화면만 보여 드립니다.');
      const go = $('#go'); await bring(go); await pointAt(go); await wait(500); await click();
      form.requestSubmit ? form.requestSubmit(go) : go.click();
      await wait(1600);

      step('완료'); say('접수 완료! 마지막으로 증빙 파일을 올리면 신청이 끝납니다.', '실제 신청에서는 이 화면의 ‘증빙 파일 올리기’를 눌러 주세요.');
      const nx = $('.ap-next'); if (nx) { await bring(nx); await pointAt($('.ap-go', nx) || nx); nx.classList.add('dm-hl'); }
      await wait(3600); if (nx) nx.classList.remove('dm-hl');

      if (SYNC) { try { parent.postMessage({ gfmrDemo: 'done' }, location.origin); } catch (x) {} return; }
      step('끝'); say('시연이 끝났습니다. 이제 직접 써 보세요.');
      cur.style.opacity = 0; bar.classList.add('fin');
      bar.querySelector('.bt').innerHTML = '<button type="button" data-a="r">다시 보기</button><button type="button" class="y" data-a="w">직접 신청서 쓰기</button>';
    } catch (e) { /* 멈춤 */ }
  }

  window.GFMR_DEMO = { active: () => on, run, stop: () => { stopped = true; } };
  const b = $('#demo-go'); if (b) b.addEventListener('click', run);
  if (/[?&]demo=1/.test(location.search)) addEventListener('load', () => setTimeout(run, 600));
})();
