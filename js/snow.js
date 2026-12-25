/**
 * js/snow.js — หิมะที่ตอบสนอง ของธีม "คริสต์มาสหิมะโปรย" บน Study
 *
 * เกล็ดหิมะไม่กี่สิบเกล็ดโปรยช้า ๆ: หลบเมาส์ที่เข้าใกล้ ปลิวตามเมื่อแกว่ง แตะแล้วฟุ้งออก ไม่รับการแตะเอง (ทุกปุ่มใต้หิมะยังกดได้)
 * เบาต่อเครื่อง: 30 เฟรม/วินาทีตอนไม่มีใครแตะ และหยุดทั้งหมดเมื่อซ่อนหน้า เลื่อนพ้นจอ หรือมีหน้าต่างเปิดทับ; "ลดการเคลื่อนไหว" = หิมะนิ่ง
 *
 * ตัววาด (ตั้งแต่ CALM ถึง letItSnow) เป็นสำเนาจาก js/snow.js ของเว็บหลัก ต้องตรงกันทุกตัวอักษร (test/snow.test.mjs ตรวจให้): แก้ที่เว็บหลักก่อนแล้วค่อยคัดลอกมา
 * โหลดโดย js/study-identity-boot.js เฉพาะตอนใส่ธีมนี้ และเฉพาะหน้าที่มีหัวร่วม (หน้าทำข้อ/สอบ/AI Tutor/ดูคลิป ใช้หิมะนิ่งใน css/skins.css)
 */

const CALM = "(prefers-reduced-motion: reduce)";
const REACH = 110;       // how near the pointer has to be (px)
const PUFF_REACH = 150;  // how far a tap blows
const IDLE_FRAME = 1000 / 30;

/** How many flakes for a box: by its size, never fewer than `min`, never more than `max`. */
export function flakesFor(width, height, { density = 62, min = 10, max = 44 } = {}) {
  return Math.round(Math.max(min, Math.min(max, (width * height * density) / 1e6)));
}

export function makeFlake(width, height, { anywhere = true, random = Math.random } = {}) {
  const near = random();                       // 0 = far (small, slow, faint), 1 = near
  return {
    x: random() * width, y: anywhere ? random() * height : -12, near,
    size: 2.2 + near * near * 9, fall: 16 + near * 26, sway: 6 + random() * 12, beat: 0.35 + random() * 0.5, phase: random() * 6.28,
    turn: random() * 6.28, spin: (random() - 0.5) * 0.9, vx: 0, vy: 16 + near * 26, alpha: 0.45 + near * 0.5, life: Infinity
  };
}

const FASTEST = 520;
function hold(f) {
  const speed = Math.hypot(f.vx, f.vy);
  if (speed > FASTEST) { f.vx *= FASTEST / speed; f.vy *= FASTEST / speed; }
}

/** The hand moved from `from` to `to` in `gap` seconds: the flakes along that whole way are carried along (a fast hand jumps far between two frames). */
export function brush(flakes, from, to, gap) {
  const wx = to.x - from.x, wy = to.y - from.y;
  const way = wx * wx + wy * wy;
  if (way < 1) return;
  const vx = Math.max(-1500, Math.min(1500, wx / gap)), vy = Math.max(-1500, Math.min(1500, wy / gap));
  for (const f of flakes) {
    const at = Math.max(0, Math.min(1, ((f.x - from.x) * wx + (f.y - from.y) * wy) / way));
    const far = Math.hypot(f.x - from.x - wx * at, f.y - from.y - wy * at);
    if (far >= REACH) continue;
    const pull = 1 - far / REACH;
    const share = Math.min(1, gap * 14) * pull; // the same swing gives the same push, however many events tell of it
    f.vx += (vx * 0.6 - f.vx) * share;
    f.vy += (vy * 0.6 - f.vy) * share;
    f.spin = Math.max(-4, Math.min(4, f.spin + vx * 0.002 * share));
    hold(f);
  }
}

/** Move one flake by `dt` seconds. `hand` = where the pointer is { x, y } or null (px, inside the box). Changes the flake. */
export function moveFlake(f, dt, t, hand) {
  // it always goes back to falling quietly
  const calmX = Math.sin(t * f.beat + f.phase) * f.sway;
  const back = Math.min(1, dt * 1.7);
  f.vx += (calmX - f.vx) * back;
  f.vy += (f.fall - f.vy) * back;
  if (hand) {
    const dx = f.x - hand.x, dy = f.y - hand.y;
    const far = Math.hypot(dx, dy);
    if (far < REACH) {
      const pull = (1 - far / REACH) ** 2;
      const nx = far > 0.5 ? dx / far : 1, ny = far > 0.5 ? dy / far : 0;
      f.vx += nx * 760 * pull * dt; // it steps aside
      f.vy += ny * 760 * pull * dt;
    }
  }
  hold(f);
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  f.turn += (f.spin + f.vx * 0.012) * dt;
  f.life -= dt;
}

