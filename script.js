// Why do mirrors reflect light? An interactive explorable.
// The board is a canvas. Everything on it is measured in "board units" (100 wide, 62.5 tall)
// and SCALE turns units into canvas pixels.
const byId = (id) => document.getElementById(id),
  canvas = byId("board"),
  ctx = canvas.getContext("2d"),
  WORLD_WIDTH = 100,
  WORLD_HEIGHT = 62.5,
  SCALE = 14,
  MIRROR_LENGTH = 10,
  LASER_Y = 31.25,
  DEG_TO_RAD = Math.PI / 180,
  FONT = '"EB Garamond",Georgia,serif';
// Challenge puzzles. Each wall is [x, y, width, height, isMirror]. A wall with isMirror set
// reflects light on its left face (the cyan ones).
const PUZZLES = [
  {
    title: "First bounce",
    hint: "One mirror and one target. The target is smaller than in the tutorial, so aim carefully.",
    mirrorCount: 1,
    target: [84, 9],
    radius: 2.4,
    walls: [],
  },
  {
    title: "Over the wall",
    hint: "The wall blocks the straight shot. Use two mirrors to reach the small target in the corner.",
    mirrorCount: 2,
    target: [90, 54],
    radius: 2.2,
    walls: [[40, 14, 4, 34]],
  },
  {
    title: "Bank shot",
    hint: "The target sits in a pocket that only opens to the right. The cyan mirror is bolted down but still reflects. Bounce off it to get inside.",
    mirrorCount: 1,
    target: [44, 50],
    radius: 2.2,
    walls: [
      [66, 6, 3, 44, 1],
      [30, 38, 28, 3],
      [30, 41, 3, 21],
    ],
  },
  {
    title: "Two gates",
    hint: "One gate is low and the next is high. Zigzag through both with three mirrors.",
    mirrorCount: 3,
    target: [92, 12],
    radius: 1.8,
    walls: [
      [28, 0, 4, 38],
      [60, 26, 4, 36.5],
    ],
  },
  {
    title: "The maze",
    hint: "Four mirrors, three walls and a tiny target. Plan the whole route before you place anything.",
    mirrorCount: 4,
    target: [92, 16],
    radius: 1.5,
    walls: [
      [25, 10, 4, 34],
      [50, 0, 4, 40],
      [75, 22, 4, 40],
    ],
  },
];
// The tutorial. Every step has an explanation, a task and a done() check that is run
// after each redraw.
const STEPS = [
  {
    title: "Switch on the laser",
    text: "Light travels in straight lines. A laser makes a thin, bright beam, so it is perfect for watching exactly where light goes. In this explorable the beam always starts at the laser and shoots to the right.",
    task: "Click the laser to switch it on.",
    afterText:
      "The beam goes perfectly straight until something gets in its way. A mirror is one of those things, so let's see what happens when the beam hits one.",
    mirrors: [],
    laserOn: 0,
    done: () => laserOn,
  },
  {
    title: "Light bounces off metal",
    text: "A mirror is a thin layer of shiny metal, usually silver or aluminum, behind a sheet of glass. Metal is full of tiny electrons that can move around freely.\nLight pushes and pulls on those electrons, so they shake back and forth. Shaking electrons give off new light, and that new light is the reflection.\nOnly the silver side of the mirror does this. The dark back just soaks up the light, like a wall.",
    task: "Drag the mirror into the beam. Watch the blue electrons shake where the light lands.",
    afterText:
      "The beam bounced! The electrons shake hardest right where the light lands, and the new light they give off is the beam you see leaving the mirror.",
    mirrors: [{ x: 40, y: 50, a: 150 }],
    laserOn: 1,
    electrons: 1,
    done: () => lightPath.hits.length > 0,
  },
  {
    title: "The normal",
    text: "Look at the dashed line. It sticks straight out of the mirror at the spot where the beam lands. It is called the normal, and scientists measure every angle from it, not from the mirror itself.\nThe blue arc is angle in: the angle between the incoming beam and the normal. The green arc is angle out: the angle between the normal and the beam leaving the mirror.",
    task: "Drag the dot on the ring to turn the mirror until angle in is 0°. You can also type 180 in the box below the board.",
    afterText:
      "Angle in is 0°, so the beam is travelling along the normal. It hits the mirror head-on and bounces straight back to the laser.",
    mirrors: [{ x: 45, y: LASER_Y, a: 150 }],
    laserOn: 1,
    showAngles: 1,
    done: () => angleIn(0) < 1.2,
  },
  {
    title: "Angle in, angle out",
    text: "Now turn the mirror away from head-on. The beam always leaves at the same angle it arrived, but on the other side of the normal. That rule is called the law of reflection.\nThe card in the corner shows both angles, so you can check.",
    task: "Turn the mirror until angle in is exactly 30°, then look at angle out.",
    afterText:
      "Angle in is 30° and angle out is 30°. They match every time, for every mirror: whatever angle the light arrives at, it leaves at the same one.",
    mirrors: [{ x: 45, y: LASER_Y, a: 170 }],
    laserOn: 1,
    showAngles: 1,
    done: () => Math.abs(angleIn(0) - 30) < 1.2,
  },
  {
    title: "Why do the angles match?",
    text: "Light always takes the quickest route. Here the beam must touch the mirror on its way from the laser to the flag. Different bounce points give different path lengths, and the card shows the length of each one.\nSlide the knob along the mirror and watch both the angles and the path length.",
    task: "Slide the knob until the path length is as small as it can get.",
    afterText:
      "The shortest path is the one where angle in equals angle out. Light is a wave that tries every path, but the waves from longer paths cancel each other out. Only the waves along the shortest path add up, so that is the path we see.",
    mirrors: [],
    laserOn: 1,
    shortestPath: 1,
    done: () => {
      const f = pathNumbers();
      return Math.abs(f[0] - f[1]) < 1.2;
    },
  },
  {
    title: "Bumpy surfaces",
    text: "A mirror is polished until its surface is incredibly smooth, so every tiny spot on it faces the same way and all the reflected light travels together.\nPaper is bumpy up close. Each tiny spot faces a different way, but each one still follows the law of reflection.",
    task: "Switch the surface to bumpy and watch the beam.",
    afterText:
      "The light flies off in many directions because every bump bounces it a different way. That scattering is why you can see a sheet of paper from any angle, and why paper does not show your reflection.",
    mirrors: [{ x: 45, y: LASER_Y, a: 150 }],
    laserOn: 1,
    showAngles: 1,
    bumpyOption: 1,
    done: () => bumpy,
  },
  {
    title: "Aiming",
    text: "Mirrors are great for aiming light. Turn a mirror by 1° and the reflected beam turns by 2°, because the angle changes on both sides of the normal. That means small turns make big swings.\nThe flag is a target. Move the mirror into the beam and turn it to hit the target.",
    task: "Make the beam hit the target.",
    afterText:
      "Nice shot! Because the beam swings twice as far as the mirror turns, tiny adjustments are all you need to fine-tune your aim.",
    mirrors: [{ x: 45, y: 52, a: 140 }],
    target: [80, 12],
    laserOn: 1,
    showAngles: 1,
    done: () => lightPath.hit,
  },
  {
    title: "Around a wall",
    text: "Walls stop light completely, and a mirror only works on its silver side. To get past a wall you can use two mirrors, like a periscope: the first mirror sends the beam up and over the wall, and the second sends it down to the target.",
    task: "Use both mirrors to hit the target.",
    afterText:
      "Two mirrors carried the beam around the wall. You can add as many mirrors as you like to steer light anywhere, and that is all you need for the puzzles ahead.",
    mirrors: [
      { x: 20, y: 56, a: 90 },
      { x: 60, y: 56, a: 90 },
    ],
    walls: [[40, 16, 4, 30]],
    target: [88, 50],
    laserOn: 1,
    done: () => lightPath.hit,
  },
];
// State of the app.
let mode,
  stepIndex = 0,
  puzzleIndex = 0,
  mirrors = [],
  walls = [],
  target = null,
  targetRadius = 3.2,
  laserOn = 1,
  taskDone = 0,
  lightPath = { pts: [], hits: [], hit: 0 },
  selected = null,
  drag = null,
  rotating = 0,
  bumpy = 0,
  mirrorCount = 3,
  challengeHash = "",
  hashTimer = 0;
