/* ============================================================
   深度层级：银河系 · 太阳系
   A standalone overlay scene (own WebGL context) that sits on top
   of the cosmic-web view. Opened by app.js through DetailApp.
   ============================================================ */
(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const DEG = Math.PI / 180;
  const $ = (sel) => document.querySelector(sel);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

  const root = $('#detailRoot');
  const canvas = $('#detailCanvas');
  if (!root || !canvas) return;

  const labelLayer = $('#detailLabels');
  const panel = $('#detailPanel');
  const fab = $('#detailFab');
  const infoCard = $('#detailInfo');

  /* ---------------- warp transition ---------------- */
  const warpEl = $('#warp');
  const warpLabel = $('#warpLabel');
  let warping = false;

  const Warp = {
    get busy() { return warping; },
    play(label, midpoint, done) {
      if (warping) return false;
      warping = true;
      warpEl.classList.add('active');
      warpLabel.textContent = label;
      warpEl.style.opacity = '0';
      const start = performance.now();
      let didMid = false;
      const step = (now) => {
        const p = clamp((now - start) / 1100, 0, 1);
        warpEl.style.opacity = p < 0.33
          ? String(p / 0.33)
          : p < 0.55
            ? '1'
            : String(Math.max(0, 1 - (p - 0.55) / 0.45));
        if (!didMid && p >= 0.45) {
          didMid = true;
          try { if (midpoint) midpoint(); } catch (e) { console.error(e); }
        }
        if (p < 1) {
          requestAnimationFrame(step);
        } else {
          warpEl.classList.remove('active');
          warpEl.style.opacity = '0';
          warping = false;
          if (done) done();
        }
      };
      requestAnimationFrame(step);
      return true;
    },
  };
  window.Warp = Warp;

  /* ---------------- deterministic random ---------------- */
  let seed = 0x51f15e;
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

  /* ---------------- state ---------------- */
  const state = {
    open: false,
    level: 'galaxy',
    bright: 1,
    pointScale: 1,
    labels: true,
    rotate: true,
    orbits: true,
    moonLabels: true,
    focus: null,
  };

  const LEVELS = {
    virgo: {
      title: '室女座超星系团',
      eyebrow: 'VIRGO SUPERCLUSTER · 110 MILLION LIGHT-YEARS',
      panel: '室女座超星系团控制台',
      scale: '直径 ~1.1 亿光年 · 本星系群',
      hint: '拖动旋转 · 滚轮缩放 · 双击本星系群标签进入 · 缩小返回宇宙网',
      stats: [['≈100', '星系群 / 团'], ['1.1 亿光年', '超星系团直径'], ['~54 Mly', '本星系群距离']],
    },
    localgroup: {
      title: '本星系群',
      eyebrow: 'LOCAL GROUP · 10 MILLION LIGHT-YEARS',
      panel: '本星系群控制台',
      scale: '直径 ~1000 万光年 · 银河系 / 仙女座',
      hint: '拖动旋转 · 滚轮缩放 · 双击银河系标签进入 · 星系盘为示意放大',
      stats: [['~80', '成员星系'], ['~1000 万光年', '本星系群直径'], ['2.5 Mly', '银河—仙女座']],
    },
    galaxy: {
      title: '银河系',
      eyebrow: 'MILKY WAY · 100,000 LIGHT-YEARS',
      panel: '银河系控制台',
      scale: '直径 ~10 万光年',
      hint: '拖动旋转 · 滚轮缩放 · 双击太阳进入太阳系 · 缩小进入室女座超星系团',
      stats: [['≈15 万', '示意恒星'], ['10 万光年', '银河系直径'], ['8.2 kpc', '太阳轨道']],
    },
    solar: {
      title: '太阳系',
      eyebrow: 'SOLAR SYSTEM · OUR HOME STAR',
      panel: '太阳系控制台',
      scale: '真实距离与大小比例 · 海王星 30.1 AU',
      hint: '拖动旋转 · 滚轮朝光标放大 · 双击行星标签进入档案 · 缩小返回银河系',
      stats: [['8', '行星'], ['1', '恒星'], ['30.1 AU', '海王星轨道']],
    },
    m31: {
      title: '仙女座星系',
      eyebrow: 'M31 · ANDROMEDA GALAXY',
      panel: '仙女座星系控制台',
      scale: '直径 ~22 万光年 · 本星系群最大成员',
      hint: '拖动旋转 · 滚轮缩放 · 双击标签查看 · 缩小返回本星系群',
      stats: [['~1 万亿', '恒星估计'], ['22 万光年', '星系直径'], ['250 万光年', '距银河系']],
    },
    m33: {
      title: '三角座星系',
      eyebrow: 'M33 · TRIANGULUM GALAXY',
      panel: '三角座星系控制台',
      scale: '直径 ~6 万光年 · 絮状螺旋星系',
      hint: '拖动旋转 · 滚轮缩放 · 双击标签查看 · 缩小返回本星系群',
      stats: [['~400 亿', '恒星估计'], ['6 万光年', '星系直径'], ['270 万光年', '距银河系']],
    },
    lmc: {
      title: '大麦哲伦云',
      eyebrow: 'LARGE MAGELLANIC CLOUD',
      panel: '大麦哲伦云控制台',
      scale: '直径 ~1.4 万光年 · 银河系卫星星系',
      hint: '拖动旋转 · 滚轮缩放 · 双击标签查看 · 缩小返回本星系群',
      stats: [['~300 亿', '恒星估计'], ['1.4 万光年', '星系直径'], ['16 万光年', '距银河系']],
    },
    smc: {
      title: '小麦哲伦云',
      eyebrow: 'SMALL MAGELLANIC CLOUD',
      panel: '小麦哲伦云控制台',
      scale: '直径 ~7,000 光年 · 银河系卫星星系',
      hint: '拖动旋转 · 滚轮缩放 · 双击标签查看 · 缩小返回本星系群',
      stats: [['~30 亿', '恒星估计'], ['7,000 光年', '星系直径'], ['20 万光年', '距银河系']],
    },
  };

  const VIRGO_VIEW_TARGET = [-9, -3, 0];
  const LOCAL_GROUP_VIEW_TARGET = [0.9, 0, 0];
  const BRANCH_LEVELS = {
    m31: { title: '仙女座星系', target: [2.5, 0.20, 0.10], theta: -0.78, phi: 0.84, radius: 1.55 },
    m33: { title: '三角座星系', target: [2.82, -0.48, 0.22], theta: -0.92, phi: 0.88, radius: 0.88 },
    lmc: { title: '大麦哲伦云', target: [0.18, 0.12, 0.03], theta: -1.02, phi: 0.90, radius: 0.30 },
    smc: { title: '小麦哲伦云', target: [0.24, -0.10, 0.06], theta: -1.02, phi: 0.90, radius: 0.22 },
  };

  const cams = {
    virgo: {
      theta: -0.92, phi: 0.86, radius: 86, target: VIRGO_VIEW_TARGET.slice(),
      desired: { theta: -0.92, phi: 0.86, radius: 86, target: VIRGO_VIEW_TARGET.slice() },
      def: { theta: -0.92, phi: 0.86, radius: 86 },
      min: 16, max: 170, speed: 0.022,
    },
    localgroup: {
      theta: -0.86, phi: 0.90, radius: 5.8, target: LOCAL_GROUP_VIEW_TARGET.slice(),
      desired: { theta: -0.86, phi: 0.90, radius: 5.8, target: LOCAL_GROUP_VIEW_TARGET.slice() },
      def: { theta: -0.86, phi: 0.90, radius: 5.8 },
      min: 1.8, max: 26, speed: 0.020,
    },
    galaxy: {
      theta: -0.82, phi: 0.86, radius: 42, target: [0, 0, 0],
      desired: { theta: -0.82, phi: 0.86, radius: 42, target: [0, 0, 0] },
      def: { theta: -0.82, phi: 0.86, radius: 42 },
      min: 3.5, max: 220, speed: 0.026,
    },
    solar: {
      theta: -1.1, phi: 0.82, radius: 95, target: [0, 0, 0],
      desired: { theta: -1.1, phi: 0.82, radius: 95, target: [0, 0, 0] },
      def: { theta: -1.1, phi: 0.82, radius: 95 },
      min: 0.00008, max: 260, speed: 0.022,
    },
    m31: {
      theta: -0.78, phi: 0.84, radius: 1.55, target: [2.5, 0.20, 0.10],
      desired: { theta: -0.78, phi: 0.84, radius: 1.55, target: [2.5, 0.20, 0.10] },
      def: { theta: -0.78, phi: 0.84, radius: 1.55 },
      min: 0.55, max: 5.0, speed: 0.018,
    },
    m33: {
      theta: -0.92, phi: 0.88, radius: 0.88, target: [2.82, -0.48, 0.22],
      desired: { theta: -0.92, phi: 0.88, radius: 0.88, target: [2.82, -0.48, 0.22] },
      def: { theta: -0.92, phi: 0.88, radius: 0.88 },
      min: 0.28, max: 3.0, speed: 0.018,
    },
    lmc: {
      theta: -1.02, phi: 0.90, radius: 0.30, target: [0.18, 0.12, 0.03],
      desired: { theta: -1.02, phi: 0.90, radius: 0.30, target: [0.18, 0.12, 0.03] },
      def: { theta: -1.02, phi: 0.90, radius: 0.30 },
      min: 0.09, max: 1.2, speed: 0.018,
    },
    smc: {
      theta: -1.02, phi: 0.90, radius: 0.22, target: [0.24, -0.10, 0.06],
      desired: { theta: -1.02, phi: 0.90, radius: 0.22, target: [0.24, -0.10, 0.06] },
      def: { theta: -1.02, phi: 0.90, radius: 0.22 },
      min: 0.07, max: 0.9, speed: 0.018,
    },
  };

  const CONFIG = {
    virgo: { near: 0.05, far: 1200 },
    localgroup: { near: 0.002, far: 120 },
    galaxy: { near: 0.02, far: 1400 },
    solar: { near: 0.0000001, far: 5000 },
    m31: { near: 0.0008, far: 60 },
    m33: { near: 0.0004, far: 40 },
    lmc: { near: 0.0001, far: 20 },
    smc: { near: 0.00008, far: 16 },
  };

  // Zooming out past these radii continues into the next larger level.
  const AUTO_OUT_RADIUS = { solar: 240, galaxy: 150, localgroup: 24, virgo: 140, m31: 4.5, m33: 2.6, lmc: 1.0, smc: 0.75 };

  function activeCam() { return cams[state.level]; }

  /* ---------------- mat4 ---------------- */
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
  function mat4Identity() {
    return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  }
  function mat4Translation(x, y, z) {
    return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  }
  function mat4Scale(x, y, z) {
    return new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]);
  }
  function mat4RotationX(a) {
    const c = Math.cos(a), s = Math.sin(a);
    return new Float32Array([
      1, 0, 0, 0,
      0, c, s, 0,
      0, -s, c, 0,
      0, 0, 0, 1,
    ]);
  }
  function mat4RotationZ(a) {
    const c = Math.cos(a), s = Math.sin(a);
    return new Float32Array([
      c, s, 0, 0,
      -s, c, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1,
    ]);
  }
  function planetModel(p, spin) {
    const s = p.size * (p.focusScale || 1);
    const ax = p.axes || [1, 1, 1];
    let m = mat4Translation(p.pos[0], p.pos[1], p.pos[2]);
    m = mat4Multiply(new Float32Array(16), m, mat4RotationZ(spin));
    m = mat4Multiply(new Float32Array(16), m, mat4RotationX(p.tilt * DEG));
    m = mat4Multiply(new Float32Array(16), m, mat4Scale(s * ax[0], s * ax[1], s * ax[2]));
    return m;
  }
  function ringModel(p) {
    const s = p.size * (p.focusScale || 1);
    let m = mat4Translation(p.pos[0], p.pos[1], p.pos[2]);
    m = mat4Multiply(new Float32Array(16), m, mat4RotationX(p.tilt * DEG));
    m = mat4Multiply(new Float32Array(16), m, mat4Scale(s, s, s));
    return m;
  }

  /* ---------------- galaxy model ---------------- */
  const GAL_R = 15.5;
  const SUN = [8.2, 0, 0.02];
  const GLOBULARS = [
    {
      id: 'm13',
      zh: 'M13',
      en: '武仙座球状星团',
      pos: [5.44, 4.60, 4.65],
      sub: '~2.2 万光年 · 球状星团',
      meta: '银河系银晕 · 约 30 万颗恒星',
      blurb: 'M13 是北天最明亮的球状星团之一，位于武仙座方向，距离地球约 2.2 万光年，包含数十万颗老年恒星。',
    },
    {
      id: 'm5',
      zh: 'M5',
      en: '巨蛇座球状星团',
      pos: [3.08, 0.35, 5.47],
      sub: '~2.45 万光年 · 球状星团',
      meta: '银河系银晕 · 古老球状星团',
      blurb: 'M5 是巨蛇座中的明亮球状星团，距离地球约 2.45 万光年，是银河系最古老的球状星团之一。',
    },
  ];
  const BAR_ANGLE = 0.42;
  const ARM_PITCH = 0.21;
  const ARM_START = 4.0;
  const ARM_BASE = [
    BAR_ANGLE,
    BAR_ANGLE + Math.PI,
    BAR_ANGLE + Math.PI / 2,
    BAR_ANGLE + Math.PI * 1.5,
  ];

  function armAngle(arm, r) {
    return ARM_BASE[arm] + Math.log(Math.max(r, ARM_START) / ARM_START) / Math.tan(ARM_PITCH);
  }
  function armPoint(arm, r) {
    const a = armAngle(arm, r);
    return [Math.cos(a) * r, Math.sin(a) * r, 0.04];
  }

  const VIRGO_LOCAL = [-48, -22, -6];
  const VIRGO_GROUPS = [
    { name: '室女座星系团', pos: [0, 0, 0], sigma: 7.2, n: 3600, color: [1.0, 0.78, 0.48], glow: 5.5 },
    { name: '本星系群', pos: VIRGO_LOCAL, sigma: 2.2, n: 300, color: [0.58, 0.82, 1.0], glow: 2.3 },
    { name: 'M81 群', pos: [-28, 18, 6], sigma: 2.8, n: 240, color: [0.66, 0.78, 1.0], glow: 1.8 },
    { name: '半人马座 A 群', pos: [-20, -30, 2], sigma: 3.1, n: 260, color: [1.0, 0.70, 0.46], glow: 2.0 },
    { name: '天炉座星系团', pos: [20, -28, 6], sigma: 4.2, n: 440, color: [0.82, 0.72, 1.0], glow: 2.7 },
    { name: 'M101 群', pos: [8, 24, 4], sigma: 2.5, n: 180, color: [0.70, 0.84, 1.0], glow: 1.6 },
    { name: '狮子座 I 群', pos: [-14, 22, 2], sigma: 2.4, n: 160, color: [0.76, 0.78, 1.0], glow: 1.5 },
  ];

  const LOCAL_GROUP_MEMBERS = {
    mw: [0, 0, 0],
    m31: [2.5, 0.20, 0.10],
    m33: [2.82, -0.48, 0.22],
    lmc: [0.18, 0.12, 0.03],
    smc: [0.24, -0.10, 0.06],
    m32: [2.32, 0.12, 0.04],
    m110: [2.70, -0.08, 0.12],
  };

  function buildLocalGroupScene() {
    const cloud = { pos: [], col: [], size: [] };
    const dust = { pos: [], col: [], size: [] };
    const glows = [];
    const corners = [[-1, -1], [1, -1], [-1, 1], [1, -1], [1, 1], [-1, 1]];
    const addPoint = (x, y, z, c, s) => {
      cloud.pos.push(x, y, z);
      cloud.col.push(c[0], c[1], c[2]);
      cloud.size.push(s);
    };
    const addDust = (x, y, z, s) => {
      dust.pos.push(x, y, z);
      dust.col.push(0.025, 0.014, 0.012);
      dust.size.push(s);
    };
    const addGlow = (center, size, color) => {
      for (const c of corners) glows.push(center[0], center[1], center[2], c[0], c[1], color[0], color[1], color[2], size);
    };

    const addSpiral = (center, radius, cfg) => {
      const { n, arms, phase, twist, spread, tilt, roll, thickness } = cfg;
      const cs = Math.cos(roll), sn = Math.sin(roll);
      const ct = Math.cos(tilt), st = Math.sin(tilt);
      const place = (x, y, z) => {
        const xr = x * cs - y * sn;
        const yr = x * sn + y * cs;
        return [center[0] + xr, center[1] + yr * ct, center[2] + yr * st + z];
      };
      const armPoint = (t) => {
        const arm = Math.floor(rand() * arms);
        const rr = radius * (0.12 + 0.88 * Math.pow(t, 0.66));
        const th = arm * TAU / arms + phase + t * twist + gauss() * spread;
        return [Math.cos(th) * rr, Math.sin(th) * rr, gauss() * radius * thickness * (0.35 + 0.65 * t)];
      };

      // old bulge / central concentration
      for (let i = 0; i < n * 0.18; i++) {
        const rr = Math.abs(gauss()) * radius * 0.17;
        const a = rand() * TAU;
        const b = Math.acos(rand() * 2 - 1);
        const x = rr * Math.sin(b) * Math.cos(a);
        const y = rr * Math.sin(b) * Math.sin(a);
        const z = rr * Math.cos(b) * 0.62;
        const p = place(x, y, z);
        const mix = rand();
        addPoint(p[0], p[1], p[2], [
          cfg.core[0] * (0.70 + mix * 0.30),
          cfg.core[1] * (0.66 + mix * 0.30),
          cfg.core[2] * (0.60 + mix * 0.28),
        ], 0.005 + rand() * 0.010);
      }

      // central bar (Milky Way)
      if (cfg.bar) {
        for (let i = 0; i < n * 0.06; i++) {
          const x = (rand() * 2 - 1) * radius * 0.56;
          const y = gauss() * radius * 0.075;
          const z = gauss() * radius * 0.035;
          const p = place(x, y, z);
          const mix = rand();
          addPoint(p[0], p[1], p[2], [
            cfg.core[0] * (0.82 + mix * 0.18),
            cfg.core[1] * (0.74 + mix * 0.20),
            cfg.core[2] * (0.56 + mix * 0.20),
          ], 0.005 + rand() * 0.009);
        }
      }

      // disk + logarithmic spiral arms
      for (let i = 0; i < n; i++) {
        let x, y, z;
        if (rand() < cfg.armFrac) {
          const q = armPoint(Math.pow(rand(), 0.55));
          x = q[0]; y = q[1]; z = q[2];
        } else {
          const rr = radius * Math.sqrt(rand()) * 0.94;
          const th = rand() * TAU;
          x = Math.cos(th) * rr;
          y = Math.sin(th) * rr;
          z = gauss() * radius * thickness * 0.55;
        }
        const p = place(x, y, z);
        const mix = rand();
        const hii = rand() < cfg.hiiFrac;
        addPoint(p[0], p[1], p[2], hii ? [1.0, 0.42, 0.62] : [
          cfg.disk[0] * (0.62 + mix * 0.38) + cfg.core[0] * (1 - mix) * 0.24,
          cfg.disk[1] * (0.62 + mix * 0.34) + cfg.core[1] * (1 - mix) * 0.20,
          cfg.disk[2] * (0.62 + mix * 0.32) + cfg.core[2] * (1 - mix) * 0.16,
        ], hii ? 0.009 + rand() * 0.010 : 0.006 + rand() * 0.012);
      }

      // bright HII / star-forming knots
      for (let i = 0; i < n * cfg.hii; i++) {
        const q = armPoint(Math.pow(rand(), 0.45));
        const p = place(q[0] * (0.92 + rand() * 0.08), q[1] * (0.92 + rand() * 0.08), q[2]);
        addPoint(p[0], p[1], p[2], [1.0, 0.56, 0.72], 0.010 + rand() * 0.014);
      }

      // dust lanes slightly inside the arms
      for (let i = 0; i < n * cfg.dust; i++) {
        const q = armPoint(Math.pow(rand(), 0.62));
        const p = place(q[0] * (0.78 + rand() * 0.10), q[1] * (0.78 + rand() * 0.10), q[2] * 0.4);
        addDust(p[0], p[1], p[2], 0.006 + rand() * 0.014);
      }

      // halo / globular clusters
      for (let i = 0; i < n * 0.035; i++) {
        const rr = radius * (0.55 + rand() * 0.8);
        const a = rand() * TAU;
        const b = Math.acos(rand() * 2 - 1);
        const p = place(rr * Math.sin(b) * Math.cos(a), rr * Math.sin(b) * Math.sin(a), rr * Math.cos(b) * 0.7);
        addPoint(p[0], p[1], p[2], [0.82, 0.68, 0.48], 0.004 + rand() * 0.008);
      }

      addGlow(center, radius * 0.68, cfg.core);
      addGlow(center, radius * 1.55, cfg.disk);
    };

    addSpiral(LOCAL_GROUP_MEMBERS.mw, 0.58, {
      n: 5200, arms: 4, phase: 0.35, twist: 3.2, spread: 0.14, tilt: 0.38, roll: 0.20, thickness: 0.018,
      core: [1.0, 0.78, 0.46], disk: [0.56, 0.76, 1.0], armFrac: 0.74, hiiFrac: 0.035, hii: 0.045, dust: 0.050, bar: true,
    });
    addSpiral(LOCAL_GROUP_MEMBERS.m31, 0.82, {
      n: 6500, arms: 2, phase: 1.1, twist: 2.9, spread: 0.12, tilt: 1.02, roll: 0.55, thickness: 0.014,
      core: [1.0, 0.80, 0.52], disk: [0.70, 0.82, 1.0], armFrac: 0.78, hiiFrac: 0.030, hii: 0.035, dust: 0.040, bar: false,
    });
    addSpiral(LOCAL_GROUP_MEMBERS.m33, 0.33, {
      n: 2300, arms: 2, phase: 2.1, twist: 3.8, spread: 0.22, tilt: 0.28, roll: -0.55, thickness: 0.020,
      core: [0.90, 0.78, 0.62], disk: [0.52, 0.76, 1.0], armFrac: 0.68, hiiFrac: 0.055, hii: 0.070, dust: 0.035, bar: false,
    });

    // dwarf satellites: LMC, SMC, M32, M110 and a few distant dwarfs
    const dwarfs = [
      [LOCAL_GROUP_MEMBERS.lmc, 0.085, 1200, [0.56, 0.78, 1.0]],
      [LOCAL_GROUP_MEMBERS.smc, 0.065, 800, [0.62, 0.80, 1.0]],
      [LOCAL_GROUP_MEMBERS.m32, 0.045, 160, [0.92, 0.76, 0.52]],
      [LOCAL_GROUP_MEMBERS.m110, 0.065, 190, [0.86, 0.74, 0.54]],
      [[-1.6, 0.7, 0.5], 0.04, 80, [0.64, 0.78, 0.96]],
      [[-2.1, -0.8, -0.3], 0.035, 60, [0.66, 0.78, 0.94]],
    ];
    for (const [center, sigma, n, color] of dwarfs) {
      for (let i = 0; i < n; i++) {
        addPoint(
          center[0] + gauss() * sigma,
          center[1] + gauss() * sigma,
          center[2] + gauss() * sigma * 0.6,
          [color[0] * (0.7 + rand() * 0.3), color[1] * (0.7 + rand() * 0.3), color[2] * (0.7 + rand() * 0.3)],
          0.004 + rand() * 0.010
        );
      }
      addGlow(center, sigma * 1.4, color);
    }

    // LMC/SMC bars and irregular star-forming knots
    const dwarfBars = [
      [LOCAL_GROUP_MEMBERS.lmc, 0.11, 0.18, 900, [0.72, 0.86, 1.0]],
      [LOCAL_GROUP_MEMBERS.smc, 0.085, -0.42, 620, [0.76, 0.88, 1.0]],
    ];
    for (const [center, halfLen, angle, n, color] of dwarfBars) {
      const ca = Math.cos(angle), sa = Math.sin(angle);
      for (let i = 0; i < n; i++) {
        const along = (rand() * 2 - 1) * halfLen;
        const thin = gauss() * halfLen * 0.16;
        addPoint(
          center[0] + ca * along - sa * thin,
          center[1] + sa * along + ca * thin,
          center[2] + gauss() * halfLen * 0.10,
          [color[0] * (0.65 + rand() * 0.35), color[1] * (0.65 + rand() * 0.35), color[2] * (0.65 + rand() * 0.35)],
          0.004 + rand() * 0.009
        );
      }
      addGlow(center, halfLen * 0.9, color);
    }

    // background stars
    const bg = { pos: [], col: [], size: [] };
    for (let i = 0; i < 900; i++) {
      const r = 12 + rand() * 40;
      const ct = rand() * 2 - 1;
      const st = Math.sqrt(1 - ct * ct);
      const ph = rand() * TAU;
      bg.pos.push(r * st * Math.cos(ph), r * st * Math.sin(ph), r * ct);
      const b = 0.28 + rand() * 0.42;
      bg.col.push(b * 0.7, b * 0.82, b);
      bg.size.push(0.05 + rand() * 0.16);
    }

    return {
      cloud: {
        pos: new Float32Array(cloud.pos), col: new Float32Array(cloud.col),
        size: new Float32Array(cloud.size), count: cloud.size.length,
      },
      dust: {
        pos: new Float32Array(dust.pos), col: new Float32Array(dust.col),
        size: new Float32Array(dust.size), count: dust.size.length,
      },
      bg: {
        pos: new Float32Array(bg.pos), col: new Float32Array(bg.col),
        size: new Float32Array(bg.size), count: bg.size.length,
      },
      glows: new Float32Array(glows), glowsCount: glows.length / 9,
    };
  }

  function buildBranchCloud(level) {
    const spec = {
      m31: { r: 1.12 },
      m33: { r: 0.50 },
      lmc: { r: 0.145 },
      smc: { r: 0.115 },
    }[level];
    const target = BRANCH_LEVELS[level].target;
    const src = localGroupData.cloud;
    const pos = [], col = [], size = [];
    for (let i = 0; i < src.count; i++) {
      const x = src.pos[i * 3], y = src.pos[i * 3 + 1], z = src.pos[i * 3 + 2];
      if (Math.hypot(x - target[0], y - target[1], z - target[2]) > spec.r) continue;
      pos.push(x, y, z);
      col.push(src.col[i * 3], src.col[i * 3 + 1], src.col[i * 3 + 2]);
      size.push(src.size[i]);
    }
    return {
      pos: new Float32Array(pos),
      col: new Float32Array(col),
      size: new Float32Array(size),
      count: size.length,
    };
  }

  function buildVirgoScene() {
    const cloud = { pos: [], col: [], size: [] };
    const glows = [];
    const links = [];
    const corners = [[-1, -1], [1, -1], [-1, 1], [1, -1], [1, 1], [-1, 1]];
    const addPoint = (x, y, z, c, s) => {
      cloud.pos.push(x, y, z);
      cloud.col.push(c[0], c[1], c[2]);
      cloud.size.push(s);
    };
    const addGlow = (center, size, color) => {
      for (const c of corners) glows.push(center[0], center[1], center[2], c[0], c[1], color[0], color[1], color[2], size);
    };
    const addLink = (a, b, alpha) => {
      links.push(a[0], a[1], a[2], 0.38, 0.54, 0.95, alpha);
      links.push(b[0], b[1], b[2], 0.38, 0.54, 0.95, alpha);
    };

    for (const g of VIRGO_GROUPS) {
      for (let i = 0; i < g.n; i++) {
        const spread = g.name === '室女座星系团' ? 1.0 : 1.0;
        const x = g.pos[0] + gauss() * g.sigma * spread;
        const y = g.pos[1] + gauss() * g.sigma * spread;
        const z = g.pos[2] + gauss() * g.sigma * 0.62;
        const mix = rand();
        addPoint(x, y, z, [
          g.color[0] * (0.72 + mix * 0.28),
          g.color[1] * (0.72 + mix * 0.25),
          g.color[2] * (0.72 + mix * 0.22),
        ], 0.20 + rand() * 0.55);
      }
      addGlow(g.pos, g.glow, g.color);
    }

    // diffuse field of groups and intra-supercluster galaxies
    for (let i = 0; i < 1700; i++) {
      const r = 10 + Math.pow(rand(), 0.62) * 48;
      const a = rand() * TAU;
      const x = Math.cos(a) * r + gauss() * 2.4;
      const y = Math.sin(a) * r + gauss() * 2.4;
      const z = gauss() * 5.5;
      const b = 0.34 + rand() * 0.34;
      addPoint(x, y, z, [b * 0.72, b * 0.82, b * 1.0], 0.12 + rand() * 0.36);
    }

    // faint bridges toward the Virgo Cluster
    for (const g of VIRGO_GROUPS) {
      if (g.name === '室女座星系团') continue;
      addLink([0, 0, 0], g.pos, 0.12);
      const steps = 90;
      for (let i = 0; i < steps; i++) {
        const t = rand();
        const x = g.pos[0] * t + gauss() * 1.9;
        const y = g.pos[1] * t + gauss() * 1.9;
        const z = g.pos[2] * t + gauss() * 2.2;
        const b = 0.25 + rand() * 0.24;
        addPoint(x, y, z, [b * 0.65, b * 0.70, b * 0.95], 0.10 + rand() * 0.28);
      }
    }

    // background stars
    const bg = { pos: [], col: [], size: [] };
    for (let i = 0; i < 900; i++) {
      const r = 150 + rand() * 450;
      const ct = rand() * 2 - 1;
      const st = Math.sqrt(1 - ct * ct);
      const ph = rand() * TAU;
      bg.pos.push(r * st * Math.cos(ph), r * st * Math.sin(ph), r * ct);
      const b = 0.3 + rand() * 0.45;
      bg.col.push(b * 0.72, b * 0.82, b);
      bg.size.push(0.08 + rand() * 0.22);
    }

    return {
      cloud: {
        pos: new Float32Array(cloud.pos), col: new Float32Array(cloud.col),
        size: new Float32Array(cloud.size), count: cloud.size.length,
      },
      bg: {
        pos: new Float32Array(bg.pos), col: new Float32Array(bg.col),
        size: new Float32Array(bg.size), count: bg.size.length,
      },
      glows: new Float32Array(glows),
      glowsCount: glows.length / 9,
      links: new Float32Array(links),
      linkCount: links.length / 7,
    };
  }

  function buildGalaxyCloud() {
    const pos = [], col = [], siz = [];
    const haze = { pos: [], col: [], size: [] };
    const dust = { pos: [], col: [], size: [] };
    const add = (x, y, z, c, s) => {
      pos.push(x, y, z);
      col.push(c[0], c[1], c[2]);
      siz.push(s);
    };
    const addHaze = (x, y, z, c, s) => {
      haze.pos.push(x, y, z);
      haze.col.push(c[0], c[1], c[2]);
      haze.size.push(s);
    };
    const addDust = (x, y, z, s) => {
      dust.pos.push(x, y, z);
      dust.col.push(0.10, 0.055, 0.035);
      dust.size.push(s);
    };

    // exponential thin disk, with a subtle outer warp
    for (let i = 0; i < 30000; i++) {
      const r = 1.0 + 14.5 * Math.pow(rand(), 0.62);
      const a = rand() * TAU;
      const warp = 0.16 * Math.pow(r / GAL_R, 1.8) * Math.sin(a * 2 + 0.55);
      const x = Math.cos(a) * r + gauss() * 0.25;
      const y = Math.sin(a) * r + gauss() * 0.25;
      const z = gauss() * (0.06 + 0.13 * Math.exp(-r / 5.0)) + warp;
      const edge = r > 12 ? clamp((16.5 - r) / 4.5, 0, 1) : 1;
      const inner = clamp(1 - r / 6.5, 0, 1);
      const mix = rand();
      add(x, y, z, [
        (0.40 + mix * 0.10 + inner * 0.22) * edge,
        (0.43 + mix * 0.09 + inner * 0.16) * edge,
        (0.66 + mix * 0.08) * edge,
      ], 0.018 + rand() * 0.030);
    }

    // sparse thick disk / older stars
    for (let i = 0; i < 5200; i++) {
      const r = 1.2 + 13.5 * Math.pow(rand(), 0.65);
      const a = rand() * TAU;
      const x = Math.cos(a) * r + gauss() * 0.45;
      const y = Math.sin(a) * r + gauss() * 0.45;
      const z = gauss() * (0.34 + 0.18 * Math.exp(-r / 4));
      add(x, y, z, [0.58 + rand() * 0.12, 0.50 + rand() * 0.12, 0.42 + rand() * 0.10], 0.020 + rand() * 0.026);
    }

    // two dominant arms + two weaker secondary arms
    for (let i = 0; i < 76000; i++) {
      const pick = rand();
      const arm = pick < 0.42 ? 0 : pick < 0.84 ? 1 : pick < 0.92 ? 2 : 3;
      const major = arm === 0 || arm === 1;
      const r = ARM_START + (GAL_R - ARM_START) * Math.pow(rand(), 0.72);
      const spread = (0.035 + 0.085 * (r / GAL_R)) * gauss();
      const a = armAngle(arm, r) + spread;
      const warp = 0.16 * Math.pow(r / GAL_R, 1.8) * Math.sin(a * 2 + 0.55);
      const x = Math.cos(a) * r + gauss() * 0.075;
      const y = Math.sin(a) * r + gauss() * 0.075;
      const z = gauss() * (0.035 + 0.075 * Math.exp(-r / 6.0)) + warp;
      const edge = r > 13 ? clamp((16.0 - r) / 3.5, 0, 1) : 1;
      const roll = rand();
      if (roll < (major ? 0.045 : 0.022)) {
        add(x, y, z, [
          1.0,
          (0.30 + rand() * 0.16) * (0.55 + 0.45 * edge),
          (0.46 + rand() * 0.16) * (0.55 + 0.45 * edge),
        ], 0.050 + rand() * 0.070);
      } else if (roll < 0.22) {
        add(x, y, z, [0.76 * edge, 0.88 * edge, 1.0], 0.038 + rand() * 0.045);
      } else if (roll < 0.30) {
        add(x, y, z, [0.54 * edge, 0.34 * edge, 0.27 * edge], 0.030 + rand() * 0.035);
      } else {
        add(x, y, z, [
          (0.52 + rand() * 0.16) * (major ? 1 : 0.82) * edge,
          (0.68 + rand() * 0.14) * (major ? 1 : 0.82) * edge,
          (0.96 + rand() * 0.03) * edge,
        ], (major ? 0.026 : 0.020) + rand() * 0.034);
      }
    }

    // feather-like spurs branching off the two major arms
    for (let s = 0; s < 16; s++) {
      const arm = rand() < 0.5 ? 0 : 1;
      const r0 = 5.4 + rand() * 6.8;
      const side = rand() < 0.5 ? -1 : 1;
      const a0 = armAngle(arm, r0) + side * (0.045 + rand() * 0.075);
      const len = 1.0 + rand() * 2.2;
      const count = 180 + Math.floor(rand() * 260);
      for (let i = 0; i < count; i++) {
        const t = Math.pow(rand(), 0.8);
        const r = r0 + t * len;
        const a = a0 + t * side * 0.055 + gauss() * 0.018;
        add(Math.cos(a) * r, Math.sin(a) * r,
          gauss() * 0.055 + 0.10 * Math.pow(r / GAL_R, 1.8) * Math.sin(a * 2 + 0.55),
          [0.46 + rand() * 0.14, 0.66 + rand() * 0.14, 1.0], 0.022 + rand() * 0.030);
      }
    }

    // elongated bar and boxy/peanut bulge
    const ca = Math.cos(BAR_ANGLE), sa = Math.sin(BAR_ANGLE);
    for (let i = 0; i < 10000; i++) {
      const t = (rand() * 2 - 1) * 4.25 * Math.pow(rand(), 0.55);
      const across = gauss() * (0.23 + 0.18 * (1 - Math.abs(t) / 4.6));
      const x0 = t;
      const y0 = across;
      const x = x0 * ca - y0 * sa;
      const y = x0 * sa + y0 * ca;
      const z = gauss() * (0.12 + 0.16 * (1 - Math.abs(t) / 5.2));
      add(x, y, z, [
        0.70 + rand() * 0.10,
        0.42 + rand() * 0.08,
        0.20 + rand() * 0.08,
      ], 0.018 + rand() * 0.026);
    }
    for (let i = 0; i < 6500; i++) {
      const rr = Math.pow(rand(), 0.8);
      const x0 = gauss() * 2.5 * rr;
      const y0 = gauss() * 1.35 * rr;
      const z = gauss() * 0.85 * rr;
      add(x0 * ca - y0 * sa, x0 * sa + y0 * ca, z,
        [0.82 + rand() * 0.08, 0.55 + rand() * 0.08, 0.30 + rand() * 0.08], 0.018 + rand() * 0.026);
    }

    // compact nucleus
    for (let i = 0; i < 3600; i++) {
      const r = 1.15 * Math.pow(rand(), 2.0);
      const a = rand() * TAU;
      const z = gauss() * 0.16;
      add(Math.cos(a) * r, Math.sin(a) * r, z,
        [1.0, 0.9 + rand() * 0.06, 0.68 + rand() * 0.1], 0.038 + rand() * 0.032);
    }

    // halo & globular clusters
    for (let i = 0; i < 2600; i++) {
      const r = 6 + 20 * Math.pow(rand(), 0.55);
      const ct = rand() * 2 - 1;
      const st = Math.sqrt(1 - ct * ct);
      const ph = rand() * TAU;
      add(r * st * Math.cos(ph), r * st * Math.sin(ph), r * ct,
        [0.85 + rand() * 0.1, 0.62 + rand() * 0.1, 0.45 + rand() * 0.1], 0.018 + rand() * 0.025);
    }
    for (let i = 0; i < 260; i++) {
      const g = GLOBULARS[i % GLOBULARS.length];
      const rr = 0.16 + rand() * 0.24;
      const a = rand() * TAU;
      const b = Math.acos(rand() * 2 - 1);
      add(
        g.pos[0] + rr * Math.sin(b) * Math.cos(a),
        g.pos[1] + rr * Math.sin(b) * Math.sin(a),
        g.pos[2] + rr * Math.cos(b) * 0.65,
        [1.0, 0.86 + rand() * 0.08, 0.62 + rand() * 0.10],
        0.055 + rand() * 0.065
      );
    }

    // HII complexes, concentrated in the two dominant arms
    for (let c = 0; c < 90; c++) {
      const arm = rand() < 0.78 ? (rand() < 0.5 ? 0 : 1) : (rand() < 0.5 ? 2 : 3);
      const r = 4.8 + rand() * 8.2;
      const a = armAngle(arm, r) + gauss() * 0.055;
      const cx = Math.cos(a) * r;
      const cy = Math.sin(a) * r;
      const n = 14 + Math.floor(rand() * 18);
      for (let i = 0; i < n; i++) {
        add(cx + gauss() * 0.12, cy + gauss() * 0.12, gauss() * 0.05,
          [1.0, 0.30 + rand() * 0.16, 0.48 + rand() * 0.18], 0.055 + rand() * 0.075);
      }
    }

    // local Orion spur around the Sun
    for (let i = 0; i < 2400; i++) {
      const r = 7.2 + rand() * 1.8;
      const a = 0.05 + gauss() * 0.10;
      add(Math.cos(a) * r, Math.sin(a) * r, gauss() * 0.06,
        [0.55 + rand() * 0.2, 0.7 + rand() * 0.15, 0.98], 0.024 + rand() * 0.028);
    }

    // smooth stellar haze along the arms and bar (fills the point-cloud gaps)
    for (let i = 0; i < 18000; i++) {
      const pick = rand();
      const arm = pick < 0.42 ? 0 : pick < 0.84 ? 1 : pick < 0.92 ? 2 : 3;
      const r = 3.8 + 11.4 * Math.pow(rand(), 0.8);
      const a = armAngle(arm, r) + (0.05 + 0.09 * (r / GAL_R)) * gauss();
      const warp = 0.16 * Math.pow(r / GAL_R, 1.8) * Math.sin(a * 2 + 0.55);
      addHaze(Math.cos(a) * r + gauss() * 0.13, Math.sin(a) * r + gauss() * 0.13,
        gauss() * 0.08 + warp, [0.10, 0.15, 0.32], 0.12 + rand() * 0.20);
    }
    for (let i = 0; i < 2600; i++) {
      const t = (rand() * 2 - 1) * 4.25;
      const across = gauss() * 0.34;
      addHaze(t * ca - across * sa, t * sa + across * ca, gauss() * 0.10,
        [0.09, 0.045, 0.020], 0.07 + rand() * 0.12);
    }

    // dark dust lanes on the inner edge of each arm
    for (let arm = 0; arm < 4; arm++) {
      const major = arm === 0 || arm === 1;
      for (let i = 0; i < (major ? 3800 : 1800); i++) {
        const r = 4.3 + 10.5 * Math.pow(rand(), 0.78);
        const a = armAngle(arm, r) - (major ? 0.045 : 0.030) + gauss() * (0.020 + 0.028 * (r / GAL_R));
        addDust(
          Math.cos(a) * r + gauss() * 0.08,
          Math.sin(a) * r + gauss() * 0.08,
          gauss() * 0.045 + 0.11 * Math.pow(r / GAL_R, 1.8) * Math.sin(a * 2 + 0.55),
          0.095 + rand() * 0.14
        );
      }
    }

    // thin dust lanes along the leading edges of the bar
    for (const lane of [-1, 1]) {
      for (let i = 0; i < 900; i++) {
        const t = (rand() * 2 - 1) * 4.05;
        const across = lane * (0.26 + rand() * 0.10) + gauss() * 0.045;
        addDust(t * ca - across * sa, t * sa + across * ca, gauss() * 0.05, 0.05 + rand() * 0.07);
      }
    }

    // (the bar itself stays warm and bright; dust is kept to the arm inner edges)
    return {
      pos: new Float32Array(pos),
      col: new Float32Array(col),
      size: new Float32Array(siz),
      count: siz.length,
      haze: {
        pos: new Float32Array(haze.pos),
        col: new Float32Array(haze.col),
        size: new Float32Array(haze.size),
        count: haze.size.length,
      },
      dust: {
        pos: new Float32Array(dust.pos),
        col: new Float32Array(dust.col),
        size: new Float32Array(dust.size),
        count: dust.size.length,
      },
    };
  }

  /* ---------------- solar model ---------------- */
  const AU_KM = 149597870.7;
  const kmToAu = (km) => km / AU_KM;

  const PLANETS = [
    {
      zh: '水星', en: 'Mercury', au: 0.3871, phase: 0.6, size: kmToAu(2439.7), color: [0.62, 0.58, 0.54],
      type: '类地行星', texture: 'rocky', tilt: 0.03, spin: 0.03, atmo: [0.58, 0.54, 0.48],
      diameter: '4,879 km', mass: '0.055 地球', period: '88 天', rotation: '58.6 天', moons: '0', temp: '-173 ~ 427°C',
      photo: 'Mercury_in_true_color.jpg', credit: 'NASA / JPL',
      blurb: '太阳系最内侧的行星，几乎没有大气层。白天表面可达 427°C，夜晚骤降至 -173°C；表面布满陨石坑，外观与月球相似。',
    },
    {
      zh: '金星', en: 'Venus', au: 0.7233, phase: 2.1, size: kmToAu(6051.8), color: [0.95, 0.78, 0.52],
      type: '类地行星', texture: 'venus', tilt: 177.4, spin: -0.012, atmo: [1.0, 0.88, 0.58],
      diameter: '12,104 km', mass: '0.815 地球', period: '225 天', rotation: '243 天（逆行）', moons: '0', temp: '约 464°C',
      photo: 'Venus_globe.jpg', credit: 'NASA / JPL',
      blurb: '被浓密的二氧化碳大气包裹，失控温室效应使表面温度约 464°C，比水星更热。它是太阳系中自转最慢、且逆向自转的行星。',
    },
    {
      zh: '地球', en: 'Earth', au: 1.0, phase: 3.9, size: kmToAu(6371), color: [0.28, 0.55, 0.95],
      type: '类地行星', texture: 'earth', tilt: 23.44, spin: 0.05, atmo: [0.35, 0.65, 1.0],
      diameter: '12,742 km', mass: '1 地球', period: '365.25 天', rotation: '23.93 小时', moons: '1', temp: '约 15°C',
      photo: 'The_Earth_seen_from_Apollo_17.jpg', credit: 'NASA / Apollo 17',
      blurb: '目前已知唯一拥有液态水海洋与生命的行星。71% 的表面被海洋覆盖，大气中的氧气和磁场共同保护着地表生命。',
    },
    {
      zh: '火星', en: 'Mars', au: 1.5237, phase: 5.2, size: kmToAu(3389.5), color: [0.86, 0.38, 0.24],
      type: '类地行星', texture: 'mars', tilt: 25.19, spin: 0.05, atmo: [0.95, 0.55, 0.35],
      diameter: '6,779 km', mass: '0.107 地球', period: '687 天', rotation: '24.6 小时', moons: '2', temp: '约 -63°C',
      photo: 'OSIRIS_Mars_true_color.jpg', credit: 'ESA / Rosetta / OSIRIS',
      blurb: '红色星球，拥有太阳系最高的火山奥林匹斯山和巨大的水手号峡谷。两极存在水冰与干冰组成的极冠，是人类探测最多的行星之一。',
    },
    {
      zh: '木星', en: 'Jupiter', au: 5.2026, phase: 1.2, size: kmToAu(69911), color: [0.86, 0.70, 0.52],
      type: '气态巨行星', texture: 'jupiter', tilt: 3.13, spin: 0.008, spotLon: 4.1, atmo: [1.0, 0.82, 0.55],
      diameter: '139,820 km', mass: '317.8 地球', period: '11.86 年', rotation: '9.93 小时', moons: '95', temp: '约 -110°C',
      photo: 'Jupiter_and_its_shrunken_Great_Red_Spot.jpg', credit: 'NASA / ESA / Hubble',
      blurb: '太阳系最大的行星，质量超过其他行星总和的两倍。大红斑是持续数百年的巨型风暴；强磁场和 95 颗已知卫星构成一个微型太阳系。',
    },
    {
      zh: '土星', en: 'Saturn', au: 9.5549, phase: 4.3, size: kmToAu(58232), color: [0.92, 0.82, 0.58],
      type: '气态巨行星', texture: 'saturn', tilt: 26.73, spin: 0.03, atmo: [1.0, 0.88, 0.62], ring: true,
      diameter: '116,460 km', mass: '95.2 地球', period: '29.45 年', rotation: '10.7 小时', moons: '146', temp: '约 -140°C',
      photo: 'Saturn_during_Equinox.jpg', credit: 'NASA / JPL / Cassini',
      blurb: '以壮观的冰环系统闻名。环主要由水冰颗粒组成，直径可达数十万公里，但厚度通常只有几十米；146 颗已知卫星中，土卫六拥有浓厚大气。',
    },
    {
      zh: '天王星', en: 'Uranus', au: 19.2184, phase: 2.8, size: kmToAu(25362), color: [0.48, 0.82, 0.86],
      type: '冰巨星', texture: 'uranus', tilt: 97.77, spin: -0.025, atmo: [0.55, 0.9, 0.95],
      ring: true, uranusRing: true, ringColor: [0.52, 0.70, 0.82], ringAlpha: 0.34,
      diameter: '50,724 km', mass: '14.5 地球', period: '84 年', rotation: '17.2 小时', moons: '28', temp: '约 -195°C',
      photo: 'Uranus2.jpg', credit: 'NASA / JPL / Voyager 2',
      blurb: '自转轴几乎躺在轨道平面上，像一颗“侧躺”着绕太阳滚动的行星。大气中的甲烷吸收红光，使它呈现淡青色。',
    },
    {
      zh: '海王星', en: 'Neptune', au: 30.1104, phase: 0.2, size: kmToAu(24622), color: [0.30, 0.46, 0.90],
      type: '冰巨星', texture: 'neptune', tilt: 28.32, spin: 0.01, spotLon: 0, atmo: [0.35, 0.55, 1.0],
      diameter: '49,244 km', mass: '17.1 地球', period: '164.8 年', rotation: '16.1 小时', moons: '16', temp: '约 -200°C',
      photo: 'Neptune_-_Voyager_2_(29347980845)_flatten_crop.jpg', credit: 'NASA / JPL / Voyager 2',
      blurb: '太阳系最外侧的行星，拥有太阳系中最快的风速，可达 2,000 km/h 以上。它通过数学计算被预测，随后由 Voyager 2 首次近距离拍摄。',
    },
    {
      zh: '太阳', en: 'Sun', au: 0, phase: 0, size: kmToAu(696340), color: [1.0, 0.82, 0.42],
      type: 'G2V 主序星', texture: 'sun', tilt: 7.25, spin: 0.02, atmo: [1.0, 0.66, 0.28], isSun: true,
      diameter: '1,392,700 km', mass: '333,000 地球', period: '绕银心约 2.3 亿年', rotation: '25.4 天（赤道）', moons: '8 颗行星',
      temp: '约 5,500°C（表面）',
      photo: "The_Sun_by_the_Atmospheric_Imaging_Assembly_of_NASA's_Solar_Dynamics_Observatory_-_20100819.jpg",
      credit: 'NASA / SDO (AIA)',
      blurb: '太阳系的中心恒星，占太阳系总质量的 99.86%。核心每秒把约 6 亿吨氢聚变为氦，释放的能量经辐射区与对流区传到表面，形成黑子、耀斑和日冕物质抛射。',
    },
  ];

  const PHYS = {
    Mercury: { orbitDays: 87.97, ecc: 0.2056, argPeri: 29.12, inc: 7.0, rotHours: 1407.6, moons: [] },
    Venus: { orbitDays: 224.7, ecc: 0.0068, argPeri: 54.88, inc: 3.39, rotHours: -5832.5, moons: [] },
    Earth: {
      orbitDays: 365.25, ecc: 0.0167, argPeri: 102.94, inc: 0, rotHours: 23.934,
      moons: [{ name: '月球 Moon', rr: 0.2727, aR: 60.3, period: 27.32, phase: 0.4, color: [0.72, 0.72, 0.70] }],
    },
    Mars: {
      orbitDays: 686.98, ecc: 0.0934, argPeri: 286.5, inc: 1.85, rotHours: 24.623,
      moons: [
        { name: '火卫一 Phobos', rr: 0.00333, aR: 2.77, period: 0.319, phase: 0.2, color: [0.62, 0.56, 0.50] },
        { name: '火卫二 Deimos', rr: 0.00183, aR: 6.92, period: 1.263, phase: 2.2, color: [0.58, 0.54, 0.48] },
      ],
    },
    Jupiter: {
      orbitDays: 4332.59, ecc: 0.0489, argPeri: 273.87, inc: 1.303, rotHours: 9.925,
      moons: [
        { name: '木卫一 Io', rr: 0.0261, aR: 6.03, period: 1.769, phase: 0.4, color: [0.95, 0.78, 0.36] },
        { name: '木卫二 Europa', rr: 0.0223, aR: 9.4, period: 3.551, phase: 2.1, color: [0.86, 0.82, 0.74] },
        { name: '木卫三 Ganymede', rr: 0.0377, aR: 15.0, period: 7.155, phase: 4.0, color: [0.68, 0.62, 0.52] },
        { name: '木卫四 Callisto', rr: 0.0345, aR: 26.3, period: 16.689, phase: 5.1, color: [0.42, 0.38, 0.34] },
      ],
    },
    Saturn: {
      orbitDays: 10759.2, ecc: 0.0565, argPeri: 339.39, inc: 2.485, rotHours: 10.656,
      moons: [
        { name: '土卫二 Enceladus', rr: 0.00433, aR: 3.95, period: 1.37, phase: 0.7, color: [0.90, 0.92, 0.94] },
        { name: '土卫五 Rhea', rr: 0.0131, aR: 8.74, period: 4.518, phase: 2.4, color: [0.78, 0.78, 0.76] },
        { name: '土卫六 Titan', rr: 0.0442, aR: 20.3, period: 15.945, phase: 4.2, color: [0.86, 0.64, 0.32] },
        { name: '土卫八 Iapetus', rr: 0.0126, aR: 59.1, period: 79.32, phase: 5.3, color: [0.56, 0.52, 0.46] },
      ],
    },
    Uranus: {
      orbitDays: 30688.5, ecc: 0.0457, argPeri: 96.99, inc: 0.773, rotHours: -17.24,
      moons: [
        { name: '天卫五 Miranda', rr: 0.0093, aR: 5.08, period: 1.413, phase: 0.5, color: [0.68, 0.70, 0.72] },
        { name: '天卫一 Ariel', rr: 0.0228, aR: 7.53, period: 2.52, phase: 2.0, color: [0.74, 0.76, 0.78] },
        { name: '天卫二 Umbriel', rr: 0.0231, aR: 10.4, period: 4.144, phase: 3.1, color: [0.46, 0.48, 0.50] },
        { name: '天卫三 Titania', rr: 0.0311, aR: 17.0, period: 8.706, phase: 4.3, color: [0.66, 0.68, 0.70] },
        { name: '天卫四 Oberon', rr: 0.0300, aR: 22.8, period: 13.46, phase: 5.5, color: [0.56, 0.57, 0.58] },
      ],
    },
    Neptune: {
      orbitDays: 60182, ecc: 0.0113, argPeri: 273.19, inc: 1.77, rotHours: 16.11,
      moons: [
        { name: '海卫八 Proteus', rr: 0.00853, aR: 4.75, period: 1.122, phase: 0.6, color: [0.48, 0.48, 0.46] },
        { name: '海卫一 Triton', rr: 0.0550, aR: 14.37, period: 5.877, retro: true, phase: 2.5, color: [0.78, 0.78, 0.74] },
      ],
    },
    Sun: { rotHours: 609.12, moons: [] },
  };

  const MOON_INFO = {
    moon: { en: 'Moon', diameter: '3,474.8 km', mass: '7.35×10²² kg', distance: '384,400 km', period: '27.32 天', temp: '-173 ~ 127°C', type: '天然卫星', texture: 'rocky', credit: 'NASA / Apollo', blurb: '地球唯一的天然卫星，也是太阳系第五大卫星。表面布满陨石坑、月海与高地，是人类唯一登陆过的地外天体。' },
    phobos: { en: 'Phobos', diameter: '22.5 km', mass: '1.07×10¹⁶ kg', distance: '9,376 km', period: '7.66 小时', temp: '约 -40°C', type: '不规则卫星', texture: 'rocky', axes: [1.0, 0.82, 0.72], credit: 'NASA / JPL', blurb: '火星较大的卫星，形状不规则，表面有巨大的斯蒂克尼陨石坑；轨道正在缓慢靠近火星。' },
    deimos: { en: 'Deimos', diameter: '12.4 km', mass: '1.48×10¹⁵ kg', distance: '23,463 km', period: '30.3 小时', temp: '约 -40°C', type: '不规则卫星', texture: 'rocky', axes: [1.0, 0.80, 0.68], credit: 'NASA / JPL', blurb: '火星较小、较外侧的卫星，表面覆盖细碎风化层，外观比火卫一平滑。' },
    io: { en: 'Io', diameter: '3,643 km', mass: '8.93×10²² kg', distance: '421,700 km', period: '1.77 天', temp: '约 -143°C', type: '火山卫星', texture: 'io', credit: 'NASA / JPL / Galileo', features: ['洛基火山口 Loki Patera', '佩莱火山羽流 Pele', '特瓦史塔火山 Tvashtar', '硫磺平原与熔岩流'], blurb: '太阳系火山活动最剧烈的天体，表面遍布硫磺与熔岩平原，火山羽流可高达数百公里。' },
    europa: { en: 'Europa', diameter: '3,122 km', mass: '4.80×10²² kg', distance: '671,000 km', period: '3.55 天', temp: '约 -160°C', type: '冰卫星', texture: 'europa', credit: 'NASA / JPL / Galileo', features: ['康纳马拉混沌地形 Conamara Chaos', '双脊线 / 线纹', '地下液态海洋', '西拉斑状地形 Thera Macula'], blurb: '冰壳下可能存在全球性液态海洋，表面有纵横交错的红褐色裂纹，是寻找地外生命的重要目标。' },
    ganymede: { en: 'Ganymede', diameter: '5,268 km', mass: '1.48×10²³ kg', distance: '1,070,400 km', period: '7.15 天', temp: '约 -163°C', type: '冰/岩卫星', texture: 'ganymede', credit: 'NASA / JPL', features: ['伽利略区 Galileo Regio', '乌尔克苏尔库斯沟槽 Uruk Sulcus', '尼古尔森区 Nicholson Regio', '极区霜与自身磁场'], blurb: '太阳系最大的卫星，比水星还大；拥有自身磁场，表面由古老暗区与较年轻的沟槽地形组成。' },
    callisto: { en: 'Callisto', diameter: '4,821 km', mass: '1.08×10²³ kg', distance: '1,882,700 km', period: '16.69 天', temp: '约 -139°C', type: '冰/岩卫星', texture: 'callisto', credit: 'NASA / JPL', features: ['瓦尔哈拉多环盆地 Valhalla', '阿斯加德撞击结构 Asgard', '海姆达尔陨石坑 Heimdall', '暗色冰岩表面'], blurb: '太阳系撞击坑最密集的天体之一，表面古老且几乎没有地质活动，是研究早期太阳系的化石。' },
    enceladus: { en: 'Enceladus', diameter: '504 km', mass: '1.08×10²⁰ kg', distance: '238,000 km', period: '1.37 天', temp: '约 -198°C', type: '冰卫星', texture: 'enceladus', credit: 'NASA / JPL / Cassini', features: ['南极虎纹 Tiger Stripes', '冰火山羽流 / 南极海洋', '土星 E 环物质来源', '北半球撞击坑平原'], blurb: '南极存在冰火山与喷流，喷出的水冰形成土星 E 环；冰壳下可能有液态水海洋。' },
    rhea: { en: 'Rhea', diameter: '1,527 km', mass: '2.31×10²¹ kg', distance: '527,000 km', period: '4.52 天', temp: '约 -174°C', type: '冰卫星', texture: 'rhea', credit: 'NASA / JPL / Cassini', features: ['提拉瓦盆地 Tirawa', '因克托米撞击坑 Inktomi', '明亮冰质条纹地形', '古老撞击坑表面'], blurb: '土星第二大卫星，主要由水冰组成，表面布满撞击坑与明亮的冰质地形。' },
    titan: { en: 'Titan', diameter: '5,150 km', mass: '1.35×10²³ kg', distance: '1,222,000 km', period: '15.95 天', temp: '约 -179°C', type: '大气卫星', texture: 'titan', credit: 'NASA / JPL / Cassini', features: ['北极甲烷湖 / 海洋', '赤道暗色沙丘', '橙色有机雾霾', '液态甲烷循环'], blurb: '太阳系唯一拥有浓厚大气的卫星，地表有液态甲烷湖泊与河流，橙色雾霾遮蔽了表面。' },
    iapetus: { en: 'Iapetus', diameter: '1,469 km', mass: '1.81×10²¹ kg', distance: '3,561,000 km', period: '79.3 天', temp: '约 -143°C', type: '双色卫星', texture: 'iapetus', credit: 'NASA / JPL / Cassini', features: ['卡西尼区暗面 Cassini Regio', '赤道山脊', '明亮冰原', '双色表面'], blurb: '以明显的双色表面著称：一侧明亮如雪，另一侧暗如煤；赤道还有巨大的山脊。' },
    miranda: { en: 'Miranda', diameter: '471 km', mass: '6.6×10¹⁹ kg', distance: '129,900 km', period: '1.41 天', temp: '约 -187°C', type: '冰卫星', texture: 'ice', credit: 'NASA / JPL / Voyager 2', blurb: '天卫五表面破碎，拥有太阳系最高的悬崖之一“维罗纳断崖”，可能经历过剧烈的重组。' },
    ariel: { en: 'Ariel', diameter: '1,158 km', mass: '1.35×10²¹ kg', distance: '190,900 km', period: '2.52 天', temp: '约 -195°C', type: '冰卫星', texture: 'ice', credit: 'NASA / JPL / Voyager 2', blurb: '天王星最明亮的卫星，表面有大量峡谷、断裂与可能的冰火山沉积。' },
    umbriel: { en: 'Umbriel', diameter: '1,169 km', mass: '1.17×10²¹ kg', distance: '266,000 km', period: '4.14 天', temp: '约 -198°C', type: '冰卫星', texture: 'rocky', credit: 'NASA / JPL / Voyager 2', blurb: '天王星较暗的卫星，表面古老且撞击坑密集，有一块明亮的环形结构“翁贝尔”。' },
    titania: { en: 'Titania', diameter: '1,578 km', mass: '3.4×10²¹ kg', distance: '436,300 km', period: '8.71 天', temp: '约 -184°C', type: '冰卫星', texture: 'ice', credit: 'NASA / JPL / Voyager 2', blurb: '天王星最大的卫星，表面有巨大的峡谷系统与撞击坑，冰质地壳可能曾经活跃。' },
    oberon: { en: 'Oberon', diameter: '1,523 km', mass: '3.0×10²¹ kg', distance: '583,500 km', period: '13.46 天', temp: '约 -188°C', type: '冰卫星', texture: 'rocky', credit: 'NASA / JPL / Voyager 2', blurb: '天王星最外侧的大卫星，表面古老、撞击坑密集，部分坑底有暗色物质。' },
    proteus: { en: 'Proteus', diameter: '420 km', mass: '4.4×10¹⁹ kg', distance: '117,600 km', period: '1.12 天', temp: '约 -214°C', type: '不规则卫星', texture: 'rocky', axes: [1.0, 0.9, 0.84], credit: 'NASA / JPL / Voyager 2', blurb: '海王星第二大卫星，形状不规则，表面有大型撞击坑与暗色物质。' },
    triton: { en: 'Triton', diameter: '2,707 km', mass: '2.14×10²² kg', distance: '354,800 km', period: '5.88 天（逆行）', temp: '约 -235°C', type: '逆行冰卫星', texture: 'ice', credit: 'NASA / JPL / Voyager 2', blurb: '海王星最大的卫星，逆行轨道说明它可能被捕获；表面有氮冰间歇泉与“哈密瓜地形”。' },
  };

  function moonKey(m) {
    return (m.name || '').split(' ').pop().toLowerCase();
  }
  function moonInfo(m) {
    return MOON_INFO[moonKey(m)] || {};
  }

  function orbitRadius(au) { return au; }

  const EARTH_ORBIT_RATE = 0.05;

  function orbitPosition(p, meanAnomaly) {
    const e = p.ecc || 0;
    let E = meanAnomaly;
    for (let i = 0; i < 4; i++) E -= (E - e * Math.sin(E) - meanAnomaly) / (1 - e * Math.cos(E));
    const a = p.orbit;
    const x = a * (Math.cos(E) - e);
    const y = a * Math.sqrt(1 - e * e) * Math.sin(E);
    const cw = Math.cos(p.argPeriRad || 0);
    const sw = Math.sin(p.argPeriRad || 0);
    const xi = x * cw - y * sw;
    const yi = x * sw + y * cw;
    const ci = Math.cos(p.incRad || 0);
    const si = Math.sin(p.incRad || 0);
    return [xi, yi * ci, yi * si];
  }

  PLANETS.forEach((p) => {
    const phys = PHYS[p.en] || {};
    const moonCount = p.moons;
    Object.assign(p, phys);
    p.moons = moonCount;
    p.moonList = phys.moons || [];
    if (p.isSun) {
      p.orbit = 0;
      p.pos = [0, 0, 0];
      p.spinAngle = 0;
      p.spin = clamp(0.05 * 23.934 / Math.abs(p.rotHours || 609.12), 0.001, 0.14);
      p.meanAnomaly = 0;
      return;
    }
    p.orbit = p.au;
    p.argPeriRad = (p.argPeri || 0) * DEG;
    p.incRad = (p.inc || 0) * DEG;
    p.meanMotion = EARTH_ORBIT_RATE * 365.25 / p.orbitDays;
    p.meanAnomaly = p.phase;
    const dir = p.rotHours < 0 ? -1 : 1;
    p.spin = dir * clamp(0.05 * 23.934 / Math.abs(p.rotHours || 24), 0.001, 0.14);
    p.pos = orbitPosition(p, p.meanAnomaly);
    p.spinAngle = 0;
  });

  function buildSolarClouds() {
    // stars
    const star = { pos: [], col: [], size: [] };
    for (let i = 0; i < 1100; i++) {
      const r = 65 + rand() * 65;
      const ct = rand() * 2 - 1;
      const st = Math.sqrt(1 - ct * ct);
      const ph = rand() * TAU;
      star.pos.push(r * st * Math.cos(ph), r * st * Math.sin(ph), r * ct);
      const b = 0.55 + rand() * 0.45;
      star.col.push(b * (0.8 + rand() * 0.2), b * (0.85 + rand() * 0.15), b);
      star.size.push(0.05 + rand() * 0.12);
    }

    // asteroid belt
    const belt = { pos: [], col: [], size: [] };
    for (let i = 0; i < 2800; i++) {
      const r = 2.15 + rand() * 1.15;
      const a = rand() * TAU;
      belt.pos.push(Math.cos(a) * r, Math.sin(a) * r, gauss() * 0.08);
      const b = 0.45 + rand() * 0.3;
      belt.col.push(b, b * 0.82, b * 0.64);
      belt.size.push(0.002 + rand() * 0.003);
    }

    // Kuiper belt
    const kuiper = { pos: [], col: [], size: [] };
    for (let i = 0; i < 1700; i++) {
      const r = 30 + rand() * 20;
      const a = rand() * TAU;
      kuiper.pos.push(Math.cos(a) * r, Math.sin(a) * r, gauss() * 0.6);
      kuiper.col.push(0.45 + rand() * 0.2, 0.62 + rand() * 0.2, 0.8 + rand() * 0.2);
      kuiper.size.push(0.002 + rand() * 0.003);
    }

    return {
      star: { pos: new Float32Array(star.pos), col: new Float32Array(star.col), size: new Float32Array(star.size), count: star.size.length },
      belt: { pos: new Float32Array(belt.pos), col: new Float32Array(belt.col), size: new Float32Array(belt.size), count: belt.size.length },
      kuiper: { pos: new Float32Array(kuiper.pos), col: new Float32Array(kuiper.col), size: new Float32Array(kuiper.size), count: kuiper.size.length },
    };
  }

  /* ---------------- procedural planet textures ---------------- */
  const TEX_W = 1024;
  const TEX_H = 512;
  const textureCache = new Map();
  const portraitCache = new Map();
  const glTextureCache = new Map();
  const realTextureCache = new Map();
  let cloudCanvas = null;
  let cloudGLTexture = null;
  const TEXTURE_KEYS = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'sun'];

  function texRng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function texHash(x, y, seed) {
    const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
    return n - Math.floor(n);
  }
  function texNoise(x, y, seed) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const a = texHash(xi, yi, seed);
    const b = texHash(xi + 1, yi, seed);
    const c = texHash(xi, yi + 1, seed);
    const d = texHash(xi + 1, yi + 1, seed);
    return lerp(lerp(a, b, u), lerp(c, d, u), v);
  }
  function texFbm(x, y, seed, octaves = 4) {
    let sum = 0, amp = 0.5, freq = 1;
    for (let i = 0; i < octaves; i++) {
      sum += texNoise(x * freq, y * freq, seed + i * 17) * amp;
      freq *= 2;
      amp *= 0.5;
    }
    return sum;
  }
  function mix3(a, b, t) {
    return [
      lerp(a[0], b[0], t),
      lerp(a[1], b[1], t),
      lerp(a[2], b[2], t),
    ];
  }
  function colorForPlanet(p, lon, lat, u, v, seed) {
    const absLat = Math.abs(lat);
    if (p.texture === 'rocky') {
      const n = texFbm(lon * 3.2, lat * 3.2, seed, 4);
      const g = 0.38 + n * 0.30;
      const shade = texFbm(lon * 9, lat * 9, seed + 5, 2) * 0.08;
      return [g * 0.98 - shade, g * 0.93 - shade, g * 0.86 - shade];
    }
    if (p.texture === 'venus') {
      const swirl = texFbm(lon * 1.45, lat * 4.6 + Math.sin(lon * 2.2) * 0.5, seed, 4);
      const band = 0.5 + 0.5 * Math.sin(lat * 8.5 + swirl * 2.8);
      const base = mix3([0.78, 0.63, 0.39], [0.99, 0.91, 0.68], band);
      const cloud = texFbm(lon * 3.4, lat * 3.4, seed + 9, 3);
      return mix3(base, [1.0, 0.96, 0.82], cloud * 0.28);
    }
    if (p.texture === 'earth') {
      if (absLat > 1.30) {
        const ice = 0.84 + texFbm(lon * 6, lat * 6, seed, 3) * 0.12;
        return [ice * 0.92, ice * 0.96, ice];
      }
      const cont = texFbm(lon * 2.05, lat * 2.9, seed, 6);
      const coast = texFbm(lon * 9.5, lat * 9.5, seed + 21, 4);
      const detail = texFbm(lon * 6.5, lat * 6.5, seed + 3, 4);
      const land = cont + (coast - 0.5) * 0.16 > 0.515;
      let col;
      if (land) {
        const dry = texFbm(lon * 3.0 + 2.0, lat * 3.0, seed + 17, 3);
        const green = [0.10, 0.31, 0.12];
        const desert = [0.62, 0.50, 0.30];
        const tundra = [0.42, 0.42, 0.34];
        col = mix3(green, desert, smoothstep(0.38, 0.72, dry));
        col = mix3(col, tundra, smoothstep(0.78, 1.15, absLat));
        const mountains = smoothstep(0.62, 0.9, detail);
        col = mix3(col, [0.46, 0.40, 0.30], mountains * 0.45);
      } else {
        const deep = [0.008, 0.045, 0.20];
        const shallow = [0.025, 0.22, 0.52];
        col = mix3(deep, shallow, smoothstep(0.22, 0.50, cont));
        if (cont > 0.47 && coast > 0.70) {
          col = mix3(col, [0.18, 0.42, 0.22], 0.55);
        }
      }
      const cloudA = texFbm(lon * 3.8 + Math.sin(lat * 4.0) * 0.7, lat * 3.3, seed + 11, 4);
      const cloudB = texFbm(lon * 9.5 + 2.0, lat * 7.5, seed + 12, 3);
      const cloud = cloudA * 0.68 + cloudB * 0.32;
      if (cloud > 0.545) {
        const t = smoothstep(0.545, 0.76, cloud) * 0.80;
        col = mix3(col, [0.97, 0.99, 1.0], t);
      }
      return col;
    }
    if (p.texture === 'mars') {
      const n = texFbm(lon * 2.3, lat * 2.9, seed, 4);
      let col = mix3([0.52, 0.22, 0.13], [0.86, 0.44, 0.25], n);
      const dark = texFbm(lon * 4.6, lat * 4.6, seed + 7, 3);
      if (dark < 0.40) col = mix3(col, [0.30, 0.17, 0.12], 0.55);
      if (absLat > 1.30) col = mix3(col, [0.92, 0.90, 0.86], 0.85);
      return col;
    }
    if (p.texture === 'jupiter') {
      const turb = (texFbm(lon * 2.2, lat * 1.5, seed, 4) - 0.5) * 0.62;
      const band = 0.5 + 0.5 * Math.sin(lat * 19 + turb * 4.2 + Math.sin(lon * 2.4) * 0.35);
      let col = mix3([0.48, 0.30, 0.19], [0.98, 0.89, 0.70], band);
      const fine = texFbm(lon * 22, lat * 58, seed + 4, 3) - 0.5;
      col = [col[0] + fine * 0.14, col[1] + fine * 0.11, col[2] + fine * 0.07];
      const streak = texFbm(lon * 40, lat * 12, seed + 8, 2) - 0.5;
      col = [col[0] + streak * 0.05, col[1] + streak * 0.04, col[2] + streak * 0.03];
      let dl = lon - Math.PI;
      dl = ((dl + Math.PI) % TAU + TAU) % TAU - Math.PI;
      const spot = (dl / 0.50) ** 2 + ((lat + 0.05) / 0.20) ** 2;
      if (spot < 1) col = mix3(col, [0.78, 0.22, 0.11], (1 - spot) * 0.95);
      let dl2 = ((lon - 0.9 + Math.PI) % TAU + TAU) % TAU - Math.PI;
      const oval = (dl2 / 0.17) ** 2 + ((lat - 0.38) / 0.09) ** 2;
      if (oval < 1) col = mix3(col, [0.97, 0.94, 0.86], (1 - oval) * 0.55);
      return col;
    }
    if (p.texture === 'saturn') {
      const turb = (texFbm(lon * 1.8, lat * 1.4, seed, 3) - 0.5) * 0.38;
      const band = 0.5 + 0.5 * Math.sin(lat * 16 + turb * 3.4);
      let col = mix3([0.62, 0.52, 0.35], [0.97, 0.90, 0.72], band);
      const fine = texFbm(lon * 9, lat * 28, seed + 6, 2) - 0.5;
      col = [col[0] + fine * 0.06, col[1] + fine * 0.05, col[2] + fine * 0.04];
      return col;
    }
    if (p.texture === 'uranus') {
      const band = 0.5 + 0.5 * Math.sin(lat * 9.5 + texFbm(lon * 2, lat * 2, seed, 2) * 1.2);
      return mix3([0.38, 0.70, 0.76], [0.62, 0.94, 0.95], band * 0.55 + 0.22);
    }
    if (p.texture === 'neptune') {
      const band = 0.5 + 0.5 * Math.sin(lat * 11 + texFbm(lon * 2.4, lat * 2.4, seed, 3) * 1.4);
      let col = mix3([0.10, 0.24, 0.66], [0.30, 0.52, 0.96], band * 0.55 + 0.2);
      let dl = lon - Math.PI;
      dl = ((dl + Math.PI) % TAU + TAU) % TAU - Math.PI;
      const spot = (dl / 0.42) ** 2 + ((lat + 0.22) / 0.18) ** 2;
      if (spot < 1) col = mix3(col, [0.05, 0.12, 0.35], (1 - spot) * 0.8);
      return col;
    }
    return p.color;
  }

  function drawCraters(ctx, W, H, seed, count, strength) {
    const rng = texRng(seed + 99);
    for (let i = 0; i < count; i++) {
      const x = rng() * W;
      const y = H * (0.08 + rng() * 0.84);
      const r = 2 + Math.pow(rng(), 2.2) * 18;
      const g = ctx.createRadialGradient(x - r * 0.28, y - r * 0.28, r * 0.05, x, y, r);
      g.addColorStop(0, `rgba(18, 15, 12, ${0.28 * strength})`);
      g.addColorStop(0.55, `rgba(0, 0, 0, ${0.18 * strength})`);
      g.addColorStop(0.78, `rgba(255, 246, 230, ${0.20 * strength})`);
      g.addColorStop(1, 'rgba(255, 246, 230, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
    }
  }

  function smoothTextureSeam(ctx, W, H) {
    const band = 28;
    const img = ctx.getImageData(0, 0, W, H);
    const d = img.data;
    for (let y = 0; y < H; y++) {
      const row = y * W;
      for (let i = 0; i < band; i++) {
        const a = (row + i) * 4;
        const b = (row + (W - 1 - i)) * 4;
        const w = 0.5 * (1 - i / band);
        for (let c = 0; c < 3; c++) {
          const avg = (d[a + c] + d[b + c]) * 0.5;
          d[a + c] = lerp(d[a + c], avg, w);
          d[b + c] = lerp(d[b + c], avg, w);
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  let realTexturesLoading = false;

  function loadRealTextures() {
    if (realTexturesLoading || !window.PLANET_TEXTURES) return;
    realTexturesLoading = true;
    const makeCanvas = (img) => {
      const c = document.createElement('canvas');
      c.width = TEX_W;
      c.height = TEX_H;
      const x = c.getContext('2d');
      x.drawImage(img, 0, 0, TEX_W, TEX_H);
      return c;
    };
    TEXTURE_KEYS.forEach((key, idx) => {
      const data = window.PLANET_TEXTURES[key];
      if (!data) return;
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        realTextureCache.set(idx, makeCanvas(img));
        textureCache.delete(idx);
        portraitCache.delete(idx);
        if (gl && glTextureCache.has(idx)) {
          gl.deleteTexture(glTextureCache.get(idx));
          glTextureCache.delete(idx);
        }
      };
      img.src = data;
    });
    if (window.PLANET_TEXTURES.clouds) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        cloudCanvas = makeCanvas(img);
        if (gl && cloudGLTexture) {
          gl.deleteTexture(cloudGLTexture);
          cloudGLTexture = null;
        }
      };
      img.src = window.PLANET_TEXTURES.clouds;
    }
  }

  function getPlanetTexture(idx) {
    if (realTextureCache.has(idx)) return realTextureCache.get(idx);
    if (textureCache.has(idx)) return textureCache.get(idx);
    const p = PLANETS[idx];
    const canvas = document.createElement('canvas');
    canvas.width = TEX_W;
    canvas.height = TEX_H;
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(TEX_W, TEX_H);
    const data = image.data;
    const seed = idx * 997 + 13;
    for (let y = 0; y < TEX_H; y++) {
      const lat = (0.5 - y / TEX_H) * Math.PI;
      const v = y / TEX_H;
      for (let x = 0; x < TEX_W; x++) {
        const u = x / TEX_W;
        const lon = u * TAU;
        const c = colorForPlanet(p, lon, lat, u, v, seed);
        const k = (y * TEX_W + x) * 4;
        data[k] = clamp(c[0] * 255, 0, 255);
        data[k + 1] = clamp(c[1] * 255, 0, 255);
        data[k + 2] = clamp(c[2] * 255, 0, 255);
        data[k + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    if (p.texture === 'rocky' || p.texture === 'mars') {
      drawCraters(ctx, TEX_W, TEX_H, seed, p.texture === 'mars' ? 55 : 90, p.texture === 'mars' ? 0.9 : 1.0);
    }
    smoothTextureSeam(ctx, TEX_W, TEX_H);
    textureCache.set(idx, canvas);
    return canvas;
  }

  function getPlanetGLTexture(idx) {
    if (!gl) return null;
    if (glTextureCache.has(idx)) return glTextureCache.get(idx);
    const canvas = getPlanetTexture(idx);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    glTextureCache.set(idx, tex);
    return tex;
  }

  function getCloudGLTexture() {
    if (!gl || !cloudCanvas) return null;
    if (cloudGLTexture) return cloudGLTexture;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cloudCanvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    cloudGLTexture = tex;
    return tex;
  }

  function getPlanetPortrait(idx) {
    if (portraitCache.has(idx)) return portraitCache.get(idx);
    const p = PLANETS[idx];
    const tex = getPlanetTexture(idx);
    const src = tex.getContext('2d').getImageData(0, 0, TEX_W, TEX_H).data;
    const S = 620;
    const R = 282;
    const cx = S / 2, cy = S / 2;
    const canvas = document.createElement('canvas');
    canvas.width = S;
    canvas.height = S;
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(S, S);
    const out = image.data;
    const light = [-0.42, 0.50, 0.76];
    const ll = Math.hypot(light[0], light[1], light[2]);
    light[0] /= ll; light[1] /= ll; light[2] /= ll;
    for (let py = 0; py < S; py++) {
      const ny = (py - cy) / R;
      for (let px = 0; px < S; px++) {
        const nx = (px - cx) / R;
        const r2 = nx * nx + ny * ny;
        if (r2 > 1) continue;
        const nz = Math.sqrt(1 - r2);
        const lat = Math.asin(clamp(-ny, -1, 1));
        const lon = Math.atan2(nx, nz) + 0.55;
        let u = (lon / TAU) % 1;
        if (u < 0) u += 1;
        const v = 0.5 - lat / Math.PI;
        const tx = clamp(Math.floor(u * TEX_W), 0, TEX_W - 1);
        const ty = clamp(Math.floor(v * TEX_H), 0, TEX_H - 1);
        const si = (ty * TEX_W + tx) * 4;
        const diff = Math.max(0, nx * light[0] - ny * light[1] + nz * light[2]);
        const rim = Math.pow(1 - nz, 3) * 0.35;
        const o = (py * S + px) * 4;
        out[o] = clamp(src[si] * (0.17 + 1.05 * diff) + p.atmo[0] * 255 * rim, 0, 255);
        out[o + 1] = clamp(src[si + 1] * (0.17 + 1.05 * diff) + p.atmo[1] * 255 * rim, 0, 255);
        out[o + 2] = clamp(src[si + 2] * (0.17 + 1.05 * diff) + p.atmo[2] * 255 * rim, 0, 255);
        out[o + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    if (p.ring) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.28);
      ctx.scale(1, 0.30);
      for (let i = 0; i < 5; i++) {
        ctx.strokeStyle = `rgba(236, 216, 176, ${0.22 - i * 0.025})`;
        ctx.lineWidth = 2 + i;
        ctx.beginPath();
        ctx.arc(0, 0, R * (1.35 + i * 0.12), 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    }
    const url = canvas.toDataURL('image/jpeg', 0.9);
    portraitCache.set(idx, url);
    return url;
  }

  const moonTextureCache = new Map();
  const realMoonTextureCache = new Map();
  const moonGLTextureCache = new Map();
  const moonNormalCache = new Map();
  const moonNormalGLTextureCache = new Map();
  const moonPortraitCache = new Map();

  function loadMoonTextures() {
    const data = window.MOON_TEXTURES;
    if (!data) return;
    Object.keys(data).forEach((key) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = TEX_W;
        c.height = TEX_H;
        c.getContext('2d').drawImage(img, 0, 0, TEX_W, TEX_H);
        realMoonTextureCache.set(key, c);
        moonPortraitCache.delete(key);
        moonNormalCache.delete(key);
        if (gl && moonGLTextureCache.has(key)) {
          gl.deleteTexture(moonGLTextureCache.get(key));
          moonGLTextureCache.delete(key);
        }
        if (gl && moonNormalGLTextureCache.has(key)) {
          gl.deleteTexture(moonNormalGLTextureCache.get(key));
          moonNormalGLTextureCache.delete(key);
        }
      };
      img.src = data[key];
    });
  }

  function getMoonTexture(m) {
    const key = moonKey(m);
    if (realMoonTextureCache.has(key)) return realMoonTextureCache.get(key);
    if (moonTextureCache.has(key)) return moonTextureCache.get(key);
    const info = moonInfo(m);
    const style = info.texture || 'rocky';
    const base = m.color || [0.62, 0.60, 0.56];
    const canvas = document.createElement('canvas');
    canvas.width = TEX_W;
    canvas.height = TEX_H;
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(TEX_W, TEX_H);
    const data = image.data;
    const seed = key.split('').reduce((a, c) => a + c.charCodeAt(0), 11);
    for (let y = 0; y < TEX_H; y++) {
      const lat = (0.5 - y / TEX_H) * Math.PI;
      for (let x = 0; x < TEX_W; x++) {
        const lon = (x / TEX_W) * TAU;
        const n = texFbm(lon * 3.2, lat * 4.2, seed, 4);
        const grain = texFbm(lon * 16, lat * 18, seed + 5, 3) - 0.5;
        let r = base[0] * (0.72 + n * 0.48) + grain * 0.05;
        let g = base[1] * (0.72 + n * 0.48) + grain * 0.05;
        let b = base[2] * (0.72 + n * 0.48) + grain * 0.05;
        if (style === 'io') {
          const terrain = texFbm(lon * 7.5, lat * 8.5, seed + 2, 5);
          const patch = texFbm(lon * 3.1 + 0.8, lat * 3.0, seed + 12, 4);
          const sulfur = 0.5 + 0.5 * Math.sin(patch * 9.0 + terrain * 4.0);
          r = 0.82 + terrain * 0.14 + sulfur * 0.06;
          g = 0.54 + terrain * 0.22 + sulfur * 0.10;
          b = 0.10 + terrain * 0.08 + sulfur * 0.03;
        } else if (style === 'europa') {
          const crack = Math.abs(Math.sin(lat * 9 + n * 8));
          r = 0.84 + n * 0.08 + (crack < 0.12 ? 0.04 : 0);
          g = 0.81 + n * 0.08 - (crack < 0.12 ? 0.10 : 0);
          b = 0.75 + n * 0.06 - (crack < 0.12 ? 0.13 : 0);
        } else if (style === 'enceladus') {
          const ridge = 0.5 + 0.5 * Math.sin(lon * 9 + lat * 15 + n * 5);
          r = 0.86 + n * 0.08 + ridge * 0.02;
          g = 0.90 + n * 0.07 + ridge * 0.02;
          b = 0.94 + n * 0.05 + ridge * 0.02;
        } else if (style === 'rhea') {
          const cratered = 0.5 + 0.5 * Math.sin(lon * 18 + lat * 22 + n * 7);
          r = 0.60 + n * 0.20 + cratered * 0.06;
          g = 0.62 + n * 0.19 + cratered * 0.06;
          b = 0.66 + n * 0.17 + cratered * 0.05;
        } else if (style === 'iapetus') {
          const hemi = 0.5 + 0.5 * Math.cos(lon + 0.7);
          const dark = Math.pow(hemi, 2.2);
          r = (0.22 + n * 0.08) * dark + (0.72 + n * 0.16) * (1 - dark);
          g = (0.20 + n * 0.07) * dark + (0.70 + n * 0.16) * (1 - dark);
          b = (0.18 + n * 0.06) * dark + (0.66 + n * 0.15) * (1 - dark);
        } else if (style === 'ganymede') {
          const grooved = 0.5 + 0.5 * Math.sin(lon * 9 + lat * 20 + n * 4);
          r = 0.38 + grooved * 0.20 + n * 0.12;
          g = 0.34 + grooved * 0.17 + n * 0.10;
          b = 0.30 + grooved * 0.14 + n * 0.08;
        } else if (style === 'callisto') {
          r = 0.24 + n * 0.16;
          g = 0.22 + n * 0.14;
          b = 0.20 + n * 0.12;
        } else if (style === 'titan') {
          const haze = 0.5 + 0.5 * Math.sin(lat * 26 + n * 3);
          r = 0.78 + haze * 0.14;
          g = 0.52 + haze * 0.12;
          b = 0.22 + haze * 0.06;
        } else if (style === 'ice') {
          const crack = Math.abs(Math.sin(lon * 7 + lat * 13 + n * 5));
          r = 0.74 + n * 0.14 + (crack < 0.10 ? 0.08 : 0);
          g = 0.80 + n * 0.12 + (crack < 0.10 ? 0.06 : 0);
          b = 0.86 + n * 0.10 + (crack < 0.10 ? 0.04 : 0);
        }
        const k = (y * TEX_W + x) * 4;
        data[k] = clamp(r * 255, 0, 255);
        data[k + 1] = clamp(g * 255, 0, 255);
        data[k + 2] = clamp(b * 255, 0, 255);
        data[k + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    if (style === 'rocky' || style === 'callisto' || style === 'ganymede' || style === 'rhea' || style === 'iapetus' || style === 'enceladus') {
      drawCraters(ctx, TEX_W, TEX_H, seed, style === 'callisto' ? 150 :
        style === 'rhea' ? 130 : style === 'iapetus' ? 100 : style === 'enceladus' ? 38 : 90, 1.0);
    }
    if (style === 'io') {
      const rng = texRng(seed + 4);
      // dark paterae with bright sulfur rims
      for (let i = 0; i < 52; i++) {
        const x = rng() * TEX_W, y = TEX_H * (0.08 + rng() * 0.84);
        const r = 5 + rng() * 24;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1, 0.72 + rng() * 0.30);
        const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        gr.addColorStop(0, `rgba(58, 25, 8, ${0.62 + rng() * 0.20})`);
        gr.addColorStop(0.55, 'rgba(94, 43, 14, 0.48)');
        gr.addColorStop(0.82, 'rgba(255, 188, 82, 0.26)');
        gr.addColorStop(1, 'rgba(255, 220, 150, 0)');
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 224, 160, 0.30)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.86, 0, TAU);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 72, 18, 0.42)';
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(1, r * 0.16), 0, TAU);
        ctx.fill();
        ctx.restore();
      }
      for (let i = 0; i < 42; i++) {
        const x = rng() * TEX_W, y = TEX_H * (0.1 + rng() * 0.8);
        ctx.fillStyle = 'rgba(240, 234, 194, 0.36)';
        ctx.beginPath();
        ctx.arc(x, y, 2 + rng() * 7, 0, TAU);
        ctx.fill();
      }
    }
    if (style === 'europa') {
      const rng = texRng(seed + 21);
      // chaos terrain patches
      for (let i = 0; i < 8; i++) {
        const x = rng() * TEX_W, y = TEX_H * (0.18 + rng() * 0.64);
        const r = 26 + rng() * 62;
        const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, 'rgba(116, 72, 52, 0.15)');
        gr.addColorStop(0.55, 'rgba(154, 102, 76, 0.08)');
        gr.addColorStop(1, 'rgba(160, 110, 84, 0)');
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * 0.55, rng() * TAU, 0, TAU);
        ctx.fill();
      }
      // long reddish lineae
      for (let i = 0; i < 72; i++) {
        const x0 = rng() * TEX_W, y0 = TEX_H * (0.12 + rng() * 0.76);
        const ang = rng() * TAU;
        const len = 40 + rng() * 230;
        ctx.strokeStyle = rng() < 0.35 ? 'rgba(112, 76, 60, 0.15)' : 'rgba(142, 96, 72, 0.11)';
        ctx.lineWidth = 0.5 + rng() * 1.0;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.bezierCurveTo(
          x0 + Math.cos(ang) * len * 0.35 + (rng() - 0.5) * 26,
          y0 + Math.sin(ang) * len * 0.35 + (rng() - 0.5) * 18,
          x0 + Math.cos(ang) * len * 0.7 + (rng() - 0.5) * 30,
          y0 + Math.sin(ang) * len * 0.7 + (rng() - 0.5) * 20,
          x0 + Math.cos(ang) * len,
          y0 + Math.sin(ang) * len
        );
        ctx.stroke();
      }
      const polar = ctx.createLinearGradient(0, 0, 0, TEX_H);
      polar.addColorStop(0, 'rgba(210, 220, 225, 0.16)');
      polar.addColorStop(0.18, 'rgba(210, 220, 225, 0)');
      polar.addColorStop(0.82, 'rgba(210, 220, 225, 0)');
      polar.addColorStop(1, 'rgba(210, 220, 225, 0.16)');
      ctx.fillStyle = polar;
      ctx.fillRect(0, 0, TEX_W, TEX_H);
    }
    if (style === 'ganymede') {
      const rng = texRng(seed + 31);
      // dark ancient regions
      for (let i = 0; i < 12; i++) {
        const x = rng() * TEX_W, y = TEX_H * (0.15 + rng() * 0.7);
        const r = 35 + rng() * 95;
        const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, 'rgba(36, 29, 24, 0.42)');
        gr.addColorStop(0.6, 'rgba(48, 39, 31, 0.22)');
        gr.addColorStop(1, 'rgba(48, 39, 31, 0)');
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * (0.45 + rng() * 0.35), rng() * TAU, 0, TAU);
        ctx.fill();
      }
      // bright grooved terrain
      for (let i = 0; i < 64; i++) {
        const x0 = rng() * TEX_W, y0 = TEX_H * (0.16 + rng() * 0.68);
        const ang = -0.35 + rng() * 0.7;
        const len = 30 + rng() * 150;
        ctx.strokeStyle = `rgba(206, 196, 178, ${0.10 + rng() * 0.18})`;
        ctx.lineWidth = 0.7 + rng() * 1.2;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len);
        ctx.stroke();
      }
    }
    if (style === 'callisto') {
      const rng = texRng(seed + 41);
      // Valhalla-style multi-ring impact basin
      ctx.save();
      ctx.translate(TEX_W * (0.60 + rng() * 0.12), TEX_H * (0.40 + rng() * 0.16));
      ctx.rotate((rng() - 0.5) * 0.4);
      for (let i = 0; i < 7; i++) {
        ctx.strokeStyle = `rgba(${168 - i * 10}, ${150 - i * 8}, ${128 - i * 8}, ${0.16 - i * 0.012})`;
        ctx.lineWidth = 2.2 - i * 0.18;
        ctx.beginPath();
        ctx.ellipse(0, 0, TEX_W * (0.07 + i * 0.035), TEX_H * (0.05 + i * 0.024), 0, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
      for (let i = 0; i < 42; i++) {
        const x = rng() * TEX_W, y = TEX_H * (0.12 + rng() * 0.76);
        ctx.strokeStyle = 'rgba(210, 202, 184, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x, y, 2 + rng() * 9, 0, TAU);
        ctx.stroke();
      }
    }
    if (style === 'enceladus') {
      const rng = texRng(seed + 51);
      // south-polar tiger stripes
      for (let i = 0; i < 4; i++) {
        const yb = TEX_H * (0.64 + i * 0.055);
        ctx.strokeStyle = i % 2 ? 'rgba(16, 72, 102, 0.88)' : 'rgba(28, 88, 116, 0.80)';
        ctx.lineWidth = 7.0 + rng() * 3.0;
        ctx.beginPath();
        for (let x = 0; x <= TEX_W; x += 8) {
          const y = yb + Math.sin(x * 0.035 + i * 1.9) * 16 + (rng() - 0.5) * 5;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.strokeStyle = 'rgba(226, 252, 255, 0.40)';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
      // finer fracture network
      ctx.strokeStyle = 'rgba(112, 174, 190, 0.18)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 18; i++) {
        const y0 = TEX_H * (0.58 + rng() * 0.18);
        ctx.beginPath();
        ctx.moveTo(rng() * TEX_W, y0);
        ctx.lineTo(rng() * TEX_W, y0 + (rng() - 0.5) * 22);
        ctx.stroke();
      }
      const sPole = ctx.createRadialGradient(TEX_W * 0.5, TEX_H * 0.92, 4, TEX_W * 0.5, TEX_H * 0.92, TEX_H * 0.26);
      sPole.addColorStop(0, 'rgba(70, 142, 166, 0.30)');
      sPole.addColorStop(1, 'rgba(70, 142, 166, 0)');
      ctx.fillStyle = sPole;
      ctx.fillRect(0, 0, TEX_W, TEX_H);
    }
    if (style === 'rhea') {
      const rng = texRng(seed + 61);
      // bright wispy fractures / ejecta rays
      for (let i = 0; i < 34; i++) {
        const x0 = rng() * TEX_W, y0 = TEX_H * (0.18 + rng() * 0.64);
        const ang = rng() * TAU;
        const len = 35 + rng() * 150;
        ctx.strokeStyle = `rgba(224, 236, 242, ${0.10 + rng() * 0.18})`;
        ctx.lineWidth = 0.7 + rng() * 1.5;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len);
        ctx.stroke();
      }
      const inktomi = ctx.createRadialGradient(TEX_W * 0.32, TEX_H * 0.44, 1, TEX_W * 0.32, TEX_H * 0.44, 28);
      inktomi.addColorStop(0, 'rgba(240, 246, 248, 0.28)');
      inktomi.addColorStop(0.6, 'rgba(220, 232, 238, 0.12)');
      inktomi.addColorStop(1, 'rgba(220, 232, 238, 0)');
      ctx.fillStyle = inktomi;
      ctx.beginPath();
      ctx.arc(TEX_W * 0.32, TEX_H * 0.44, 28, 0, TAU);
      ctx.fill();
    }
    if (style === 'titan') {
      const rng = texRng(seed + 71);
      // north polar methane lakes
      for (let i = 0; i < 5; i++) {
        const x = TEX_W * (0.25 + rng() * 0.5);
        const y = TEX_H * (0.08 + rng() * 0.10);
        const r = 8 + rng() * 22;
        ctx.fillStyle = 'rgba(28, 18, 12, 0.38)';
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * 0.55, rng() * TAU, 0, TAU);
        ctx.fill();
      }
      // equatorial dark dunes
      for (let i = 0; i < 28; i++) {
        const y = TEX_H * (0.46 + rng() * 0.12);
        ctx.strokeStyle = `rgba(92, 58, 30, ${0.08 + rng() * 0.08})`;
        ctx.lineWidth = 2 + rng() * 4;
        ctx.beginPath();
        ctx.moveTo(rng() * TEX_W, y);
        ctx.lineTo(rng() * TEX_W, y + (rng() - 0.5) * 8);
        ctx.stroke();
      }
    }
    if (style === 'iapetus') {
      const rng = texRng(seed + 81);
      // equatorial ridge
      ctx.strokeStyle = 'rgba(230, 224, 206, 0.26)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let x = 0; x <= TEX_W; x += 10) {
        const y = TEX_H * 0.5 + Math.sin(x * 0.022) * 4;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      // bright frost patches on the trailing hemisphere
      for (let i = 0; i < 18; i++) {
        const x = TEX_W * (0.48 + rng() * 0.46);
        const y = TEX_H * (0.12 + rng() * 0.76);
        ctx.fillStyle = 'rgba(232, 236, 230, 0.16)';
        ctx.beginPath();
        ctx.arc(x, y, 5 + rng() * 20, 0, TAU);
        ctx.fill();
      }
      // Cassini Regio: broad dark province visible in the default view
      ctx.fillStyle = 'rgba(24, 18, 14, 0.34)';
      ctx.fillRect(0, TEX_H * 0.40, TEX_W, TEX_H * 0.20);
      for (let i = 0; i < 7; i++) {
        const x = TEX_W * (0.38 + rng() * 0.24);
        const y = TEX_H * (0.32 + rng() * 0.28);
        const r = 22 + rng() * 44;
        const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, 'rgba(20, 16, 13, 0.42)');
        gr.addColorStop(0.7, 'rgba(30, 24, 18, 0.22)');
        gr.addColorStop(1, 'rgba(30, 24, 18, 0)');
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * (0.55 + rng() * 0.25), rng() * TAU, 0, TAU);
        ctx.fill();
      }
    }
    if (style === 'ice') {
      const rng = texRng(seed + 8);
      ctx.strokeStyle = 'rgba(176, 220, 236, 0.35)';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 40; i++) {
        ctx.beginPath();
        let x = rng() * TEX_W, y = rng() * TEX_H;
        ctx.moveTo(x, y);
        for (let j = 0; j < 5; j++) {
          x += (rng() - 0.5) * 90;
          y += (rng() - 0.5) * 55;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
    smoothTextureSeam(ctx, TEX_W, TEX_H);
    moonTextureCache.set(key, canvas);
    return canvas;
  }

  function getMoonGLTexture(m) {
    if (!gl) return null;
    const key = moonKey(m);
    if (moonGLTextureCache.has(key)) return moonGLTextureCache.get(key);
    const canvas = getMoonTexture(m);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    moonGLTextureCache.set(key, tex);
    return tex;
  }

  function getMoonNormal(m) {
    const key = moonKey(m);
    if (moonNormalCache.has(key)) return moonNormalCache.get(key);
    const src = getMoonTexture(m);
    const W = src.width, H = src.height;
    const sctx = src.getContext('2d');
    const data = sctx.getImageData(0, 0, W, H).data;
    const out = document.createElement('canvas');
    out.width = W;
    out.height = H;
    const octx = out.getContext('2d');
    const img = octx.createImageData(W, H);
    const o = img.data;
    const lum = (x, y) => {
      const xx = ((x % W) + W) % W;
      const yy = clamp(y, 0, H - 1);
      const i = (yy * W + xx) * 4;
      return data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
    };
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const dx = (lum(x + 1, y) - lum(x - 1, y)) / 255;
        const dy = (lum(x, y + 1) - lum(x, y - 1)) / 255;
        let nx = -dx * 5.2;
        let ny = -dy * 5.2;
        const nz = 1;
        const inv = 1 / Math.hypot(nx, ny, nz);
        nx *= inv; ny *= inv;
        const i = (y * W + x) * 4;
        o[i] = (nx * 0.5 + 0.5) * 255;
        o[i + 1] = (ny * 0.5 + 0.5) * 255;
        o[i + 2] = (nz * inv * 0.5 + 0.5) * 255;
        o[i + 3] = 255;
      }
    }
    octx.putImageData(img, 0, 0);
    moonNormalCache.set(key, out);
    return out;
  }

  function getMoonNormalGLTexture(m) {
    if (!gl) return null;
    const key = moonKey(m);
    if (moonNormalGLTextureCache.has(key)) return moonNormalGLTextureCache.get(key);
    const canvas = getMoonNormal(m);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    moonNormalGLTextureCache.set(key, tex);
    return tex;
  }

  function getMoonPortrait(m) {
    const key = moonKey(m);
    if (moonPortraitCache.has(key)) return moonPortraitCache.get(key);
    const tex = getMoonTexture(m);
    const src = tex.getContext('2d').getImageData(0, 0, TEX_W, TEX_H).data;
    const S = 620, R = 282, cx = S / 2, cy = S / 2;
    const canvas = document.createElement('canvas');
    canvas.width = S; canvas.height = S;
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(S, S);
    const out = image.data;
    const light = [-0.42, 0.5, 0.76];
    for (let py = 0; py < S; py++) {
      const ny = (py - cy) / R;
      for (let px = 0; px < S; px++) {
        const nx = (px - cx) / R;
        const r2 = nx * nx + ny * ny;
        if (r2 > 1) continue;
        const nz = Math.sqrt(1 - r2);
        const lat = Math.asin(clamp(-ny, -1, 1));
        const lon = Math.atan2(nx, nz) + 0.55;
        let u = (lon / TAU) % 1;
        if (u < 0) u += 1;
        const v = 0.5 - lat / Math.PI;
        const tx = clamp(Math.floor(u * TEX_W), 0, TEX_W - 1);
        const ty = clamp(Math.floor(v * TEX_H), 0, TEX_H - 1);
        const si = (ty * TEX_W + tx) * 4;
        const diff = Math.max(0, nx * light[0] - ny * light[1] + nz * light[2]);
        const o = (py * S + px) * 4;
        out[o] = clamp(src[si] * (0.18 + 1.05 * diff), 0, 255);
        out[o + 1] = clamp(src[si + 1] * (0.18 + 1.05 * diff), 0, 255);
        out[o + 2] = clamp(src[si + 2] * (0.18 + 1.05 * diff), 0, 255);
        out[o + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    const url = canvas.toDataURL('image/jpeg', 0.9);
    moonPortraitCache.set(key, url);
    return url;
  }

  function buildSphereMesh(latSeg = 64, lonSeg = 128) {
    const pos = [], norm = [], uv = [], idx = [];
    for (let iy = 0; iy <= latSeg; iy++) {
      const v = iy / latSeg;
      const lat = -Math.PI / 2 + v * Math.PI;
      const cz = Math.sin(lat), cr = Math.cos(lat);
      for (let ix = 0; ix <= lonSeg; ix++) {
        const u = ix / lonSeg;
        const lon = u * TAU;
        const x = cr * Math.cos(lon);
        const y = cr * Math.sin(lon);
        pos.push(x, y, cz);
        norm.push(x, y, cz);
        uv.push(u, v);
      }
    }
    for (let iy = 0; iy < latSeg; iy++) {
      for (let ix = 0; ix < lonSeg; ix++) {
        const a = iy * (lonSeg + 1) + ix;
        const b = a + lonSeg + 1;
        const c = a + 1;
        const d = b + 1;
        idx.push(a, b, c, c, b, d);
      }
    }
    return {
      pos: new Float32Array(pos),
      norm: new Float32Array(norm),
      uv: new Float32Array(uv),
      idx: new Uint16Array(idx),
      count: idx.length,
    };
  }

  function buildRingMesh(inner = 1.24, outer = 2.27, seg = 160) {
    const pos = [], radius = [], idx = [];
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * TAU;
      const ca = Math.cos(a), sa = Math.sin(a);
      pos.push(ca * inner, sa * inner, 0);
      radius.push(0);
      pos.push(ca * outer, sa * outer, 0);
      radius.push(1);
    }
    for (let i = 0; i < seg; i++) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      idx.push(a, b, c, c, b, d);
    }
    return {
      pos: new Float32Array(pos),
      radius: new Float32Array(radius),
      idx: new Uint16Array(idx),
      count: idx.length,
    };
  }

  /* ---------------- gl ---------------- */
  let gl = null;
  let W = 1, H = 1, DPR = 1;
  let progs = {};
  let bufs = {};
  let viewMat = new Float32Array(16);
  let projMat = new Float32Array(16);
  let viewProj = new Float32Array(16);
  let galaxyCloud = null;
  let solarClouds = null;
  let localGroupData = null;
  let planetVerts = null;
  let saturnVerts = null;
  let solarTime = 0;
  let focusTime = 0;
  let blackHoleTime = 0;
  let moonFocus = null;
  let moonFocusSaved = null;
  let moonSpin = 0;
  let moonLabelEls = [];
  const SATURN_RINGS = [PLANETS[5].size * 1.24, PLANETS[5].size * 2.27];
  let labels = [];
  let loopRunning = false;
  let lastT = 0;

  function compile(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(sh);
      gl.deleteShader(sh);
      throw new Error('Detail shader error: ' + log);
    }
    return sh;
  }
  function makeProgram(vs, fs) {
    const p = gl.createProgram();
    const a = compile(gl.VERTEX_SHADER, vs);
    const b = compile(gl.FRAGMENT_SHADER, fs);
    gl.attachShader(p, a);
    gl.attachShader(p, b);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error('Detail link error: ' + gl.getProgramInfoLog(p));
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
  function makeIndexBuffer(data) {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return b;
  }
  function bindAttr(loc, buf, size, stride, offset) {
    if (loc < 0) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offset);
  }
  function uploadCloud(c, key) {
    if (!c) return null;
    const b = {
      pos: makeBuffer(c.pos),
      col: makeBuffer(c.col),
      size: makeBuffer(c.size),
      count: c.count,
    };
    bufs[key] = b;
    return b;
  }

  const VS_BG = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;
  const FS_BG = `
    precision mediump float;
    varying vec2 vUv;
    void main() {
      vec3 base = mix(vec3(0.005, 0.008, 0.020), vec3(0.010, 0.015, 0.034), vUv.y);
      float g1 = exp(-length((vUv - vec2(0.20, 0.84)) * vec2(1.2, 0.9)) * 3.8);
      float g2 = exp(-length((vUv - vec2(0.82, 0.14)) * vec2(1.0, 1.3)) * 4.2);
      vec3 col = base + vec3(0.030, 0.018, 0.070) * g1 + vec3(0.000, 0.035, 0.045) * g2;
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
      float w = max(clip.w, 0.001);
      gl_PointSize = clamp(aSize * uSizeScale * uPixelFactor / w, 0.55, 14.0);
      vColor = aColor;
      vAlpha = uAlpha;
    }`;
  const FS_POINT = `
    precision mediump float;
    varying vec3 vColor;
    varying float vAlpha;
    void main() {
      vec2 p = gl_PointCoord - 0.5;
      float r2 = dot(p, p) * 4.0;
      if (r2 > 1.0) discard;
      float a = exp(-r2 * 2.4) * vAlpha;
      gl_FragColor = vec4(vColor, a);
    }`;

  const VS_LINE = `
    attribute vec3 aPos;
    attribute vec4 aColor;
    uniform mat4 uVP;
    varying vec4 vColor;
    void main() { vColor = aColor; gl_Position = uVP * vec4(aPos, 1.0); }`;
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
      float a = pow(max(0.0, 1.0 - r), 2.7) * uAlpha;
      gl_FragColor = vec4(vColor, a);
    }`;
  const FS_CORONA = `
    precision mediump float;
    varying vec2 vUv;
    varying vec3 vColor;
    uniform float uAlpha;
    void main() {
      float r = length(vUv);
      if (r > 1.0) discard;
      float edge = smoothstep(0.54, 0.70, r) * (1.0 - smoothstep(0.78, 1.0, r));
      float haze = pow(max(0.0, 1.0 - r), 2.6) * 0.10;
      float a = (edge * 0.82 + haze) * uAlpha;
      gl_FragColor = vec4(vColor * 1.18, a);
    }`;
  const FS_PLANET = `    precision mediump float;
    varying vec2 vUv;
    varying vec3 vColor;
    uniform float uAlpha;
    void main() {
      float r2 = dot(vUv, vUv);
      if (r2 > 1.0) discard;
      float z = sqrt(max(0.0, 1.0 - r2));
      vec3 n = normalize(vec3(vUv.x, -vUv.y, z));
      vec3 l = normalize(vec3(-0.55, 0.35, 0.78));
      float diff = max(dot(n, l), 0.0);
      float rim = pow(1.0 - z, 2.4) * 0.30;
      vec3 col = vColor * (0.16 + 1.02 * diff) + vec3(0.20, 0.30, 0.45) * rim;
      float a = smoothstep(1.0, 0.955, r2) * uAlpha;
      gl_FragColor = vec4(col, a);
    }`;

  const VS_SPHERE = `
    attribute vec3 aPos;
    attribute vec3 aNormal;
    attribute vec2 aUv;
    uniform mat4 uModel;
    uniform mat4 uView;
    uniform mat4 uProj;
    varying vec3 vNormal;
    varying vec3 vWorld;
    varying vec2 vUv;
    void main() {
      vec4 world = uModel * vec4(aPos, 1.0);
      vWorld = world.xyz;
      vNormal = mat3(uModel) * aNormal;
      vUv = aUv;
      gl_Position = uProj * uView * world;
    }`;
  const FS_SPHERE = `
    precision mediump float;
    varying vec3 vNormal;
    varying vec3 vWorld;
    varying vec2 vUv;
    uniform sampler2D uTex;
    uniform sampler2D uNormalTex;
    uniform float uHasTex;
    uniform float uHasNormal;
    uniform float uBumpStrength;
    uniform vec3 uTint;
    uniform vec3 uLightDir;
    uniform vec3 uEye;
    uniform vec3 uRim;
    uniform float uEmissive;
    void main() {
      vec3 N = normalize(vNormal);
      if (uHasNormal > 0.5) {
        vec3 nTex = texture2D(uNormalTex, vUv).xyz * 2.0 - 1.0;
        vec3 up = abs(N.y) < 0.999 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
        vec3 T = normalize(cross(up, N));
        vec3 B = cross(N, T);
        N = normalize(T * nTex.x * uBumpStrength + B * nTex.y * uBumpStrength + N * nTex.z);
      }
      vec3 L = normalize(uLightDir);
      vec3 base = uHasTex > 0.5 ? texture2D(uTex, vUv).rgb : uTint;
      vec3 V = normalize(uEye - vWorld);
      float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
      vec3 col;
      if (uEmissive > 0.5) {
        float mu = max(dot(N, V), 0.0);
        col = base * (0.76 + 0.34 * mu) * 1.10 + uRim * (0.16 + rim * 0.78) * 0.55;
        col = col / (1.0 + col * 0.16);
      } else {
        float diff = max(dot(N, L), 0.0);
        col = base * (0.15 + 1.05 * diff) + uRim * rim * 0.42;
      }
      gl_FragColor = vec4(col, 1.0);
    }`;

  const VS_RING = `
    attribute vec3 aPos;
    attribute float aRadius;
    uniform mat4 uModel;
    uniform mat4 uView;
    uniform mat4 uProj;
    varying float vR;
    void main() {
      vR = aRadius;
      gl_Position = uProj * uView * uModel * vec4(aPos, 1.0);
    }`;
  const FS_RING = `
    precision mediump float;
    varying float vR;
    uniform vec3 uColor;
    uniform float uAlphaScale;
    void main() {
      float bands = 0.56 + 0.18 * sin(vR * 25.0) + 0.10 * sin(vR * 61.0 + 1.2) + 0.05 * sin(vR * 143.0);
      float cassini = smoothstep(0.47, 0.50, vR) * (1.0 - smoothstep(0.55, 0.59, vR));
      float a = smoothstep(0.0, 0.055, vR) * (1.0 - smoothstep(0.88, 1.0, vR)) * (0.16 + 0.50 * bands) * (1.0 - 0.72 * cassini) * uAlphaScale;
      vec3 col = mix(vec3(0.50, 0.40, 0.28), uColor, bands);
      gl_FragColor = vec4(col, a);
    }`;

  const VS_BH_DISK = `
    attribute vec3 aPos;
    attribute float aRadius;
    uniform mat4 uModel;
    uniform mat4 uView;
    uniform mat4 uProj;
    varying float vR;
    varying vec3 vLocal;
    void main() {
      vR = aRadius;
      vLocal = aPos;
      gl_Position = uProj * uView * uModel * vec4(aPos, 1.0);
    }`;
  const FS_BH_DISK = `
    precision mediump float;
    varying float vR;
    varying vec3 vLocal;
    uniform float uTime;
    uniform float uIntensity;

    float hash21(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }
    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }
    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      for (int i = 0; i < 4; i++) {
        v += a * vnoise(p);
        p = p * 2.03 + vec2(17.1, 9.2);
        a *= 0.5;
      }
      return v;
    }

    void main() {
      float ang = atan(vLocal.y, vLocal.x);
      vec2 diskPos = vLocal.xy;
      vec2 q = diskPos * 5.2 + vec2(uTime * 0.035, uTime * 0.012);
      vec2 q2 = diskPos * 17.0 + vec2(-uTime * 0.022, uTime * 0.030);
      float turb = fbm(q);
      float fine = fbm(q2);
      float bands = 0.66
        + 0.10 * sin(vR * 19.0 - 2.0 * ang + uTime * 0.45)
        + 0.24 * (turb - 0.5)
        + 0.12 * (fine - 0.5);
      float hotSpots = smoothstep(0.62, 0.94, turb * 0.72 + fine * 0.38);
      float edge = smoothstep(0.0, 0.06, vR) * (1.0 - smoothstep(0.88, 1.0, vR));
      // Approximate relativistic Doppler beaming: approaching side is brighter.
      float beam = 0.52 + 0.82 * (0.5 + 0.5 * sin(ang + 1.7));
      float innerHeat = pow(1.0 - vR, 1.3);
      float a = edge * (0.20 + 0.78 * bands + 0.38 * hotSpots) * uIntensity * beam * (0.82 + 0.30 * innerHeat);
      vec3 warm = vec3(1.0, 0.17, 0.008);
      vec3 hot = vec3(1.0, 0.80, 0.48);
      vec3 col = mix(warm, hot, clamp(bands * 1.10 + hotSpots * 0.34, 0.0, 1.0));
      col += vec3(1.0, 0.48, 0.12) * innerHeat * 0.24;
      gl_FragColor = vec4(col, a);
    }`;
  const FS_CLOUD = `
    precision mediump float;
    varying vec3 vNormal;
    varying vec3 vWorld;
    varying vec2 vUv;
    uniform sampler2D uCloudTex;
    uniform vec3 uLightDir;
    uniform float uAlpha;
    void main() {
      vec3 N = normalize(vNormal);
      vec3 L = normalize(uLightDir);
      float diff = max(dot(N, L), 0.0);
      float a = texture2D(uCloudTex, vUv).r * uAlpha * (0.30 + 0.70 * diff);
      gl_FragColor = vec4(vec3(0.98, 0.99, 1.0), a);
    }`;

  function initGL() {
    gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: true,
      depth: true,
      stencil: false,
      premultipliedAlpha: false,
      powerPreference: 'high-performance',
    }) || canvas.getContext('experimental-webgl');
    if (!gl) throw new Error('WebGL unavailable');

    progs.bg = makeProgram(VS_BG, FS_BG);
    progs.point = makeProgram(VS_POINT, FS_POINT);
    progs.line = makeProgram(VS_LINE, FS_LINE);
    progs.sprite = makeProgram(VS_SPRITE, FS_SPRITE);
    progs.corona = makeProgram(VS_SPRITE, FS_CORONA);
    progs.planet = makeProgram(VS_SPRITE, FS_PLANET);
    progs.sphere = makeProgram(VS_SPHERE, FS_SPHERE);
    progs.ring = makeProgram(VS_RING, FS_RING);
    progs.bhDisk = makeProgram(VS_BH_DISK, FS_BH_DISK);
    progs.cloud = makeProgram(VS_SPHERE, FS_CLOUD);

    bufs.bg = makeBuffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));

    // sphere / ring meshes for planet inspection and overview
    {
      const sphere = buildSphereMesh();
      bufs.spherePos = makeBuffer(sphere.pos);
      bufs.sphereNorm = makeBuffer(sphere.norm);
      bufs.sphereUv = makeBuffer(sphere.uv);
      bufs.sphereIdx = makeIndexBuffer(sphere.idx);
      bufs.sphereCount = sphere.count;

      const ring = buildRingMesh();
      bufs.ringPos = makeBuffer(ring.pos);
      bufs.ringRadius = makeBuffer(ring.radius);
      bufs.ringIdx = makeIndexBuffer(ring.idx);
      bufs.ringCount = ring.count;

      const uranusRing = buildRingMesh(1.64, 2.0, 96);
      bufs.uranusRingPos = makeBuffer(uranusRing.pos);
      bufs.uranusRingRadius = makeBuffer(uranusRing.radius);
      bufs.uranusRingIdx = makeIndexBuffer(uranusRing.idx);
      bufs.uranusRingCount = uranusRing.count;

      const bhDisk = buildRingMesh(0.86, 2.55, 128);
      bufs.bhDiskPos = makeBuffer(bhDisk.pos);
      bufs.bhDiskRadius = makeBuffer(bhDisk.radius);
      bufs.bhDiskIdx = makeIndexBuffer(bhDisk.idx);
      bufs.bhDiskCount = bhDisk.count;

      const bhPhoton = buildRingMesh(0.96, 1.04, 96);
      bufs.bhPhotonPos = makeBuffer(bhPhoton.pos);
      bufs.bhPhotonRadius = makeBuffer(bhPhoton.radius);
      bufs.bhPhotonIdx = makeIndexBuffer(bhPhoton.idx);
      bufs.bhPhotonCount = bhPhoton.count;

      bufs.bhGlow = makeBuffer(new Float32Array(6 * 9));

      bufs.moonOrbits = makeBuffer(new Float32Array(5 * 96 * 2 * 7));
      bufs.moonOrbitCount = 0;

      const white = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, white);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE,
        new Uint8Array([255, 255, 255, 255]));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      bufs.whiteTex = white;
    }

    // camera-facing atmosphere glow quad (updated on focus)
    bufs.planetAtmoVerts = new Float32Array(9 * 6);
    bufs.planetAtmo = makeBuffer(bufs.planetAtmoVerts);
    loadRealTextures();
    loadMoonTextures();

    galaxyCloud = buildGalaxyCloud();
    uploadCloud(galaxyCloud, 'galaxy');
    if (galaxyCloud.haze) uploadCloud(galaxyCloud.haze, 'galaxyHaze');
    if (galaxyCloud.dust) uploadCloud(galaxyCloud.dust, 'galaxyDust');

    // distant stars behind the galaxy
    {
      const bg = { pos: [], col: [], size: [] };
      for (let i = 0; i < 1300; i++) {
        const r = 120 + rand() * 420;
        const ct = rand() * 2 - 1;
        const st = Math.sqrt(1 - ct * ct);
        const ph = rand() * TAU;
        bg.pos.push(r * st * Math.cos(ph), r * st * Math.sin(ph), r * ct);
        const b = 0.35 + rand() * 0.4;
        bg.col.push(b * 0.75, b * 0.85, b);
        bg.size.push(0.20 + rand() * 0.55);
      }
      uploadCloud({
        pos: new Float32Array(bg.pos), col: new Float32Array(bg.col),
        size: new Float32Array(bg.size), count: bg.size.length,
      }, 'galaxyBg');
    }

    // Virgo Supercluster: galaxy groups, intracluster field and filaments.
    {
      const virgo = buildVirgoScene();
      uploadCloud(virgo.cloud, 'virgo');
      uploadCloud(virgo.bg, 'virgoBg');
      bufs.virgoGlows = makeBuffer(virgo.glows);
      bufs.virgoGlowCount = virgo.glowsCount;
      bufs.virgoLinks = makeBuffer(virgo.links);
      bufs.virgoLinkCount = virgo.linkCount;
    }

    // Local Group: Milky Way, Andromeda, Triangulum and dwarf satellites.
    localGroupData = buildLocalGroupScene();
    {
      const local = localGroupData;
      uploadCloud(local.cloud, 'localgroup');
      uploadCloud(local.dust, 'localDust');
      uploadCloud(local.bg, 'localBg');
      bufs.localGlows = makeBuffer(local.glows);
      bufs.localGlowCount = local.glowsCount;
      for (const level of Object.keys(BRANCH_LEVELS)) {
        uploadCloud(buildBranchCloud(level), `branch_${level}`);
      }
    }

    // galaxy glows: core, disk haze, bar, sun marker
    {
      const verts = [];
      const corners = [[-1, -1], [1, -1], [-1, 1], [1, -1], [1, 1], [-1, 1]];
      const addGlow = (center, size, color) => {
        for (const c of corners) {
          verts.push(center[0], center[1], center[2], c[0], c[1],
            color[0], color[1], color[2], size);
        }
      };
      addGlow([0, 0, 0], 0.9, [1.0, 0.68, 0.32]);
      addGlow([0, 0, 0], 15.0, [0.14, 0.18, 0.38]);
      addGlow([0, 0, 0], 25.0, [0.06, 0.09, 0.24]);
      for (let i = -1; i <= 1; i++) {
        addGlow([Math.cos(BAR_ANGLE) * i * 1.55, Math.sin(BAR_ANGLE) * i * 1.55, 0], 0.50, [0.78, 0.46, 0.20]);
      }
      addGlow(SUN, 0.85, [1.0, 0.98, 0.84]);
      for (const g of GLOBULARS) addGlow(g.pos, 0.72, [1.0, 0.82, 0.52]);
      bufs.galaxyGlows = makeBuffer(new Float32Array(verts));
      bufs.galaxyGlowCount = verts.length / 9;
    }

    // galaxy rings: solar orbit marker
    {
      const verts = [];
      const addSeg = (a, b, c) => {
        verts.push(a[0], a[1], a[2], c[0], c[1], c[2], c[3]);
        verts.push(b[0], b[1], b[2], c[0], c[1], c[2], c[3]);
      };
      const ring = (r, color, N) => {
        for (let i = 0; i < N; i++) {
          const a0 = (i / N) * TAU, a1 = ((i + 1) / N) * TAU;
          addSeg([Math.cos(a0) * r, Math.sin(a0) * r, 0.02],
            [Math.cos(a1) * r, Math.sin(a1) * r, 0.02], color);
        }
      };
      ring(0.45, [1.0, 0.84, 0.5, 0.62], 72);
      ring(0.85, [0.55, 0.85, 1.0, 0.22], 96);
      bufs.galaxyRings = makeBuffer(new Float32Array(verts));
      bufs.galaxyRingCount = verts.length / 7;
    }

    // galaxy labels use the static model positions below

    solarClouds = buildSolarClouds();
    uploadCloud(solarClouds.star, 'solarStars');
    uploadCloud(solarClouds.belt, 'solarBelt');
    uploadCloud(solarClouds.kuiper, 'solarKuiper');

    // solar orbit lines
    {
      const verts = [];
      const addSeg = (a, b, c) => {
        verts.push(a[0], a[1], a[2], c[0], c[1], c[2], c[3]);
        verts.push(b[0], b[1], b[2], c[0], c[1], c[2], c[3]);
      };
      for (const p of PLANETS) {
        if (p.isSun) continue;
        const c = p.color;
        const alpha = p.zh === '地球' ? 0.42 : 0.22;
        const N = 180;
        for (let i = 0; i < N; i++) {
          const a0 = (i / N) * TAU, a1 = ((i + 1) / N) * TAU;
          addSeg(orbitPosition(p, a0), orbitPosition(p, a1), [c[0], c[1], c[2], alpha]);
        }
      }
      bufs.solarOrbits = makeBuffer(new Float32Array(verts));
      bufs.solarOrbitCount = verts.length / 7;
    }

    // Saturn rings
    {
      const verts = [];
      const sat = PLANETS[5];
      const addSeg = (a, b, c) => {
        verts.push(a[0], a[1], a[2], c[0], c[1], c[2], c[3]);
        verts.push(b[0], b[1], b[2], c[0], c[1], c[2], c[3]);
      };
      for (const rr of SATURN_RINGS) {
        const N = 120;
        for (let i = 0; i < N; i++) {
          const a0 = (i / N) * TAU, a1 = ((i + 1) / N) * TAU;
          addSeg([
            sat.pos[0] + Math.cos(a0) * rr,
            sat.pos[1] + Math.sin(a0) * rr,
            sat.pos[2] + sat.size * 0.02,
          ], [
            sat.pos[0] + Math.cos(a1) * rr,
            sat.pos[1] + Math.sin(a1) * rr,
            sat.pos[2] + sat.size * 0.02,
          ], [0.92, 0.82, 0.62, 0.45]);
        }
      }
      saturnVerts = new Float32Array(verts);
      bufs.saturnRings = makeBuffer(saturnVerts);
      bufs.saturnRingCount = verts.length / 7;
    }

    // sun glow
    {
      const verts = [];
      const corners = [[-1, -1], [1, -1], [-1, 1], [1, -1], [1, 1], [-1, 1]];
      const addGlow = (center, size, color) => {
        for (const c of corners) {
          verts.push(center[0], center[1], center[2], c[0], c[1],
            color[0], color[1], color[2], size);
        }
      };
      addGlow([0, 0, 0], 0.6, [1.0, 0.78, 0.42]);
      addGlow([0, 0, 0], 0.2, [1.0, 0.96, 0.80]);
      bufs.sunGlowVerts = new Float32Array(verts);
      bufs.sunGlow = makeBuffer(bufs.sunGlowVerts);
      bufs.sunGlowCount = verts.length / 9;
    }

    // planets + moon
    {
      const verts = [];
      const corners = [[-1, -1], [1, -1], [-1, 1], [1, -1], [1, 1], [-1, 1]];
      const addPlanet = (center, size, color) => {
        for (const c of corners) {
          verts.push(center[0], center[1], center[2], c[0], c[1],
            color[0], color[1], color[2], size);
        }
      };
      for (const p of PLANETS) addPlanet(p.pos, p.size, p.color);
      // Earth's moon at its real mean distance (384,400 km)
      const earth = PLANETS[2];
      addPlanet([earth.pos[0] + kmToAu(384400), earth.pos[1], 0.0002], kmToAu(1737.4), [0.72, 0.72, 0.7]);
      planetVerts = new Float32Array(verts);
      bufs.planets = makeBuffer(planetVerts);
      bufs.planetCount = verts.length / 9;
    }
  }

  function resize() {
    if (!gl) return;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  function updateSolarMotion(dt) {
    if (!planetVerts) return;
    const step = Math.min(dt, 0.05);
    solarTime += step;
    for (let i = 0; i < PLANETS.length; i++) {
      const p = PLANETS[i];
      if (p.isSun) continue;
      p.meanAnomaly = (p.meanAnomaly + step * p.meanMotion) % TAU;
      const pos = orbitPosition(p, p.meanAnomaly);
      p.pos[0] = pos[0];
      p.pos[1] = pos[1];
      p.pos[2] = pos[2];
      p.spinAngle += step * p.spin;
      for (let v = 0; v < 6; v++) {
        const o = (i * 6 + v) * 9;
        planetVerts[o] = p.pos[0];
        planetVerts[o + 1] = p.pos[1];
        planetVerts[o + 2] = p.pos[2];
      }
    }
    // moon follows Earth
    {
      const earth = PLANETS[2];
      const o = (PLANETS.length * 6) * 9;
      for (let v = 0; v < 6; v++) {
        planetVerts[o + v * 9] = earth.pos[0] + kmToAu(384400);
        planetVerts[o + v * 9 + 1] = earth.pos[1];
        planetVerts[o + v * 9 + 2] = 0.0002;
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, bufs.planets);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, planetVerts);

    // Saturn rings are line geometry and must follow the planet
    if (saturnVerts) {
      const sat = PLANETS[5];
      let k = 0;
      for (const rr of SATURN_RINGS) {
        const N = 120;
        for (let i = 0; i < N; i++) {
          const a0 = (i / N) * TAU, a1 = ((i + 1) / N) * TAU;
          // first vertex
          saturnVerts[k] = sat.pos[0] + Math.cos(a0) * rr;
          saturnVerts[k + 1] = sat.pos[1] + Math.sin(a0) * rr;
          saturnVerts[k + 2] = sat.pos[2] + sat.size * 0.02;
          k += 7;
          // second vertex
          saturnVerts[k] = sat.pos[0] + Math.cos(a1) * rr;
          saturnVerts[k + 1] = sat.pos[1] + Math.sin(a1) * rr;
          saturnVerts[k + 2] = sat.pos[2] + sat.size * 0.02;
          k += 7;
        }
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, bufs.saturnRings);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, saturnVerts);
    }
  }

  /* ---------------- labels ---------------- */
  function localGroupLabels() {
    return [
      {
        zh: '银河系', en: 'Milky Way', pos: [0, 0, 0], sub: '~10 万光年 · 我们所在',
        kind: 'sun', priority: 200, enterTo: 'galaxy',
        meta: '棒旋星系 · 太阳系所在',
        blurb: '银河系是本星系群中质量最大的两个星系之一。双击进入银河系模型。',
      },
      {
        zh: '仙女座星系', en: 'Andromeda Galaxy', pos: [2.5, 0.20, 0.10], sub: 'M31 · ~250 万光年',
        kind: 'core', priority: 160, flip: true, enterTo: 'm31',
        meta: '本星系群最大成员 · 未来将与银河系合并',
        blurb: '仙女座星系是离银河系最近的大型螺旋星系，直径约 22 万光年，正以约 110 km/s 接近银河系。双击进入仙女座星系页面。',
      },
      {
        zh: '三角座星系', en: 'Triangulum Galaxy', pos: [2.82, -0.48, 0.22], sub: 'M33 · ~270 万光年',
        kind: 'core', priority: 90, flip: true, enterTo: 'm33',
        meta: '本星系群第三大星系',
        blurb: '三角座星系是较小的絮状螺旋星系，可能通过引力与仙女座星系相联系。双击进入三角座星系页面。',
      },
      {
        zh: '大麦哲伦云', en: 'Large Magellanic Cloud', pos: [0.18, 0.12, 0.03], sub: 'LMC · ~16 万光年',
        kind: 'core', priority: 120, flip: true, enterTo: 'lmc',
        meta: '银河系最大的卫星星系 · 塔兰图拉星云所在',
        blurb: '大麦哲伦云是银河系最大的卫星星系，拥有活跃的恒星形成区和著名的塔兰图拉星云。双击进入大麦哲伦云页面。',
      },
      {
        zh: '小麦哲伦云', en: 'Small Magellanic Cloud', pos: [0.24, -0.10, 0.06], sub: 'SMC · ~20 万光年',
        kind: 'core', priority: 110, flip: true, enterTo: 'smc',
        meta: '银河系卫星星系 · 与大麦哲伦云相互作用',
        blurb: '小麦哲伦云是银河系的卫星星系，形态不规则，正与大麦哲伦云发生引力相互作用。双击进入小麦哲伦云页面。',
      },
    ];
  }

  function branchLabels(level) {
    const sets = {
      m31: [
        { zh: 'M31* 核心', en: 'Andromeda Core', pos: [2.5, 0.20, 0.10], sub: '中心超大质量黑洞', kind: 'center', priority: 200, meta: '仙女座星系核心 · 约 1 亿倍太阳质量黑洞', blurb: '仙女座星系中心隐藏着一个超大质量黑洞 M31*，质量约为太阳的 1 亿倍。' },
        { zh: 'NGC 206', en: 'Star Cloud', pos: [2.62, 0.38, 0.12], sub: '亮星云 / 恒星形成区', kind: 'arm', priority: 90, flip: true, meta: '仙女座星系中的巨大恒星云', blurb: 'NGC 206 是仙女座星系中一个明亮的恒星形成区，包含大量年轻蓝巨星。' },
        { zh: 'M32', en: 'Satellite Galaxy', pos: [2.32, 0.12, 0.04], sub: '椭圆卫星星系', kind: 'core', priority: 70, meta: '仙女座星系伴星系', blurb: 'M32 是一个紧凑的椭圆状卫星星系，可能是仙女座星系早期并合留下的核心。' },
        { zh: 'M110', en: 'Satellite Galaxy', pos: [2.70, -0.08, 0.12], sub: '椭圆卫星星系', kind: 'core', priority: 60, flip: true, meta: '仙女座星系伴星系', blurb: 'M110 是仙女座星系的另一个椭圆状卫星星系，拥有较暗的尘埃带。' },
      ],
      m33: [
        { zh: 'M33 核心', en: 'Triangulum Core', pos: [2.82, -0.48, 0.22], sub: '星系核心 · HII 区', kind: 'center', priority: 200, meta: '三角座星系核心', blurb: '三角座星系的核心区域恒星密集，周围分布着大量年轻星团和 HII 区。' },
        { zh: 'NGC 604', en: 'Giant HII Region', pos: [2.95, -0.35, 0.24], sub: '巨型恒星形成区', kind: 'arm', priority: 100, flip: true, meta: '三角座星系最亮的 HII 区', blurb: 'NGC 604 是三角座星系中巨大的恒星形成区，直径约 1,500 光年，包含大量年轻大质量恒星。' },
        { zh: '絮状旋臂', en: 'Flocculent Arms', pos: [2.70, -0.55, 0.20], sub: '不规则旋臂结构', kind: 'arm', priority: 60, meta: '三角座星系 · 絮状螺旋', blurb: '三角座星系的旋臂较为松散破碎，呈现絮状结构，是研究恒星形成的理想目标。' },
      ],
      lmc: [
        { zh: '塔兰图拉星云', en: 'Tarantula Nebula', pos: [0.18, 0.16, 0.03], sub: '30 Doradus · 巨型 HII 区', kind: 'center', priority: 200, meta: '大麦哲伦云最活跃的恒星形成区', blurb: '塔兰图拉星云（30 Doradus）是大麦哲伦云中最亮的恒星形成区，也是本星系群中最活跃的星云之一。' },
        { zh: 'LMC 棒', en: 'LMC Bar', pos: [0.16, 0.12, 0.03], sub: '不规则星系棒', kind: 'arm', priority: 100, flip: true, meta: '大麦哲伦云主体', blurb: '大麦哲伦云具有明显的棒状主体，周围分布着气体、尘埃和年轻星团。' },
        { zh: 'LMC 晕', en: 'LMC Halo', pos: [0.24, 0.20, 0.04], sub: '外围恒星晕', kind: 'core', priority: 60, meta: '大麦哲伦云外围结构', blurb: '大麦哲伦云的外围恒星晕延伸到很远，记录着它与银河系及小麦哲伦云的相互作用历史。' },
      ],
      smc: [
        { zh: 'SMC 棒', en: 'SMC Bar', pos: [0.24, -0.10, 0.06], sub: '主体棒状结构', kind: 'center', priority: 200, meta: '小麦哲伦云主体', blurb: '小麦哲伦云的主体呈细长棒状，内部恒星形成活动活跃。' },
        { zh: 'SMC 翼', en: 'SMC Wing', pos: [0.30, -0.06, 0.07], sub: '东北方向延伸结构', kind: 'arm', priority: 100, flip: true, meta: '小麦哲伦云外围', blurb: '小麦哲伦云的“翼”是向大麦哲伦云方向延伸的结构，表明两个卫星星系正在相互作用。' },
        { zh: '星团区', en: 'Star Clusters', pos: [0.21, -0.14, 0.05], sub: '年轻星团与 HII 区', kind: 'core', priority: 60, meta: '小麦哲伦云恒星形成区', blurb: '小麦哲伦云拥有大量年轻星团和 HII 区，是研究低金属丰度恒星形成的天然实验室。' },
      ],
    };
    return sets[level] || [];
  }

  function virgoLabels() {
    return [
      {
        zh: '室女座星系团', en: 'Virgo Cluster', pos: [0, 0, 0], sub: '~16 Mpc · 核心',
        kind: 'center', priority: 200,
        meta: '室女座超星系团核心 · 约 1,300 个星系',
        blurb: '室女座星系团是离我们最近的富星系团，也是室女座超星系团的核心；M87、M49 等巨椭圆星系聚集在这里。',
      },
      {
        zh: '本星系群', en: 'Local Group', pos: VIRGO_LOCAL, sub: '~54 Mly · 银河系所在',
        kind: 'sun', priority: 190, enterTo: 'localgroup', flip: true,
        meta: '银河系 · 仙女座星系 · 约 80 个成员',
        blurb: '本星系群是室女座超星系团的一个外围成员，包含银河系、仙女座星系和约 80 个较小星系。双击进入本星系群。',
      },
      {
        zh: 'M87', en: 'Virgo A', pos: [2.5, 2.2, 1.0], sub: '~53 Mly · 巨椭圆星系',
        kind: 'core', priority: 70,
        meta: '室女座星系团 · 中央巨椭圆星系',
        blurb: 'M87 是室女座星系团中的巨椭圆星系，拥有相对论喷流和著名的超大质量黑洞。',
      },
      {
        zh: 'M49', en: 'Virgo B', pos: [-5, -4, -1], sub: '~56 Mly · 巨椭圆星系',
        kind: 'core', priority: 60,
        meta: '室女座星系团 · 最亮成员之一',
        blurb: 'M49 是室女座星系团中最亮的星系之一，一个巨大的椭圆星系。',
      },
      {
        zh: 'M81 群', en: 'M81 Group', pos: [-28, 18, 6], sub: '~12 Mly · 星系群',
        kind: 'arm', priority: 45, flip: true,
        meta: '本星系群邻近 · 相互作用星系群',
        blurb: 'M81 群包含 M81、M82 等明亮星系，是离本星系群较近的星系群。',
      },
      {
        zh: '半人马座 A 群', en: 'Centaurus A Group', pos: [-20, -30, 2], sub: '~13 Mly · 星系群',
        kind: 'arm', priority: 40,
        meta: '南天 · 活动星系核',
        blurb: '以半人马座 A（NGC 5128）为中心的星系群，包含一个强烈的射电源。',
      },
      {
        zh: '天炉座星系团', en: 'Fornax Cluster', pos: [20, -28, 6], sub: '~62 Mly · 星系团',
        kind: 'arm', priority: 38, flip: true,
        meta: '南天 · 富星系团',
        blurb: '天炉座星系团是室女座超星系团附近的富星系团，拥有大量椭圆星系。',
      },
    ];
  }

  function galaxyLabels() {
    return [
      {
        zh: '银心', en: 'Galactic Center', pos: [0, 0, 0],
        sub: '0 kpc · 人马座 A*', kind: 'center', priority: 120, blackhole: true, flip: true,
        meta: '银河系中心 · 超大质量黑洞',
        blurb: '银河系中心位于人马座方向，隐藏着约 400 万倍太阳质量的超大质量黑洞——人马座 A*。双击进入黑洞档案。',
      },
      {
        zh: '棒状核球', en: 'Central Bar', pos: [Math.cos(BAR_ANGLE) * 2.8, Math.sin(BAR_ANGLE) * 2.8, 0],
        sub: '~8 kpc', kind: 'core', priority: 70,
        meta: '银河系中心 · 恒星密集区',
        blurb: '银河系是一个棒旋星系，中心有一条由老年恒星组成的棒状结构，长约 8 kpc；棒的两端连接两条主旋臂。',
      },
      {
        zh: '英仙臂', en: 'Perseus Arm', pos: armPoint(1, 12),
        sub: '~12 kpc', kind: 'arm', priority: 60,
        meta: '主旋臂 · 恒星形成区',
        blurb: '银河系两条主旋臂之一，包含大量年轻恒星、气体云与恒星形成区。',
      },
      {
        zh: '人马-船底臂', en: 'Sagittarius-Carina Arm', pos: armPoint(2, 8.5),
        sub: '~8.5 kpc', kind: 'arm', priority: 55,
        meta: '次级旋臂 · 内侧结构',
        blurb: '银河系内侧的次级旋臂，穿过人马座与船底座方向；太阳系位于其附近的猎户臂上。',
      },
      {
        zh: '盾牌-半人马臂', en: 'Scutum-Centaurus Arm', pos: armPoint(0, 6.2),
        sub: '~6 kpc', kind: 'arm', priority: 50,
        meta: '主旋臂 · 内侧结构',
        blurb: '银河系两条主旋臂之一，从棒的一端延伸出去，恒星与分子云密度较高。',
      },
      {
        zh: '外臂', en: 'Outer Arm', pos: armPoint(3, 14),
        sub: '~14 kpc', kind: 'arm', priority: 40, flip: true,
        meta: '次级旋臂 · 外侧结构',
        blurb: '位于银河系外缘的次级旋臂，恒星密度较低，含有较多气体与尘埃。',
      },
      {
        zh: '太阳系', en: 'Solar System', pos: SUN,
        sub: '8.2 kpc · 你在这里', kind: 'sun', priority: 200,
        enterTo: 'solar', flip: true, meta: '猎户臂 · 本星系群',
        blurb: '太阳位于猎户臂（本地臂）上，距离银河系中心约 8.2 千秒差距（约 2.7 万光年）。双击这里进入太阳系。',
      },
      ...GLOBULARS.map((g, i) => ({
        zh: g.zh, en: g.en, pos: g.pos, sub: g.sub, kind: 'core',
        priority: 88 - i * 2, flip: i === 1, meta: g.meta, blurb: g.blurb,
      })),
    ];
  }

  function solarLabels() {
    const sunIndex = PLANETS.length - 1;
    const items = [
      {
        zh: '太阳', en: 'Sun', pos: [0, 0, 0], sub: 'G2V 主序星',
        kind: 'sun', priority: 200, planetIndex: sunIndex, color: [1.0, 0.85, 0.45],
        meta: 'G2V 主序星 · 太阳系质量的 99.86%',
        blurb: '太阳是一颗 G 型主序星，直径约 139 万公里，占太阳系总质量的 99.86%。',
      },
    ];
    for (let i = 0; i < PLANETS.length; i++) {
      const p = PLANETS[i];
      if (p.isSun) continue;
      items.push({
        zh: p.zh, en: p.en, pos: p.pos, sub: `${p.au.toFixed(2)} AU · ${p.type}`,
        kind: 'planet', priority: 70 + p.au * 2, color: p.color,
        planetIndex: i,
        flip: p.zh === '海王星',
        meta: `${p.type} · 轨道半径 ${p.au.toFixed(2)} AU`,
        blurb: p.blurb,
      });
    }
    items.push({
      zh: '小行星带', en: 'Asteroid Belt',
      pos: [Math.cos(2.0) * 2.7, Math.sin(2.0) * 2.7, 0],
      sub: '2.1–3.3 AU', kind: 'belt', priority: 35,
      meta: '岩石与金属小天体',
      blurb: '位于火星与木星之间的小行星带，包含数百万颗岩石与金属小天体。',
    });
    items.push({
      zh: '柯伊伯带', en: 'Kuiper Belt',
      pos: [Math.cos(4.1) * 40, Math.sin(4.1) * 40, 0],
      sub: '30–50 AU', kind: 'belt', priority: 30,
      meta: '冰质小天体 · 短周期彗星来源',
      blurb: '海王星轨道之外的冰质小天体带，是许多短周期彗星的来源。',
    });
    return items;
  }

  function makeLabel(item) {
    const el = document.createElement('div');
    el.className = 'label' +
      (item.kind === 'sun' ? ' sun' : '') +
      (item.kind === 'planet' ? ' planet' : '') +
      (item.kind === 'center' ? ' center' : '') +
      (item.priority >= 100 ? ' major' : '');
    if (item.color) {
      el.style.setProperty('--dot', `rgb(${Math.round(item.color[0] * 255)},${Math.round(item.color[1] * 255)},${Math.round(item.color[2] * 255)})`);
    }
    const dot = document.createElement('span');
    dot.className = 'dot';
    const txt = document.createElement('span');
    txt.className = 'txt';
    const b = document.createElement('b');
    b.textContent = item.zh;
    const i = document.createElement('i');
    i.textContent = `${item.en} · ${item.sub}`;
    txt.appendChild(b);
    txt.appendChild(i);
    if (item.enterTo) {
      const em = document.createElement('em');
      em.className = 'enter-tip';
      em.textContent = '双击进入 ↗';
      txt.appendChild(em);
    } else if (item.blackhole) {
      const em = document.createElement('em');
      em.className = 'enter-tip';
      em.textContent = '双击进入 ↗';
      txt.appendChild(em);
    } else if (item.planetIndex != null) {
      const em = document.createElement('em');
      em.className = 'enter-tip';
      em.textContent = '双击放大 ↗';
      txt.appendChild(em);
    }
    el.appendChild(dot);
    el.appendChild(txt);
    const action = item.blackhole ? () => focusBlackHole() :
      item.planetIndex != null ? () => focusPlanet(item.planetIndex) :
      item.enterTo ? () => enterLevel(item.enterTo) : null;
    bindDoubleActivate(el, action, () => openDetailInfo(item));
    labelLayer.appendChild(el);
    item.el = el;
    item.w = 0;
    item.h = 0;
    return item;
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

  function buildLabelsForLevel() {
    labelLayer.innerHTML = '';
    labels = (state.level === 'virgo' ? virgoLabels() :
      state.level === 'localgroup' ? localGroupLabels() :
      BRANCH_LEVELS[state.level] ? branchLabels(state.level) :
      state.level === 'galaxy' ? galaxyLabels() : solarLabels()).map(makeLabel);
    labels.sort((a, b) => b.priority - a.priority);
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
    if (w <= 0.001) return null;
    const inv = 1 / w;
    return { x: (x * inv * 0.5 + 0.5) * W, y: (-y * inv * 0.5 + 0.5) * H, w };
  }

  function updateDetailLabels() {
    const ghost = !state.labels;
    if (!state.open || state.focus !== null) {
      for (const l of labels) l.el.style.display = 'none';
      return;
    }
    if (W <= 900 && panel.classList.contains('open')) {
      for (const l of labels) l.el.style.display = 'none';
      return;
    }
    const placed = [];
    const topLimit = W < 700 ? 142 : 54;
    const compactLabels = W < 700 && state.level === 'galaxy';
    const panelRect = W > 900 ? panel.getBoundingClientRect() : null;
    for (const l of labels) {
      if (compactLabels && l.kind !== 'sun') {
        l.el.style.display = 'none';
        continue;
      }
      const projected = projectPoint(l.pos);
      if (!projected) {
        l.el.style.display = 'none';
        continue;
      }
      let px = projected.x;
      let py = projected.y;
      let edge = false;
      if (state.level === 'solar') {
        // Keep solar-system labels reachable: pin off-screen anchors to the edge.
        const pad = 28;
        const maxX = panelRect ? Math.min(W - pad, panelRect.left - 24) : W - pad;
        const minY = topLimit;
        const maxY = H - 38;
        if (px < pad) { px = pad; edge = true; }
        else if (px > maxX) { px = maxX; edge = true; }
        if (py < minY) { py = minY; edge = true; }
        else if (py > maxY) { py = maxY; edge = true; }
      } else if (px < 26 || px > W - 26 || py < -40 || py > H + 40) {
        l.el.style.display = 'none';
        continue;
      }
      const w = l.w || 150;
      const h = l.h || 30;
      if (panelRect && py > panelRect.top - 8 && py < panelRect.bottom + 8) {
        const rightEdge = px > W - 215 ? px : px + w;
        if (rightEdge > panelRect.left - 12) {
          l.el.style.display = 'none';
          continue;
        }
      }
      let bx = px, by = py;
      const dx = px - W * 0.5, dy = py - H * 0.5;
      const rc = Math.hypot(dx, dy);
      if (rc < 210 && rc > 1 && !edge) {
        const push = (210 - rc) * 0.24;
        bx += (dx / rc) * push;
        by += (dy / rc) * push;
      }
      const flip = l.flip || (edge && px > W * 0.68) || bx > W - 215;
      let chosen = null;
      for (const off of [0, 32, -32, 64, -64, 96, -96]) {
        const y = by + off;
        if (y < topLimit || y > H - 28) continue;
        let left = flip ? bx - w : bx;
        left = clamp(left, 8, Math.max(8, W - w - 8));
        const rect = { x: left - 8, y: y - h / 2 - 3, w: w + 16, h: h + 8 };
        let hit = false;
        for (const r of placed) {
          if (rect.x < r.x + r.w - 2 && rect.x + rect.w > r.x + 2 &&
              rect.y < r.y + r.h - 2 && rect.y + rect.h > r.y + 2) {
            hit = true; break;
          }
        }
        if (!hit) { chosen = { y, left }; break; }
      }
      if (!chosen) {
        l.el.style.display = 'none';
        continue;
      }
      placed.push({ x: chosen.left - 8, y: chosen.y - h / 2 - 3, w: w + 16, h: h + 8 });
      l.el.style.display = 'block';
      l.el.classList.toggle('ghost', ghost);
      l.el.classList.toggle('flip', flip);
      l.el.classList.toggle('edge', edge);
      const actualW = l.el.offsetWidth || w;
      l.w = actualW;
      let left = chosen.left;
      if (left + actualW > W - 8) left = Math.max(8, W - actualW - 8);
      if (panelRect && chosen.y > panelRect.top - 8 && chosen.y < panelRect.bottom + 8 &&
          left + actualW > panelRect.left - 10) {
        l.el.style.display = 'none';
        continue;
      }
      l.el.style.left = left.toFixed(1) + 'px';
      l.el.style.top = chosen.y.toFixed(1) + 'px';
      l.el.style.opacity = String(edge ? 0.78 : clamp(1.2 - projected.w / 400, 0.55, 1));
    }
  }

  const dInfo = {
    kicker: $('#dInfoKicker'), title: $('#dInfoTitle'), en: $('#dInfoEn'),
    meta: $('#dInfoMeta'), blurb: $('#dInfoBlurb'),
  };
  function openDetailInfo(item) {
    dInfo.kicker.textContent = item.kind === 'planet' ? 'PLANET' :
      item.kind === 'sun' ? 'STAR' :
      item.kind === 'arm' ? 'SPIRAL ARM' :
      item.kind === 'belt' ? 'SMALL BODIES' : 'MILKY WAY';
    dInfo.title.textContent = item.zh;
    dInfo.en.textContent = item.en;
    dInfo.meta.textContent = item.meta || item.sub;
    dInfo.blurb.textContent = item.blurb || '';
    infoCard.hidden = false;
  }
  $('#dInfoClose').addEventListener('click', () => { infoCard.hidden = true; });

  /* ---------------- planet inspection ---------------- */
  let solarOverviewSaved = null;
  let blackHoleFocus = false;
  let blackHoleSaved = null;

  function focusBlackHole() {
    if (state.level !== 'galaxy' || blackHoleFocus) return;
    closeLightbox();
    const c = cams.galaxy;
    blackHoleSaved = {
      theta: c.theta, phi: c.phi, radius: c.radius, target: c.target.slice(),
      min: c.min, max: c.max,
    };
    blackHoleFocus = true;
    root.classList.add('planet-focus');
    const pv = $('#planetView');
    if (pv) pv.hidden = false;
    setPanel(false);
    infoCard.hidden = true;
    updateBlackHolePanel();
    c.min = 3.2;
    c.max = 18;
    const offset = W <= 900 ? 0 : 8.8 * 0.12;
    const target = [
      -Math.sin(c.theta) * offset,
      Math.cos(c.theta) * offset,
      0,
    ];
    c.desired.theta = c.theta;
    c.desired.phi = c.phi;
    c.desired.radius = 8.8;
    c.desired.target = target;
    c.target = target.slice();
    holdUntil = 0;
    focusGuardUntil = performance.now() + 500;
    const back = $('#planetBack');
    if (back) back.lastChild.textContent = ' 返回银河系';
    const hint = document.querySelector('.planet-stage-hint');
    if (hint) hint.textContent = '拖动旋转 · 滚轮缩放 · 黑洞模型为示意尺度';
  }

  function exitBlackHole() {
    if (!blackHoleFocus) return;
    blackHoleFocus = false;
    const saved = blackHoleSaved;
    blackHoleSaved = null;
    const c = cams.galaxy;
    if (saved) {
      c.min = saved.min;
      c.max = saved.max;
      c.theta = saved.theta;
      c.phi = saved.phi;
      c.radius = saved.radius;
      c.target = saved.target.slice();
      c.desired.theta = saved.theta;
      c.desired.phi = saved.phi;
      c.desired.radius = saved.radius;
      c.desired.target = saved.target.slice();
    }
    root.classList.remove('planet-focus');
    const pv = $('#planetView');
    if (pv) pv.hidden = true;
    infoCard.hidden = true;
    focusGuardUntil = performance.now() + 400;
  }


  let lastScaleText = '';

  function commonsPhotoUrl(file, width = 900) {
    return 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(file) + '?width=' + width;
  }
  function commonsPageUrl(file) {
    return 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(file);
  }

  let currentGallery = [];
  let lightboxItems = [];
  let lightboxIndex = 0;

  function buildGalleryItems(idx) {
    const p = PLANETS[idx];
    const key = TEXTURE_KEYS[idx];
    const items = [];
    const seen = new Set();
    const push = (it) => {
      if (!it || !it.url || seen.has(it.url)) return;
      seen.add(it.url);
      items.push(Object.assign({ planetIndex: idx }, it));
    };
    push({
      url: commonsPhotoUrl(p.photo, 1200),
      title: `${p.zh} · 真实天文照片`,
      credit: p.credit,
      page: commonsPageUrl(p.photo),
    });
    if (window.PLANET_TEXTURES && window.PLANET_TEXTURES[key]) {
      push({
        url: window.PLANET_TEXTURES[key],
        title: `${p.zh} · 全球影像 / 纹理图`,
        credit: 'Solar System Scope · NASA imagery',
        page: 'https://www.solarsystemscope.com/textures/',
      });
    }
    const extra = (window.PLANET_GALLERY && window.PLANET_GALLERY[key]) || [];
    for (const it of extra) {
      push({
        url: it.url,
        title: it.title || `${p.zh} 照片`,
        credit: it.credit || 'Wikimedia Commons',
        page: it.page || '',
      });
    }
    return items;
  }

  function renderGallery(idx) {
    renderGalleryItems(buildGalleryItems(idx));
  }

  function buildMoonGalleryItems(p, m) {
    const key = moonKey(m);
    const info = moonInfo(m);
    const items = [];
    const seen = new Set();
    const fallback = getMoonPortrait(m);
    const push = (it) => {
      if (!it || !it.url || seen.has(it.url)) return;
      seen.add(it.url);
      items.push(Object.assign({ fallback }, it));
    };
    const extra = (window.MOON_GALLERY && window.MOON_GALLERY[key]) || [];
    if (key === 'io') {
      push({
        url: 'https://upload.wikimedia.org/wikipedia/commons/d/dc/Io_Voyager_1.png',
        title: 'Io (Voyager 1)',
        credit: 'NASA / JPL / Voyager 1',
        page: 'https://commons.wikimedia.org/wiki/File:Io_Voyager_1.png',
      });
    }
    const skip = /(map|diagram|size|processing|chart|graph|orbit|transit|eclipse|occultation|jupiter|family|icon|logo|names|quadrangle|plume molecules|collage|montage)/i;
    for (const it of extra) {
      if (skip.test(it.title || '') || /fileicon|\.ogg($|\?)/i.test(it.url || '')) continue;
      push({
        url: it.url,
        title: it.title || `${m.name} 照片`,
        credit: it.credit || 'NASA / JPL / Wikimedia Commons',
        page: it.page || '',
      });
    }
    const prefer = {
      io: /Io_Voyager_1/i,
      europa: /Full Disk|PIA00016/i,
      ganymede: /Trailing|global/i,
      callisto: /mosaic|PIA00080/i,
      moon: /FullMoon2010/i,
      enceladus: /north|Approaching/i,
      rhea: /full globe|2006/i,
      titan: /globe/i,
      iapetus: /Cassini probe|Final/i,
    };
    if (prefer[key] && items.length > 1) {
      items.sort((a, b) => {
        const pa = prefer[key].test(a.title + ' ' + a.url) ? 0 : 1;
        const pb = prefer[key].test(b.title + ' ' + b.url) ? 0 : 1;
        return pa - pb;
      });
    }
    if (!items.length) {
      push({
        url: fallback,
        title: `${m.name} · 本地纹理渲染`,
        credit: '本地渲染',
        page: '',
      });
    }
    return items;
  }

  function renderGalleryItems(items) {
    currentGallery = items || [];
    const el = $('#planetGallery');
    if (!el) return;
    el.innerHTML = '';
    currentGallery.forEach((it, i) => {
      const btn = document.createElement('button');
      btn.className = 'gallery-thumb';
      btn.type = 'button';
      btn.title = it.title;
      const img = document.createElement('img');
      img.src = it.url;
      img.alt = it.title;
      img.loading = 'lazy';
      img.onerror = () => { btn.classList.add('broken'); };
      btn.appendChild(img);
      btn.addEventListener('click', () => openLightbox(currentGallery, i));
      el.appendChild(btn);
    });
  }

  function showLightbox() {
    const item = lightboxItems[lightboxIndex];
    if (!item) return;
    const img = $('#lbImage');
    img.onerror = () => {
      img.onerror = null;
      img.src = item.fallback || getPlanetPortrait(item.planetIndex);
    };
    img.src = item.url;
    img.alt = item.title;
    $('#lbTitle').textContent = item.title;
    $('#lbCredit').textContent = item.credit || '';
    $('#lbCount').textContent = `${lightboxIndex + 1} / ${lightboxItems.length}`;
  }

  function openLightbox(items, index) {
    if (!items || !items.length) return;
    lightboxItems = items;
    lightboxIndex = clamp(index, 0, items.length - 1);
    $('#lightbox').hidden = false;
    document.body.classList.add('lightbox-open');
    showLightbox();
  }

  function closeLightbox() {
    const lb = $('#lightbox');
    if (!lb) return;
    lb.hidden = true;
    document.body.classList.remove('lightbox-open');
    $('#lbImage').src = '';
  }

  function stepLightbox(dir) {
    if (!lightboxItems.length) return;
    lightboxIndex = (lightboxIndex + dir + lightboxItems.length) % lightboxItems.length;
    showLightbox();
  }

  function updatePlanetPanel(idx) {
    const p = PLANETS[idx];
    const dossier = $('#planetDossier');
    if (dossier) dossier.scrollTop = 0;
    renderGallery(idx);
    $('#planetKicker').textContent = p.isSun
      ? 'STAR · G2V 主序星'
      : `PLANET ${String(idx + 1).padStart(2, '0')} · ${p.type}`;
    $('#planetName').textContent = p.zh;
    $('#planetEn').textContent = p.en.toUpperCase();
    $('#planetBlurb').textContent = p.blurb;
    $('#planetPhoto').alt = `${p.zh} 天文照片`;

    const photo = $('#planetPhoto');
    const badge = $('#planetPhotoBadge');
    const credit = $('#planetPhotoCredit');
    photo.src = getPlanetPortrait(idx);
    badge.textContent = 'LOCAL RENDER';
    credit.textContent = '本地纹理渲染 · 离线可用';

    const remote = commonsPhotoUrl(p.photo);
    const loader = new Image();
    loader.referrerPolicy = 'no-referrer';
    loader.onload = () => {
      if (state.focus !== idx) return;
      photo.src = remote;
      badge.textContent = p.isSun ? 'NASA / SDO' : 'NASA / JPL';
      credit.textContent = p.credit + ' · Wikimedia Commons';
    };
    loader.src = remote;

    const facts = [
      ['直径', p.diameter],
      ['质量', p.mass],
      ['距太阳', p.isSun ? '0 AU（太阳系中心）' : `${p.au} AU`],
      ['公转周期', p.period],
      ['自转周期', p.rotation],
      [p.isSun ? '行星系统' : '卫星', p.moons],
      ['表面温度', p.temp],
      ['类型', p.type],
    ];
    const factsEl = $('#planetFacts');
    factsEl.innerHTML = '';
    for (const [label, value] of facts) {
      const fact = document.createElement('div');
      fact.className = 'fact';
      const dt = document.createElement('dt');
      dt.textContent = label;
      const dd = document.createElement('dd');
      dd.textContent = value;
      fact.appendChild(dt);
      fact.appendChild(dd);
      factsEl.appendChild(fact);
    }

    const source = $('#planetSource');
    source.href = commonsPageUrl(p.photo);
    source.textContent = 'Wikimedia Commons';

    const moonBlock = $('#moonBlock');
    const moonNames = $('#planetMoons');
    if (moonBlock && moonNames) {
      moonNames.innerHTML = '';
      const list = p.moonList || [];
      moonBlock.hidden = list.length === 0;
      list.forEach((m, mi) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'moon-chip';
        chip.textContent = m.name;
        chip.addEventListener('click', () => focusMoon(idx, mi));
        moonNames.appendChild(chip);
      });
    }
    const switcher = $('#planetSwitcher');
    if (switcher) switcher.style.display = '';
    const switchLabel = $('#planetSwitcherLabel');
    if (switchLabel) switchLabel.style.display = '';
    const featuresBlock = $('#moonFeaturesBlock');
    if (featuresBlock) featuresBlock.hidden = true;
    const featuresList = $('#moonFeatures');
    if (featuresList) featuresList.innerHTML = '';
    const back = $('#planetBack');
    if (back) back.lastChild.textContent = ' 返回太阳系';
    const hint = document.querySelector('.planet-stage-hint');
    if (hint) hint.textContent = '拖动旋转 · 滚轮缩放 · 实时纹理球';
    syncMoonLabelButtons();

    document.querySelectorAll('#planetSwitcher .planet-chip').forEach((chip, i) => {
      chip.classList.toggle('on', i === idx);
    });
  }

  function getBlackHolePortrait() {
    if (portraitCache.has('bh')) return portraitCache.get('bh');
    const S = 620;
    const canvas = document.createElement('canvas');
    canvas.width = S;
    canvas.height = S;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#010204';
    ctx.fillRect(0, 0, S, S);
    const cx = S / 2, cy = S / 2;
    const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 290);
    glow.addColorStop(0, 'rgba(255, 176, 72, 0.55)');
    glow.addColorStop(0.22, 'rgba(255, 104, 24, 0.30)');
    glow.addColorStop(0.55, 'rgba(120, 42, 12, 0.15)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, S, S);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.20);
    ctx.scale(1, 0.34);
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = `rgba(255, ${170 - i * 42}, ${80 - i * 18}, ${0.42 - i * 0.10})`;
      ctx.lineWidth = 10 - i * 2;
      ctx.beginPath();
      ctx.arc(0, 0, 130 + i * 24, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(cx, cy, 74, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 214, 150, 0.78)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 81, 0, TAU);
    ctx.stroke();
    const url = canvas.toDataURL('image/jpeg', 0.9);
    portraitCache.set('bh', url);
    return url;
  }

  function buildBlackHoleGalleryItems() {
    const fallback = getBlackHolePortrait();
    const items = [];
    for (const it of (window.BLACKHOLE_GALLERY || [])) {
      if (!it || !it.url) continue;
      items.push({
        url: it.url,
        title: it.title || '人马座 A*',
        credit: it.credit || 'EHT / NASA / Wikimedia Commons',
        page: it.page || '',
        fallback,
      });
    }
    if (!items.length) {
      items.push({
        url: fallback,
        title: '人马座 A* · 本地示意渲染',
        credit: '本地渲染',
        page: '',
        fallback,
      });
    }
    return items;
  }

  function updateBlackHolePanel() {
    const items = buildBlackHoleGalleryItems();
    renderGalleryItems(items);
    const dossier = $('#planetDossier');
    if (dossier) dossier.scrollTop = 0;
    $('#planetKicker').textContent = 'SMBH · 银河系中心';
    $('#planetName').textContent = '人马座 A*';
    $('#planetEn').textContent = 'SAGITTARIUS A*';
    $('#planetBlurb').textContent = '银河系中心的超大质量黑洞，质量约为太阳的 430 万倍。事件视界本身不发光，周围炽热的吸积流、光子环和相对论性喷流让它在射电、X 射线与近红外波段可见。';
    $('#planetPhoto').alt = '人马座 A* 黑洞照片';
    const photo = $('#planetPhoto');
    const badge = $('#planetPhotoBadge');
    const credit = $('#planetPhotoCredit');
    photo.src = getBlackHolePortrait();
    badge.textContent = 'LOCAL RENDER';
    credit.textContent = '本地示意渲染 · 离线可用';
    const first = items[0];
    if (first && first.page) {
      const loader = new Image();
      loader.referrerPolicy = 'no-referrer';
      loader.onload = () => {
        if (!blackHoleFocus) return;
        photo.src = first.url;
        badge.textContent = 'EHT / NASA';
        credit.textContent = (first.credit || 'EHT / NASA') + ' · Wikimedia Commons';
      };
      loader.src = first.url;
    }

    const facts = [
      ['质量', '约 4.3×10⁶ M☉'],
      ['距地球', '约 26,000 光年 / 8.2 kpc'],
      ['事件视界', '约 0.08 AU'],
      ['阴影直径', '约 52 μas'],
      ['吸积率', '约 10⁻⁹ M☉/年'],
      ['观测', 'EHT 2017 / 2022'],
      ['类型', '超大质量黑洞'],
      ['宿主', '银河系'],
      ['状态', '低活跃吸积'],
      ['喷流', '弱 / 未完全确认'],
    ];
    const factsEl = $('#planetFacts');
    factsEl.innerHTML = '';
    for (const [label, value] of facts) {
      const fact = document.createElement('div');
      fact.className = 'fact';
      const dt = document.createElement('dt');
      dt.textContent = label;
      const dd = document.createElement('dd');
      dd.textContent = value;
      fact.appendChild(dt);
      fact.appendChild(dd);
      factsEl.appendChild(fact);
    }

    const source = $('#planetSource');
    source.href = first && first.page ? first.page : '#';
    source.textContent = first && first.page ? 'Wikimedia Commons' : '本地示意';

    const bhFeatureBlock = $('#moonFeaturesBlock');
    if (bhFeatureBlock) bhFeatureBlock.hidden = true;
    const moonBlock = $('#moonBlock');
    if (moonBlock) moonBlock.hidden = true;
    const switcher = $('#planetSwitcher');
    if (switcher) switcher.style.display = 'none';
    const switchLabel = $('#planetSwitcherLabel');
    if (switchLabel) switchLabel.style.display = 'none';
  }

  function updateMoonPanel(planetIdx, moonIdx) {
    const p = PLANETS[planetIdx];
    const m = p.moonList[moonIdx];
    const info = moonInfo(m);
    const key = moonKey(m);
    const displayName = (m.name || '').split(' ')[0];
    const enName = (m.name || '').split(' ').slice(1).join(' ') || info.en || '';
    const dossier = $('#planetDossier');
    if (dossier) dossier.scrollTop = 0;
    const items = buildMoonGalleryItems(p, m);
    renderGalleryItems(items);

    $('#planetKicker').textContent = `MOON · ${p.zh}卫星`;
    $('#planetName').textContent = displayName;
    $('#planetEn').textContent = (info.en || enName).toUpperCase();
    $('#planetBlurb').textContent = info.blurb || '';
    $('#planetPhoto').alt = `${displayName} 天文照片`;

    const photo = $('#planetPhoto');
    const badge = $('#planetPhotoBadge');
    const credit = $('#planetPhotoCredit');
    photo.src = getMoonPortrait(m);
    badge.textContent = 'LOCAL RENDER';
    credit.textContent = '本地纹理渲染 · 离线可用';
    const first = items[0];
    if (first && first.page) {
      const loader = new Image();
      loader.referrerPolicy = 'no-referrer';
      loader.onload = () => {
        if (!moonFocus || moonFocus.planetIdx !== planetIdx || moonFocus.moonIdx !== moonIdx) return;
        photo.src = first.url;
        badge.textContent = 'NASA / JPL';
        credit.textContent = (first.credit || 'NASA / JPL') + ' · Wikimedia Commons';
      };
      loader.src = first.url;
    }

    const facts = [
      ['直径', info.diameter || '—'],
      ['质量', info.mass || '—'],
      ['母星', p.zh],
      ['轨道半径', info.distance || '—'],
      ['轨道半径 / 母星半径', `${m.aR.toFixed(1)} R`],
      ['卫星半径 / 母星半径', `${m.rr.toFixed(3)} R`],
      ['公转周期', info.period || '—'],
      ['表面温度', info.temp || '—'],
      ['类型', info.type || '天然卫星'],
    ];
    const factsEl = $('#planetFacts');
    factsEl.innerHTML = '';
    for (const [label, value] of facts) {
      const fact = document.createElement('div');
      fact.className = 'fact';
      const dt = document.createElement('dt');
      dt.textContent = label;
      const dd = document.createElement('dd');
      dd.textContent = value;
      fact.appendChild(dt);
      fact.appendChild(dd);
      factsEl.appendChild(fact);
    }

    const featureBlock = $('#moonFeaturesBlock');
    const featureList = $('#moonFeatures');
    if (featureBlock && featureList) {
      featureList.innerHTML = '';
      const fs = info.features || [];
      featureBlock.hidden = fs.length === 0;
      for (const f of fs) {
        const chip = document.createElement('span');
        chip.className = 'moon-feature-chip';
        chip.textContent = f;
        featureList.appendChild(chip);
      }
    }

    const source = $('#planetSource');
    source.href = first && first.page ? first.page : '#';
    source.textContent = first && first.page ? 'Wikimedia Commons' : '本地纹理';

    const moonBlock = $('#moonBlock');
    if (moonBlock) moonBlock.hidden = true;
    const switcher = $('#planetSwitcher');
    if (switcher) switcher.style.display = 'none';
    const switchLabel = $('#planetSwitcherLabel');
    if (switchLabel) switchLabel.style.display = 'none';

    const back = $('#planetBack');
    if (back) back.lastChild.textContent = ` 返回${p.zh}`;
    const hint = document.querySelector('.planet-stage-hint');
    if (hint) hint.textContent = '拖动旋转 · 滚轮缩放 · 卫星真实半径比例';
  }

  function fitMoonSystem(planetIdx) {
    if (state.level !== 'solar' || state.focus !== planetIdx || moonFocus) return;
    const p = PLANETS[planetIdx];
    if (!p.moonList || !p.moonList.length) return;
    const c = cams.solar;
    const R = p.size * 1000;
    const maxA = p.moonList.reduce((mx, m) => Math.max(mx, m.aR), 0);
    const d = R * Math.max(8, maxA * 2.35);
    c.min = R * (p.ring ? 3.0 : 2.2);
    c.max = Math.max(c.max, d * 1.2);
    c.desired.radius = d;
    c.desired.target = p.pos.slice();
    c.desired.theta = c.theta;
    c.desired.phi = p.ring ? 0.94 : 1.10;
    c.target = p.pos.slice();
    holdUntil = 0;
    focusGuardUntil = performance.now() + 450;
    const hint = document.querySelector('.planet-stage-hint');
    if (hint) hint.textContent = `真实比例卫星系统 · 视野约 ${Math.round(d / R)} 倍行星半径 · 滚轮放大`;
  }

  function buildMoonLabels(p) {
    const host = $('#moonLabels');
    if (!host) return;
    host.innerHTML = '';
    moonLabelEls = (p.moonList || []).map((m, mi) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'moon-label';
      el.textContent = (m.name || '').split(' ')[0];
      el.title = m.name + ' · 双击聚焦';
      bindDoubleActivate(el, () => focusMoon(state.focus, mi), null);
      host.appendChild(el);
      return el;
    });
  }

  function syncMoonLabelButtons() {
    const local = $('#moonLabelToggle');
    if (local) {
      local.classList.toggle('on', state.moonLabels);
      local.textContent = state.moonLabels ? '卫星标签：开' : '卫星标签：关';
    }
    const ctrl = document.querySelector('[data-dtoggle="moonlabels"]');
    if (ctrl) ctrl.classList.toggle('on', state.moonLabels);
  }

  function setMoonLabels(on) {
    state.moonLabels = !!on;
    syncMoonLabelButtons();
    for (const el of moonLabelEls) el.classList.toggle('ghost', !state.moonLabels);
  }

  function updateMoonLabels() {
    if (!moonLabelEls.length) return;
    if (!state.open || state.level !== 'solar' || state.focus === null || moonFocus) {
      for (const el of moonLabelEls) el.style.display = 'none';
      return;
    }
    const ghost = !state.moonLabels;
    const p = PLANETS[state.focus];
    const panelRect = W > 900 ? panel.getBoundingClientRect() : null;
    for (let i = 0; i < moonLabelEls.length; i++) {
      const el = moonLabelEls[i];
      const q = projectPoint(moonWorldPos(p, p.moonList[i]));
      if (!q || q.x < 8 || q.x > W - 8 || q.y < 46 || q.y > H - 22) {
        el.style.display = 'none';
        continue;
      }
      if (panelRect && q.x > panelRect.left - 24 && q.y > panelRect.top - 10 && q.y < panelRect.bottom + 10) {
        el.style.display = 'none';
        continue;
      }
      el.style.display = 'block';
      el.classList.toggle('ghost', ghost);
      el.style.left = `${q.x.toFixed(1)}px`;
      el.style.top = `${q.y.toFixed(1)}px`;
    }
  }

  function focusMoon(planetIdx, moonIdx) {
    if (state.level !== 'solar' || state.focus !== planetIdx) return;
    const p = PLANETS[planetIdx];
    const m = p.moonList[moonIdx];
    if (!m) return;
    const c = cams.solar;
    if (!moonFocus) {
      moonFocusSaved = {
        theta: c.desired.theta,
        phi: c.desired.phi,
        radius: c.desired.radius,
        target: c.desired.target.slice(),
        min: c.min, max: c.max,
      };
    }
    moonFocus = { planetIdx, moonIdx, size: p.size * 1000 * m.rr };
    moonSpin = 0;
    for (const el of moonLabelEls) el.style.display = 'none';
    focusGuardUntil = performance.now() + 500;
    closeLightbox();
    getMoonTexture(m);
    updateMoonPanel(planetIdx, moonIdx);

    const moonPos = moonWorldPos(p, m);
    const theta = c.theta;
    const phi = clamp(c.phi, 0.55, 2.3);
    const d = moonFocus.size * 4.6;
    const offset = W <= 900 ? 0 : d * 0.12;
    c.min = moonFocus.size * 2.2;
    c.max = moonFocus.size * 16;
    c.desired.theta = theta;
    c.desired.phi = phi;
    c.desired.radius = d;
    c.desired.target = [
      moonPos[0] - Math.sin(theta) * offset,
      moonPos[1] + Math.cos(theta) * offset,
      moonPos[2],
    ];
    c.theta = theta;
    c.phi = phi;
    c.radius = d;
    c.target = c.desired.target.slice();
    holdUntil = 0;
  }

  function exitMoonFocus() {
    if (!moonFocus) return;
    const saved = moonFocusSaved;
    moonFocus = null;
    moonFocusSaved = null;
    const c = cams.solar;
    if (saved) {
      c.min = saved.min;
      c.max = saved.max;
      c.desired.theta = saved.theta;
      c.desired.phi = saved.phi;
      c.desired.radius = saved.radius;
      c.desired.target = saved.target.slice();
      c.theta = saved.theta;
      c.phi = saved.phi;
      c.radius = saved.radius;
      c.target = saved.target.slice();
    }
    const p = PLANETS[state.focus];
    if (p) updatePlanetPanel(state.focus);
    const back = $('#planetBack');
    if (back) back.lastChild.textContent = ' 返回太阳系';
    const hint = document.querySelector('.planet-stage-hint');
    if (hint) hint.textContent = '拖动旋转 · 滚轮缩放 · 实时纹理球';
    focusGuardUntil = performance.now() + 450;
  }

  function focusPlanet(idx) {
    if (state.level !== 'solar' || idx == null || !PLANETS[idx]) return;
    if (state.focus === idx) return;
    if (moonFocus) exitMoonFocus();
    closeLightbox();
    const c = cams.solar;
    if (state.focus === null) {
      solarOverviewSaved = {
        theta: c.theta,
        phi: c.phi,
        radius: c.radius,
        target: c.target.slice(),
      };
    }
    state.focus = idx;
    focusTime = 0;
    root.classList.add('planet-focus');
    focusGuardUntil = performance.now() + 650;
    const pv = $('#planetView');
    if (pv) pv.hidden = false;
    setPanel(false);
    infoCard.hidden = true;

    getPlanetTexture(idx);
    updatePlanetPanel(idx);
    buildMoonLabels(PLANETS[idx]);

    const p = PLANETS[idx];
    const sl = Math.hypot(p.pos[0], p.pos[1], p.pos[2]) || 1;
    const sun = [-p.pos[0] / sl, -p.pos[1] / sl, -p.pos[2] / sl];
    const theta = Math.atan2(sun[1], sun[0]) + 0.55;
    const phi = p.ring ? 0.94 : 1.10;
    if (p.spotLon != null) p.spinAngle = theta + p.spotLon;
    const mobile = W <= 900;
    const focusScale = 1000;
    for (const q of PLANETS) q.focusScale = 1;
    p.focusScale = focusScale;
    buildMoonOrbitLines(p);
    const focusSize = p.size * focusScale;
    const d = focusSize * (p.ring ? (mobile ? 8.8 : 5.8) : (mobile ? 8.0 : 4.6));
    const offset = mobile ? 0 : d * 0.12;
    const rx = -Math.sin(theta);
    const ry = Math.cos(theta);
    const maxMoonA = (p.moonList || []).reduce((mx, m) => Math.max(mx, m.aR), 0);
    c.min = focusSize * (p.ring ? 3.0 : 2.2);
    c.max = focusSize * Math.max(20, maxMoonA * 2.2);
    c.desired.theta = theta;
    c.desired.phi = phi;
    c.desired.radius = d;
    c.desired.target = [
      p.pos[0] + rx * offset,
      p.pos[1] + ry * offset,
      mobile ? -d * 0.12 : 0,
    ];
    holdUntil = 0;
  }

  function exitPlanetFocus() {
    if (state.focus === null) return;
    closeLightbox();
    for (const el of moonLabelEls) el.style.display = 'none';
    moonFocus = null;
    moonFocusSaved = null;
    const old = PLANETS[state.focus];
    if (old) old.focusScale = 1;
    state.focus = null;
    root.classList.remove('planet-focus');
    const pv = $('#planetView');
    if (pv) pv.hidden = true;
    infoCard.hidden = true;
    cams.solar.min = 0.00008;
    cams.solar.max = 260;
    if (solarOverviewSaved) {
      const c = cams.solar;
      c.desired.theta = solarOverviewSaved.theta;
      c.desired.phi = solarOverviewSaved.phi;
      c.desired.radius = solarOverviewSaved.radius;
      c.desired.target = solarOverviewSaved.target.slice();
      solarOverviewSaved = null;
    }
    holdUntil = 0;
  }

  function clearPlanetFocus() {
    if (state.focus !== null) {
      const old = PLANETS[state.focus];
      if (old) old.focusScale = 1;
    }
    for (const el of moonLabelEls) el.style.display = 'none';
    moonLabelEls = [];
    moonFocus = null;
    moonFocusSaved = null;
    state.focus = null;
    root.classList.remove('planet-focus');
    const pv = $('#planetView');
    if (pv) pv.hidden = true;
    cams.solar.min = 0.00008;
    cams.solar.max = 260;
    solarOverviewSaved = null;
  }

  /* ---------------- camera / input ---------------- */
  function cameraEye() {
    const c = activeCam();
    const sp = Math.sin(c.phi), cp = Math.cos(c.phi);
    return [
      c.target[0] + c.radius * sp * Math.cos(c.theta),
      c.target[1] + c.radius * sp * Math.sin(c.theta),
      c.target[2] + c.radius * cp,
    ];
  }
  function cameraBasis() {
    const c = activeCam();
    const eye = cameraEye();
    const f = [
      c.target[0] - eye[0], c.target[1] - eye[1], c.target[2] - eye[2],
    ];
    const fl = Math.hypot(f[0], f[1], f[2]) || 1;
    f[0] /= fl; f[1] /= fl; f[2] /= fl;
    let up = [0, 0, 1];
    let r = [
      f[1] * up[2] - f[2] * up[1],
      f[2] * up[0] - f[0] * up[2],
      f[0] * up[1] - f[1] * up[0],
    ];
    const rl = Math.hypot(r[0], r[1], r[2]) || 1;
    r = [r[0] / rl, r[1] / rl, r[2] / rl];
    up = [
      r[1] * f[2] - r[2] * f[1],
      r[2] * f[0] - r[0] * f[2],
      r[0] * f[1] - r[1] * f[0],
    ];
    return { eye, f, r, up };
  }

  function screenToOrbitPlane(x, y) {
    const { eye, f, r, up } = cameraBasis();
    const ndcX = (x / W) * 2 - 1;
    const ndcY = 1 - (y / H) * 2;
    const tan = Math.tan(21 * DEG);
    const aspect = W / H;
    let dir = [
      f[0] + r[0] * ndcX * tan * aspect + up[0] * ndcY * tan,
      f[1] + r[1] * ndcX * tan * aspect + up[1] * ndcY * tan,
      f[2] + r[2] * ndcX * tan * aspect + up[2] * ndcY * tan,
    ];
    const l = Math.hypot(dir[0], dir[1], dir[2]) || 1;
    dir = [dir[0] / l, dir[1] / l, dir[2] / l];
    if (Math.abs(dir[2]) < 1e-7) return null;
    const t = -eye[2] / dir[2];
    if (t <= 0) return null;
    return [eye[0] + dir[0] * t, eye[1] + dir[1] * t, 0];
  }

  function updateCamera(dt) {
    const c = activeCam();
    if (state.rotate && state.focus === null && !dragging && performance.now() > holdUntil) {
      c.desired.theta += dt * c.speed;
    }
    const k = 1 - Math.pow(0.0008, dt);
    c.theta = lerp(c.theta, c.desired.theta, k);
    c.phi = lerp(c.phi, c.desired.phi, k);
    if (c.radius > 0 && c.desired.radius > 0 && state.level === 'solar') {
      c.radius = Math.exp(lerp(Math.log(c.radius), Math.log(c.desired.radius), k));
    } else {
      c.radius = lerp(c.radius, c.desired.radius, k);
    }
    for (let i = 0; i < 3; i++) c.target[i] = lerp(c.target[i], c.desired.target[i], k);
  }

  let dragging = false;
  let dragMode = null;
  let lastX = 0, lastY = 0;
  let holdUntil = 0;
  let focusGuardUntil = 0;
  let autoOutLock = 0;

  function maybeAutoOut() {
    if (!state.open || state.focus !== null || warping || performance.now() < autoOutLock) return;
    const limit = AUTO_OUT_RADIUS[state.level];
    if (!limit) return;
    if (activeCam().desired.radius < limit) return;
    autoOutLock = performance.now() + 1800;
    if (BRANCH_LEVELS[state.level]) enterLevel('localgroup');
    else if (state.level === 'solar') enterLevel('galaxy');
    else if (state.level === 'galaxy') enterLevel('localgroup');
    else if (state.level === 'localgroup') enterLevel('virgo');
    else if (state.level === 'virgo') goCosmic();
  }
  let pointers = new Map();
  let pinchStart = 0, pinchRadius = 0;
  let downX = 0, downY = 0, downT = 0;
  let lastCanvasClick = 0, lastCanvasX = 0, lastCanvasY = 0;

  canvas.addEventListener('pointerdown', (e) => {
    downX = e.clientX;
    downY = e.clientY;
    downT = performance.now();
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const pts = [...pointers.values()];
      pinchStart = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchRadius = activeCam().desired.radius;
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
    if (warping) return;
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const pts = [...pointers.values()];
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (pinchStart > 0) {
        const c = activeCam();
        c.desired.radius = clamp(pinchRadius * (pinchStart / Math.max(1, d)), c.min, c.max);
        if (d < pinchStart) maybeAutoOut();
      }
      return;
    }
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    const c = activeCam();
    if (dragMode === 'pan') {
      const b = cameraBasis();
      const s = c.radius * 0.0012;
      for (let i = 0; i < 3; i++) {
        c.desired.target[i] -= (b.r[i] * dx - b.up[i] * dy) * s;
      }
      const limit = state.level === 'galaxy' ? 18 : 80;
      const tr = Math.hypot(c.desired.target[0], c.desired.target[1], c.desired.target[2]);
      if (tr > limit) {
        const f = limit / tr;
        for (let i = 0; i < 3; i++) c.desired.target[i] *= f;
      }
    } else {
      c.desired.theta -= dx * 0.0052;
      c.desired.phi = clamp(c.desired.phi - dy * 0.0048, 0.08, Math.PI - 0.08);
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
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (performance.now() < focusGuardUntil || warping) return;
    const c = activeCam();
    if (state.level === 'solar' && state.focus === null && e.deltaY < 0) {
      const hit = screenToOrbitPlane(e.clientX, e.clientY);
      if (hit) {
        c.desired.target = [
          clamp(hit[0], -80, 80),
          clamp(hit[1], -80, 80),
          0,
        ];
      }
    }
    c.desired.radius = clamp(c.desired.radius * Math.exp(e.deltaY * 0.004), c.min, c.max);
    if (state.level === 'solar' && state.focus === null && e.deltaY < 0 && c.desired.radius < 0.02) {
      const tx = c.desired.target;
      let best = -1;
      let bestD = 0.05;
      for (let i = 0; i < PLANETS.length; i++) {
        const p = PLANETS[i];
        const d = Math.hypot(p.pos[0] - tx[0], p.pos[1] - tx[1]);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
      if (best >= 0) focusPlanet(best);
    }
    if (e.deltaY > 0) maybeAutoOut();
    holdUntil = performance.now() + 2500;
    hideHint();
  }, { passive: false });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  function detailLabelAt(x, y) {
    let best = null;
    let bestD = 58;
    for (const l of labels) {
      const p = projectPoint(l.pos);
      if (!p) continue;
      const d = Math.hypot(x - p.x, y - p.y);
      if (d < bestD) {
        bestD = d;
        best = l;
      }
    }
    if (!best && state.level === 'galaxy') {
      const bh = projectPoint([0, 0, 0]);
      if (bh && Math.hypot(x - bh.x, y - bh.y) < 60) {
        best = labels.find((l) => l.blackhole) || null;
      }
    }
    return best;
  }

  canvas.addEventListener('click', (e) => {
    if (performance.now() - downT > 550) return;
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) return;
    const now = performance.now();
    const sameSpot = Math.hypot(e.clientX - lastCanvasX, e.clientY - lastCanvasY) < 18;
    if (now - lastCanvasClick > 650 || !sameSpot) {
      const hit = detailLabelAt(e.clientX, e.clientY);
      if (hit) openDetailInfo(hit);
      else infoCard.hidden = true;
      lastCanvasClick = now;
      lastCanvasX = e.clientX;
      lastCanvasY = e.clientY;
      return;
    }
    lastCanvasClick = 0;
    if (state.level === 'localgroup') {
      const mw = projectPoint(LOCAL_GROUP_MEMBERS.mw);
      if (mw && Math.hypot(e.clientX - mw.x, e.clientY - mw.y) < 85) {
        enterLevel('galaxy');
      }
      return;
    }
    if (state.level === 'virgo') {
      const lg = projectPoint(VIRGO_LOCAL);
      if (lg && Math.hypot(e.clientX - lg.x, e.clientY - lg.y) < 65) {
        enterLevel('localgroup');
      }
      return;
    }
    if (state.level === 'galaxy' && !blackHoleFocus) {
      const bh = projectPoint([0, 0, 0]);
      if (bh && Math.hypot(e.clientX - bh.x, e.clientY - bh.y) < 70) {
        focusBlackHole();
        return;
      }
      const p = projectPoint(SUN);
      if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 80) {
        enterLevel('solar');
      }
      return;
    }
    if (state.level !== 'solar') return;
    if (state.focus !== null) {
      if (moonFocus) return;
      const p = PLANETS[state.focus];
      let bestMoon = -1;
      let bestMoonDist = 26;
      for (let i = 0; i < (p.moonList || []).length; i++) {
        const q = projectPoint(moonWorldPos(p, p.moonList[i]));
        if (!q) continue;
        const d = Math.hypot(e.clientX - q.x, e.clientY - q.y);
        if (d < bestMoonDist) {
          bestMoonDist = d;
          bestMoon = i;
        }
      }
      if (bestMoon >= 0) focusMoon(state.focus, bestMoon);
      return;
    }
    let best = -1;
    let bestD = 30;
    for (let i = 0; i < PLANETS.length; i++) {
      const p = projectPoint(PLANETS[i].pos);
      if (!p) continue;
      const d = Math.hypot(e.clientX - p.x, e.clientY - p.y);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    if (best >= 0) focusPlanet(best);
  });

  /* ---------------- rendering ---------------- */
  function drawBG() {
    gl.disable(gl.BLEND);
    gl.useProgram(progs.bg.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufs.bg);
    gl.enableVertexAttribArray(progs.bg.attribs.aPos);
    gl.vertexAttribPointer(progs.bg.attribs.aPos, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function drawCloud(key, alpha, sizeScale) {
    const b = bufs[key];
    if (!b) return;
    const p = progs.point;
    gl.useProgram(p.program);
    gl.uniformMatrix4fv(p.uniforms.uVP, false, viewProj);
    gl.uniform1f(p.uniforms.uPixelFactor, canvas.height * 0.95);
    gl.uniform1f(p.uniforms.uSizeScale, state.pointScale * sizeScale);
    gl.uniform1f(p.uniforms.uAlpha, alpha * state.bright);
    bindAttr(p.attribs.aPos, b.pos, 3, 0, 0);
    bindAttr(p.attribs.aColor, b.col, 3, 0, 0);
    bindAttr(p.attribs.aSize, b.size, 1, 0, 0);
    gl.drawArrays(gl.POINTS, 0, b.count);
  }
  function drawLines(key, count) {
    const b = bufs[key];
    if (!b) return;
    const p = progs.line;
    gl.useProgram(p.program);
    gl.uniformMatrix4fv(p.uniforms.uVP, false, viewProj);
    bindAttr(p.attribs.aPos, b, 3, 7 * 4, 0);
    bindAttr(p.attribs.aColor, b, 4, 7 * 4, 12);
    gl.drawArrays(gl.LINES, 0, count);
  }
  function drawSprites(key, count, alpha, prog) {
    const b = bufs[key];
    if (!b) return;
    const p = prog || progs.sprite;
    gl.useProgram(p.program);
    gl.uniformMatrix4fv(p.uniforms.uView, false, viewMat);
    gl.uniformMatrix4fv(p.uniforms.uProj, false, projMat);
    gl.uniform1f(p.uniforms.uAlpha, alpha);
    bindAttr(p.attribs.aCenter, b, 3, 9 * 4, 0);
    bindAttr(p.attribs.aCorner, b, 2, 9 * 4, 12);
    bindAttr(p.attribs.aColor, b, 3, 9 * 4, 20);
    bindAttr(p.attribs.aSize, b, 1, 9 * 4, 32);
    gl.drawArrays(gl.TRIANGLES, 0, count);
  }
  function drawPlanets() {
    if (!bufs.planets) return;
    const p = progs.planet;
    gl.useProgram(p.program);
    gl.uniformMatrix4fv(p.uniforms.uView, false, viewMat);
    gl.uniformMatrix4fv(p.uniforms.uProj, false, projMat);
    gl.uniform1f(p.uniforms.uAlpha, 1.0);
    bindAttr(p.attribs.aCenter, bufs.planets, 3, 9 * 4, 0);
    bindAttr(p.attribs.aCorner, bufs.planets, 2, 9 * 4, 12);
    bindAttr(p.attribs.aColor, bufs.planets, 3, 9 * 4, 20);
    bindAttr(p.attribs.aSize, bufs.planets, 1, 9 * 4, 32);
    gl.drawArrays(gl.TRIANGLES, 0, bufs.planetCount);
  }

  function drawSphere(p, textured, index) {
    const s = progs.sphere;
    if (!s) return;
    gl.useProgram(s.program);
    const model = planetModel(p, p.spinAngle || 0);
    gl.uniformMatrix4fv(s.uniforms.uModel, false, model);
    gl.uniformMatrix4fv(s.uniforms.uView, false, viewMat);
    gl.uniformMatrix4fv(s.uniforms.uProj, false, projMat);
    const pl = Math.hypot(p.pos[0], p.pos[1], p.pos[2]) || 1;
    gl.uniform3f(s.uniforms.uLightDir, -p.pos[0] / pl, -p.pos[1] / pl, -p.pos[2] / pl);
    const eye = cameraEye();
    gl.uniform3f(s.uniforms.uEye, eye[0], eye[1], eye[2]);
    gl.uniform3fv(s.uniforms.uTint, p.color);
    gl.uniform3fv(s.uniforms.uRim, p.atmo || p.color);
    gl.uniform1f(s.uniforms.uHasTex, textured ? 1 : 0);
    gl.uniform1f(s.uniforms.uHasNormal, 0);
    gl.uniform1f(s.uniforms.uBumpStrength, 0);
    gl.uniform1f(s.uniforms.uEmissive, p.isSun ? 1 : 0);
    gl.activeTexture(gl.TEXTURE0);
    const tex = textured && index != null ? getPlanetGLTexture(index) : bufs.whiteTex;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(s.uniforms.uTex, 0);

    bindAttr(s.attribs.aPos, bufs.spherePos, 3, 0, 0);
    bindAttr(s.attribs.aNormal, bufs.sphereNorm, 3, 0, 0);
    bindAttr(s.attribs.aUv, bufs.sphereUv, 2, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufs.sphereIdx);
    gl.drawElements(gl.TRIANGLES, bufs.sphereCount, gl.UNSIGNED_SHORT, 0);
  }

  function drawRing(p) {
    const r = progs.ring;
    if (!r) return;
    const prefix = p.uranusRing ? 'uranusRing' : 'ring';
    gl.useProgram(r.program);
    const model = ringModel(p);
    gl.uniformMatrix4fv(r.uniforms.uModel, false, model);
    gl.uniformMatrix4fv(r.uniforms.uView, false, viewMat);
    gl.uniformMatrix4fv(r.uniforms.uProj, false, projMat);
    const color = p.ringColor || [0.94, 0.85, 0.64];
    gl.uniform3f(r.uniforms.uColor, color[0], color[1], color[2]);
    gl.uniform1f(r.uniforms.uAlphaScale, p.ringAlpha == null ? 1 : p.ringAlpha);
    bindAttr(r.attribs.aPos, bufs[prefix + 'Pos'], 3, 0, 0);
    bindAttr(r.attribs.aRadius, bufs[prefix + 'Radius'], 1, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufs[prefix + 'Idx']);
    gl.drawElements(gl.TRIANGLES, bufs[prefix + 'Count'], gl.UNSIGNED_SHORT, 0);
  }

  function drawCloudLayer(p) {
    const c = progs.cloud;
    const tex = getCloudGLTexture();
    if (!c || !tex) return;
    gl.useProgram(c.program);
    const cloudPlanet = { ...p, size: p.size * 1.012 };
    const model = planetModel(cloudPlanet, p.spinAngle + 0.18);
    gl.uniformMatrix4fv(c.uniforms.uModel, false, model);
    gl.uniformMatrix4fv(c.uniforms.uView, false, viewMat);
    gl.uniformMatrix4fv(c.uniforms.uProj, false, projMat);
    const pl = Math.hypot(p.pos[0], p.pos[1], p.pos[2]) || 1;
    gl.uniform3f(c.uniforms.uLightDir, -p.pos[0] / pl, -p.pos[1] / pl, -p.pos[2] / pl);
    gl.uniform1f(c.uniforms.uAlpha, 0.62);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(c.uniforms.uCloudTex, 0);
    bindAttr(c.attribs.aPos, bufs.spherePos, 3, 0, 0);
    bindAttr(c.attribs.aNormal, bufs.sphereNorm, 3, 0, 0);
    bindAttr(c.attribs.aUv, bufs.sphereUv, 2, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufs.sphereIdx);
    gl.drawElements(gl.TRIANGLES, bufs.sphereCount, gl.UNSIGNED_SHORT, 0);
  }

  function buildMoonOrbitLines(p) {
    if (!gl || !bufs.moonOrbits) return;
    const R = p.size * 1000;
    const verts = [];
    const list = (p.moonList || []).slice(0, 5);
    for (const m of list) {
      const orbit = R * m.aR;
      for (let i = 0; i < 96; i++) {
        const a0 = (i / 96) * TAU;
        const a1 = ((i + 1) / 96) * TAU;
        for (const [ang, rr] of [[a0, orbit], [a1, orbit]]) {
          verts.push(
            p.pos[0] + Math.cos(ang) * rr,
            p.pos[1] + Math.sin(ang) * rr,
            p.pos[2],
            0.34, 0.58, 0.82, 0.20
          );
        }
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, bufs.moonOrbits);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(verts));
    bufs.moonOrbitCount = verts.length / 7;
  }

  function moonWorldPos(p, m, time = focusTime) {
    const R = p.size * 1000;
    const orbit = R * m.aR;
    const period = m.period || 1;
    const speed = (m.retro ? -1 : 1) * 0.1 * 1.77 / period;
    const ang = m.phase + time * speed;
    return [
      p.pos[0] + Math.cos(ang) * orbit,
      p.pos[1] + Math.sin(ang) * orbit,
      p.pos[2],
    ];
  }

  function drawFocusMoons(p) {
    if (!p.moonList || !p.moonList.length) return;
    const R = p.size * 1000;
    for (const m of p.moonList) {
      const pos = moonWorldPos(p, m);
      drawSphere({
        pos,
        size: R * m.rr,
        tilt: 0,
        axes: m.axes,
        spinAngle: focusTime * 0.4,
        color: m.color,
        atmo: m.color,
      }, false, null);
    }
  }

  function drawAtmosphere(p, alpha = 0.30, scale = 1.45, prog) {
    const corners = [[-1, -1], [1, -1], [-1, 1], [1, -1], [1, 1], [-1, 1]];
    const v = bufs.planetAtmoVerts;
    let k = 0;
    for (const c of corners) {
      v[k++] = p.pos[0];
      v[k++] = p.pos[1];
      v[k++] = p.pos[2];
      v[k++] = c[0];
      v[k++] = c[1];
      v[k++] = p.atmo[0];
      v[k++] = p.atmo[1];
      v[k++] = p.atmo[2];
      v[k++] = p.size * (p.focusScale || 1) * scale;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, bufs.planetAtmo);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, v);
    drawSprites('planetAtmo', 6, alpha, prog);
  }

  function drawBHGlow(scale) {
    const b = bufs.bhGlow;
    if (!b) return;
    const corners = [[-1, -1], [1, -1], [-1, 1], [1, -1], [1, 1], [-1, 1]];
    const size = 2.9 * scale;
    const arr = new Float32Array(6 * 9);
    for (let i = 0; i < 6; i++) {
      const o = i * 9;
      arr[o] = 0; arr[o + 1] = 0; arr[o + 2] = 0;
      arr[o + 3] = corners[i][0];
      arr[o + 4] = corners[i][1];
      arr[o + 5] = 1.0; arr[o + 6] = 0.34; arr[o + 7] = 0.07;
      arr[o + 8] = size;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, arr);
    drawSprites('bhGlow', 6, 0.18);
  }

  function drawBlackHole(scale, intensity) {
    const disk = progs.bhDisk;
    if (!disk) return;
    // Event horizon: black sphere with a hot photon rim.
    const bh = {
      pos: [0, 0, 0.0001],
      size: 0.55 * scale,
      tilt: 22,
      spinAngle: blackHoleTime * 0.06,
      color: [0.003, 0.002, 0.006],
      atmo: [1.0, 0.38, 0.08],
    };
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.disable(gl.DEPTH_TEST);
    drawBHGlow(scale);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    drawSphere(bh, false, null);

    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.useProgram(disk.program);
    gl.uniformMatrix4fv(disk.uniforms.uView, false, viewMat);
    gl.uniformMatrix4fv(disk.uniforms.uProj, false, projMat);
    gl.uniform1f(disk.uniforms.uTime, blackHoleTime);
    gl.uniform1f(disk.uniforms.uIntensity, intensity);
    let model = mat4Translation(0, 0, 0);
    model = mat4Multiply(new Float32Array(16), model, mat4RotationX(1.02));
    model = mat4Multiply(new Float32Array(16), model, mat4RotationZ(0.38));
    model = mat4Multiply(new Float32Array(16), model, mat4Scale(scale, scale, scale));
    gl.uniformMatrix4fv(disk.uniforms.uModel, false, model);
    bindAttr(disk.attribs.aPos, bufs.bhDiskPos, 3, 0, 0);
    bindAttr(disk.attribs.aRadius, bufs.bhDiskRadius, 1, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufs.bhDiskIdx);
    gl.drawElements(gl.TRIANGLES, bufs.bhDiskCount, gl.UNSIGNED_SHORT, 0);

    // Thin photon ring on the same plane.
    gl.uniform1f(disk.uniforms.uIntensity, intensity * 1.5);
    bindAttr(disk.attribs.aPos, bufs.bhPhotonPos, 3, 0, 0);
    bindAttr(disk.attribs.aRadius, bufs.bhPhotonRadius, 1, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufs.bhPhotonIdx);
    gl.drawElements(gl.TRIANGLES, bufs.bhPhotonCount, gl.UNSIGNED_SHORT, 0);
    gl.depthMask(true);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
  }

  function renderLocalGroup() {
    drawCloud('localBg', 0.50, 1.0);
    drawSprites('localGlows', bufs.localGlowCount, 0.24);
    drawCloud('localgroup', 0.98, 0.95);
    if (bufs.localDust) {
      gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
      drawCloud('localDust', 0.42, 1.0);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    }
  }

  function renderBranch(level) {
    drawCloud('localBg', 0.42, 1.0);
    drawCloud(`branch_${level}`, 1.0, 1.05);
  }

  function renderVirgo() {
    drawCloud('virgoBg', 0.50, 1.0);
    drawLines('virgoLinks', bufs.virgoLinkCount);
    drawSprites('virgoGlows', bufs.virgoGlowCount, 0.18);
    drawCloud('virgo', 0.90, 0.92);
  }

  function renderGalaxy() {
    drawCloud('galaxyBg', 0.55, 1.0);
    drawSprites('galaxyGlows', bufs.galaxyGlowCount, 0.50);
    if (bufs.galaxyHaze) drawCloud('galaxyHaze', 0.62, 1.0);
    drawCloud('galaxy', 0.96, 1.08);
    if (bufs.galaxyDust) {
      gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
      drawCloud('galaxyDust', 0.82, 1.0);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    }
    drawLines('galaxyRings', bufs.galaxyRingCount);
    drawBlackHole(0.42, 1.0);
  }

  function renderBlackHoleFocus() {
    drawCloud('galaxyBg', 0.55, 1.0);
    drawBlackHole(1.0, 1.25);
  }

  function updateSunGlow(radius) {
    const b = bufs.sunGlowVerts;
    if (!b) return;
    const s0 = radius * 0.0060;
    const s1 = radius * 0.0024;
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? s0 : s1;
      for (let v = 0; v < 6; v++) b[(i * 6 + v) * 9 + 8] = s;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, bufs.sunGlow);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, b);
  }

  function updatePlanetMarkers(radius) {
    if (!planetVerts) return;
    const size = radius * 0.0016;
    for (let o = 8; o < planetVerts.length; o += 9) planetVerts[o] = size;
    gl.bindBuffer(gl.ARRAY_BUFFER, bufs.planets);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, planetVerts);
  }

  function renderSolar() {
    const c = activeCam();
    drawCloud('solarStars', 0.8, 1.0);
    if (state.orbits) drawLines('solarOrbits', bufs.solarOrbitCount);
    drawCloud('solarBelt', 0.55, 1.0);
    drawCloud('solarKuiper', 0.50, 1.0);
    updateSunGlow(c.radius);
    drawSprites('sunGlow', bufs.sunGlowCount, 0.9);
    if (c.radius > 0.05) {
      updatePlanetMarkers(c.radius);
      drawPlanets();
    }

    // solid spheres, with depth so they occlude orbit lines / each other
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND);
    for (const p of PLANETS) {
      if (p.isSun) continue;
      drawSphere(p, false, null);
    }
    const earth = PLANETS[2];
    drawSphere({
      pos: [earth.pos[0] + kmToAu(384400), earth.pos[1], 0.0002],
      size: kmToAu(1737.4),
      tilt: 0,
      spinAngle: 0.4,
      color: [0.72, 0.72, 0.70],
      atmo: [0.6, 0.6, 0.6],
    }, false, null);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.depthMask(true);
    gl.disable(gl.DEPTH_TEST);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
  }

  function drawTexturedMoon(m, pos, size, spin) {
    const s = progs.sphere;
    if (!s) return;
    gl.useProgram(s.program);
    const ax = m.axes || [1, 1, 1];
    let model = mat4Translation(pos[0], pos[1], pos[2]);
    model = mat4Multiply(new Float32Array(16), model, mat4RotationZ(spin));
    model = mat4Multiply(new Float32Array(16), model, mat4Scale(size * ax[0], size * ax[1], size * ax[2]));
    gl.uniformMatrix4fv(s.uniforms.uModel, false, model);
    gl.uniformMatrix4fv(s.uniforms.uView, false, viewMat);
    gl.uniformMatrix4fv(s.uniforms.uProj, false, projMat);
    const pl = Math.hypot(pos[0], pos[1], pos[2]) || 1;
    gl.uniform3f(s.uniforms.uLightDir, -pos[0] / pl, -pos[1] / pl, -pos[2] / pl);
    const eye = cameraEye();
    gl.uniform3f(s.uniforms.uEye, eye[0], eye[1], eye[2]);
    gl.uniform3fv(s.uniforms.uTint, m.color || [0.7, 0.7, 0.7]);
    gl.uniform3fv(s.uniforms.uRim, m.color || [0.7, 0.7, 0.7]);
    gl.uniform1f(s.uniforms.uHasTex, 1);
    gl.uniform1f(s.uniforms.uHasNormal, 1);
    gl.uniform1f(s.uniforms.uBumpStrength, 1.8);
    gl.uniform1f(s.uniforms.uEmissive, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, getMoonGLTexture(m));
    gl.uniform1i(s.uniforms.uTex, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, getMoonNormalGLTexture(m));
    gl.uniform1i(s.uniforms.uNormalTex, 1);
    bindAttr(s.attribs.aPos, bufs.spherePos, 3, 0, 0);
    bindAttr(s.attribs.aNormal, bufs.sphereNorm, 3, 0, 0);
    bindAttr(s.attribs.aUv, bufs.sphereUv, 2, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufs.sphereIdx);
    gl.drawElements(gl.TRIANGLES, bufs.sphereCount, gl.UNSIGNED_SHORT, 0);
  }

  function renderPlanetFocus() {
    const idx = state.focus;
    if (idx == null) return;
    const p = PLANETS[idx];
    if (moonFocus) {
      const m = p.moonList[moonFocus.moonIdx];
      drawCloud('solarStars', 0.8, 1.0);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(true);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.BLEND);
      drawTexturedMoon(m, moonWorldPos(p, m), moonFocus.size, moonSpin);
      gl.disable(gl.DEPTH_TEST);
      return;
    }
    drawCloud('solarStars', 0.8, 1.0);

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND);
    drawSphere(p, true, idx);

    if (idx === 2 && getCloudGLTexture()) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      drawCloudLayer(p);
      gl.depthMask(true);
    }

    if (p.ring) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      drawRing(p);
      gl.depthMask(true);
    }
    if (p.moonList && p.moonList.length) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      drawLines('moonOrbits', bufs.moonOrbitCount);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      drawFocusMoons(p);
    }
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    if (p.isSun) {
      drawAtmosphere(p, 0.55, 1.28, progs.corona);
      drawAtmosphere(p, 0.06, 1.55, progs.corona);
    } else {
      drawAtmosphere(p);
    }
  }

  function render() {
    if (!gl || !state.open) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.005, 0.008, 0.018, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    drawBG();

    const c = activeCam();
    const eye = cameraEye();
    const up = [0, 0, 1];
    mat4LookAt(viewMat, eye, c.target, up);
    const cfg = CONFIG[state.level];
    let near = cfg.near;
    let far = cfg.far;
    if (blackHoleFocus) {
      near = 0.01;
      far = 90;
    } else if (state.level === 'solar') {
      near = Math.max(1e-8, c.radius * 0.0025);
      far = Math.max(c.radius * 8, near * 20000);
    }
    mat4Perspective(projMat, 42 * DEG, canvas.width / canvas.height, near, far);
    mat4Multiply(viewProj, projMat, viewMat);

    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);

    if (blackHoleFocus) {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      renderBlackHoleFocus();
      gl.disable(gl.BLEND);
      updateDetailLabels();
      return;
    }

    if (state.focus !== null) {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      renderPlanetFocus();
      gl.disable(gl.BLEND);
      updateMoonLabels();
      return;
    }

    if (state.level === 'virgo') {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      renderVirgo();
    } else if (state.level === 'localgroup') {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      renderLocalGroup();
    } else if (BRANCH_LEVELS[state.level]) {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      renderBranch(state.level);
    } else if (state.level === 'galaxy') {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      renderGalaxy();
    } else {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      renderSolar();
    }
    gl.disable(gl.BLEND);
    updateMoonLabels();
  }

  /* ---------------- UI ---------------- */
  function fillRange(input) {
    const p = (input.value - input.min) / (input.max - input.min) * 100;
    input.style.setProperty('--p', p + '%');
  }
  function setPanel(open) {
    panel.classList.toggle('open', open);
    if (fab) fab.style.display = open ? 'none' : '';
  }
  function crumbPath(level) {
    if (level === 'virgo') return ['cosmic', 'laniakea', 'virgo'];
    if (level === 'localgroup') return ['cosmic', 'laniakea', 'virgo', 'localgroup'];
    if (BRANCH_LEVELS[level]) return ['cosmic', 'laniakea', 'virgo', 'localgroup', level];
    if (level === 'galaxy') return ['cosmic', 'laniakea', 'virgo', 'localgroup', 'galaxy'];
    if (level === 'solar') return ['cosmic', 'laniakea', 'virgo', 'localgroup', 'galaxy', 'solar'];
    return ['cosmic', 'laniakea'];
  }

  function renderDetailCrumbs() {
    const host = $('#detailCrumbs');
    if (!host) return;
    const names = { cosmic: '可观测宇宙', laniakea: '拉尼亚凯亚', virgo: '室女座超星系团', localgroup: '本星系群', galaxy: '银河系', solar: '太阳系' };
    for (const k of Object.keys(BRANCH_LEVELS)) names[k] = BRANCH_LEVELS[k].title;
    const path = crumbPath(state.level);
    host.innerHTML = path.map((level, i) => {
      const on = level === state.level ? ' class="on"' : '';
      return `<button data-dlevel="${level}"${on}>${names[level]}</button>` + (i < path.length - 1 ? '<i>/</i>' : '');
    }).join('');
  }

  function setLevelUI() {
    const cfg = LEVELS[state.level];
    root.dataset.level = state.level;
    document.body.dataset.detail = state.level;
    $('#detailTitle').textContent = cfg.title;
    $('#detailEyebrow').textContent = cfg.eyebrow;
    $('#detailPanelTitle').textContent = cfg.panel;
    $('#detailScale').textContent = cfg.scale;
    $('#detailHintText').textContent = cfg.hint;
    $('#dStatA').textContent = cfg.stats[0][0];
    $('#dStatALabel').textContent = cfg.stats[0][1];
    $('#dStatB').textContent = cfg.stats[1][0];
    $('#dStatBLabel').textContent = cfg.stats[1][1];
    $('#dStatC').textContent = cfg.stats[2][0];
    $('#dStatCLabel').textContent = cfg.stats[2][1];
    renderDetailCrumbs();
    infoCard.hidden = true;
    setPanel(false);
  }

  function switchLevel(level, intro = true) {
    closeLightbox();
    if (blackHoleFocus) exitBlackHole();
    if (state.focus !== null) clearPlanetFocus();
    state.level = level;
    const c = activeCam();
    const mobileScale = W < 900 ? (BRANCH_LEVELS[level] ? 1.30 : (level === 'galaxy' ? 1.95 : 1.9)) : 1;
    const defR = c.def.radius * mobileScale;
    c.theta = c.def.theta - (intro ? 0.12 : 0);
    c.phi = c.def.phi + (intro ? 0.08 : 0);
    c.radius = defR * (intro ? 1.55 : 1);
    const homeTarget = BRANCH_LEVELS[level] ? BRANCH_LEVELS[level].target.slice() :
      level === 'virgo' ? VIRGO_VIEW_TARGET.slice() :
      level === 'localgroup' ? LOCAL_GROUP_VIEW_TARGET.slice() : [0, 0, 0];
    c.target = homeTarget;
    c.desired = {
      theta: c.def.theta,
      phi: c.def.phi,
      radius: defR,
      target: homeTarget.slice(),
    };
    holdUntil = 0;
    setLevelUI();
    buildLabelsForLevel();
    if (state.level === 'solar') {
      // start a little further out, then settle onto the system
      c.radius = defR * 1.35;
    }
  }

  function enterLevel(level) {
    if (!state.open) return;
    if (blackHoleFocus) {
      exitBlackHole();
      if (level === 'galaxy') return;
    }
    if (state.level === level) return;
    if (warping) {
      setTimeout(() => enterLevel(level), 80);
      return;
    }
    const c = activeCam();
    if (BRANCH_LEVELS[level] && state.level === 'localgroup') {
      c.desired.target = BRANCH_LEVELS[level].target.slice();
      c.desired.radius = cams[level].def.radius;
      holdUntil = 0;
    } else if (level === 'localgroup' && BRANCH_LEVELS[state.level]) {
      c.desired.target = LOCAL_GROUP_VIEW_TARGET.slice();
      c.desired.radius = cams.localgroup.def.radius;
      holdUntil = 0;
    } else if (level === 'solar' && state.level === 'galaxy') {
      c.desired.target = [SUN[0], SUN[1], SUN[2]];
      c.desired.radius = 2.1;
      holdUntil = 0;
    } else if (level === 'galaxy' && state.level === 'solar') {
      c.desired.target = [0, 0, 0];
      c.desired.radius = Math.max(4, c.radius * 0.22);
      holdUntil = 0;
    } else if (level === 'galaxy' && state.level === 'virgo') {
      c.desired.target = VIRGO_LOCAL.slice();
      c.desired.radius = 2.2;
      holdUntil = 0;
    } else if (level === 'localgroup' && state.level === 'virgo') {
      c.desired.target = VIRGO_LOCAL.slice();
      c.desired.radius = 1.8;
      holdUntil = 0;
    } else if (level === 'galaxy' && state.level === 'localgroup') {
      c.desired.target = LOCAL_GROUP_MEMBERS.mw.slice();
      c.desired.radius = 0.16;
      holdUntil = 0;
    } else if (level === 'localgroup' && state.level === 'galaxy') {
      c.desired.target = [0, 0, 0];
      c.desired.radius = Math.max(4.5, c.radius * 0.20);
      holdUntil = 0;
    } else if (level === 'virgo' && (state.level === 'localgroup' || BRANCH_LEVELS[state.level])) {
      c.desired.target = [0, 0, 0];
      c.desired.radius = 18;
      holdUntil = 0;
    } else if (level === 'virgo' && state.level === 'galaxy') {
      c.desired.target = VIRGO_VIEW_TARGET.slice();
      c.desired.radius = Math.max(80, c.radius * 0.72);
      holdUntil = 0;
    }
    const label = BRANCH_LEVELS[level] ? `进入${BRANCH_LEVELS[level].title}` :
      level === 'solar' ? '进入太阳系' :
      level === 'galaxy' ? (state.level === 'solar' ? '返回银河系' : '进入银河系') :
      level === 'localgroup' ? (BRANCH_LEVELS[state.level] ? '返回本星系群' : (state.level === 'galaxy' ? '返回本星系群' : '进入本星系群')) :
      level === 'virgo' ? (state.level === 'localgroup' ? '返回室女座超星系团' : '进入室女座超星系团') :
      '切换层级';
    Warp.play(label, () => switchLevel(level, true));
  }

  function leaveDetailToStage(stage) {
    goCosmic();
    setTimeout(() => {
      if (window.__COSMIC__) window.__COSMIC__.setStage(stage, true);
    }, 1300);
  }

  function goCosmic() {
    if (!state.open) return;
    if (warping) {
      setTimeout(goCosmic, 80);
      return;
    }
    Warp.play('返回宇宙网', () => closeDetail());
  }

  function openDetail(level = 'galaxy') {
    if (state.open) {
      if (state.level !== level) switchLevel(level, true);
      return;
    }
    try {
      if (!gl) initGL();
      state.open = true;
      root.hidden = false;
      root.setAttribute('aria-hidden', 'false');
      document.body.classList.add('detail-open');
      resize();
      switchLevel(level, true);
      const q = new URLSearchParams(location.search);
      if (q.get('dpanel') === '1') setPanel(true);
      const planetParam = (q.get('planet') || '').toLowerCase();
      if (level === 'solar' && planetParam) {
        const pi = PLANETS.findIndex((p) => p.en.toLowerCase() === planetParam || p.zh === planetParam);
        if (pi >= 0) setTimeout(() => focusPlanet(pi), 180);
      }
      if (q.get('lightbox') === '1') {
        setTimeout(() => {
          const thumb = document.querySelector('#planetGallery .gallery-thumb');
          if (thumb) thumb.click();
        }, 900);
      }
      const moonParam = (q.get('moon') || '').toLowerCase();
      if (level === 'solar' && moonParam) {
        setTimeout(() => {
          const pi = PLANETS.findIndex((p) => p.moonList && p.moonList.some((m) => moonKey(m) === moonParam));
          if (pi < 0) return;
          const mi = PLANETS[pi].moonList.findIndex((m) => moonKey(m) === moonParam);
          if (state.focus !== pi) focusPlanet(pi);
          setTimeout(() => focusMoon(pi, mi), 650);
        }, 350);
      }
      if (level === 'galaxy' && q.get('bh') === '1') {
        setTimeout(() => focusBlackHole(), 700);
      }
      if (!loopRunning) {
        loopRunning = true;
        lastT = 0;
        requestAnimationFrame(loop);
      }
    } catch (err) {
      console.error(err);
      state.open = false;
      root.hidden = true;
      document.body.classList.remove('detail-open');
      window.dispatchEvent(new Event('detailclosed'));
    }
  }

  function closeDetail() {
    state.open = false;
    closeLightbox();
    if (blackHoleFocus) exitBlackHole();
    if (state.focus !== null) clearPlanetFocus();
    root.hidden = true;
    root.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('detail-open');
    loopRunning = false;
    infoCard.hidden = true;
    setPanel(false);
    window.dispatchEvent(new Event('detailclosed'));
  }

  function hideHint() {
    const h = $('#detailHint');
    if (h) h.classList.add('hide');
  }

  /* ---------------- bind ---------------- */
  function bindUI() {
    const dBright = $('#dBright');
    const dSize = $('#dSize');
    dBright.addEventListener('input', () => {
      state.bright = Number(dBright.value) / 100;
      $('#dBrightVal').textContent = dBright.value + '%';
      fillRange(dBright);
    });
    dSize.addEventListener('input', () => {
      state.pointScale = Number(dSize.value) / 100;
      $('#dSizeVal').textContent = dSize.value + '%';
      fillRange(dSize);
    });
    fillRange(dBright);
    fillRange(dSize);

    document.querySelectorAll('[data-dtoggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.dtoggle;
        if (key === 'moonlabels') {
          setMoonLabels(!state.moonLabels);
          return;
        }
        if (key === 'labels') state.labels = !state.labels;
        if (key === 'rotate') state.rotate = !state.rotate;
        if (key === 'orbits') state.orbits = !state.orbits;
        btn.classList.toggle('on', !!state[key]);
        if (key === 'rotate') holdUntil = 0;
      });
    });

    $('#detailBack').addEventListener('click', goCosmic);
    $('#dCosmic').addEventListener('click', goCosmic);
    $('#dEnterSolar').addEventListener('click', () => enterLevel('solar'));
    $('#dEnterLocalGroup').addEventListener('click', () => enterLevel('localgroup'));
    $('#dEnterGalaxy').addEventListener('click', () => enterLevel('galaxy'));
    $('#dBackLocalGroup').addEventListener('click', () => enterLevel('localgroup'));
    $('#dBackLocalGroupBranch').addEventListener('click', () => enterLevel('localgroup'));
    $('#dBackVirgo').addEventListener('click', () => enterLevel('virgo'));
    $('#dBackGalaxy').addEventListener('click', () => enterLevel('galaxy'));
    $('#detailPanelClose').addEventListener('click', () => setPanel(false));
    if (fab) fab.addEventListener('click', () => setPanel(true));
    $('#detailSources').addEventListener('click', () => {
      const m = document.querySelector('#sourcesModal');
      if (m) m.hidden = false;
    });
    $('#planetBack').addEventListener('click', () => {
      if (blackHoleFocus) exitBlackHole();
      else if (moonFocus) exitMoonFocus();
      else exitPlanetFocus();
    });
    const moonLabelToggle = $('#moonLabelToggle');
    if (moonLabelToggle) moonLabelToggle.addEventListener('click', () => setMoonLabels(!state.moonLabels));
    const moonSystemBtn = $('#moonSystemBtn');
    if (moonSystemBtn) moonSystemBtn.addEventListener('click', () => {
      if (state.focus !== null && !moonFocus) fitMoonSystem(state.focus);
    });
    $('#planetPhoto').addEventListener('click', () => {
      if (currentGallery.length) openLightbox(currentGallery, 0);
    });
    $('#lbClose').addEventListener('click', closeLightbox);
    $('#lbPrev').addEventListener('click', () => stepLightbox(-1));
    $('#lbNext').addEventListener('click', () => stepLightbox(1));
    $('#lightbox').addEventListener('click', (e) => {
      if (e.target.id === 'lightbox') closeLightbox();
    });

    const switcher = $('#planetSwitcher');
    if (switcher) {
      PLANETS.forEach((p, i) => {
        const chip = document.createElement('button');
        chip.className = 'planet-chip';
        chip.style.setProperty('--chip', `rgb(${Math.round(p.color[0] * 255)},${Math.round(p.color[1] * 255)},${Math.round(p.color[2] * 255)})`);
        const dot = document.createElement('i');
        const label = document.createElement('span');
        label.textContent = p.zh;
        chip.appendChild(dot);
        chip.appendChild(label);
        chip.addEventListener('click', () => focusPlanet(i));
        switcher.appendChild(chip);
      });
    }

    $('#detailCrumbs').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-dlevel]');
      if (!b) return;
      const level = b.dataset.dlevel;
      if (level === 'cosmic') leaveDetailToStage('universe');
      else if (level === 'laniakea') leaveDetailToStage('laniakea');
      else if (level === 'solar' && state.focus !== null) exitPlanetFocus();
      else if (level !== state.level) enterLevel(level);
    });

    window.addEventListener('keydown', (e) => {
      if (!state.open) return;
      const lb = $('#lightbox');
      if (lb && !lb.hidden) {
        if (e.key === 'Escape') { closeLightbox(); e.preventDefault(); return; }
        if (e.key === 'ArrowLeft') { stepLightbox(-1); e.preventDefault(); return; }
        if (e.key === 'ArrowRight') { stepLightbox(1); e.preventDefault(); return; }
      }
      if (e.key === 'Escape') {
        if (blackHoleFocus) {
          exitBlackHole();
          return;
        }
        if (state.focus !== null) {
          if (moonFocus) exitMoonFocus();
          else exitPlanetFocus();
          return;
        }
        infoCard.hidden = true;
        setPanel(false);
      }
      if (e.key.toLowerCase() === 'r') {
        if (blackHoleFocus) {
          exitBlackHole();
        } else if (state.focus !== null) {
          if (moonFocus) exitMoonFocus();
          else exitPlanetFocus();
        } else switchLevel(state.level, true);
      }
    });
    window.addEventListener('resize', () => {
      if (!state.open) return;
      resize();
      if (state.focus !== null) return;
      const c = activeCam();
      if (c.desired.radius < c.min) c.desired.radius = c.min;
    });
  }

  /* ---------------- loop ---------------- */
  function loop(t) {
    if (!state.open) { loopRunning = false; return; }
    if (!lastT) lastT = t;
    const dt = Math.min(0.05, (t - lastT) / 1000);
    lastT = t;
    blackHoleTime += dt;
    updateCamera(dt);
    if (state.level === 'solar') {
      const c = activeCam();
      let scaleText;
      if (state.focus !== null) {
        const p = PLANETS[state.focus];
        scaleText = `${p.isSun ? '恒星' : '行星'} ${p.zh} · 直径 ${p.diameter}`;
      } else {
        const span = c.radius * 2;
        const km = span * AU_KM;
        scaleText = span >= 1
          ? `视野 ${span.toFixed(1)} AU`
          : km >= 10000
            ? `视野 ${(km / 10000).toFixed(1)} 万 km`
            : `视野 ${km.toFixed(0)} km`;
      }
      if (scaleText !== lastScaleText) {
        lastScaleText = scaleText;
        const el = $('#detailScale');
        if (el) el.textContent = scaleText;
      }
      if (state.focus === null) {
        updateSolarMotion(dt);
      } else {
        if (moonFocus) {
          moonSpin += dt * 0.09;
        } else {
          const p = PLANETS[state.focus];
          p.spinAngle += dt * p.spin;
          focusTime += dt;
        }
      }
    }
    render();
    updateDetailLabels();
    requestAnimationFrame(loop);
  }

  /* ---------------- api ---------------- */
  const DetailApp = {
    open: openDetail,
    close: closeDetail,
    enter: enterLevel,
    goCosmic,
    get level() { return state.level; },
    get isOpen() { return state.open; },
  };
  window.DetailApp = DetailApp;

  bindUI();
})();