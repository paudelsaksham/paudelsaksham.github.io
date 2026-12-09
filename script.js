/* ============================================================
   saksham. — interactions
   ============================================================ */

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- footer year ---------- */
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

/* ---------- light/dark theme ---------- */
const themeToggle = document.getElementById("themeToggle");
if (themeToggle) {
  const themeColor = document.getElementById("themeColor");

  themeToggle.addEventListener("click", () => {
    const isDark = document.documentElement.dataset.theme !== "dark";
    document.documentElement.dataset.theme = isDark ? "dark" : "light";
    const label = isDark ? "Switch to light mode" : "Switch to dark mode";
    themeToggle.setAttribute("aria-pressed", String(isDark));
    themeToggle.setAttribute("aria-label", label);
    themeToggle.title = label;
    if (themeColor) themeColor.content = isDark ? "#121714" : "#fbfaf7";
    document.dispatchEvent(new Event("themechange"));
  });
}

/* ---------- nav: active section + solid on scroll ---------- */
const navLinks = [...document.querySelectorAll(".nav-link")];
const navSections = navLinks
  .map((link) => document.getElementById((link.getAttribute("href") || "").slice(1)))
  .filter(Boolean);

function updateNav() {
  document.body.classList.toggle("scrolled", window.scrollY > 30);

  const mid = window.scrollY + window.innerHeight * 0.45;
  const atBottom =
    window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 8;

  let activeId = navSections.length ? navSections[0].id : "home";

  if (atBottom && navSections.length) {
    activeId = navSections[navSections.length - 1].id;
  } else {
    for (const section of navSections) {
      if (section.offsetTop <= mid) activeId = section.id;
    }
  }

  navLinks.forEach((link) => {
    const isActive = link.getAttribute("href") === "#" + activeId;
    link.classList.toggle("is-active", isActive);
    if (isActive) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  });
}
window.addEventListener("scroll", updateNav, { passive: true });
window.addEventListener("resize", updateNav);
updateNav();

/* ---------- reveal cards as they appear ---------- */
const revealEls = document.querySelectorAll("[data-reveal]");
if ("IntersectionObserver" in window && !reduceMotion) {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -4% 0px" }
  );
  revealEls.forEach((el) => revealObserver.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add("in-view"));
}

/* ============================================================
   1. Knight — click the board to make a legal knight move
   ============================================================ */
(() => {
  const board = document.getElementById("board");
  const knight = document.getElementById("knight");
  const landing = document.getElementById("landing");
  if (!board || !knight || !landing) return;

  let col = 4;
  let row = 4;
  const moves = [
    [1, 2], [2, 1], [-1, 2], [-2, 1],
    [1, -2], [2, -1], [-1, -2], [-2, -1],
  ];

  const restart = (el, cls) => {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  };

  board.addEventListener("click", () => {
    const legal = moves
      .map(([dc, dr]) => [col + dc, row + dr])
      .filter(([c, r]) => c >= 0 && c < 8 && r >= 0 && r < 8);
    if (!legal.length) return;

    [col, row] = legal[Math.floor(Math.random() * legal.length)];
    knight.style.setProperty("--c", col);
    knight.style.setProperty("--r", row);
    restart(knight, "hop");

    landing.style.left = (col + 0.5) * 12.5 + "%";
    landing.style.top = (row + 0.5) * 12.5 + "%";
    restart(landing, "show");
  });
})();

/* ============================================================
   2. Clock — real time, smooth hands
   ============================================================ */