/** A tap at (x, y): the flakes near it are blown away from it. */
export function puff(flakes, x, y, force = 430) {
  for (const f of flakes) {
    const dx = f.x - x, dy = f.y - y;
    const far = Math.hypot(dx, dy);
    if (far > PUFF_REACH) continue;
    const push = (1 - far / PUFF_REACH) * force;
    f.vx += (far > 0.5 ? dx / far : 0) * push;
    f.vy += (far > 0.5 ? dy / far : -1) * push - 40;
  }
}

function drawPicture(kind, color) {
  const c = document.createElement("canvas");
  c.width = c.height = 48;
  const g = c.getContext("2d");
  g.translate(24, 24);
  g.fillStyle = g.strokeStyle = color;
  if (kind === "dot") { g.beginPath(); g.arc(0, 0, 21, 0, 7); g.fill(); return c; }
  g.lineWidth = 4; g.lineCap = "round";
  for (let arm = 0; arm < 6; arm++) {
    g.rotate(Math.PI / 3);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -21); g.moveTo(-6.5, -18); g.lineTo(0, -11.5); g.lineTo(6.5, -18); g.stroke();
  }
  return c;
}

export function letItSnow(host, { color = "#ffffff", density, min, max, fixed = false, paused = null, z = 0 } = {}) {
  const canvas = document.createElement("canvas");
  const pen = canvas.getContext && canvas.getContext("2d");
  if (!pen) return () => {};
  canvas.setAttribute("aria-hidden", "true");
  canvas.dataset.hfSnow = "";
  canvas.style.cssText = `position:${fixed ? "fixed" : "absolute"};inset:0;width:100%;height:100%;pointer-events:none;z-index:${z};`;
  host.prepend(canvas);

  const still = matchMedia(CALM);
  const dot = drawPicture("dot", color), star = drawPicture("star", color);
  const flakes = [];
  let width = 0, height = 0, scale = 1, box = null, wanted = 0;
  let hand = null, handAt = 0, frame = 0, timer = 0, last = 0, clock = 0, onScreen = true, stopped = false, looked = 0, covered = false;

  function measure() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) { width = height = 0; return; }
    if (w === width && h === height) return;
    const grown = width ? { x: w / width, y: 1 } : null;
    width = w; height = h; scale = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale);
    wanted = flakesFor(w, h, { density, min, max });
    for (const f of flakes) { if (grown) f.x *= grown.x; }
    while (flakes.length < wanted) flakes.push(makeFlake(w, h));
    if (still.matches) draw();
  }

  function draw() {
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    for (const f of flakes) if (f.px !== undefined) pen.clearRect(f.px - f.pr, f.py - f.pr, f.pr * 2, f.pr * 2);
    for (const f of flakes) {
      const s = f.size, soft = Math.max(0, Math.min(1, f.life / 0.5, (height - f.y) / 26));
      pen.globalAlpha = f.alpha * soft;
      if (s < 6) pen.drawImage(dot, f.x - s / 2, f.y - s / 2, s, s);
      else { pen.translate(f.x, f.y); pen.rotate(f.turn); pen.drawImage(star, -s, -s, s * 2, s * 2); pen.setTransform(scale, 0, 0, scale, 0, 0); }
      f.px = f.x; f.py = f.y; f.pr = s * 1.5 + 2;
    }
    pen.globalAlpha = 1;
  }

  const clearAll = () => { pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, canvas.width, canvas.height); };

  function step(now) {
    frame = 0;
    if (stopped) return;
    if (!canvas.isConnected) { stop(); return; }
    const busy = now - handAt < 1600;
    if (!busy && now - last < IDLE_FRAME - 4) { next(); return; }
    if (now - looked > 400) { looked = now; covered = Boolean(paused && paused()); measure(); box = null; }
    if (covered || !width) { timer = setTimeout(next, 500); last = now; return; }
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now; clock += dt;
    for (let i = flakes.length - 1; i >= 0; i--) {
      const f = flakes[i];
      moveFlake(f, dt, clock, hand);
      const gone = f.y > height + 14 || f.x < -40 || f.x > width + 40 || f.life <= 0;
      if (!gone) continue;
      if (f.px !== undefined) pen.setTransform(scale, 0, 0, scale, 0, 0), pen.clearRect(f.px - f.pr, f.py - f.pr, f.pr * 2, f.pr * 2);
      if (f.life !== Infinity || flakes.length > wanted) flakes.splice(i, 1);
      else flakes[i] = makeFlake(width, height, { anywhere: false });
    }
    draw();
    next();
  }
  function next() { timer = 0; if (!frame && !stopped && onScreen && !document.hidden && !still.matches) frame = requestAnimationFrame(step); }
  function wake() { if (still.matches) { clearAll(); measure(); draw(); return; } last = performance.now(); if (!timer) next(); }

  // the pointer is only watched (passive): whatever is under it still gets every tap and scroll
  function inside(clientX, clientY) {
    if (!box) box = canvas.getBoundingClientRect();
    const x = clientX - box.left, y = clientY - box.top;
    return x > -30 && y > -30 && x < box.width + 30 && y < box.height + 30 ? { x, y } : null;
  }
  function move(clientX, clientY) {
    const now = performance.now(), at = inside(clientX, clientY);
    if (!at) { hand = null; return; }
    const gap = Math.max(0.008, (now - handAt) / 1000);
    if (hand && gap < 0.25) brush(flakes, hand, at, gap);
    hand = at;
    handAt = now;
  }
  const onMove = (e) => { if (e.pointerType !== "touch") move(e.clientX, e.clientY); };
  const onTouch = (e) => { const t = e.touches[0]; if (t) move(t.clientX, t.clientY); };
  const onLift = () => { hand = null; };
  function onDown(e) {
    if (still.matches || covered) return;
    box = null;
    const at = inside(e.clientX, e.clientY);
    if (!at || !width) return;
    handAt = performance.now();
    puff(flakes, at.x, at.y);
    // a pinch of snow from under the finger: it flies out, and melts
    for (let i = 0; i < 7 && flakes.length < wanted + 21; i++) {
      const f = makeFlake(width, height), a = (i / 7) * 6.28 + Math.random();
      Object.assign(f, { x: at.x, y: at.y, vx: Math.cos(a) * (90 + Math.random() * 130), vy: Math.sin(a) * (90 + Math.random() * 130) - 60, size: 2.5 + Math.random() * 5.5, alpha: 0.9, life: 1.1 + Math.random() * 0.9 });
      flakes.push(f);
    }
    wake();
  }

  const quiet = { passive: true };
  window.addEventListener("pointermove", onMove, quiet);
  window.addEventListener("touchmove", onTouch, quiet);
  window.addEventListener("touchend", onLift, quiet);
  window.addEventListener("pointerdown", onDown, quiet);
  document.addEventListener("visibilitychange", wake);
  still.addEventListener?.("change", wake);
  const seen = typeof IntersectionObserver === "function" ? new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; if (onScreen) wake(); }) : null;
  seen?.observe(canvas);

  function stop() {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame); clearTimeout(timer);
    window.removeEventListener("pointermove", onMove, quiet);
    window.removeEventListener("touchmove", onTouch, quiet);
    window.removeEventListener("touchend", onLift, quiet);
    window.removeEventListener("pointerdown", onDown, quiet);
    document.removeEventListener("visibilitychange", wake);
    still.removeEventListener?.("change", wake);
    seen?.disconnect();
    canvas.remove();
  }

  measure();
  wake();
  return stop;
}

