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

/* ---------- perspective grid background ---------- */
(() => {
  const plane = document.querySelector(".perspective-grid__plane");
  if (!plane) return;

  const tiles = Array.from({ length: 40 * 40 }, () => {
    const tile = document.createElement("div");
    tile.className = "perspective-grid__tile";
    return tile;
  });
  const fragment = document.createDocumentFragment();
  tiles.forEach((tile) => fragment.append(tile));
  plane.append(fragment);

  if (reduceMotion) return;

  let centers = [];
  let activeTile = null;

  function measureTiles() {
    centers = tiles.map((tile) => {
      const bounds = tile.getBoundingClientRect();
      return {
        tile,
        x: bounds.left + bounds.width / 2,
        y: bounds.top + bounds.height / 2,
      };
    });
  }

  function clearActiveTile() {
    if (activeTile) activeTile.classList.remove("is-pointer-over");
    activeTile = null;
  }

  window.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;

    let nearestTile = null;
    let nearestDistance = Infinity;

    for (const center of centers) {
      const dx = event.clientX - center.x;
      const dy = event.clientY - center.y;
      const distance = dx * dx + dy * dy;
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestTile = center.tile;
      }
    }

    if (nearestTile === activeTile) return;
    clearActiveTile();
    activeTile = nearestTile;
    activeTile?.classList.add("is-pointer-over");
  }, { passive: true });

  window.addEventListener("pointerleave", clearActiveTile);
  window.addEventListener("blur", clearActiveTile);
  window.addEventListener("resize", measureTiles);
  measureTiles();
})();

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

/* ---------- ASCII ripple on navigation links ---------- */
(() => {
  if (reduceMotion) return;

  function addAsciiRipple(link) {
    const label = link.querySelector("span");
    if (!label) return;

    const originalText = label.textContent || "";
    const originalChars = [...originalText];
    const glitchChars = "!#%&?+*/=<>[]{}0123456789";
    const waveDuration = 760;
    const waves = [];
    let animationId = null;
    let lastWavePosition = -1;
    let originalWidth = "";

    function addWave(position) {
      if (position === lastWavePosition) return;

      lastWavePosition = position;
      waves.push({ position, startedAt: performance.now() });
      if (waves.length > 6) waves.shift();

      if (!animationId) {
        originalWidth = label.style.width;
        label.style.width = `${label.getBoundingClientRect().width}px`;
        animationId = requestAnimationFrame(animate);
      }
    }

    function animate(now) {
      const activeWaves = waves.filter((wave) => now - wave.startedAt < waveDuration);
      waves.splice(0, waves.length, ...activeWaves);

      if (!waves.length) {
        label.textContent = originalText;
        label.style.width = originalWidth;
        animationId = null;
        lastWavePosition = -1;
        return;
      }

      label.textContent = originalChars
        .map((char, index) => {
          if (char === " ") return char;

          for (const wave of waves) {
            const age = now - wave.startedAt;
            const furthest = Math.max(
              wave.position,
              originalChars.length - wave.position - 1
            );
            const radius = (age / waveDuration) * (furthest + 5);
            const distance = Math.abs(index - wave.position);
            const intensity = radius - distance;

            if (intensity > 0 && intensity <= 3) {
              return glitchChars[
                (distance * 3 + Math.floor(age / 40)) % glitchChars.length
              ];
            }
          }

          return char;
        })
        .join("");

      animationId = requestAnimationFrame(animate);
    }

    function getPosition(clientX) {
      const bounds = label.getBoundingClientRect();
      return Math.max(
        0,
        Math.min(
          originalChars.length - 1,
          Math.round(((clientX - bounds.left) / bounds.width) * originalChars.length)
        )
      );
    }

    link.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "touch") return;
      lastWavePosition = -1;
      addWave(getPosition(event.clientX));
    });

    link.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch" || !link.matches(":hover")) return;
      addWave(getPosition(event.clientX));
    });

    link.addEventListener("pointerleave", () => {
      lastWavePosition = -1;
    });

    link.addEventListener("focus", () => {
      lastWavePosition = -1;
      addWave(Math.floor(originalChars.length / 2));
    });
  }

  document.querySelectorAll(".nav-link--glitch").forEach(addAsciiRipple);
})();