(() => {
  const ticks = document.getElementById("ticks");
  const hourHand = document.getElementById("hourHand");
  const minuteHand = document.getElementById("minuteHand");
  const secondHand = document.getElementById("secondHand");
  const digital = document.getElementById("digital");
  if (!ticks || !hourHand) return;

  for (let i = 0; i < 12; i += 1) {
    const tick = document.createElement("span");
    tick.className = "tick" + (i % 3 === 0 ? " major" : "");
    tick.style.setProperty("--r", i * 30 + "deg");
    ticks.appendChild(tick);
  }

  const pad = (n) => String(n).padStart(2, "0");

  function tickClock() {
    const now = new Date();
    const seconds = now.getSeconds() + now.getMilliseconds() / 1000;
    const minutes = now.getMinutes() + seconds / 60;
    const hours = (now.getHours() % 12) + minutes / 60;

    secondHand.style.setProperty("--rot", seconds * 6 + "deg");
    minuteHand.style.setProperty("--rot", minutes * 6 + "deg");
    hourHand.style.setProperty("--rot", hours * 30 + "deg");
    digital.textContent = pad(now.getHours()) + ":" + pad(now.getMinutes());

    requestAnimationFrame(tickClock);
  }
  requestAnimationFrame(tickClock);
})();

/* ============================================================
   3. Piano — little web-audio toy
   ============================================================ */
(() => {
  const piano = document.getElementById("piano");
  if (!piano) return;

  let audioCtx = null;
  const getCtx = () => {
    if (!audioCtx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return null;
      audioCtx = new Audio();
    }
    return audioCtx;
  };

  function playNote(freq) {
    const ctx = getCtx();
    if (!ctx) return;
    if (ctx.state === "suspended") ctx.resume();

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.22, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.62);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.64);
  }

  function spawnNote(key) {
    const pr = piano.getBoundingClientRect();
    const kr = key.getBoundingClientRect();
    const note = document.createElement("span");
    note.className = "note-fly";
    note.textContent = Math.random() > 0.5 ? "♪" : "♫";
    note.style.left = kr.left - pr.left + kr.width / 2 + "px";
    note.style.top = kr.top - pr.top + "px";
    piano.appendChild(note);
    setTimeout(() => note.remove(), 950);
  }

  piano.addEventListener("pointerdown", (event) => {
    const key = event.target.closest(".key");
    if (!key) return;
    event.preventDefault();
    const freq = parseFloat(key.dataset.freq);
    if (freq) playNote(freq);
    key.classList.add("pressed");
    spawnNote(key);
    const release = () => key.classList.remove("pressed");
    key.addEventListener("pointerup", release, { once: true });
    key.addEventListener("pointerleave", release, { once: true });
  });

  // keyboard support (Enter / Space fire a click with detail 0)
  piano.addEventListener("click", (event) => {
    const key = event.target.closest(".key");
    if (!key || event.detail !== 0) return;
    const freq = parseFloat(key.dataset.freq);
    if (freq) playNote(freq);
  });
})();

/* ============================================================
   4. Counter — tap to count
   ============================================================ */
(() => {
  const card = document.getElementById("counterCard");
  const countEl = document.getElementById("count");
  const resetBtn = document.getElementById("resetBtn");
  if (!card || !countEl) return;

  let count = 0;
  const restart = (el, cls) => {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  };

  function bump() {
    count += 1;
    countEl.textContent = count;
    restart(countEl, "pop");
    restart(card, "bump");
  }

  card.addEventListener("click", (event) => {
    if (event.target.closest(".reset")) return;
    bump();
  });

  card.addEventListener("keydown", (event) => {
    // let the reset button handle its own keys
    if (event.target !== card) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      bump();
    }
  });

  if (resetBtn) {
    resetBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      count = 0;
      countEl.textContent = "0";
    });
  }
})();

/* ============================================================
   5. Dice — click to roll
   ============================================================ */
(() => {
  const die = document.getElementById("die");
  if (!die) return;

  const pips = [...die.querySelectorAll(".pip")];
  const faces = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };

  function setFace(face) {
    die.dataset.face = face;
    pips.forEach((pip, i) => pip.classList.toggle("on", faces[face].includes(i)));
  }

  let rolling = false;
  setFace(5);

  die.addEventListener("click", () => {
    if (rolling) return;
    rolling = true;
    die.classList.add("rolling");
    const face = 1 + Math.floor(Math.random() * 6);
    setTimeout(() => setFace(face), 280);
    setTimeout(() => {
      die.classList.remove("rolling");
      rolling = false;
    }, 640);
  });
})();

