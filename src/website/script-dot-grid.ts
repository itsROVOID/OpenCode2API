// WebGL2 DotGrid interactive background based on React Bits (https://reactbits.dev/backgrounds/dot-grid).
// Renders dual vertical side tracks with spring-jelly cursor physics, proximity glow, and click shockwaves.

export const WEBSITE_SCRIPT_DOT_GRID = `
function initDotGrid() {
  const canvases = document.querySelectorAll(".dot-grid-canvas");
  if (!canvases.length) return;

  const VS = \`#version 300 es
  precision highp float;
  layout(location = 0) in vec2 aCorner;
  layout(location = 1) in vec4 aMotion;
  layout(location = 2) in vec2 aState;
  uniform vec2 uResolution;
  uniform float uSize, uSwell, uStretch, uGlow;
  out vec2 vLocal;
  out float vRadius, vEnergy;
  void main() {
    float energy = aState.x;
    float radius = 0.5 * uSize * aState.y * (1.0 + uSwell * energy);
    float speed = length(aMotion.zw);
    float angle = speed > 0.001 ? atan(aMotion.w, aMotion.z) : 0.0;
    float axis = floor(angle / 1.5707963 + 0.5) * 1.5707963;
    angle = axis + (angle - axis) * smoothstep(8.0, 70.0, speed);
    vec2 dir = vec2(cos(angle), sin(angle));
    float halfLength = min(uSize * 2.0, speed * uStretch * 0.02);
    float pad = radius * (1.0 + uGlow * energy * 2.5) + 2.0;
    vec2 local = aCorner * vec2(halfLength + pad, pad);
    vec2 point = aMotion.xy + dir * local.x + vec2(-dir.y, dir.x) * local.y;
    vLocal = local;
    vRadius = radius;
    vEnergy = energy;
    vec2 clip = point / uResolution * 2.0 - 1.0;
    gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  }\`;

  const FS = \`#version 300 es
  precision highp float;
  in vec2 vLocal;
  in float vRadius, vEnergy;
  uniform vec3 uBase, uActive;
  uniform float uGlow, uOpacity;
  out vec4 outColor;
  void main() {
    float d = length(vLocal) - vRadius;
    float aa = max(fwidth(d), 0.0001);
    float body = clamp(0.5 - d / aa, 0.0, 1.0);
    float halo = uGlow * vEnergy * 0.5 * exp(-max(d, 0.0) / max(vRadius * 1.3, 0.6));
    float alpha = (body + (1.0 - body) * halo) * uOpacity;
    vec3 color = mix(uBase, uActive, clamp(vEnergy * 1.2, 0.0, 1.0));
    outColor = vec4(color * alpha, alpha);
  }\`;

  function createShader(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  }

  function setupCanvas(canvas) {
    const gl = canvas.getContext("webgl2", { alpha: true, depth: false, antialias: false });
    if (!gl) return;

    const vs = createShader(gl, gl.VERTEX_SHADER, VS);
    const fs = createShader(gl, gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;

    const uRes = gl.getUniformLocation(prog, "uResolution");
    const uSize = gl.getUniformLocation(prog, "uSize");
    const uSwell = gl.getUniformLocation(prog, "uSwell");
    const uStretch = gl.getUniformLocation(prog, "uStretch");
    const uGlow = gl.getUniformLocation(prog, "uGlow");
    const uBase = gl.getUniformLocation(prog, "uBase");
    const uActive = gl.getUniformLocation(prog, "uActive");
    const uOpacity = gl.getUniformLocation(prog, "uOpacity");

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const cornerBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, cornerBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const instBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 0);
    gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 24, 16);
    gl.vertexAttribDivisor(2, 1);
    gl.bindVertexArray(null);

    const CFG = { dotSize: 2, gap: 10, base: [0.25, 0.25, 0.27], active: [1.0, 1.0, 1.0], proximity: 80, strength: 1.2, bounce: 0.6, tension: 0.4, returnDur: 0.8, swell: 0.8, stretch: 0.5, glow: 0.6, opacity: 1.0 };
    const view = { w: 0, h: 0 };
    const grid = { count: 0, cols: 0, rows: 0, cell: 1 };
    let rest = new Float32Array(0), offset = new Float32Array(0), velocity = new Float32Array(0);
    let force = new Float32Array(0), next = new Float32Array(0), wave = new Float32Array(0);
    let energy = new Float32Array(0), inst = new Float32Array(0);
    const ptr = { x: 0, y: 0, vx: 0, vy: 0, time: 0, inside: false, presence: 0 };
    const shocks = [];
    let raf = 0, lastTime = 0, wakeUntil = performance.now() + 2000;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      view.w = Math.max(1, Math.round(rect.width));
      view.h = Math.max(1, Math.round(rect.height));
      canvas.width = Math.round(view.w * dpr);
      canvas.height = Math.round(view.h * dpr);
      const cell = Math.max(2, CFG.dotSize + CFG.gap);
      const cols = Math.max(1, Math.floor((view.w + CFG.gap) / cell));
      const rows = Math.max(1, Math.floor((view.h + CFG.gap) / cell));
      const startX = (view.w - (cols * cell - CFG.gap)) / 2 + CFG.dotSize / 2;
      const startY = (view.h - (rows * cell - CFG.gap)) / 2 + CFG.dotSize / 2;
      const cnt = cols * rows;
      rest = new Float32Array(cnt * 2);
      offset = new Float32Array(cnt * 2);
      velocity = new Float32Array(cnt * 2);
      force = new Float32Array(cnt * 2);
      next = new Float32Array(cnt * 2);
      wave = new Float32Array(cnt * 4);
      energy = new Float32Array(cnt);
      inst = new Float32Array(cnt * 6);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = (r * cols + c) * 2;
          rest[idx] = startX + c * cell;
          rest[idx + 1] = startY + r * cell;
        }
      }
      grid.count = cnt; grid.cols = cols; grid.rows = rows; grid.cell = cell;
      gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
      gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW);
      wake();
    }

    function step(dt, now) {
      const zeta = 1 - 0.85 * CFG.bounce, omega = 4 / (zeta * Math.max(0.2, CFG.returnDur));
      const stiffness = omega * omega, damping = 2 * zeta * omega;
      const spd = Math.hypot(ptr.vx, ptr.vy);
      const drive = ptr.inside ? 6500 * Math.tanh(spd / 900) * CFG.strength : 0;
      const dirX = spd > 0.001 ? ptr.vx / spd : 0, dirY = spd > 0.001 ? ptr.vy / spd : 0;
      const activeShocks = shocks.map(s => {
        const front = ((now - s.start) / 1000) * 650, p = Math.max(0, 1 - front / 280);
        return { ...s, front, amp: p * p * (3 - 2 * p) * 4 * grid.cell * 0.24 };
      });
      for (let i = 0; i < grid.count; i++) {
        const idx = i * 2, rx = rest[idx], ry = rest[idx + 1];
        let ax = 0, ay = 0;
        if (drive > 0) {
          const ex = rx + offset[idx] - ptr.x, ey = ry + offset[idx + 1] - ptr.y, d = Math.hypot(ex, ey);
          if (d < CFG.proximity) {
            const t = 1 - d / CFG.proximity, w = t * t * (3 - 2 * t) * drive;
            ax += w * (dirX + (d > 0.001 ? ex / d : 0) * 0.6);
            ay += w * (dirY + (d > 0.001 ? ey / d : 0) * 0.6);
          }
        }
        let wx = 0, wy = 0, wvx = 0, wvy = 0;
        for (const sh of activeShocks) {
          if (sh.amp <= 0) continue;
          const ex = rx - sh.x, ey = ry - sh.y, d = Math.hypot(ex, ey);
          const u = (d - sh.front) / (grid.cell * 1.4);
          if (Math.abs(u) < 3 && d > 0.001) {
            const nx = ex / d, ny = ey / d, prof = Math.exp(-u * u), push = sh.amp * prof;
            const rate = ((sh.amp * 2 * u * prof) / (grid.cell * 1.4)) * 650;
            wx += nx * push; wy += ny * push; wvx += nx * rate; wvy += ny * rate;
            ax += nx * push * stiffness * 0.35; ay += ny * push * stiffness * 0.35;
          }
        }
        force[idx] = ax; force[idx + 1] = ay;
        const wt = i * 4; wave[wt] = wx; wave[wt + 1] = wy; wave[wt + 2] = wvx; wave[wt + 3] = wvy;
      }
      const steps = 4, h = dt / steps;
      for (let n = 0; n < steps; n++) {
        for (let row = 0; row < grid.rows; row++) {
          for (let col = 0; col < grid.cols; col++) {
            const idx = (row * grid.cols + col) * 2;
            next[idx] = velocity[idx] + (force[idx] - stiffness * offset[idx] - damping * velocity[idx]) * h;
            next[idx + 1] = velocity[idx + 1] + (force[idx + 1] - stiffness * offset[idx + 1] - damping * velocity[idx + 1]) * h;
          }
        }
        for (let i = 0; i < offset.length; i++) { velocity[i] = next[i]; offset[i] += velocity[i] * h; }
      }
      for (let i = 0; i < grid.count; i++) {
        const idx = i * 2, wt = i * 4;
        energy[i] = Math.min(1, (Math.hypot(velocity[idx] + wave[wt + 2], velocity[idx + 1] + wave[wt + 3]) / 380) * 0.85 + (Math.hypot(offset[idx] + wave[wt], offset[idx + 1] + wave[wt + 1]) / (grid.cell * 2.2)) * 0.35);
      }
      for (let i = shocks.length - 1; i >= 0; i--) { if (activeShocks[i].front > 320) shocks.splice(i, 1); }
      const decay = 1 - Math.exp(-dt / 0.08);
      ptr.vx -= ptr.vx * decay; ptr.vy -= ptr.vy * decay;
      ptr.presence += ((ptr.inside ? 1 : 0) - ptr.presence) * (1 - Math.exp(-dt / 0.2));
    }

    function render() {
      for (let i = 0; i < grid.count; i++) {
        const idx = i * 2, wt = i * 4;
        const x = rest[idx] + offset[idx] + wave[wt], y = rest[idx + 1] + offset[idx + 1] + wave[wt + 1];
        let glow = energy[i];
        if (ptr.presence > 0.001) {
          const d = Math.hypot(x - ptr.x, y - ptr.y);
          if (d < CFG.proximity) { const t = 1 - d / CFG.proximity; glow = Math.max(glow, t * t * (3 - 2 * t) * 0.5 * ptr.presence); }
        }
        const t = i * 6;
        inst[t] = x; inst[t + 1] = y; inst[t + 2] = velocity[idx] + wave[wt + 2]; inst[t + 3] = velocity[idx + 1] + wave[wt + 3];
        inst[t + 4] = glow; inst[t + 5] = 1.0;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(prog);
      gl.uniform2f(uRes, view.w, view.h);
      gl.uniform1f(uSize, CFG.dotSize);
      gl.uniform1f(uSwell, CFG.swell);
      gl.uniform1f(uStretch, CFG.stretch);
      gl.uniform1f(uGlow, CFG.glow);
      const isLight = document.documentElement.getAttribute("data-theme") === "light";
      gl.uniform3fv(uBase, isLight ? [0.42, 0.42, 0.45] : CFG.base);
      gl.uniform3fv(uActive, isLight ? [0.0, 0.0, 0.0] : CFG.active);
      gl.uniform1f(uOpacity, CFG.opacity);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, grid.count);
      gl.bindVertexArray(null);
    }

    function frame(now) {
      raf = 0;
      if (document.hidden) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000 || 0);
      lastTime = now;
      step(dt, now);
      render();
      if (now < wakeUntil || shocks.length > 0 || ptr.inside || Math.abs(ptr.vx) > 0.5) {
        raf = requestAnimationFrame(frame);
      }
    }

    function wake() {
      wakeUntil = performance.now() + 2000;
      if (!raf) { lastTime = performance.now(); raf = requestAnimationFrame(frame); }
    }

    function onPointerMove(e) {
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left, py = e.clientY - rect.top;
      const inside = px >= -50 && px <= rect.width + 50 && py >= 0 && py <= rect.height;
      const now = performance.now();
      if (inside && ptr.inside && ptr.time) {
        const dt = Math.max(4, now - ptr.time) / 1000;
        ptr.vx += ((px - ptr.x) / dt - ptr.vx) * 0.6;
        ptr.vy += ((py - ptr.y) / dt - ptr.vy) * 0.6;
      } else {
        ptr.vx = 0; ptr.vy = 0;
      }
      ptr.x = px; ptr.y = py; ptr.time = now; ptr.inside = inside;
      if (inside) wake();
    }

    function onPointerDown(e) {
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left, py = e.clientY - rect.top;
      if (px >= -30 && px <= rect.width + 30 && py >= 0 && py <= rect.height) {
        shocks.push({ x: px, y: py, start: performance.now() });
        if (shocks.length > 5) shocks.shift();
        wake();
      }
    }

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); });
    window.addEventListener("themechange", wake);
    if (window.ResizeObserver) { new ResizeObserver(resize).observe(canvas); }

    resize();
  }

  canvases.forEach(setupCanvas);
}
`;
