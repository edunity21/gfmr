/* 시범 장면 · 원테이크 3D
   노래 30.1초~46.2초(「그리고 2027」→「디프머가 지프머로」→ LOCAL → GLOBAL → FRONTIER)를
   카메라 한 대가 끊김 없이 나는 한 장면으로 그린다.
   - 큰 영문·숫자는 WebGL 도형(늘 카메라를 정면으로 봄), 한글 문구는 화면 위 글자(기울지 않음)
   - 모든 것은 render(t) 하나로 정해진다(t = 노래 시각). 그래서 소리에 맞추기도, 한 장씩 뽑아 보기도 쉽다 */
import * as THREE from 'three';
import GLY from './glyphs.json';

const $ = s => document.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, v) => { const x = clamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;
const eOut = x => 1 - Math.pow(1 - clamp(x), 3);
const DEG = Math.PI / 180;

const T0 = 0, T1 = 46.2;      // T1은 지금까지 만든 곳까지. 막을 더할 때마다 늘린다
const C = { bg: 0x0B1322, ivory: 0xF7F4EC, teal: 0x2FB3B3, gold: 0xE0A93B, blue: 0x6FA8FF };
const LAT0 = 34.95, LON0 = 127.45, R = 30;                    // 전남 동부가 지구본의 정면
const CITY = [[34.950, 127.487, 9], [34.760, 127.662, 6], [34.940, 127.696, 4], [34.771, 127.080, 2], [35.282, 127.292, 1], [35.064, 126.986, 1]];
const PARTNER = [[51.507, -0.128, C.gold], [53.079, 8.802, C.gold], [37.39, -122.06, C.blue], [31.799, -85.957, 0xFF8A78]];

/* ── 시간에 따라 매끄럽게 잇는 곡선(지나치게 튀지 않는 단조 보간) ── */
function pchip(ts, vs) {
  const n = ts.length, h = [], d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) { h[i] = ts[i + 1] - ts[i]; d[i] = (vs[i + 1] - vs[i]) / h[i]; }
  m[0] = d[0]; m[n - 1] = 0;
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (3 * (h[i - 1] + h[i])) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]);
  return t => {
    if (t <= ts[0]) return vs[0]; if (t >= ts[n - 1]) return vs[n - 1];
    let i = 0; while (t > ts[i + 1]) i++;
    const x = (t - ts[i]) / h[i], x2 = x * x, x3 = x2 * x;
    return (2 * x3 - 3 * x2 + 1) * vs[i] + (x3 - 2 * x2 + x) * h[i] * m[i] + (-2 * x3 + 3 * x2) * vs[i + 1] + (x3 - x2) * h[i] * m[i + 1];
  };
}
const path3 = keys => { const ts = keys.map(k => k[0]); const f = [1, 2, 3].map(i => pchip(ts, keys.map(k => k[i]))); return (t, v) => v.set(f[0](t), f[1](t), f[2](t)); };

/* ── 글자 도형 ── */
function glyphShapes(ch) {
  const sp = new THREE.ShapePath();
  for (const c of GLY.g[ch].c) {
    if (c[0] === 'M') sp.moveTo(c[1], c[2]); else if (c[0] === 'L') sp.lineTo(c[1], c[2]);
    else if (c[0] === 'Q') sp.quadraticCurveTo(c[1], c[2], c[3], c[4]); else if (c[0] === 'C') sp.bezierCurveTo(c[1], c[2], c[3], c[4], c[5], c[6]);
  }
  return sp.toShapes(true);
}
const CAP = 709;
function makeLetter(ch, capH, depth, front, side) {
  const k = capH / CAP;
  const g = new THREE.ExtrudeGeometry(glyphShapes(ch), { depth: depth / k, bevelEnabled: false, curveSegments: 9 });
  g.translate(0, -CAP / 2, -depth / k); g.scale(k, k, k);
  const mf = new THREE.MeshBasicMaterial({ color: front, transparent: true }), ms = new THREE.MeshBasicMaterial({ color: side, transparent: true });
  const mesh = new THREE.Mesh(g, [mf, ms]); mesh.userData = { adv: GLY.g[ch].adv * k, k };
  return mesh;
}
function makeWord(str, capH, depth, front, side) {
  const grp = new THREE.Group(), letters = []; let x = 0;
  for (let i = 0; i < str.length; i++) {
    const m = makeLetter(str[i], capH, depth, front, side);
    if (i) x += (GLY.k[str[i - 1] + str[i]] || 0) * m.userData.k;
    m.position.x = x; m.userData.x = x; x += m.userData.adv; grp.add(m); letters.push(m);
  }
  letters.forEach(m => { m.position.x -= x / 2; m.userData.x -= x / 2; });
  return { grp, letters, width: x };
}
/* 글자 안쪽에서 점을 고른다(D가 흩어져 G로 모이는 데 씀) */
function samplePoints(ch, n, capH) {
  const S = 220, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d');
  const sc = S / 1000 * 1.2; x.translate(10, S - 30); x.scale(sc, -sc); x.beginPath();
  for (const c of GLY.g[ch].c) {
    if (c[0] === 'M') x.moveTo(c[1], c[2]); else if (c[0] === 'L') x.lineTo(c[1], c[2]);
    else if (c[0] === 'Q') x.quadraticCurveTo(c[1], c[2], c[3], c[4]); else if (c[0] === 'C') x.bezierCurveTo(c[1], c[2], c[3], c[4], c[5], c[6]); else x.closePath();
  }
  x.fill('evenodd');
  const d = x.getImageData(0, 0, S, S).data, pts = [], k = capH / CAP; let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let guard = 0;
  while (pts.length < n * 2 && guard++ < n * 400) {
    const px = rnd() * S, py = rnd() * S;
    if (d[((py | 0) * S + (px | 0)) * 4 + 3] > 128) pts.push(((px - 10) / sc) * k, ((S - 30 - py) / sc - CAP / 2) * k);
  }
  return pts;
}

/* ── 무대 ── */
const cv = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
renderer.setClearColor(C.bg, 1);
const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(C.bg, 0.004);
const cam = new THREE.PerspectiveCamera(50, 1, 0.5, 6000);
let W = 0, H = 0, DPR = 1, FOC = 1, ASP = 1;

/* 별 먼지: 카메라 둘레를 늘 채우고, 머무는 동안에는 앞으로 흘러 나아가는 느낌을 준다 */
const BOX = new THREE.Vector3(260, 170, 420);
const stars = (() => {
  const n = 2600, pos = new Float32Array(n * 3), a = new Float32Array(n * 2); let s = 11;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { pos[i * 3] = r(); pos[i * 3 + 1] = r(); pos[i * 3 + 2] = r(); a[i * 2] = 0.5 + r() * 1.3; a[i * 2 + 1] = r(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.BufferAttribute(a, 2));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uCam: { value: new THREE.Vector3() }, uOff: { value: new THREE.Vector3() }, uBox: { value: BOX }, uPx: { value: 1 }, uA: { value: 1 } },
    vertexShader: `attribute vec2 aS; uniform vec3 uCam, uOff, uBox; uniform float uPx, uA; varying float vA; varying float vT;
      void main(){ vec3 p = uCam + (fract(position - uCam / uBox + uOff) - 0.5) * uBox; vec4 mv = viewMatrix * vec4(p, 1.0); float d = -mv.z;
        gl_Position = projectionMatrix * mv; gl_PointSize = clamp(0.5 * aS.x * uPx / d, 1.0, 5.0 * uPx / 900.0 + 2.0);
        vec3 e = abs(fract(position - uCam / uBox + uOff) - 0.5) * 2.0; float edge = (1.0 - smoothstep(0.75, 1.0, max(e.x, max(e.y, e.z))));
        vA = uA * edge * smoothstep(7.0, 26.0, d) * (0.35 + 0.65 * aS.y); vT = aS.y; }`,
    fragmentShader: `varying float vA; varying float vT; void main(){ vec2 c = gl_PointCoord - 0.5; float r = length(c); float a = smoothstep(0.5, 0.12, r) * vA;
        vec3 col = vT > 0.93 ? vec3(0.88, 0.66, 0.23) : (vT > 0.84 ? vec3(0.18, 0.70, 0.70) : vec3(0.80, 0.86, 0.96)); gl_FragColor = vec4(col * a, a); }`
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; scene.add(p); return p;
})();