/* ============================================================
   6. Compass — needle follows cursor
   ============================================================ */
(() => {
  const card = document.getElementById("compassCard");
  const compass = document.getElementById("compass");
  const needle = document.getElementById("needle");
  const readout = document.getElementById("compassDeg");
  if (!card || !compass || !needle) return;

  let raf = null;
  let next = null;

  function apply() {
    raf = null;
    if (!next) return;
    const rect = compass.getBoundingClientRect();
    const dx = next.x - (rect.left + rect.width / 2);
    const dy = next.y - (rect.top + rect.height / 2);
    let deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
    deg = (deg + 360) % 360;
    needle.style.setProperty("--deg", deg + "deg");
    if (readout) readout.textContent = Math.round(deg) + "°";
  }

  card.addEventListener("pointermove", (event) => {
    next = { x: event.clientX, y: event.clientY };
    if (!raf) raf = requestAnimationFrame(apply);
  });

  card.addEventListener("pointerleave", () => {
    needle.style.setProperty("--deg", "0deg");
    if (readout) readout.textContent = "0°";
  });
})();

/* ============================================================
   7. Equalizer — generated bars + pause toggle
   ============================================================ */
(() => {
  const eq = document.getElementById("eq");
  const card = document.getElementById("eqCard");
  const toggle = document.getElementById("eqToggle");
  if (!eq || !card || !toggle) return;

  const BAR_COUNT = 15;
  for (let i = 0; i < BAR_COUNT; i += 1) {
    const bar = document.createElement("span");
    bar.className = "bar";
    const center = Math.abs(i - (BAR_COUNT - 1) / 2) / ((BAR_COUNT - 1) / 2);
    bar.style.setProperty("--dur", (0.7 + Math.random() * 0.7).toFixed(2) + "s");
    bar.style.setProperty("--delay", (Math.random() * 0.6).toFixed(2) + "s");
    bar.style.setProperty("--min", (0.16 + Math.random() * 0.16).toFixed(2));
    bar.style.setProperty("--max", (0.55 + (1 - center) * 0.45).toFixed(2));
    eq.appendChild(bar);
  }

  const label = toggle.querySelector(".eq-toggle-text");
  let paused = false;

  toggle.addEventListener("click", () => {
    paused = !paused;
    card.classList.toggle("paused", paused);
    toggle.setAttribute("aria-pressed", String(paused));
    if (label) label.textContent = paused ? "play" : "pause";
  });
})();

