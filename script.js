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