/* 바닥 격자 */
const GS = 10, FLOOR = -40;
const grid = (() => {
  const v = []; const X = 200, Z0 = -520, Z1 = 120;
  for (let x = -X; x <= X; x += GS) v.push(x, 0, Z0, x, 0, Z1);
  for (let z = Z0; z <= Z1; z += GS) v.push(-X, 0, z, X, 0, z);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  const m = new THREE.LineBasicMaterial({ color: 0x2A4A78, transparent: true, opacity: 0.55, fog: true });
  const l = new THREE.LineSegments(g, m); l.position.y = FLOOR; l.frustumCulled = false; scene.add(l); return l;
})();

/* 2027 관문과 DFMR → GFMR */
const IVORY = new THREE.Color(C.ivory), SLATE = new THREE.Color(0x3C4E76), TEAL = new THREE.Color(C.teal), TEALD = new THREE.Color(0x1C7C80);
const gate = makeWord('2027', 14, 2.6, C.ivory, 0x33456B); scene.add(gate.grp);
const word = makeWord('DFMR', 10, 1.8, C.ivory, 0x33456B); scene.add(word.grp);
const gLet = makeLetter('G', 10, 1.8, C.teal, 0x155E62); word.grp.add(gLet);
const HOLE0 = (() => { const L = gate.letters[1], b = GLY.g['0'].bb, k = L.userData.k; return L.userData.x + (b[0] + b[2]) / 2 * k; })();   // 0의 구멍 한가운데
gate.grp.position.x = -HOLE0;
const dLet = word.letters[0];
const SHIFT = gLet.userData.adv - dLet.userData.adv;            // G가 D보다 넓은 만큼 나머지 글자를 민다
gLet.position.x = dLet.userData.x - SHIFT / 2; gLet.userData.x = gLet.position.x;
const GPASS = new THREE.Vector2(gLet.userData.x + 338 * gLet.userData.k, (486 - CAP / 2) * gLet.userData.k);   // G의 품 안, 가로대 위 빈자리

