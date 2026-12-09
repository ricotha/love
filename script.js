/* ===== CONFIG: edit me ===== */
const GIF_SRC = "picture/kuromi-cupid-sticker-sad58sianylxxjnj.gif";   // animated Kuromi sticker; SVG fallback is used if missing
const MESSAGE = "I know you so tired in final examination but this is your reward";
const NO_LINES = ["Nice try!", "Wrong button!", "Too slow~", "Hehe, not that one!", "Kuromi says YES"];

const SPK_ON = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#2D2D3A" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>`;
const SPK_OFF = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#2D2D3A" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>`;
const HEART = "M12 21s-8-5.3-8-11a4.5 4.5 0 0 1 8-2.7A4.5 4.5 0 0 1 20 10c0 5.7-8 11-8 11z";
const $ = id => document.getElementById(id);
const screens = ["s1", "s2", "s3", "s4", "s5"];
function show(id) { screens.forEach(s => $(s).classList.toggle("active", s === id)); }

/* ===== Optional Kuromi GIF: swaps in only if the file really loads ===== */
(function () {
  const t = new Image();
  t.onload = () => document.querySelectorAll(".sticker").forEach(el => {
    el.innerHTML = `<img src="${GIF_SRC}" alt="Kuromi">`;
  });
  t.src = GIF_SRC;
})();

/* ===== Soft ambient floating hearts ===== */
setInterval(() => {
  const h = document.createElement("span");
  h.className = "fh";
  const col = ["#F97AB6", "#64C5D7", "#ffffff"][Math.floor(Math.random() * 3)];
  const sz = 11 + Math.random() * 14;
  h.innerHTML = `<svg viewBox="0 0 24 24" width="${sz}" height="${sz}" fill="${col}" opacity=".45"><path d="${HEART}"/></svg>`;
  h.style.left = Math.random() * 100 + "vw";
  h.style.animationDuration = (9 + Math.random() * 6) + "s";
  $("hearts").appendChild(h);
  setTimeout(() => h.remove(), 15500);
}, 1050);