const solved = {},
  bouncePoint = { x: 36, y: 50 };
const mirrorNormal = (m) => [Math.cos(m.a * DEG_TO_RAD), -Math.sin(m.a * DEG_TO_RAD)];
const mirrorEnds = (m) => {
  const n = mirrorNormal(m),
    x = (-n[1] * MIRROR_LENGTH) / 2,
    y = (n[0] * MIRROR_LENGTH) / 2;
  return [[m.x - x, m.y - y], [m.x + x, m.y + y], n];
};
const drawLine = (a, b, x, y) => {
  ctx.beginPath();
  ctx.moveTo(a * SCALE, b * SCALE);
  ctx.lineTo(x * SCALE, y * SCALE);
  ctx.stroke();
};
const ringPoint = (a, r, m) => [
  (m.x + r * Math.cos(a * DEG_TO_RAD)) * SCALE,
  (m.y - r * Math.sin(a * DEG_TO_RAD)) * SCALE,
];
const toBoard = (e) => {
  const r = canvas.getBoundingClientRect();
  return [
    ((e.clientX - r.left) / r.width) * WORLD_WIDTH,
    ((e.clientY - r.top) / r.height) * WORLD_HEIGHT,
  ];
};
const distanceToMirror = (x, y, m) => {
  const [p, q] = mirrorEnds(m),
    ex = q[0] - p[0],
    ey = q[1] - p[1],
    t = Math.max(0, Math.min(1, ((x - p[0]) * ex + (y - p[1]) * ey) / (ex * ex + ey * ey)));
  return Math.hypot(x - p[0] - t * ex, y - p[1] - t * ey);
};
const trayMirrors = (n) => Array.from({ length: n }, (_, i) => ({ x: 12 + 14 * i, y: 58, a: 90 }));
const isEditing = () => mode == "sandbox" || mode == "maker";
const isShortestPathStep = () => mode == "tutorial" && STEPS[stepIndex].shortestPath;
const pathNumbers = () => {
  const x = bouncePoint.x;
  return [
    Math.atan2(x - 26, 28) / DEG_TO_RAD,
    Math.atan2(76 - x, 22) / DEG_TO_RAD,
    Math.hypot(x - 26, 28) + Math.hypot(76 - x, 22),
  ];
};
const angleBetween = (d, n, s) =>
  Math.acos(Math.max(-1, Math.min(1, s * (d[0] * n[0] + d[1] * n[1])))) / DEG_TO_RAD;
const angleIn = (i) => {
  const h = lightPath.hits.find((h) => h.i == i);
  return h ? angleBetween(h.di, h.ns, -1) : 99;
};
const toBase36 = (n, l) => Math.round(n).toString(36).padStart(l, "0");
// Challenge links: the level is packed into the url hash as base 36 numbers.
// "play-" + mirror count + target + 8 digits for every wall.
const encodeLevel = () =>
  "play-" +
  toBase36(mirrors.length, 1) +
  toBase36(target.x, 2) +
  toBase36(target.y, 2) +
  walls
    .map((b) => toBase36(b.x, 2) + toBase36(b.y, 2) + toBase36(b.w, 2) + toBase36(b.h, 2))
    .join("");