/* ---------- koi pond background ---------- */
(() => {
  const hero = document.getElementById("home");
  const canvas = document.getElementById("pondBackground");
  if (!hero || !canvas) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let fishes = [];
  const ripples = [];
  let rafId = null;
  let lastTime = 0;
  let accent = "#2b5b45";

  function seedFish() {
    const count = Math.max(3, Math.min(6, Math.round(width / 280)));
    const baseLength = Math.min(78, Math.max(38, width * .055));
    fishes = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      length: baseLength * (.72 + Math.random() * .48),
      speed: .009 + Math.random() * .014,
      direction: Math.random() > .5 ? 1 : -1,
      phase: Math.random() * Math.PI * 2,
      opacity: .35 + Math.random() * .18,
      patch: Math.random() > .5 ? "#bd6045" : "#b99852",
      flee: 0,
    }));
  }

  function bodyPath(fish) {
    const thickness = fish.length * .22;
    ctx.beginPath();
    ctx.moveTo(-fish.length * .4, 0);
    ctx.bezierCurveTo(
      -fish.length * .16, -thickness * .62,
      fish.length * .18, -thickness * .56,
      fish.length * .45, 0
    );
    ctx.bezierCurveTo(
      fish.length * .18, thickness * .56,
      -fish.length * .16, thickness * .62,
      -fish.length * .4, 0
    );
    ctx.closePath();
  }

  function drawFish(fish, time, stroke) {
    const thickness = fish.length * .22;
    const tailWave = Math.sin(time * .004 + fish.phase);

    ctx.save();
    ctx.translate(fish.x, fish.y + Math.sin(time * .0005 + fish.phase) * 4);
    ctx.scale(fish.direction, 1);
    ctx.globalAlpha = fish.opacity;

    ctx.save();
    ctx.translate(-fish.length * .34, 0);
    ctx.rotate(tailWave * .3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-fish.length * .12, -thickness * .45, -fish.length * .3, -thickness * .74);
    ctx.quadraticCurveTo(-fish.length * .25, 0, -fish.length * .3, thickness * .74);
    ctx.quadraticCurveTo(-fish.length * .12, thickness * .45, 0, 0);
    ctx.fillStyle = "#eee9dc";
    ctx.fill();
    ctx.restore();

    bodyPath(fish);
    ctx.fillStyle = "#f4efe3";
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.save();
    bodyPath(fish);
    ctx.clip();
    ctx.fillStyle = fish.patch;
    ctx.beginPath();
    ctx.ellipse(fish.length * .08, 0, fish.length * .13, thickness * .35, -.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-fish.length * .19, thickness * .08, fish.length * .075, thickness * .25, .3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "#27342b";
    ctx.beginPath();
    ctx.arc(fish.length * .34, -thickness * .12, Math.max(1, fish.length * .018), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function draw(time = 0, delta = 0) {
    ctx.clearRect(0, 0, width, height);

    for (let i = ripples.length - 1; i >= 0; i -= 1) {
      const rip = ripples[i];
      rip.r += delta * .07;
      rip.a *= Math.pow(.975, delta / 16);
      if (rip.r > 140 || rip.a < .01) {
        ripples.splice(i, 1);
        continue;
      }
      ctx.beginPath();
      ctx.arc(rip.x, rip.y, rip.r, 0, Math.PI * 2);
      ctx.strokeStyle = accent;
      ctx.globalAlpha = rip.a;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    for (const fish of fishes) {
      if (!reduceMotion && delta > 0) {
        const speed = fish.speed * (fish.flee > 0 ? 3 : 1);
        fish.x += fish.direction * speed * delta;
        fish.flee = Math.max(0, fish.flee - delta);
        if (fish.direction > 0 && fish.x > width + fish.length) fish.x = -fish.length;
        if (fish.direction < 0 && fish.x < -fish.length) fish.x = width + fish.length;
      }
      drawFish(fish, time, accent);
    }
  }

  function loop(time) {
    const delta = lastTime ? Math.min(time - lastTime, 40) : 16;
    lastTime = time;
    draw(time, delta);
    rafId = requestAnimationFrame(loop);
  }

  function resize() {
    const rect = hero.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seedFish();
    if (reduceMotion) draw(lastTime, 0);
  }

  hero.addEventListener("pointerdown", (event) => {
    if (reduceMotion || !(event.target instanceof Element) || event.target.closest("a, button")) return;
    const rect = hero.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    ripples.push({ x, y, r: 0, a: .4 });
    for (const fish of fishes) {
      if (Math.hypot(fish.x - x, fish.y - y) < fish.length * 1.3) {
        fish.direction = fish.x >= x ? 1 : -1;
        fish.flee = 700;
      }
    }
  });

  document.addEventListener("themechange", () => {
    accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#2b5b45";
    draw(lastTime, 0);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
    } else if (!reduceMotion && !rafId) {
      loop();
    }
  });

  resize();
  accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || accent;
  if (!reduceMotion) loop();

  if ("ResizeObserver" in window) {
    new ResizeObserver(resize).observe(hero);
  } else {
    window.addEventListener("resize", resize);
  }
})();
