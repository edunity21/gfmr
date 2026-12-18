/* 첫 화면 엠블럼 행성 — 원테이크 영상 첫 장면의 입체 로고를 그대로 옮겼다.
   아이보리 행성에 색 엠블럼, 실제 로고처럼 엇갈린 나비 모양 띠 둘(청록 실선·옅은 청록 점선), 금색 달 둘과 청록 달 하나.
   3D 라이브러리 없이 WebGL만 쓴다(가볍게). WebGL이 안 되면 원래 그림이 그대로 보인다.
   움직임 끄기(MOTION OFF)에서는 멈춘 한 장만 그린다. */
(() => {
  const html = document.documentElement;
  const dial = document.querySelector('.hero .dial'), img = dial && dial.querySelector('.emb img');
  const fail = () => { html.classList.remove('h3d', 'h3d-ok'); };
  if (!img) return fail();
  const M = html.classList.contains('m');
  const cv = document.createElement('canvas'); cv.className = 'emb3d'; cv.setAttribute('aria-hidden', 'true');
  let gl = null;
  try { gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, depth: true, powerPreference: 'low-power' }); } catch (e) { gl = null; }
  if (!gl) return fail();

  /* ── 작은 행렬 도구(열 우선) ── */
  const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; };
  const I = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const T = (x, y, z) => { const m = I(); m[12] = x; m[13] = y; m[14] = z; return m; };
  const S = s => { const m = I(); m[0] = m[5] = m[10] = s; return m; };
  const RX = a => { const c = Math.cos(a), s = Math.sin(a), m = I(); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; };
  const RY = a => { const c = Math.cos(a), s = Math.sin(a), m = I(); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; };
  const RZ = a => { const c = Math.cos(a), s = Math.sin(a), m = I(); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; };
  const N3 = m => new Float32Array([m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]]);
  const persp = (fov, near, far) => { const f = 1 / Math.tan(fov / 2), m = new Float32Array(16); m[0] = f; m[5] = f; m[10] = (far + near) / (near - far); m[11] = -1; m[14] = 2 * far * near / (near - far); return m; };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ss = (a, b, v) => { const x = clamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };
  const eOut = x => 1 - Math.pow(1 - clamp(x), 3);
  const DEG = Math.PI / 180;
  const lin = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });   // 영상과 같은 달 색(선형값)
  const srgb = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];

  /* ── 도형(영상에서 쓴 것과 같은 방식으로 만든다) ── */
  function sphere(r, ws, hs) {
    const p = [], idx = [], g = [];
    for (let iy = 0; iy <= hs; iy++) { const v = iy / hs, row = [];
      for (let ix = 0; ix <= ws; ix++) { const u = ix / ws; p.push(-r * Math.cos(u * 2 * Math.PI) * Math.sin(v * Math.PI), r * Math.cos(v * Math.PI), r * Math.sin(u * 2 * Math.PI) * Math.sin(v * Math.PI)); row.push(p.length / 3 - 1); }
      g.push(row); }
    for (let iy = 0; iy < hs; iy++) for (let ix = 0; ix < ws; ix++) { const a = g[iy][ix + 1], b = g[iy][ix], c = g[iy + 1][ix], d = g[iy + 1][ix + 1]; if (iy !== 0) idx.push(a, b, d); if (iy !== hs - 1) idx.push(b, c, d); }
    const n = []; for (let i = 0; i < p.length; i += 3) { const l = Math.hypot(p[i], p[i + 1], p[i + 2]) || 1; n.push(p[i] / l, p[i + 1] / l, p[i + 2] / l); }
    return { p, n, idx };
  }
  function torus(R, tube, rs, ts, arc, off, out) {      // 띠 한 조각(arc 만큼, off 만큼 돌려서) — 여러 조각을 한 도형에 모은다
    const o = out || { p: [], n: [], idx: [] }, base = o.p.length / 3;
    for (let j = 0; j <= rs; j++) for (let i = 0; i <= ts; i++) {
      const u = off + i / ts * arc, v = j / rs * 2 * Math.PI, cx = R * Math.cos(u), cy = R * Math.sin(u);
      const x = (R + tube * Math.cos(v)) * Math.cos(u), y = (R + tube * Math.cos(v)) * Math.sin(u), z = tube * Math.sin(v);
      o.p.push(x, y, z); const l = Math.hypot(x - cx, y - cy, z) || 1; o.n.push((x - cx) / l, (y - cy) / l, z / l);
    }
    for (let j = 1; j <= rs; j++) for (let i = 1; i <= ts; i++) { const a = base + (ts + 1) * j + i - 1, b = base + (ts + 1) * (j - 1) + i - 1, c = base + (ts + 1) * (j - 1) + i, d = base + (ts + 1) * j + i; o.idx.push(a, b, d, b, c, d); }
    return o;
  }
  const mesh = g => { const pb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.p), gl.STATIC_DRAW);
    const nb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.n), gl.STATIC_DRAW);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(g.idx), gl.STATIC_DRAW);
    return { pb, nb, ib, n: g.idx.length }; };

  /* ── 그리는 법(영상의 셰이더를 그대로) ── */
  const PREC = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  const VS_LIT = `attribute vec3 position; attribute vec3 normal; uniform mat4 uMV, uP; uniform mat3 uN;
    varying vec3 vN; varying vec3 vV; varying vec3 vP; varying vec3 vTx; varying vec3 vTy;
    void main(){ vec4 mv = uMV * vec4(position, 1.0); vN = normalize(uN * normal); vV = normalize(-mv.xyz); vP = position;
      vTx = normalize(uN * vec3(1.0, 0.0, 0.0)); vTy = normalize(uN * vec3(0.0, 1.0, 0.0)); gl_Position = uP * mv; }`;
  const FS_PLANET = PREC + `uniform sampler2D uMap; uniform float uSpan; varying vec3 vN; varying vec3 vV; varying vec3 vP; varying vec3 vTx; varying vec3 vTy;
    void main(){ vec3 P = normalize(vP), N = normalize(vN), V = normalize(vV), Ld = normalize(vec3(-0.60, 0.52, 0.61));
      float th = acos(clamp(P.z, -1.0, 1.0)), lat = asin(clamp(P.y, -1.0, 1.0)), lon = atan(P.x, P.z), st = 0.3927;
      vec2 dir = length(P.xy) > 1e-5 ? normalize(P.xy) : vec2(0.0); vec2 uv = dir * th / uSpan * 0.5 + 0.5; vec4 d = vec4(0.0);
      if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) { d = texture2D(uMap, vec2(uv.x, 1.0 - uv.y));
        float e = 0.0016; vec2 g = vec2(texture2D(uMap, vec2(uv.x + e, 1.0 - uv.y)).a - texture2D(uMap, vec2(uv.x - e, 1.0 - uv.y)).a, texture2D(uMap, vec2(uv.x, 1.0 - uv.y - e)).a - texture2D(uMap, vec2(uv.x, 1.0 - uv.y + e)).a);
        N = normalize(N - 0.30 * (g.x * normalize(vTx) + g.y * normalize(vTy))); }
      float ndv = max(dot(normalize(vN), V), 0.0), l = dot(N, Ld), dif = smoothstep(-0.16, 0.78, l);
      vec3 paper = mix(vec3(0.085, 0.115, 0.215), vec3(0.985, 0.972, 0.940), dif) * (0.80 + 0.20 * sqrt(ndv));
      float gl = max(1.0 - smoothstep(0.0, 0.020, abs(fract(lat / st + 0.5) - 0.5) * st), (1.0 - smoothstep(0.0, 0.020, abs(fract(lon / st + 0.5) - 0.5) * st * cos(lat))) * step(abs(lat), 1.45));
      paper = mix(paper, paper * vec3(0.60, 0.72, 0.84), gl * 0.55 * smoothstep(uSpan * 0.92, uSpan * 0.99, th));
      vec3 base = mix(paper, d.rgb * mix(0.26, 1.0, dif) * (0.86 + 0.14 * sqrt(ndv)), d.a);
      vec3 Hh = normalize(Ld + V); float sp = pow(max(dot(N, Hh), 0.0), 70.0) * 0.38 + pow(max(dot(N, Hh), 0.0), 9.0) * 0.07;
      float rim = pow(1.0 - ndv, 3.0);
      gl_FragColor = vec4(base + vec3(1.0, 0.99, 0.96) * sp * dif + vec3(0.16, 0.60, 0.70) * rim * (0.55 - 0.40 * dif), 1.0); }`;
  const FS_AIR = PREC + `uniform float uA; varying vec3 vN;
    void main(){ vec3 n = normalize(vN); float i = pow(clamp(-n.z / 0.52, 0.0, 1.0), 2.4), lt = smoothstep(-0.75, 0.65, dot(normalize(n.xy + vec2(1e-5)), normalize(vec2(-0.60, 0.52))));
      vec3 c = vec3(0.30, 0.66, 0.74) * i * (0.16 + 0.62 * lt) * uA; gl_FragColor = vec4(c, max(max(c.r, c.g), c.b)); }`;
  const FS_MOON = PREC + `uniform vec3 uCol; uniform float uA; varying vec3 vN; varying vec3 vV; varying vec3 vP;
    void main(){ vec3 N = normalize(vN), V = normalize(vV), Ld = normalize(vec3(-0.5, 0.78, 0.42));
      float dif = dot(N, Ld) * 0.5 + 0.5; dif *= dif; float rim = pow(1.0 - max(dot(N, V), 0.0), 2.4); float sp = pow(max(dot(N, normalize(Ld + V)), 0.0), 46.0);
      float seam = 1.0 - 0.10 * smoothstep(0.965, 1.0, abs(sin(atan(vP.z, vP.x) * 6.0))) * smoothstep(1.0, 0.75, abs(vP.y));
      vec3 col = uCol * (0.20 + 0.95 * dif) * seam + vec3(0.40, 0.66, 0.95) * rim * 0.34 + vec3(1.0) * sp * 0.5; gl_FragColor = vec4(col * uA, uA); }`;
  const VS_FLAT = `attribute vec3 position; uniform mat4 uMV, uP; void main(){ gl_Position = uP * uMV * vec4(position, 1.0); }`;
  const FS_FLAT = PREC + `uniform vec3 uC; uniform float uA; void main(){ gl_FragColor = vec4(uC * uA, uA); }`;
  const prog = (vs, fs) => {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, PREC + vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'position'); gl.bindAttribLocation(p, 1, 'normal'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; ['uMV', 'uP', 'uN', 'uMap', 'uSpan', 'uA', 'uCol', 'uC'].forEach(k => { u[k] = gl.getUniformLocation(p, k); }); return { p, u };
  };

  let P, G, tex = null;
  try {
    P = { planet: prog(VS_LIT, FS_PLANET), air: prog(VS_LIT, FS_AIR), moon: prog(VS_LIT, FS_MOON), flat: prog(VS_FLAT, FS_FLAT) };
    const dash = { p: [], n: [], idx: [] }; for (let i = 0; i < 38; i++) torus(15.6, 0.085, 8, 8, Math.PI * 2 / 38 * 0.56, i * Math.PI * 2 / 38, dash);
    G = { ball: mesh(sphere(10, 128, 96)), air: mesh(sphere(11.7, 64, 48)), moon: mesh(sphere(0.66, 24, 16)), ring: mesh(torus(15.0, 0.11, 8, 160, Math.PI * 2, 0)), dash: mesh(dash) };
  } catch (e) { return fail(); }

  /* 띠 둘: 실제 로고처럼 엇갈려 나비 모양(청록 실선은 오른쪽 위로, 옅은 청록 점선은 오른쪽 아래로 기운다). 금색 달 둘은 실선의 양 끝, 청록 달은 점선 위 */
  const ORB = [{ g: G.ring, col: srgb(0x2FB3B3), a: 0.92, tilt: mul(RZ(16 * DEG), RX(71 * DEG)), r: 15.0, sp: 0.40, ph: 0.0, moons: [[lin(0xE0A93B), 0], [lin(0xE0A93B), Math.PI]] },
    { g: G.dash, col: srgb(0x6FD0D0), a: 0.88, tilt: mul(RZ(-28 * DEG), RX(-73 * DEG)), r: 15.6, sp: -0.30, ph: 2.2, moons: [[lin(0x2FB3B3), 0]] }];

  /* ── 화면 맞추기: 캔버스는 다이얼보다 조금 넓게(띠가 잘리지 않게), 행성은 지금 엠블럼과 비슷한 크기 ── */
  const FOV = 22 * DEG, HALF = 18.6, DIST = HALF / Math.tan(FOV / 2);
  const PROJ = persp(FOV, DIST - 40, DIST + 40), VIEW = T(0, 0, -DIST);
  let W = 0;
  const size = () => { const css = dial.clientWidth * 1.16, dpr = Math.min(2, Math.max(1, devicePixelRatio || 1)), w = Math.round(css * dpr); if (w > 0 && w !== W) { W = w; cv.width = cv.height = w; } };

  const use = (pr, g, mv, extra) => {
    gl.useProgram(pr.p); gl.uniformMatrix4fv(pr.u.uMV, false, mv); gl.uniformMatrix4fv(pr.u.uP, false, PROJ); if (pr.u.uN) gl.uniformMatrix3fv(pr.u.uN, false, N3(mv));
    if (extra) extra(pr.u);
    gl.bindBuffer(gl.ARRAY_BUFFER, g.pb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    if (pr !== P.flat) { gl.bindBuffer(gl.ARRAY_BUFFER, g.nb); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0); } else gl.disableVertexAttribArray(1);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.ib); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0);
  };

  /* t: 3D가 나타난 뒤 흐른 시간(초). 움직임 켜기면 앞면을 보인 채 작게 시작해 커지며 나타나고, 띠와 달이 이어서 나온다. 그 뒤로는 천천히 숨 쉬듯 움직인다 */
  const draw = t => {
    size(); gl.viewport(0, 0, W, W); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const intro = M ? t : 99, sc = M ? 0.72 + 0.28 * eOut(intro / 1.4) : 1, ringA = M ? ss(0.6, 1.9, intro) : 1;
    const yaw = M ? 0.16 * Math.sin(0.5 * (intro - 2.4)) * ss(2.0, 4.0, intro) : 0, pitch = M ? 0.05 * Math.sin(intro * 0.37) : 0;
    const grp = mul(VIEW, mul(T(0, M ? Math.sin(intro * 0.55) * 0.22 : 0, 0), S(sc)));
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    use(P.planet, G.ball, mul(grp, mul(RX(pitch), RY(yaw))), u => { gl.uniform1i(u.uMap, 0); gl.uniform1f(u.uSpan, 1.15); });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    ORB.forEach(o => { const tm = mul(grp, o.tilt);
      o.moons.forEach(m => { const a = (M ? intro : 6.0) * o.sp + o.ph + m[1]; use(P.moon, G.moon, mul(tm, T(Math.cos(a) * o.r, Math.sin(a) * o.r, 0)), u => { gl.uniform3fv(u.uCol, m[0]); gl.uniform1f(u.uA, ringA); }); });
      if (ringA > 0.002) use(P.flat, o.g, tm, u => { gl.uniform3fv(u.uC, o.col); gl.uniform1f(u.uA, o.a * ringA); }); });
    gl.depthMask(false); gl.cullFace(gl.FRONT); use(P.air, G.air, grp, u => gl.uniform1f(u.uA, 1)); gl.depthMask(true); gl.cullFace(gl.BACK);
    cv.style.opacity = M ? ss(0, 0.6, intro).toFixed(3) : '1';
  };

  /* ── 엠블럼 그림을 2의 거듭제곱 크기로 옮겨 밉맵을 만든다(돌 때 글자가 자글거리지 않게) ── */
  let t0 = 0, raf = 0, vis = true, held = null;
  const loop = now => { raf = 0; if (held != null || !vis || document.hidden) return; draw((now - t0) / 1000); if (M) raf = requestAnimationFrame(loop); };
  const kick = () => { if (!raf && M && held == null && vis && !document.hidden && t0) raf = requestAnimationFrame(loop); };
  const im = new Image(); im.decoding = 'async';
  const giveUp = setTimeout(() => { if (!tex) fail(); }, 6000);
  im.onerror = () => { clearTimeout(giveUp); fail(); };
  im.onload = () => {
    clearTimeout(giveUp);
    try {
      const c = document.createElement('canvas'); c.width = c.height = 1024; c.getContext('2d').drawImage(im, 0, 0, 1024, 1024);
      tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    } catch (e) { return fail(); }
    cv.style.opacity = '0'; dial.appendChild(cv); html.classList.add('h3d-ok');
    t0 = performance.now(); draw(0); kick();
  };
  im.src = 'assets/img/emblem.webp?v=4';

  /* 화면 밖이거나 다른 탭이면 쉰다 */
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { vis = es[0].isIntersecting; kick(); }).observe(dial);
  document.addEventListener('visibilitychange', kick);
  addEventListener('resize', () => { if (tex && (!M || held != null)) draw(held != null ? held : 0); });
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (raf) cancelAnimationFrame(raf); raf = 0; cv.remove(); fail(); });

  /* 점검용: 시계를 멈추고 원하는 때를 그린다(hold(t)), 다시 돌린다(hold(null)) */
  window.GFMRhero3d = { hold: t => { held = t; if (t == null) { t0 = performance.now(); kick(); } else if (tex) draw(t); }, ready: () => !!tex };
})();
