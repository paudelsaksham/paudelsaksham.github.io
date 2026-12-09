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
    themeToggle.setAttribute("aria-checked", String(isDark));
    themeToggle.title = isDark ? "Light mode" : "Dark mode";
    if (themeColor) themeColor.content = isDark ? "#121714" : "#fbfaf7";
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

/* ---------- horizontal tray navigation ---------- */
const tray = document.getElementById("tray");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");

function trayStep() {
  if (!tray) return 440;
  const card = tray.querySelector(".proto");
  if (!card) return 440;
  const styles = getComputedStyle(tray);
  const gap = parseFloat(styles.columnGap || styles.gap) || 20;
  return card.getBoundingClientRect().width + gap;
}

function updateTrayButtons() {
  if (!tray || !prevBtn || !nextBtn) return;
  const maxScroll = tray.scrollWidth - tray.clientWidth;
  prevBtn.disabled = tray.scrollLeft <= 2;
  nextBtn.disabled = tray.scrollLeft >= maxScroll - 2;
}

if (tray && prevBtn && nextBtn) {
  prevBtn.addEventListener("click", () => tray.scrollBy({ left: -trayStep(), behavior: "smooth" }));
  nextBtn.addEventListener("click", () => tray.scrollBy({ left: trayStep(), behavior: "smooth" }));
  tray.addEventListener("scroll", updateTrayButtons, { passive: true });
  tray.addEventListener("keydown", (event) => {
    if (event.target !== tray) return;
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    tray.scrollBy({ left: (event.key === "ArrowRight" ? 1 : -1) * trayStep(), behavior: "smooth" });
  });
  window.addEventListener("resize", updateTrayButtons);
  requestAnimationFrame(updateTrayButtons);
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

/* ============================================================
   Ambient field — soft drifting motes + ripples
   ============================================================ */
(() => {
  const hero = document.getElementById("home");
  const canvas = document.getElementById("ambient");
  if (!hero || !canvas) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let parts = [];
  const ripples = [];
  const pointer = { x: -9999, y: -9999 };
  let rafId = null;

  function initParts() {
    const count = Math.max(16, Math.min(40, Math.round(width / 40)));
    parts = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.8 + Math.random() * 2.6,
      vx: (Math.random() - 0.5) * 0.16,
      vy: (Math.random() - 0.5) * 0.16,
      a: 0.12 + Math.random() * 0.3,
      hue: Math.random() > 0.62 ? "43,91,69" : "27,28,30",
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);

    for (let i = ripples.length - 1; i >= 0; i -= 1) {
      const rip = ripples[i];
      rip.r += 1.7;
      rip.a *= 0.965;
      if (rip.r > 160 || rip.a < 0.01) {
        ripples.splice(i, 1);
        continue;
      }
      ctx.beginPath();
      ctx.arc(rip.x, rip.y, rip.r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(43,91,69,${rip.a})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    for (const p of parts) {
      if (!reduceMotion) {
        p.x += p.vx;
        p.y += p.vy;

        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const dist2 = dx * dx + dy * dy;
        if (dist2 < 130 * 130 && dist2 > 0.01) {
          const dist = Math.sqrt(dist2);
          const force = (130 - dist) / 130;
          p.x += (dx / dist) * force * 0.9;
          p.y += (dy / dist) * force * 0.9;
        }

        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;
        if (p.y < -10) p.y = height + 10;
        if (p.y > height + 10) p.y = -10;
      }

      const radius = p.r * 3.2;
      const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
      glow.addColorStop(0, `rgba(${p.hue},${p.a})`);
      glow.addColorStop(1, `rgba(${p.hue},0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function loop() {
    draw();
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
    if (!parts.length) initParts();
    if (reduceMotion) draw();
  }

  hero.addEventListener("pointermove", (event) => {
    const rect = hero.getBoundingClientRect();
    pointer.x = event.clientX - rect.left;
    pointer.y = event.clientY - rect.top;
  });

  hero.addEventListener("pointerleave", () => {
    pointer.x = -9999;
    pointer.y = -9999;
  });

  if (!reduceMotion) {
    hero.addEventListener("pointerdown", (event) => {
      const rect = hero.getBoundingClientRect();
      ripples.push({
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
        r: 0,
        a: 0.5,
      });
    });
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
    } else if (!reduceMotion && !rafId) {
      loop();
    }
  });

  resize();
  if (!reduceMotion) loop();

  if ("ResizeObserver" in window) {
    new ResizeObserver(resize).observe(hero);
  } else {
    window.addEventListener("resize", resize);
  }
})();