const morph = (() => {
  const n = 1500, a = samplePoints('D', n, 10), b = samplePoints('G', n, 10);
  const pa = new Float32Array(n * 3), pb = new Float32Array(n * 3), rd = new Float32Array(n);
  let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { pa[i * 3] = a[i * 2]; pa[i * 3 + 1] = a[i * 2 + 1]; pb[i * 3] = b[i * 2]; pb[i * 3 + 1] = b[i * 2 + 1]; rd[i] = r(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pa, 3)); g.setAttribute('aB', new THREE.BufferAttribute(pb, 3)); g.setAttribute('aR', new THREE.BufferAttribute(rd, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false,
    uniforms: { uM: { value: 0 }, uPx: { value: 1 }, uXa: { value: 0 }, uXb: { value: 0 } },
    vertexShader: `attribute vec3 aB; attribute float aR; uniform float uM, uPx, uXa, uXb; varying float vA; varying float vK;
      void main(){ float k = smoothstep(0.0, 1.0, clamp((uM - 0.12 - aR * 0.34) / 0.44, 0.0, 1.0)); vec3 A = position + vec3(uXa, 0., 0.), B = aB + vec3(uXb, 0., 0.);
        vec3 p = mix(A, B, k); float arc = sin(k * 3.14159); p.z += arc * (2.0 + aR * 7.0); p.x += arc * sin(aR * 40.0) * 1.6; p.y += arc * cos(aR * 31.0) * 1.6;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(0.26 * uPx / -mv.z, 1.4, 6.0);
        vA = smoothstep(0.0, 0.16, uM) * (1.0 - smoothstep(0.84, 1.0, uM)); vK = k; }`,
    fragmentShader: `varying float vA; varying float vK; void main(){ float r = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.2, r) * vA;
        vec3 col = mix(vec3(0.97, 0.96, 0.93), vec3(0.18, 0.70, 0.70), vK); gl_FragColor = vec4(col, a); }`
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; word.grp.add(p); return p;
})();

/* ── 지구본 ── */
const globe = new THREE.Group(); globe.rotation.x = LAT0 * DEG; scene.add(globe);
const ll = (lat, lon, r = R) => { const p = lat * DEG, l = (lon - LON0) * DEG; return new THREE.Vector3(Math.cos(p) * Math.sin(l), Math.sin(p), Math.cos(p) * Math.cos(l)).multiplyScalar(r); };
const uG = { uA: { value: 0 }, uPx: { value: 1 }, uT: { value: 0 }, uSun: { value: new THREE.Vector3(0, 0, -1) }, uSunA: { value: 0 }, uC: { value: new THREE.Vector3() } };
const ball = new THREE.Mesh(new THREE.SphereGeometry(R * 0.992, 96, 64), new THREE.ShaderMaterial({
  transparent: true, uniforms: uG,
  vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform float uA; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - max(dot(normalize(vN), normalize(vV)), 0.0), 2.4);
      vec3 col = mix(vec3(0.028, 0.055, 0.115), vec3(0.06, 0.22, 0.36), f); gl_FragColor = vec4(col, uA); }`
}));
ball.renderOrder = 1; globe.add(ball);
const halo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.14, 96, 64), new THREE.ShaderMaterial({
  transparent: true, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false, uniforms: uG,
  vertexShader: `varying vec3 vN; varying vec3 vW; void main(){ vN = normalize(normalMatrix * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform float uA, uSunA; uniform vec3 uSun, uC; varying vec3 vN; varying vec3 vW; void main(){ float i = pow(clamp(-vN.z / 0.48, 0.0, 1.0), 2.2);
      float s = pow(max(dot(normalize(vW - uC), normalize(uSun)), 0.0), 5.0) * uSunA;
      vec3 col = vec3(0.16, 0.50, 0.72) * i * 0.55 + vec3(1.0, 0.72, 0.30) * i * s * 1.5; gl_FragColor = vec4(col * uA, 1.0); }`
}));
halo.renderOrder = 2; globe.add(halo);
const dotMat = (size, maxPx, body) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, depthTest: false, uniforms: uG,
  vertexShader: `attribute float aK; uniform float uPx, uT, uA; varying float vA; varying float vK;
    void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vec3 n = normalize(mat3(modelMatrix) * position); float f = dot(n, normalize(cameraPosition - w.xyz));
      vec4 mv = viewMatrix * w; gl_Position = projectionMatrix * mv; float sz = ${size}; float al = 1.0; ${body}
      gl_PointSize = clamp(sz * uPx / -mv.z, 1.3, ${maxPx} * uPx / 900.0); vA = uA * al * smoothstep(0.02, 0.22, f); vK = aK; }`,
  fragmentShader: `varying float vA; varying float vK; uniform float uT; void main(){ float r = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.3, r) * vA; if (a < 0.01) discard; gl_FragColor = vec4(COL, a); }`
});
let land, coast, nations, schools, arcs = [], rings = [];
function buildGlobe(D) {
  { // 땅 점
    const n = D.d.length / 2, p = new Float32Array(n * 3), k = new Float32Array(n);
    for (let i = 0; i < n; i++) { const v = ll(D.d[i * 2] / 10, D.d[i * 2 + 1] / 10, R * 1.003); p.set([v.x, v.y, v.z], i * 3); k[i] = (Math.sin(i * 12.9898) * 43758.5453) % 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aK', new THREE.BufferAttribute(k, 1));
    const m = dotMat('0.17', '4.2', 'al = 0.55 + 0.4 * fract(abs(aK) * 7.0);'); m.fragmentShader = m.fragmentShader.replace('COL', 'mix(vec3(0.20, 0.62, 0.66), vec3(0.72, 0.86, 0.92), fract(abs(vK) * 3.0))');
    land = new THREE.Points(g, m); land.frustumCulled = false; land.renderOrder = 3; globe.add(land);
  }
  { // 해안선(세계 + 한반도 자세히)
    const v = [], add = (arr, r) => arr.forEach(pl => { for (let i = 0; i + 3 < pl.length; i += 2) { const a = ll(pl[i + 1] / 1000, pl[i] / 1000, r), b = ll(pl[i + 3] / 1000, pl[i + 2] / 1000, r); v.push(a.x, a.y, a.z, b.x, b.y, b.z); } });
    add(D.c, R * 1.001); add(D.k, R * 1.0015);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    coast = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x4FC3C7, transparent: true, opacity: 0, fog: false })); coast.frustumCulled = false; coast.renderOrder = 4; globe.add(coast);
  }
  { // 142개 나라: 전남에서 먼 곳일수록 늦게 켜진다
    const n = D.p.length, p = new Float32Array(n * 3), k = new Float32Array(n), o = ll(LAT0, LON0, 1);
    for (let i = 0; i < n; i++) { const v = ll(D.p[i][0] / 100, D.p[i][1] / 100, R * 1.006); p.set([v.x, v.y, v.z], i * 3); k[i] = Math.acos(clamp(v.clone().normalize().dot(o), -1, 1)) / Math.PI; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aK', new THREE.BufferAttribute(k, 1));
    const m = dotMat('0.62', '11.0', 'float on = smoothstep(0.0, 0.25, uT - 40.55 - aK * 1.9); al = on; sz *= 0.6 + 0.4 * on + 0.9 * on * (1.0 - smoothstep(0.0, 0.5, uT - 40.55 - aK * 1.9 - 0.2));');
    m.fragmentShader = m.fragmentShader.replace('COL', 'vec3(0.96, 0.74, 0.30)'); m.blending = THREE.AdditiveBlending;
    nations = new THREE.Points(g, m); nations.frustumCulled = false; nations.renderOrder = 5; globe.add(nations);
  }
  { // 전남 동부 23개 학교
    const pts = []; CITY.forEach((c, ci) => { for (let j = 0; j < c[2]; j++) { const a = j * 2.399 + ci, rr = c[2] > 1 ? 0.035 + 0.05 * ((j * 0.618) % 1) : 0; pts.push(ll(c[0] + Math.sin(a) * rr, c[1] + Math.cos(a) * rr * 1.2, R * 1.004)); } });
    const p = new Float32Array(pts.length * 3), k = new Float32Array(pts.length); pts.forEach((v, i) => { p.set([v.x, v.y, v.z], i * 3); k[i] = i / pts.length; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aK', new THREE.BufferAttribute(k, 1));
    const m = dotMat('0.055', '7.5', 'float on = smoothstep(0.0, 0.22, uT - 38.25 - aK * 0.9); al = on; sz *= 0.75 + 0.25 * on + 0.9 * on * (1.0 - smoothstep(0.0, 0.45, uT - 38.25 - aK * 0.9 - 0.15)) + 0.10 * sin(uT * 5.0 + aK * 20.0);');
    m.fragmentShader = m.fragmentShader.replace('COL', 'vec3(1.0, 0.86, 0.50)'); m.blending = THREE.AdditiveBlending;
    schools = new THREE.Points(g, m); schools.frustumCulled = false; schools.renderOrder = 6; globe.add(schools);
  }
  { // 전남에서 번지는 물결
    const o = ll(LAT0 - 0.02, LON0 + 0.05, R * 1.003), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), o.clone().normalize());
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.965, 1, 96), new THREE.MeshBasicMaterial({ color: C.teal, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); m.position.copy(o); m.quaternion.copy(q); m.renderOrder = 5; globe.add(m); rings.push(m); }
  }
  { // 전남에서 세계로 뻗는 빛줄기
    const o = ll(LAT0, LON0, 1);
    const mk = (lat, lon, color, rad, t0) => {
      const e = ll(lat, lon, 1), ang = Math.acos(clamp(o.dot(e), -1, 1)), pts = [];
      for (let i = 0; i <= 56; i++) { const s = i / 56, a = Math.sin((1 - s) * ang) / Math.sin(ang), b = Math.sin(s * ang) / Math.sin(ang); pts.push(o.clone().multiplyScalar(a).add(e.clone().multiplyScalar(b)).normalize().multiplyScalar(R * (1.004 + (0.06 + 0.22 * ang / Math.PI) * Math.sin(Math.PI * s) * 2.0))); }
      const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, rad, 5, false);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, fog: false, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.userData = { t0, n: g.index.count, dur: 0.75 + ang / Math.PI * 0.9 }; g.setDrawRange(0, 0); m.renderOrder = 7; globe.add(m); arcs.push(m);
    };
    PARTNER.forEach((p, i) => mk(p[0], p[1], p[2], 0.13, 40.8 + i * 0.16));
    // 나머지 나라는 방위가 고르게 퍼지도록 골라 가는 줄로
    const east = new THREE.Vector3(0, 1, 0).cross(o).normalize(), north = o.clone().cross(east);
    const byB = D.p.map(p => { const e = ll(p[0] / 100, p[1] / 100, 1); return [Math.atan2(e.dot(east), e.dot(north)), p, Math.acos(clamp(e.dot(o), -1, 1))]; }).filter(x => x[2] > 0.25).sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < byB.length; i += 6) { const p = byB[i][1]; mk(p[0] / 100, p[1] / 100, 0x58C9CC, 0.05, 41.0 + (i * 0.618 % 1) * 1.1); }
  }
}
/* 수평선 너머에서 떠오르는 빛 */
const sun = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,244,214,1)'); g.addColorStop(0.08, 'rgba(255,214,130,.95)'); g.addColorStop(0.25, 'rgba(240,170,70,.38)'); g.addColorStop(0.6, 'rgba(224,150,59,.08)'); g.addColorStop(1, 'rgba(224,150,59,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.set(520, 520, 1); s.renderOrder = 8; scene.add(s); return s;
})();


/* ── 떠 있는 구(애드벌룬처럼): 빛을 받아 둥글게 보이고, 줄에 매여 천천히 흔들린다 ── */
const balGeo = new THREE.SphereGeometry(1, 56, 40), knotGeo = new THREE.ConeGeometry(0.13, 0.26, 16);
const balMat = (color, map = null, dec = 0) => new THREE.ShaderMaterial({
  transparent: true, uniforms: { uCol: { value: new THREE.Color(color) }, uA: { value: 1 }, uWarm: { value: 0 }, uMap: { value: map }, uDec: { value: dec } },
  vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP; varying float vD; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vD = length(mv.xyz); vP = position; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform vec3 uCol; uniform float uA, uWarm, uDec; uniform sampler2D uMap; varying vec3 vN; varying vec3 vV; varying vec3 vP; varying float vD;
    void main(){ vec3 N = normalize(vN), V = normalize(vV), Ld = normalize(vec3(-0.5, 0.78, 0.42));
      float dif = dot(N, Ld) * 0.5 + 0.5; dif *= dif; float rim = pow(1.0 - max(dot(N, V), 0.0), 2.4); float sp = pow(max(dot(N, normalize(Ld + V)), 0.0), 46.0);
      float seam = 1.0 - 0.10 * smoothstep(0.965, 1.0, abs(sin(atan(vP.z, vP.x) * 6.0))) * smoothstep(1.0, 0.75, abs(vP.y));
      vec3 col = uCol * (0.20 + 0.95 * dif) * seam + mix(vec3(0.40, 0.66, 0.95), vec3(1.0, 0.74, 0.36), uWarm) * rim * mix(0.34, 0.85, uWarm) + vec3(1.0) * sp * 0.5;
      if (uDec > 0.0 && vP.z > 0.0) { vec2 uv = vP.xy / (2.0 * uDec) + 0.5; if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) { vec4 d = texture2D(uMap, uv); col = mix(col, d.rgb * (0.82 + 0.30 * dif) + vec3(1.0) * sp * 0.3, d.a); } }
      col = mix(col, vec3(0.043, 0.075, 0.133), 1.0 - exp(-pow(vD * 0.0030, 2.0))); gl_FragColor = vec4(col, uA); }`
});
const balloons = [], BCOL = [C.gold, C.teal, 0xEDE8DC, C.blue];
function mkBalloon(color) {
  const grp = new THREE.Group(), mat = balMat(color), ball = new THREE.Mesh(balGeo, mat), knot = new THREE.Mesh(knotGeo, mat); knot.position.y = -1.08; grp.add(ball, knot);
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute([0, -1.2, 0, 0, -40, 0], 3));
  const line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0x8FA3C4, transparent: true, opacity: 0.5, fog: true })); line.frustumCulled = false; grp.add(line);
  scene.add(grp); const b = { grp, mat, line, base: new THREE.Vector3(), r: 1, ph: balloons.length * 1.7 }; balloons.push(b); return b;
}
// 글자 구간에 흩어 둘 구: [길 위의 깊이(0~1), 둘레 각도, 화면 가장자리 쪽으로 얼마나, 반지름, 색]
const BSPEC = [[0.05, 100, 0.62, 3.0, 0], [0.11, 252, 0.60, 3.8, 1], [0.19, 72, 0.80, 4.8, 2], [0.27, 286, 0.64, 3.2, 3], [0.38, 114, 0.72, 4.4, 1], [0.47, 256, 0.66, 5.0, 0],
  [0.57, 80, 0.86, 3.6, 3], [0.66, 278, 0.60, 4.0, 2], [0.78, 101, 0.78, 6.0, 0], [0.87, 263, 0.62, 4.6, 1], [0.96, 76, 0.92, 7.0, 3], [1.06, 281, 0.66, 5.6, 2]];
