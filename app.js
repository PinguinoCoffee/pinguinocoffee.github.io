/* PinguinoCoffee sitelist — pulls every public site from the GitHub org at load time.
   Private repos never come back from the public API, so they are excluded by default. */

const ORG = "PinguinoCoffee";
const ORIGIN = "https://pinguinocoffee.github.io";
const API = `https://api.github.com/orgs/${ORG}/repos?type=public&per_page=100&sort=pushed`;

/* Shown only if the API is unreachable (offline / rate limited), so the page never flashes empty. */
const SEED = [
  {
    name: "byheart",
    html_url: "https://github.com/PinguinoCoffee/byheart",
    homepage: `${ORIGIN}/byheart/`,
    description:
      "By Heart (free edition): memorize speeches, poems, verses and scripts. Every premium feature unlocked, no account.",
    language: "TypeScript",
    has_pages: true,
    pushed_at: "2026-12-01T13:44:44Z",
  },
  {
    name: "BTR-Global",
    html_url: "https://github.com/PinguinoCoffee/BTR-Global",
    homepage: `${ORIGIN}/BTR-Global/`,
    description: "",
    language: "HTML",
    has_pages: true,
    pushed_at: "2026-11-12T19:33:28Z",
  },
  {
    name: "Broom-The-Room",
    html_url: "https://github.com/PinguinoCoffee/Broom-The-Room",
    homepage: `${ORIGIN}/Broom-The-Room/`,
    description: "",
    language: "HTML",
    has_pages: true,
    pushed_at: "2026-11-17T19:42:43Z",
  },
  {
    name: "Calender",
    html_url: "https://github.com/PinguinoCoffee/Calender",
    homepage: `${ORIGIN}/Calender/`,
    description: "",
    language: "HTML",
    has_pages: true,
    pushed_at: "2026-11-12T19:24:06Z",
  },
];

/* Repos that are not sites, or whose name reads badly when auto-prettified. */
const SKIP = new Set([".github", `${ORG.toLowerCase()}.github.io`]);
const TITLES = { byheart: "By Heart" };

const deck = document.getElementById("deck");
const empty = document.getElementById("empty");
const countEl = document.getElementById("count");
const statusEl = document.getElementById("status");
const stampEl = document.getElementById("stamp");

let sites = [];
let cards = [];
let active = 0;
let wheelLock = 0;