// Turn a link or code back into a level. Returns null if it is not valid.
function decodeLevel(s) {
  s = s.replace(/^.*play-/, "");
  if (s.length < 5 || (s.length - 5) % 8) return null;
  const n = (i, l) => parseInt(s.substr(i, l), 36),
    o = { mirrorCount: n(0, 1), target: [n(1, 2), n(3, 2)], radius: 2.4, walls: [] };
  for (let i = 5; i < s.length; i += 8)
    o.walls.push([n(i, 2), n(i + 2, 2), n(i + 4, 2), n(i + 6, 2)]);
  return o.mirrorCount > 0 &&
    o.mirrorCount < 7 &&
    [...o.target, ...o.walls.flat()].every((v) => v >= 0 && v <= 100)
    ? o
    : null;
}
const setText = (h, p) => {
  byId("stepTitle").textContent = h;
  byId("stepText").innerHTML = p
    .split("\n")
    .map((t) => "<p>" + t + "</p>")
    .join("");
};
// Reset the board for a new step, puzzle or sandbox.
function loadScene(m, b, t, o, r) {
  mirrors = m;
  walls = b.map((a) => ({ x: a[0], y: a[1], w: a[2], h: a[3], f: a[4] }));
  target = t ? { x: t[0], y: t[1] } : null;
  targetRadius = r || 3.2;
  laserOn = o;
  selected = null;
  bumpy = 0;
  taskDone = 0;
  byId("bumpyBox").checked = false;
}

// Follow the laser from its lens. When the beam hits the silver side of a mirror it bounces,
// otherwise it stops. Also checks if the beam passes through the target.
function traceBeam() {
  if (!laserOn) return { pts: [], hits: [], hit: 0 };
  const S = [];
  mirrors.forEach((m, i) => {
    const [p, q, n] = mirrorEnds(m);
    S.push({ p, q, n, i, k: "m" });
  });
  walls.forEach((b) =>
    [
      [b.x, b.y, b.x, b.y + b.h, 1],
      [b.x + b.w, b.y, b.x + b.w, b.y + b.h],
      [b.x, b.y, b.x + b.w, b.y],
      [b.x, b.y + b.h, b.x + b.w, b.y + b.h],
    ].forEach((g) =>
      S.push({ p: [g[0], g[1]], q: [g[2], g[3]], n: [-1, 0], i: -1, k: b.f && g[4] ? "m" : "x" }),
    ),
  );
  [
    [0, 0, WORLD_WIDTH, 0],
    [0, WORLD_HEIGHT, WORLD_WIDTH, WORLD_HEIGHT],
    [0, 0, 0, WORLD_HEIGHT],
    [WORLD_WIDTH, 0, WORLD_WIDTH, WORLD_HEIGHT],
  ].forEach((g) => S.push({ p: [g[0], g[1]], q: [g[2], g[3]], k: "x" }));
  let p = [8.5, LASER_Y],
    d = [1, 0],
    pts = [p],
    hits = [],
    hit = 0;
  for (let n = 0; n < 24; n++) {
    let b = null;
    for (const s of S) {
      const ex = s.q[0] - s.p[0],
        ey = s.q[1] - s.p[1],
        den = d[0] * ey - d[1] * ex;
      if (Math.abs(den) < 1e-9) continue;
      const wx = s.p[0] - p[0],
        wy = s.p[1] - p[1],
        t = (wx * ey - wy * ex) / den,
        u = (wx * d[1] - wy * d[0]) / den;
      if (t > 1e-4 && u >= 0 && u <= 1 && (!b || t < b.t)) b = { t, s };
    }
    if (!b) break;
    let t = b.t;
    if (target) {
      const ox = p[0] - target.x,
        oy = p[1] - target.y,
        bb = ox * d[0] + oy * d[1],
        ds = bb * bb - (ox * ox + oy * oy - targetRadius * targetRadius);
      if (ds >= 0) {
        const t1 = -bb - Math.sqrt(ds);
        if (t1 > 1e-4 && t1 < t) {
          t = t1;
          hit = 1;
        }
      }
    }
    const q = [p[0] + d[0] * t, p[1] + d[1] * t];
    pts.push(q);
    if (hit) break;
    const s = b.s,
      dt = s.k == "m" ? d[0] * s.n[0] + d[1] * s.n[1] : 1;
    if (dt < 0) {
      // Law of reflection: new direction = d - 2 (d . n) n
      const o = [d[0] - 2 * dt * s.n[0], d[1] - 2 * dt * s.n[1]];
      hits.push({ i: s.i, p: q, ns: s.n, di: d, dr: o });
      if (bumpy) break;
      d = o;
      p = q;
    } else break;
  }
  return { pts, hits, hit };
}

