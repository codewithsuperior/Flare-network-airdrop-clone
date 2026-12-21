// ---------- FlareDrops data: 36 drops, every 30 days from 2023-03-17 ----------
function buildDrops() {
  const drops = [];
  const start = new Date(Date.UTC(2023, 2, 17));
  for (let i = 0; i < 36; i++) {
    const d = new Date(start);
    d.setUTCDate(d.getUTCDate() + i * 30);
    drops.push({
      label: d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }),
      amount: i === 35 ? "584m" : "676m",
    });
  }
  return drops;
}

const DROPS = buildDrops();

// Timeline segments (one per drop)
const timeline = document.getElementById("timeline");
if (timeline) {
  timeline.innerHTML = DROPS.map(() => '<span class="seg"></span>').join("");
}

// Drops grid (all claimed -> struck through)
const list = document.getElementById("dropsList");
if (list) {
  list.innerHTML = DROPS.map(
    (d) =>
      `<li class="drop"><span class="date">${d.label}</span>` +
      `<span class="amt"><img src="assets/img/flare-mark-disc.svg" alt="" />${d.amount}</span></li>`
  ).join("");
}

// ---------- YouTube facades: click to load the real embed ----------
document.querySelectorAll(".yt[data-ytid]").forEach((yt) => {
  const play = () => {
    const id = yt.dataset.ytid;
    const iframe = document.createElement("iframe");
    iframe.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0";
    iframe.title = yt.getAttribute("aria-label") || "YouTube video";
    iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
    iframe.allowFullscreen = true;
    iframe.className = "yt-frame";
    yt.classList.add("playing");
    yt.innerHTML = "";
    yt.appendChild(iframe);
  };
  yt.addEventListener("click", play);
  yt.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); play(); }
  });
});

// ---------- Mobile menu ----------
const menuToggle = document.getElementById("menuToggle");
const mainNav = document.querySelector(".main-nav");
if (menuToggle) {
  menuToggle.addEventListener("click", () => {
    const open = mainNav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(open));
  });
}

// Mega-menu: click to expand on mobile
document.querySelectorAll(".nav-trigger").forEach((trigger) => {
  trigger.addEventListener("click", (e) => {
    const mega = trigger.nextElementSibling;
    if (!mega || !mega.classList.contains("mega")) return;
    if (window.matchMedia("(max-width: 900px)").matches) {
      e.preventDefault();
      const willOpen = !mega.classList.contains("open");
      document.querySelectorAll(".mega.open").forEach((m) => m.classList.remove("open"));
      if (willOpen) mega.classList.add("open");
      trigger.setAttribute("aria-expanded", String(willOpen));
    }
  });
});

// ---------- High-contrast toggle ----------
const contrastToggle = document.getElementById("contrastToggle");
if (localStorage.getItem("hc") === "1") document.body.classList.add("hc");
if (contrastToggle) {
  contrastToggle.addEventListener("click", () => {
    const on = document.body.classList.toggle("hc");
    localStorage.setItem("hc", on ? "1" : "0");
  });
}

// ---------- TOC scroll-spy ----------
const tocLinks = document.querySelectorAll(".toc nav a");
const sections = [...tocLinks]
  .map((a) => document.querySelector(a.getAttribute("href")))
  .filter(Boolean);
if (sections.length) {
  const spy = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          tocLinks.forEach((a) =>
            a.classList.toggle("is-active", a.getAttribute("href") === "#" + entry.target.id)
          );
        }
      });
    },
    { rootMargin: "-20% 0px -70% 0px" }
  );
  sections.forEach((s) => spy.observe(s));
}