// ───────────── ธีมคริสต์มาสหิมะโปรย: หัวหน้าเว็บ และพื้นหน้าหลังการ์ด ─────────────

// หน้าต่างที่เปิดทับหน้า: กติการะบบดาว และเมนูโปรไฟล์
const COVERS = '#star-info-modal[aria-hidden="false"], #profileScrim:not(.hidden)';
let themeSnow = null;

function dressPage() {
    const html = document.documentElement;
    const band = document.getElementById('mainBlueBg');
    const dark = html.getAttribute('data-theme') === 'dark';
    const want = html.getAttribute('data-hf-skin') === 'xmas' ? `${dark ? 'dark' : 'light'}${band ? '+band' : ''}` : '';
    if (themeSnow && themeSnow.want === want && (!band || themeSnow.band === band)) return;
    if (themeSnow) { for (const stop of themeSnow.stops) stop(); themeSnow = null; html.removeAttribute('data-hf-snow'); }
    if (!want) return;
    const paused = () => Boolean(document.querySelector(COVERS));
    const stops = [letItSnow(document.body, { fixed: true, z: -1, density: 40, min: 9, max: 30, color: dark ? '#c9dcf2' : '#9dbbd9', paused })];
    if (band) stops.push(letItSnow(band, { density: 90, min: 7, max: 30, paused }));
    themeSnow = { want, band, stops };
    html.setAttribute('data-hf-snow', 'live'); // css/skins.css ซ่อนหิมะตัวสำรองของตัวเอง
}

/** เฝ้าดูธีมที่ใส่: มีหิมะเฉพาะตอนใส่ธีมคริสต์มาส (เรียกครั้งเดียวต่อหน้า) */
export function startThemeSnow() {
    dressPage();
    new MutationObserver(dressPage).observe(document.documentElement, { attributes: true, attributeFilter: ['data-hf-skin', 'data-theme'] });
}