function drawTarget(x, y, r, hit, s) {
  x *= SCALE;
  y *= SCALE;
  if (hit) {
    ctx.fillStyle = "rgba(46,125,50,.16)";
    ctx.beginPath();
    ctx.arc(x, y, r * SCALE * 2, 0, 7);
    ctx.fill();
  }
  [
    [1, "#e8bcbc"],
    [0.68, "#fffdf2"],
    [0.36, hit ? "#2e7d32" : "#4d0a0a"],
  ].forEach(([f, col]) => {
    ctx.beginPath();
    ctx.arc(x, y, r * SCALE * f, 0, 7);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#2e3556";
    ctx.stroke();
  });
  if (s) {
    ctx.strokeStyle = "#ffbf3f";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y, r * SCALE + 9, 0, 7);
    ctx.stroke();
  }
}
// The beam is a few layers of red for the glow, plus a bright spot at every bounce.
function drawBeam(P) {
  ctx.lineCap = ctx.lineJoin = "round";
  [
    [24, "rgba(255,40,80,.07)"],
    [14, "rgba(255,40,80,.13)"],
    [8, "rgba(240,20,60,.28)"],
    [4.6, "#f21c4a"],
    [1.8, "#ff8aa1"],
  ].forEach(([w, col]) => {
    ctx.lineWidth = w;
    ctx.strokeStyle = col;
    ctx.beginPath();
    P.forEach((q, i) => ctx[i ? "lineTo" : "moveTo"](q[0] * SCALE, q[1] * SCALE));
    ctx.stroke();
  });
  ctx.lineCap = "butt";
  P.slice(1).forEach((q) => {
    const x = q[0] * SCALE,
      y = q[1] * SCALE,
      g = ctx.createRadialGradient(x, y, 0, x, y, 2.2 * SCALE);
    g.addColorStop(0, "rgba(255,255,255,.95)");
    g.addColorStop(0.25, "rgba(255,60,95,.5)");
    g.addColorStop(1, "rgba(255,60,95,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 2.2 * SCALE, 0, 7);
    ctx.fill();
  });
}
// The laser lens. Also the light source in the shortest path demo.
function drawLens(x, y, o) {
  let g = ctx.createRadialGradient(x, y, 1, x, y, 2.8 * SCALE);
  g.addColorStop(0, "#3a4272");
  g.addColorStop(1, "#171b36");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, 2.7 * SCALE, 0, 7);
  ctx.fill();
  ctx.strokeStyle = "#6a73a3";
  ctx.lineWidth = 3;
  ctx.stroke();
  g = ctx.createRadialGradient(x - 6, y - 6, 2, x, y, 1.9 * SCALE);
  g.addColorStop(0, o ? "#fff" : "#b58c96");
  g.addColorStop(0.35, o ? "#ff3358" : "#6b2a38");
  g.addColorStop(1, o ? "#b0102c" : "#3d1520");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, 1.9 * SCALE, 0, 7);
  ctx.fill();
  ctx.strokeStyle = "#10142a";
  ctx.lineWidth = 2.5;
  ctx.stroke();
}
// Mirrors are drawn rotated so the silver front faces the way the mirror points.
function drawMirror(m, len, s) {
  const h = (len * SCALE) / 2,
    t = 0.95 * SCALE;
  ctx.save();
  ctx.translate(m.x * SCALE, m.y * SCALE);
  ctx.rotate(Math.PI / 2 - m.a * DEG_TO_RAD);
  if (s) {
    ctx.shadowColor = "rgba(255,191,63,.95)";
    ctx.shadowBlur = 24;
  }
  ctx.fillStyle = "#232846";
  ctx.beginPath();
  ctx.roundRect(-h, -t, 2 * h, 2 * t, t * 0.7);
  ctx.fill();
  ctx.shadowBlur = 0;
  const g = ctx.createLinearGradient(0, -t, 0, 0);
  g.addColorStop(0, "#fff");
  g.addColorStop(0.5, "#cfd8ea");
  g.addColorStop(1, "#98a5c2");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(-h + 2, -t + 2, 2 * h - 4, t - 2, [t * 0.6, t * 0.6, 0, 0]);
  ctx.fill();
  ctx.strokeStyle = "#2e3556";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-h, -t, 2 * h, 2 * t, t * 0.7);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,.9)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-h * 0.8, -t * 0.62);
  ctx.lineTo(h * 0.3, -t * 0.62);
  ctx.stroke();
  ctx.restore();
}
// Small card in the corner that shows the numbers.
function drawCard(rows, w = 19) {
  const x = 1.5 * SCALE,
    y = 1.5 * SCALE,
    h = (rows.length * 2.9 + 0.9) * SCALE;
  ctx.fillStyle = "rgba(255,253,242,.94)";
  ctx.strokeStyle = "#505878";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w * SCALE, h, 12);
  ctx.fill();
  ctx.stroke();
  ctx.font = "500 25px " + FONT;
  ctx.textAlign = "left";
  rows.forEach(([col, t], i) => {
    const cy = y + (1.9 + i * 2.9) * SCALE;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(x + 1.7 * SCALE, cy, 7, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#1a1a1a";
    ctx.fillText(t, x + 3.2 * SCALE, cy + 8);
  });
}
// Dashed normal line plus the blue (angle in) and green (angle out) wedges.
function drawAngleArcs(h) {
  const [x, y] = h.p,
    A = Math.atan2(h.ns[1], h.ns[0]);
  [
    [Math.atan2(-h.di[1], -h.di[0]), "28,28,154", "#1c1c9a"],
    [Math.atan2(h.dr[1], h.dr[0]), "10,74,15", "#0a4a0f"],
  ].forEach(([a, rgb, col]) => {
    let f = a - A;
    f = Math.atan2(Math.sin(f), Math.cos(f));
    ctx.beginPath();
    ctx.moveTo(x * SCALE, y * SCALE);
    ctx.arc(x * SCALE, y * SCALE, 4.6 * SCALE, A, A + f, f < 0);
    ctx.closePath();
    ctx.fillStyle = "rgba(" + rgb + ",.14)";
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x * SCALE, y * SCALE, 4.6 * SCALE, A, A + f, f < 0);
    ctx.stroke();
  });
  ctx.setLineDash([9, 8]);
  ctx.strokeStyle = "#505878";
  ctx.lineWidth = 2.5;
  drawLine(x - h.ns[0] * 2.5, y - h.ns[1] * 2.5, x + h.ns[0] * 10, y + h.ns[1] * 10);
  ctx.setLineDash([]);
}
// Bumpy surface: every little bump has its own normal, so the light fans out.
function drawScatter(h) {
  const [x, y] = h.p,
    [nx, ny] = h.ns,
    [dx, dy] = h.di;
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(225,29,72,.7)";
  [-34, 22, -12, 36, -24, 5, 15, -38, 28, -4].forEach((j) => {
    const a = j * DEG_TO_RAD,
      cs = Math.cos(a),
      sn = Math.sin(a),
      mx = nx * cs - ny * sn,
      my = nx * sn + ny * cs,
      dt = dx * mx + dy * my,
      ox = dx - 2 * dt * mx,
      oy = dy - 2 * dt * my;
    if (ox * nx + oy * ny > 0.05) drawLine(x, y, x + ox * 16, y + oy * 16);
  });
}
// Demo for "why are the angles equal?": the beam goes laser, bounce point, flag.
function drawShortestPath() {
  const [a1, a2, len] = pathNumbers(),
    sol = Math.abs(a1 - a2) < 1.2,
    A = [26, 22],
    Q = [76, 28],
    P = [bouncePoint.x, 50],
    u = (p, q) => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    };
  drawBeam([A, P, Q]);
  drawMirror({ x: 50, y: 50, a: 90 }, 72, 0);
  drawLens(A[0] * SCALE, A[1] * SCALE, 1);
  drawTarget(Q[0], Q[1], 2.4, sol, 0);
  drawAngleArcs({ p: P, ns: [0, -1], di: u(A, P), dr: u(P, Q) });
  const x = P[0] * SCALE,
    y = P[1] * SCALE;
  ctx.fillStyle = "#2e3556";
  ctx.beginPath();
  ctx.arc(x, y, 14, 0, 7);
  ctx.fill();
  ctx.strokeStyle = "#fffdf2";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = "#fffdf2";
  ctx.beginPath();
  ctx.arc(x, y, 4.5, 0, 7);
  ctx.fill();
  drawCard(
    [
      ["#1c1c9a", "angle in " + a1.toFixed(0) + "°"],
      ["#0a4a0f", "angle out " + a2.toFixed(0) + "°"],
      ["#2e3556", "path " + len.toFixed(1) + (sol ? "  ✓ shortest" : "  (shortest 70.7)")],
    ],
    24,
  );
}

