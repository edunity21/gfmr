/* 글로컬 지구본 — 구글어스처럼 우주에서 전남 동부로 날아 들어갔다가, 실리콘밸리 · 앨라배마 K-에듀센터 · 런던·브레멘을 거쳐 세계 연결망으로 이어지는 3D 지구본.
   스크롤(또는 오디오 싱크 스크롤)에 따라 카메라가 움직인다. 지도 자료: Natural Earth(공용) via world-atlas.
   글자(이름표·카드)는 화면에 바로 서 있고 기울이지 않는다. */
(() => {
  const sec = document.getElementById('globe');
  if (!sec) return;
  const html = document.documentElement, M = html.classList.contains('m');
  const track = sec.querySelector('.glb-track'), stage = sec.querySelector('.glb-stage');
  const cv = sec.querySelector('.glb-cv'), cx = cv.getContext('2d');
  const cntEl = sec.querySelector('.glb-cnt');
  const pinBox = sec.querySelector('.glb-pins'), cards = Array.from(sec.querySelectorAll('.glb-card'));
  const readout = sec.querySelector('.glb-read'), stepEl = sec.querySelector('.glb-step');
  const G = window.GFMRglobe = { kick: 0, yOf: null, n: 7 };
  const R2D = 180 / Math.PI, D2R = Math.PI / 180;

  /* 장소 */
  const SC = [34.95, 127.487];                                   // 순천
  const CITY = [['순천', 34.950, 127.487, 9], ['여수', 34.760, 127.662, 6], ['광양', 34.940, 127.696, 4], ['보성', 34.771, 127.080, 2], ['곡성', 35.282, 127.292, 1], ['화순', 35.064, 126.986, 1]];
  const LON = [51.507, -0.128], BRE = [53.079, 8.802], SV = [37.39, -122.06];   // 런던 · 브레멘 · 실리콘밸리
  const TROY = [31.799, -85.957];                                // 미국 앨라배마주 트로이대학교(전남교육청 글로컬 K-에듀센터)

  /* 카메라 길: [진행, 경도, 위도, 거리(지구 반지름 배)] */
  // 전남 동부 → 태평양 건너 실리콘밸리 → 미국을 가로질러 앨라배마 K-에듀센터 → 대서양 건너 런던·브레멘 → 세계 연결망(동쪽으로 한 바퀴)
  const KEY = [[0.0, 75, 18, 3.3], [0.094, 120, 33, 2.9], [0.1624, 127.6, 35.6, 1.55], [0.2222, 127.35, 35.02, 1.018], [0.2905, 127.35, 35.02, 1.016],
               [0.3333, 128, 31.5, 2.62], [0.3589, 129.5, 31, 2.75], [0.3931, 190, 44, 2.4], [0.4187, -122.1, 37.55, 1.066], [0.47, -122.1, 37.55, 1.062],
               [0.5, -104, 37, 1.75], [0.532, -86.6, 30.5, 1.215], [0.585, -86.6, 30.5, 1.205],
               [0.6588, -52, 53, 2.2], [0.7326, 4.6, 52.6, 1.16], [0.7879, 4.6, 52.6, 1.15],
               [0.8709, 60, 40, 2.6], [0.9447, 105, 24, 3.3], [1.0, 108, 24, 3.35]];
  const STOP = [0.0513, 0.2564, 0.3461, 0.4444, 0.558, 0.7602, 0.9631];   // 장면별 머무는 자리
  // 앨라배마 장면은 나중에 끼워 넣었다: 그 앞뒤 연출은 예전 시간축(legacy)으로 계산해 그대로 쓰고, 앨라배마 구간(0.47~0.585)만 새 시간축으로 다룬다
  const A0 = 0.47, A1 = 0.585, legacy = q => (q <= A0 ? q * 0.55 / A0 : q <= A1 ? 0.55 : 0.55 + (q - A1) * 0.45 / (1 - A1));
  const sm = x => x * x * (3 - 2 * x);
  const lerpLon = (a, b, k) => { let d = ((b - a + 540) % 360) - 180; return a + d * k; };
  const camAt = p => {
    for (let i = 1; i < KEY.length; i++) if (p <= KEY[i][0]) {
      const A = KEY[i - 1], B = KEY[i], k = sm((p - A[0]) / Math.max(1e-6, B[0] - A[0]));
      const D = Math.exp(Math.log(A[3]) + (Math.log(B[3]) - Math.log(A[3])) * k);  // 거리는 로그로(구글어스처럼 가까울수록 천천히)
      return [lerpLon(A[1], B[1], k), A[2] + (B[2] - A[2]) * k, D];
    }
    const L = KEY[KEY.length - 1]; return [L[1], L[2], L[3]];
  };

  /* 지도 자료 */
  const EXC = new Set(['DNK', 'NOR', 'SWE', 'USA']);            // 2026 전남광주 국제교류(북유럽 3개국·미국)
  let GOLD = null; const BK = Array.from({ length: 12 }, () => []);
  let DATA = null;
  fetch('assets/geo/globe.json?v=3').then(r => r.json()).then(j => {
    const d = j.d, n = d.length / 2, dots = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const la = d[2 * i] / 10 * D2R, lo = d[2 * i + 1] / 10 * D2R; dots[3 * i] = Math.cos(la) * Math.sin(lo); dots[3 * i + 1] = Math.sin(la); dots[3 * i + 2] = Math.cos(la) * Math.cos(lo); }
    const rings = k => (j[k] || []).map(r => { const a = []; for (let i = 0; i < r.length; i += 2) a.push(v3(r[i + 1] / 1000, r[i] / 1000)); return a; });
    DATA = { dots, n, k: rings('k'), e: rings('e'), u: rings('u'), s: rings('s'), c: rings('c'),
      p: (j.p || []).map(([la, lo, rg, nm, k]) => ({ v: v3(la / 100, lo / 100), rg, nm, k, ex: EXC.has(k) })) };
    GOLD = new Uint8Array(n); for (let i = 0; i < n; i++) GOLD[i] = (i * 2654435761 >>> 0) % 7 === 0 ? 1 : 0;
    dirty = true;
  }).catch(() => {});

  const v3 = (lat, lon) => { const la = lat * D2R, lo = lon * D2R; return [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)]; };
  const slerp = (a, b, t) => {
    const dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])), w = Math.acos(dot), s = Math.sin(w) || 1;
    const k1 = Math.sin((1 - t) * w) / s, k2 = Math.sin(t * w) / s;
    return [a[0] * k1 + b[0] * k2, a[1] * k1 + b[1] * k2, a[2] * k1 + b[2] * k2];
  };

  /* 투영: 카메라가 (경도, 위도) 위 거리 D에서 지구 중심을 봄 */
  let W = 0, H = 0, dpr = 1, ox = 0, oy = 0, K = 1, cam = [0, 0, 3], sinL = 0, cosL = 1, lon0 = 0, Dn = 3;
  const setCam = c => { cam = c; lon0 = c[0] * D2R; const la = c[1] * D2R; sinL = Math.sin(la); cosL = Math.cos(la); Dn = c[2]; };
  const P = [0, 0, 0, 0];                                        // x, y, z(카메라 쪽 +), 보임
  const proj = (x, y, z, rho) => {
    // 경도 회전
    const c = Math.cos(-lon0), s = Math.sin(-lon0);
    const x1 = x * c + z * s, z1 = -x * s + z * c;
    // 위도 회전
    const y2 = y * cosL - z1 * sinL, z2 = y * sinL + z1 * cosL;
    const den = Dn - z2;
    if (den < 0.002) { P[3] = 0; return P; }                     // 카메라 뒤(머리 위로 지나가는 호)는 그리지 않음
    P[0] = ox + x1 * K / den; P[1] = oy - y2 * K / den; P[2] = z2;
    // 가림: 지표면 점은 지평선 위에 있어야, 공중의 점은 지구에 가리지 않아야
    if (!rho || rho <= 1.0001) P[3] = z2 > 1 / Dn ? 1 : 0;
    else { const vx = x1, vy = y2, vz = z2 - Dn, L = Math.hypot(vx, vy, vz), ux = vx / L, uy = vy / L, uz = vz / L;
      const b = Dn * uz, cc = Dn * Dn - 1, disc = b * b - cc;
      if (disc < 0) P[3] = 1; else { const t0 = -b - Math.sqrt(disc); P[3] = (t0 > 0 && t0 < L) ? 0 : 1; } }
    return P;
  };

  /* 크기 */
  const size = () => {
    dpr = Math.min(1.5, devicePixelRatio || 1); W = cv.clientWidth || stage.clientWidth; H = cv.clientHeight || stage.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const mob = W <= 700;
    ox = W * (mob ? 0.5 : 0.58); oy = H * (mob ? 0.42 : 0.52);
    K = Math.min(W, H) * (mob ? 1.02 : 1.12);
    dirty = true;
  };

  /* 이름표(DOM) */
  const pins = [];
  const mkPin = (lat, lon, cls, html) => { const el = document.createElement('div'); el.className = 'gp ' + cls; el.innerHTML = '<i class="dt"></i><span class="ln"></span><span class="lb">' + html + '</span>'; pinBox.appendChild(el); const p = { el, v: v3(lat, lon), cls, on: false }; pins.push(p); return p; };
  CITY.forEach(([n, la, lo, c]) => mkPin(la, lo, 'g-city', `<b>${n}</b><em>${c}개 학교</em>`));
  const pLon = mkPin(LON[0], LON[1], 'g-prt g-lon', '<b><i class="en">LONDON · </i>영국 런던</b><em>협력 학교</em><small>BETT UK 2027 · ExCeL London<br>2027. 1. 20.–22.</small>');
  const pBre = mkPin(BRE[0], BRE[1], 'g-prt g-bre', '<b><i class="en">BREMEN · </i>독일 브레멘</b><em>협력 학교</em>');
  const pSv = mkPin(SV[0], SV[1], 'g-prt g-sv', '<b><i class="en">SILICON VALLEY · </i>미국 실리콘밸리</b><em>협력 학교</em><small>AI · 에듀테크의 본고장</small>');
  const pTroy = mkPin(TROY[0], TROY[1], 'g-prt g-troy', '<b><i class="en">TROY · </i>미국 앨라배마</b><em>글로컬 K-에듀센터</em><small>트로이대학교 · 2025 개소</small>');
  const pHub = mkPin(34.93, 127.35, 'g-hubw', '<b><i class="en">JEONNAM · </i>전남 23개 학교</b><em>지프머 · 6개 시군</em>');

  /* 연결선(공중으로 솟은 대원 호) */
  const S = v3(34.93, 127.35);                                   // 전남 동부(여러 학교의 가운데)
  const O = CITY.map(cc => v3(cc[1], cc[2]));
  // 전남 동부 23개 학교(시군마다 학교 수만큼, 시내 둘레에 흩어 놓음) — 협력 국가는 학교마다 고르게 나눔
  const SCH = []; CITY.forEach((cc, ci) => { for (let k = 0; k < cc[3]; k++) { const a = k * 2.399 + ci, rr = cc[3] > 1 ? 0.035 + 0.05 * ((k * 0.618) % 1) : 0; SCH.push(v3(cc[1] + Math.sin(a) * rr, cc[2] + Math.cos(a) * rr * 1.2)); } });
  const arcs = [[O[1], v3(SV[0], SV[1]), 0.3, '123,211,137', 0.36, 0.48], [O[0], v3(LON[0], LON[1]), 0.25, '224,169,59', 0.58, 0.7], [O[2], v3(BRE[0], BRE[1]), 0.2, '111,168,255', 0.6, 0.72],
    [O[3], v3(TROY[0], TROY[1]), 0.3, '255,138,120', 0.475, 0.535, 1]];   // 마지막 1: 새 시간축(pp)으로 자람
  const arcPt = (a, b, t, h) => { const q = slerp(a, b, t), r = 1 + h * Math.sin(Math.PI * t); return [q[0] * r, q[1] * r, q[2] * r, r]; };

  /* 그리기 */
  let dirty = true, lastP = -1, active = false, raf = 0, spin = 0, lastT = 0;
  const HL = []; let hlNext = 0, drag = null, tilt = 0, hov = -1, hovUntil = 0, curP = 0;
  const PP = [];                                                  // 나라 점의 화면 위치(가리키기용)
  const band = (p, a, b, c, d) => Math.max(0, Math.min(1, Math.min((p - a) / Math.max(1e-6, b - a), (d - p) / Math.max(1e-6, d - c))));
  const draw = (pp, now) => {
    const t = now / 1000, p = legacy(pp);                        // pp: 실제 진행, p: 앨라배마 장면을 넣기 전의 시간축
    let c = camAt(pp);
    const w = 1 - sm(Math.max(0, Math.min(1, (p - 0.08) / 0.1)));
    c = [c[0] + Math.sin(t * 0.18) * 28 * w, c[1] + Math.sin(t * 0.11) * 6 * w, c[2]];   // 우주에서는 천천히 흔들리며 돎
    const sw = sm(Math.max(0, Math.min(1, (p - 0.86) / 0.08)));          // 세계 연결망: 지구가 천천히 돌며 모든 협력 국가를 보여 줌
    if (sw > 0 && M && !drag) { spin = (spin + Math.min(0.05, Math.max(0, t - lastT)) * 9 * sw) % 360; } lastT = t;
    c = [c[0] + spin * sw, Math.max(-60, Math.min(75, c[1] + tilt * sw)), 1 + (c[2] - 1) * (1 - 0.1 * (G.kick || 0))];                    // 싱크: 박자에 맞춰 살짝 다가감
    setCam(c);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
    const rLimb = K / Math.sqrt(Dn * Dn - 1);
    // 대기·지구 원판
    if (Dn > 1.08) {
      const g = cx.createRadialGradient(ox, oy, rLimb * 0.9, ox, oy, rLimb * 1.28);
      g.addColorStop(0, 'rgba(47,179,179,.28)'); g.addColorStop(0.35, 'rgba(111,168,255,.12)'); g.addColorStop(1, 'rgba(111,168,255,0)');
      cx.fillStyle = g; cx.beginPath(); cx.arc(ox, oy, rLimb * 1.3, 0, 6.283); cx.fill();
    }
    const disc = cx.createRadialGradient(ox - rLimb * 0.35, oy - rLimb * 0.4, rLimb * 0.1, ox, oy, rLimb);
    disc.addColorStop(0, '#16305A'); disc.addColorStop(1, '#081226');
    cx.fillStyle = disc; cx.beginPath(); cx.arc(ox, oy, Math.min(rLimb, 1e5), 0, 6.283); cx.fill();
    // 위도·경도 격자
    cx.lineWidth = 1; cx.strokeStyle = 'rgba(111,168,255,.13)';
    const grid = (fixLat, v) => { cx.beginPath(); let pen = false; for (let s = -180; s <= 180; s += 3) { const la = fixLat ? v : Math.max(-88, Math.min(88, s / 2)), lo = fixLat ? s : v; if (!fixLat && Math.abs(s) > 176) continue; const q = v3(la, lo), r = proj(q[0], q[1], q[2]); if (r[3]) { pen ? cx.lineTo(r[0], r[1]) : cx.moveTo(r[0], r[1]); pen = true; } else pen = false; } cx.stroke(); };
    if (Dn > 1.1) { for (let la = -75; la <= 75; la += 15) grid(true, la); for (let lo = -180; lo < 180; lo += 15) grid(false, lo); }
    if (!DATA) return;
    // 대륙 점(멀리서) → 상세 해안선(가까이)
    const near = Dn < 1.35, dotA = Math.max(0, Math.min(1, (Dn - 1.08) / 0.35));
    if (dotA > 0.01) {
      const dd = DATA.dots, sz = Dn > 2 ? 1.7 : 2.4, h2 = sz / 2, NB = 6;      // 밝기 6단 × 2색으로 묶어 한 번에 칠함
      for (let b = 0; b < NB * 2; b++) BK[b].length = 0;
      for (let i = 0; i < DATA.n; i++) {
        const r = proj(dd[3 * i], dd[3 * i + 1], dd[3 * i + 2]); if (!r[3]) continue;
        if (r[0] < -4 || r[0] > W + 4 || r[1] < -4 || r[1] > H + 4) continue;
        const a = Math.min(1, (r[2] - 1 / Dn) * 4); if (a <= 0.02) continue;
        BK[(GOLD[i] ? NB : 0) + Math.min(NB - 1, (a * NB) | 0)].push(r[0] - h2, r[1] - h2);
      }
      for (let b = 0; b < NB * 2; b++) {
        const L = BK[b]; if (!L.length) continue;
        const g = b >= NB, lv = ((b % NB) + 0.5) / NB;
        cx.globalAlpha = lv * dotA * (g ? 0.95 : 0.8); cx.fillStyle = g ? '#E0A93B' : '#40C8C8';
        cx.beginPath(); for (let q = 0; q < L.length; q += 2) cx.rect(L[q], L[q + 1], sz, sz); cx.fill();
      }
      cx.globalAlpha = 1;
    }
    // 대륙 윤곽선(110m): 우주에서 내려오는 중간 높이에서 또렷하게
    const ca = Math.max(0, Math.min(1, (Dn - 1.2) / 0.15)) * (0.4 + 0.35 * Math.max(0, Math.min(1, (2.6 - Dn) / 0.8)));
    if (ca > 0.02 && DATA.c.length) {
      cx.lineWidth = 1; cx.strokeStyle = `rgba(120,215,235,${ca.toFixed(3)})`; cx.beginPath();
      for (const ln of DATA.c) { let pen = false; for (const q of ln) { const r = proj(q[0], q[1], q[2]); if (r[3]) { pen ? cx.lineTo(r[0], r[1]) : cx.moveTo(r[0], r[1]); pen = true; } else pen = false; } }
      cx.stroke();
    }
    if (near) {
      const dl = x => Math.abs(((c[0] - x + 540) % 360) - 180), reg = dl(127) < 40 ? DATA.k : dl(-122) < 18 ? DATA.u : dl(-86) < 18 ? DATA.s : DATA.e, a = Math.max(0, Math.min(1, (1.35 - Dn) / 0.2));
      cx.lineWidth = 1.2; cx.strokeStyle = `rgba(111,210,230,${(0.85 * a).toFixed(3)})`; cx.fillStyle = `rgba(47,179,179,${(0.2 * a).toFixed(3)})`;
      for (const ring of reg) {
        cx.beginPath(); let ok = false;
        for (let i = 0; i < ring.length; i++) { const q = ring[i], r = proj(q[0], q[1], q[2]); if (!r[3]) continue; i && ok ? cx.lineTo(r[0], r[1]) : cx.moveTo(r[0], r[1]); ok = true; }
        if (ok) { cx.closePath(); cx.fill(); cx.stroke(); }
      }
      // 가까이에서는 땅 위에도 AR 격자(0.5°)
      cx.strokeStyle = `rgba(111,168,255,${(0.1 * a).toFixed(3)})`; cx.lineWidth = 1;
      const [lc, bc] = [c[0], c[1]];
      for (let k = -6; k <= 6; k++) { cx.beginPath(); let pen = false; for (let s = -6; s <= 6; s += 0.5) { const q = v3(Math.round(bc * 2) / 2 + k * 0.5, lc + s), r = proj(q[0], q[1], q[2]); if (r[3]) { pen ? cx.lineTo(r[0], r[1]) : cx.moveTo(r[0], r[1]); pen = true; } } cx.stroke(); }
      for (let k = -8; k <= 8; k++) { cx.beginPath(); let pen = false; for (let s = -4; s <= 4; s += 0.5) { const q = v3(bc + s, Math.round(lc * 2) / 2 + k * 0.5), r = proj(q[0], q[1], q[2]); if (r[3]) { pen ? cx.lineTo(r[0], r[1]) : cx.moveTo(r[0], r[1]); pen = true; } } cx.stroke(); }
    }
    // 전남 동부에서 퍼지는 소리의 물결(세계로)
    const rip = band(p, 0.35, 0.41, 1.1, 1.2);
    if (rip > 0) {
      for (let k = 0; k < 3; k++) {
        const ph = ((t * 0.35 + k / 3) % 1), ang = ph * 1.3, a = (1 - ph) * rip * 0.7;
        cx.strokeStyle = `rgba(224,169,59,${a.toFixed(3)})`; cx.lineWidth = 1.6; cx.beginPath(); let pen = false;
        for (let s = 0; s <= 64; s++) {
          const th = s / 64 * 6.283;               // 순천 둘레 각거리 ang 인 작은 원
          const n = [Math.cos(ang), Math.sin(ang) * Math.cos(th), Math.sin(ang) * Math.sin(th)];
          // 순천 축으로 회전: 기준 축(1,0,0) → S
          const ax = S, up = Math.abs(ax[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
          const u = norm(cross(up, ax)), v = cross(ax, u);
          const q = [ax[0] * n[0] + u[0] * n[1] + v[0] * n[2], ax[1] * n[0] + u[1] * n[1] + v[1] * n[2], ax[2] * n[0] + u[2] * n[1] + v[2] * n[2]];
          const r = proj(q[0], q[1], q[2]); if (r[3]) { pen ? cx.lineTo(r[0], r[1]) : cx.moveTo(r[0], r[1]); pen = true; } else pen = false;
        }
        cx.stroke();
      }
    }
    // 협력 학교로 이어지는 빛의 호 + 오가는 음표
    {
      arcs.forEach(([a, b, h, col, g0, g1, nw2], ai) => {
        const grow = Math.max(0, Math.min(1, ((nw2 ? pp : p) - g0) / (g1 - g0))); if (grow <= 0) return;
        cx.lineWidth = 2.2; cx.strokeStyle = `rgba(${col},.9)`;
        cx.shadowColor = cx.strokeStyle; cx.shadowBlur = 10;
        cx.beginPath(); let pen = false;
        for (let s = 0; s <= 80 * grow; s++) { const q = arcPt(a, b, s / 80, h), r = proj(q[0], q[1], q[2], q[3]); if (r[3]) { pen ? cx.lineTo(r[0], r[1]) : cx.moveTo(r[0], r[1]); pen = true; } else pen = false; }
        cx.stroke(); cx.shadowBlur = 0;
        if (grow >= 1) for (let k = 0; k < 4; k++) {          // 양쪽으로 오가는 빛 알갱이
          const dir = k % 2, f = ((t * 0.18 + k / 4 + ai * 0.13) % 1), u = dir ? 1 - f : f, q = arcPt(a, b, u, h), r = proj(q[0], q[1], q[2], q[3]);
          if (!r[3]) continue;
          cx.fillStyle = dir ? '#7BD389' : '#FFE29A'; cx.beginPath(); cx.arc(r[0], r[1], 3.4, 0, 6.283); cx.fill();
          cx.fillStyle = 'rgba(255,240,200,.25)'; cx.beginPath(); cx.arc(r[0], r[1], 9, 0, 6.283); cx.fill();
        }
      });
    }
    // 세계 협력 국가 연결망(외교부 수교국 가운데 여행 안전 국가)
    // ① 전남 동부 학교에서 출발(가까이에서 빛이 솟아오르고, 물러나면 142개국까지 뻗음) ② 마지막 장면에서 다시 펼침
    const lw = band(p, 0.27, 0.3, 0.44, 0.5), gl = Math.max(0, Math.min(1, (p - 0.295) / 0.1));
    const fw = Math.max(0, Math.min(1, (p - 0.8) / 0.12)), launch = lw > fw, nw = Math.max(lw, fw);
    if (lw > 0 && Dn < 1.6) {                                      // 학교 점(가까이에서)
      const sa = lw * Math.max(0, Math.min(1, (1.6 - Dn) / 0.3));
      for (let i = 0; i < SCH.length; i++) {
        const q = SCH[i], r = proj(q[0], q[1], q[2]); if (!r[3]) continue;
        const ph = (t * 0.8 + i * 0.37) % 1;
        cx.strokeStyle = `rgba(255,226,154,${((1 - ph) * 0.7 * sa).toFixed(3)})`; cx.lineWidth = 1.4; cx.beginPath(); cx.arc(r[0], r[1], 4 + ph * 16, 0, 6.283); cx.stroke();
        cx.fillStyle = `rgba(255,214,120,${(0.35 * sa).toFixed(3)})`; cx.beginPath(); cx.arc(r[0], r[1], 7, 0, 6.283); cx.fill();
        cx.fillStyle = `rgba(255,255,255,${sa.toFixed(3)})`; cx.beginPath(); cx.arc(r[0], r[1], 2.6, 0, 6.283); cx.fill();
      }
    }
    if (nw > 0 && DATA.p.length) {
      const RC = ['47,179,179', '111,168,255', '123,211,137', '224,169,59', '186,150,255'];
      if (!DATA.p[0].d) DATA.p.forEach((q, i) => { q.o = SCH[(i * 5) % SCH.length]; q.d = Math.acos(Math.max(-1, Math.min(1, q.o[0] * q.v[0] + q.o[1] * q.v[1] + q.o[2] * q.v[2]))); q.h = 0.04 + 0.2 * q.d / Math.PI; });
      for (let rg = 0; rg < 5; rg++) {
        cx.lineWidth = launch ? 1.2 : 0.9; cx.strokeStyle = `rgba(${RC[rg]},${((launch ? 0.55 : 0.32) * nw).toFixed(3)})`; cx.beginPath();
        for (const q of DATA.p) {
          if (q.rg !== rg || q.k === 'GBR' || q.k === 'DEU') continue;
          const g = launch ? Math.max(0.14 * lw, Math.min(1, gl * 1.5 - q.d / Math.PI * 0.5)) : Math.max(0, Math.min(1, (fw * 1.6 - q.d / Math.PI * 0.6))); if (g <= 0) continue;
          const N = 22; let pen = false;
          for (let s2 = 0; s2 <= N * g; s2++) { const a3 = arcPt(q.o, q.v, s2 / N, q.h), r = proj(a3[0], a3[1], a3[2], a3[3]); if (r[3]) { pen ? cx.lineTo(r[0], r[1]) : cx.moveTo(r[0], r[1]); pen = true; } else pen = false; }
        }
        cx.stroke();
        if (launch) {                                              // 학교에서 떠나는 빛 알갱이
          cx.fillStyle = `rgba(255,236,190,${(0.9 * lw).toFixed(3)})`; cx.beginPath();
          DATA.p.forEach((q, i) => { if (q.rg !== rg) return; const g = Math.max(0.14, Math.min(1, gl * 1.5 - q.d / Math.PI * 0.5)), u = ((t * 0.45 + i * 0.137) % 1) * g, a3 = arcPt(q.o, q.v, u, q.h), r = proj(a3[0], a3[1], a3[2], a3[3]); if (r[3] && r[0] > -9 && r[0] < W + 9 && r[1] > -9 && r[1] < H + 9) { cx.moveTo(r[0] + 2.2, r[1]); cx.arc(r[0], r[1], 2.2, 0, 6.283); } });
          cx.fill();
        }
        cx.fillStyle = `rgba(${RC[rg]},${(0.95 * nw).toFixed(3)})`; cx.beginPath();
        for (const q of DATA.p) { if (q.rg !== rg) continue; const r = proj(q.v[0], q.v[1], q.v[2]); if (!r[3]) continue; cx.moveTo(r[0] + 2.4, r[1]); cx.arc(r[0], r[1], 2.4, 0, 6.283); }
        cx.fill();
      }
      // 실시간으로 오가는 연결: 앞면의 나라를 차례로 비추며 이름과 빛 알갱이
      if (fw >= 1 && t > hlNext && HL.length < 6) {
        hlNext = t + 0.42;
        for (let k = 0; k < 12; k++) { const i = (Math.random() * DATA.p.length) | 0, q = DATA.p[i], r = proj(q.v[0], q.v[1], q.v[2]); if (r[3] && r[2] > 0.45 && !HL.some(h => h.i === i)) { HL.push({ i, t0: t }); break; } }
      }
      cx.font = "600 12px 'IBM Plex Sans KR', sans-serif"; cx.textBaseline = 'middle';
      for (let k = HL.length - 1; k >= 0; k--) {
        const h = HL[k], a = (t - h.t0) / 2.6; if (a > 1 || fw < 1) { HL.splice(k, 1); continue; }
        const q = DATA.p[h.i], al = Math.min(1, a * 5) * (1 - Math.max(0, (a - 0.7) / 0.3));
        cx.lineWidth = 1.8; cx.strokeStyle = `rgba(${RC[q.rg]},${(0.9 * al).toFixed(3)})`; cx.beginPath(); let pen = false;
        for (let s2 = 0; s2 <= 40; s2++) { const a3 = arcPt(q.o, q.v, s2 / 40, q.h), r = proj(a3[0], a3[1], a3[2], a3[3]); if (r[3]) { pen ? cx.lineTo(r[0], r[1]) : cx.moveTo(r[0], r[1]); pen = true; } else pen = false; }
        cx.stroke();
        const u = Math.min(1, a * 1.5), a3 = arcPt(q.o, q.v, u, q.h), rd = proj(a3[0], a3[1], a3[2], a3[3]);
        if (rd[3]) { cx.fillStyle = `rgba(255,236,190,${al.toFixed(3)})`; cx.beginPath(); cx.arc(rd[0], rd[1], 3, 0, 6.283); cx.fill(); }
        const r = proj(q.v[0], q.v[1], q.v[2]);
        if (r[3]) { const tw = cx.measureText(q.nm).width; cx.fillStyle = `rgba(8,14,27,${(0.85 * al).toFixed(3)})`; cx.fillRect(r[0] + 7, r[1] - 10, tw + 12, 20);
          cx.fillStyle = `rgba(255,255,255,${al.toFixed(3)})`; cx.fillText(q.nm, r[0] + 13, r[1]); }
      }
      // 2026 전남광주 국제교류 국가(북유럽 3개국·미국)는 늘 이름을 보임
      for (const q of DATA.p) {
        if (!q.ex) continue; const r = proj(q.v[0], q.v[1], q.v[2]); if (!r[3] || r[2] < 0.2) continue;
        cx.strokeStyle = `rgba(224,169,59,${nw.toFixed(3)})`; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(r[0], r[1], 6, 0, 6.283); cx.stroke();
        cx.fillStyle = `rgba(255,226,154,${nw.toFixed(3)})`; cx.fillText(q.k === 'USA' ? '미국 뉴욕' : q.nm, r[0] + 10, r[1] - 12);
      }
    }
    if (nw > 0 && DATA.p.length) {                                // 나라 점 화면 위치 기록, 가리킨 나라는 빛줄기·이름 강조
      const RC2 = ['47,179,179', '111,168,255', '123,211,137', '224,169,59', '186,150,255'];
      DATA.p.forEach((q, i) => { const r = proj(q.v[0], q.v[1], q.v[2]); PP[i] = r[3] && r[2] > 0.15 ? [r[0], r[1]] : null; });
      if (hov >= 0 && (drag || t < hovUntil || hovUntil === 0) && PP[hov] && DATA.p[hov].o) {
        const q = DATA.p[hov], r = PP[hov];
        cx.lineWidth = 2.2; cx.strokeStyle = `rgba(${RC2[q.rg]},.95)`; cx.beginPath(); let pen = false;
        for (let s2 = 0; s2 <= 40; s2++) { const a3 = arcPt(q.o, q.v, s2 / 40, q.h), rr = proj(a3[0], a3[1], a3[2], a3[3]); if (rr[3]) { pen ? cx.lineTo(rr[0], rr[1]) : cx.moveTo(rr[0], rr[1]); pen = true; } else pen = false; }
        cx.stroke();
        cx.strokeStyle = 'rgba(255,236,190,.95)'; cx.lineWidth = 1.6; cx.beginPath(); cx.arc(r[0], r[1], 7, 0, 6.283); cx.stroke();
        cx.font = "700 13px 'IBM Plex Sans KR', sans-serif"; cx.textBaseline = 'middle';
        const tw = cx.measureText(q.nm).width; cx.fillStyle = 'rgba(8,14,27,.9)'; cx.fillRect(r[0] + 10, r[1] - 12, tw + 14, 24);
        cx.fillStyle = '#fff'; cx.fillText(q.nm, r[0] + 17, r[1]);
      }
    }
    // 이름표 위치
    const net = p > 0.86; if (net !== sec._net) { sec._net = net; sec.classList.toggle('glb-net', net); pins.forEach(pn => { pn.w = 0; pn.h = 0; }); }
    const showCity = band(p, 0.2, 0.25, 0.35, 0.39) * Math.max(0, Math.min(1, (1.065 - Dn) / 0.03)), showPart = band(p, 0.66, 0.7, 1.1, 1.2), showSv = band(p, 0.45, 0.49, 1.1, 1.2), showTroy = band(pp, 0.5, 0.53, 1.1, 1.2), showHub = band(p, 0.38, 0.42, 1.1, 1.2) * (Dn > 1.1 ? 1 : 0);
    for (const pn of pins) {
      const r = proj(pn.v[0], pn.v[1], pn.v[2]);
      const want = pn.cls.startsWith('g-city') ? showCity : pn.cls.includes('g-sv') ? showSv : pn.cls.includes('g-troy') ? showTroy : pn.cls.startsWith('g-prt') ? showPart : showHub;
      const vis = r[3] && want > 0.02 && r[0] > -40 && r[0] < W + 40 && r[1] > -40 && r[1] < H + 40;
      if (vis && !pn.cls.startsWith('g-city')) { const w = pn.w || (pn.w = pn.el.querySelector('.lb').offsetWidth); const fl = r[0] + w + 18 > W && r[0] - w - 18 > 0; if (fl !== pn.fl) { pn.el.classList.toggle('fl', fl); pn.fl = fl; } const fd = M && r[1] - (pn.cls.includes('g-lon') ? 86 : 46) - (pn.h || (pn.h = pn.el.querySelector('.lb').offsetHeight)) < 72; if (fd !== pn.fd) { pn.el.classList.toggle('fd', fd); pn.fd = fd; } }
      if (vis) { pn.el.style.transform = `translate(${r[0].toFixed(1)}px,${r[1].toFixed(1)}px)`; pn.el.style.opacity = want.toFixed(3); if (!pn.on) { pn.el.classList.add('on'); pn.on = true; } }
      else if (pn.on) { pn.el.classList.remove('on'); pn.el.style.opacity = 0; pn.on = false; }
    }
    // 카드·읽음값
    const C = [band(p, -0.1, 0, 0.12, 0.17), band(p, 0.22, 0.27, 0.33, 0.355), band(p, 0.37, 0.39, 0.43, 0.45), band(p, 0.47, 0.5, 0.57, 0.61) * (1 - Math.max(0, Math.min(1, (pp - 0.475) / 0.02))), band(pp, 0.515, 0.535, 0.59, 0.612), band(p, 0.67, 0.71, 0.8, 0.84), band(p, 0.88, 0.92, 1.1, 1.2)];   // 실리콘밸리 카드는 앨라배마로 떠날 때 꺼짐
    cards.forEach((el, i) => { el.style.opacity = C[i].toFixed(3); el.style.visibility = C[i] > 0.01 ? 'visible' : 'hidden'; el.style.translate = `0 ${((1 - C[i]) * 24).toFixed(1)}px`; });
    if (cntEl) { const v = Math.round(DATA.p.length * Math.max(0, Math.min(1, (p - 0.3) / 0.095))); if (v !== cntEl._v) { cntEl._v = v; cntEl.textContent = v; } }
    const si = p < 0.19 ? 0 : p < 0.355 ? 1 : p < 0.455 ? 2 : pp < 0.5 ? 3 : pp < 0.625 ? 4 : p < 0.86 ? 5 : 6;
    if (stepEl) stepEl.textContent = ['01 WORLD', '02 LOCAL', '03 CONNECT', '04 SILICON VALLEY', '05 K-EDU CENTER', '06 EUROPE', '07 NETWORK'][si];
    if (readout) { const alt = (Dn - 1) * 6371; readout.textContent = `LAT ${Math.abs(c[1]).toFixed(2)}°${c[1] >= 0 ? 'N' : 'S'} · LON ${Math.abs(((c[0] + 540) % 360) - 180).toFixed(2)}°${((c[0] + 540) % 360) - 180 >= 0 ? 'E' : 'W'} · ALT ${Math.round(alt).toLocaleString('en-US')} km`; }
  };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

  /* 스크롤 ↔ 진행 */
  const docTop = el => { let y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; };
  const prog = () => { const top = docTop(track), span = Math.max(1, track.offsetHeight - innerHeight); return Math.min(1, Math.max(0, (scrollY - top) / span)); };
  G.yOf = i => { const top = docTop(track), span = Math.max(1, track.offsetHeight - innerHeight); return Math.round(top + span * STOP[i]); };
  sec.querySelectorAll('.mk').forEach(m => { const i = +m.dataset.st; m._y = () => G.yOf(i); });
  // 마지막 장면: 끌어서 지구를 돌리고(마우스는 위아래로 기울이기), 나라 점을 가리키거나 누르면 이름
  const near = (x, y, lim) => { let bi = -1, bd = lim * lim; PP.forEach((pp, i) => { if (!pp) return; const d = (pp[0] - x) ** 2 + (pp[1] - y) ** 2; if (d < bd) { bd = d; bi = i; } }); return bi; };
  const local = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  stage.addEventListener('pointerdown', e => { if (!M || curP < 0.86 || e.button > 0 || e.target.closest('.glb-card, .glb-dots, a, button')) return; const [x, y] = local(e); drag = { x, y, x0: x, y0: y, id: e.pointerId, moved: false }; sec.classList.add('glb-grab'); });
  addEventListener('pointermove', e => {
    if (drag && e.pointerId === drag.id) {
      const [x, y] = local(e), dx = x - drag.x, dy = y - drag.y; drag.x = x; drag.y = y;
      if (Math.abs(x - drag.x0) + Math.abs(y - drag.y0) > 6) drag.moved = true;
      spin = (spin - dx * 0.28 + 360) % 360; if (e.pointerType === 'mouse') tilt = Math.max(-45, Math.min(45, tilt + dy * 0.18));
      return;
    }
    if (e.pointerType === 'mouse' && M && curP > 0.86 && sec.contains(e.target)) { const [x, y] = local(e); const i = near(x, y, 16); if (i !== hov) { hov = i; hovUntil = 0; } }
  }, { passive: true });
  const up = e => { if (!drag || e.pointerId !== drag.id) return; if (!drag.moved) { const i = near(drag.x0, drag.y0, 26); if (i >= 0) { hov = i; hovUntil = performance.now() / 1000 + 3.5; } } drag = null; sec.classList.remove('glb-grab'); };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  sec.querySelectorAll('.glb-dots button').forEach(b => b.addEventListener('click', () => scrollTo({ top: G.yOf(+b.dataset.go), behavior: 'smooth' })));

  if (!M) {                                                     // 움직임 끔: 마지막 장면 한 장으로
    sec.classList.add('flat'); size();
    const once = () => { if (DATA) draw(0.9631, 0); else setTimeout(once, 200); }; once();
    addEventListener('resize', () => { size(); if (DATA) draw(0.9631, 0); });
    return;
  }
  const frame = now => {
    raf = 0; if (!active) return;
    const p = prog(); curP = legacy(p);
    draw(p, now);                                               // 돌고 오가는 움직임이 있어 계속 그림(보일 때만)
    let ni = 0; STOP.forEach((v, i) => { if (Math.abs(v - p) < Math.abs(STOP[ni] - p)) ni = i; });
    sec.querySelectorAll('.glb-dots button').forEach((b, i) => b.classList.toggle('on', i === ni));
    raf = requestAnimationFrame(frame);
  };
  const io = new IntersectionObserver(es => es.forEach(e => { active = e.isIntersecting; if (active && !raf) { size(); raf = requestAnimationFrame(frame); } }), { rootMargin: '40% 0px 40% 0px' });
  io.observe(track);
  addEventListener('resize', size);
  size();
})();
