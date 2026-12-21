// ---------- FlareDrops data ----------
// 36 monthly drops, every 30 days from 2023-03-17. 676m each, final one 584m.
function buildDrops() {
  const drops = [];
  const start = new Date(Date.UTC(2023, 2, 17)); // Mar 17, 2023
  for (let i = 0; i < 36; i++) {
    const d = new Date(start);
    d.setUTCDate(d.getUTCDate() + i * 30);
    const last = i === 35;
    drops.push({
      year: d.getUTCFullYear(),
      label: d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }),
      amount: last ? "584m" : "676m",
    });
  }
  return drops;
}

const DROPS = buildDrops();
const listEl = document.getElementById("dropsList");

function renderDrops(year) {
  const rows = DROPS.filter((d) => d.year === Number(year));
  if (!rows.length) {
    listEl.innerHTML = '<li class="drops-empty">No drops found for this year.</li>';
    return;
  }
  listEl.innerHTML = rows
    .map(
      (d) =>
        `<li class="drop-row"><span class="date">${d.label}</span><span class="amount">${d.amount}</span></li>`
    )
    .join("");
}

// Year tabs
const tabs = document.querySelectorAll(".year-tab");
tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabs.forEach((t) => {
      t.classList.remove("is-active");
      t.setAttribute("aria-selected", "false");
    });
    tab.classList.add("is-active");
    tab.setAttribute("aria-selected", "true");
    renderDrops(tab.dataset.year);
  });
});
renderDrops("2023");

// ---------- Mobile menu toggle ----------
const menuToggle = document.getElementById("menuToggle");
const mainNav = document.querySelector(".main-nav");
menuToggle.addEventListener("click", () => {
  const open = mainNav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(open));
});

// ---------- Mega-menu accessibility (click to expand triggers) ----------
document.querySelectorAll(".nav-trigger").forEach((trigger) => {
  trigger.addEventListener("click", (e) => {
    const mega = trigger.nextElementSibling;
    if (!mega || !mega.classList.contains("mega")) return;
    // On mobile, toggle open class; on desktop hover handles it.
    const isMobile = window.matchMedia("(max-width: 900px)").matches;
    if (isMobile) {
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
contrastToggle.addEventListener("click", () => {
  const on = document.body.classList.toggle("hc");
  localStorage.setItem("hc", on ? "1" : "0");
});

// ---------- Active TOC link on scroll ----------
const tocLinks = document.querySelectorAll(".toc a");
const sections = [...tocLinks].map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
const spy = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        tocLinks.forEach((a) =>
          a.style.setProperty("color", a.getAttribute("href") === "#" + entry.target.id ? "var(--pink)" : "")
        );
      }
    });
  },
  { rootMargin: "-40% 0px -55% 0px" }
);
sections.forEach((s) => spy.observe(s));
