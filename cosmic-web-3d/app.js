/* ============================================================
   宇宙网 · 十亿光年
   A dependency-free WebGL map of the local cosmic web.
   Supercluster anchors are real catalogue positions; the
   point cloud is a schematic density-field reconstruction.
   ============================================================ */
(() => {
  'use strict';

  const DATA = window.COSMIC_DATA;
  if (!DATA) {
    document.body.innerHTML = '<div class="webgl-error">数据文件 data.js 未载入。</div>';
    return;
  }

  const TAU = Math.PI * 2;
  const DEG = Math.PI / 180;
  const RAD = 180 / Math.PI;
  const MAX_R = 1000;
  const UNIVERSE_R = 46500;
  const RENDER_R = UNIVERSE_R;
  const $ = (sel) => document.querySelector(sel);

  const canvas = $('#gl');
  const loader = $('#loader');
  const loaderBar = $('#loaderBar');
  const loaderNote = $('#loaderNote');

  /* ---------------- deterministic random ---------------- */
  let seed = 0x2f6e2b1;
  function rand() {
    seed |= 0;
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function gauss() {
    let u = 0, v = 0;
    while (u === 0) u = rand();
    while (v === 0) v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v);
  }
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

  /* ---------------- vectors ---------------- */
  function radecToXYZ(raHours, decDeg, d) {
    const ra = raHours * 15 * DEG;
    const dec = decDeg * DEG;
    return [
      d * Math.cos(dec) * Math.cos(ra),
      d * Math.cos(dec) * Math.sin(ra),
      d * Math.sin(dec),
    ];
  }
  function norm3(v) {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  }
  function cross(a, b) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

  /* Galactic frame (J2000), used for the zone of avoidance. */
  const GAL_POLE = norm3(radecToXYZ(192.85948 / 15, 27.12825, 1));
  const GAL_CENTER_RAW = radecToXYZ(266.40500 / 15, -28.93617, 1);
  const gcDot = dot(GAL_CENTER_RAW, GAL_POLE);
  const GAL_CENTER = norm3([
    GAL_CENTER_RAW[0] - gcDot * GAL_POLE[0],
    GAL_CENTER_RAW[1] - gcDot * GAL_POLE[1],
    GAL_CENTER_RAW[2] - gcDot * GAL_POLE[2],
  ]);
  const GAL_SIDE = norm3(cross(GAL_POLE, GAL_CENTER));

  function galacticLatDeg(x, y, z) {
    const r = Math.hypot(x, y, z) || 1;
    return Math.asin(clamp((x * GAL_POLE[0] + y * GAL_POLE[1] + z * GAL_POLE[2]) / r, -1, 1)) * RAD;
  }
  function zoneKeep(x, y, z) {
    const b = Math.abs(galacticLatDeg(x, y, z));
    if (b >= 8) return 1;
    return 0.055 + 0.945 * Math.pow(b / 8, 1.65);
  }
  function voidKeep(x, y, z) {
    let keep = 1;
    for (const v of DATA.voids) {
      const dx = x - v.x, dy = y - v.y, dz = z - v.z;
      const d = Math.hypot(dx, dy, dz);
      if (d < v.r) {
        keep *= smoothstep(v.r * 0.72, v.r, d);
      }
    }
    return keep;
  }

  /* ---------------- superclusters ---------------- */
  const SUPER = DATA.superclusters.map((s) => {
    // a few catalogue entries sit a hair outside 1 Gly; pull them to the shell
    let x = s.x, y = s.y, z = s.z, d = s.d;
    if (d > MAX_R) {
      const f = MAX_R / d;
      x *= f; y *= f; z *= f; d = MAX_R;
    }
    return { ...s, d, p: [x, y, z] };
  });

  // Indices of the largest-scale structures are approximate; the labels and
  // distances are real catalogue values, the point field is a visual model.
  const LARGE_STRUCTURES = [
    {
      zh: '史隆长城', en: 'Sloan Great Wall', ra: 15.0, dec: 5, d: 1000, size: 260,
      color: [1.0, 0.82, 0.42],
      blurb: '史隆长城是斯隆数字巡天发现的最巨大纤维状结构之一，延伸约 13.8 亿光年。',
    },
    {
      zh: '武仙-北冕座长城', en: 'Hercules–Corona Borealis Great Wall', ra: 17.0, dec: 27, d: 10000, size: 2800,
      color: [1.0, 0.74, 0.36],
      blurb: '位于武仙座与北冕座方向，是已知最大的宇宙大尺度结构之一，跨度可达约 100 亿光年。',
    },
    {
      zh: 'BOSS 长城', en: 'BOSS Great Wall', ra: 13.0, dec: 30, d: 6500, size: 1800,
      color: [0.92, 0.78, 0.52],
      blurb: '由重子振荡光谱巡天（BOSS）发现的超大尺度星系壁，延伸约 10 亿光年量级。',
    },
    {
      zh: '夏普力超星系团', en: 'Shapley Supercluster', ra: 13.42, dec: -31, d: 650, size: 120,
      color: [1.0, 0.86, 0.50],
      blurb: '本星系群附近质量最大的超星系团之一，位于半人马座方向。',
    },
    {
      zh: '南天墙', en: 'South Pole Wall', ra: 0.5, dec: -30, d: 500, size: 260,
      color: [0.62, 0.82, 1.0],
      blurb: '南天方向一条巨大的星系纤维，横跨数亿光年。',
    },
    {
      zh: '牧夫座空洞', en: 'Boötes Void', ra: 14.83, dec: 46, d: 700, size: 230, void: true,
      color: [0.08, 0.16, 0.30],
      blurb: '已知最大的空洞之一，直径约 3 亿光年，内部星系极其稀少。',
    },
    {
      zh: '巨型空洞', en: 'Giant Void', ra: 14.0, dec: 5, d: 1300, size: 300, void: true,
      color: [0.08, 0.16, 0.30],
      blurb: '位于猎犬座方向的大型空洞，直径约 3 亿光年以上。',
    },
  ];
  const OBSERVABLE_LABEL = {
    zh: '可观测宇宙边界', en: 'Cosmic Horizon / CMB', d: UNIVERSE_R, p: [0, 0, UNIVERSE_R], size: 0,
    color: [0.34, 0.58, 1.0],
    blurb: '可观测宇宙的共动半径约 465 亿光年；更远处是宇宙微波背景，而不是我们能看见的星系。',
  };

  const cloud = { x: [], y: [], z: [], d: [], s: [] };

  function pushPoint(x, y, z, size) {
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return;
    const d = Math.hypot(x, y, z);
    if (d < 0.6 || d > RENDER_R) return;
    cloud.x.push(x);
    cloud.y.push(y);
    cloud.z.push(z);
    cloud.d.push(d);
    cloud.s.push(size);
  }

  /* ---------------- 1. supercluster nodes ---------------- */
  function buildNodes() {
    for (const s of SUPER) {
      const coreN = Math.round(150 + s.size * 2.4);
      const compactN = Math.round(coreN * 0.30);
      const haloN = Math.round(coreN * 0.26);
      const subN = Math.round(coreN * 0.78);

      // compact nucleus
      const sigmaCore = Math.max(1.1, s.size * 0.014);
      for (let i = 0; i < compactN; i++) {
        pushPoint(
          s.p[0] + gauss() * sigmaCore,
          s.p[1] + gauss() * sigmaCore,
          s.p[2] + gauss() * sigmaCore,
          1.1 + rand() * 0.5
        );
      }

      // clumpy sub-groups
      const nSub = 5 + Math.floor(rand() * 7);
      const per = Math.max(1, Math.round(subN / nSub));
      for (let k = 0; k < nSub; k++) {
        const cx = s.p[0] + gauss() * s.size * 0.22;
        const cy = s.p[1] + gauss() * s.size * 0.22;
        const cz = s.p[2] + gauss() * s.size * 0.22;
        const sig = Math.max(1.3, s.size * 0.032) * (0.7 + rand() * 0.9);
        for (let i = 0; i < per; i++) {
          pushPoint(cx + gauss() * sig, cy + gauss() * sig, cz + gauss() * sig, 0.9 + rand() * 0.5);
        }
      }

      // diffuse halo
      const sigHalo = s.size * 0.30;
      for (let i = 0; i < haloN; i++) {
        const x = s.p[0] + gauss() * sigHalo;
        const y = s.p[1] + gauss() * sigHalo;
        const z = s.p[2] + gauss() * sigHalo;
        if (rand() > zoneKeep(x, y, z) * 0.85) continue;
        pushPoint(x, y, z, 0.7 + rand() * 0.45);
      }
    }
  }

  /* ---------------- 2. filaments ---------------- */
  function buildFilaments() {
    const edges = new Map();
    for (let i = 0; i < SUPER.length; i++) {
      const dists = [];
      for (let j = 0; j < SUPER.length; j++) {
        if (i === j) continue;
        const dx = SUPER[i].p[0] - SUPER[j].p[0];
        const dy = SUPER[i].p[1] - SUPER[j].p[1];
        const dz = SUPER[i].p[2] - SUPER[j].p[2];
        dists.push([j, Math.hypot(dx, dy, dz)]);
      }
      dists.sort((a, b) => a[1] - b[1]);
      for (let k = 0; k < 3; k++) {
        const j = dists[k][0];
        if (i === j) continue;
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (!edges.has(key)) edges.set(key, [Math.min(i, j), Math.max(i, j)]);
      }
    }
    // a few long bridges for loops
    for (let i = 0; i < SUPER.length; i++) {
      for (let j = i + 1; j < SUPER.length; j++) {
        const dx = SUPER[i].p[0] - SUPER[j].p[0];
        const dy = SUPER[i].p[1] - SUPER[j].p[1];
        const dz = SUPER[i].p[2] - SUPER[j].p[2];
        const L = Math.hypot(dx, dy, dz);
        if (L > 170 && L < 520 && rand() < 0.14) {
          edges.set(`${i}-${j}`, [i, j]);
        }
      }
    }

    for (const [i, j] of edges.values()) {
      const A = SUPER[i].p;
      const B = SUPER[j].p;
      const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2];
      const L = Math.hypot(dx, dy, dz);
      if (L < 8) continue;
      const dir = [dx / L, dy / L, dz / L];
      let helper = Math.abs(dir[2]) < 0.92 ? [0, 0, 1] : [0, 1, 0];
      const u = norm3(cross(dir, helper));
      const v = norm3(cross(dir, u));

      const n = clamp(Math.round(L * 3.5), 220, 1900);
      const amp = Math.min(32, L * 0.075) * (rand() * 1.6 - 0.3);
      const phase = rand() * TAU;
      const w1 = 3.0 + L * 0.012;
      const w2 = 1.9 + L * 0.0065;
      const a2 = amp * 0.38;

      for (let k = 0; k < n; k++) {
        const t = (k + rand()) / n;
        const bow = Math.sin(Math.PI * t) * amp + Math.sin(TAU * t + phase) * a2;
        const bow2 = Math.sin(Math.PI * t * 1.5 + phase) * a2 * 0.4;
        let x = A[0] + dx * t + u[0] * bow + v[0] * bow2;
        let y = A[1] + dy * t + u[1] * bow + v[1] * bow2;
        let z = A[2] + dz * t + u[2] * bow + v[2] * bow2;
        const g1 = gauss() * w1;
        const g2 = gauss() * w2;
        x += u[0] * g1 + v[0] * g2;
        y += u[1] * g1 + v[1] * g2;
        z += u[2] * g1 + v[2] * g2;
        if (rand() > zoneKeep(x, y, z)) continue;
        if (rand() > voidKeep(x, y, z)) continue;
        pushPoint(x, y, z, 0.85 + rand() * 0.55);
      }
    }
  }

  /* ---------------- 3. walls ---------------- */
  function buildWalls() {
    for (const wall of DATA.walls) {
      const A = SUPER[wall.nodes[0]].p;
      const B = SUPER[wall.nodes[1]].p;
      const C = SUPER[wall.nodes[2]].p;
      const AB = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
      const AC = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      let normal = norm3(cross(AB, AC));
      if (!Number.isFinite(normal[0])) normal = [0, 0, 1];

      for (let k = 0; k < wall.count; k++) {
        const s = rand() * 1.5 - 0.25;
        const t = rand() * 1.5 - 0.25;
        const g = gauss() * wall.thickness;
        const x = A[0] + AB[0] * s + AC[0] * t + normal[0] * g;
        const y = A[1] + AB[1] * s + AC[1] * t + normal[1] * g;
        const z = A[2] + AB[2] * s + AC[2] * t + normal[2] * g;
        if (rand() > zoneKeep(x, y, z)) continue;
        if (rand() > voidKeep(x, y, z)) continue;
        pushPoint(x, y, z, 0.8 + rand() * 0.5);
      }

      // bright knots along the wall
      for (let c = 0; c < 5; c++) {
        const s = rand() * 1.2 - 0.1;
        const t = rand() * 1.2 - 0.1;
        const cx = A[0] + AB[0] * s + AC[0] * t;
        const cy = A[1] + AB[1] * s + AC[1] * t;
        const cz = A[2] + AB[2] * s + AC[2] * t;
        for (let k = 0; k < 260; k++) {
          pushPoint(
            cx + gauss() * 5.5,
            cy + gauss() * 5.5,
            cz + gauss() * 5.5,
            0.9 + rand() * 0.5
          );
        }
      }
    }
  }

  /* ---------------- 4. field ---------------- */
  function buildField() {
    const N = 12000;
    for (let i = 0; i < N; i++) {
      const r = MAX_R * Math.cbrt(rand());
      const cosT = rand() * 2 - 1;
      const sinT = Math.sqrt(1 - cosT * cosT);
      const phi = rand() * TAU;
      const x = r * sinT * Math.cos(phi);
      const y = r * sinT * Math.sin(phi);
      const z = r * cosT;
      if (rand() > zoneKeep(x, y, z)) continue;
      if (rand() > voidKeep(x, y, z)) continue;
      pushPoint(x, y, z, 0.6 + rand() * 0.4);
    }
  }

  /* ---------------- 5. observable-universe web ---------------- */
  function buildOuterCloud() {
    const px = [], py = [], pz = [], pd = [], ps = [];
    const cr = [], cg = [], cb = [];
    const push = (x, y, z, color, size) => {
      const d = Math.hypot(x, y, z);
      if (d < 1100 || d > UNIVERSE_R + 300) return;
      px.push(x); py.push(y); pz.push(z); pd.push(d); ps.push(size);
      cr.push(color[0]); cg.push(color[1]); cb.push(color[2]);
    };
    const cluster = (center, sigma, n, color, size, sizeJitter) => {
      for (let i = 0; i < n; i++) {
        push(
          center[0] + gauss() * sigma,
          center[1] + gauss() * sigma,
          center[2] + gauss() * sigma,
          color,
          size * (0.7 + rand() * sizeJitter)
        );
      }
    };

    // Named large-scale structures
    for (const st of LARGE_STRUCTURES) {
      const p = radecToXYZ(st.ra, st.dec, st.d);
      if (!st.void) cluster(p, st.size * 0.24, 900, st.color, 160, 0.9);
    }

    // Procedural nodes and filaments filling the observable volume
    const nodes = [];
    for (let i = 0; i < 230; i++) {
      const r = 1200 + (UNIVERSE_R - 1200) * Math.cbrt(rand());
      const ct = rand() * 2 - 1;
      const st = Math.sqrt(1 - ct * ct);
      const ph = rand() * TAU;
      const p = [r * st * Math.cos(ph), r * st * Math.sin(ph), r * ct];
      const spread = 260 + rand() * 900;
      nodes.push({ p, spread });
      cluster(p, spread * 0.22, 300, [1.0, 0.78, 0.40], 140, 1.0);
    }
    for (let i = 0; i < nodes.length; i++) {
      const near = [];
      for (let j = 0; j < nodes.length; j++) {
        if (i === j) continue;
        near.push([j, Math.hypot(
          nodes[i].p[0] - nodes[j].p[0],
          nodes[i].p[1] - nodes[j].p[1],
          nodes[i].p[2] - nodes[j].p[2]
        )]);
      }
      near.sort((a, b) => a[1] - b[1]);
      for (let k = 0; k < 3; k++) {
        const j = near[k][0];
        if (j < i) continue;
        const A = nodes[i].p, B = nodes[j].p;
        const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2];
        const L = Math.hypot(dx, dy, dz) || 1;
        const n = clamp(Math.round(L / 60), 120, 700);
        const dir = [dx / L, dy / L, dz / L];
        const helper = Math.abs(dir[2]) < 0.92 ? [0, 0, 1] : [0, 1, 0];
        const u = norm3(cross(dir, helper));
        const v = norm3(cross(dir, u));
        for (let q = 0; q < n; q++) {
          const t = (q + rand()) / n;
          const g1 = gauss() * (45 + L * 0.018);
          const g2 = gauss() * (22 + L * 0.009);
          push(
            A[0] + dx * t + u[0] * g1 + v[0] * g2,
            A[1] + dy * t + u[1] * g1 + v[1] * g2,
            A[2] + dz * t + u[2] * g1 + v[2] * g2,
            [0.30, 0.68, 1.0],
            85 + rand() * 110
          );
        }
      }
    }

    // Diffuse field
    for (let i = 0; i < 35000; i++) {
      const r = 1200 + (UNIVERSE_R - 1200) * Math.cbrt(rand());
      const ct = rand() * 2 - 1;
      const st = Math.sqrt(1 - ct * ct);
      const ph = rand() * TAU;
      const c = rand() < 0.55 ? [0.18, 0.36, 0.78] : [0.42, 0.66, 1.0];
      push(r * st * Math.cos(ph), r * st * Math.sin(ph), r * ct, c, 60 + rand() * 80);
    }

    // Observable horizon / last-scattering shell
    for (let i = 0; i < 5200; i++) {
      const ct = rand() * 2 - 1;
      const st = Math.sqrt(1 - ct * ct);
      const ph = rand() * TAU;
      const r = UNIVERSE_R + (rand() - 0.5) * 380;
      push(
        r * st * Math.cos(ph), r * st * Math.sin(ph), r * ct,
        [0.34, 0.56, 1.0], 75 + rand() * 90
      );
    }

    const order = Array.from({ length: px.length }, (_, i) => i)
      .sort((a, b) => pd[a] - pd[b]);
    const pos = new Float32Array(px.length * 3);
    const col = new Float32Array(px.length * 3);
    const size = new Float32Array(px.length);
    const dist = new Float32Array(px.length);
    for (let k = 0; k < order.length; k++) {
      const i = order[k];
      pos[k * 3] = px[i]; pos[k * 3 + 1] = py[i]; pos[k * 3 + 2] = pz[i];
      col[k * 3] = cr[i]; col[k * 3 + 1] = cg[i]; col[k * 3 + 2] = cb[i];
      size[k] = ps[i];
      dist[k] = pd[i];
    }
    return { pos, col, size, dist, count: size.length };
  }

  /* ---------------- density colouring ---------------- */
  const COLOR_STOPS = [
    [0.00, 0.065, 0.10, 0.29],
    [0.18, 0.09, 0.28, 0.72],
    [0.40, 0.11, 0.60, 0.93],
    [0.60, 0.28, 0.87, 1.00],
    [0.76, 0.66, 0.97, 1.00],
    [0.90, 1.00, 0.85, 0.48],
    [1.00, 1.00, 0.97, 0.88],
  ];
  const colorLUT = new Uint8ClampedArray(256 * 3);
  (function buildLUT() {
    for (let i = 0; i < 256; i++) {
      const t = i / 255;
      let a = COLOR_STOPS[0], b = COLOR_STOPS[COLOR_STOPS.length - 1];
      for (let k = 0; k < COLOR_STOPS.length - 1; k++) {
        if (t >= COLOR_STOPS[k][0] && t <= COLOR_STOPS[k + 1][0]) {
          a = COLOR_STOPS[k]; b = COLOR_STOPS[k + 1];
          break;
        }
      }
      const f = (t - a[0]) / Math.max(1e-6, b[0] - a[0]);
      colorLUT[i * 3] = Math.round(lerp(a[1], b[1], f) * 255);
      colorLUT[i * 3 + 1] = Math.round(lerp(a[2], b[2], f) * 255);
      colorLUT[i * 3 + 2] = Math.round(lerp(a[3], b[3], f) * 255);
    }
  })();

  function colorize() {
    const n = cloud.x.length;
    const N = 68;
    const B = 1020;
    const cell = (2 * B) / N;
    const grid = new Float32Array(N * N * N);
    const ix = new Int16Array(n);
    const iy = new Int16Array(n);
    const iz = new Int16Array(n);

    for (let i = 0; i < n; i++) {
      const gx = clamp(Math.floor((cloud.x[i] + B) / cell), 0, N - 1);
      const gy = clamp(Math.floor((cloud.y[i] + B) / cell), 0, N - 1);
      const gz = clamp(Math.floor((cloud.z[i] + B) / cell), 0, N - 1);
      ix[i] = gx; iy[i] = gy; iz[i] = gz;
      grid[gx + gy * N + gz * N * N] += 1;
    }

    let maxD = 1;
    const dens = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const gx = ix[i], gy = iy[i], gz = iz[i];
      let d = 0;
      for (let dz = -1; dz <= 1; dz++) {
        const zz = gz + dz;
        if (zz < 0 || zz >= N) continue;
        for (let dy = -1; dy <= 1; dy++) {
          const yy = gy + dy;
          if (yy < 0 || yy >= N) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const xx = gx + dx;
            if (xx < 0 || xx >= N) continue;
            const w = dx === 0 && dy === 0 && dz === 0 ? 2.4 : 1;
            d += grid[xx + yy * N + zz * N * N] * w;
          }
        }
      }
      dens[i] = d;
      if (d > maxD) maxD = d;
    }

    const logMax = Math.log(1 + maxD * 3.0);
    const colors = new Float32Array(n * 3);
    const sizes = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let t = Math.log(1 + dens[i] * 3.0) / logMax;
      t = Math.pow(t, 0.92);
      t = clamp(t + (rand() - 0.5) * 0.045, 0, 1);
      const li = Math.round(t * 255) * 3;
      colors[i * 3] = colorLUT[li] / 255;
      colors[i * 3 + 1] = colorLUT[li + 1] / 255;
      colors[i * 3 + 2] = colorLUT[li + 2] / 255;
      sizes[i] = 0.68 + t * 1.85 + rand() * 0.34;
    }
    return { colors, sizes };
  }

  function finalize(cloudObj, colors, sizes) {
    const n = cloudObj.x.length;
    const order = new Array(n);
    for (let i = 0; i < n; i++) order[i] = i;
    order.sort((a, b) => cloudObj.d[a] - cloudObj.d[b]);
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const siz = new Float32Array(n);
    const dist = new Float32Array(n);
    for (let k = 0; k < n; k++) {
      const i = order[k];
      pos[k * 3] = cloudObj.x[i];
      pos[k * 3 + 1] = cloudObj.y[i];
      pos[k * 3 + 2] = cloudObj.z[i];
      col[k * 3] = colors[i * 3];
      col[k * 3 + 1] = colors[i * 3 + 1];
      col[k * 3 + 2] = colors[i * 3 + 2];
      siz[k] = sizes[i];
      dist[k] = cloudObj.d[i];
    }
    return { pos, col, size: siz, dist, count: n };
  }

  let mainCloud = null;
  let realCloud = null;
  let outerCloud = null;

  /* ---------------- WebGL ---------------- */
  let gl = null;
  let programs = {};
  let buffers = {};
  let W = 1, H = 1, DPR = 1;
  let viewProj = new Float32Array(16);
  let viewMat = new Float32Array(16);
  let projMat = new Float32Array(16);

  function mat4Perspective(out, fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy / 2);
    out.fill(0);
    out[0] = f / aspect;
    out[5] = f;
    out[10] = (far + near) / (near - far);
    out[11] = -1;
    out[14] = (2 * far * near) / (near - far);
    return out;
  }
  function mat4LookAt(out, eye, center, up) {
    let z0 = eye[0] - center[0], z1 = eye[1] - center[1], z2 = eye[2] - center[2];
    let zl = Math.hypot(z0, z1, z2) || 1;
    z0 /= zl; z1 /= zl; z2 /= zl;
    let x0 = up[1] * z2 - up[2] * z1;
    let x1 = up[2] * z0 - up[0] * z2;
    let x2 = up[0] * z1 - up[1] * z0;
    let xl = Math.hypot(x0, x1, x2) || 1;
    x0 /= xl; x1 /= xl; x2 /= xl;
    const y0 = z1 * x2 - z2 * x1;
    const y1 = z2 * x0 - z0 * x2;
    const y2 = z0 * x1 - z1 * x0;
    out[0] = x0; out[1] = y0; out[2] = z0; out[3] = 0;
    out[4] = x1; out[5] = y1; out[6] = z1; out[7] = 0;
    out[8] = x2; out[9] = y2; out[10] = z2; out[11] = 0;
    out[12] = -(x0 * eye[0] + x1 * eye[1] + x2 * eye[2]);
    out[13] = -(y0 * eye[0] + y1 * eye[1] + y2 * eye[2]);
    out[14] = -(z0 * eye[0] + z1 * eye[1] + z2 * eye[2]);
    out[15] = 1;
    return out;
  }
  function mat4Multiply(out, a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        o[c * 4 + r] =
          a[r] * b[c * 4] +
          a[4 + r] * b[c * 4 + 1] +
          a[8 + r] * b[c * 4 + 2] +
          a[12 + r] * b[c * 4 + 3];
      }
    }
    out.set(o);
    return out;
  }

  function compile(type, source) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, source);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(sh);
      gl.deleteShader(sh);
      throw new Error('Shader compile error: ' + log);
    }
    return sh;
  }
  function makeProgram(vsSrc, fsSrc) {
    const vs = compile(gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    const p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error('Program link error: ' + gl.getProgramInfoLog(p));
    }
    const uniforms = {};
    const nU = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < nU; i++) {
      const info = gl.getActiveUniform(p, i);
      uniforms[info.name] = gl.getUniformLocation(p, info.name);
    }
    const attribs = {};
    const nA = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES);
    for (let i = 0; i < nA; i++) {
      const info = gl.getActiveAttrib(p, i);
      attribs[info.name] = gl.getAttribLocation(p, info.name);
    }
    return { program: p, uniforms, attribs };
  }
  function makeBuffer(data) {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return b;
  }
  function bindAttr(loc, buf, size, stride, offset) {
    if (loc < 0) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offset);
  }

  const VS_BG = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.0, 1.0);
    }`;
  const FS_BG = `
    precision mediump float;
    varying vec2 vUv;
    void main() {
      vec3 base = mix(vec3(0.006, 0.010, 0.026), vec3(0.012, 0.017, 0.038), vUv.y);
      float g1 = exp(-length((vUv - vec2(0.18, 0.86)) * vec2(1.15, 0.85)) * 3.6);
      float g2 = exp(-length((vUv - vec2(0.86, 0.12)) * vec2(1.0, 1.35)) * 4.0);
      float g3 = exp(-length((vUv - vec2(0.52, 0.52)) * vec2(0.9, 1.1)) * 5.5);
      vec3 col = base;
      col += vec3(0.040, 0.024, 0.095) * g1;
      col += vec3(0.000, 0.050, 0.065) * g2;
      col += vec3(0.012, 0.020, 0.050) * g3;
      float n = fract(sin(dot(vUv, vec2(12.9898, 78.233))) * 43758.5453);
      col += (n - 0.5) * 0.005;
      gl_FragColor = vec4(col, 1.0);
    }`;

  const VS_POINT = `
    attribute vec3 aPos;
    attribute vec3 aColor;
    attribute float aSize;
    uniform mat4 uVP;
    uniform float uPixelFactor;
    uniform float uSizeScale;
    uniform float uAlpha;
    varying vec3 vColor;
    varying float vAlpha;
    void main() {
      vec4 clip = uVP * vec4(aPos, 1.0);
      gl_Position = clip;
      float w = max(clip.w, 1.0);
      gl_PointSize = clamp(aSize * uSizeScale * uPixelFactor / w, 0.65, 9.5);
      vColor = aColor;
      vAlpha = uAlpha * clamp(1.18 - w / 5200.0, 0.38, 1.0);
    }`;
  const FS_POINT = `
    precision mediump float;
    varying vec3 vColor;
    varying float vAlpha;
    void main() {
      vec2 p = gl_PointCoord - 0.5;
      float r2 = dot(p, p) * 4.0;
      if (r2 > 1.0) discard;
      float a = exp(-r2 * 2.6) * vAlpha;
      gl_FragColor = vec4(vColor, a);
    }`;

  const VS_LINE = `
    attribute vec3 aPos;
    attribute vec4 aColor;
    uniform mat4 uVP;
    varying vec4 vColor;
    void main() {
      vColor = aColor;
      gl_Position = uVP * vec4(aPos, 1.0);
    }`;
  const FS_LINE = `
    precision mediump float;
    varying vec4 vColor;
    void main() { gl_FragColor = vColor; }`;

  const VS_SPRITE = `
    attribute vec3 aCenter;
    attribute vec2 aCorner;
    attribute vec3 aColor;
    attribute float aSize;
    uniform mat4 uView;
    uniform mat4 uProj;
    varying vec2 vUv;
    varying vec3 vColor;
    void main() {
      vec4 mv = uView * vec4(aCenter, 1.0);
      mv.xy += aCorner * aSize;
      gl_Position = uProj * mv;
      vUv = aCorner;
      vColor = aColor;
    }`;
  const FS_SPRITE = `
    precision mediump float;
    varying vec2 vUv;
    varying vec3 vColor;
    uniform float uAlpha;
    void main() {
      float r = length(vUv);
      if (r > 1.0) discard;
      float a = pow(max(0.0, 1.0 - r), 3.0) * uAlpha;
      gl_FragColor = vec4(vColor, a);
    }`;
  const FS_MW = `
    precision mediump float;
    varying vec2 vUv;
    uniform float uAlpha;
    void main() {
      float r = length(vUv);
      if (r > 1.0) discard;
      float ang = atan(vUv.y, vUv.x);
      float spiral = sin(ang * 2.0 - log(r + 0.075) * 9.5);
      float arms = smoothstep(0.05, 0.92, 0.5 + 0.5 * spiral);
      float core = exp(-r * r * 42.0);
      float disk = exp(-r * 4.6);
      float a = (core * 1.35 + disk * 0.42 + arms * exp(-r * 3.1) * 0.20) * uAlpha;
      vec3 col = mix(vec3(0.55, 0.73, 1.0), vec3(1.0, 0.94, 0.78), clamp(core * 1.8, 0.0, 1.0));
      gl_FragColor = vec4(col, a);
    }`;

  function initGL() {
    gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: true,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      powerPreference: 'high-performance',
    }) || canvas.getContext('experimental-webgl');
    if (!gl) throw new Error('WebGL is not available');

    programs.bg = makeProgram(VS_BG, FS_BG);
    programs.point = makeProgram(VS_POINT, FS_POINT);
    programs.line = makeProgram(VS_LINE, FS_LINE);
    programs.sprite = makeProgram(VS_SPRITE, FS_SPRITE);
    programs.mw = makeProgram(VS_SPRITE, FS_MW);

    buffers.bg = makeBuffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
    buildGridBuffer();
    buildGlowBuffer();
    buildMWBuffer();
    uploadCloud(mainCloud, 'main');
    uploadCloud(realCloud, 'real');
    outerCloud = buildOuterCloud();
    uploadCloud(outerCloud, 'outer');
  }

  function uploadCloud(c, key) {
    if (!c) return;
    buffers[key] = {
      pos: makeBuffer(c.pos),
      col: makeBuffer(c.col),
      size: makeBuffer(c.size),
      count: c.count,
      dist: c.dist,
    };
  }

  function buildGridBuffer() {
    const verts = [];
    const add = (a, b, col) => {
      verts.push(a[0], a[1], a[2], col[0], col[1], col[2], col[3]);
      verts.push(b[0], b[1], b[2], col[0], col[1], col[2], col[3]);
    };
    const circle = (r, col, plane) => {
      const N = 200;
      for (let i = 0; i < N; i++) {
        const a0 = (i / N) * TAU, a1 = ((i + 1) / N) * TAU;
        let p0, p1;
        if (plane === 'gal') {
          p0 = [
            r * (Math.cos(a0) * GAL_CENTER[0] + Math.sin(a0) * GAL_SIDE[0]),
            r * (Math.cos(a0) * GAL_CENTER[1] + Math.sin(a0) * GAL_SIDE[1]),
            r * (Math.cos(a0) * GAL_CENTER[2] + Math.sin(a0) * GAL_SIDE[2]),
          ];
          p1 = [
            r * (Math.cos(a1) * GAL_CENTER[0] + Math.sin(a1) * GAL_SIDE[0]),
            r * (Math.cos(a1) * GAL_CENTER[1] + Math.sin(a1) * GAL_SIDE[1]),
            r * (Math.cos(a1) * GAL_CENTER[2] + Math.sin(a1) * GAL_SIDE[2]),
          ];
        } else {
          p0 = [r * Math.cos(a0), r * Math.sin(a0), 0];
          p1 = [r * Math.cos(a1), r * Math.sin(a1), 0];
        }
        add(p0, p1, col);
      }
    };

    const ringCol = [0.30, 0.48, 0.78, 0.20];
    const ringColOuter = [0.35, 0.58, 0.90, 0.26];
    for (const r of [250, 500, 750]) circle(r, ringCol, 'eq');
    circle(1000, ringColOuter, 'eq');
    circle(1000, [0.55, 0.40, 0.92, 0.22], 'gal');

    // radial spokes
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      const ca = Math.cos(a), sa = Math.sin(a);
      add([250 * ca, 250 * sa, 0], [1000 * ca, 1000 * sa, 0], [0.28, 0.44, 0.70, 0.075]);
    }

    // outer sphere wireframe
    const sphCol = [0.26, 0.42, 0.68, 0.055];
    const meridians = 8;
    for (let m = 0; m < meridians; m++) {
      const lon = (m / meridians) * TAU;
      for (let i = 0; i < 48; i++) {
        const p0 = i / 48 * Math.PI, p1 = (i + 1) / 48 * Math.PI;
        const a = [1000 * Math.sin(p0) * Math.cos(lon), 1000 * Math.sin(p0) * Math.sin(lon), 1000 * Math.cos(p0)];
        const b = [1000 * Math.sin(p1) * Math.cos(lon), 1000 * Math.sin(p1) * Math.sin(lon), 1000 * Math.cos(p1)];
        add(a, b, sphCol);
      }
    }
    for (let p = 1; p < 6; p++) {
      const phi = (p / 6) * Math.PI;
      const r = 1000 * Math.sin(phi);
      const z = 1000 * Math.cos(phi);
      const N = 120;
      for (let i = 0; i < N; i++) {
        const a0 = (i / N) * TAU, a1 = ((i + 1) / N) * TAU;
        add([r * Math.cos(a0), r * Math.sin(a0), z], [r * Math.cos(a1), r * Math.sin(a1), z], sphCol);
      }
    }

    buffers.lines = makeBuffer(new Float32Array(verts));
    buffers.lineCount = verts.length / 7;
  }

  function buildGlowBuffer() {
    const verts = [];
    const corners = [[-1, -1], [1, -1], [-1, 1], [1, -1], [1, 1], [-1, 1]];
    for (const s of SUPER) {
      const isMajor = s.rank > 0;
      const color = isMajor ? [1.0, 0.76, 0.40] : [0.30, 0.62, 1.0];
      const size = Math.max(9, s.size * (isMajor ? 0.52 : 0.40));
      for (const c of corners) {
        verts.push(
          s.p[0], s.p[1], s.p[2],
          c[0], c[1],
          color[0], color[1], color[2],
          size
        );
      }
    }
    buffers.glows = makeBuffer(new Float32Array(verts));
    buffers.glowCount = verts.length / 9;
  }

  function buildMWBuffer() {
    const corners = [[-1, -1], [1, -1], [-1, 1], [1, -1], [1, 1], [-1, 1]];
    const verts = [];
    for (const c of corners) {
      verts.push(0, 0, 0, c[0], c[1], 1, 1, 1, 108);
    }
    buffers.mw = makeBuffer(new Float32Array(verts));
  }

  /* ---------------- camera ---------------- */
  const cam = {
    theta: -0.78,
    phi: 1.02,
    radius: 110000,
    target: [0, 0, 0],
  };
  const desired = {
    theta: cam.theta,
    phi: cam.phi,
    radius: cam.radius,
    target: [0, 0, 0],
  };
  let cosmicSaved = null;
  let dragging = false;
  let dragMode = null;
  let lastX = 0, lastY = 0;
  let holdUntil = 0;
  let pointers = new Map();
  let pinchStart = 0, pinchRadius = 0;

  const state = {
    stage: 'universe',
    maxDist: UNIVERSE_R,
    brightness: 1,
    pointScale: 1,
    showLabels: true,
    showGrid: true,
    showReal: true,
    autoRotate: true,
  };

  function syncUniverseRange() {
    const r = $('#range');
    if (r) {
      r.value = String(state.maxDist);
      const p = (state.maxDist - Number(r.min)) / (Number(r.max) - Number(r.min)) * 100;
      r.style.setProperty('--p', p + '%');
    }
    const rv = $('#rangeVal');
    if (rv) rv.textContent = (state.maxDist / 100).toFixed(1) + ' 亿光年';
  }

  function syncMaxDistForCamera() {
    if (desired.radius > 7000 && state.stage === 'laniakea') {
      applyStage('universe', false);
      return;
    }
    if (desired.radius < 4500 && state.stage === 'universe') {
      applyStage('laniakea', false);
      return;
    }
    if (desired.radius <= 2300) return;
    const md = clamp(desired.radius * 0.465, 1000, UNIVERSE_R);
    if (md > state.maxDist) {
      state.maxDist = md;
      syncUniverseRange();
      updateCounts();
    }
  }

  function applyStage(stage, withCamera = false) {
    state.stage = stage;
    const universe = stage === 'universe';
    const title = $('#brandTitle');
    const sub = $('#brandSub');
    if (title) title.innerHTML = universe ? '宇宙网 <span>·</span> 可观宇宙' : '拉尼亚凯亚 <span>·</span> 超星系团';
    if (sub) sub.innerHTML = universe ? 'COSMIC WEB <i>/</i> OBSERVABLE UNIVERSE' : 'LANIAKEA <i>/</i> SUPERCLUSTER';
    state.maxDist = universe ? UNIVERSE_R : 1000;
    if (withCamera) {
      desired.target = [0, 0, 0];
      desired.radius = universe ? 110000 : 2240;
      desired.theta = universe ? -0.78 : -0.86;
      desired.phi = universe ? 1.02 : 0.90;
    }
    syncUniverseRange();
    updateCounts();
  }

  function enterLaniakea() {
    if (state.stage === 'laniakea') return;
    const go = () => applyStage('laniakea', true);
    if (window.Warp && !window.Warp.busy) window.Warp.play('进入拉尼亚凯亚超星系团', go);
    else go();
  }

  function enterUniverse() {
    if (state.stage === 'universe') return;
    const go = () => applyStage('universe', true);
    if (window.Warp && !window.Warp.busy) window.Warp.play('返回可观测宇宙', go);
    else go();
  }

  function updateCounts() {
    if (!mainCloud) return;
    const n = upperBound(mainCloud.dist, state.maxDist);
    const o = outerCloud ? upperBound(outerCloud.dist, state.maxDist) : 0;
    const r = realCloud ? upperBound(realCloud.dist, state.maxDist) : 0;
    const countEl = $('#statCount');
    if (countEl) countEl.textContent = (n + o).toLocaleString('zh-CN');
    const realEl = $('#statReal');
    if (realEl) realEl.textContent = r.toLocaleString('zh-CN');
    const radiusEl = $('#statRadius');
    if (radiusEl) radiusEl.textContent = (state.maxDist / 100).toFixed(1);
  }

  function updateCamera(dt) {
    if (state.autoRotate && !dragging && performance.now() > holdUntil) {
      desired.theta += dt * 0.036;
    }
    const k = 1 - Math.pow(0.0008, dt);
    cam.theta = lerp(cam.theta, desired.theta, k);
    cam.phi = lerp(cam.phi, desired.phi, k);
    cam.radius = lerp(cam.radius, desired.radius, k);
    cam.target[0] = lerp(cam.target[0], desired.target[0], k);
    cam.target[1] = lerp(cam.target[1], desired.target[1], k);
    cam.target[2] = lerp(cam.target[2], desired.target[2], k);
  }

  function cameraEye() {
    const sp = Math.sin(cam.phi), cp = Math.cos(cam.phi);
    return [
      cam.target[0] + cam.radius * sp * Math.cos(cam.theta),
      cam.target[1] + cam.radius * sp * Math.sin(cam.theta),
      cam.target[2] + cam.radius * cp,
    ];
  }

  function cameraBasis() {
    const eye = cameraEye();
    const forward = norm3([
      cam.target[0] - eye[0],
      cam.target[1] - eye[1],
      cam.target[2] - eye[2],
    ]);
    let up = [0, 0, 1];
    const right = norm3(cross(forward, up));
    up = norm3(cross(right, forward));
    return { eye, forward, right, up };
  }

  /* ---------------- labels ---------------- */
  const labelLayer = $('#labels');
  const panelEl = $('#panel');
  const labels = [];

  function distText(d) {
    if (d < 1) return 'OUR HOME';
    if (d < 100) return `${Math.round(d)} 百万光年`;
    return `${(d / 100).toFixed(1)} 亿光年`;
  }

  function cleanName(s) {
    return String(s).replace(/（[a-cA-C]）/g, '').replace(/\([a-cA-C]\)/g, '').trim();
  }

  function makeLabel(item) {
    const el = document.createElement('div');
    el.className = 'label' +
      (item.kind === 'void' ? ' void' : '') +
      (item.kind === 'wall' ? ' wall' : '') +
      (item.kind === 'zone' ? ' zone' : '') +
      (item.kind === 'center' ? ' center' : '') +
      (item.major ? ' major' : '');
    const dot = document.createElement('span');
    dot.className = 'dot';
    const txt = document.createElement('span');
    txt.className = 'txt';
    const b = document.createElement('b');
    b.textContent = cleanName(item.zh);
    const i = document.createElement('i');
    i.textContent = `${cleanName(item.en)} · ${distText(item.d)}`;
    txt.appendChild(b);
    txt.appendChild(i);
    if (item.enterTo || item.enterStage) {
      const em = document.createElement('em');
      em.className = 'enter-tip';
      em.textContent = '双击进入 ↗';
      txt.appendChild(em);
    }
    el.appendChild(dot);
    el.appendChild(txt);
    bindDoubleActivate(el,
      item.enterStage ? () => enterLaniakea() :
        item.enterTo ? () => enterDetail(item.enterTo) : null,
      item.enterStage ? () => openInfo(item) : () => focusLabel(item)
    );
    labelLayer.appendChild(el);
    item.el = el;
    item.w = 0;
    item.h = 0;
  }

  function bindDoubleActivate(el, action, singleAction) {
    let last = 0;
    el.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const now = performance.now();
      if (now - last <= 650) {
        last = 0;
        if (action) action();
        return;
      }
      last = now;
      if (singleAction) singleAction();
    });
  }

  function buildLabels() {
    const rankOne = SUPER.filter((s) => s.rank === 1);
    const items = [{
      zh: '拉尼亚凯亚超星系团', en: 'Laniakea Supercluster',
      pos: [0, 0, 0], d: 0, kind: 'center', major: true, priority: 300,
      blurb: '拉尼亚凯亚是本星系群所在的超星系团，直径约 5.2 亿光年。双击进入拉尼亚凯亚页面。',
      enterStage: true,
    }];
    for (const s of rankOne) {
      const isVirgo = s.en === 'Virgo Supercluster' || s.zh === '室女座超星系团';
      items.push({
        zh: s.zh,
        en: s.en,
        pos: s.p,
        d: s.d,
        kind: 'super',
        major: true,
        blurb: s.blurb,
        enterTo: isVirgo ? 'virgo' : null,
        enterOnClick: false,
        priority: isVirgo ? 210 : 100 - s.d * 0.02,
      });
    }
    for (const l of DATA.labels) {
      if (l.en === 'Milky Way' || l.zh === '银河系') continue;
      items.push({
        zh: l.zh,
        en: l.en,
        pos: [l.x, l.y, l.z],
        d: l.d,
        kind: l.kind,
        major: l.kind !== 'zone',
        blurb: l.blurb,
        enterTo: l.kind === 'center' ? 'virgo' : null,
        priority: l.kind === 'center' ? 200 : l.kind === 'zone' ? 60 : 90,
      });
    }
    for (const st of LARGE_STRUCTURES) {
      const p = radecToXYZ(st.ra, st.dec, st.d);
      items.push({
        zh: st.zh, en: st.en, pos: p, d: st.d, kind: 'super', major: true,
        blurb: st.blurb, priority: st.void ? 95 : 120,
      });
    }
    items.push({
      zh: OBSERVABLE_LABEL.zh, en: OBSERVABLE_LABEL.en,
      pos: OBSERVABLE_LABEL.p, d: OBSERVABLE_LABEL.d,
      kind: 'super', major: true, blurb: OBSERVABLE_LABEL.blurb, priority: 130,
    });
    items.sort((a, b) => b.priority - a.priority);
    for (const it of items) {
      makeLabel(it);
      labels.push(it);
    }
    // cache dimensions once
    requestAnimationFrame(() => {
      for (const l of labels) {
        l.w = l.el.offsetWidth;
        l.h = l.el.offsetHeight;
      }
    });
  }

  function projectPoint(p) {
    const x = viewProj[0] * p[0] + viewProj[4] * p[1] + viewProj[8] * p[2] + viewProj[12];
    const y = viewProj[1] * p[0] + viewProj[5] * p[1] + viewProj[9] * p[2] + viewProj[13];
    const z = viewProj[2] * p[0] + viewProj[6] * p[1] + viewProj[10] * p[2] + viewProj[14];
    const w = viewProj[3] * p[0] + viewProj[7] * p[1] + viewProj[11] * p[2] + viewProj[15];
    if (w <= 1) return null;
    const inv = 1 / w;
    return {
      x: (x * inv * 0.5 + 0.5) * W,
      y: (-y * inv * 0.5 + 0.5) * H,
      w,
    };
  }

  function updateLabels() {
    const ghost = !state.showLabels;
    const universeStage = state.stage === 'universe';
    if (W <= 900 && panelEl.classList.contains('open')) {
      for (const l of labels) l.el.style.display = 'none';
      return;
    }
    const placed = [];
    const topLimit = W < 700 ? 152 : 54;
    const panelRect = W > 900 ? panelEl.getBoundingClientRect() : null;
    for (const l of labels) {
      if (universeStage && l.d < 900 && !l.enterStage) {
        l.el.style.display = 'none';
        continue;
      }
      if (l.d > state.maxDist + 30) {
        l.el.style.display = 'none';
        continue;
      }
      const p = projectPoint(l.pos);
      if (!p || p.x < 28 || p.x > W - 28 || p.y < -50 || p.y > H + 50) {
        l.el.style.display = 'none';
        continue;
      }
      const w = l.w || 160;
      const h = l.h || 32;

      // avoid drawing labels under the right-hand control panel
      if (panelRect && p.y > panelRect.top - 8 && p.y < panelRect.bottom + 8) {
        const rightEdge = p.x > W - 215 ? p.x : p.x + w;
        if (rightEdge > panelRect.left - 12) {
          l.el.style.display = 'none';
          continue;
        }
      }

      // nudge crowded central labels outward so the core stays readable
      let bx = p.x, by = p.y;
      const dxc = p.x - W * 0.5, dyc = p.y - H * 0.5;
      const rc = Math.hypot(dxc, dyc);
      if (rc < 230 && rc > 1) {
        const push = (230 - rc) * 0.22;
        bx += (dxc / rc) * push;
        by += (dyc / rc) * push;
      }
      const flip = bx > W - 215;
      let chosen = null;
      const offsets = [0, 34, -34, 68, -68, 102, -102];
      for (const dy of offsets) {
        const y = by + dy;
        if (y < topLimit || y > H - 30) continue;
        let left = flip ? bx - w : bx;
        left = clamp(left, 8, Math.max(8, W - w - 8));
        const rect = { x: left - 8, y: y - h / 2 - 3, w: w + 16, h: h + 8 };
        let hit = false;
        for (const r of placed) {
          if (rect.x < r.x + r.w - 2 && rect.x + rect.w > r.x + 2 &&
              rect.y < r.y + r.h - 2 && rect.y + rect.h > r.y + 2) {
            hit = true;
            break;
          }
        }
        if (!hit) { chosen = { y, left, rect }; break; }
      }
      if (!chosen) {
        l.el.style.display = 'none';
        continue;
      }
      placed.push(chosen.rect);
      l.el.style.display = 'block';
      l.el.classList.toggle('ghost', ghost);
      l.el.classList.toggle('flip', flip);
      const actualW = l.el.offsetWidth || w;
      l.w = actualW;
      let left = chosen.left;
      if (left + actualW > W - 8) left = Math.max(8, W - actualW - 8);
      l.el.style.left = left.toFixed(1) + 'px';
      l.el.style.top = chosen.y.toFixed(1) + 'px';
      let op = clamp(1.25 - p.w / 6000, 0.62, 1);
      if (p.w > 3200) op *= 0.75;
      if (universeStage) op = l.enterStage ? 1 : 0.90;
      l.el.style.opacity = op.toFixed(2);
      l.el.style.zIndex = String(100 - Math.floor(p.w / 20));
    }
  }

  /* ---------------- focus / info ---------------- */
  const infoCard = $('#infoCard');
  function openInfo(item) {
    $('#infoKicker').textContent =
      item.kind === 'void' ? 'VOID' :
      item.kind === 'wall' ? 'GALAXY WALL' :
      item.kind === 'zone' ? 'ZONE OF AVOIDANCE' :
      item.kind === 'center' ? 'HOME GALAXY' : 'SUPERCLUSTER';
    $('#infoTitle').textContent = cleanName(item.zh);
    $('#infoEn').textContent = cleanName(item.en);
    $('#infoMeta').textContent = item.kind === 'center'
      ? '银河系 · 本星系群 · 拉尼亚凯亚超星系团'
      : `距离 ${distText(item.d)} · 赤道坐标 J2000`;
    $('#infoBlurb').textContent = item.blurb || '';
    infoCard.hidden = false;
    clearTimeout(openInfo._t);
  }
  $('#infoClose').addEventListener('click', () => { infoCard.hidden = true; });

  function enterDetail(level) {
    if (!window.DetailApp || !window.Warp) return;
    if (document.body.classList.contains('detail-open')) return;
    if (window.Warp.busy) return;
    const ic = $('#infoCard');
    if (ic) ic.hidden = true;
    const modal = $('#sourcesModal');
    if (modal) modal.hidden = true;
    const label = level === 'solar' ? '进入太阳系' :
      level === 'virgo' ? '进入室女座超星系团' : '进入银河系';
    cosmicSaved = {
      theta: cam.theta,
      phi: cam.phi,
      radius: cam.radius,
      target: cam.target.slice(),
    };
    // first half of the warp: dive toward the Virgo Supercluster
    desired.target = [0, 0, 0];
    desired.radius = Math.max(55, cam.radius * 0.11);
    holdUntil = performance.now() + 4000;
    window.Warp.play(label, () => {
      document.body.classList.add('detail-open');
      window.DetailApp.open(level);
    });
  }

  function focusLabel(item) {
    const p = item.pos;
    const d = Math.hypot(p[0], p[1], p[2]);
    desired.target = [p[0], p[1], p[2]];
    if (item.kind === 'center') {
      desired.target = [0, 0, 0];
      desired.radius = 1050;
    } else if (item.kind === 'zone') {
      desired.radius = 1500;
    } else {
      desired.radius = clamp(d * 2.1, 170, 110000);
    }
    if (d > 1) {
      desired.theta = Math.atan2(p[1], p[0]) - 0.38;
      desired.phi = clamp(Math.acos(clamp(p[2] / d, -1, 1)), 0.18, Math.PI - 0.18);
      if (Math.abs(desired.phi - Math.PI / 2) < 0.12) desired.phi = Math.PI / 2 - 0.28;
    }
    if (item.d > state.maxDist) {
      state.maxDist = clamp(item.d + 200, 1000, UNIVERSE_R);
      syncUniverseRange();
      updateCounts();
    }
    holdUntil = performance.now() + 7000;
    openInfo(item);
    hideHint();
  }

  /* ---------------- rendering ---------------- */
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    gl.viewport(0, 0, canvas.width, canvas.height);
    mat4Perspective(projMat, 42 * DEG, canvas.width / canvas.height, 1.5, 320000);
  }

  function drawBackground() {
    const b = programs.bg;
    gl.disable(gl.BLEND);
    gl.useProgram(b.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers.bg);
    gl.enableVertexAttribArray(b.attribs.aPos);
    gl.vertexAttribPointer(b.attribs.aPos, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function drawGrid() {
    if (!state.showGrid) return;
    const p = programs.line;
    gl.useProgram(p.program);
    gl.uniformMatrix4fv(p.uniforms.uVP, false, viewProj);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers.lines);
    const stride = 7 * 4;
    bindAttr(p.attribs.aPos, buffers.lines, 3, stride, 0);
    bindAttr(p.attribs.aColor, buffers.lines, 4, stride, 12);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.LINES, 0, buffers.lineCount);
  }

  function drawGlows() {
    const p = programs.sprite;
    gl.useProgram(p.program);
    gl.uniformMatrix4fv(p.uniforms.uView, false, viewMat);
    gl.uniformMatrix4fv(p.uniforms.uProj, false, projMat);
    gl.uniform1f(p.uniforms.uAlpha, 0.115);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers.glows);
    const stride = 9 * 4;
    bindAttr(p.attribs.aCenter, buffers.glows, 3, stride, 0);
    bindAttr(p.attribs.aCorner, buffers.glows, 2, stride, 12);
    bindAttr(p.attribs.aColor, buffers.glows, 3, stride, 20);
    bindAttr(p.attribs.aSize, buffers.glows, 1, stride, 32);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.drawArrays(gl.TRIANGLES, 0, buffers.glowCount);
  }

  function drawCloud(key, count, alpha, sizeScale = 1) {
    const b = buffers[key];
    if (!b || count <= 0) return;
    const p = programs.point;
    gl.useProgram(p.program);
    gl.uniformMatrix4fv(p.uniforms.uVP, false, viewProj);
    gl.uniform1f(p.uniforms.uPixelFactor, canvas.height * 0.95);
    gl.uniform1f(p.uniforms.uSizeScale, state.pointScale * 1.18 * sizeScale);
    gl.uniform1f(p.uniforms.uAlpha, alpha);
    const stride = 0;
    bindAttr(p.attribs.aPos, b.pos, 3, stride, 0);
    bindAttr(p.attribs.aColor, b.col, 3, stride, 0);
    bindAttr(p.attribs.aSize, b.size, 1, stride, 0);
    gl.drawArrays(gl.POINTS, 0, count);
  }

  function drawMilkyWay() {
    const p = programs.mw;
    gl.useProgram(p.program);
    gl.uniformMatrix4fv(p.uniforms.uView, false, viewMat);
    gl.uniformMatrix4fv(p.uniforms.uProj, false, projMat);
    const fade = smoothstep(90, 220, cam.radius);
    gl.uniform1f(p.uniforms.uAlpha, 0.62 * (0.72 + 0.28 * fade));
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers.mw);
    const stride = 9 * 4;
    bindAttr(p.attribs.aCenter, buffers.mw, 3, stride, 0);
    bindAttr(p.attribs.aCorner, buffers.mw, 2, stride, 12);
    bindAttr(p.attribs.aColor, buffers.mw, 3, stride, 20);
    bindAttr(p.attribs.aSize, buffers.mw, 1, stride, 32);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  function render() {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.006, 0.010, 0.024, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    drawBackground();

    const eye = cameraEye();
    const up = [0, 0, 1];
    mat4LookAt(viewMat, eye, cam.target, up);
    mat4Multiply(viewProj, projMat, viewMat);

    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);

    drawGlows();
    drawGrid();

    const mainCount = upperBound(mainCloud.dist, state.maxDist);
    const realCount = realCloud ? upperBound(realCloud.dist, state.maxDist) : 0;

    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    const outerCount = outerCloud ? upperBound(outerCloud.dist, state.maxDist) : 0;
    const outerAlpha = smoothstep(1050, 2600, state.maxDist) * 0.82 * state.brightness;
    if (outerCount > 0) drawCloud('outer', outerCount, outerAlpha, 1.8);
    drawCloud('main', mainCount, 0.66 * state.brightness);
    if (state.showReal) drawCloud('real', realCount, 0.95);
    drawMilkyWay();

    gl.disable(gl.BLEND);
  }

  /* ---------------- interaction ---------------- */
  function toLocalPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return [(clientX - rect.left) / rect.width, (clientY - rect.top) / rect.height];
  }

  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const pts = [...pointers.values()];
      pinchStart = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchRadius = desired.radius;
      dragging = false;
      return;
    }
    dragging = true;
    dragMode = (e.button === 2 || e.shiftKey) ? 'pan' : 'orbit';
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.classList.add('dragging');
    hideHint();
  });

  canvas.addEventListener('pointermove', (e) => {
    if (pointers.has(e.pointerId)) {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (pointers.size === 2) {
      const pts = [...pointers.values()];
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (pinchStart > 0) {
        desired.radius = clamp(pinchRadius * (pinchStart / Math.max(1, d)), 90, 180000);
        syncMaxDistForCamera();
      }
      return;
    }
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;

    if (dragMode === 'pan') {
      const b = cameraBasis();
      const s = cam.radius * 0.00115;
      desired.target[0] -= (b.right[0] * dx - b.up[0] * dy) * s;
      desired.target[1] -= (b.right[1] * dx - b.up[1] * dy) * s;
      desired.target[2] -= (b.right[2] * dx - b.up[2] * dy) * s;
      // keep the focus near the sphere
      const tr = Math.hypot(desired.target[0], desired.target[1], desired.target[2]);
      if (tr > 1100) {
        const f = 1100 / tr;
        desired.target[0] *= f; desired.target[1] *= f; desired.target[2] *= f;
      }
    } else {
      desired.theta -= dx * 0.0052;
      desired.phi = clamp(desired.phi - dy * 0.0048, 0.075, Math.PI - 0.075);
      holdUntil = performance.now() + 2500;
    }
  });

  function endPointer(e) {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinchStart = 0;
    if (pointers.size === 0) {
      dragging = false;
      dragMode = null;
      canvas.classList.remove('dragging');
    }
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('click', (e) => {
    if (performance.now() - downT > 550) return;
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) return;
    infoCard.hidden = true;
  });
  canvas.addEventListener('pointerleave', (e) => {
    if (pointers.size === 0) {
      dragging = false;
      canvas.classList.remove('dragging');
    }
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = Math.exp(e.deltaY * 0.0011);
    desired.radius = clamp(desired.radius * factor, 90, 180000);
    syncMaxDistForCamera();
    holdUntil = performance.now() + 2500;
    hideHint();
  }, { passive: false });

  function resetView() {
    desired.target = [0, 0, 0];
    if (state.stage === 'universe') {
      desired.theta = -0.78;
      desired.phi = 1.02;
      desired.radius = 110000;
      state.maxDist = UNIVERSE_R;
    } else {
      desired.theta = -0.86;
      desired.phi = 0.90;
      desired.radius = 2240;
      state.maxDist = 1000;
    }
    syncUniverseRange();
    updateCounts();
    holdUntil = 0;
    infoCard.hidden = true;
    document.querySelectorAll('#views button').forEach((b) => {
      b.classList.toggle('on', b.dataset.view === (state.stage === 'universe' ? 'universe' : 'iso'));
    });
  }

  function setView(kind) {
    if (kind === 'universe') {
      applyStage('universe', true);
      desired.phi = 1.02;
      desired.theta = -0.78;
      desired.radius = 110000;
    } else if (kind === 'top') {
      applyStage('laniakea', false);
      desired.phi = 0.1;
      desired.theta = -Math.PI / 2;
      desired.radius = 2750;
    } else if (kind === 'side') {
      applyStage('laniakea', false);
      desired.phi = Math.PI / 2;
      desired.theta = -Math.PI / 2;
      desired.radius = 2850;
    } else {
      applyStage('laniakea', false);
      desired.phi = 0.90;
      desired.theta = -0.86;
      desired.radius = 2240;
    }
    desired.target = [0, 0, 0];
    syncUniverseRange();
    updateCounts();
    holdUntil = performance.now() + 1200;
  }

  /* ---------------- UI bindings ---------------- */
  function bindUI() {
    const range = $('#range');
    const rangeVal = $('#rangeVal');
    const bright = $('#bright');
    const brightVal = $('#brightVal');
    const dot = $('#dotsize');
    const dotVal = $('#dotsizeVal');

    function fillRange(input) {
      const p = (input.value - input.min) / (input.max - input.min) * 100;
      input.style.setProperty('--p', p + '%');
    }

    range.addEventListener('input', () => {
      state.maxDist = Number(range.value);
      rangeVal.textContent = (state.maxDist / 100).toFixed(1) + ' 亿光年';
      fillRange(range);
      updateCounts();
    });
    bright.addEventListener('input', () => {
      state.brightness = Number(bright.value) / 100;
      brightVal.textContent = bright.value + '%';
      fillRange(bright);
    });
    dot.addEventListener('input', () => {
      state.pointScale = Number(dot.value) / 100;
      dotVal.textContent = dot.value + '%';
      fillRange(dot);
    });

    document.querySelectorAll('#views button').forEach((b) => {
      b.addEventListener('click', () => {
        document.querySelectorAll('#views button').forEach((x) => x.classList.remove('on'));
        b.classList.add('on');
        setView(b.dataset.view);
      });
    });

    document.querySelectorAll('[data-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.toggle;
        const map = { labels: 'showLabels', grid: 'showGrid', real: 'showReal', rotate: 'autoRotate' };
        state[map[key]] = !state[map[key]];
        btn.classList.toggle('on', state[map[key]]);
        if (key === 'rotate') holdUntil = 0;
      });
    });

    $('#btnReset').addEventListener('click', resetView);
    $('#btnEnterGalaxy').addEventListener('click', () => enterDetail('virgo'));

    const modal = $('#sourcesModal');
    const openSources = () => { modal.hidden = false; };
    $('#btnSources').addEventListener('click', openSources);
    const sourcesAlt = $('#btnSourcesAlt');
    if (sourcesAlt) sourcesAlt.addEventListener('click', openSources);
    modal.querySelectorAll('[data-close-modal]').forEach((el) => {
      el.addEventListener('click', () => { modal.hidden = true; });
    });
    window.addEventListener('keydown', (e) => {
      if (document.body.classList.contains('detail-open')) {
        if (e.key === 'Escape') {
          const m = $('#sourcesModal');
          if (m) m.hidden = true;
        }
        return;
      }
      if (e.key === 'Escape') {
        modal.hidden = true;
        infoCard.hidden = true;
      }
      if (e.key.toLowerCase() === 'r') resetView();
      if (e.key === ' ') {
        e.preventDefault();
        state.autoRotate = !state.autoRotate;
        document.querySelector('[data-toggle="rotate"]').classList.toggle('on', state.autoRotate);
      }
    });

    const fab = $('#fabPanel');
    const setPanel = (open) => {
      $('#panel').classList.toggle('open', open);
      if (fab) fab.style.display = open ? 'none' : '';
    };
    $('#btnPanel').addEventListener('click', () => {
      setPanel(!$('#panel').classList.contains('open'));
    });
    if (fab) fab.addEventListener('click', () => setPanel(true));
    const panelClose = $('#panelClose');
    if (panelClose) panelClose.addEventListener('click', () => setPanel(false));

    fillRange(range);
    fillRange(bright);
    fillRange(dot);
    updateCounts();
  }

  /* ---------------- boot ---------------- */
  function upperBound(arr, v) {
    let lo = 0, hi = arr.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (arr[mid] <= v) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  function setProgress(pct, note) {
    if (loaderBar) loaderBar.style.width = pct + '%';
    if (note && loaderNote) loaderNote.textContent = note;
  }

  function applyUrlState() {
    const q = new URLSearchParams(location.search);
    if (q.get('noreal') === '1') {
      state.showReal = false;
      const t = document.querySelector('[data-toggle="real"]');
      if (t) t.classList.remove('on');
    }
    if (q.get('nolabels') === '1') {
      state.showLabels = false;
      const t = document.querySelector('[data-toggle="labels"]');
      if (t) t.classList.remove('on');
    }
    const v = q.get('view');
    if (v === 'top' || v === 'side' || v === 'iso' || v === 'universe') {
      setView(v);
      document.querySelectorAll('#views button').forEach((b) => {
        b.classList.toggle('on', b.dataset.view === v);
      });
    }
    const f = (q.get('focus') || '').toLowerCase();
    if (f) {
      const item = labels.find((l) => l.en.toLowerCase().includes(f) || l.zh.includes(f));
      if (item) focusLabel(item);
    }
    if (q.get('panel') === '1') {
      $('#panel').classList.add('open');
      const fab = $('#fabPanel');
      if (fab) fab.style.display = 'none';
    }
    if (q.get('sources') === '1') $('#sourcesModal').hidden = false;
  }

  function hideHint() {
    const h = $('#hint');
    if (h) h.classList.add('hide');
  }

  async function boot() {
    try {
      setProgress(8, '载入 2MRS 星系样本…');
      await sleep(90);

      setProgress(22, '放置超星系团节点…');
      buildNodes();
      await sleep(30);

      setProgress(42, '编织宇宙纤维…');
      buildFilaments();
      await sleep(30);

      setProgress(58, '生成星系壁与空洞…');
      buildWalls();
      buildField();
      await sleep(30);

      setProgress(74, '估算局部星系密度…');
      const { colors, sizes } = colorize();
      mainCloud = finalize(cloud, colors, sizes);

      const rc = { x: [], y: [], z: [], d: [], s: [] };
      const rCol = new Float32Array(DATA.real2mrs.length * 3);
      const rSize = new Float32Array(DATA.real2mrs.length);
      for (let i = 0; i < DATA.real2mrs.length; i++) {
        const [x, y, z, d] = DATA.real2mrs[i];
        rc.x.push(x); rc.y.push(y); rc.z.push(z); rc.d.push(d); rc.s.push(2.4);
        rCol[i * 3] = 1.0; rCol[i * 3 + 1] = 0.60; rCol[i * 3 + 2] = 0.40;
        rSize[i] = 2.4;
      }
      realCloud = finalize(rc, rCol, rSize);

      setProgress(88, '编译星图…');
      await sleep(30);
      initGL();
      resize();
      buildLabels();
      bindUI();
      applyUrlState();
      syncUniverseRange();
      updateCounts();
      setProgress(100, '准备就绪');
      await sleep(220);

      render();
      updateLabels();
      loader.classList.add('done');
      loader.style.display = 'none';
      document.body.dataset.ready = '1';
      requestAnimationFrame(loop);
      setTimeout(hideHint, 9000);

      const q = new URLSearchParams(location.search);
      const dl = q.get('detail');
      if ((dl === 'virgo' || dl === 'localgroup' || dl === 'galaxy' || dl === 'solar' || dl === 'm31' || dl === 'm33' || dl === 'lmc' || dl === 'smc') && window.DetailApp) {
        setTimeout(() => {
          document.body.classList.add('detail-open');
          window.DetailApp.open(dl);
        }, 120);
      } else if (q.get('enter')) {
        setTimeout(() => enterDetail(q.get('enter') === 'solar' ? 'solar' :
          q.get('enter') === 'galaxy' ? 'galaxy' : 'virgo'), 250);
      }

      console.log(`[cosmic-web] ${mainCloud.count} generated galaxies, ${realCloud.count} 2MRS galaxies`);
    } catch (err) {
      console.error(err);
      showFatal(err);
    }
  }

  function showFatal(err) {
    const div = document.createElement('div');
    div.className = 'webgl-error';
    div.innerHTML = `<div><b>无法启动 3D 渲染</b><br><br>${String(err.message || err)}<br><br>
      请使用支持 WebGL 的浏览器（Chrome / Edge / Firefox / Safari），并确认已开启硬件加速。</div>`;
    document.body.appendChild(div);
    loader.classList.add('done');
  }

  let lastT = 0;
  function loop(t) {
    if (document.body.classList.contains('detail-open')) {
      lastT = t;
      requestAnimationFrame(loop);
      return;
    }
    if (!lastT) lastT = t;
    const dt = Math.min(0.05, (t - lastT) / 1000);
    lastT = t;
    updateCamera(dt);
    render();
    updateLabels();
    requestAnimationFrame(loop);
  }

  window.addEventListener('resize', () => {
    if (!gl) return;
    resize();
  });

  window.addEventListener('detailclosed', () => {
    if (!cosmicSaved) return;
    cam.theta = cosmicSaved.theta;
    cam.phi = cosmicSaved.phi;
    cam.radius = cosmicSaved.radius;
    cam.target = cosmicSaved.target.slice();
    desired.theta = cam.theta;
    desired.phi = cam.phi;
    desired.radius = cam.radius;
    desired.target = cam.target.slice();
    cosmicSaved = null;
    holdUntil = performance.now() + 900;
  });

  window.__COSMIC__ = {
    get state() { return state; },
    get cloud() { return mainCloud; },
    get real() { return realCloud; },
    camera: cameraEye,
    reset: resetView,
    setStage: applyStage,
    enterLaniakea,
    enterUniverse,
  };

  boot();
})();
