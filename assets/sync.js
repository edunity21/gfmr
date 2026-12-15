/* 오디오 싱크 스크롤 — 누르면 나레이션 문장과 노래 가사에 맞춰 화면이 해당 부분으로 따라간다.
   누르지 않으면 지금처럼 소리만 나온다. 직접 스크롤하거나 다시 누르면 멈춘다. */
(() => {
  const core = window.FutureSoundBGM;
  if (!core || !core.audio) return;
  const audio = core.audio;
  const html = document.documentElement;
  const M = html.classList.contains('m');

  /* 시각(초, 배경음악 파일 기준) → 이동할 곳. 앞 52초는 나레이션, 그 뒤는 시그니처송 */
  const CUES = [
    [0, '#top', '첫 화면'],
    [9.6, '.hero .stats', '27명 · 23개 학교'],
    [14.9, '#a1', '고쳐 쓰는 AI'],
    [20.0, '#a2', '교사가 지은 플랫폼'],
    [23.9, '#a3', '연주가 악보로'],
    [26.7, '#a5', '노래가 영상과 무대로'],
    [30.7, '#p2', '그리고 2027'],
    [32.9, '#b1', '디프머가 지프머로'],
    [38.1, '#b2', 'LOCAL'],
    [40.3, '#b3', 'GLOBAL'],
    [42.7, '#b4', 'FRONTIER'],
    /* 「무엇이 달라지나」는 중요한 내용이라 천천히 새긴다: 관문마다 약 2.3초(2026이 먼저 혼자 서고 → 2027이 나옴), 끝에서 다섯 가지를 한 장에 모아 1초쯤 보여 줌.
       lin: 관문 앞과 관문에서 느리게 머물며 걷기 / lead: 복도 제목 자리까지 다가가는 시간(ms).
       나레이션 길이가 정해져 있어, 「열 가지 요건」 복도는 싱크 재생에서 빼고 이 시간을 모두 여기에 썼다(요건은 노래 뒤쪽에서 하나씩 비춤).
       앞 장면(FRONTIER)에서 1초를 가져오고, 노래 전주에 아카이브 머리말로 가던 큐도 뺐다(첫 장면에 닿는 때는 그대로) */
    [44.8, '#change .mk@7', '무엇이 달라지나 · 2026에서 2027로 다섯 관문', 0, { glide: 13500, lin: 1, lead: 600 }],
    [59.2, '#arc .mk@1', '♪ 작은 교실 창가에 건반 하나 놓고', 0, { fly: 1150 }],
    [61.73, '#arc .mk@2', '♪ 작은 교실 창가에 건반 하나 놓고'],
    [64.8, '#arc .mk@3', '♪ 흥얼거린 멜로디가 악보로 피어나'],
    [67.83, '#arc .mk@4', '♪ 흥얼거린 멜로디가 악보로 피어나'],
    [70.8, '#arc .mk@5', '♪ 우리가 고친 음 하나, 우리가 지은 노래'],
    [73.92, '#arc .mk@6', '♪ 우리가 고친 음 하나, 우리가 지은 노래'],
    [77.1, '#arc .mk@7', '♪ 남도의 바람 타고 멀리멀리 퍼져가'],
    [80.48, '#arc .mk@8', '♪ 남도의 바람 타고 멀리멀리 퍼져가'],
    [83.6, '#arc .mk@9', '♪ 손끝에서 시작된 소리'],
    [87.5, '#arc .mk@10', '♪ 손끝에서 시작된 소리'],
    [91.1, '#arc .mk@11', '♪ 이제 세상과 이어져'],
    [94.98, '#arc .mk@12', '♪ 이제 세상과 이어져'],
    [99.2, '#p2', '♪ 디지털로 여는 미래 음악교육'],
    [101.98, '#globe .mk@1', '♪ 지역에서 세계의 최전선으로 · 지구본'],
    [104.31, '#globe .mk@2', '♪ 세계의 최전선으로 · 전남 동부 23개 학교'],
    [106.65, '#globe .mk@3', '♪ 23개 학교에서 142개국으로'],
    [108.97, '#globe .mk@4', '♪ 지, 에프, 엠, 알 · 실리콘밸리'],
    [111.3, '#globe .mk@5', '♪ 함께 노래해 · 앨라배마 글로컬 K-에듀센터'],
    [113.62, '#globe .mk@6', '♪ 지프머, 우리가 여는 내일 · 런던·브레멘'],
    [116.88, '#globe .mk@7', '♪ 지프머, 우리가 여는 내일 · 글로컬 네트워크'],
    [121.1, '#d2 .mk@2', '♪ 다도해 파도 소리, 남도의 노랫가락'],
    [125.6, '#d2 .mk@3', '♪ 세계의 교실과 함께 하나의 곡을 지어'],
    [130.1, '#d2 .mk@4', '♪ 나누면 커지는 수업, 이어지면 빛나는 꿈'],
    [134.6, '#d2 .mk@5', '♪ 너와 나의 교실이 무대가 되는 시간'],
    [139.1, '#arc .mk@13', '♪ 디지털로 잇는 지역과 세계의 소리'],
    [142.38, '#arc .mk@14', '♪ 디지털로 잇는 지역과 세계의 소리'],
    [145.15, '#arc .mk@16', '♪ 디지털로 여는 미래 음악교육'],
    [148.3, '#arc .mk@17', '♪ 지역에서 세계의 최전선으로'],
    [151.16, '#arc .mk@19', '♪ 지역에서 세계의 최전선으로'],
    [153.92, '#arc .mk@20', '♪ 지, 에프, 엠, 알, 함께 노래해'],
    /* 신청자 열 가지 요건: 첫 간주에서는 복도에서 둘씩 앞으로 나온다(관문마다 약 2.1초, 제목은 위에 남음).
       둘째 간주에서는 아래 목록에서 같은 짝으로 한 번 더 비추고(짝마다 1.36초), 열 가지를 모두 밝힌 뒤 신청 단추로 간다 */
    [156.3, '#join', '♪ 지프머, 우리가 여는 내일 · 열 가지 요건', 0, { fly: 1300 }],
    [157.75, '#join .mk@6', '♪ 간주 · 요건이 둘씩 다섯 관문', 0, { glide: 10550, lin: 1 }],
    /* 사전·사후 긍정률 그래프는 글자를 읽어야 하므로 화면 가득, 4초 넘게 머문다(빨리 다가가서 오래 보여 줌).
       다섯째 값: { fly: 날아가는 시간, glide: 미끄러져 가는 시간 } (ms) — 없으면 남은 시간에 맞춰 정함 */
    [168.6, '#arc .mk@21', '♪ 디프머에서 지프머로 · 숫자로 본 변화', 0, { fly: 1500 }],
    [171.42, '#arc .mk@22', '♪ 디프머에서 지프머로 · 사전·사후 긍정률', 0, { glide: 1200 }],
    [176.5, '#change .mk@7', '♪ 어제의 노래가 내일의 길이 돼 · 무엇이 달라지나 한눈에', 0, { fly: 1200 }],   // 앞에서 천천히 걸어 본 다섯 가지를 한 장으로 다시 새김
    [179.74, '#join .req', '♪ 열 가지 요건 · 한눈에'],
    [181.6, '#join .req li@1', '♪ 간주 · 요건 01–02', 'pair'],
    [182.95, '#join .req li@3', '♪ 간주 · 요건 03–04', 'pair'],
    [184.31, '#join .req li@5', '♪ 간주 · 요건 05–06', 'pair'],
    [185.68, '#join .req li@7', '♪ 간주 · 요건 07–08', 'pair'],
    [187.04, '#join .req li@9', '♪ 간주 · 요건 09–10', 'pair'],
    [188.4, '#join .req', '♪ 열 가지 요건 모두', 10],
    [189.8, '#join .join-cta', '♪ 디지털로 여는 미래 음악교육'],
    [192.06, '#join .join-cta', '♪ 참여 신청하기 · 신청서 작성 예시', 'demo'],
    [218.12, '#links .share', '♪ 지프머, 우리가 여는 내일'],
    [222.2, '.ft', '♪ 지프머, 지역에서 세계로'],
    [226.6, '#top', '♪ 지프머, 지역에서 세계로']
  ];
  /* 시그니처송 박자(초): 킥 드럼을 따라가며 고르게 다듬은 박. 첫 박|이어지는 간격(1/100초) */
  const BEATS = (() => { const [a, b] = '5482|47,46,47,46,46,46,46,47,46,45,45,46,46,46,46,47,47,47,47,46,48,47,47,46,47,47,47,47,47,47,47,46,47,47,47,47,47,46,48,46,47,47,47,47,47,46,47,47,47,46,47,47,47,47,47,47,46,47,47,47,47,46,47,47,47,46,48,46,47,47,47,47,46,48,47,48,48,46,46,47,46,46,47,46,47,46,47,47,47,46,47,47,46,47,46,46,47,47,47,46,47,47,47,46,47,46,47,47,47,46,47,46,47,46,47,46,47,46,47,46,47,46,47,46,46,47,46,47,47,46,47,46,47,46,47,46,46,47,46,47,46,47,46,46,47,46,46,47,46,46,47,46,47,46,47,46,47,46,46,46,47,46,46,47,46,47,46,47,46,46,47,46,47,46,46,48,46,45,47,46,47,45,46,46,47,45,48,46,47,45,46,47,46,46,47,46,46,47,46,46,46,46,46,46,46,47,46,46,46,46,46,45,47,46,46,47,46,46,47,46,46,46,46,46,47,46,46,46,46,45,46,46,45,47,46,45,47,46,46,46,46,46,46,47,45,46,46,46,46,46,46,46,46,47,46,46,46,47,46,46,46,46,47,47,45,47,46,46,46,46,48,47,45,45,46,44,46,46,44,46,45,46,45,45,46,45,45,46,45,47,46,46,43,45,47,47,46,46,46,46,46,46,46,46,46,46,45,46,46,45,46,46,46,45,46,46,46,45,46,46,45,46,46,45,46,46,45,45,46,46,46,45,46,45,46,46,46,45,46,46,45,46,46,45,46,46,45,46,45,46,46,45,46,45,46,45,46,46,45,45,45,45,46,45,45,46,45,45,47,47,46,45,46,46,46,45,46,44'.split('|'); let t = +a; const out = [t / 100]; b.split(',').forEach(d => { t += +d; out.push(t / 100); }); return out; })();
  const LEAD = 0.45;   // 소리보다 조금 먼저 움직이기 시작

  /* 단추 */
  const css = document.createElement('style');
  css.textContent = [
    'html{overflow-x:hidden}',   /* 확대할 때 휴대폰 화면이 넓어지지 않게 */
    'html body .osb-float{right:68px!important}',
    '.sync{position:fixed;right:16px;bottom:20px;z-index:46;width:40px;height:40px;padding:0;display:grid;place-items:center;border-radius:50%;background:rgba(16,26,46,.92);color:#C6CEDC;border:1px solid #22304D;backdrop-filter:blur(10px);box-shadow:0 8px 22px rgba(0,0,0,.35);cursor:pointer;transition:background .25s,color .25s,transform .2s,border-color .25s}',
    '.sync:hover{transform:translateY(-2px);color:#fff;border-color:#3B4C6E}',
    '.sync svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
    '.sync[aria-pressed=true]{background:#E0A93B;color:#14284B;border-color:#E0A93B}',
    '.sync[aria-pressed=true]::after{content:"";position:absolute;inset:-5px;border-radius:50%;border:2px solid #E0A93B;opacity:0;animation:syping 1.8s ease-out infinite}',
    '@keyframes syping{0%{transform:scale(.85);opacity:.8}100%{transform:scale(1.35);opacity:0}}',
    '.sync[aria-pressed=true] .wv{animation:sywv 1.1s ease-in-out infinite}',
    '.sync[aria-pressed=true] .wv2{animation-delay:.2s}',
    '@keyframes sywv{0%,100%{opacity:.35}50%{opacity:1}}',
    '.sync-tip{position:fixed;right:16px;bottom:74px;z-index:46;max-width:min(340px,calc(100vw - 32px));padding:8px 12px;border-radius:10px;background:rgba(11,19,34,.94);color:#E8ECF4;border:1px solid #22304D;font:500 12.5px/1.45 "IBM Plex Sans KR",system-ui,sans-serif;opacity:0;transform:translateY(6px);transition:opacity .3s,transform .3s;pointer-events:none;text-align:right}',
    '.sync-tip.on{opacity:1;transform:none}',
    '.sync-tip b{color:#E0A93B;font-weight:600;margin-right:6px}',
    '@media(max-width:700px){html body .osb-float{right:58px!important}.sync{right:12px;bottom:15px;width:38px;height:38px}.sync-tip{right:12px;bottom:66px}}',
    'html.rm .sync[aria-pressed=true]::after,html.rm .sync .wv{animation:none}',
    '.sync-space{position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;opacity:0;transition:opacity .35s;background:radial-gradient(ellipse at 50% 50%,#10203d 0,#070d1a 55%,#04070f 100%)}',
    'html.sync-fly .sync-space{opacity:1}',
    'html.sync-fly main,html.sync-fly footer.ft{background:#0B1322;box-shadow:0 0 0 1px rgba(224,169,59,.5),0 0 36px rgba(224,169,59,.16);border-radius:28px}',
    'html.sync-req .req li{opacity:.3!important;transition:opacity .35s,border-color .35s,box-shadow .35s,background .35s}',
    'html.sync-req .req li.done{opacity:.68!important}',
    'html.sync-req .req li.done::before{background:rgba(224,169,59,.16);color:#E0A93B;border-color:#E0A93B}',
    'html.sync-req .req li.sp{opacity:1!important;background:#14284B;border-color:#E0A93B;box-shadow:0 0 0 2px #E0A93B,0 0 46px rgba(224,169,59,.4)}',
    'html.sync-req .req li.sp::before{background:#E0A93B;color:#14284B;border-color:#E0A93B}',
    'html.sync-req .req.ov li{opacity:1!important}',
    'html.sync-req .req.all li{opacity:1!important;border-color:#E0A93B;box-shadow:0 0 0 1px #E0A93B,0 0 26px rgba(224,169,59,.24)}',
    'html.sync-req .req.all li::before{background:#E0A93B;color:#14284B;border-color:#E0A93B}',
    '.sync-demo{position:fixed;inset:0;z-index:45;display:none;background:rgba(4,8,18,.74);opacity:0;transition:opacity .35s}',
    '.sync-demo.on{display:block}',
    '.sync-demo.in{opacity:1}',
    '.sync-demo .win{position:absolute;left:50%;top:calc(50% + 14px);width:min(1120px,calc(100vw - 48px));height:min(780px,calc(100vh - 150px));transform:translate(-50%,-50%);border-radius:18px;overflow:hidden;background:#0B1322;border:1px solid #E0A93B;box-shadow:0 30px 90px rgba(0,0,0,.6),0 0 0 6px rgba(224,169,59,.12);display:flex;flex-direction:column;transition:transform .7s cubic-bezier(.2,.9,.2,1)}',
    '.sync-demo .tb{flex:none;display:flex;align-items:center;gap:7px;height:36px;padding:0 14px;background:#101A2E;border-bottom:1px solid #22304D;font:500 12px/1 IBM Plex Mono,monospace;color:#8A96AD}',
    '.sync-demo .tb i{width:10px;height:10px;border-radius:50%;background:#3B4C6E}',
    '.sync-demo .tb i:first-child{background:#FF7A6B}.sync-demo .tb i:nth-child(2){background:#F2B544}.sync-demo .tb i:nth-child(3){background:#7BD389}',
    '.sync-demo .tb span{margin-left:10px;padding:5px 12px;border-radius:8px;background:#0B1322;color:#C6CEDC;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.sync-demo iframe{flex:1;width:100%;border:0;display:block;background:#0B1322}',
    '.sync-cur{position:fixed;left:0;top:0;z-index:47;width:30px;height:30px;pointer-events:none;opacity:0;transition:opacity .25s;filter:drop-shadow(0 4px 10px rgba(0,0,0,.5))}',
    '.sync-cur.on{opacity:1}',
    '.sync-cur svg{width:30px;height:30px;display:block}',
    '.sync-ring{position:fixed;z-index:47;pointer-events:none;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;border:3px solid #E0A93B;opacity:0}',
    '.sync-ring.go{animation:syring .6s ease-out}',
    '@keyframes syring{0%{transform:scale(.3);opacity:1}100%{transform:scale(1.7);opacity:0}}',
    '@media(max-width:700px){.sync-demo .win{left:8px;right:8px;top:68px;bottom:78px;width:auto;height:auto;transform:none}.sync-demo .tb{height:30px}.sync-demo .tb span{font-size:11px}}',
    '.sync-lens{position:fixed;inset:0;z-index:19;pointer-events:none;opacity:0;background:radial-gradient(ellipse 75% 70% at 50% 50%,transparent 40%,rgba(4,8,18,.78) 100%)}'
  ].join('\n');
  document.head.appendChild(css);
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'sync'; btn.setAttribute('aria-pressed', 'false');
  btn.title = '오디오 싱크 스크롤 — 나레이션과 가사에 맞춰 화면이 따라갑니다';
  btn.setAttribute('aria-label', '오디오 싱크 스크롤');
  btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16"/><path d="M4 7l3-3 3 3"/><path d="M4 17l3 3 3-3"/><path class="wv" d="M14 9.5a3.5 3.5 0 0 1 0 5"/><path class="wv wv2" d="M17 7a7 7 0 0 1 0 10"/></svg>';
  const tip = document.createElement('div'); tip.className = 'sync-tip'; tip.setAttribute('aria-live', 'polite');
  const lens = document.createElement('div'); lens.className = 'sync-lens'; lens.setAttribute('aria-hidden', 'true');
  const space = document.createElement('canvas'); space.className = 'sync-space'; space.setAttribute('aria-hidden', 'true');
  document.body.prepend(space);
  document.body.append(lens, btn, tip);

  /* 오른쪽 아래 음악 막대와 같은 줄, 그 오른쪽(화면 오른쪽 끝)에 놓기 — 막대는 그만큼 왼쪽으로 */
  const place = () => {
    const bar = document.querySelector('.osb-float');
    if (!bar || !bar.offsetWidth) return;
    const rb = bar.getBoundingClientRect(), w = btn.offsetWidth || 40;
    btn.style.bottom = Math.round(innerHeight - rb.bottom + (rb.height - w) / 2) + 'px';
    tip.style.bottom = Math.round(innerHeight - rb.top + 10) + 'px';
  };
  place(); setTimeout(place, 300); setTimeout(place, 1500);
  addEventListener('resize', place); addEventListener('orientationchange', () => setTimeout(place, 300));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);

  let on = false, cur = -1, tipT = 0;
  const say = (msg, label, ms) => {
    tip.innerHTML = ''; if (label) { const b = document.createElement('b'); b.textContent = label; tip.appendChild(b); }
    tip.appendChild(document.createTextNode(msg)); tip.classList.add('on');
    clearTimeout(tipT); tipT = setTimeout(() => tip.classList.remove('on'), ms || 2600);
  };
  /* 부드러운 오디오 시계: currentTime이 띄엄띄엄 바뀌어도 매 프레임 고르게 흐르게 */
  let anchor = 0, anchorOk = false;
  const clock = () => {
    const ct = audio.currentTime || 0, now = performance.now();
    if (audio.paused) { anchorOk = false; return ct; }
    if (!anchorOk) { anchor = now - ct * 1000; anchorOk = true; return ct; }
    const t = (now - anchor) / 1000, err = ct - t;
    if (Math.abs(err) > 0.15) { anchor = now - ct * 1000; return ct; }   // 건너뛰기(탐색) 했을 때
    anchor -= err * 1000 * 0.08;                                         // 조금씩만 따라잡기
    return t;
  };
  audio.addEventListener('seeked', () => { anchorOk = false; });
  /* 박자 맥박: 0~1 (박 직후 짧게 차오르고 천천히 가라앉음) */
  const beatEnv = () => {
    const t = clock();
    if (t < 56.6 || audio.paused || t < BEATS[0]) return 0;
    let lo = 0, hi = BEATS.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (BEATS[m] <= t) lo = m; else hi = m - 1; }
    const dt = t - BEATS[lo];
    if (dt > 0.42) return 0;
    const a = Math.min(1, dt / 0.035);                 // 짧은 차오름
    return a * a * (3 - 2 * a) * Math.exp(-Math.max(0, dt - 0.035) / 0.15);
  };
  const beatPulse = () => 0.018 * beatEnv();
  /* 노래가 나오는 동안 화면 가장자리가 박자마다 살짝 숨 쉬듯 */
  const thump = () => 0.2 * beatEnv();
  const idxAt = t => { let k = 0; for (let i = 0; i < CUES.length; i++) if (CUES[i][0] <= t + LEAD) k = i; return k; };
  /* 카메라 움직임: 화면 전체가 뒤로 물러나(줌아웃) 날아간 뒤, 도착한 곳으로 다가간다(줌인). 기울이거나 뒤집지 않음 */
  /* 3D 별 공간: 화면이 물러나면 웹페이지 뒤 깊은 공간에서 별이 다가오고, 멀리 건너뛸 때는 빛줄기로 스친다 */
  const stars = [];
  const star = far => ({ x: (Math.random() * 2 - 1) * 1.6, y: (Math.random() * 2 - 1) * 1.1, z: far ? 1 : 0.08 + Math.random() * 0.92, c: Math.random() });
  for (let k = 0; k < 240; k++) stars.push(star(false));
  let sv = 0, sY = 0, sS = 1, sOn = false, warpV = 0;
  const sx = space.getContext ? space.getContext('2d') : null;
  const starsOn = () => { if (sOn || !sx) return; sOn = true; sY = scrollY; sS = cam.s; requestAnimationFrame(starLoop); };
  const starLoop = () => {
    if (!html.classList.contains('sync-fly')) { sOn = false; sv = 0; return; }
    const W = innerWidth, H = innerHeight;
    if (space.width !== W || space.height !== H) { space.width = W; space.height = H; }
    const dy = Math.abs(scrollY - sY), ds = Math.abs(cam.s - sS); sY = scrollY; sS = cam.s;
    const want = 0.0025 + Math.min(0.06, dy * 0.00005 + ds * 0.5 + warpV * 0.05 + beatEnv() * 0.004);
    sv += (want - sv) * 0.1;
    sx.clearRect(0, 0, W, H);
    const f = Math.min(W, H) * 0.55, cx = W / 2, cy = H / 2;
    sx.lineCap = 'round';
    for (const st of stars) {
      const pz = st.z; st.z -= sv;
      if (st.z <= 0.03) { Object.assign(st, star(true)); continue; }
      const x = cx + st.x * f / st.z, y = cy + st.y * f / st.z;
      if (x < -20 || x > W + 20 || y < -20 || y > H + 20) { Object.assign(st, star(true)); continue; }
      const a = Math.min(1, (1 - st.z) * 1.4), w = Math.max(0.6, (1 - st.z) * 2.6);
      sx.strokeStyle = st.c > 0.82 ? `rgba(224,169,59,${a.toFixed(3)})` : `rgba(205,220,255,${(a * 0.9).toFixed(3)})`;
      sx.lineWidth = w;
      const px = cx + st.x * f / pz, py = cy + st.y * f / pz;               // 빠를수록 길게 끌리는 빛줄기
      sx.beginPath(); sx.moveTo(px, py); sx.lineTo(x + (x === px ? 0.01 : 0), y); sx.stroke();
    }
    requestAnimationFrame(starLoop);
  };
  /* 신청서 작성 예시: 소개 페이지 위에 신청 페이지를 작은 창으로 띄워, 그 안에서 커서가 신청서를 채워 보인다(실제로 보내지 않음) */
  let dm = null, dmOpen = false, dmUsed = false;
  const demoBox = () => {
    if (dm) return dm;
    const box = document.createElement('div'); box.className = 'sync-demo'; box.setAttribute('aria-hidden', 'true');
    box.innerHTML = '<div class="win"><div class="tb"><i></i><i></i><i></i><span>edunity21.github.io/gfmr/apply.html · 작성 예시</span></div><iframe title="참여 신청서 작성 예시" src="apply.html?demo=sync&v=4" loading="eager"></iframe></div>';
    const c = document.createElement('div'); c.className = 'sync-cur';
    c.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 2l15 9.5-6.6 1.4L9.6 20z" fill="#fff" stroke="#14284B" stroke-width="1.4" stroke-linejoin="round"/></svg>';
    const r = document.createElement('div'); r.className = 'sync-ring';
    document.body.append(box, c, r);
    dm = { box, win: box.querySelector('.win'), frame: box.querySelector('iframe'), cur: c, ring: r };
    return dm;
  };
  const tween = (ms, fn) => new Promise(res => { const t0 = performance.now(); const f = now => { const k = Math.min(1, (now - t0) / ms); fn(ease(k)); if (k < 1 && on) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
  async function openDemo(budget) {
    const d = demoBox(), btn = document.querySelector('#join .join-cta .btn.y');
    if (!btn || budget < 9000) return;
    if (dmUsed) { d.frame.src = 'apply.html?demo=sync&r=' + Date.now(); dmUsed = false; await new Promise(r => d.frame.addEventListener('load', r, { once: true })); }
    // 1) 소개 페이지에서 '참여 신청하기'를 누르는 커서
    // 화면이 박자에 맞춰 숨 쉬어도 단추를 정확히 누르도록, 단추 자리를 매 프레임 다시 잰다
    const at = () => { const r = btn.getBoundingClientRect(); return [r.left + r.width * 0.5, r.top + r.height * 0.5]; };
    const sx = innerWidth * 0.78, sy = innerHeight * 0.9;
    let cx = sx, cy = sy;
    d.cur.classList.add('on');
    await tween(700, e => { const [tx, ty] = at(); cx = sx + (tx - sx) * e; cy = sy + (ty - sy) * e; d.cur.style.transform = `translate(${cx - 4}px,${cy - 2}px)`; });
    if (!on) return;
    [cx, cy] = at(); d.cur.style.transform = `translate(${cx - 4}px,${cy - 2}px)`;
    const b = btn.getBoundingClientRect();
    d.ring.style.left = cx + 'px'; d.ring.style.top = cy + 'px'; d.ring.classList.remove('go'); void d.ring.offsetWidth; d.ring.classList.add('go');
    btn.classList.add('pressed'); setTimeout(() => btn.classList.remove('pressed'), 300);
    await new Promise(r => setTimeout(r, 260));
    d.cur.classList.remove('on');
    // 2) 단추 자리에서 신청서 창이 커지며 열림
    dmOpen = true; dmUsed = true;
    d.box.classList.add('on');
    const mob = innerWidth <= 700;
    const w = d.win.getBoundingClientRect(), fx = (b.left + b.width / 2) - (w.left + w.width / 2), fy = (b.top + b.height / 2) - (w.top + w.height / 2);
    const base = mob ? '' : 'translate(-50%,-50%) ';
    d.win.style.transition = 'none';
    d.win.style.transform = `${base}translate(${fx}px,${fy}px) scale(.08)`;
    void d.win.offsetWidth;
    d.win.style.transition = '';
    requestAnimationFrame(() => { d.box.classList.add('in'); d.win.style.transform = mob ? 'none' : 'translate(-50%,-50%)'; });
    await new Promise(r => setTimeout(r, 750));
    if (!on || !dmOpen) return;
    // 3) 창 안의 신청서에서 시연 시작 — 남은 시간에 맞춰 빠르기 조절
    const rest = budget - 1700 - 900;
    try { const W = d.frame.contentWindow; if (W && W.GFMR_DEMO) W.GFMR_DEMO.run({ sync: true, scale: Math.max(0.28, Math.min(0.8, rest / 44000)) }); } catch (e) {}
  }
  function closeDemo(fast) {
    if (!dm || !dmOpen) return;
    dmOpen = false;
    try { const W = dm.frame.contentWindow; if (W && W.GFMR_DEMO) W.GFMR_DEMO.stop(); } catch (e) {}
    dm.cur.classList.remove('on');
    dm.box.classList.remove('in');
    setTimeout(() => { if (!dmOpen) dm.box.classList.remove('on'); }, fast ? 0 : 380);
  }
  addEventListener('message', e => { if (e.origin === location.origin && e.data && e.data.gfmrDemo === 'done') { /* 시연이 끝나도 다음 신호까지 완료 화면을 보여 준다 */ } });

  /* 2027 다섯 장면: 장면마다 머무를 자리 */
  const docTop = el => { let y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; };
  document.querySelectorAll('.gd').forEach(g => {
    const tr = g.querySelector('.track'), n = g.querySelectorAll('.ch').length;
    if (!tr || !n) return;
    for (let k = 0; k < n; k++) {
      const m = document.createElement('i'); m.className = 'mk'; m.setAttribute('aria-hidden', 'true');
      m._y = () => Math.round(docTop(tr) + (tr.offsetHeight - innerHeight) * (k + 0.5) / n);
      tr.appendChild(m);
    }
  });
  const pages = () => [document.querySelector('main'), document.querySelector('footer.ft')].filter(Boolean);
  const cam = { s: 1, ax: 0, ay: 0 };
  const hd = document.querySelector('.hd');
  const targetY = el => {
    const maxY = document.documentElement.scrollHeight - innerHeight;
    if (el._y) return Math.max(0, Math.min(maxY, el._y()));
    let o = (hd ? hd.offsetHeight : 60) + 16;
    const doc = el.closest && el.closest('.doc'), toc = doc && doc.querySelector('.toc');
    if (toc && innerWidth <= 1000 && !el.classList.contains('doc')) o += toc.offsetHeight;
    const t = el.matches('.part, .sec, .doc, .arc') ? (el.querySelector(':scope > .w > .mono, :scope > .w > p.mono') || el) : el;
    if (el.id === 'top') return 0;
    const top = (t.getBoundingClientRect().top + scrollY - cam.ay) / cam.s;     // 확대·축소 중이어도 원래 자리
    return Math.max(0, Math.min(maxY, Math.round(top - o)));
  };
  const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const easeOut = x => 1 - Math.pow(1 - x, 3);
  const lerp = (a, b, k) => a + (b - a) * k;
  let flying = false, pending = -1, tok = 0, flyTo = -1;
  /* 카메라 움직임은 언제나 하나만: 새 움직임이 시작되면 이전 것은 스스로 멈춘다 */
  const run = fn => { const my = ++tok; const f = now => { if (my !== tok) return; if (fn(now) !== false) requestAnimationFrame(f); }; requestAnimationFrame(f); return my; };
  const halt = () => { tok++; };

  /* 카메라 상태: 문서 좌표 d가 화면에서 (ax, ay) + s·d 로 보이게. s<1 물러남, s>1 해당 부분 확대 */
  let offs = null;                                    // 페이지 위치는 한 번만 재서 매 프레임 레이아웃 계산을 피함
  const setCam = (sc, ax, ay, op = 1, oy = 0) => {
    cam.s = sc; cam.ax = ax; cam.ay = ay;
    const id = Math.abs(sc - 1) < 0.001 && Math.abs(ax) < 0.5 && Math.abs(ay) < 0.5 && op >= 0.999 && !oy;
    html.classList.toggle('sync-fly', sc < 0.999);
    if (sc < 0.999) starsOn();
    const pgs = pages();
    if (!offs || offs.length !== pgs.length) offs = pgs.map(pg => [pg.offsetLeft, pg.offsetTop]);
    pgs.forEach((pg, i) => {
      if (id) { pg.style.transform = ''; pg.style.transformOrigin = ''; pg.style.willChange = ''; pg.style.opacity = ''; return; }
      pg.style.willChange = 'transform, opacity';
      // 확대 축을 지금 화면 가운데 높이에 둔다. 수만 px 길이의 문서 맨 위를 축으로 두면, 배율을 소수 넷째 자리로 적을 때 생기는
      // 아주 작은 반올림(0.0001)이 문서 아래쪽 텍스트 섹션에서는 화면 몇 px씩의 떨림(미세동)으로 불어난다. 축이 가까우면 그 오차가 화면 안에서 0에 가깝다.
      const o2 = Math.round(scrollY + innerHeight / 2 - offs[i][1]);
      pg.style.transformOrigin = `0px ${o2}px`;
      const tx = ax - (1 - sc) * offs[i][0], ty = ay + oy - (1 - sc) * (offs[i][1] + o2);
      pg.style.transform = `translate(${tx.toFixed(3)}px, ${ty.toFixed(3)}px) scale(${sc.toFixed(6)})`;
      pg.style.opacity = op >= 0.999 ? '' : op.toFixed(3);
    });
  };
  addEventListener('resize', () => { offs = null; });
  const pullback = sc => [(1 - sc) * innerWidth / 2, (1 - sc) * (scrollY + innerHeight / 2)];  // 화면 가운데를 축으로
  const land = () => { setCam(1, 0, 0); lens.style.opacity = 0; offs = null; if (window.GFMRarc) { window.GFMRarc.kick = 0; window.GFMRarc.creep = 0; } if (window.GFMRglobe) window.GFMRglobe.kick = 0; (window.GFMRwalks || []).forEach(w => { w.kick = 0; }); };

  /* 도착한 장면의 제목을 웹페이지 폭보다 크게 확대해 화면 가운데에 맞춘다 (렌즈·어둡게 하기 없음) */
  const focusOf = el => {
    if (el.id === 'top') return document.querySelector('.hero .ht') || el;
    if (el.matches('.part, .sec')) return el.querySelector(':scope > .w > h2') || el;
    if (el.matches('.art')) return el.querySelector('.art-h h3') || el;
    if (el.matches('.gd')) return el.querySelector('.gd-text h2, .gd-text h3') || el.querySelector('.gd-text') || el;
    if (el.matches('.ft')) return el.querySelector('.big') || el;
    if (el.matches('.arc')) return el.querySelector('.arc-head h2') || el;
    if (el.matches('.doc')) return el.querySelector('.doc-head h2') || el;
    if (el.matches('.gd .mk')) { const g = el.closest('.gd'); return g.querySelector('.gd-text .ch.on h3') || g.querySelector('.gd-text') || el; }
    return el;
  };
  const textBox = f => {               // 글자가 실제로 차지한 상자(변형이 걸린 화면 기준)
    let r = f.getBoundingClientRect();
    try { const rg = document.createRange(); rg.selectNodeContents(f); const rr = rg.getBoundingClientRect(); if (rr.width > 20 && rr.height > 10) r = rr; } catch (e) {}
    return r;
  };
  const zoomTo = (el, ms) => {
    const f = focusOf(el);
    const r0 = textBox(f);
    if (!r0.width || !r0.height) return;
    const hh = hd ? hd.offsetHeight : 60, vw = innerWidth, vh = innerHeight - hh;
    const w = r0.width / cam.s, h = r0.height / cam.s;                       // 변형 전 크기
    const sz = Math.min(vw <= 700 ? 1.7 : 2.1, (0.86 * vw) / w, (0.6 * vh) / h);   // 화면을 넘지 않을 만큼만
    arFocus(f);
    if (sz < 1.06) return;                                                      // 이미 꽉 찬 제목은 확대하지 않음
    const t0 = performance.now(), lockAt = ms + 700;
    let C = null, Q = null;
    run(now => {                                                             // 다음 장면이 시작될 때까지 계속
      const t = now - t0, e = easeOut(Math.min(1, t / ms));
      if (t < lockAt || !C) {
        // 글자가 나타나는 애니메이션이 끝날 때까지만 위치를 다시 재고, 흔들리지 않게 부드럽게 따라감
        const r = textBox(f);
        const mx = (r.left + r.width / 2 - cam.ax) / cam.s, my = (r.top + scrollY + r.height / 2 - cam.ay) / cam.s;
        C = C ? [C[0] + (mx - C[0]) * 0.35, C[1] + (my - C[1]) * 0.35] : [mx, my];
        Q = [vw / 2, scrollY + hh + vh / 2];
      }
      const hold = Math.max(0, t - ms);
      const drift = 1 + 0.035 * ease(Math.min(1, hold / 7000));               // 머무는 동안 천천히 다가감
      const pulse = t > ms ? beatPulse() : 0;
      const sc = lerp(1, sz, e) * drift * (1 + pulse);
      const px = lerp(C[0], Q[0], e), py = lerp(C[1], Q[1], e);
      setCam(sc, px - sc * C[0], py - sc * C[1]);
      lens.style.opacity = thump().toFixed(3);
    });
  };

  const fly = (el, done, budget, ms) => {
    glbTok++;
    halt(); arFocus(null);
    const y0 = scrollY, y1 = targetY(el), dist = Math.abs(y1 - y0);
    if (!M) { land(); if (window.GFMRgoTo && !el._y) window.GFMRgoTo(el, false); else scrollTo({ top: y1, behavior: 'instant' }); done && done(); return; }
    // 다음 문장까지 남은 시간 안에: 날아가기(물러남·이동·다가감) + 남으면 제목 확대
    const room = Math.max(900, budget || 2600);
    const zoomMs = room >= 2300 ? Math.min(900, room * 0.3) : 0;
    const total = ms || Math.max(800, Math.min((el.id === 'top' && (audio.currentTime || 0) > 200) ? 3200 : 2400, room - zoomMs));
    const finale = el.id === 'top' && (audio.currentTime || 0) > 200;
    const depth = finale ? 0.68 : (innerWidth <= 700 ? 0.28 : 0.38) * Math.min(1, total / 1900) * (dist < 4 ? 0.4 : 1);
    const S = 1 - depth;
    const TA = total * 0.27, TB = total * 0.36, TC = total * 0.37;
    const s0 = cam.s, ax0 = cam.ax, ay0 = cam.ay;
    const warp = dist > innerHeight * 2.5;
    const t0 = performance.now(); flying = true;
    run(now => {
      const t = now - t0;
      let sc, ax, ay, y = y0, ln, op = 1, oy = 0;
      if (t < TA) { const k = ease(t / TA); sc = lerp(s0, S, k); const [px, py] = pullback(S); ax = lerp(ax0, px, k); ay = lerp(ay0, py, k); ln = k; }
      else if (t < TA + TB) {
        const k = (t - TA) / TB; ln = 1;
        warpV = warp ? Math.sin(Math.PI * k) : 0;
        if (warp) {                                         // 먼 거리: 중간을 그리지 않고 건너뜀
          const dir = y1 > y0 ? -1 : 1, D = innerHeight * 0.45;
          if (k < 0.5) { const e = ease(k * 2); oy = dir * D * e; op = 1 - e; if (Math.abs(scrollY - y0) > 1) scrollTo({ top: y0, behavior: 'instant' }); }
          else { const e = ease((k - 0.5) * 2); if (Math.abs(scrollY - y1) > 1) scrollTo({ top: y1, behavior: 'instant' }); oy = -dir * D * (1 - e); op = e; }
          sc = S - 0.05 * Math.sin(Math.PI * k);
        } else { const e = ease(k); y = y0 + (y1 - y0) * e; scrollTo({ top: Math.round(y), behavior: 'instant' }); sc = S - 0.04 * Math.sin(Math.PI * e); }
        [ax, ay] = pullback(sc);
      }
      else if (t < TA + TB + TC) {
        warpV = 0; const k = easeOut((t - TA - TB) / TC); if (Math.abs(scrollY - y1) > 1) scrollTo({ top: y1, behavior: 'instant' }); sc = lerp(S, 1, k); [ax, ay] = pullback(sc); ln = 1 - k; }
      else {
        land(); flying = false; scrollTo({ top: y1, behavior: 'instant' }); if (window.GFMRgoTo && !el._y && !el.matches('.req li')) window.GFMRgoTo(el, false);
        after(el, zoomMs);
        done && done(); return false;
      }
      setCam(sc, ax, ay, op, oy);
      lens.style.opacity = Math.min(1, ln + thump()).toFixed(3);
    });
  };
  /* 도착한 뒤: 아카이브는 박자에 맞춰 공간 속으로 조금씩 다가가고, 요건 목록은 한눈에 담고, 나머지는 제목 확대 */
  const stageView = el => {                                        // 입체 무대(유리판 섹션): 제목과 판 전체를 한 화면에 담고 머묾
    halt();
    const h2 = el.querySelector(':scope > .w > h2'), body = el.querySelector(':scope > .w > .cmp');
    const ar = AR(); if (ar && ar.hold) ar.hold(el);               // 판이 멀리서 차례로 다가옴(depth.js) — 제자리 크기로 되돌린 뒤 잼
    const b = docBox([h2, body].filter(Boolean)), hh = hd ? hd.offsetHeight : 60, vw = innerWidth, vh = innerHeight - hh;
    camHold(b.C, Math.min(1.3, (0.92 * vw) / b.w, (0.9 * vh) / b.h), 800, 0.03);
  };
  const after = (el, zoomMs) => {
    if (!on || pending >= 0) return;
    const my = tok;
    setTimeout(() => {
      if (my !== tok || !on || pending >= 0) return;
      if (el.closest && el.closest('.arc-track')) holdArc(el);
      else if (el.closest && el.closest('.glb-track')) holdGlobe(el);
      else if (el.matches('.wk') || (el.closest && el.closest('.wk-track'))) holdWalk(el);
      else if (el.matches('.req li')) step(el, CUES[cur] && CUES[cur][3] === 'pair');
      else if (el.matches('.req')) overview(el);
      else if (el.matches('.stg-a')) stageView(el);
      else if (zoomMs) zoomTo(el, zoomMs);
    }, 120);
  };
  const holdArc = el => {
    const A = window.GFMRarc; if (!A) return;
    if (el && el.dataset) { const st = document.querySelectorAll('#arc .st')[Math.round(+el.dataset.st)], t = st && st.querySelector('.st-t'); if (t) arFocus(t, '2026 아카이브', txt(t.querySelector('h3'))); }
    const t0 = performance.now(), c0 = A.creep;
    const cr = +(el && el.dataset && el.dataset.creep) || 170, kk = +(el && el.dataset && el.dataset.kick) || 70;   // 읽어야 하는 그림 앞에서는 덜 다가가고 덜 튕김
    run(now => { const t = now - t0; A.kick = kk * beatEnv(); A.creep = lerp(c0, cr, ease(Math.min(1, t / 8000))); lens.style.opacity = thump().toFixed(3); });
  };
  const holdGlobe = el => {
    const G = window.GFMRglobe; if (!G) return;
    const card = document.querySelectorAll('#globe .glb-card')[+el.dataset.st];
    setTimeout(() => { if (card && on) arFocus(card, '글로컬 지구본', txt(card.querySelector('h3'))); }, 450);
    run(() => { G.kick = beatEnv(); lens.style.opacity = thump().toFixed(3); });
  };
  const holdWalk = el => { const sc = el.closest('.wk'), Wk = sc && sc._wk; if (!Wk) return; run(() => { Wk.kick = beatEnv(); lens.style.opacity = thump().toFixed(3); }); };   // 복도(무엇이 달라지나·회원 모집): 관문 앞에서 박자에 맞춰 살짝 다가섬
  /* 가까운 장면 사이는 물러나지 않고 스크롤로 미끄러진다: 아카이브에서는 카메라가 사진 사이를 걸어 들어간다 */
  let glbTok = 0;
  const glide = (el, done, budget, ms, lin, lead) => {
    halt(); arFocus(null);
    const A = window.GFMRarc, y0 = scrollY, y1 = targetY(el);
    const inGd = !!el.closest('.gd');                                         // 2027 장면은 짧게 넘어가고 제목 확대에 시간을
    const T = ms || Math.max(900, Math.min(inGd ? 2200 : 3600, (budget || 2600) * (inGd ? 0.5 : 0.72)));
    const s0 = cam.s, ax0 = cam.ax, ay0 = cam.ay, c0 = A ? A.creep : 0, k0 = A ? A.kick : 0, zoomed = s0 !== 1 || ax0 || ay0;
    // lin(복도를 차분히 걷기): 들르는 자리마다 느리게 머물다가 사이에서만 조금 빨리 걷는다(멈추지는 않음).
    // 복도가 들를 자리를 알려 주면(관문 앞·관문, 시간의 몫 w) 그대로 따르고, 아니면 큐 표시(.mk)마다 같은 시간을 준다
    let at = null;
    if (lin && el.parentNode) {
      const wkS = el.closest && el.closest('.wk'), WG = wkS && wkS._wk;
      let pts;
      if (WG && WG.way) pts = WG.way(y0, y1);
      else { const lo = Math.min(y0, y1) + 2, hi = Math.max(y0, y1) + 2; pts = [...el.parentNode.querySelectorAll(':scope > .mk')].map(m => m._y ? m._y() : NaN).filter(y => y > lo && y < hi).sort((a, b) => (y1 > y0 ? a - b : b - a)).map(y => ({ y, w: 1 })); }
      if (!pts.length || Math.abs(pts[pts.length - 1].y - y1) > 2) pts.push({ y: y1, w: 1 });
      const P = [y0, ...pts.map(q => q.y)], n = P.length - 1, ld = lead && n > 1 ? Math.min(0.4, lead / T) : 0;
      const ws = pts.map((q, i) => (ld && i === 0 ? 0 : q.w)), sum = ws.reduce((a, b) => a + b, 0) || 1, cut = [0];
      for (let i = 0; i < n; i++) cut.push(cut[i] + (ld && i === 0 ? ld : (1 - ld) * ws[i] / sum));
      at = k => { let i = 0; while (i < n - 1 && k >= cut[i + 1]) i++; const f = Math.min(1, (k - cut[i]) / (cut[i + 1] - cut[i])), es = f - 0.85 * Math.sin(2 * Math.PI * f) / (2 * Math.PI); return P[i] + (P[i + 1] - P[i]) * es; };
    }
    const gTok = ++glbTok;                                                     // 지구본: 날아가는 도중 카드가 떠오를 때 조준
    if (el.closest('.glb-track')) setTimeout(() => { if (on && gTok === glbTok) { const card = document.querySelectorAll('#globe .glb-card')[+el.dataset.st]; if (card) arFocus(card, '글로컬 지구본', txt(card.querySelector('h3'))); } }, T * 0.62);
    const t0 = performance.now(); flying = true;
    run(now => {
      const t = now - t0, k = Math.min(1, t / T), e = 0.5 - 0.5 * Math.cos(Math.PI * k);
      scrollTo({ top: Math.round(at ? at(k) : y0 + (y1 - y0) * e), behavior: 'instant' });
      const c = easeOut(Math.min(1, t / (lin ? 500 : T * 0.4)));           // 오래 걷는 복도에서는 앞 장면의 확대를 바로 풀고 들어감
      if (zoomed) setCam(lerp(s0, 1, c), lerp(ax0, 0, c), lerp(ay0, 0, c));
      if (A) { A.creep = lerp(c0, 0, c); A.kick = lerp(k0, 0, c); }
      if (window.GFMRglobe) window.GFMRglobe.kick *= 0.85;
      lens.style.opacity = (thump() * 0.6).toFixed(3);
      if (k >= 1) {
        land(); flying = false;
        const rest = (budget || 0) - T;
        after(el, rest >= 1400 ? Math.min(900, rest * 0.3) : 0);
        done && done(); return false;
      }
    });
  };
  /* 지금 화면에서 점 C(문서 좌표)를 가운데로, 배율 sz로 옮긴 뒤 박자에 맞춰 머문다 */
  const camHold = (C, sz, ms, drift) => {
    const hh = hd ? hd.offsetHeight : 60, Q = [innerWidth / 2, scrollY + hh + (innerHeight - hh) / 2];
    const s0 = cam.s, ax0 = cam.ax, ay0 = cam.ay, t0 = performance.now();
    run(now => {
      const t = now - t0, e = easeOut(Math.min(1, t / ms)), hold = Math.max(0, t - ms);
      const sc = sz * (1 + drift * ease(Math.min(1, hold / 6000))) * (1 + (t > ms ? beatPulse() : 0));
      setCam(lerp(s0, sc, e), lerp(ax0, Q[0] - sc * C[0], e), lerp(ay0, Q[1] - sc * C[1], e));
      lens.style.opacity = thump().toFixed(3);
    });
  };
  const docBox = els => {
    let L = 1e9, T = 1e9, R = -1e9, B = -1e9;
    els.forEach(x => { const r = x.getBoundingClientRect(); L = Math.min(L, r.left); T = Math.min(T, r.top); R = Math.max(R, r.right); B = Math.max(B, r.bottom); });
    return { w: (R - L) / cam.s, h: (B - T) / cam.s, C: [((L + R) / 2 - cam.ax) / cam.s, ((T + B) / 2 + scrollY - cam.ay) / cam.s] };
  };
  /* 요건 하나를 화면 가운데 크게 */
  const step = (el, pair) => {
    halt();
    const two = pair && el.nextElementSibling ? [el, el.nextElementSibling] : [el];   // 짝으로 비출 때는 두 요건을 한 화면에
    const b = docBox(two), hh = hd ? hd.offsetHeight : 60, vw = innerWidth, vh = innerHeight - hh;
    const sz = Math.max(1, Math.min(vw <= 700 ? 1.5 : 2.3, (0.88 * vw) / b.w, (0.34 * vh) / b.h));
    const no = [...el.parentNode.children].indexOf(el) + 1, p2 = n => String(n).padStart(2, '0');
    arFocus(el, '참여 요건 ' + p2(no) + (two.length > 1 ? '–' + p2(no + 1) : ''), txt(el).replace(/^\d+\s*/, ''));
    camHold(b.C, sz, 520, 0.03);
  };
  /* 제목과 열 가지 요건을 한 화면에 */
  const overview = el => {
    halt();
    const sec = el.closest('.sec'), h2 = sec && sec.querySelector(':scope > .w > h2');
    const b = docBox([el, h2].filter(Boolean)), hh = hd ? hd.offsetHeight : 60, vw = innerWidth, vh = innerHeight - hh;
    const sz = Math.min(1.5, (0.92 * vw) / b.w, (0.88 * vh) / b.h);
    arFocus(el, '참여 요건', '열 가지 가운데 하나라도');
    camHold(b.C, sz, 700, 0.025);
  };
  /* 요건 목록의 불빛 상태: 지금 비추는 것(sp), 이미 본 것(done), 모두(all) */
  const reqList = () => document.querySelector('#join .req');
  const clearReq = () => { html.classList.remove('sync-req'); const l = reqList(); if (l) { l.classList.remove('all', 'ov'); [...l.children].forEach(x => { x.classList.remove('sp', 'done'); x.style.transitionDelay = ''; }); } };
  const reqState = (el, mode) => {
    const l = reqList(); if (!l) return;
    const lis = [...l.children];
    if (el.matches('.req li')) {
      const i = lis.indexOf(el);
      html.classList.add('sync-req'); l.classList.remove('all', 'ov');
      lis.forEach((x, j) => { x.classList.remove('lit'); x.style.transitionDelay = ''; x.classList.toggle('sp', j === i || (mode === 'pair' && j === i + 1)); x.classList.toggle('done', j < i); });
    } else if (el.matches('.req') && mode) {
      html.classList.add('sync-req'); l.classList.add('ov'); l.classList.toggle('all', mode >= lis.length);
      lis.forEach((x, j) => { x.classList.remove('lit', 'sp'); x.classList.toggle('done', j < mode); x.style.transitionDelay = mode >= lis.length ? (j * 70) + 'ms' : ''; });
    } else clearReq();
  };
  const nearView = el => { const b = docBox([el]); return b.C[1] > scrollY - innerHeight * 0.2 && b.C[1] < scrollY + innerHeight * 1.2; };
  /* AR 레이어(depth.js)와 잇기: 추적 표시를 화면이 머무는 곳에 고정 */
  const AR = () => window.GFMRar;
  const secName = el => { const s = el && el.closest && el.closest('section, footer'); return s ? ((s.getAttribute('aria-label') || (s.matches('footer') ? 'Glocal Frontier' : '')).split('·')[0].trim()) : ''; };
  const txt = el => { let t = (el ? [...el.childNodes].map(n => n.nodeName === 'BR' ? ' ' : n.textContent).join('') : '').replace(/\s+/g, ' ').trim(); return t.length > 28 ? t.slice(0, 27) + '…' : t; };
  const arFocus = (el, a, b) => { const ar = AR(); if (ar) ar.focus(el, el ? [a || secName(el), b || txt(el)] : null); };
  const pick = sel => { const m = sel.match(/^(.*)@(\d+)$/); return m ? document.querySelectorAll(m[1])[+m[2] - 1] : document.querySelector(sel); };
  const inWalk = el => { const tr = el.closest && el.closest('.wk-track'); if (!tr) return false; const y0 = docTop(tr); return scrollY > y0 - innerHeight * 0.5 && scrollY < y0 + tr.offsetHeight; };   // 지금 그 복도 안에 있는지
  const go = (k, first) => {
    const el = pick(CUES[k][1]); if (!el) return;
    cur = k;
    if (flying) { if (k !== flyTo) pending = k; return; }   // 날아가는 중이면 도착한 뒤 이어서
    flyTo = k;
    if (AR()) AR().scene(secName(el));
    if (CUES[k][3] === 'demo') {
      arFocus(null);
      const nx = CUES[k + 1] ? CUES[k + 1][0] - LEAD : Infinity;
      openDemo((nx - (audio.currentTime || 0)) * 1000);
      return;
    }
    if (dmOpen) closeDemo();
    reqState(el, CUES[k][3]);
    const next = CUES[k + 1] ? CUES[k + 1][0] - LEAD : Infinity;
    const budget = (next - (audio.currentTime || 0)) * 1000 * 0.8;
    const opt = CUES[k][4] || {};
    const fin = () => { if (on && pending >= 0 && pending !== k) { const n = pending; pending = -1; go(n); } else pending = -1; };
    if (M && el.matches('.req li') && nearView(el)) { step(el, CUES[k][3] === 'pair'); fin(); }
    else if (M && el._y && (opt.lin || Math.abs(targetY(el) - scrollY) < innerHeight * 3.2 || inWalk(el))) glide(el, fin, budget, opt.glide, opt.lin, opt.lead);
    else fly(el, fin, budget, opt.fly);
    if (first) say('오디오 싱크 스크롤', 'ON', 1600);
  };
  let tickT = 0;
  const tick = () => { if (!on) return; const k = idxAt(audio.currentTime || 0); if (k !== cur) go(k); };

  function start() {
    on = true; cur = -1; btn.setAttribute('aria-pressed', 'true');
    if (AR()) AR().sync(true);
    if (audio.ended || (!core.isPlaying() && audio.duration && audio.currentTime >= audio.duration - 0.5)) { try { audio.currentTime = 0; } catch (e) {} }
    if (!core.isPlaying()) core.play();
    const k = idxAt(audio.currentTime || 0); go(k, true);
    clearInterval(tickT); tickT = setInterval(tick, 60);
    setTimeout(demoBox, 1500);   // 간주의 요건처럼 촘촘한 신호도 제때
  }
  function stop(msg) {
    on = false; cur = -1; btn.setAttribute('aria-pressed', 'false');
    clearInterval(tickT); clearReq(); closeDemo(true);
    if (AR()) AR().sync(false);
    flying = false; pending = -1; halt();
    if (M && (cam.s !== 1 || cam.ax || cam.ay)) {
      const s0 = cam.s, ax0 = cam.ax, ay0 = cam.ay, o0 = +lens.style.opacity || 0, t0 = performance.now();
      run(now => { const k = Math.min(1, (now - t0) / 380), e = easeOut(k); setCam(lerp(s0, 1, e), lerp(ax0, 0, e), lerp(ay0, 0, e)); lens.style.opacity = (o0 * (1 - e)).toFixed(3); if (k >= 1) { land(); return false; } });
    } else land();
    if (msg) say(msg, '', 2600);
  }
  btn.addEventListener('click', e => { e.stopPropagation(); on ? stop('오디오 싱크 스크롤을 껐습니다') : start(); });

  audio.addEventListener('timeupdate', tick);
  audio.addEventListener('seeked', () => { cur = -1; tick(); });
  audio.addEventListener('ended', () => { if (on) stop('음악이 끝나 오디오 싱크 스크롤을 마쳤습니다'); });

  /* 직접 스크롤하면 멈춤 (단추와 음악 막대를 누를 때는 제외) */
  const mine = e => e.target && e.target.closest && e.target.closest('.sync, .osb, .sync-tip');
  const KEYS = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '];
  const user = e => { if (!on || mine(e)) return; if (e.type === 'keydown' && !KEYS.includes(e.key)) return; stop('직접 스크롤해서 오디오 싱크 스크롤을 멈췄습니다'); };
  window.addEventListener('wheel', user, { passive: true });
  window.addEventListener('touchmove', user, { passive: true });
  window.addEventListener('keydown', user);
})();
