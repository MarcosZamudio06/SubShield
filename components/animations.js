const animeCdnUrl = "https://cdn.jsdelivr.net/npm/animejs@3.2.2/lib/anime.es.js";
let animePromise;

function shouldReduceMotion() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

async function getAnime() {
  if (!animePromise) {
    animePromise = import(animeCdnUrl)
      .then((module) => module.default ?? module)
      .catch(() => null);
  }

  return animePromise;
}

export async function animateDashboardView(root) {
  if (shouldReduceMotion()) {
    return;
  }

  const anime = await getAnime();
  root.dataset.animationEngine = anime ? "animejs" : "static";
  if (!anime) {
    return;
  }

  const targets = root.querySelectorAll(
    ".topbar, .metric-card, .panel, .assistant-command-center, .subscription-card, .bank-card, .monitoring-item, .insight-card",
  );

  if (targets.length) {
    anime.remove(targets);
    anime({
      targets,
      opacity: [0, 1],
      translateY: [12, 0],
      scale: [0.985, 1],
      duration: 520,
      delay: anime.stagger(42),
      easing: "easeOutCubic",
    });
  }

  animateBlueprintHero(root, anime);
}

export async function animateActionFeedback(target) {
  if (!target || shouldReduceMotion()) {
    return;
  }

  const anime = await getAnime();
  if (!anime) {
    return;
  }

  anime.remove(target);
  anime({
    targets: target,
    scale: [1, 0.97, 1],
    duration: 220,
    easing: "easeOutQuad",
  });
}

function animateBlueprintHero(root, anime) {
  const blueprint = root.querySelector(".ai-blueprint");
  if (!blueprint) {
    return;
  }

  const lines = blueprint.querySelectorAll(".blueprint-line");
  const cards = blueprint.querySelectorAll(".blueprint-card");
  const gears = blueprint.querySelectorAll(".blueprint-gear");
  const tags = blueprint.querySelectorAll(".blueprint-tags span");
  const signals = blueprint.querySelectorAll(".blueprint-signal");
  const timeline = blueprint.querySelector(".blueprint-timeline");
  const cursor = blueprint.querySelector(".timeline-cursor");
  const movingTargets = [...lines, ...cards, ...gears, ...tags, ...signals, cursor].filter(Boolean);

  anime.remove(movingTargets);

  if (lines.length) {
    anime.set(lines, {
      opacity: 0.12,
      strokeDashoffset: anime.setDashoffset,
    });

    anime({
      targets: lines,
      strokeDashoffset: [anime.setDashoffset, 0],
      opacity: [0.1, 0.92],
      duration: 2100,
      delay: anime.stagger(18),
      easing: "easeInOutSine",
    });
  }

  if (tags.length) {
    anime({
      targets: tags,
      opacity: [0, 1],
      translateY: [8, 0],
      duration: 680,
      delay: anime.stagger(70, { start: 360 }),
      easing: "easeOutCubic",
    });
  }

  if (cards.length) {
    anime({
      targets: cards,
      translateY: [-5, 5],
      duration: 3800,
      delay: anime.stagger(220),
      direction: "alternate",
      loop: true,
      easing: "easeInOutSine",
    });
  }

  if (gears.length) {
    anime({
      targets: gears,
      rotate: "1turn",
      duration: 9800,
      delay: anime.stagger(280),
      loop: true,
      easing: "linear",
    });
  }

  if (signals.length) {
    anime({
      targets: signals,
      scale: [0.75, 1.7],
      opacity: [0.25, 0.95],
      duration: 1600,
      delay: anime.stagger(190),
      direction: "alternate",
      loop: true,
      easing: "easeInOutSine",
    });
  }

  if (timeline && cursor) {
    requestAnimationFrame(() => {
      const distance = Math.max(0, timeline.clientWidth - cursor.clientWidth - 32);

      anime({
        targets: cursor,
        translateX: [0, distance],
        duration: 4200,
        direction: "alternate",
        loop: true,
        easing: "easeInOutSine",
      });
    });
  }
}