// Redraw everything. ts is the time in ms, it is only used to animate the electrons.
function draw(ts = 0) {
  let g;
  lightPath = isShortestPathStep() ? { pts: [], hits: [], hit: 0 } : traceBeam();
  ctx.clearRect(0, 0, 1400, 875);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, 1400, 875, 18);
  ctx.clip();
  g = ctx.createLinearGradient(0, 0, 0, 875);
  g.addColorStop(0, "#fffdf2");
  g.addColorStop(1, "#f6efdc");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1400, 875);
  ctx.strokeStyle = "rgba(46,53,86,.07)";
  ctx.lineWidth = 1.5;
  for (let i = 10; i < WORLD_WIDTH; i += 10) drawLine(i, 0, i, WORLD_HEIGHT);
  for (let i = 10; i < WORLD_HEIGHT; i += 10) drawLine(0, i, WORLD_WIDTH, i);
  if (isShortestPathStep()) drawShortestPath();
  else {
    const calm = mode == "tutorial" && STEPS[stepIndex].electrons;
    walls.forEach((b, i) => {
      const x = b.x * SCALE,
        y = b.y * SCALE,
        w = b.w * SCALE,
        h = b.h * SCALE,
        s = selected && selected.k == "w" && selected.i == i;
      ctx.save();
      ctx.shadowColor = "rgba(46,53,86,.28)";
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 5;
      g = ctx.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, "#86444c");
      g.addColorStop(1, "#4d1b25");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 7);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 7);
      ctx.clip();
      ctx.strokeStyle = "rgba(255,255,255,.13)";
      ctx.lineWidth = 3;
      for (let k = -h; k < w; k += 16) {
        ctx.beginPath();
        ctx.moveTo(x + k, y + h);
        ctx.lineTo(x + k + h, y);
        ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = s ? "#ffbf3f" : "#35101a";
      ctx.lineWidth = s ? 5 : 2.5;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 7);
      ctx.stroke();
      if (b.f) {
        g = ctx.createLinearGradient(x - 3, 0, x + SCALE * 0.9, 0);
        g.addColorStop(0, "#d6fcff");
        g.addColorStop(1, "#2aa3ab");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.roundRect(x - 3, y + 4, SCALE * 0.9, h - 8, 5);
        ctx.fill();
      }
    });
    if (target)
      drawTarget(target.x, target.y, targetRadius, lightPath.hit, selected && selected.k == "t");
    if (laserOn && lightPath.pts.length > 1) drawBeam(lightPath.pts);
    {
      const y = (LASER_Y - 3.6) * SCALE,
        lx = 8.5 * SCALE;
      g = ctx.createLinearGradient(0, y, 0, y + 7.2 * SCALE);
      g.addColorStop(0, "#6a73a3");
      g.addColorStop(0.2, "#3a4272");
      g.addColorStop(0.65, "#262c52");
      g.addColorStop(1, "#171b36");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(-30, y, lx + 30, 7.2 * SCALE, 16);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.13)";
      ctx.lineWidth = 3;
      [2.6, 4].forEach((u) => drawLine(u, LASER_Y - 3.4, u, LASER_Y + 3.4));
      ctx.fillStyle = "rgba(255,255,255,.22)";
      ctx.fillRect(0, y + 9, lx - 3.4 * SCALE, 5);
      ctx.fillStyle = laserOn ? "#4dff88" : "#7a2230";
      ctx.beginPath();
      ctx.arc(5.6 * SCALE, y + 1.4 * SCALE, 5, 0, 7);
      ctx.fill();
      drawLens(lx, LASER_Y * SCALE, laserOn);
      if (!laserOn) {
        ctx.fillStyle = "#5b6178";
        ctx.font = "italic 24px " + FONT;
        ctx.textAlign = "left";
        ctx.fillText("click to switch on", 14, (LASER_Y + 5.4) * SCALE);
      }
    }
    mirrors.forEach((m, i) =>
      drawMirror(m, MIRROR_LENGTH, !calm && selected && selected.k == "m" && selected.i == i),
    );
    if (calm)
      lightPath.hits.forEach((h) => {
        if (h.i < 0) return;
        const m = mirrors[h.i],
          n = h.ns,
          tx = -n[1],
          ty = n[0];
        for (let k = -4; k <= 4; k++) {
          const px = m.x + tx * k * 1.1,
            py = m.y + ty * k * 1.1,
            d2 = (px - h.p[0]) ** 2 + (py - h.p[1]) ** 2,
            o = 0.5 + Math.sin(ts / 80 + k * 1.1) * (0.06 + 0.4 * Math.exp(-d2 / 8)),
            x = (px + n[0] * o) * SCALE,
            y = (py + n[1] * o) * SCALE;
          ctx.fillStyle = "#1c1c9a";
          ctx.beginPath();
          ctx.arc(x, y, 6, 0, 7);
          ctx.fill();
          ctx.fillStyle = "#fffdf2";
          ctx.fillRect(x - 3, y - 1, 6, 2);
        }
      });
    if (!calm && selected && selected.k == "m" && mirrors[selected.i]) {
      const m = mirrors[selected.i],
        cx = m.x * SCALE,
        cy = m.y * SCALE,
        h = lightPath.hits.find((h) => h.i == selected.i);
      if (h && !bumpy) drawAngleArcs(h);
      ctx.strokeStyle = "rgba(46,53,86,.3)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 7.5 * SCALE, 0, 7);
      ctx.stroke();
      [0, 90, 180, 270].forEach((a) => {
        const p1 = ringPoint(a, 6.8, m),
          p2 = ringPoint(a, 8.2, m);
        ctx.strokeStyle = "rgba(46,53,86,.5)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.stroke();
      });
      const hp = ringPoint(m.a, 7.5, m);
      ctx.fillStyle = "#2e3556";
      ctx.beginPath();
      ctx.arc(hp[0], hp[1], 13, 0, 7);
      ctx.fill();
      ctx.strokeStyle = "#fffdf2";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = "#fffdf2";
      ctx.beginPath();
      ctx.arc(hp[0], hp[1], 4, 0, 7);
      ctx.fill();
      const rows = [["#2e3556", "mirror faces " + (Math.round(m.a) % 360) + "°"]];
      if (h && !bumpy)
        rows.unshift(
          ["#1c1c9a", "angle in " + +angleBetween(h.di, h.ns, -1).toFixed(1) + "°"],
          ["#0a4a0f", "angle out " + +angleBetween(h.dr, h.ns, 1).toFixed(1) + "°"],
        );
      else if (!h) rows.push(["#9aa0b8", "not in the beam"]);
      drawCard(rows);
    }
    if (bumpy && lightPath.hits.length) drawScatter(lightPath.hits[lightPath.hits.length - 1]);
  }
  ctx.restore();
  ctx.strokeStyle = "#505878";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(2.5, 2.5, 1395, 870, 18);
  ctx.stroke();
  const w = mode == "tutorial" ? STEPS[stepIndex].done() : lightPath.hit;
  taskDone = mode == "tutorial" ? taskDone || !!w : !!w;
  if (mode == "puzzle" && puzzleIndex >= 0 && taskDone && !solved[puzzleIndex]) {
    solved[puzzleIndex] = 1;
    buildPuzzleTabs();
  }
  updateStatus();
}
// Update the text under the board and the buttons for the current mode.
function updateStatus() {
  const k = byId("taskLine");
  byId("progress").textContent = "";
  if (mode == "tutorial") {
    k.textContent = taskDone ? "✓ " + STEPS[stepIndex].afterText : STEPS[stepIndex].task;
    byId("progress").textContent = "Step " + (stepIndex + 1) + " of " + STEPS.length;
  } else if (mode == "puzzle")
    k.textContent = taskDone
      ? "✓ Solved! The beam reached the target."
      : "Drag the mirrors out of the tray at the bottom, then tilt them. Mirrors: " +
        mirrors.length +
        ".";
  else if (mode == "maker") {
    k.textContent = taskDone
      ? "✓ You solved it, so a friend can too."
      : "Solve your own puzzle to unlock the link.";
    byId("codeBox").hidden = !taskDone;
    if (taskDone) {
      const e = encodeLevel();
      byId("codeText").value = e;
      if (e != challengeHash) {
        clearTimeout(hashTimer);
        hashTimer = setTimeout(() => {
          challengeHash = e;
          location.hash = e;
        }, 500);
      }
    } else if (challengeHash) {
      challengeHash = "";
      location.hash = "";
    }
  } else
    k.textContent = laserOn
      ? "Select a mirror to tilt it. Click the laser to switch it off."
      : "Click the laser to switch it on.";
  k.className = "task" + (taskDone ? " ok" : "");
  byId("nextBtn").disabled = mode == "tutorial" && !taskDone;
  if (mode == "puzzle")
    byId("nextBtn").hidden = !(taskDone && puzzleIndex >= 0 && puzzleIndex < PUZZLES.length - 1);
}
function syncControls(k) {
  const m = selected && selected.k == "m" && mirrors[selected.i];
  byId("angleInput").disabled = byId("angleSlider").disabled = !m;
  if (m) {
    const a = Math.round(m.a) % 360;
    if (!k) byId("angleInput").value = a;
    byId("angleSlider").value = a;
  } else {
    byId("angleInput").value = "";
    byId("angleSlider").value = 0;
  }
}
function setMirrorAngle(v) {
  const m = selected && selected.k == "m" && mirrors[selected.i];
  if (!m) return;
  m.a = ((v % 360) + 360) % 360;
  syncControls(1);
  draw();
}
function updateLayout() {
  const h = mode == "menu",
    t = mode == "tutorial",
    ch = mode == "puzzle";
  byId("menu").hidden = !h;
  byId("textBlock").hidden = h;
  canvas.hidden = byId("taskLine").hidden = byId("navBar").hidden = h;
  byId("controls").hidden =
    h || (t && (!STEPS[stepIndex].mirrors.length || STEPS[stepIndex].electrons));
  byId("puzzleTabs").hidden = !(ch && puzzleIndex >= 0);
  byId("editTools").hidden = !isEditing();
  byId("addMirrorBtn").hidden = mode == "maker";
  byId("makerPanel").hidden = mode != "maker";
  byId("bumpyLabel").hidden = !(t && STEPS[stepIndex].bumpyOption);
  byId("backBtn").hidden = !t || stepIndex == 0;
  byId("nextBtn").hidden = !t;
  byId("nextBtn").textContent = t
    ? stepIndex == STEPS.length - 1
      ? "Finish →"
      : "Continue →"
    : "Next puzzle →";
  syncControls();
}
function buildPuzzleTabs() {
  const t = byId("puzzleTabs");
  t.innerHTML = "";
  PUZZLES.forEach((p, i) => {
    const b = document.createElement("button");
    b.textContent = i + 1 + ". " + p.title + (solved[i] ? " ✓" : "");
    b.className = i == puzzleIndex ? "on" : "";
    b.onclick = () => showPuzzle(i);
    t.append(b);
  });
}
function showMenu() {
  mode = "menu";
  byId("codeMessage").textContent = "";
  updateLayout();
}
function showStep(i) {
  mode = "tutorial";
  stepIndex = i;
  bouncePoint.x = 36;
  const s = STEPS[i];
  loadScene(
    s.mirrors.map((m) => ({ ...m })),
    s.walls || [],
    s.target,
    s.laserOn,
  );
  if (s.showAngles && s.mirrors.length) selected = { k: "m", i: 0 };
  setText(s.title, s.text);
  updateLayout();
  draw();
}
function showPuzzle(i, o) {
  mode = "puzzle";
  puzzleIndex = i;
  o = o || PUZZLES[i];
  loadScene(trayMirrors(o.mirrorCount), o.walls, o.target, 1, o.radius);
  setText(
    o.title || "A friend's challenge",
    o.hint ||
      "Reflect the beam onto the target. You have " +
        o.mirrorCount +
        " mirror" +
        (o.mirrorCount > 1 ? "s" : "") +
        ". The target is small, so aim carefully.",
  );
  updateLayout();
  buildPuzzleTabs();
  draw();
}
function showSandbox() {
  mode = "sandbox";
  loadScene([{ x: 40, y: LASER_Y, a: 150 }], [], null, 1);
  selected = { k: "m", i: 0 };
  setText(
    "Sandbox",
    "Add as many mirrors and walls as you like. Drag things around, tilt the mirrors, and see what happens.",
  );
  updateLayout();
  draw();
}
function showMaker() {
  mode = "maker";
  mirrorCount = 3;
  byId("mirrorCountInput").value = 3;
  loadScene(trayMirrors(3), [], [85, 14], 1, 2.4);
  setText(
    "Make a challenge",
    "Drag the target and add walls, then solve your own puzzle. Solving it unlocks a link you can send to a friend.",
  );
  updateLayout();
  draw();
}
function loadFromHash() {
  const h = location.hash.slice(1);
  if (h.indexOf("play-") == 0) {
    const o = decodeLevel(h);
    if (o) {
      showPuzzle(-1, o);
      return 1;
    }
  }
  return 0;
}