BSPEC.forEach(s => mkBalloon(BCOL[s[4]]));
const finale = [mkBalloon(C.gold), mkBalloon(C.teal), mkBalloon(C.blue)];
finale.forEach(b => b.grp.traverse(o => { o.renderOrder = 10; }));   // 지구의 점·빛줄기보다 나중에 그려 그 앞에 뜬다   // 마지막에 수평선 위로 떠오르는 세 과제
const setTether = (b, len) => { const a = b.line.geometry.attributes.position; a.setY(1, -len / b.r); a.needsUpdate = true; };
function placeBalloons() {
  const turn = L.port ? 0 : -90, half = L.port ? 25 * DEG : Math.min(38 * DEG, Math.atan(Math.tan(25 * DEG) * ASP));
  const gcx = gate.grp.position.x;
  // 글자를 읽는 자리(카메라 위치, 글자 면의 z, 글자 한가운데 x, 비켜 둘 가로·세로 반폭)
  const READ = [[gcx, 0, L.d0, 0, gcx, gate.width / 2 + 2, 15], [gcx * 0.5, 0, L.d0 * 0.66, 0, gcx, gate.width / 2 + 2, 15], [0, 0, L.z1, L.zL, 0, (word.width + SHIFT) / 2 + 3, 16.5]];
  BSPEC.forEach((s, i) => {
    const b = balloons[i], a = (s[1] + turn) * DEG, rho = Math.tan(half * s[2]) * 62;
    b.r = s[3]; b.base.set(Math.cos(a) * rho, Math.sin(a) * rho + 1, lerp(L.d0 * 0.72, L.zL - 60, s[0]));
    for (let pass = 0; pass < 2; pass++) READ.forEach(q => {
      const dz = q[2] - b.base.z; if (dz < 6) return;
      const k = (q[2] - q[3]) / dz, px = q[0] + (b.base.x - q[0]) * k, py = q[1] + (b.base.y - q[1]) * k, pr = b.r * k + 1.5;
      if (Math.abs(px - q[4]) < q[5] + pr && Math.abs(py) < q[6] + pr) {
        if (L.port) b.base.y = q[1] + ((py >= 0 ? 1 : -1) * (q[6] + pr) - q[1]) / k; else b.base.x = q[0] + (q[4] + (px >= q[4] ? 1 : -1) * (q[5] + pr) - q[0]) / k;
      }
    });
    b.base.y = Math.max(FLOOR + b.r + 3, b.base.y); b.grp.scale.setScalar(b.r); setTether(b, 2.2 * b.r + 5);
  });
  const dx = 0.5 * L.hf * 33 * 0.6, rr = clamp(dx * 0.42, 1.5, 3.0);
  finale.forEach((b, k) => { b.r = rr; b.grp.scale.setScalar(rr); b.fx = (k - 1) * Math.min(8, dx); b.fz = k === 1 ? -4 : 3; b.fh = [7.0, 11.2, 8.0][k]; b.mat.uniforms.uWarm.value = 1; });
}


/* ══ 1막(0~30초) · 2026의 디프머: 램프 위에 뜬 엠블럼 구 → 숫자로 본 한 해 → 네 가지 성과 ══
   카메라는 줄곧 정면(−z)을 본 채 나아가므로 그림판과 글자가 기울지 않는다 */
