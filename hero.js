{
  // One project, made of eight feature blocks, that comes apart into its editions.
  // Real 3D, worked out block by block and drawn on a canvas.
  const box = document.getElementById('project'), say = document.getElementById('say'), canvas = box.querySelector('canvas'), ctx = canvas.getContext('2d');
  const W = 560, H = 500, SIZE = 98, TILT = .56, C = Math.cos(TILT), T = Math.sin(TILT);
  const AMBER = [245, 158, 11], GREEN = [16, 185, 129], BLUE = [59, 130, 246];
  // from: the smallest edition that has the block (0 Lite, 1 Pro, 2 Full)
  const blocks = [[-1, -1, 1, 0], [1, -1, 1, 0], [-1, -1, -1, 0], [1, -1, -1, 1], [-1, 1, -1, 1], [1, 1, -1, 2], [-1, 1, 1, 2], [1, 1, 1, 2]]
    .map(([x, y, z, from], i) => ({ x, y, z, from, i, rgb: [AMBER, GREEN, BLUE][from] }));
  const editions = [{ name: 'Lite', level: 0, x: 432, y: 338 }, { name: 'Pro', level: 1, x: 128, y: 338 }, { name: 'Full', level: 2, x: 280, y: 118 }];
  for (const e of editions) e.count = blocks.filter((b) => b.from <= e.level).length;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  // turn: degrees; made: the blocks have landed; gap: space between them; apart: the editions have left; less: the left-out blocks are gone
  const at = { turn: 28, made: 1, gap: 0, apart: 0, less: 0, speed: 0 };
  const whole = { made: 1, gap: 0, apart: 0, less: 0 }, split = { made: 1, gap: 0, apart: 1, less: 1 };
  const clamp = (n) => Math.min(1, Math.max(0, n)), mix = (a, b, t) => a + (b - a) * t;
  let clock = 0;

  const cube = (cx, cy, s, b, rot, opts) => {
    const { solid, outline, push, lift } = opts, h = .42, sin = Math.sin(rot), cos = Math.cos(rot), d = .5 + at.gap + push;
    const spot = (x, y, z) => { const u = x * cos + z * sin, v = z * cos - x * sin; return [cx + s * u, cy - s * y * C + s * v * T]; };
    const mid = [b.x * d, b.y * d + lift, b.z * d], p = (i, j, k) => spot(mid[0] + i * h, mid[1] + j * h, mid[2] + k * h);
    const faces = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([nx, nz]) => ({ nx, nz, front: nz * cos - nx * sin, side: nx * cos + nz * sin })).filter((f) => f.front > .01)
      .map((f) => ({ pts: [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, j]) => p(f.nx || a, j, f.nz || a)), light: .58 + .2 * (f.side + 1) / 2 }));
    faces.push({ pts: [p(-1, 1, -1), p(1, 1, -1), p(1, 1, 1), p(-1, 1, 1)], light: 1 });
    const trace = (pts) => { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); };
    ctx.lineJoin = 'round';
    if (outline > .01) {
      ctx.globalAlpha = outline * .5; ctx.strokeStyle = '#9fb2d3'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 5]);
      for (const f of faces) { trace(f.pts); ctx.stroke(); }
      ctx.setLineDash([]);
    }
    if (solid > .01) {
      ctx.globalAlpha = solid; ctx.lineWidth = s * .06;
      for (const f of faces) {
        const [r, g, bl] = b.rgb.map((n) => Math.round(f.light === 1 ? n + (255 - n) * .22 : n * f.light));
        ctx.fillStyle = ctx.strokeStyle = `rgb(${r},${g},${bl})`; trace(f.pts); ctx.fill(); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  };

  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    const rot = at.turn * Math.PI / 180, sin = Math.sin(rot), cos = Math.cos(rot);
    const order = [...blocks].sort((a, b) => (a.y - b.y) * T + ((a.z - b.z) * cos - (a.x - b.x) * sin) * C);
    for (const e of editions) {
      if (at.apart < .002 && e.level < 2) continue;
      const s = mix(SIZE, 61, at.apart), x = mix(280, e.x, at.apart), y = mix(248, e.y, at.apart) + Math.sin(clock * 1.5 + e.level * 2) * 4 * at.apart;
      ctx.globalAlpha = .34; ctx.fillStyle = '#070b14';
      ctx.beginPath(); ctx.ellipse(x, y + s * 1.12, s * 1.45 * clamp(at.made * 1.4), s * .72 * clamp(at.made * 1.4), 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
      for (const b of order) {
        const gone = b.from > e.level ? at.less : 0, land = clamp(at.made * 2.4 - b.i * .2), fall = (1 - land) ** 3;
        cube(x, y, s, b, rot, { solid: clamp(land * 3) * (1 - gone), outline: 0, push: gone * .5, lift: fall * 3 - gone * .9 });
        if (gone) cube(x, y, s, b, rot, { solid: 0, outline: gone, push: 0, lift: 0 });
      }
      const seen = clamp(at.apart * 3 - 2);
      if (seen) {
        ctx.globalAlpha = seen; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
        ctx.font = '700 23px "Segoe UI Variable Text","Segoe UI",system-ui,sans-serif'; ctx.fillText(e.name, x, e.y + 122);
        ctx.fillStyle = '#c3cfe4'; ctx.font = '17px "Segoe UI Variable Text","Segoe UI",system-ui,sans-serif'; ctx.fillText(e.count + ' features', x, e.y + 145); ctx.globalAlpha = 1;
      }
    }
  };

  // Movements start from where things are now, so a press in the middle never jumps.
  const soft = (t) => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2, spring = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2, flat = (t) => t;
  let queue = [], now = null, last = 0, id = 0, open = false, shown = true;
  const move = (ms, to, ease = soft, then) => queue.push({ ms, to, ease, then });
  const frame = (time) => {
    id = requestAnimationFrame(frame);
    const gone = Math.min(time - last, 50); last = time; clock += gone / 1000;
    if (!now && queue.length) { now = queue.shift(); now.t = 0; now.start = { ...at }; }
    if (now) {
      now.t = Math.min(1, now.t + gone / now.ms);
      for (const k in now.to) at[k] = mix(now.start[k], now.to[k], now.ease(now.t));
      if (now.t === 1) { now.then?.(); now = null; }
    }
    at.turn += at.speed * gone / 1000;
    draw();
  };
  const run = () => { cancelAnimationFrame(id); id = 0; if (shown && !still.matches) { last = performance.now(); id = requestAnimationFrame(frame); } };
  const words = () => {
    say.textContent = open ? 'One project, three editions. Press to put it back' : 'Press the project to build its editions';
    canvas.setAttribute('aria-label', open ? 'Three editions: Full has eight features, Pro five and Lite three' : 'One project made of eight features');
  };
  const build = () => {
    move(260, { gap: .3, speed: 0 });
    move(240, { gap: 0 });
    move(850, { apart: 1, turn: at.turn + 118 }, spring);
    move(700, { less: 1, speed: 16 });
  };
  const join = () => {
    move(420, { less: 0, gap: 0, speed: 0 });
    move(700, { apart: 0, turn: at.turn - 90 });
    move(140, { gap: .14 });
    move(300, { gap: 0, speed: 20 }, spring);
  };
  const press = () => {
    open = !open; words(); queue = []; now = null;
    if (still.matches) { Object.assign(at, open ? split : whole, { turn: 28, speed: 0 }); draw(); } else { at.made = 1; open ? build() : join(); }
  };
  box.onclick = () => { say.setAttribute('aria-live', 'polite'); press(); };

  const fit = () => { const k = Math.min(3, (canvas.clientWidth || W) / W * devicePixelRatio); canvas.width = W * k; canvas.height = H * k; ctx.setTransform(k, 0, 0, k, 0, 0); draw(); };
  if (!still.matches) {
    // The blocks land one by one, then the project shows by itself once what a press does.
    at.made = 0; at.speed = 20;
    move(1500, { made: 1 }, flat);
    move(1500, {}, flat, () => { if (!open) { queue = []; open = true; words(); build(); } });
  }
  new ResizeObserver(fit).observe(canvas);
  // Nothing moves while it is out of sight, or when the device asks for less motion.
  new IntersectionObserver(([e]) => { shown = e.isIntersecting; run(); }).observe(box);
  still.onchange = () => { queue = []; now = null; Object.assign(at, open ? split : whole, { turn: 28, speed: still.matches ? 0 : 18 }); draw(); run(); };
}
