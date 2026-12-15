// Interactive Target Cursor effect adapted from React Bits (https://reactbits.dev/animations/target-cursor).
export const WEBSITE_SCRIPT_TARGET_CURSOR = `
(function() {
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  if (!finePointer.matches) return;

  const CORNER_ANGLES = [0, 90, 180, 270];
  const QUARTER = Math.PI / 2;

  function spring(state, goal, stiffness, damping, dt) {
    const steps = 2;
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      state.v += (stiffness * (goal - state.x) - damping * state.v) * h;
      state.x += state.v * h;
    }
  }

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const targetSelector = 'button, a, input, [role="button"], [data-navigate], .platform-card, .feature-card, .spec-card, .quickstart-box, .platform-menu-item, .method-item, .site-brand-wrap, .github-repo-card';

  const root = document.createElement('div');
  root.className = 'target-cursor';
  root.setAttribute('aria-hidden', 'true');

  const cornerEls = CORNER_ANGLES.map(function() {
    const el = document.createElement('span');
    el.className = 'target-cursor__corner';
    root.appendChild(el);
    return el;
  });

  const dotEl = document.createElement('span');
  dotEl.className = 'target-cursor__dot';
  root.appendChild(dotEl);

  const styleEl = document.createElement('style');
  document.head.appendChild(styleEl);
  document.body.appendChild(root);

  const pointer = { x: window.innerWidth / 2, y: window.innerHeight / 2, inside: false, seen: false, pressed: false };
  const centerX = { x: pointer.x, v: 0 };
  const centerY = { x: pointer.y, v: 0 };
  const halfW = { x: 18, v: 0 };
  const halfH = { x: 18, v: 0 };
  const radius = { x: 0, v: 0 };
  const turn = { x: 0, v: 0 };
  const lock = { x: 0, v: 0 };
  const press = { x: 0, v: 0 };
  const presence = { x: 0, v: 0 };

  let target = null;
  let targetRadius = 0;
  let quarter = 0;
  let spinSpeed = 0;
  let raf = 0;
  let last = 0;

  function updateCursorRule() {
    const rule = pointer.inside ? 'html, html * { cursor: none !important; }' : '';
    if (styleEl.textContent !== rule) styleEl.textContent = rule;
  }

  function findTarget(x, y, element) {
    const node = element || document.elementFromPoint(x, y);
    return node ? node.closest(targetSelector) : null;
  }

  function lockOn(next) {
    if (next === target) return;
    target = next;
    if (target) {
      quarter = Math.round(turn.x / QUARTER);
      targetRadius = parseFloat(window.getComputedStyle(target).borderRadius) || 0;
      spinSpeed = 0;
    }
  }

  function frame(now) {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;

    if (target && !target.isConnected) lockOn(null);
    const rect = target ? target.getBoundingClientRect() : null;
    const locked = !!rect && pointer.inside;
    const snapW = 4.6 / 0.2;
    const snapK = snapW * snapW;
    const snapC = 2 * 0.62 * snapW;

    spring(presence, pointer.inside ? 1 : 0, 260, 32, dt);
    spring(lock, locked ? 1 : 0, snapK, 2 * snapW, dt);
    spring(press, pointer.pressed ? 1 : 0, 900, 40, dt);

    let goalX = pointer.x;
    let goalY = pointer.y;
    let goalW = 18;
    let goalH = 18;
    let goalR = 0;

    if (locked) {
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      goalX = cx + (pointer.x - cx) * 0.08;
      goalY = cy + (pointer.y - cy) * 0.08;
      const odd = Math.abs(quarter) % 2 === 1;
      const w = rect.width / 2 + 6;
      const h = rect.height / 2 + 6;
      goalW = odd ? h : w;
      goalH = odd ? w : h;
      goalR = 0;
    }

    if (!pointer.inside && presence.x < 0.01) pointer.seen = false;
    if (!pointer.seen) {
      centerX.x = goalX;
      centerY.x = goalY;
      halfW.x = goalW;
      halfH.x = goalH;
      pointer.seen = pointer.inside;
    }

    const follow = locked ? snapK : 2200;
    const followC = locked ? snapC : 2 * Math.sqrt(2200);
    spring(centerX, goalX, follow, followC, dt);
    spring(centerY, goalY, follow, followC, dt);
    spring(halfW, goalW, snapK, snapC, dt);
    spring(halfH, goalH, snapK, snapC, dt);
    spring(radius, goalR, snapK, 2 * snapW, dt);

    if (locked) {
      spring(turn, quarter * QUARTER, snapK, snapC, dt);
    } else {
      const speed = !reduce ? (Math.PI * 2) / 2 : 0;
      spinSpeed += (speed - spinSpeed) * (1 - Math.exp(-dt * 3));
      turn.v = spinSpeed;
      turn.x += spinSpeed * dt;
    }

    const squeeze = 1 - press.x * 0.14;
    const cos = Math.cos(turn.x);
    const sin = Math.sin(turn.x);
    const w = Math.max(0, halfW.x) * squeeze;
    const h = Math.max(0, halfH.x) * squeeze;
    const local = [[-w, -h], [w, -h], [w, h], [-w, h]];
    const r = Math.max(0, Math.min(radius.x, 12));
    const degrees = (turn.x * 180) / Math.PI;

    for (let i = 0; i < 4; i++) {
      const corner = cornerEls[i];
      const lx = local[i][0];
      const ly = local[i][1];
      const x = centerX.x + lx * cos - ly * sin;
      const y = centerY.x + lx * sin + ly * cos;
      corner.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0) rotate(' + (CORNER_ANGLES[i] + degrees).toFixed(2) + 'deg)';
      corner.style.width = '12px';
      corner.style.height = '12px';
      corner.style.borderWidth = '2px 0 0 2px';
      corner.style.borderTopLeftRadius = '0px';
    }

    const dotScale = 1 - press.x * 0.35;
    dotEl.style.transform = 'translate3d(' + pointer.x + 'px,' + pointer.y + 'px,0) translate(-50%,-50%) scale(' + dotScale.toFixed(3) + ')';
    dotEl.style.width = '4px';
    dotEl.style.height = '4px';

    root.style.opacity = Math.max(0, Math.min(1, presence.x)).toFixed(3);

    const resting = !pointer.inside && presence.x < 0.002 && Math.abs(presence.v) < 0.002;
    const spinning = pointer.inside && !locked && spinSpeed > 0.0001;
    const moving = Math.abs(centerX.v) + Math.abs(centerY.v) > 0.01 || Math.abs(goalX - centerX.x) + Math.abs(goalY - centerY.x) > 0.05 || locked;

    if (!resting && (spinning || moving || locked)) {
      raf = requestAnimationFrame(frame);
    } else {
      last = 0;
    }
  }

  function wake() {
    if (!raf) raf = requestAnimationFrame(frame);
  }

  window.addEventListener('pointermove', function(e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    if (!pointer.inside) {
      pointer.inside = true;
      updateCursorRule();
    }
    lockOn(findTarget(pointer.x, pointer.y, e.target));
    wake();
  }, { passive: true });

  window.addEventListener('pointerdown', function(e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    pointer.pressed = true;
    wake();
  }, { passive: true });

  window.addEventListener('pointerup', function() {
    pointer.pressed = false;
    wake();
  }, { passive: true });

  document.documentElement.addEventListener('pointerleave', function() {
    pointer.inside = false;
    pointer.pressed = false;
    lockOn(null);
    updateCursorRule();
    wake();
  });

  window.addEventListener('scroll', function() {
    if (!pointer.inside) return;
    lockOn(findTarget(pointer.x, pointer.y));
    wake();
  }, { passive: true, capture: true });
})();
`;