/* ---------- animated bio tooltip ---------- */
(() => {
  const tooltip = document.querySelector(".about-tooltip");
  const trigger = tooltip?.querySelector(".about-tooltip__trigger");
  const bubble = tooltip?.querySelector(".about-tooltip__bubble");
  if (!tooltip || !trigger || !bubble) return;

  function setOpen(isOpen) {
    tooltip.classList.toggle("is-open", isOpen);
    trigger.setAttribute("aria-expanded", String(isOpen));
    bubble.setAttribute("aria-hidden", String(!isOpen));
  }

  tooltip.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "touch") setOpen(true);
  });

  tooltip.addEventListener("pointerleave", () => {
    if (!tooltip.contains(document.activeElement)) setOpen(false);
  });

  tooltip.addEventListener("focusin", () => setOpen(true));
  tooltip.addEventListener("focusout", (event) => {
    if (!tooltip.contains(event.relatedTarget) && !tooltip.matches(":hover")) {
      setOpen(false);
    }
  });

  trigger.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      setOpen(false);
      trigger.blur();
    }
  });
})();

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
      opacity: .62 + Math.random() * .16,
      patch: Math.random() > .5 ? "#bd6045" : "#b99852",
      flee: 0,
    }));
  }

  function bodyPath(length) {
    const height = length * .19;
    ctx.beginPath();
    ctx.moveTo(-length * .44, 0);
    ctx.bezierCurveTo(-length * .3, -height * .52, -length * .2, -height, -length * .03, -height * .92);
    ctx.bezierCurveTo(length * .14, -height * .82, length * .3, -height * .48, length * .42, -height * .26);
    ctx.quadraticCurveTo(length * .51, -height * .13, length * .53, 0);
    ctx.quadraticCurveTo(length * .51, height * .13, length * .42, height * .26);
    ctx.bezierCurveTo(length * .3, height * .48, length * .14, height * .82, -length * .03, height * .92);
    ctx.bezierCurveTo(-length * .2, height, -length * .3, height * .52, -length * .44, 0);
    ctx.closePath();
  }

  function drawFin(length, height, side) {
    ctx.beginPath();
    ctx.moveTo(-length * .04, side * height * .42);
    ctx.quadraticCurveTo(-length * .13, side * height * 1.45, length * .2, side * height * 1.08);
    ctx.quadraticCurveTo(length * .31, side * height * .83, length * .23, side * height * .27);
    ctx.closePath();
    ctx.fillStyle = side < 0 ? "#f7f3e9" : "#ded8ca";
    ctx.fill();
    ctx.stroke();
  }

  function drawFish(fish, time, stroke) {
    const length = fish.length;
    const height = length * .19;
    const tailWave = Math.sin(time * .005 + fish.phase);
    const sway = Math.sin(time * .0014 + fish.phase) * .035;
    ctx.save();
    ctx.translate(fish.x, fish.y + Math.sin(time * .0005 + fish.phase) * 4);
    ctx.rotate(sway);
    ctx.scale(fish.direction, 1);
    ctx.globalAlpha = fish.opacity;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(.7, length * .012);
    ctx.strokeStyle = stroke;

    ctx.save();
    ctx.translate(-length * .4, 0);
    ctx.rotate(tailWave * .36);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-length * .12, -height * .52, -length * .34, -height * 1.2);
    ctx.quadraticCurveTo(-length * .28, -height * .18, -length * .38, 0);
    ctx.quadraticCurveTo(-length * .28, height * .18, -length * .34, height * 1.2);
    ctx.quadraticCurveTo(-length * .12, height * .52, 0, 0);
    ctx.closePath();
    ctx.fillStyle = "#eee9dc";
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    drawFin(length, height, -1);
    drawFin(length, height, 1);

    ctx.beginPath();
    ctx.moveTo(-length * .2, -height * .74);
    ctx.quadraticCurveTo(-length * .04, -height * 1.42, length * .16, -height * .57);
    ctx.quadraticCurveTo(length * .02, -height * .75, -length * .2, -height * .74);
    ctx.fillStyle = "#f4efe3";
    ctx.fill();
    ctx.stroke();

    const bodyGradient = ctx.createLinearGradient(0, -height, 0, height);
    bodyGradient.addColorStop(0, "#fffdf6");
    bodyGradient.addColorStop(.48, "#f5f0e5");
    bodyGradient.addColorStop(1, "#dcd5c6");
    ctx.save();
    ctx.shadowColor = "rgba(31, 45, 35, .2)";
    ctx.shadowBlur = length * .12;
    ctx.shadowOffsetY = length * .035;
    bodyPath(length);
    ctx.fillStyle = bodyGradient;
    ctx.fill();
    ctx.restore();

    ctx.save();
    bodyPath(length);
    ctx.clip();
    ctx.fillStyle = fish.patch;
    ctx.beginPath();
    ctx.ellipse(length * .06, -height * .34, length * .14, height * .42, -.14, 0, Math.PI * 2);
    ctx.ellipse(-length * .25, height * .12, length * .075, height * .54, .12, 0, Math.PI * 2);
    ctx.ellipse(length * .37, -height * .03, length * .09, height * .32, .08, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha *= .2;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(.5, length * .008);
    for (let i = 0; i < 5; i += 1) {
      const x = -length * .12 + i * length * .065;
      ctx.beginPath();
      ctx.arc(x, height * .12, length * .045, .12, Math.PI * .78);
      ctx.stroke();
    }
    ctx.restore();

    bodyPath(length);
    ctx.strokeStyle = stroke;
    ctx.globalAlpha = fish.opacity * .72;
    ctx.stroke();
    ctx.globalAlpha = fish.opacity;

    ctx.beginPath();
    ctx.arc(length * .28, 0, height * .42, -1.12, 1.12);
    ctx.strokeStyle = "rgba(74, 74, 61, .38)";
    ctx.lineWidth = Math.max(.6, length * .009);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(length * .43, -height * .16, Math.max(1.2, length * .025), 0, Math.PI * 2);
    ctx.fillStyle = "#27342b";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(length * .437, -height * .18, Math.max(.45, length * .008), 0, Math.PI * 2);
    ctx.fillStyle = "#fffdf6";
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

/* ---------- pointer-driven liquid text ---------- */
(() => {
  const word = document.querySelector(".student-word");
  const displacement = document.querySelector("#student-liquid-filter feDisplacementMap");
  if (!word || !displacement || reduceMotion) return;

  let currentScale = 0;
  let targetScale = 0;
  let animationId = 0;

  function animateDisplacement() {
    currentScale += (targetScale - currentScale) * .22;
    displacement.setAttribute("scale", currentScale.toFixed(1));

    if (Math.abs(targetScale - currentScale) > .25) {
      animationId = requestAnimationFrame(animateDisplacement);
    } else {
      currentScale = targetScale;
      displacement.setAttribute("scale", String(targetScale));
      animationId = 0;
    }
  }

  function setDisplacement(event) {
    if (event.pointerType === "touch") return;
    const bounds = word.getBoundingClientRect();
    const position = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
    targetScale = 14 + 26 * (1 - Math.abs(position - .5) * 2);
    if (!animationId) animationId = requestAnimationFrame(animateDisplacement);
  }

  word.addEventListener("pointerenter", setDisplacement);
  word.addEventListener("pointermove", setDisplacement);
  word.addEventListener("pointerleave", () => {
    targetScale = 0;
    if (!animationId) animationId = requestAnimationFrame(animateDisplacement);
  });
})();

/* ---------- portfolio information assistant ---------- */
(() => {
  const panel = document.getElementById("assistantPanel");
  const toggle = document.getElementById("assistantToggle");
  const closeButton = document.querySelector(".assistant-close");
  const form = document.getElementById("assistantForm");
  const input = document.getElementById("assistantInput");
  const messages = document.getElementById("assistantMessages");

  if (!panel || !toggle || !closeButton || !form || !input || !messages) return;

  const publicLinks = {
    chess: { label: "Chess.com · Titanvsloser", href: "https://www.chess.com/member/Titanvsloser" },
    x: { label: "X · @sakshamzone", href: "https://x.com/sakshamzone" },
    github: { label: "GitHub · paudelsaksham", href: "https://github.com/paudelsaksham" },
  };

  function answerQuestion(question) {
    const query = question
      .toLowerCase()
      .replace(/[’']/g, "")
      .replace(/[^a-z0-9@.+ ]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const has = (...terms) => terms.some((term) => query.includes(term));

    if (has("daily365", "daily 365", "photo journal", "photo a day")) {
      return { text: "Daily365 is Saksham’s photo journal: he has been sharing a photo a day since October 2025." };
    }
    if (has("daily logs", "daily log", "handwritten notes")) {
      return { text: "Daily logs is Saksham’s collection of handwritten notes, starting from Asoj 10." };
    }
    if (has("periodic table", "118 elements")) {
      return { text: "Saksham built a keyboard-friendly periodic table with all 118 elements, element details, search, and a study mode." };
    }
    if (has("playground", "chess bot", "piano project", "equalizer", "clock project")) {
      return { text: "His playground has four experiments: a chess game against a bot, a world clock, a piano, and a YouTube equalizer." };
    }
    if (has("github", "paudelsaksham")) {
      return { text: "Here is Saksham’s public GitHub profile.", links: [publicLinks.github] };
    }
    if (has("chess.com", "titanvsloser")) {
      return { text: "Here is Saksham’s public Chess.com profile.", links: [publicLinks.chess] };
    }
    if (has("twitter", "x.com", "@sakshamzone", "sakshamzone") || /\bx\b/.test(query)) {
      return { text: "Here is Saksham’s public X profile.", links: [publicLinks.x] };
    }
    if (has("public links", "social profile", "contact", "reach", "where can i find", "find saksham")) {
      return { text: "These public profiles are listed on Saksham’s site.", links: Object.values(publicLinks) };
    }
    if (has("what can i ask", "what can you answer", "what do you know")) {
      return { text: "Ask me about Saksham’s interests, projects, grade, or public profiles. I don’t know anything beyond what he has shared on this site." };
    }
    if (has("age", "how old", "birthday", "date of birth")) {
      return { text: "Saksham’s age and birthday aren’t shared here. The site says he is in grade 8." };
    }
    if (has("grade", "class", "school", "student")) {
      return { text: "Saksham is a grade 8 student. His school’s name isn’t shared on this site." };
    }
    if (has("where is he from", "where is saksham from", "where are you from", "country", "location", "nepal", "where does he live")) {
      return { text: "Saksham’s site describes him as a student in Nepal." };
    }
    if (has("like", "likes", "interest", "hobby", "hobbies", "for fun", "chess", "math", "web projects", "coding")) {
      return { text: "Saksham likes playing chess, solving math problems, and building small projects for the web." };
    }
    if (has("project", "projects", "built", "build", "made", "created", "working on", "portfolio")) {
      return { text: "Saksham’s projects include Daily365, Daily logs, a keyboard-friendly periodic table, and four small playground experiments." };
    }
    if (has("who is saksham", "who is he", "what is his name", "his name", "tell me about saksham", "about saksham", "introduce saksham", "who are you")) {
      return { text: "Saksham Paudel is a grade 8 student in Nepal. He likes chess, math, and building small web projects." };
    }

    return { text: "I only answer from information Saksham has shared on this site. Try asking about his interests, projects, grade, or public profiles." };
  }

  function appendMessage(content, speaker) {
    const message = document.createElement("div");
    message.className = `assistant-message assistant-message--${speaker}`;
    const text = document.createElement("p");
    text.textContent = content.text;
    message.append(text);

    if (content.links) {
      const linkList = document.createElement("div");
      linkList.className = "assistant-message-links";
      content.links.forEach((item) => {
        const link = document.createElement("a");
        link.href = item.href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = item.label;
        linkList.append(link);
      });
      message.append(linkList);
    }

    messages.append(message);
    messages.scrollTop = messages.scrollHeight;
  }

  function appendThinking() {
    const message = document.createElement("div");
    message.className = "assistant-message assistant-message--bot assistant-thinking";
    message.setAttribute("role", "status");
    message.append(document.createTextNode("Thinking"));

    const dots = document.createElement("span");
    dots.className = "assistant-thinking-dots";
    dots.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 3; i += 1) {
      dots.append(document.createElement("span"));
    }
    message.append(dots);
    messages.append(message);
    messages.scrollTop = messages.scrollHeight;
    return message;
  }

  function submitQuestion(question) {
    const trimmed = question.trim();
    if (!trimmed) return;
    appendMessage({ text: trimmed }, "user");
    const reply = answerQuestion(trimmed);
    const thinking = appendThinking();
    window.setTimeout(() => {
      thinking.remove();
      appendMessage(reply, "bot");
    }, 500);
  }

  function setOpen(isOpen, restoreFocus = false) {
    panel.hidden = !isOpen;
    toggle.setAttribute("aria-expanded", String(isOpen));
    if (isOpen) input.focus();
    else if (restoreFocus) toggle.focus();
  }

  toggle.addEventListener("click", () => setOpen(panel.hidden));
  closeButton.addEventListener("click", () => setOpen(false, true));
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    submitQuestion(input.value);
    input.value = "";
    input.focus();
  });
  panel.querySelector(".assistant-suggestions")?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-assistant-question]");
    if (!button) return;
    submitQuestion(button.dataset.assistantQuestion || "");
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden) setOpen(false, true);
  });
})();
