const menuBtn = document.getElementById("menu-btn");
const mobileMenu = document.getElementById("mobile-menu");

if (menuBtn && mobileMenu) {
  menuBtn.addEventListener("click", () => {
    const isOpen = mobileMenu.classList.toggle("hidden") === false;
    menuBtn.setAttribute("aria-expanded", String(isOpen));
  });
}

const themeToggle = document.getElementById("theme-toggle");

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const isDark = document.documentElement.classList.toggle("dark");
    localStorage.setItem("theme", isDark ? "dark" : "light");
    themeToggle.classList.remove("is-swapping");
    void themeToggle.offsetWidth; // restart animation
    themeToggle.classList.add("is-swapping");
  });
  themeToggle.addEventListener("animationend", (e) => {
    if (e.target.closest("svg")) themeToggle.classList.remove("is-swapping");
  });
}

/* ---------- Motion helpers ---------- */
const root = document.documentElement;
const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
const supportsViewTransitions =
  typeof CSS !== "undefined" &&
  typeof CSS.supports === "function" &&
  CSS.supports("view-transition-name: none");

/* ---------- Fallback page transitions (no cross-document VT) ---------- */
if (!supportsViewTransitions) {
  root.classList.add("no-vt");

  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (reducedMotionQuery.matches) return;
    const link = e.target.closest && e.target.closest("a[href]");
    if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || !/\.html$/i.test(url.pathname)) return;
    if (url.pathname === location.pathname && url.search === location.search) return;
    e.preventDefault();
    root.classList.add("is-leaving");
    setTimeout(() => {
      location.href = url.href;
    }, 180);
  });
}

// Always reset on pageshow so Back/Forward (bfcache) never shows a blank page.
window.addEventListener("pageshow", () => {
  root.classList.remove("is-leaving");
});

/* ---------- Seminars timeline hooks ---------- */
const timelineList = document.querySelector("main ul.space-y-3");
if (timelineList && /seminars/i.test(location.pathname + document.title)) {
  timelineList.classList.add("timeline");
  timelineList.querySelectorAll(":scope > li").forEach((li) => {
    if (li.className.includes("border-sky-500")) li.classList.add("featured");
  });
}

/* ---------- Card hooks ---------- */
document
  .querySelectorAll(
    "main article, main .rounded-xl.border, main li.rounded-lg, main li.rounded-xl"
  )
  .forEach((el) => el.classList.add("card"));

/* ---------- Staggered entrance reveal ---------- */
(function initReveal() {
  if (reducedMotionQuery.matches || !("IntersectionObserver" in window)) return;

  const targets = [];
  document.querySelectorAll("main > section").forEach((section) => {
    const parts = section.matches(".grid") ? [section] : Array.from(section.children);
    parts.forEach((child) => {
      if (child === section || child.matches("ul, .grid")) {
        Array.from(child.children).forEach((c) => targets.push(c));
      } else {
        targets.push(child);
      }
    });
  });
  if (!targets.length) return;

  targets.forEach((el) => el.classList.add("reveal"));
  root.classList.add("js-reveal");

  const STAGGER = 60;
  const finish = (el) => {
    el.classList.remove("reveal", "in");
    el.style.removeProperty("transition-delay");
  };
  const show = (batch) => {
    batch.forEach((el, i) => {
      const delay = Math.min(i, 8) * STAGGER;
      el.style.transitionDelay = delay + "ms";
      el.classList.add("in");
      setTimeout(() => finish(el), delay + 700);
    });
  };

  const io = new IntersectionObserver(
    (entries) => {
      const batch = entries
        .filter((en) => en.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        .map((en) => en.target);
      batch.forEach((el) => io.unobserve(el));
      if (batch.length) show(batch);
    },
    { threshold: 0.08, rootMargin: "0px 0px -4% 0px" }
  );
  targets.forEach((el) => io.observe(el));

  // Safety net: never leave content hidden if something is slow or stuck.
  setTimeout(() => {
    targets.forEach((el) => {
      if (el.classList.contains("reveal")) {
        io.unobserve(el);
        el.classList.add("in");
        setTimeout(() => finish(el), 700);
      }
    });
  }, 2500);
})();