const A1 = new THREE.Group(); scene.add(A1);
const texL = new THREE.TextureLoader(), pend = [];
const tex = (url, raw) => { let done; pend.push(new Promise(r => { done = r; })); const t = texL.load(url, done, undefined, done); t.colorSpace = raw ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
function numTex(str, color) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); let px = 158;
  x.font = `800 ${px}px Outfit, sans-serif`; const w = x.measureText(str).width; if (w > 196) px *= 196 / w;
  x.font = `800 ${px}px Outfit, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = color; x.fillText(str, 128, 138);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t;
}
function mkLabel(text, hW, o = {}) {
  const px = 60, font = `${o.w || 600} ${px}px ${o.f || "'IBM Plex Sans KR', sans-serif"}`, c = document.createElement('canvas'), x = c.getContext('2d');
  x.font = font; c.width = Math.ceil(x.measureText(text).width) + 20; c.height = 86;
  x.font = font; x.fillStyle = o.c || '#E8ECF4'; x.textBaseline = 'middle'; x.fillText(text, 10, 46);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(hW * c.width / c.height, hW), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: true })); m.renderOrder = 2; return m;
}
// 구 하나(매듭과 짧은 줄 포함) + 아래 이름표를 한 묶음으로
function orbNode(color, r, o = {}) {
  const node = new THREE.Group(), g = new THREE.Group(), mat = balMat(color, o.map || null, o.dec || 0);
  const b = new THREE.Mesh(balGeo, mat), k = new THREE.Mesh(knotGeo, mat); k.position.y = -1.08; g.add(b, k);
  if (o.string !== 0) { const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute([0, -1.2, 0, 0, -(o.string || 2.6), 0], 3)); g.add(new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0x8FA3C4, transparent: true, opacity: 0.5, fog: true }))); }
  g.scale.setScalar(r); node.add(g);
  let lab = null; if (o.label) { lab = mkLabel(o.label, o.lh || 2.5, o.lo); lab.position.set(0, -r - (o.ld || 2.4), 0.2); node.add(lab); }
  return { node, mat, r, lab, ball: o.map ? b : null, ph: Math.random() * 6.28, bob: o.bob === undefined ? 0.35 : o.bob };
}
function panelNode(url, w, h, name, lh = 2.3) {
  const node = new THREE.Group();
  const fr = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.5, h + 0.5), new THREE.MeshBasicMaterial({ color: 0x2A3D66, fog: true })); fr.position.z = -0.06;
  const im = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex(url), fog: true })); node.add(fr, im);
  let lab = null; if (name) { lab = mkLabel(name, lh); lab.position.set(0, -h / 2 - 1.7, 0.1); node.add(lab); }
  return { node, lab, ph: Math.random() * 6.28, bob: 0.22 };
}
const ST = [];            // 정거장: { g(묶음), items, tin(나타나는 때), stag }
let hero = null;
function buildAct1() {
  const INK = '#0B1322', IV = '#F7F4EC';
  { // 0. 램프 위에 떠 있는 엠블럼 구
    const g = new THREE.Group(); A1.add(g);
    const emb = orbNode(0x17335F, 10, { map: tex('assets/img/emblem-hero.webp', true), dec: 0.9, string: 0, bob: 0 }); g.add(emb.node);
    const dial = new THREE.Group(), spin = new THREE.Group(); dial.rotation.x = -0.42; dial.add(spin); g.add(dial);
    [C.gold, C.teal, C.blue, 0x7BD389, 0xFF7A6B].forEach((c, i) => { const span = Math.PI * 2 / 5 - 0.26, m = new THREE.Mesh(new THREE.TorusGeometry(14.4, 0.24, 10, 56, span), new THREE.MeshBasicMaterial({ color: c, fog: true })); m.rotation.z = i * Math.PI * 2 / 5; spin.add(m); });
    const lamp = new THREE.Group(); lamp.position.y = -24;
    lamp.add(new THREE.Mesh(new THREE.CylinderGeometry(7.4, 8.6, 1.5, 56), new THREE.MeshBasicMaterial({ color: 0x1A2A4A, fog: true })));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(6.5, 0.2, 8, 72), new THREE.MeshBasicMaterial({ color: 0xFFD98A, fog: false })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.8; lamp.add(rim);
    const gc = document.createElement('canvas'); gc.width = gc.height = 128; const gx = gc.getContext('2d'), gr = gx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,236,190,1)'); gr.addColorStop(0.5, 'rgba(240,180,80,.55)'); gr.addColorStop(1, 'rgba(224,150,59,0)'); gx.fillStyle = gr; gx.fillRect(0, 0, 128, 128);
    const glowT = new THREE.CanvasTexture(gc);
    const top = new THREE.Mesh(new THREE.CircleGeometry(6.4, 48), new THREE.MeshBasicMaterial({ map: glowT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); top.rotation.x = -Math.PI / 2; top.position.y = 0.82; lamp.add(top);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 5.4, 16, 56, 1, true), new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, uniforms: { uA: { value: 1 } },
      vertexShader: `varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = uv.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uA; varying float vY; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 1.4); float a = (1.0 - vY) * (1.0 - vY) * 0.34 * f * uA; gl_FragColor = vec4(vec3(1.0, 0.80, 0.42) * a, a); }` }));
    beam.position.y = 8.8; lamp.add(beam);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); halo.scale.set(34, 12, 1); halo.position.y = 0.5; lamp.add(halo);
    g.add(lamp);
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([0, -9, 0, 0, -23, 0], 3)); const str = new THREE.Line(sg, new THREE.LineBasicMaterial({ color: 0xC9D4E8, transparent: true, opacity: 0.55, fog: true })); g.add(str);
    hero = { g, emb, spin, beam, str };
  }
  const add = (items, tin, stag) => { const g = new THREE.Group(); A1.add(g); items.forEach(it => g.add(it.node)); ST.push({ g, items, tin, stag }); };
  // 1. 숫자로 본 2026
  add([['27', '회원 교사', C.gold, INK], ['23', '회원 학교', C.teal, IV], ['4', '수업 플랫폼', C.blue, IV], ['8', '창작 단계', 0xEDE8DC, INK], ['2', '도단위 공개수업', C.gold, INK], ['140', '사례집 쪽수', C.teal, IV]]
    .map(a => orbNode(a[2], 4.6, { map: numTex(a[0], a[3]), dec: 0.66, label: a[1], lh: 2.7 })), 9.7, 0.13);
  // 2. 받아 쓰는 AI에서 고쳐 쓰는 AI로
  add([orbNode(0xDAD6CC, 3.4, { label: '받아 쓰는 수업', lh: 2.4 }), panelNode('assets/img/book-front.webp', 11, 15.57), orbNode(C.teal, 5.4, { label: '고쳐 쓰는 수업', lh: 2.7, lo: { c: '#7FE0E0' } })], 15.0, 0.22);
  // 3. 교사가 지은 수업 플랫폼
  add([['musicalinus', '뮤지컬리너스'], ['musetech', '음악 산업 탐구'], ['azalea', '진달래꽃 감상'], ['step3', '실시간 악보']].map(a => panelNode(`assets/img/${a[0]}.webp`, 11, 8.03, a[1])), 20.1, 0.16);
  // 4. 연주가 악보가 되기까지, 여덟 단계
  add(['연결하기', '가사 쓰기', '선율 연주', '박 맞춤', '가사 붙이기', 'AI 편곡', '비교·수정', '악보 완성'].map((n, i) => orbNode([C.gold, C.teal, C.blue, 0xEDE8DC][i % 4], 2.7, { map: numTex('0' + (i + 1), i % 4 === 0 || i % 4 === 3 ? INK : IV), dec: 0.7, label: n, lh: 2.2, ld: 2.0, string: 2.0 })), 24.0, 0.11);
  // 5. 교실에서 지은 노래, 교실 밖으로
  add([['work1-1', '달빛이 품에 안은 노랫말'], ['work2-1', '판문열차'], ['work3-1', '맛있는 질서송'], ['work4-1', '나를 담은 노래']].map(a => panelNode(`assets/img/${a[0]}.webp`, 11, 8.03, a[1], 1.95)), 26.8, 0.14);
}
// 정거장마다 화면 비율에 맞춘 자리(세로 화면 / 가로 화면)
const POS = {
  p: [null,
    [[-7.5, 15.5, 0], [7.5, 13, -2], [-7.5, 0, -1], [7.5, -2.5, -3], [-7.5, -15.5, -2], [7.5, -18, -4]],
    [[-7.6, 15, -2], [3.2, 0.5, -5], [-5.4, -14.5, 0]],
    [[-7.6, 7.5, 0], [7.6, 4.5, -4], [-7.6, -6, -2], [7.6, -9, -6]],
    [[-6, 14, 0], [6, 11, -1], [-6, 4.6, -1], [6, 1.6, -2], [-6, -4.8, -2], [6, -7.8, -3], [-6, -14.2, -3], [6, -17.2, -4]],
    [[-7.6, 7.5, 0], [7.6, 4.5, -4], [-7.6, -6, -2], [7.6, -9, -6]]],
  l: [null,
    [[-15, 8, 0], [0, 7, -2], [15, 8, -1], [-15, -7.5, -2], [0, -8.5, -4], [15, -7.5, -3]],
    [[-14.5, 2.5, 0], [0, 0, -4], [14.5, -1, 0]],
    [[-7.6, 6.2, 0], [7.6, 5, -4], [-7.6, -6.3, -2], [7.6, -7.5, -6]],
    [[-15, 6.5, 0], [-5, 6.5, -1], [5, 6.5, -2], [15, 6.5, -3], [-15, -6.5, -1], [-5, -6.5, -2], [5, -6.5, -3], [15, -6.5, -4]],
    [[-7.6, 6.2, 0], [7.6, 5, -4], [-7.6, -6.3, -2], [7.6, -7.5, -6]]]
};
const SIZE = { p: [[32, 46, -4], [26, 48, -3.5], [28, 44, -2.5], [27, 30, -1.5], [22, 40, -2.5], [27, 30, -1.5]], l: [[34, 46, -4], [42, 28, -1], [42, 24, 0], [28, 24, -1], [42, 24, -1], [28, 24, -1]] };
const PASS = { p: [[17, 3], [0, 6], [-9.5, 2], [0, 0], [0, 0], [0, 0]], l: [[-19, 2], [-7.5, 0], [-8, 0], [0, 0], [-10, 0], [0, 0]] };
let A1Z = [];
function layoutAct1(port, hf, d0) {
  const k = port ? 'p' : 'l', sz = SIZE[k], D = sz.map(s => port ? Math.max(s[0] / (0.86 * hf), s[1] / (0.58 * 0.9326)) : Math.max(s[0] / (0.5 * hf), s[1] / (0.72 * 0.9326)));
  const z = []; z[5] = d0 + 16; for (let i = 4; i >= 0; i--) z[i] = z[i + 1] + D[i + 1] + (i ? 26 : 32);
  A1Z = z;
  const at = (i, f = 1) => port ? [0, sz[i][2] + 0.115 * 0.9326 * D[i], z[i] + D[i] * f] : [-0.22 * hf * D[i], sz[i][2] + 0.01 * D[i], z[i] + D[i] * f];
  hero.g.position.set(0, 0, z[0]);
  ST.forEach((st, i) => { st.g.position.set(0, 0, z[i + 1]); st.z = z[i + 1]; st.items.forEach((it, j) => { const q = POS[k][i + 1][j]; it.x = q[0]; it.y = q[1]; it.node.position.set(q[0], q[1], q[2]); }); });
  const P = PASS[k], T = [[4.8, 8.7, 9.75], [10.8, 14.3, 15.3], [16.2, 19.5, 20.4], [21.2, 23.3, 24.15], [25.0, 26.2, 26.95], [27.8, 29.5, 30.2]];
  const keys = [[0, 0, -19.5, z[0] + 27], [2.6, 0, -9, z[0] + D[0] * 0.62]];
  for (let i = 0; i < 6; i++) keys.push([T[i][0], ...at(i)], [T[i][1], ...at(i, i ? 0.95 : 0.93)], [T[i][2], P[i][0], P[i][1], z[i]]);
  return keys;
}
const popE = u => { u = clamp(u); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
function renderAct1(t) {
  A1.visible = t < 30.9; if (!A1.visible) return;
  const cz = cam.position.z;
  hero.g.visible = cz > A1Z[0] - 14;
  if (hero.g.visible) { const by = 2 + Math.sin(t * 0.8) * 0.4; hero.emb.node.position.y = by; hero.emb.node.updateMatrixWorld(); hero.emb.ball.lookAt(cam.position); hero.spin.rotation.z = t * 0.22; hero.spin.parent.position.y = by; const a = hero.str.geometry.attributes.position; a.setY(0, by - 10.8); a.needsUpdate = true; hero.beam.material.uniforms.uA.value = 0.9 + 0.1 * Math.sin(t * 2.3); }
  ST.forEach(st => { st.g.visible = t > st.tin - 0.05 && cz > st.z - 8; if (!st.g.visible) return; const la = ss(24, 44, cz - st.z);
    st.items.forEach((it, j) => { const u = (t - st.tin - j * st.stag) / 0.62; it.node.visible = u > 0; if (u <= 0) return; it.node.scale.setScalar(Math.max(0.001, popE(u))); it.node.position.y = it.y + Math.sin(t * 0.9 + it.ph) * it.bob; if (it.ball) { it.node.updateMatrixWorld(); it.ball.lookAt(cam.position); } if (it.lab) { it.lab.material.opacity = la; it.lab.visible = la > 0.01; } }); });
}

/* ── 화면 위 글자(늘 똑바로) ── */
const ov = $('#ov');
const mkEl = (cls, html) => { const e = document.createElement('div'); e.className = 'tx ' + cls; e.innerHTML = html; ov.appendChild(e); return e; };
const EL = {
  hero: mkEl('cap c-gold', '<p class="lb"><i></i>Glocal Frontier Music Research</p><h2>2026 디프머가<br><em>2027 지프머</em>로<br>거듭납니다</h2><p class="sb">지역에서 세계의 최전선으로</p>'),
  stat: mkEl('cap c-gold', '<p class="lb"><i></i>2026 · 숫자로 본 한 해</p><h2>스물일곱 명의 교사,<br>스물세 개의 학교</h2><p class="sb">한 해 동안 함께 지은 것들</p>'),
  s1: mkEl('cap c-teal', '<p class="lb"><i></i>01 · Cover story</p><h2>받아 쓰는 AI에서,<br><em>고쳐 쓰는 AI</em>로</h2><p class="sb">교사는 플랫폼을 짓고, 학생은 노래를 짓는다</p>'),
  s2: mkEl('cap c-blue', '<p class="lb"><i></i>02 · Platforms</p><h2>교사가 지은<br>수업 플랫폼</h2><p class="sb">가입도 설치도 없이, 주소와 QR로</p>'),
  s3: mkEl('cap c-gold', '<p class="lb"><i></i>03 · Live score</p><h2>연주가 악보가 되기까지,<br>여덟 단계</h2><p class="sb">건반을 누르면 그 음이 바로 악보에</p>'),
  s5: mkEl('cap c-teal', '<p class="lb"><i></i>05 · Student works</p><h2>교실에서 지은 노래,<br>교실 밖으로</h2><p class="sb">영상이 되고, 복도의 QR이 되고, 무대가 되었습니다</p>'),
  a1: mkEl('mono a1', 'PART 2 · 2027'),
  a2: mkEl('ko a2', '2027, <em>지프머</em>로 거듭납니다'),
  b1: mkEl('ko b1', '디프머가 <em>지프머로</em>'),
  b2a: mkEl('duo b2', '<i>Digital · 디지털</i><b>2026 디지털미래음악연구회</b>'),
  b2b: mkEl('duo b2 tl', '<i>Glocal · 글로컬</i><b>2027 글로컬선도음악연구회</b>'),
  local: mkEl('cap c-gold', '<p class="lb"><i></i>과제 1 · LOCAL</p><h2>지역 문화유산 기반<br>디지털·AI 음악 창작</h2><p class="sb">남도 민요 · 다도해의 소리 · 지역의 이야기</p>'),
  global: mkEl('cap c-teal', '<p class="lb"><i></i>과제 2 · GLOBAL</p><h2>세계와 소통하는<br>글로컬 음악 수업</h2><p class="sb">전남의 교실에서 세계의 교실로</p>'),
  front: mkEl('cap c-blue', '<p class="lb"><i></i>과제 3 · FRONTIER</p><h2>디지털 선도 모델<br>보급과 현장 나눔</h2><p class="sb">연수 · 사례집 · 찾아가는 컨설팅</p>'),
  f0: mkEl('bl', 'LOCAL'), f1: mkEl('bl', 'GLOBAL'), f2: mkEl('bl', 'FRONTIER'),
  l1: mkEl('low', '전남 동부 · 23개 학교'), l2: mkEl('low', '142개국 · 런던 · 브레멘 · 실리콘밸리 · 앨라배마'), l3: mkEl('low', '지역에서 세계의 최전선으로')
};
const veil = $('#veil'), scrim = $('#scrim');

/* ── 화면 비율에 맞춘 배치와 카메라 길 ── */
let L = {}, camPos, lookPos, flowF;
const v3 = new THREE.Vector3(), v3b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
function layout() {
  W = innerWidth; H = innerHeight; DPR = Math.min(devicePixelRatio || 1, 2); ASP = W / H;
  renderer.setPixelRatio(DPR); renderer.setSize(W, H, false); cam.aspect = ASP; cam.updateProjectionMatrix();
  FOC = H / (2 * Math.tan(25 * DEG));
  const port = ASP < 1, hf = 0.9326 * ASP;
  const d0 = gate.width / ((port ? 0.84 : 0.5) * hf), d1 = (word.width + SHIFT) / ((port ? 0.82 : 0.46) * hf);
  const zL = -(d1 + 36), z1 = zL + d1;
  word.grp.position.set(0, 0, zL);
  const gx = GPASS.x, gy = GPASS.y, zg = zL - 190;
  globe.position.set(gx, gy, zg); uG.uC.value.copy(globe.position);
  const alt = clamp(0.4 / (0.13 * 0.9326 * Math.min(1, ASP)), 3.2, 8.5);                    // 전남의 불빛이 화면의 13%쯤 되게
  const vh = d => 0.9326 * d;                                                               // 그 거리에서 화면 세로에 들어오는 길이
  const PL = [gx, gy + vh(alt) * 0.1, zg + R + alt];
  const mf = Math.min(50 * DEG, 2 * Math.atan(Math.tan(25 * DEG) * ASP)), dG = R / Math.sin(0.5 * (port ? 0.9 : 0.66) * mf);
  const gd = ll(46, 96, 1).applyAxisAngle(new THREE.Vector3(1, 0, 0), LAT0 * DEG), gd2 = ll(50, 88, 1).applyAxisAngle(new THREE.Vector3(1, 0, 0), LAT0 * DEG);
  const PG = [gx + gd.x * dG, gy + gd.y * dG, zg + gd.z * dG], PG2 = [gx + gd2.x * dG * 0.98, gy + gd2.y * dG * 0.98, zg + gd2.z * dG * 0.98];
  const PF = [gx, gy + R + 5, zg + 50], PF2 = [gx, gy + R + 5.6, zg + 42];
  const gcx = gate.grp.position.x;
  camPos = path3([...layoutAct1(port, hf, d0), [31.9, gcx * 0.5, 0, d0 * 0.66], [32.75, 0, 0, 0], [33.55, 0, 0, z1], [36.95, 0, 0, z1], [37.6, gx, gy, zL], [38.6, ...PL], [40.15, ...PL], [41.4, ...PG], [42.5, ...PG2], [43.95, ...PF], [46.2, ...PF2]]);
  // 바라보는 곳: 글자 구간은 늘 정면(−z), 지구에 닿으면 전남 → 지구 한가운데 → 수평선 너머
  const JN = [gx, gy + vh(alt) * 0.16, zg + R], GC = [gx, gy + vh(dG) * 0.09, zg], HZ = [gx, gy + R + 1.5, zg - 120];
  lookPos = path3([[37.6, gx, gy, zg + R], [38.6, ...JN], [40.15, ...JN], [41.4, ...GC], [42.5, ...GC], [43.95, ...HZ], [46.2, HZ[0], HZ[1] + 1.5, HZ[2]]]);
  flowF = pchip([33.4, 34.1, 36.4, 37.0], [0, 9, 62, 70]);
  L = { d0, d1, zL, z1, gx, gy, zg, alt, dG, port, hf };
  placeBalloons();
  sun.scale.setScalar(port ? 380 : 560);
  [stars.material.uniforms.uPx, morph.material.uniforms.uPx, uG.uPx].forEach(u => u.value = FOC * DPR);
}

const put = (el, x, y, s, o) => { el.style.opacity = o.toFixed(3); el.style.visibility = o < 0.004 ? 'hidden' : 'visible'; if (o >= 0.004) el.style.transform = `translate(-50%,-50%) translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${s.toFixed(4)})`; };
function anchor(el, wx, wy, wz, dRef, o, sMax = 1.4) {
  v3.set(wx, wy, wz); const d = cam.position.z - wz; if (d < 1) { put(el, 0, 0, 1, 0); return; }
  v3.project(cam); put(el, (v3.x * 0.5 + 0.5) * W, (-v3.y * 0.5 + 0.5) * H, Math.min(sMax, dRef / d), o);
}
function caption(el, t, tin, tout) {
  const kids = el.children; let any = 0;
  for (let i = 0; i < kids.length; i++) { const e = eOut((t - tin - i * 0.11) / 0.55), x = 1 - ss(tout - 0.32, tout, t), o = e * x; any = Math.max(any, o); kids[i].style.opacity = o.toFixed(3); kids[i].style.transform = e >= 1 ? 'none' : `translate3d(0,${((1 - e) * 16).toFixed(2)}px,0)`; }
  el.style.opacity = 1; el.style.visibility = any < 0.004 ? 'hidden' : 'visible';
}
function low(el, t, tin, tout) { const o = ss(tin, tin + 0.5, t) * (1 - ss(tout - 0.3, tout, t)); el.style.opacity = o.toFixed(3); el.style.visibility = o < 0.004 ? 'hidden' : 'visible'; }

/* ── 한 장면 그리기 ── */
function render(t) {
  t = clamp(t, T0, T1);
  camPos(t, cam.position);
  const w = ss(37.62, 38.35, t);                                 // 0 = 정면, 1 = 지구를 봄
  lookPos(t, v3b); v3.set(cam.position.x, cam.position.y, cam.position.z - 200).lerp(v3b, w);
  cam.up.copy(up); cam.lookAt(v3); cam.updateMatrixWorld();

  renderAct1(t);
  // 별과 격자
  const flow = flowF(t);
  stars.material.uniforms.uCam.value.copy(cam.position); stars.material.uniforms.uOff.value.set(0, 0, flow / BOX.z);
  stars.material.uniforms.uA.value = lerp(1, 0.42, ss(37.8, 38.8, t));
  grid.position.x = Math.round(cam.position.x / GS) * GS; grid.position.z = Math.floor((cam.position.z - flow) / GS) * GS + flow;
  grid.material.opacity = 0.55 * (1 - ss(37.2, 38.0, t)); grid.visible = grid.material.opacity > 0.01;

  // 2027 관문
  gate.grp.visible = cam.position.z > -3 && t > 29.5;
  { const o = ss(29.6, 30.5, t); gate.letters.forEach(l => { l.material[0].opacity = l.material[1].opacity = o; }); }
  { const k = ss(L.d0 * 0.5, L.d0 * 0.1, cam.position.z); gate.letters.forEach(l => l.material[0].color.lerpColors(IVORY, SLATE, k)); }
  // DFMR → GFMR
  const m = ss(34.55, 36.0, t), sh = ss(34.9, 35.8, t) * SHIFT;
  word.grp.visible = cam.position.z > L.zL - 3 && t > 31.4;
  if (word.grp.visible) {
    const fin = ss(32.3, 33.3, t);
    word.letters.forEach((l, i) => { if (i) l.position.x = l.userData.x - SHIFT / 2 + sh; else l.position.x = l.userData.x - SHIFT / 2; l.material[0].opacity = l.material[1].opacity = fin * (i ? 1 : 1 - ss(0.02, 0.3, m)); l.visible = l.material[0].opacity > 0.01; });
    gLet.material[0].opacity = gLet.material[1].opacity = ss(0.72, 1, m); gLet.visible = m > 0.7; gLet.material[0].color.lerpColors(TEAL, TEALD, ss(37.05, 37.5, t));
    morph.material.uniforms.uM.value = m; morph.material.uniforms.uXa.value = dLet.userData.x - SHIFT / 2; morph.material.uniforms.uXb.value = gLet.userData.x; morph.visible = m > 0 && m < 1;
  }

  // 지구본
  const ga = ss(37.25, 38.0, t); globe.visible = ga > 0.001;
  if (globe.visible) {
    uG.uA.value = ga; uG.uT.value = t;
    if (coast) coast.material.opacity = ga * lerp(0.75, 0.42, ss(40.2, 41.4, t));
    rings.forEach((r, i) => { const u = ((t - 38.35 - i * 0.62) / 1.9); const k = u - Math.floor(u); const on = t > 38.35 + i * 0.62 && t < 41.0 ? 1 : 0; r.scale.setScalar(0.15 + k * 2.3); r.material.opacity = on * 0.75 * (1 - k) * (1 - k) * (1 - ss(40.3, 41.0, t)); r.visible = r.material.opacity > 0.01; });
    arcs.forEach(a => { const u = clamp((t - a.userData.t0) / a.userData.dur); a.geometry.setDrawRange(0, Math.floor(eOut(u) * a.userData.n / 30) * 30); a.material.opacity = u > 0 ? 0.9 * (1 - 0.35 * ss(43.0, 44.5, t)) : 0; a.visible = u > 0; });
    // 떠오르는 빛: 수평선 뒤에서 위로
    const sr = ss(42.9, 45.6, t); sun.material.opacity = ss(42.8, 43.6, t);
    sun.position.set(L.gx, L.gy + R + lerp(-62, -37, sr), L.zg - 520); uG.uSun.value.copy(sun.position).sub(globe.position); uG.uSunA.value = ss(43.0, 44.6, t);
  } else sun.material.opacity = 0;

  // 떠 있는 구
  const voidA = ss(29.5, 30.6, t) * (1 - ss(37.9, 38.5, t));
  for (let i = 0; i < BSPEC.length; i++) { const b = balloons[i]; b.grp.visible = voidA > 0.01; if (!b.grp.visible) continue;
    b.grp.position.set(b.base.x + Math.sin(t * 0.55 + b.ph * 2.0) * 0.5, b.base.y + Math.sin(t * 0.8 + b.ph) * 0.7, b.base.z); b.grp.rotation.y = t * 0.12 + b.ph; b.mat.uniforms.uA.value = voidA; b.line.material.opacity = 0.5 * voidA; }
  finale.forEach((b, k) => { const u = eOut((t - 44.0 - k * 0.2) / 1.5); b.grp.visible = t > 44.0 + k * 0.2; if (!b.grp.visible) return;
    const x = L.gx + b.fx + (L.port ? 0 : 0.14 * L.hf * 36), z = L.zg + 8 + b.fz, ys = L.gy + Math.sqrt(Math.max(0, R * R - (x - L.gx) * (x - L.gx) - (8 + b.fz) * (8 + b.fz)));
    b.grp.position.set(x + Math.sin(t * 0.6 + k * 2.1) * 0.25, L.gy + R + lerp(-5, b.fh, u) + Math.sin(t * 0.9 + k * 1.7) * 0.22, z); b.grp.rotation.y = t * 0.15 + k;
    b.mat.uniforms.uA.value = ss(0, 0.25, u); b.line.material.opacity = 0.55 * ss(0.1, 0.5, u); b.line.material.fog = false; setTether(b, b.grp.position.y - ys); });

  renderer.render(scene, cam);

  // 글자
  const dz = cam.position.z, gcx = gate.grp.position.x + 0;      // 관문 글자의 한가운데 x
  const oa = ss(30.5, 31.1, t) * (1 - ss(L.d0 * 0.6, L.d0 * 0.42, dz) * 1) * (dz > L.d0 * 0.42 ? 1 : 0);
  anchor(EL.a1, gcx, 10.6, 0, L.d0 * 0.66, oa); anchor(EL.a2, gcx, -11.2, 0, L.d0 * 0.66, oa);
  const ob = ss(32.9, 33.6, t) * (1 - ss(36.95, 37.2, t));
  anchor(EL.b1, 0, 10.4, L.zL, L.d1, ob, 1);
  anchor(EL.b2a, 0, -10.2, L.zL, L.d1, ob * (1 - ss(34.7, 35.3, t)), 1); anchor(EL.b2b, 0, -10.2, L.zL, L.d1, ob * ss(35.5, 36.1, t), 1);
  caption(EL.hero, t, 3.9, 9.35); caption(EL.stat, t, 9.9, 14.75); caption(EL.s1, t, 15.2, 19.85); caption(EL.s2, t, 20.3, 23.75); caption(EL.s3, t, 24.15, 26.55); caption(EL.s5, t, 26.95, 30.0);
  caption(EL.local, t, 38.15, 40.25); caption(EL.global, t, 40.45, 42.6); caption(EL.front, t, 42.85, 45.75);
  finale.forEach((b, k) => { const el = EL['f' + k], o = b.grp.visible ? ss(44.7 + k * 0.2, 45.2 + k * 0.2, t) * (1 - ss(45.5, 45.8, t)) : 0;
    v3.copy(b.grp.position); v3.y -= b.r + 1.5; v3.project(cam); put(el, (v3.x * 0.5 + 0.5) * W, (-v3.y * 0.5 + 0.5) * H, 1, o); });
  low(EL.l1, t, 38.75, 40.2); low(EL.l2, t, 41.0, 42.55); low(EL.l3, t, 43.7, 45.75);
  scrim.style.opacity = Math.max(ss(3.6, 4.6, t) * (1 - ss(29.8, 30.5, t)), ss(38.0, 38.6, t)).toFixed(3);
  veil.style.opacity = (1 - ss(T0, T0 + 0.9, t) + ss(T1 - 0.75, T1 - 0.1, t)).toFixed(3);
}

/* ── 시작 ── */
const startEl = $('#start'), btn = $('#go'), endEl = $('#end');
let audio = null, raf = 0, playing = false, p0 = 0, a0 = 0;
function tick() {
  if (!playing) return;
  let t = a0 + (performance.now() - p0) / 1000;
  if (audio && !audio.paused && Math.abs(audio.currentTime - t) > 0.12) { a0 = audio.currentTime; p0 = performance.now(); t = a0; }
  if (audio) { const v = ss(T0, T0 + 0.5, t) * (1 - ss(T1 - 1.5, T1 - 0.15, t)); audio.volume = clamp(v); }
  if (t >= T1) { stop(); return; }
  render(t); raf = requestAnimationFrame(tick);
}
function stop() { playing = false; cancelAnimationFrame(raf); if (audio) audio.pause(); render(T1); endEl.hidden = false; }
function begin() {
  startEl.hidden = true; endEl.hidden = true; render(T0);
  const go = () => { if (playing) return; playing = true; a0 = audio && !audio.paused ? audio.currentTime : T0; p0 = performance.now(); tick(); };
  try {
    audio = audio || new Audio('audio/gfmr-intro-signature.mp3?v=3'); audio.preload = 'auto'; audio.volume = 0;
    const seekPlay = () => { try { audio.currentTime = T0; } catch (e) {} const p = audio.play(); if (p && p.then) p.then(() => { }, () => go()); };
    audio.addEventListener('playing', go, { once: true });
    if (audio.readyState >= 1) seekPlay(); else { audio.addEventListener('loadedmetadata', seekPlay, { once: true }); audio.load(); }
    setTimeout(go, 2500);                                         // 소리가 막혀도 그림은 흐르게
  } catch (e) { go(); }
}
addEventListener('resize', () => { layout(); if (!playing) render(window.__t || T0); });
const waitFonts = () => Promise.race([Promise.all([
  document.fonts.load("600 60px 'IBM Plex Sans KR'", '회원교사학교수업플랫폼창작단계도단위공개사례집쪽받아쓰는고쳐뮤지컬리너스음악산업탐구진달래꽃감상실시간악보연결하기가사쓰기선율주박맞춤붙이AI편곡비교·정완성달빛이품에안은노랫말판문열차맛있는질서송나를담래'),
  document.fonts.load('800 60px Outfit', '0123456789')]), new Promise(r => setTimeout(r, 3500))]).catch(() => { });
Promise.all([fetch('assets/geo/globe.json?v=3').then(r => r.json()), waitFonts()]).then(([D]) => {
  buildGlobe(D); buildAct1(); layout();
  const q = new URLSearchParams(location.search).get('t');
  const api = { render: t => { window.__t = t; layout(); render(t); }, T0, T1, ready: false, frame: t => { window.__t = t; render(t); }, state: () => ({ playing, t: audio ? audio.currentTime : -1, paused: audio ? audio.paused : null, veil: veil.style.opacity }), info: () => ({ cam: cam.position.toArray(), L, A1Z }) };
  window.cine = api;
  if (q) { startEl.hidden = true; window.__t = +q; render(+q); } else { render(6.5); veil.style.opacity = 0.5; }
  Promise.race([Promise.all(pend), new Promise(r => setTimeout(r, 8000))]).then(() => { api.ready = true; if (!playing) render(window.__t || 6.5); if (!q && !playing) veil.style.opacity = 0.5; });
  btn.disabled = false; btn.addEventListener('click', begin); $('#again').addEventListener('click', begin);
});
