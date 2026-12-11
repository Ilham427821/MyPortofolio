import {
  IMG_W,
  IMG_H,
  ASSETS_BASE,
  DEFAULTS,
  FONTS,
  HELLO_FONTS,
  BIRD_HOME,
  KOI_START,
  KOI_DIMS,
  PAL,
  BIRD_W0,
  BIRD_H0,
  CRAB_W0,
  CRAB_H0,
  SHELL_W0,
  SHELL_H0,
  CRAB_START,
  SHELL_SPOTS,
} from './config';
import {
  FULL_VS,
  SIM_FS,
  BG_FS,
  KOI_VS,
  KOI_FS,
  SPR_VS,
  SPR_FS,
  OUT_FS,
  SUN_FS,
  TITLE_FS,
} from './shaders';

const SEG = 18;

export class PondEngine {
  constructor(canvas, dotEl, introEl, callbacks = {}, initialSettings = DEFAULTS) {
    this.canvas = canvas;
    this.dotEl = dotEl;
    this.introEl = introEl;
    this.cb = callbacks;
    this.destroyed = false;

    this.titleWord = callbacks.titleWord || 'Ilham';
    this.helloText = callbacks.helloText || "hello, it's";

    this.S = Object.assign({}, DEFAULTS, initialSettings);
    this.night = !!callbacks.initialNight;
    if (this.night) document.body.classList.add('night');
    this.nightK = 0;
    this.nightAssets = false;
    this.scrollFade = 1;

    this.fontsReady = false;
    this.titleBox = null;
    this.textK = 1;
    this.textTarget = 1;
    this.textRaf = 0;
    this.textLast = 0;

    this.lanterns = [];
    this.nameGlow = { x: 0, y: 0, w: 1, h: 1 };

    this.W = 0;
    this.H = 0;
    this.DPR = 1;
    this.view = { x: 0, y: 0, s: 1 };
    this.vis = { x0: 0, y0: 0, x1: IMG_W, y1: IMG_H };
    this.SPR = 1;
    this.BIRD_W = BIRD_W0;
    this.BIRD_H = BIRD_H0;

    this.maskData = null;
    this.maskW = 0;
    this.maskH = 0;

    this.drops = [];
    this.birds = [];
    this.koi = [];
    this.crabs = [];
    this.shells = [];
    this.crumbs = [];
    this.petals = [];
    this.petalT = 0;
    this.pxRipples = [];
    this.pxSplashes = [];

    this.ptr = {
      x: 0,
      y: 0,
      active: false,
      last: 0,
      px: 0,
      py: 0,
      clickT: -1e9,
      cx: 0,
      cy: 0,
      touch: false,
    };

    this.tex = {};
    this.last = performance.now();
    this.rainT = 0;
    this.curOn = 0;
    this.rafId = 0;
    this.plTimer = 0;
    this.fallbackTimer = 0;
    this.blobUrls = [];

    this.titleCanvas = document.createElement('canvas');

    this.PFX = window.PFX;
    this.PALN = {};
    if (this.PFX) {
      for (const k in PAL) {
        this.PALN[k] = this.PFX.fit(PAL[k], PAL[k].length);
      }
    }
    this.pxF = null;
    this.pxW = 0;
    this.pxH = 0;
    this.PXS = 3;

    this.PL = { items: {}, ready: false, shown: 0 };

    this.gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: false,
      premultipliedAlpha: false,
    });

    if (!this.gl) {
      this.cb.onNoWebGL?.();
      return;
    }

    this.initGL();
    this.bindEvents();
    this.boot();
  }

  initGL() {
    const gl = this.gl;
    this.hasFloatRT = !!gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('EXT_color_buffer_half_float');
    gl.getExtension('OES_texture_float_linear');

    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(s) + '\n' + src);
      }
      return s;
    };

    const prog = (vs, fs) => {
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, vs));
      gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(p));
      }
      const u = {};
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) {
        const info = gl.getActiveUniform(p, i);
        u[info.name.replace('[0]', '')] = gl.getUniformLocation(p, info.name);
      }
      return { p, u };
    };

    this.P = {
      sim: prog(FULL_VS, SIM_FS),
      bg: prog(FULL_VS, BG_FS),
      koi: prog(KOI_VS, KOI_FS),
      spr: prog(SPR_VS, SPR_FS),
      out: prog(FULL_VS, OUT_FS),
      sun: prog(FULL_VS, SUN_FS),
      title: prog(FULL_VS, TITLE_FS),
    };

    this.quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    this.koiBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.koiBuf);
    const a = [];
    for (let i = 0; i <= SEG; i++) {
      const t = i / SEG;
      a.push(t, -1, t, 1);
    }
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STATIC_DRAW);
  }

  bindAttr(buf, p) {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    const loc = gl.getAttribLocation(p, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  }

  texFromImage(img, mips) {
    const gl = this.gl;
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  }

  makeRT(w, h, float) {
    const gl = this.gl;
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    if (float) {
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        this.hasFloatRT ? gl.RGBA32F : gl.RGBA16F,
        w,
        h,
        0,
        gl.RGBA,
        gl.FLOAT,
        null
      );
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }
    const filt =
      float && this.hasFloatRT && !gl.getExtension('OES_texture_float_linear')
        ? gl.NEAREST
        : gl.LINEAR;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return { t, fb, w, h };
  }

  resize() {
    if (!this.gl) return;
    this.DPR = Math.min(window.devicePixelRatio || 1, 2);
    this.W = window.innerWidth;
    this.H = window.innerHeight;
    this.canvas.width = Math.round(this.W * this.DPR);
    this.canvas.height = Math.round(this.H * this.DPR);
    const s = Math.max(this.W / IMG_W, this.H / IMG_H);
    this.view = { s, x: (this.W - IMG_W * s) / 2, y: (this.H - IMG_H * s) / 2 };
    this.sceneRT = this.makeRT(this.canvas.width, this.canvas.height, false);
    const cell = 2.6;
    this.simW = Math.round(this.W / cell);
    this.simH = Math.round(this.H / cell);
    this.simA = this.makeRT(this.simW, this.simH, true);
    this.simB = this.makeRT(this.simW, this.simH, true);
    this.visibleWorld();
  }

  visibleWorld() {
    this.vis = {
      x0: -this.view.x / this.view.s,
      y0: -this.view.y / this.view.s,
      x1: (this.W - this.view.x) / this.view.s,
      y1: (this.H - this.view.y) / this.view.s,
    };
    this.SPR = Math.min(1, Math.max(0.42, ((this.vis.x1 - this.vis.x0) / IMG_W) * 1.9));
  }

  fitPos(x, y) {
    if (this.SPR >= 1) return [x, y];
    const mx = 70;
    const my = 260;
    return [
      this.vis.x0 + mx + ((x - 150) / (IMG_W - 300)) * (this.vis.x1 - this.vis.x0 - 2 * mx),
      this.vis.y0 + my + ((y - 150) / (IMG_H - 300)) * (this.vis.y1 - this.vis.y0 - 2 * my),
    ];
  }

  toWorld(x, y) {
    return [(x - this.view.x) / this.view.s, (y - this.view.y) / this.view.s];
  }

  toScreen(x, y) {
    return [x * this.view.s + this.view.x, y * this.view.s + this.view.y];
  }

  waterAt(wx, wy) {
    if (!this.maskData) return 1;
    const x = Math.min(this.maskW - 1, Math.max(0, Math.round((wx / IMG_W) * this.maskW)));
    const y = Math.min(this.maskH - 1, Math.max(0, Math.round((wy / IMG_H) * this.maskH)));
    return this.maskData[(y * this.maskW + x) * 4] / 255;
  }

  pondPull(x, y, margin) {
    const cx = (Math.max(this.vis.x0, 180) + Math.min(this.vis.x1, IMG_W - 180)) / 2;
    const cy = 790;
    const rx = (Math.min(this.vis.x1, IMG_W - 180) - Math.max(this.vis.x0, 180)) / 2 - margin;
    const ry = Math.min(1300, this.vis.y1 - 80) / 2 - margin + 40 - Math.max(0, this.vis.y0) * 0.5;
    const dx = (x - cx) / Math.max(rx, 80);
    const dy = (y - cy) / Math.max(ry, 80);
    const d = Math.hypot(dx, dy);
    return { d, nx: -dx / (d || 1), ny: -dy / (d || 1), cx, cy, rx, ry };
  }

  addDrop(px, py, radiusPx, strength) {
    if (this.drops.length >= 24 || !this.W || !this.H) return;
    this.drops.push([px / this.W, 1 - py / this.H, (radiusPx / this.W) * (this.W / this.H), strength]);
  }

  splashAt(x, y, k = 1) {
    this.addDrop(x, y, 16 * this.S.rippleSize * k, 1.6 * this.S.rippleStrength * k);
    const [wx, wy] = this.toWorld(x, y);
    for (const f of this.koi) {
      const d = Math.hypot(f.x - wx, f.y - wy);
      if (d < this.S.fleeRadius * 2.2) f.panic = Math.max(f.panic, 1.4 * k);
    }
    for (const c of this.crabs) {
      const d = Math.hypot(c.x - wx, c.y - wy);
      if (d < this.S.fleeRadius * 1.8) c.panic = Math.max(c.panic, 1.3 * k);
    }
  }

  triggerCenterSplash() {
    this.splashAt(this.W / 2, this.H / 2, 2.2);
    this.pxRipple(this.W / 2, this.H / 2, 70);
  }

  placeLanterns(cx, cy, nw) {
    this.nameGlow.x = cx;
    this.nameGlow.y = cy;
    this.nameGlow.w = nw * 0.62;
    this.nameGlow.h = nw * 0.3;
  }

  drawTitle() {
    const gl = this.gl;
    if (!gl || !this.W) return;
    const c = this.titleCanvas;
    c.width = this.canvas.width;
    c.height = this.canvas.height;
    const x = c.getContext('2d');
    x.setTransform(this.DPR, 0, 0, this.DPR, 0, 0);
    x.clearRect(0, 0, this.W, this.H);

    const fo = FONTS[this.S.font] || FONTS[0];
    const ink = this.night ? '#fbf6ee' : '#ffffff';
    const word = this.titleWord;
    const phone = this.W < 600;

    x.font = `${fo.style || ''} ${fo.w} 100px ${fo.family}`;
    const m100 = x.measureText(word);
    const w100 = m100.width * fo.sx;
    let size = (100 * (phone ? 0.8 : 0.6) * this.W) / w100;
    size = Math.min(size, this.H * (phone ? 0.3 : 0.46)) * this.S.titleSize;

    x.font = `${fo.style || ''} ${fo.w} ${size}px ${fo.family}`;
    const m = x.measureText(word);
    const ww = m.width * fo.sx;
    const asc = m.actualBoundingBoxAscent;
    const desc = m.actualBoundingBoxDescent;
    const midY = this.H * (phone ? 0.42 : 0.45);
    const base = midY + (asc - desc) / 2;

    x.fillStyle = ink;
    x.textBaseline = 'alphabetic';
    if (!this.night) {
      x.shadowColor = 'rgba(20,60,110,0.28)';
      x.shadowBlur = size * 0.08;
      x.shadowOffsetY = size * 0.012;
    } else {
      x.shadowColor = 'transparent';
      x.shadowBlur = 0;
      x.shadowOffsetY = 0;
    }

    x.save();
    x.translate(this.W / 2, base);
    x.scale(fo.sx, 1);
    x.textAlign = 'center';
    x.fillText(word, 0, 0);
    x.restore();

    const hf = HELLO_FONTS[this.S.helloFont] || HELLO_FONTS[0];
    const small = Math.max(16, size * 0.1) * hf.k;
    x.font = `${hf.style || ''} ${hf.w} ${small}px ${hf.family}`;
    x.textAlign = 'center';
    x.fillText(this.helloText, this.W / 2, base - asc - small * 0.35);

    this.titleBox = {
      x0: this.W / 2 - ww / 2,
      x1: this.W / 2 + ww / 2,
      y0: base - asc - small * 1.5,
      y1: base + desc,
    };

    const iTop = base + Math.max(desc, 0) + Math.max(4, size * 0.03);
    if (this.introEl) {
      this.introEl.style.top = `${iTop}px`;
      this.introEl.classList.toggle('on', this.fontsReady);
      this.titleBox.y1 = iTop + this.introEl.offsetHeight;
    }
    this.placeLanterns(this.W / 2, base - asc * 0.5, ww);

    gl.bindTexture(gl.TEXTURE_2D, this.tex.title || (this.tex.title = gl.createTexture()));
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  syncBirds() {
    while (this.birds.length < this.S.birdCount) {
      const i = this.birds.length;
      const h0 = BIRD_HOME[i % BIRD_HOME.length];
      const p = this.fitPos(h0[0], h0[1]);
      const h = [p[0], p[1], h0[2]];
      this.birds.push({
        x: h[0],
        y: h[1],
        vx: 0,
        vy: 0,
        face: h[2],
        flip: h[2],
        home: h,
        turning: false,
        turnAt: -9,
        turnP: 0,
        turnFrom: h[2],
        turnLift: 0,
        rot: 0,
        ph: Math.random() * 6.28,
        wakeT: 0,
        bobT: Math.random() * 3,
        frame: 0,
        ft: 0,
        peck: 0,
      });
    }
    this.birds.length = this.S.birdCount;
  }

  syncKoi() {
    while (this.koi.length < this.S.koiCount) {
      const i = this.koi.length;
      const k = KOI_START[i];
      let x, y, a, v;
      if (k) {
        [x, y] = this.fitPos(k[0], k[1]);
        a = (k[2] * Math.PI) / 180;
        v = k[3];
      } else {
        let tries = 0;
        do {
          [x, y] = this.fitPos(400 + Math.random() * 1950, 300 + Math.random() * 1000);
          tries++;
        } while (this.waterAt(x, y) < 0.6 && tries < 30);
        a = Math.random() * 6.28;
        v = Math.floor(Math.random() * 8);
      }
      this.koi.push({
        x,
        y,
        a,
        v,
        sp: 0.7 + Math.random() * 0.5,
        size: 0.85 + Math.random() * 0.3,
        phase: Math.random() * 6.28,
        wander: 0,
        turn: 0,
        panic: 0,
        speed: 40,
      });
    }
    this.koi.length = this.S.koiCount;
  }

  syncShells() {
    this.shells.length = 0;
    const count = Math.min(this.S.shellCount, SHELL_SPOTS.length);
    for (let i = 0; i < count; i++) {
      const sp = SHELL_SPOTS[i];
      const [x, y] = this.fitPos(sp[0], sp[1]);
      this.shells.push({
        x,
        y,
        v: sp[2] % 3,
        scale: sp[3],
        rot: (sp[4] * Math.PI) / 180,
      });
    }
  }

  syncCrabs() {
    while (this.crabs.length < this.S.crabCount) {
      const i = this.crabs.length;
      const st = CRAB_START[i % CRAB_START.length];
      const [x, y] = this.fitPos(st[0], st[1]);
      this.crabs.push({
        x,
        y,
        a: (st[2] * Math.PI) / 180,
        dir: i % 2 === 0 ? 1 : -1,
        vx: 0,
        vy: 0,
        state: i % 2 === 0 ? 'scuttle' : 'pause',
        timer: 1 + Math.random() * 2.2,
        panic: 0,
        size: 0.86 + Math.random() * 0.26,
        ph: Math.random() * 6.28,
        frame: 0,
        ft: 0,
        rippleT: 0,
      });
    }
    this.crabs.length = this.S.crabCount;
  }

  setNight(isNight) {
    this.night = !!isNight;
    document.body.classList.toggle('night', this.night);
    this.drawTitle();
  }

  setTextVisible(visible) {
    this.textTarget = visible ? 1 : 0;
    const apply = () => {
      if (!this.introEl) return;
      this.introEl.style.setProperty('--tk', this.textK);
      const it = this.introEl.querySelector('.it');
      if (it) it.style.visibility = this.textK < 0.01 ? 'hidden' : '';
    };
    const step = (now) => {
      if (this.destroyed) return;
      const to = this.textTarget;
      const dt = Math.min(0.25, this.textLast ? (now - this.textLast) / 1000 : 0.016);
      this.textLast = now;
      this.textK += (to - this.textK) * (1 - Math.exp(-dt * 9));
      if (Math.abs(to - this.textK) < 0.005) this.textK = to;
      apply();
      if (this.textK === to) {
        this.textLast = 0;
        this.textRaf = 0;
      } else {
        this.textRaf = requestAnimationFrame(step);
      }
    };
    apply();
    if (!this.textRaf) {
      this.textRaf = requestAnimationFrame(step);
    }
  }

  updateSetting(key, value) {
    this.S[key] = value;
    if (key === 'petals' && !value) this.petals.length = 0;
    if (key === 'font' || key === 'helloFont' || key === 'titleSize') this.drawTitle();
    if (key === 'koiCount') this.syncKoi();
    if (key === 'birdCount') this.syncBirds();
    if (key === 'crabCount') this.syncCrabs();
    if (key === 'shellCount') this.syncShells();
  }

  applyAllSettings(next) {
    Object.assign(this.S, next);
    if (!this.S.petals) this.petals.length = 0;
    this.drawTitle();
    this.syncKoi();
    this.syncBirds();
    this.syncCrabs();
    this.syncShells();
  }

  onMove(x, y) {
    const now = performance.now();
    if (!this.ptr.active) {
      this.ptr.px = x;
      this.ptr.py = y;
    }
    const dist = Math.hypot(x - this.ptr.px, y - this.ptr.py);
    const steps = Math.min(14, Math.floor(dist / 9));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const sx = this.ptr.px + (x - this.ptr.px) * t;
      const sy = this.ptr.py + (y - this.ptr.py) * t;
      const speed = Math.min(1, dist / 60);
      this.addDrop(
        sx,
        sy,
        10 * this.S.rippleSize,
        ((0.06 + 0.16 * speed) * this.S.rippleStrength) / Math.max(1, steps * 0.35)
      );
    }
    if (steps) {
      this.ptr.px = x;
      this.ptr.py = y;
    }
    this.ptr.x = x;
    this.ptr.y = y;
    this.ptr.active = true;
    this.ptr.last = now;
    if (this.dotEl) {
      this.dotEl.style.transform = `translate(${x}px, ${y}px)`;
      this.dotEl.style.opacity = '1';
    }
  }

  bindEvents() {
    const uiSelector =
      '#panel, .bar a, .bar button, .textslide, .intro a, .hero-foot, .portfolio-main, .project-modal';

    this._onPointerMove = (e) => {
      if (e.target.closest && e.target.closest(uiSelector)) {
        if (this.dotEl) this.dotEl.style.opacity = '0';
        this.ptr.active = false;
        return;
      }
      if (window.scrollY > this.H * 0.55) {
        if (this.dotEl) this.dotEl.style.opacity = '0';
        this.ptr.active = false;
        return;
      }
      this.onMove(e.clientX, e.clientY);
    };

    this._onPointerDown = (e) => {
      if (e.target.closest && e.target.closest(uiSelector)) {
        return;
      }
      if (window.scrollY > this.H * 0.55) {
        return;
      }
      this.ptr.touch = e.pointerType !== 'mouse';
      this.ptr.clickT = performance.now();
      this.ptr.cx = e.clientX;
      this.ptr.cy = e.clientY;
      this.onMove(e.clientX, e.clientY);
      this.feedAt(e.clientX, e.clientY);
    };

    this._onPointerLeave = () => {
      this.ptr.active = false;
      if (this.dotEl) this.dotEl.style.opacity = '0';
    };

    this._onBlur = () => {
      this.ptr.active = false;
      if (this.dotEl) this.dotEl.style.opacity = '0';
    };

    this._onScroll = () => {
      const sy = window.scrollY || 0;
      const fade = Math.max(0, Math.min(1, 1 - sy / Math.max(260, this.H * 0.52)));
      this.scrollFade = fade;
      if (this.introEl) {
        this.introEl.style.setProperty('--sf', fade.toFixed(3));
        this.introEl.style.pointerEvents = fade < 0.05 ? 'none' : '';
      }
      if (fade < 0.15 && this.dotEl) {
        this.dotEl.style.opacity = '0';
      }
      this.cb.onScrollFade?.(fade, sy);
    };

    this._onResize = () => {
      this.resize();
      this.drawTitle();
      this._onScroll();
      this.birds.forEach((b, i) => {
        const h0 = BIRD_HOME[i % BIRD_HOME.length];
        const p = this.fitPos(h0[0], h0[1]);
        b.home = [p[0], p[1], h0[2]];
        b.wanderT = 0;
      });
      this.syncShells();
    };

    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerdown', this._onPointerDown);
    document.addEventListener('pointerleave', this._onPointerLeave);
    window.addEventListener('blur', this._onBlur);
    window.addEventListener('scroll', this._onScroll, { passive: true });
    window.addEventListener('resize', this._onResize);
  }

  inBox(b, x, y) {
    return b && x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1;
  }

  titleBoxWorld(px, py) {
    if (!this.titleBox || this.textK < 0.5) return null;
    const [x0, y0] = this.toWorld(this.titleBox.x0, this.titleBox.y0);
    const [x1, y1] = this.toWorld(this.titleBox.x1, this.titleBox.y1);
    return { x0: x0 - px, y0: y0 - py, x1: x1 + px, y1: y1 + py };
  }

  pickWander(d, box) {
    for (let k = 0; k < 16; k++) {
      const a =
        Math.random() < 0.7
          ? (d.face > 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 2.2
          : Math.random() * Math.PI * 2;
      const r = (220 + Math.random() * 400) * this.SPR;
      const x = d.x + Math.cos(a) * r;
      const y = d.y + Math.sin(a) * r * 0.55;
      if (this.pondPull(x, y, 90).d > 1 || this.waterAt(x, y) < 0.6 || this.inBox(box, x, y)) {
        continue;
      }
      if (
        box &&
        ((d.y < box.y0 && y > box.y1) || (d.y > box.y1 && y < box.y0)) &&
        x > box.x0 &&
        x < box.x1
      ) {
        continue;
      }
      d.wx = x;
      d.wy = y;
      return;
    }
    d.wx = d.x - d.face * 220 * this.SPR;
    d.wy = d.y;
  }

  startTurn(d, t) {
    d.turning = true;
    d.turnFrom = d.face;
    d.face = -d.face;
    d.turnP = 0;
    d.turnAt = t;
    const [rx, ry] = this.toScreen(d.x, d.y + this.BIRD_H * this.S.birdSize * 0.3);
    this.addDrop(rx, ry, 13 * this.S.rippleSize * this.S.birdSize, 0.35 * this.S.wake);
  }

  updateBirds(dt, t) {
    const S = this.S;
    const SPR = this.SPR;
    const maxSp = 420 * SPR * S.birdSpeed;
    const paddle = 70 * SPR * S.idleDrift;
    const k = S.birdSize;
    const box = this.titleBoxWorld(this.BIRD_W * k * 0.55, this.BIRD_H * k * 0.45);
    const following = performance.now() - this.ptr.clickT < 7000;
    const [cx, cy] = this.toWorld(this.ptr.cx, this.ptr.cy);
    const gap = (150 / this.view.s) * 0.6 + 60 * SPR;
    const claimed = new Set();

    this.birds.forEach((d, i) => {
      const beak = this.BIRD_W * k * 0.34;
      let food = null;
      let best = Infinity;
      for (const c of this.crumbs) {
        if (c.state === 1 && !claimed.has(c)) {
          const dd = Math.hypot(c.x - d.x, c.y - d.y);
          if (dd < best) {
            best = dd;
            food = c;
          }
        }
      }

      let tx, ty, want, lookX, mode;
      if (food && best < 1600 * SPR) {
        mode = 'food';
        claimed.add(food);
        lookX = food.x;
        tx = food.x - d.face * beak;
        ty = food.y;
        want = maxSp * Math.min(1, Math.hypot(tx - d.x, ty - d.y) / 260 + 0.12);
        if (!d.turning && Math.hypot(food.x - (d.x + d.face * beak), food.y - d.y) < 30 * SPR * k + 14) {
          food.state = 2;
          d.peck = 1;
          const [fx, fy] = this.toScreen(food.x, food.y);
          this.addDrop(fx, fy, 7 * S.rippleSize, 0.35 * Math.max(0.3, S.wake));
          this.pxRipple(fx, fy, 16, 0.8);
        }
        d.wanderT = 0;
      } else if (following) {
        mode = 'follow';
        lookX = cx;
        tx = cx - d.face * (gap + (i % 2) * 40 * SPR);
        ty = cy + (i % 2 ? 1 : -1) * this.BIRD_H * k * 0.35 * (this.birds.length > 1 ? 1 : 0);
        const dist = Math.hypot(tx - d.x, ty - d.y);
        want = dist < 8 ? 0 : maxSp * Math.min(1, dist / 380);
        d.wanderT = 0;
      } else {
        mode = 'wander';
        d.wanderT = (d.wanderT || 0) - dt;
        if (!(d.wanderT > 0) || d.wx == null || Math.hypot(d.wx - d.x, d.wy - d.y) < 40 * SPR) {
          d.wanderT = 7 + Math.random() * 8;
          this.pickWander(d, box);
        }
        tx = d.wx;
        ty = d.wy;
        lookX = tx;
        const dist = Math.hypot(tx - d.x, ty - d.y);
        want = dist < 30 * SPR ? 0 : paddle * Math.min(1, dist / 160);
      }

      const need = mode === 'wander' ? 90 * SPR : this.BIRD_W * k * 0.3;
      if (!d.turning && (lookX - d.x) * d.face < -need && t - d.turnAt > 0.9) {
        this.startTurn(d, t);
      }

      const pp = this.pondPull(tx, ty, 60);
      if (pp.d > 1) {
        tx = pp.cx + (tx - pp.cx) / pp.d;
        ty = pp.cy + (ty - pp.cy) / pp.d;
      }

      const dx = tx - d.x;
      const dy = ty - d.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (d.turning) want *= 0.35;
      const resp = mode === 'wander' ? 0.7 : 1.4;
      let ax = ((dx / dist) * want - d.vx) * resp;
      let ay = ((dy / dist) * want - d.vy) * resp;

      if (d.turning) {
        ay += Math.sin(Math.PI * d.turnP) * 60 * SPR * (d.y > cy ? 1 : -1) * (mode === 'follow' ? 1 : 0.5);
      }

      for (const o of this.birds) {
        if (o !== d) {
          const ox = d.x - o.x;
          const oy = d.y - o.y;
          const od = Math.hypot(ox, oy);
          const min = this.BIRD_W * k * 1.08;
          if (od < min && od > 0.01) {
            const f = ((min - od) / min) * 900;
            ax += (ox / od) * f;
            ay += (oy / od) * f * 1.3;
          }
        }
      }

      if (mode === 'wander' && this.inBox(box, d.x, d.y)) {
        ay += (d.y - box.y0 < box.y1 - d.y ? -1 : 1) * 240 * SPR;
      }

      d.vx += ax * dt;
      d.vy += ay * dt;
      if (want === 0) {
        const q = Math.exp(-dt * 2);
        d.vx *= q;
        d.vy *= q;
      }
      const sp = Math.hypot(d.vx, d.vy);
      if (sp > maxSp * 1.2) {
        d.vx *= (maxSp * 1.2) / sp;
        d.vy *= (maxSp * 1.2) / sp;
      }

      d.x += d.vx * dt;
      d.y += d.vy * dt;

      if (d.turning) {
        d.turnP = Math.min(1, d.turnP + dt / 0.85);
        if (d.turnP >= 1) d.turning = false;
      }

      d.peck = Math.max(0, (d.peck || 0) - dt * 2.2);
      const lean =
        Math.max(-1, Math.min(1, d.vy / (maxSp + 1))) * 0.12 * d.face +
        Math.max(-1, Math.min(1, d.vx / (maxSp + 1))) * 0.04;
      d.rot += (lean - d.rot) * Math.min(1, dt * 2.2);
      d.ft += dt * (1.2 + sp / 40);
      if (d.ft > 1) {
        d.ft = 0;
        d.frame = (d.frame + 1) % 4;
      }

      const [sx, sy] = this.toScreen(d.x + d.face * this.BIRD_W * k * 0.3, d.y + this.BIRD_H * k * 0.32);
      d.wakeT -= dt;
      if (sp > 25 && d.wakeT <= 0) {
        d.wakeT = 0.09;
        this.addDrop(sx, sy, 9 * S.rippleSize * k, Math.min(1, sp / 200) * 0.45 * S.wake);
      }
      d.bobT -= dt;
      if (d.bobT <= 0) {
        d.bobT = 2.2 + Math.random() * 1.6;
        this.addDrop(
          sx - d.face * this.BIRD_W * this.view.s * 0.25,
          sy,
          14 * S.rippleSize * k,
          0.35 * S.wake * Math.min(1, S.birdBob + 0.2)
        );
      }
    });
  }

  pxSplash(sx, sy, delay = 0) {
    if (!this.PFX) return;
    if (this.pxSplashes.length > 6) this.pxSplashes.shift();
    const [x, y] = this.toWorld(sx, sy);
    this.pxSplashes.push({ x, y, delay, fx: null });
  }

  pxRipple(sx, sy, size, k = 1) {
    if (!this.PFX || this.S.pixelRipples <= 0 || this.pxRipples.length > 40) return;
    const [x, y] = this.toWorld(sx, sy);
    const rmax = size * Math.sqrt(this.S.pixelRipples);
    this.pxRipples.push({
      x,
      y,
      age: 0,
      rmax,
      life: 1.1 + rmax / 40,
      seed: (Math.random() * 100) | 0,
      k: k * Math.min(1, this.S.pixelRipples),
    });
  }

  pxFrames() {
    const PFX = this.PFX;
    this.PXS = Math.max(2, Math.round(this.S.pixelSize * (this.W < 600 ? 0.75 : 1)));
    const w = Math.ceil(this.W / this.PXS);
    const h = Math.ceil(this.H / this.PXS);
    if (!this.pxF || w !== this.pxW || h !== this.pxH) {
      this.pxW = w;
      this.pxH = h;
      this.pxF = {
        water: PFX.createFrame(w, h),
        air: PFX.createFrame(w, h),
        img: new ImageData(w, h),
      };
      const s2 = Math.max(1, this.PXS - 1);
      this.pxF.ss = s2;
      this.pxF.sw = Math.ceil(this.W / s2);
      this.pxF.sh = Math.ceil(this.H / s2);
      this.pxF.splash = PFX.createFrame(this.pxF.sw, this.pxF.sh);
      this.pxF.simg = new ImageData(this.pxF.sw, this.pxF.sh);
    }
    return this.pxF;
  }

  pxUpload(frame, key, img = this.pxF.img) {
    const gl = this.gl;
    this.PFX.composite(frame, img.data, null);
    gl.bindTexture(gl.TEXTURE_2D, this.tex[key] || (this.tex[key] = gl.createTexture()));
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  pxDraw(key, w = this.pxW, h = this.pxH, ps = this.PXS) {
    const gl = this.gl;
    if (!this.tex[key]) return;
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(this.P.title.p);
    this.bindAttr(this.quadBuf, this.P.title.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex[key]);
    gl.uniform1i(this.P.title.u.u_tex, 0);
    gl.uniform2f(
      this.P.title.u.u_res,
      (this.canvas.width * w * ps) / this.W,
      (this.canvas.height * h * ps) / this.H
    );
    gl.uniform1f(this.P.title.u.u_k, 1);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  renderPixels(dt) {
    if (!this.PFX) return;
    const PFX = this.PFX;
    const F = this.pxFrames();
    const nt = this.nightK > 0.5;
    PFX.clearFrame(F.water);
    PFX.clearFrame(F.air);
    const pw = PFX.painterFor(F.water);
    const pa = PFX.painterFor(F.air);
    const CW = nt ? this.PALN.waterNight : this.PALN.water;
    const CP = nt ? this.PALN.petalNight : this.PALN.petal;

    for (let i = this.pxRipples.length - 1; i >= 0; i--) {
      const r = this.pxRipples[i];
      r.age += dt;
      if (r.age > r.life + 0.1) {
        this.pxRipples.splice(i, 1);
        continue;
      }
      const [sx, sy] = this.toScreen(r.x, r.y);
      PFX.ripple(pw, sx / this.PXS, sy / this.PXS, r.age, {
        rmax: r.rmax,
        life: r.life,
        seed: r.seed,
        C: CW,
        k: r.k,
      });
    }

    for (const p of this.petals) {
      if (p.state === 0) {
        const ox = p.rho * Math.cos(p.w * p.age + p.ph);
        const oy = p.rho * 0.6 * Math.sin(p.w * p.age + p.ph);
        const x = (p.sx + ox) / this.PXS;
        const y = (p.sy + oy) / this.PXS;
        if (p.blossom) PFX.blossom(pa, x, y, p.len, p.ang, CP);
        else PFX.petal(pa, x, y, p.len, p.ang, p.flip, CP);
      } else if (p.state === 1) {
        const [sx, sy] = this.toScreen(p.x, p.y);
        const fade = Math.min(1, (26 - p.life) / 5);
        if (p.blossom) PFX.blossom(pw, sx / this.PXS, sy / this.PXS, p.len, p.ang, CP, fade);
        else PFX.petal(pw, sx / this.PXS, sy / this.PXS, p.len, p.ang, p.flip, CP, fade);
      }
    }

    for (const c of this.crumbs) {
      if (c.state === 2) continue;
      let sx, sy;
      let a = 1;
      if (c.state === 0) {
        sx = c.sx + (c.tx - c.sx) * c.p;
        sy = c.sy + (c.ty - c.sy) * c.p - Math.sin(Math.PI * c.p) * c.arc;
      } else {
        [sx, sy] = this.toScreen(c.x, c.y + Math.sin(performance.now() / 500 + c.rot) * 0.8 * this.SPR);
        a = Math.min(1, (32 - c.life) / 5);
      }
      PFX.crumb(pw, sx / this.PXS, sy / this.PXS, this.PALN.crumb, a);
    }

    PFX.clearFrame(F.splash);
    for (let i = this.pxSplashes.length - 1; i >= 0; i--) {
      const sp = this.pxSplashes[i];
      if (sp.delay > 0) {
        sp.delay -= dt;
        continue;
      }
      if (!sp.fx) {
        sp.fx = PFX.createFx(PFX.splash, {
          x: 0,
          y: 0,
          stone: false,
          seed: (Math.random() * 99) | 0,
          palette: nt ? PAL.waterNight : PAL.water,
        });
      }
      sp.fx.update(dt);
      if (sp.fx.done()) {
        this.pxSplashes.splice(i, 1);
        continue;
      }
      const [sx, sy] = this.toScreen(sp.x, sp.y);
      sp.fx.options.x = Math.round(sx / F.ss);
      sp.fx.options.y = Math.round(sy / F.ss);
      sp.fx.draw(F.splash);
    }

    this.pxUpload(F.water, 'pxWater');
    if (this.pxSplashes.length) this.pxUpload(F.splash, 'pxSplash', F.simg);
    this.pxUpload(F.air, 'pxAir');
  }

  feedAt(sx, sy) {
    const n = Math.round(this.S.crumbs);
    const spread = this.W < 600 ? 45 : 65;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * spread;
      this.crumbs.push({
        sx,
        sy,
        tx: sx + Math.cos(a) * r,
        ty: sy + Math.sin(a) * r * 0.65,
        p: 0,
        dur: 0.3 + Math.random() * 0.35,
        arc: 25 + Math.random() * 35,
        x: 0,
        y: 0,
        state: 0,
        life: 0,
        rot: Math.random() * 6.28,
        s: 0.7 + Math.random() * 0.6,
      });
    }
    this.addDrop(sx, sy, 7 * this.S.rippleSize, 0.2 * this.S.rippleStrength);
    this.pxSplash(sx, sy, 0.22);
    if (this.crumbs.length > 180) this.crumbs.splice(0, this.crumbs.length - 180);
  }

  updateCrumbs(dt, t) {
    for (let i = this.crumbs.length - 1; i >= 0; i--) {
      const c = this.crumbs[i];
      if (c.state === 0) {
        c.p += dt / c.dur;
        if (c.p >= 1) {
          [c.x, c.y] = this.toWorld(c.tx, c.ty);
          if (this.waterAt(c.x, c.y) > 0.5) {
            c.state = 1;
            this.addDrop(c.tx, c.ty, 5 * this.S.rippleSize, 0.32 * this.S.rippleStrength + 0.05);
            if (Math.random() < 0.5) this.pxRipple(c.tx, c.ty, 9, 0.7);
          } else {
            c.state = 3;
          }
        }
      } else if (c.state === 1 || c.state === 3) {
        c.life += dt;
        if (c.state === 1) {
          c.x += Math.sin(t * 0.6 + c.rot * 3) * 4 * this.SPR * dt;
          c.y += Math.cos(t * 0.5 + c.rot) * 2 * this.SPR * dt;
        }
        if (c.life > 32) this.crumbs.splice(i, 1);
      } else {
        this.crumbs.splice(i, 1);
      }
    }
  }

  updatePetals(dt, t) {
    const gust = (tt) =>
      22 * Math.sin((Math.PI * 2 * tt) / 10 + 0.4) + 7 * Math.sin((Math.PI * 4 * tt) / 10 - 1);

    if (this.S.petals > 0 && this.petals.length < 110) {
      this.petalT -= dt;
      if (this.petalT <= 0) {
        this.petalT = (0.3 + Math.random() * 0.5) / this.S.petals;
        const blossom = Math.random() < 0.12;
        const near = Math.random() < 0.6;
        this.petals.push({
          sx: Math.random() * this.W * 1.15 - this.W * 0.2,
          sy: -30,
          vy: 34 + Math.random() * 30,
          vx: 18 + Math.random() * 20,
          gk: near ? 1.6 : 1,
          land: this.H * (0.12 + Math.random() * 0.86),
          blossom,
          len: (blossom ? 3.6 + Math.random() * 1.2 : (near ? 3.6 : 2.6) + Math.random() * 1.1) * this.S.petalSize,
          rho: (3 + Math.random() * 3) * 3,
          w: 2.2 + Math.random() * 2.8,
          ph: Math.random() * 6.28,
          fph: Math.random() * 6.28,
          fw: 3 + Math.random() * 5,
          ang0: Math.random() * 6.28,
          aw: (Math.random() - 0.5) * 3,
          ang: 0,
          flip: 1,
          age: 0,
          state: 0,
          life: 0,
          x: 0,
          y: 0,
          rest: 0.45 + Math.random() * 0.5,
          born: t,
        });
      }
    }

    for (let i = this.petals.length - 1; i >= 0; i--) {
      const p = this.petals[i];
      if (p.state === 0) {
        p.age += dt;
        p.sx += (p.vx + ((gust(t) - gust(t - dt)) / dt) * p.gk * 0.5) * dt;
        p.sy += p.vy * dt;
        p.flip = Math.cos(p.fph + p.age * p.fw);
        p.ang = p.ang0 + p.age * p.aw;
        if (p.sy >= p.land) {
          [p.x, p.y] = this.toWorld(p.sx, p.sy);
          if (this.waterAt(p.x, p.y) > 0.55) {
            p.state = 1;
            this.addDrop(p.sx, p.sy, 6 * this.S.rippleSize, 0.18 * this.S.rippleStrength + 0.04);
            this.pxRipple(p.sx, p.sy, 12, 0.7);
          } else {
            p.state = 2;
          }
        }
        if (p.sx > this.W + 60) this.petals.splice(i, 1);
      } else {
        p.life += dt;
        p.flip += (p.rest - p.flip) * Math.min(1, dt * 3);
        if (p.state === 1) {
          p.x += (Math.sin(t * 0.3 + p.ph) * 5 + 3) * this.SPR * dt;
          p.y += Math.cos(t * 0.27 + p.ph) * 2 * this.SPR * dt;
          p.ang += p.aw * 0.03 * dt;
          for (const d of this.birds) {
            const dx = p.x - d.x;
            const dy = p.y - (d.y + this.BIRD_H * this.S.birdSize * 0.25);
            const dd = Math.hypot(dx, dy);
            const r = this.BIRD_W * this.S.birdSize * 0.55;
            if (dd < r && dd > 0.1) {
              p.x += (dx / dd) * (r - dd) * 3 * dt;
              p.y += (dy / dd) * (r - dd) * 3 * dt;
            }
          }
        }
        if (p.life > 26 || p.state === 2) this.petals.splice(i, 1);
      }
    }
  }

  updateKoi(dt) {
    const S = this.S;
    const SPR = this.SPR;
    const [cx, cy] = this.toWorld(this.ptr.x, this.ptr.y);
    const fleeR = (S.fleeRadius / this.view.s) * 0.75 + 30;

    for (const f of this.koi) {
      const base = 70 * SPR * S.koiSpeed * f.sp;
      f.wander += (Math.random() - 0.5) * dt * 3;
      f.wander *= 0.985;
      let steer = f.wander * 0.9;
      let boost = 0;

      if (this.ptr.active && S.fleeForce > 0) {
        const dx = f.x - cx;
        const dy = f.y - cy;
        const d = Math.hypot(dx, dy);
        if (d < fleeR) {
          const away = Math.atan2(dy, dx);
          let da = away - f.a;
          da = Math.atan2(Math.sin(da), Math.cos(da));
          const k = 1 - d / fleeR;
          steer += da * 4 * k * S.fleeForce;
          boost += k * 2.6 * S.fleeForce;
        }
      }

      if (f.hungry === undefined) f.hungry = Math.random() < 0.5;
      if (f.hungry) {
        const L = 250 * SPR * S.koiSize * f.size;
        const hx = f.x + Math.cos(f.a) * L * 0.4;
        const hy = f.y + Math.sin(f.a) * L * 0.4;
        let food = null;
        let best = 650 * SPR;
        for (const c of this.crumbs) {
          if (c.state === 1) {
            const dd = Math.hypot(c.x - hx, c.y - hy);
            if (dd < best) {
              best = dd;
              food = c;
            }
          }
        }
        if (food) {
          let da = Math.atan2(food.y - hy, food.x - hx) - f.a;
          da = Math.atan2(Math.sin(da), Math.cos(da));
          steer += da * 2.2;
          boost += 0.5;
          if (best < 22 * SPR * S.koiSize + 8) {
            food.state = 2;
            const [fx, fy] = this.toScreen(food.x, food.y);
            this.addDrop(fx, fy, 6 * S.rippleSize, 0.3);
            this.pxRipple(fx, fy, 13, 0.8);
          }
        }
      }

      for (const d of this.birds) {
        const dx = f.x - d.x;
        const dy = f.y - d.y;
        const dd = Math.hypot(dx, dy);
        if (dd < 220 * SPR) {
          const away = Math.atan2(dy, dx);
          let da = away - f.a;
          da = Math.atan2(Math.sin(da), Math.cos(da));
          steer += da * 1.5 * (1 - dd / 220 / SPR);
          boost += 0.5 * (1 - dd / 220 / SPR);
        }
      }

      if (f.panic > 0) {
        const dx = f.x - cx;
        const dy = f.y - cy;
        const away = Math.atan2(dy, dx);
        let da = away - f.a;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        steer += da * 4 * Math.min(1, f.panic);
        boost += 2.5 * f.panic;
        f.panic = Math.max(0, f.panic - dt * 1.2);
      }

      const pp = this.pondPull(f.x, f.y, 40);
      if (pp.d > 0.82) {
        const inA = Math.atan2(pp.ny, pp.nx);
        let da = inA - f.a;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        steer += da * (pp.d - 0.82) * 14;
      }

      for (const o of this.koi) {
        if (o !== f) {
          const dx = f.x - o.x;
          const dy = f.y - o.y;
          const d = dx * dx + dy * dy;
          if (d < 14400 * SPR * SPR && d > 1) {
            const away = Math.atan2(dy, dx);
            let da = away - f.a;
            da = Math.atan2(Math.sin(da), Math.cos(da));
            steer += da * 0.6;
          }
        }
      }

      steer = Math.max(-4, Math.min(4, steer));
      f.turn += (steer - f.turn) * Math.min(1, dt * 3);
      f.a += f.turn * dt;
      const target = base * (1 + boost);
      f.speed += (target - f.speed) * Math.min(1, dt * (boost > 0.3 ? 2.2 : 1));
      f.x += Math.cos(f.a) * f.speed * dt;
      f.y += Math.sin(f.a) * f.speed * dt;

      const rate =
        (2.4 + 2.4 * Math.sqrt(Math.min(5, f.speed / Math.max(1, base)))) *
        (0.55 + 0.25 * S.tailWiggle);
      f.rate = f.rate == null ? rate : f.rate + (rate - f.rate) * Math.min(1, dt * 1.8);
      f.phase += dt * f.rate;
    }
  }

  updateCrabs(dt) {
    const S = this.S;
    const SPR = this.SPR;
    const [cx, cy] = this.toWorld(this.ptr.x, this.ptr.y);
    const fleeR = (S.fleeRadius / this.view.s) * 0.52 + 65 * SPR;
    const baseSp = 74 * SPR * S.crabSpeed;

    for (const c of this.crabs) {
      c.timer -= dt;
      let targetVx = 0;
      let targetVy = 0;
      let scared = false;

      // Flee cursor when close
      if (this.ptr.active && S.fleeForce > 0) {
        const dx = c.x - cx;
        const dy = c.y - cy;
        const d = Math.hypot(dx, dy);
        if (d < fleeR && d > 1) {
          scared = true;
          const k = 1 - d / fleeR;
          const fleeA = Math.atan2(dy, dx);
          // Sideways orientation perpendicular to escape vector
          const sideA = fleeA;
          const sp = baseSp * (1.5 + 1.8 * k * S.fleeForce);
          targetVx = Math.cos(sideA) * sp;
          targetVy = Math.sin(sideA) * sp;
          // Gently align crab shell so it scuttles sideways away
          let da = fleeA - c.a;
          da = Math.atan2(Math.sin(da), Math.cos(da));
          if (Math.abs(da) > Math.PI * 0.5) da = da > 0 ? da - Math.PI : da + Math.PI;
          c.a += da * Math.min(1, dt * 4.5);
          c.state = 'scuttle';
          c.timer = Math.max(c.timer, 0.7);
        }
      }

      if (!scared && c.panic > 0) {
        const dx = c.x - cx;
        const dy = c.y - cy;
        const fleeA = Math.atan2(dy, dx);
        const sp = baseSp * (1.4 + c.panic * 1.6);
        targetVx = Math.cos(fleeA) * sp;
        targetVy = Math.sin(fleeA) * sp;
        c.panic = Math.max(0, c.panic - dt * 1.1);
      } else if (!scared) {
        // Check nearby bread crumbs
        let food = null;
        let best = 380 * SPR;
        for (const cr of this.crumbs) {
          if (cr.state === 1) {
            const dd = Math.hypot(cr.x - c.x, cr.y - c.y);
            if (dd < best) {
              best = dd;
              food = cr;
            }
          }
        }

        if (food) {
          const toA = Math.atan2(food.y - c.y, food.x - c.x);
          let da = toA - c.a;
          da = Math.atan2(Math.sin(da), Math.cos(da));
          if (Math.abs(da) > Math.PI * 0.5) da = da > 0 ? da - Math.PI : da + Math.PI;
          c.a += da * Math.min(1, dt * 3.2);
          targetVx = Math.cos(toA) * baseSp * 1.25;
          targetVy = Math.sin(toA) * baseSp * 1.25;
          if (best < 32 * SPR * S.crabSize + 12) {
            food.state = 2;
            const [fx, fy] = this.toScreen(food.x, food.y);
            this.addDrop(fx, fy, 6 * S.rippleSize, 0.28 * Math.max(0.3, S.rippleStrength));
            this.pxRipple(fx, fy, 11, 0.75);
          }
        } else {
          if (c.timer <= 0) {
            if (c.state === 'pause') {
              c.state = 'scuttle';
              c.timer = 1.2 + Math.random() * 2.0;
              if (Math.random() < 0.45) c.dir = -c.dir;
              c.a += (Math.random() - 0.5) * 0.9;
            } else {
              c.state = 'pause';
              c.timer = 1.4 + Math.random() * 2.8;
            }
          }

          if (c.state === 'scuttle') {
            const moveA = c.a + (c.dir > 0 ? 0 : Math.PI);
            targetVx = Math.cos(moveA) * baseSp;
            targetVy = Math.sin(moveA) * baseSp;
          }
        }
      }

      // Keep inside pond bounds & shallow floor
      const pp = this.pondPull(c.x, c.y, 65);
      if (pp.d > 0.86) {
        const pull = (pp.d - 0.86) * 260 * SPR;
        targetVx += pp.nx * pull;
        targetVy += pp.ny * pull;
        const inA = Math.atan2(pp.ny, pp.nx);
        let da = inA - c.a;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        if (Math.abs(da) > Math.PI * 0.5) da = da > 0 ? da - Math.PI : da + Math.PI;
        c.a += da * Math.min(1, dt * 2.5);
      }

      // Separate from other crabs
      for (const o of this.crabs) {
        if (o !== c) {
          const ox = c.x - o.x;
          const oy = c.y - o.y;
          const od = Math.hypot(ox, oy);
          const min = CRAB_W0 * SPR * S.crabSize * 1.1;
          if (od < min && od > 0.1) {
            const f = ((min - od) / min) * 180 * SPR;
            targetVx += (ox / od) * f;
            targetVy += (oy / od) * f;
          }
        }
      }

      const ease = Math.min(1, dt * 5.2);
      c.vx += (targetVx - c.vx) * ease;
      c.vy += (targetVy - c.vy) * ease;

      const nx = c.x + c.vx * dt;
      const ny = c.y + c.vy * dt;
      if (this.waterAt(nx, ny) > 0.35) {
        c.x = nx;
        c.y = ny;
      } else {
        c.dir = -c.dir;
        c.vx *= -0.5;
        c.vy *= -0.5;
      }

      const sp = Math.hypot(c.vx, c.vy);
      c.ft += dt * (sp > 14 ? 4.5 + sp / 24 : 0.6);
      if (c.ft > 1) {
        c.ft = 0;
        c.frame = (c.frame + 1) % 4;
      }

      c.rippleT -= dt;
      if (sp > 70 * SPR && c.rippleT <= 0) {
        c.rippleT = 0.22;
        const [sx, sy] = this.toScreen(c.x, c.y);
        this.addDrop(sx, sy, 6 * S.rippleSize, 0.14 * S.rippleStrength);
      }
    }
  }

  setView(u) {
    const gl = this.gl;
    gl.uniform4f(u.u_view, this.view.x * this.DPR, this.view.y * this.DPR, this.view.s * this.DPR, 0);
    gl.uniform2f(u.u_res, this.canvas.width, this.canvas.height);
  }

  drawBird(d, t, shadow) {
    const gl = this.gl;
    const u = this.P.spr.u;
    const k = this.S.birdSize;
    const e = d.turning
      ? d.turnP < 0.5
        ? 4 * d.turnP ** 3
        : 1 - (-2 * d.turnP + 2) ** 3 / 2
      : 1;
    const yaw = d.turning ? Math.PI * e : 0;
    const flipFrom = d.turning ? d.turnFrom : d.face;
    const yw = Math.abs(Math.cos(yaw)) < 0.3 ? Math.acos(0.3 * Math.sign(Math.cos(yaw) || 1)) : yaw;
    const sx = 1;
    const sy = 1 + 0.04 * Math.sin(Math.PI * e) * (d.turning ? 1 : 0);
    const bob = Math.sin(t * 1.7 + d.ph) * 4 * this.SPR * this.S.birdBob;
    const rock = Math.sin(t * 1.3 + d.ph * 1.7) * 0.025 * this.S.birdBob;
    const peck = Math.sin(Math.min(1, d.peck || 0) * Math.PI) * 0.32 * d.face;

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex.bird[shadow ? 0 : d.frame]);
    gl.uniform1i(u.u_tex, 0);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, (this.tex.birdN || this.tex.bird)[shadow ? 0 : d.frame]);
    gl.uniform1i(u.u_texN, 3);
    gl.uniform1f(u.u_nmix, this.nightAssets && !shadow ? this.nightK : 0);

    gl.uniform1f(u.u_flip, flipFrom);
    gl.uniform1f(u.u_yaw, yw);
    gl.uniform1f(u.u_flat, 0);
    gl.uniform1f(u.u_squash, 1);
    gl.uniform1f(u.u_white, this.S.birdWhite);
    gl.uniform1f(u.u_alpha, 1);
    gl.uniform1f(u.u_night, this.nightK);
    gl.uniform1f(u.u_wl, 1e9);
    gl.uniform1f(u.u_submerge, 0);

    if (shadow) {
      gl.uniform1f(u.u_mode, 1);
      gl.uniform2f(u.u_pos, d.x + 70 * k * this.SPR, d.y + 95 * k * this.SPR);
      gl.uniform2f(u.u_size, this.BIRD_W * k * 1.02 * sx, this.BIRD_H * k * 0.8);
      gl.uniform1f(u.u_rot, d.rot + 0.12);
    } else {
      gl.uniform1f(u.u_mode, 0);
      gl.uniform2f(u.u_pos, d.x, d.y + bob);
      gl.uniform2f(u.u_size, this.BIRD_W * k * sx, this.BIRD_H * k * sy);
      gl.uniform1f(u.u_rot, d.rot + rock + peck);
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  drawKoi(f, shadow) {
    const gl = this.gl;
    const u = this.P.koi.u;
    const dims = KOI_DIMS[f.v];
    const L = 250 * this.SPR * this.S.koiSize * f.size * (dims[1] / 672);
    const Wd = (L * dims[0]) / dims[1];

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex.koi[f.v]);
    gl.uniform1i(u.u_tex, 0);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, (this.tex.koiN || this.tex.koi)[f.v]);
    gl.uniform1i(u.u_texN, 3);
    gl.uniform1f(u.u_nmix, this.nightAssets && !shadow ? this.nightK : 0);

    gl.uniform2f(u.u_pos, f.x, f.y);
    gl.uniform1f(u.u_ang, f.a);
    gl.uniform1f(u.u_len, L);
    gl.uniform1f(u.u_wid, Wd);
    gl.uniform1f(u.u_phase, f.phase);
    gl.uniform1f(u.u_amp, (0.05 + Math.min(0.035, f.speed / 5000)) * this.S.tailWiggle);
    gl.uniform1f(u.u_bend, Math.max(-0.5, Math.min(0.5, -f.turn * 0.12)));
    gl.uniform1f(u.u_shadow, shadow);
    gl.uniform1f(u.u_night, this.nightK);
    gl.uniform1f(u.u_depth, this.S.koiDepth);
    gl.uniform1f(u.u_alpha, 1);
    gl.uniform1f(u.u_deep, 0.6);
    gl.uniform2f(u.u_shift, shadow ? 38 * this.SPR : 0, shadow ? 62 * this.SPR : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, (SEG + 1) * 2);
  }

  drawShell(s, shadow) {
    if (!this.tex.shell || !this.tex.shell.length) return;
    const gl = this.gl;
    const u = this.P.spr.u;
    const k = this.S.shellSize * s.scale * this.SPR;
    const w = SHELL_W0 * k;
    const h = SHELL_H0 * k;
    const dayT = this.tex.shell[s.v % this.tex.shell.length];
    const nightT = (this.tex.shellN || this.tex.shell)[s.v % this.tex.shell.length];

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, dayT);
    gl.uniform1i(u.u_tex, 0);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, nightT);
    gl.uniform1i(u.u_texN, 3);
    gl.uniform1f(u.u_nmix, this.nightAssets && !shadow ? this.nightK : 0);

    gl.uniform1f(u.u_flip, 1);
    gl.uniform1f(u.u_yaw, 0);
    gl.uniform1f(u.u_flat, 1);
    gl.uniform1f(u.u_squash, 1);
    gl.uniform1f(u.u_white, 0);
    gl.uniform1f(u.u_night, this.nightK);
    gl.uniform1f(u.u_wl, 1e9);
    gl.uniform1f(u.u_submerge, shadow ? 0 : 0.16);

    if (shadow) {
      gl.uniform1f(u.u_mode, 1);
      gl.uniform1f(u.u_alpha, 0.72);
      gl.uniform2f(u.u_pos, s.x + 12 * k, s.y + 18 * k);
      gl.uniform2f(u.u_size, w * 1.04, h * 0.96);
      gl.uniform1f(u.u_rot, s.rot);
    } else {
      gl.uniform1f(u.u_mode, 0);
      gl.uniform1f(u.u_alpha, 1);
      gl.uniform2f(u.u_pos, s.x, s.y);
      gl.uniform2f(u.u_size, w, h);
      gl.uniform1f(u.u_rot, s.rot);
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  drawCrab(c, t, shadow) {
    if (!this.tex.crab || !this.tex.crab.length) return;
    const gl = this.gl;
    const u = this.P.spr.u;
    const k = this.S.crabSize * c.size * this.SPR;
    const w = CRAB_W0 * k;
    const h = CRAB_H0 * k;
    const sp = Math.hypot(c.vx, c.vy);
    const wobble = sp > 12 ? Math.sin(t * 15 + c.ph) * 0.065 : Math.sin(t * 2.2 + c.ph) * 0.015;
    const frameIdx = shadow ? 0 : c.frame % this.tex.crab.length;
    const dayT = this.tex.crab[frameIdx];
    const nightT = (this.tex.crabN || this.tex.crab)[frameIdx];

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, dayT);
    gl.uniform1i(u.u_tex, 0);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, nightT);
    gl.uniform1i(u.u_texN, 3);
    gl.uniform1f(u.u_nmix, this.nightAssets && !shadow ? this.nightK : 0);

    gl.uniform1f(u.u_flip, 1);
    gl.uniform1f(u.u_yaw, 0);
    gl.uniform1f(u.u_flat, 1);
    gl.uniform1f(u.u_squash, 1);
    gl.uniform1f(u.u_white, 0);
    gl.uniform1f(u.u_night, this.nightK);
    gl.uniform1f(u.u_wl, 1e9);
    gl.uniform1f(u.u_submerge, shadow ? 0 : 0.18);

    if (shadow) {
      gl.uniform1f(u.u_mode, 1);
      gl.uniform1f(u.u_alpha, 0.82);
      gl.uniform2f(u.u_pos, c.x + 18 * k, c.y + 24 * k);
      gl.uniform2f(u.u_size, w * 1.04, h * 0.94);
      gl.uniform1f(u.u_rot, c.a + wobble);
    } else {
      gl.uniform1f(u.u_mode, 0);
      gl.uniform1f(u.u_alpha, 1);
      gl.uniform2f(u.u_pos, c.x, c.y);
      gl.uniform2f(u.u_size, w, h);
      gl.uniform1f(u.u_rot, c.a + wobble);
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  frame(now) {
    if (this.destroyed) return;
    const gl = this.gl;
    const S = this.S;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const t = now / 1000;

    this.BIRD_W = BIRD_W0 * this.SPR;
    this.BIRD_H = BIRD_H0 * this.SPR;

    this.updateCrumbs(dt, t);
    this.updateBirds(dt, t);
    this.updateKoi(dt, t);
    this.updateCrabs(dt);
    this.updatePetals(dt, t);

    if (S.rain > 0 && !this.night) {
      this.rainT -= dt;
      if (this.rainT <= 0) {
        this.rainT = (1.1 - S.rain) * 0.6 + Math.random() * 0.2;
        const rx = Math.random() * this.W;
        const ry = Math.random() * this.H;
        this.addDrop(rx, ry, 6 * S.rippleSize, 0.6 * S.rippleStrength);
        if (Math.random() < 0.3) {
          const [wx, wy] = this.toWorld(rx, ry);
          if (this.waterAt(wx, wy) > 0.7) {
            this.pxRipple(rx, ry, 14 + Math.random() * 12, 0.75);
          }
        }
      }
    }

    // 1) ripple sim
    gl.disable(gl.BLEND);
    gl.useProgram(this.P.sim.p);
    this.bindAttr(this.quadBuf, this.P.sim.p);
    gl.viewport(0, 0, this.simW, this.simH);
    const u = this.P.sim.u;
    gl.uniform2f(u.u_texel, 1 / this.simW, 1 / this.simH);
    gl.uniform1f(u.u_damp, S.rippleLife);
    gl.uniform1f(u.u_aspect, this.W / this.H);
    gl.uniform4f(u.u_view, this.view.x, this.view.y, this.view.s, 0);
    gl.uniform2f(u.u_res, this.W, this.H);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.tex.mask);
    gl.uniform1i(u.u_mask, 1);

    for (let s = 0; s < S.waveSpeed; s++) {
      const n = s === 0 ? this.drops.length : 0;
      if (n) {
        gl.uniform4fv(
          u.u_drops,
          new Float32Array(this.drops.flat().concat(new Array((24 - n) * 4).fill(0)))
        );
      }
      gl.uniform1i(u.u_n, n);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.simB.fb);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.simA.t);
      gl.uniform1i(u.u_state, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      [this.simA, this.simB] = [this.simB, this.simA];
    }
    this.drops.length = 0;

    // 2) scene under the surface: pond plate, shadows, koi
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sceneRT.fb);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(this.P.bg.p);
    this.bindAttr(this.quadBuf, this.P.bg.p);
    this.setView(this.P.bg.u);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex.bg);
    gl.uniform1i(this.P.bg.u.u_bg, 0);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, this.tex.bgN || this.tex.bg);
    gl.uniform1i(this.P.bg.u.u_bgN, 3);
    gl.uniform1f(this.P.bg.u.u_nmix, this.nightAssets ? this.nightK : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(this.P.spr.p);
    this.bindAttr(this.quadBuf, this.P.spr.p);
    this.setView(this.P.spr.u);
    // seashells on the pond floor (shadows then shells)
    for (const s of this.shells) this.drawShell(s, true);
    for (const s of this.shells) this.drawShell(s, false);
    // beach crabs scuttling on the pond floor (shadows then crabs)
    for (const c of this.crabs) this.drawCrab(c, t, true);
    for (const c of this.crabs) this.drawCrab(c, t, false);
    // seagull shadows on the pond floor
    for (const d of this.birds) this.drawBird(d, t, true);

    gl.useProgram(this.P.koi.p);
    this.bindAttr(this.koiBuf, this.P.koi.p);
    this.setView(this.P.koi.u);
    for (const pass of [1, 0]) {
      for (const f of this.koi) this.drawKoi(f, pass);
    }

    // 3) surface: refract + shine, to screen
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(this.P.out.p);
    this.bindAttr(this.quadBuf, this.P.out.p);
    const uo = this.P.out.u;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.sceneRT.t);
    gl.uniform1i(uo.u_scene, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.simA.t);
    gl.uniform1i(uo.u_h, 1);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.tex.mask);
    gl.uniform1i(uo.u_mask, 2);
    gl.uniform2f(uo.u_htexel, 1 / this.simW, 1 / this.simH);
    gl.uniform1f(uo.u_refr, S.refraction);
    gl.uniform1f(uo.u_shine, S.shine);
    gl.uniform4f(uo.u_view, this.view.x, this.view.y, this.view.s, 0);
    gl.uniform2f(uo.u_res, this.W, this.H);
    gl.uniform1f(uo.u_time, t * S.causticSpeed);
    gl.uniform1f(uo.u_caus, S.caustics);
    gl.uniform1f(uo.u_causSize, S.causticSize * this.SPR);
    gl.uniform1f(uo.u_glint, S.glint);
    gl.uniform1f(uo.u_curLight, S.cursorLight);
    gl.uniform1f(uo.u_curSize, S.lightSize);
    this.curOn += ((this.ptr.active ? 1 : 0) - this.curOn) * Math.min(1, dt * 4);
    this.nightK += ((this.night ? 1 : 0) - this.nightK) * Math.min(1, dt * 2.5);
    gl.uniform1f(uo.u_night, this.nightK);
    const mp = this.fitPos(2230, 1010);
    gl.uniform2f(uo.u_moon, mp[0], mp[1]);
    gl.uniform1f(uo.u_curOn, this.curOn);
    gl.uniform2f(uo.u_cur, this.ptr.x, this.ptr.y);

    const lv = new Float32Array(20);
    this.lanterns.forEach((l, i) => {
      if (i < 5) {
        lv.set(
          [l.x, l.y, l.r * 2.8, 0.6 + 0.12 * Math.sin(t * 2.3 + i * 1.7) + 0.06 * Math.sin(t * 7.1 + i)],
          i * 4
        );
      }
    });
    gl.uniform4fv(uo.u_lan, lv);
    gl.uniform1f(uo.u_nmix, this.nightAssets ? 1 : 0);
    gl.uniform4f(uo.u_name, this.nameGlow.x, this.nameGlow.y, this.nameGlow.w, this.nameGlow.h);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // 4) pixel water layer + seagulls
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.renderPixels(dt);
    this.pxDraw('pxWater');
    if (this.pxSplashes.length && this.tex.pxSplash && this.pxF) {
      this.pxDraw('pxSplash', this.pxF.sw, this.pxF.sh, this.pxF.ss);
    }

    gl.useProgram(this.P.spr.p);
    this.bindAttr(this.quadBuf, this.P.spr.p);
    this.setView(this.P.spr.u);
    [...this.birds].sort((a, b) => a.y - b.y).forEach((d) => this.drawBird(d, t, false));

    // 5) heading sits on top, seagulls swim around/under it (fades cleanly on scroll)
    const effectiveTitleK = this.textK * this.scrollFade;
    if (this.tex.title && effectiveTitleK > 0.001) {
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(this.P.title.p);
      this.bindAttr(this.quadBuf, this.P.title.p);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.tex.title);
      gl.uniform1i(this.P.title.u.u_tex, 0);
      gl.uniform2f(this.P.title.u.u_res, this.canvas.width, this.canvas.height);
      gl.uniform1f(this.P.title.u.u_k, effectiveTitleK);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    // air petals
    this.pxDraw('pxAir');

    // 6) sun glow over everything
    if (S.sunGlow > 0) {
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(this.P.sun.p);
      this.bindAttr(this.quadBuf, this.P.sun.p);
      gl.uniform2f(this.P.sun.u.u_res, this.canvas.width, this.canvas.height);
      gl.uniform1f(this.P.sun.u.u_sun, S.sunGlow * (1 - this.nightK));
      gl.uniform1f(this.P.sun.u.u_time, t);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    this.rafId = requestAnimationFrame((ts) => this.frame(ts));
  }

  boot() {
    const PL = this.PL;
    const plItem = (k, t = 200000) => (PL.items[k] = { l: 0, t });
    const imgFrom = (url, res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    };

    const load = (src) => {
      const it = plItem(src);
      return fetch(ASSETS_BASE + src)
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          const n = +r.headers.get('content-length');
          if (n) it.t = n;
          if (!r.body) return r.blob();
          const rd = r.body.getReader();
          const parts = [];
          const pump = () =>
            rd.read().then(({ done, value }) => {
              if (done) return new Blob(parts);
              parts.push(value);
              it.l += value.length;
              return pump();
            });
          return pump();
        })
        .then((b) => {
          const url = URL.createObjectURL(b);
          this.blobUrls.push(url);
          return new Promise((res, rej) => imgFrom(url, res, rej));
        })
        .catch(() => new Promise((res, rej) => imgFrom(ASSETS_BASE + src, res, rej)))
        .then((i) => {
          it.l = it.t;
          return i;
        });
    };

    const fontItem = plItem('fonts', 150000);

    const plTick = () => {
      if (this.destroyed) return;
      let l = 0;
      let t = 0;
      for (const k in PL.items) {
        const it = PL.items[k];
        l += Math.min(it.l, it.t);
        t += it.t;
      }
      const target = PL.ready ? 100 : Math.min(99, t ? (l / t) * 100 : 0);
      if (PL.shown < target) {
        PL.shown = Math.min(target, PL.shown + Math.max(0.4, (target - PL.shown) * 0.09));
      }
      const n = Math.floor(PL.shown);
      const opacity = n >= 97 ? Math.max(0, (100 - PL.shown) / 3) : 1;
      const done = PL.ready && PL.shown >= 100;
      this.cb.onLoadProgress?.({ percent: n, opacity, done });
      if (done) return;
      this.plTimer = setTimeout(plTick, 16);
    };
    plTick();

    const nightSet = Promise.all([
      load('night/pond.jpg'),
      ...[0, 1, 2, 3].map((i) => load(`night/bird${i}.png`)),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => load(`night/koi${i}.png`)),
      ...[0, 1, 2].map((i) => load(`night/shell${i}.png`)),
      ...[0, 1, 2, 3].map((i) => load(`night/crab${i}.png`)),
    ]);

    Promise.all([
      load('pond.jpg'),
      load('mask.png'),
      ...[0, 1, 2, 3].map((i) => load(`bird${i}.png`)),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => load(`koi${i}.png`)),
      ...[0, 1, 2].map((i) => load(`shell${i}.png`)),
      ...[0, 1, 2, 3].map((i) => load(`crab${i}.png`)),
    ]).then(([bg, mask, b0, b1, b2, b3, k0, k1, k2, k3, k4, k5, k6, k7, s0, s1, s2, c0, c1, c2, c3]) => {
      if (this.destroyed) return;
      this.tex.bg = this.texFromImage(bg, true);
      this.tex.mask = this.texFromImage(mask, false);
      this.tex.bird = [b0, b1, b2, b3].map((i) => this.texFromImage(i, true));
      this.tex.koi = [k0, k1, k2, k3, k4, k5, k6, k7].map((i) => this.texFromImage(i, true));
      this.tex.shell = [s0, s1, s2].map((i) => this.texFromImage(i, true));
      this.tex.crab = [c0, c1, c2, c3].map((i) => this.texFromImage(i, true));

      const c = document.createElement('canvas');
      c.width = this.maskW = mask.width;
      c.height = this.maskH = mask.height;
      const cx = c.getContext('2d');
      cx.drawImage(mask, 0, 0);
      this.maskData = cx.getImageData(0, 0, this.maskW, this.maskH).data;

      this.resize();
      this.syncBirds();
      this.syncKoi();
      this.syncShells();
      this.syncCrabs();
      this.drawTitle();

      this.rafId = requestAnimationFrame((ts) => {
        this.last = ts;
        this.frame(ts);
      });

      nightSet
        .then(([bgN, n0, n1, n2, n3, nk0, nk1, nk2, nk3, nk4, nk5, nk6, nk7, ns0, ns1, ns2, nc0, nc1, nc2, nc3]) => {
          if (this.destroyed) return;
          this.tex.bgN = this.texFromImage(bgN, true);
          this.tex.birdN = [n0, n1, n2, n3].map((i) => this.texFromImage(i, true));
          this.tex.koiN = [nk0, nk1, nk2, nk3, nk4, nk5, nk6, nk7].map((i) => this.texFromImage(i, true));
          this.tex.shellN = [ns0, ns1, ns2].map((i) => this.texFromImage(i, true));
          this.tex.crabN = [nc0, nc1, nc2, nc3].map((i) => this.texFromImage(i, true));
          this.nightAssets = true;
        })
        .catch(() => {});

      const fontsIn = new Promise((r) => {
        const w = () => (this.fontsReady || this.destroyed ? r() : setTimeout(w, 50));
        w();
      });

      Promise.all([fontsIn, nightSet.catch(() => {})]).then(() => {
        if (this.destroyed) return;
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            PL.ready = true;
          })
        );
      });
    });

    this.fallbackTimer = setTimeout(() => {
      PL.ready = true;
    }, 15000);

    if (document.fonts) {
      document.fonts.ready
        .then(() =>
          Promise.all(FONTS.map((fo) => document.fonts.load(`${fo.style || ''} ${fo.w} 100px ${fo.family}`)))
        )
        .catch(() => {})
        .then(() => {
          if (this.destroyed) return;
          this.fontsReady = true;
          fontItem.l = fontItem.t;
          this.drawTitle();
        });

      document.fonts.ready
        .then(() =>
          Promise.all(
            HELLO_FONTS.map((fo) => document.fonts.load(`${fo.style || ''} ${fo.w} 40px ${fo.family}`))
          )
        )
        .catch(() => {})
        .then(() => {
          if (!this.destroyed) this.drawTitle();
        });
    } else {
      this.fontsReady = true;
      fontItem.l = fontItem.t;
    }
  }

  destroy() {
    this.destroyed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this.textRaf) cancelAnimationFrame(this.textRaf);
    if (this.plTimer) clearTimeout(this.plTimer);
    if (this.fallbackTimer) clearTimeout(this.fallbackTimer);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerdown', this._onPointerDown);
    document.removeEventListener('pointerleave', this._onPointerLeave);
    window.removeEventListener('blur', this._onBlur);
    window.removeEventListener('scroll', this._onScroll);
    window.removeEventListener('resize', this._onResize);
    for (const url of this.blobUrls) {
      try {
        URL.revokeObjectURL(url);
      } catch {}
    }
    document.body.classList.remove('night');
  }
}
