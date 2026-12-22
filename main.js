import { initConfigurator } from "./configurator.js";

const video = document.querySelector(".hero-video");
const toggle = document.querySelector(".nav-toggle");
const menu = document.querySelector("#mobile-menu");
const subnav = document.querySelector("#subnav");
const hero = document.querySelector(".hero");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (video) {
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.volume = 0;
  const pauseBtn = document.querySelector(".hero-pause");
  const tryPlay = () => {
    const p = video.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
  };
  const syncPause = () => {
    if (!pauseBtn) return;
    const paused = video.paused;
    pauseBtn.classList.toggle("is-paused", paused);
    pauseBtn.setAttribute("aria-label", paused ? "Play video" : "Pause video");
  };
  if (pauseBtn) {
    pauseBtn.addEventListener("click", () => {
      if (video.paused) tryPlay();
      else video.pause();
      syncPause();
    });
    video.addEventListener("play", syncPause);
    video.addEventListener("pause", syncPause);
  }
  if (reduceMotion) {
    video.pause();
    video.removeAttribute("autoplay");
    syncPause();
  } else {
    tryPlay();
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) tryPlay();
    });
  }
}

if (toggle && menu) {
  const setOpen = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menu.hidden = !open;
  };
  toggle.addEventListener("click", () => setOpen(menu.hidden));
  menu.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setOpen(false)));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setOpen(false);
  });
}

if (subnav && hero) {
  const syncSubnav = () => {
    const pastHero = window.scrollY >= hero.offsetHeight - 8;
    subnav.classList.toggle("is-visible", pastHero);
  };
  syncSubnav();
  window.addEventListener("scroll", syncSubnav, { passive: true });
  window.addEventListener("resize", syncSubnav);
}

const revealItems = [...document.querySelectorAll("[data-reveal]")];
if (revealItems.length) {
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach((item) => item.classList.add("is-in"));
  } else {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.15 });
    revealItems.forEach((item) => observer.observe(item));
  }
}

// Photos open up as they enter, then drift slowly inside their frame.
const frames = [...document.querySelectorAll("[data-photo-motion]")];
if (frames.length && !reduceMotion) {
  let queued = false;
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const moveFrames = () => {
    queued = false;
    const vh = window.innerHeight;
    const boxes = frames.map((frame) => frame.getBoundingClientRect());
    boxes.forEach((box, i) => {
      if (box.bottom < -200 || box.top > vh + 200) return;
      const entered = clamp((vh - box.top) / (vh * 0.7), 0, 1);
      const open = 1 - Math.pow(1 - entered, 3);
      const drift = clamp((box.top + box.height / 2 - vh / 2) / ((vh + box.height) / 2), -1, 1);
      frames[i].style.setProperty("--open", open.toFixed(4));
      frames[i].style.setProperty("--drift", (-drift).toFixed(4));
    });
  };
  const queueFrames = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(moveFrames);
  };
  moveFrames();
  window.addEventListener("scroll", queueFrames, { passive: true });
  window.addEventListener("resize", queueFrames);
}

if (document.querySelector("#configure")) initConfigurator();
