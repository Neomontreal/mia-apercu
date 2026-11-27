const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const root = document.documentElement;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const $$ = (s) => [...document.querySelectorAll(s)];

const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

if (!reduced) $$("[data-rise]").forEach((el) => {
  let k = 0;
  const walk = (node) => [...node.childNodes].forEach((n) => {
    if (n.nodeType !== 3) return walk(n);
    const frag = document.createDocumentFragment();
    n.textContent.split(/(\s+)/).forEach((part) => {
      if (!part.trim()) return frag.append(part);
      const w = document.createElement("span"), i = document.createElement("i");
      w.className = "w"; w.style.setProperty("--k", k++); i.textContent = part; w.append(i); frag.append(w);
    });
    n.replaceWith(frag);
  });
  walk(el);
});

const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.15 });
$$(".rv, [data-rise]").forEach((el) => io.observe(el));

const scrubs = $$("[data-scrub]").map((el) => {
  const words = el.textContent.trim().split(/[ \n]+/);
  el.setAttribute("aria-label", words.join(" "));
  el.innerHTML = words.map((w) => `<span aria-hidden="true">${w.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</span>`).join(" ");
  return { el, spans: [...el.children] };
});

const intro = document.getElementById("build");
const giant = document.querySelector(".giant");
const cards = $$("[data-card]");

const tour = document.getElementById("nuit"), run = tour.querySelector(".tour-run");
const stops = $$("[data-stop]"), shots = stops.map((s) => s.querySelector(".shot")), go = $$("[data-go]");
const rail = tour.querySelector(".rail");
const HOLD = 0.42, END = 0.6, T = stops.length - 1 + END, ease = (t) => t * t * (3 - 2 * t);
let shown = 0, target = 0, last = 0, moving = false, on = -1;
function render(p) {
  const t = p * T, n = stops.length;
  let i = Math.floor(t), f = t - i, k = 0;
  if (i >= n - 1) { i = n - 1; f = 0; } else if (f > HOLD) k = ease((f - HOLD) / (1 - HOLD));
  const hold = i < n - 1 ? Math.min(1, f / HOLD) : clamp((t - i) / END);
  shots.forEach((el, j) => {
    let o = 0, z = 1;
    if (j === i) { z = 1 + 0.07 * hold + 0.34 * k; o = 1 - smooth(0.8, 1, k); }
    else if (j === i + 1 && k > 0) { z = 1.14 - 0.14 * k; o = k >= 1 ? 1 : smooth(0.15, 0.8, k); }
    el.style.setProperty("--o", o.toFixed(3));
    el.firstElementChild.style.setProperty("--z", z.toFixed(4));
  });
  const active = k < 0.14 ? i : k > 0.86 ? i + 1 : -1;
  if (active !== on) { on = active; stops.forEach((s, j) => s.classList.toggle("on", j === active)); }
  const at = k < 0.5 ? i : i + 1;
  go.forEach((b, j) => (j === at ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current")));
  rail.style.setProperty("--r", p.toFixed(4));
}
const glide = (ts) => { // inercia de ~150 ms: la cámara se desliza detrás del dedo
  const dt = last ? Math.min(64, ts - last) : 16; last = ts;
  shown += (target - shown) * (1 - Math.exp(-dt / 150));
  if (Math.abs(target - shown) < 1e-4) shown = target;
  render(shown);
  if (shown !== target) requestAnimationFrame(glide); else { moving = false; last = 0; }
};
if (!reduced) { tour.classList.add("live"); render(0); }
go.forEach((b) => b.addEventListener("click", () => {
  const top = run.getBoundingClientRect().top + scrollY;
  scrollTo({ top: top + (Number(b.dataset.go) / T) * (run.offsetHeight - innerHeight) + 2, behavior: "smooth" });
}));

const count = document.querySelector("[data-count]");
if (count) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto" }).format(new Date());
  const days = Math.round((Date.parse("2026-12-08") - Date.parse(today)) / 864e5);
  if (days > 0) { count.querySelector("b").textContent = days; count.querySelector("span").textContent = count.dataset[days === 1 ? "one" : "many"]; count.hidden = false; }
}

let raf = 0;
function frame() {
  raf = 0;
  const vh = innerHeight, max = root.scrollHeight - vh;
  root.style.setProperty("--page", max > 0 ? (scrollY / max).toFixed(4) : 0);
  const ir = intro.getBoundingClientRect();
  root.classList.toggle("past-intro", ir.bottom < vh * 0.5);
  if (!reduced) {
    const p = clamp(-ir.top / Math.max(1, ir.height - vh)), flat = intro.classList.contains("no3d");
    const set = (k, v) => intro.style.setProperty(k, v.toFixed(4));
    set("--m", flat ? 1 : smooth(0.42, 0.57, p));
    set("--s", flat ? smooth(0, 0.3, p) * 0.4 + 0.6 : smooth(0.43, 0.66, p));
    set("--t", flat ? 1 : smooth(0.6, 0.74, p));
    set("--h", smooth(0.74, 0.97, p));
  }

  scrubs.forEach(({ el, spans }) => {
    const r = el.getBoundingClientRect();
    const p = reduced ? 1 : clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35));
    const n = Math.round(p * spans.length);
    spans.forEach((s, i) => s.classList.toggle("lit", i < n));
  });

  if (!reduced) {
    const r = run.getBoundingClientRect();
    target = clamp(-r.top / Math.max(1, r.height - vh));
    if (!moving && Math.abs(target - shown) > 1e-4) { moving = true; requestAnimationFrame(glide); }
    for (let i = 0; i < cards.length - 1; i++) {
      const a = cards[i].getBoundingClientRect(), b = cards[i + 1].getBoundingClientRect();
      cards[i].style.setProperty("--cover", clamp(1 - (b.top - a.top) / a.height).toFixed(3));
    }
  }

  if (giant && !reduced) {
    const r = giant.getBoundingClientRect();
    giant.style.setProperty("--g", clamp((vh - r.top) / (vh + r.height)).toFixed(4));
  }
}
const ask = () => { if (!raf) raf = requestAnimationFrame(frame); };
addEventListener("scroll", ask, { passive: true });
addEventListener("resize", ask);
frame();
addEventListener("load", ask); // build3d.js marca el modo de la intro después de este script