const titleOf = (name) => {
  if (TITLES[name]) return TITLES[name];
  return name
    .replace(/[-_]+/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

const hueOf = (name) => {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360;
  return h;
};

const urlOf = (repo) => {
  const home = (repo.homepage || "").trim();
  if (/^https?:\/\//i.test(home)) return home;
  if (repo.has_pages) return `${ORIGIN}/${repo.name}/`;
  return null;
};

const when = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};

function toSites(repos) {
  return repos
    .filter((r) => r && !SKIP.has(r.name.toLowerCase()))
    .map((r) => ({ ...r, url: urlOf(r) }))
    .filter((r) => r.url)
    .sort((a, b) => new Date(b.pushed_at || 0) - new Date(a.pushed_at || 0))
    .map((r) => ({
      name: r.name,
      title: titleOf(r.name),
      url: r.url,
      repo: r.html_url || `https://github.com/${ORG}/${r.name}`,
      description: (r.description || "").trim(),
      language: r.language || "Site",
      updated: when(r.pushed_at),
      hue: hueOf(r.name),
    }));
}

function build(list) {
  sites = list;
  cards = [];
  deck.textContent = "";

  if (!sites.length) {
    empty.hidden = false;
    countEl.textContent = "0 sites";
    return;
  }
  empty.hidden = true;

  sites.forEach((site, i) => {
    const a = document.createElement("a");
    a.className = "card";
    a.href = site.url;
    a.rel = "noopener";
    a.setAttribute("role", "listitem");
    a.dataset.index = String(i);
    a.setAttribute("aria-label", `${site.title} — open site`);

    const top = document.createElement("div");
    top.className = "card-top";
    const idx = document.createElement("span");
    idx.className = "idx";
    idx.textContent = String(i + 1).padStart(2, "0");
    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = site.language;
    top.append(idx, tag);

    const art = document.createElement("div");
    art.className = "card-art";
    art.setAttribute("aria-hidden", "true");
    art.textContent = site.title.slice(0, 1).toUpperCase();
    art.style.background = `linear-gradient(150deg, hsl(${site.hue} 62% 78%), hsl(${(site.hue + 38) % 360} 70% 60%))`;

    const h2 = document.createElement("h2");
    h2.className = "card-title";
    h2.textContent = site.title;

    const desc = document.createElement("p");
    desc.className = "card-desc";
    desc.textContent = site.description || `A ${site.language.toLowerCase()} project from the ${ORG} collection.`;

    const foot = document.createElement("div");
    foot.className = "card-foot";
    const meta = document.createElement("span");
    meta.textContent = site.updated;
    const go = document.createElement("span");
    go.className = "go";
    go.textContent = "open ↗";
    foot.append(meta, go);

    a.append(top, art, h2, desc, foot);
    a.addEventListener("focus", () => {
      const n = Number(a.dataset.index);
      if (n !== active) setActive(n);
    });
    a.addEventListener("click", (e) => {
      const n = Number(a.dataset.index);
      if (n !== active) {
        e.preventDefault();
        setActive(n);
      }
    });

    deck.append(a);
    cards.push(a);
  });

  countEl.textContent = `${sites.length} ${sites.length === 1 ? "site" : "sites"}`;
  active = Math.min(active, sites.length - 1);
  layout();
}

function layout() {
  const n = cards.length;
  const wide = window.innerWidth > 900;
  const stepX = wide ? 232 : 178;

  cards.forEach((card, i) => {
    const off = i - active;
    const dist = Math.abs(off);
    const dir = Math.sign(off);
    const x = off * stepX;
    const y = Math.pow(dist, 1.55) * 6;
    const z = -Math.min(dist, 6) * 175;
    const rotY = dir * Math.min(dist, 4) * -21; /* edges bend back toward the centre */
    const rotZ = dir * Math.min(dist, 4) * 1.6;
    const scale = Math.max(0.6, 1 - dist * 0.075);
    const visible = dist <= 4;

    card.style.transform = `translate3d(${x}px, ${y}px, ${z}px) rotateY(${rotY}deg) rotateZ(${rotZ}deg) scale(${scale})`;
    card.style.opacity = visible ? String(Math.max(0.22, 1 - dist * 0.19)) : "0";
    card.style.pointerEvents = visible ? "auto" : "none";
    card.style.zIndex = String(100 - dist);
    card.style.filter = dist === 0 ? "none" : `blur(${Math.min(dist * 0.7, 2)}px) brightness(${Math.max(0.5, 1 - dist * 0.16)})`;
    card.classList.toggle("is-active", off === 0);
    card.setAttribute("aria-current", off === 0 ? "true" : "false");
    card.tabIndex = dist <= 2 ? 0 : -1;
    if (off === 0) card.setAttribute("aria-label", `${sites[i].title}, ${sites[i].url} — open site`);
  });

  if (n) statusEl.textContent = `${active + 1} of ${n}`;
}

function setActive(i) {
  if (!cards.length) return;
  const n = cards.length;
  active = ((i % n) + n) % n;
  layout();
}

function openActive() {
  if (sites[active]) window.location.href = sites[active].url;
}

function step(delta) {
  setActive(active + delta);
}

/* ---------- input: keys ---------- */

window.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const onControl = e.target instanceof HTMLElement && /^(TEXTAREA|INPUT|SELECT)$/.test(e.target.tagName);

  switch (e.key) {
    case "ArrowRight":
    case "ArrowDown":
    case "PageDown":
      e.preventDefault();
      step(1);
      break;
    case "ArrowLeft":
    case "ArrowUp":
    case "PageUp":
      e.preventDefault();
      step(-1);
      break;
    case "Home":
      e.preventDefault();
      setActive(0);
      break;
    case "End":
      e.preventDefault();
      setActive(cards.length - 1);
      break;
    case "Enter":
      if (onControl) return;
      if (document.activeElement && document.activeElement.tagName === "A") return; /* let the link handle it */
      if (document.activeElement && document.activeElement.classList.contains("arrow")) return;
      e.preventDefault();
      openActive();
      break;
    default:
      break;
  }
});

/* ---------- input: wheel ---------- */

window.addEventListener(
  "wheel",
  (e) => {
    const target = e.target instanceof HTMLElement ? e.target : null;
    if (target && target.closest(".foot")) return;
    const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (Math.abs(d) < 4) return;
    /* never trap the page's own scroll on short screens */
    const pageScrolls = document.scrollingElement.scrollHeight - window.innerHeight > 4;
    if (pageScrolls && !(target && target.closest(".stage"))) return;
    e.preventDefault();
    const now = Date.now();
    if (now < wheelLock) return;
    wheelLock = now + 190;
    step(d > 0 ? 1 : -1);
  },
  { passive: false }
);

/* touch: horizontal swipe, same rule as the wheel */
let touchStart = null;
window.addEventListener("touchstart", (e) => {
  touchStart = e.touches[0] ? e.touches[0].clientX : null;
}, { passive: true });
window.addEventListener("touchend", (e) => {
  if (touchStart === null || !e.changedTouches[0]) return;
  const dx = e.changedTouches[0].clientX - touchStart;
  touchStart = null;
  if (Math.abs(dx) > 42) step(dx < 0 ? 1 : -1);
}, { passive: true });

/* ---------- arrows ---------- */

document.getElementById("prev").addEventListener("click", () => step(-1));
document.getElementById("next").addEventListener("click", () => step(1));

let resizeTimer = 0;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(layout, 90);
});

/* ---------- boot ---------- */

stampEl.textContent = `updated ${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;

build(toSites(SEED));

fetch(API, { headers: { Accept: "application/vnd.github+json" } })
  .then((r) => {
    if (!r.ok) throw new Error(`GitHub responded ${r.status}`);
    return r.json();
  })
  .then((repos) => {
    if (!Array.isArray(repos)) throw new Error("Unexpected payload");
    const live = toSites(repos);
    if (!live.length) throw new Error("No public sites returned");
    statusEl.textContent = "";
    build(live);
  })
  .catch(() => {
    statusEl.textContent = "showing cached list";
  });