/* ===== Little bursts: a tap should answer back ===== */
function heartAt(x, y, size, dx, dy, dur) {
  const h = document.createElement("span");
  h.className = "burst";
  h.style.left = x + "px";
  h.style.top = y + "px";
  h.style.setProperty("--dx", dx + "px");
  h.style.setProperty("--dy", dy + "px");
  h.style.animationDuration = dur + "ms";
  const col = Math.random() < .62 ? "#F97AB6" : "#fff";
  h.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="${col}" opacity=".9"><path d="${HEART}"/></svg>`;
  $("sparks").appendChild(h);
  setTimeout(() => h.remove(), dur + 60);
}

function burst(el, n = 12) {
  const r = el.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n + Math.random() * .5;
    const d = 44 + Math.random() * 74;
    heartAt(cx, cy, 10 + Math.random() * 10, Math.cos(a) * d, Math.sin(a) * d - 18, 900 + Math.random() * 500);
  }
}

/* ===== Music: mp3 first, Web Audio melody as fallback =====
   iPhone ignores audio.volume and only allows sound to start inside a tap,
   so the mp3 is unlocked on press and its level is driven by a gain node. */
const FADE_MS = 3500, TARGET_VOL = .3, MELODY_VOL = .1;
let muted = false, started = false, ac = null, fadeRaf;
let mp3Src = null, mp3Gain = null, melodyGain = null, melodyTimer = null;

function audioCtx() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ac) ac = new AC();
  if (ac.state === "suspended") ac.resume().catch(() => {});
  return ac;
}

function routeMp3() {
  const ctx = audioCtx();
  if (!ctx || mp3Src) return;
  try {
    mp3Src = ctx.createMediaElementSource($("bgm"));
    mp3Gain = ctx.createGain();
    mp3Gain.gain.value = 0;
    mp3Src.connect(mp3Gain).connect(ctx.destination);
  } catch (e) { mp3Src = null; mp3Gain = null; }
}

/* called on pointerdown, while we still have the tap that iOS requires */
function primeAudio() {
  routeMp3();
  const a = $("bgm");
  if (started || !a.paused) return;
  a.volume = 0;
  a.play().catch(() => {});   // startMusic retries and falls back to the melody
}

function unprimeAudio() {
  const a = $("bgm");
  if (started || a.paused) return;
  a.pause();
  a.currentTime = 0;
}

function note(f) {
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.type = "sine"; o.frequency.value = f;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + .03); g.gain.exponentialRampToValueAtTime(.001, t + 1.3);
  o.connect(g); g.connect(melodyGain); o.start(t); o.stop(t + 1.4);
}
function startMelody() {
  if (melodyTimer) return;
  const ctx = audioCtx();
  if (!ctx) return;
  if (!melodyGain) {
    melodyGain = ctx.createGain();
    melodyGain.connect(ctx.destination);
  }
  const t = ctx.currentTime;
  melodyGain.gain.cancelScheduledValues(t);
  melodyGain.gain.setValueAtTime(0, t);
  melodyGain.gain.linearRampToValueAtTime(muted ? 0 : MELODY_VOL, t + 2.5);   // fade in
  const seq = [523.25, 659.25, 783.99, 880, 783.99, 659.25, 587.33, 659.25];
  let i = 0;
  melodyTimer = setInterval(() => note(seq[i++ % seq.length]), 650);
}

/* element-volume fade, only used when Web Audio is unavailable */
function fadeIn(a, dur = FADE_MS, target = TARGET_VOL) {
  cancelAnimationFrame(fadeRaf);
  a.volume = 0;
  const t0 = performance.now();
  const step = now => {
    const p = Math.min((now - t0) / dur, 1);
    a.volume = target * (1 - Math.pow(1 - p, 2));   // gentle ease-out
    if (p < 1) fadeRaf = requestAnimationFrame(step);
  };
  fadeRaf = requestAnimationFrame(step);
}

function startMusic() {
  if (started) return;
  started = true;
  $("mute").style.display = "flex";
  const a = $("bgm");
  a.addEventListener("error", startMelody, { once: true });
  routeMp3();
  if (mp3Gain) {
    a.volume = 1;
    mp3Gain.gain.cancelScheduledValues(ac.currentTime);
    mp3Gain.gain.setValueAtTime(0, ac.currentTime);
  }
  a.play().then(() => {
    if (mp3Gain) mp3Gain.gain.linearRampToValueAtTime(TARGET_VOL, ac.currentTime + FADE_MS / 1000);
    else fadeIn(a);
  }).catch(() => { a.pause(); startMelody(); });   // no mp3 / blocked -> gentle fallback
}

$("mute").onclick = () => {
  muted = !muted;
  $("bgm").muted = muted;
  const t = ac ? ac.currentTime : 0;
  [[mp3Gain, TARGET_VOL], [melodyGain, MELODY_VOL]].forEach(([g, level]) => {
    if (!g) return;
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(g.gain.value, t);
    g.gain.linearRampToValueAtTime(muted ? 0 : level, t + .25);   // duck instead of a click
  });
  $("mute").innerHTML = muted ? SPK_OFF : SPK_ON;
};

/* ===== STAGE 1: hold 2 seconds to scan (pointer events cover touch + mouse) ===== */
const HOLD = 2000, ring = $("ringFill"), scan = $("scan"), wrap = document.querySelector(".scanwrap");
let raf, t0 = 0, done = false;
function tick(now) {
  const p = Math.min((now - t0) / HOLD, 1);
  ring.style.strokeDashoffset = 565 * (1 - p);
  if (p >= 1) { done = true; unlock(); return; }
  raf = requestAnimationFrame(tick);
}
function begin(e) {
  e.preventDefault();
  if (done) return;
  t0 = performance.now();
  primeAudio();   // unlock sound inside this tap, before iOS drops the gesture
  wrap.classList.add("scanning");
  $("s1hint").textContent = "Scanning... keep holding";
  raf = requestAnimationFrame(tick);
}
function cancel() {
  if (done) return;
  cancelAnimationFrame(raf);
  unprimeAudio();
  wrap.classList.remove("scanning");
  ring.style.strokeDashoffset = 565;
  $("s1hint").textContent = "Almost! Hold a little longer...";
}
scan.addEventListener("pointerdown", begin);
["pointerup", "pointerleave", "pointercancel"].forEach(ev => scan.addEventListener(ev, cancel));
scan.addEventListener("contextmenu", e => e.preventDefault());
function unlock() {
  wrap.classList.remove("scanning");
  wrap.classList.add("done");
  burst(scan, 14);
  $("s1hint").textContent = "Unlocked!";
  startMusic();
  setTimeout(() => { show("s2"); typeMessage(); }, 650);
}

/* ===== STAGE 2: typewriter ===== */
function typeMessage() {
  const chars = Array.from(MESSAGE), el = $("typed");
  el.textContent = "";
  const caret = document.createElement("span");
  caret.className = "caret";
  caret.setAttribute("aria-hidden", "true");
  el.appendChild(caret);
  let i = 0;
  const iv = setInterval(() => {
    if (i < chars.length) caret.before(document.createTextNode(chars[i++]));
    if (i >= chars.length) {
      clearInterval(iv);
      caret.remove();
      $("toGallery").classList.remove("is-hidden");
    }
  }, 55);
}
$("toGallery").onclick = () => { show("s3"); startSparkles(); };

/* ===== STAGE 3 sparkle: shiny stars while she looks at the photos ===== */
const STAR_D = "M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z";
let starTimer = null;
function startSparkles() {
  if (starTimer || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const layer = $("stars");
  const spawn = () => {
    if (layer.childElementCount > 60) return;
    const s = document.createElement("span");
    s.className = "star";
    const col = ["#ffffff", "#ffd3e8", "#c9f0f7", "#F97AB6"][Math.floor(Math.random() * 4)];
    const sz = Math.random() < .2 ? 28 + Math.random() * 10 : 16 + Math.random() * 14;   // some big ones, so they read at a glance
    s.innerHTML = `<svg viewBox="0 0 24 24" width="${sz}" height="${sz}" fill="${col}"><path d="${STAR_D}"/></svg>`;
    s.style.left = Math.random() * 96 + "vw";
    s.style.top = 6 + Math.random() * 84 + "vh";
    s.style.animationDuration = 1.8 + Math.random() * 1.7 + "s";
    s.style.animationDelay = Math.random() * .5 + "s";
    layer.appendChild(s);
    setTimeout(() => s.remove(), 4200);
  };
  for (let i = 0; i < 12; i++) setTimeout(spawn, i * 90);   // a flurry on arrival
  starTimer = setInterval(spawn, 130);
}
function stopSparkles() {
  clearInterval(starTimer);
  starTimer = null;
}

/* ===== STAGE 3: carousel + live counter ===== */
const track = $("track");
const cards = Array.from(track.querySelectorAll(".polaroid"));
const counter = $("counter");
let index = 0, lockUntil = 0;

function updateCounter() {
  if (!cards.length) return;
  const mid = track.scrollTop + track.clientHeight / 2;
  let closest = 0, best = Infinity;
  cards.forEach((c, idx) => {
    const d = Math.abs(c.offsetTop + c.offsetHeight / 2 - mid);
    if (d < best) { best = d; closest = idx; }
  });
  index = closest;
  counter.textContent = `${closest + 1} / ${cards.length}`;
}

/* always land on exactly one photo: centre the card, never scroll by a guessed height */
function goTo(i) {
  if (!cards.length) return;
  index = Math.max(0, Math.min(i, cards.length - 1));
  const c = cards[index];
  track.scrollTo({ top: c.offsetTop - (track.clientHeight - c.offsetHeight) / 2, behavior: "smooth" });
  counter.textContent = `${index + 1} / ${cards.length}`;
  lockUntil = performance.now() + 550;   // ignore our own animation when tracking swipes
}

let scrollTick = false;
track.addEventListener("scroll", () => {
  if (scrollTick) return;
  scrollTick = true;
  requestAnimationFrame(() => {
    if (performance.now() >= lockUntil) updateCounter();   // a swipe or a settle
    scrollTick = false;
  });
}, { passive: true });

$("prev").onclick = () => goTo(index - 1);
$("next").onclick = () => goTo(index + 1);

/* tapping a photo throws a handful of hearts (a drag does not) */
let press = null;
track.addEventListener("pointerdown", e => {
  press = { x: e.clientX, y: e.clientY };
}, { passive: true });
track.addEventListener("pointerup", e => {
  if (!press) return;
  const moved = Math.hypot(e.clientX - press.x, e.clientY - press.y);
  press = null;
  if (moved > 10 || !e.target.closest(".photo")) return;
  for (let i = 0; i < 5; i++) {
    heartAt(
      e.clientX + (Math.random() - .5) * 26,
      e.clientY + (Math.random() - .5) * 26,
      14 + Math.random() * 11,
      (Math.random() - .5) * 56,
      -46 - Math.random() * 66,
      800 + Math.random() * 420
    );
  }
});
$("toQuestion").onclick = () => {
  show("s4");
  stopSparkles();
  setTimeout(() => {
    $("q1").style.display = "none";
    $("q2").style.display = "flex";
  }, 2800);
};

/* ===== STAGE 4: runaway "No" + growing "Yes" ===== */
const yes = $("yes"), no = $("no");
let noCount = 0, lastDodge = 0;

/* the area actually visible on screen (mobile toolbars / notch aware) */
function viewport() {
  const vv = window.visualViewport;
  return vv
    ? { left: vv.offsetLeft, top: vv.offsetTop, width: vv.width, height: vv.height }
    : { left: 0, top: 0, width: innerWidth, height: innerHeight };
}

/* keep a runaway button fully on screen after resize / orientation / toolbar changes */
function keepOnScreen() {
  if (no.style.position !== "fixed") return;
  const v = viewport(), m = 12, w = no.offsetWidth, h = no.offsetHeight;
  const x = Math.min(Math.max(no.offsetLeft, v.left + m), v.left + v.width - w - m);
  const y = Math.min(Math.max(no.offsetTop, v.top + m), v.top + v.height - h - m);
  no.style.left = x + "px";
  no.style.top = y + "px";
}
addEventListener("resize", keepOnScreen);
addEventListener("orientationchange", keepOnScreen);
if (window.visualViewport) {
  visualViewport.addEventListener("resize", keepOnScreen);
  visualViewport.addEventListener("scroll", keepOnScreen);
}

function dodge(e) {
  e.preventDefault(); e.stopPropagation();
  const now = performance.now();
  if (now - lastDodge < 260) return;   // let it settle, so it cannot ricochet off screen
  lastDodge = now;
  noCount++;
  yes.style.transform = `scale(${Math.min(1 + noCount * .11, 1.95)})`;
  $("bubble").textContent = NO_LINES[Math.floor(Math.random() * NO_LINES.length)];

  const v = viewport(), pad = 16;
  const w = no.offsetWidth, h = no.offsetHeight;
  const minX = v.left + pad, minY = v.top + pad;
  const maxX = Math.max(minX, v.left + v.width - w - pad);
  const maxY = Math.max(minY, v.top + v.height - h - pad);
  const y = yes.getBoundingClientRect();
  let x, yy, tries = 0;
  do {  // pick a random safe spot that doesn't sit on top of the Yes button
    x = minX + Math.random() * (maxX - minX);
    yy = minY + Math.random() * (maxY - minY);
    tries++;
  } while (tries < 20 && x < y.right + 12 && x + w > y.left - 12 && yy < y.bottom + 12 && yy + h > y.top - 12);
  no.style.position = "fixed";
  no.style.left = x + "px";
  no.style.top = yy + "px";
}
["pointerenter", "pointerdown", "touchstart", "click"].forEach(ev => no.addEventListener(ev, dodge, { passive: false }));

yes.onclick = () => { show("s5"); celebrate(); };

/* ===== FINALE: confetti burst ===== */
function celebrate() {
  const c = $("confetti"), ctx = c.getContext("2d");
  c.width = innerWidth; c.height = innerHeight;
  const cols = ["#F97AB6", "#64C5D7", "#ffffff"], ps = [];
  const burst = () => {
    for (let i = 0; i < 100; i++) {
      ps.push({
        x: innerWidth / 2, y: innerHeight / 2,
        vx: (Math.random() - .5) * 16, vy: (Math.random() - .8) * 16,
        s: 5 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - .5) * .35,
        col: cols[i % 3], heart: Math.random() < .25
      });
    }
  };
  burst();
  const again = setInterval(burst, 950);
  setTimeout(() => clearInterval(again), 3600);
  (function loop() {
    ctx.clearRect(0, 0, c.width, c.height);
    ps.forEach(p => {
      p.vy += .28; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.col;
      if (p.heart) { ctx.scale(p.s / 10, p.s / 10); ctx.translate(-12, -12); ctx.fill(new Path2D(HEART)); }
      else ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * .6);
      ctx.restore();
    });
    for (let i = ps.length - 1; i >= 0; i--) if (ps[i].y > innerHeight + 40) ps.splice(i, 1);
    if (ps.length) requestAnimationFrame(loop);
  })();
}