// Turn the selected mirror so it points at the pointer.
function aimMirror(x, y) {
  const m = mirrors[selected.i];
  m.a = Math.round((Math.atan2(-(y - m.y), x - m.x) / DEG_TO_RAD + 360) % 360);
  syncControls();
  draw();
}
// Mouse and touch: pick up mirrors, walls and the target, or grab the ring dot to turn a mirror.
canvas.onpointerdown = (e) => {
  const [x, y] = toBoard(e),
    m = selected && selected.k == "m" && mirrors[selected.i];
  if (isShortestPathStep()) {
    if (Math.hypot(x - bouncePoint.x, y - 50) < 5) {
      drag = { o: bouncePoint, dx: bouncePoint.x - x, dy: 0 };
      canvas.setPointerCapture(e.pointerId);
    }
    return;
  }
  if (x < 10 && Math.abs(y - LASER_Y) < 5) {
    laserOn = !laserOn;
    draw();
    return;
  }
  if (m && !(mode == "tutorial" && STEPS[stepIndex].electrons)) {
    const r = Math.hypot(x - m.x, y - m.y);
    if (r > 5.5 && r < 9.5) {
      rotating = 1;
      canvas.setPointerCapture(e.pointerId);
      aimMirror(x, y);
      return;
    }
  }
  let b = null,
    bd = 3,
    o = null;
  mirrors.forEach((q, i) => {
    const v = distanceToMirror(x, y, q);
    if (v < bd) {
      bd = v;
      b = { k: "m", i };
      o = q;
    }
  });
  if (!b && isEditing()) {
    walls.forEach((w, i) => {
      if (x > w.x - 1 && x < w.x + w.w + 1 && y > w.y - 1 && y < w.y + w.h + 1) {
        b = { k: "w", i };
        o = w;
      }
    });
    if (mode == "maker" && Math.hypot(x - target.x, y - target.y) < targetRadius + 1) {
      b = { k: "t" };
      o = target;
    }
  }
  if (b) {
    selected = b;
    drag = { o, dx: o.x - x, dy: o.y - y };
    canvas.setPointerCapture(e.pointerId);
  } else {
    drag = null;
    if (mode != "tutorial") selected = null;
  }
  syncControls();
  draw();
};
canvas.onpointermove = (e) => {
  const [x, y] = toBoard(e);
  if (rotating) aimMirror(x, y);
  else if (drag) {
    const o = drag.o;
    o.x = Math.max(0, Math.min(WORLD_WIDTH - (o.w || 0), x + drag.dx));
    o.y = Math.max(0, Math.min(WORLD_HEIGHT - (o.h || 0), y + drag.dy));
    if (o === bouncePoint) {
      o.y = 50;
      o.x = Math.max(16, Math.min(84, o.x));
    }
    draw();
  }
};
canvas.onpointerup = canvas.onpointercancel = () => {
  rotating = 0;
  drag = null;
};
// Arrow keys turn the selected mirror (hold shift for bigger steps).
document.onkeydown = (e) => {
  if (document.activeElement.tagName == "INPUT") return;
  const m = selected && selected.k == "m" && mirrors[selected.i];
  if (!m) return;
  const s = e.shiftKey ? 15 : 1;
  if (e.key == "ArrowLeft") setMirrorAngle(m.a + s);
  if (e.key == "ArrowRight") setMirrorAngle(m.a - s);
};
byId("angleInput").oninput = (e) => {
  const v = parseFloat(e.target.value);
  if (!isNaN(v)) setMirrorAngle(v);
};
byId("angleSlider").oninput = (e) => setMirrorAngle(+e.target.value);
byId("bumpyBox").onchange = (e) => {
  bumpy = e.target.checked;
  draw();
};
byId("addMirrorBtn").onclick = () => {
  mirrors.push({ x: 50, y: 46, a: 90 });
  selected = { k: "m", i: mirrors.length - 1 };
  syncControls();
  draw();
};
byId("addWallBtn").onclick = () => {
  walls.push({ x: 60, y: 20, w: 4, h: 20 });
  selected = { k: "w", i: walls.length - 1 };
  syncControls();
  draw();
};
byId("turnWallBtn").onclick = () => {
  const w = selected && selected.k == "w" && walls[selected.i];
  if (w) {
    [w.w, w.h] = [w.h, w.w];
    draw();
  }
};
byId("deleteBtn").onclick = () => {
  if (!selected || selected.k == "t" || (selected.k == "m" && mode == "maker")) return;
  (selected.k == "m" ? mirrors : walls).splice(selected.i, 1);
  selected = null;
  syncControls();
  draw();
};
byId("mirrorCountInput").oninput = (e) => {
  mirrorCount = Math.max(1, Math.min(6, +e.target.value || 1));
  while (mirrors.length < mirrorCount) mirrors.push({ x: 12 + 14 * mirrors.length, y: 58, a: 90 });
  mirrors.length = mirrorCount;
  selected = null;
  syncControls();
  draw();
};
byId("copyBtn").onclick = () => {
  const t = byId("codeText");
  t.select();
  try {
    navigator.clipboard.writeText(t.value);
  } catch (e) {}
  try {
    document.execCommand("copy");
  } catch (e) {}
  byId("copyBtn").textContent = "Copied!";
};
byId("backBtn").onclick = () => showStep(stepIndex - 1);
byId("nextBtn").onclick = () =>
  mode == "tutorial"
    ? stepIndex < STEPS.length - 1
      ? showStep(stepIndex + 1)
      : showMenu()
    : showPuzzle(puzzleIndex + 1);
byId("menuBtn").onclick = showMenu;
byId("replayBtn").onclick = () => showStep(0);
const menuActions = { sandbox: showSandbox, puzzles: () => showPuzzle(0), maker: showMaker };
document
  .querySelectorAll("[data-m]")
  .forEach((b) => (b.onclick = () => menuActions[b.dataset.m]()));
byId("playBtn").onclick = () => {
  const o = decodeLevel(byId("codeInput").value.trim());
  if (o) showPuzzle(-1, o);
  else
    byId("codeMessage").textContent =
      "That doesn't look like a challenge link or code. Ask your friend to copy it again.";
};
addEventListener("hashchange", () => {
  if (location.hash.slice(1) != challengeHash) loadFromHash();
});
if (!loadFromHash()) showStep(0);
if (document.fonts)
  document.fonts.ready.then(() => {
    if (mode != "menu") draw();
  });
(function tick(t) {
  if (mode == "tutorial" && STEPS[stepIndex].electrons && lightPath.hits.length) draw(t);
  requestAnimationFrame(tick);
})(0);
