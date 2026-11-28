const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const root = document.documentElement;
root.classList.add("js");

const film = document.querySelector(".hero video");
if (film) {
  const wide = matchMedia("(min-width: 900px)").matches;
  const net = navigator.connection || {};
  const slow = net.saveData || /(^|-)(2g|3g)$/.test(net.effectiveType || "");
  const base = film.dataset.src + (wide ? "-ancha" : "-movil");
  const v = film.dataset.v || "";
  film.poster = base + ".jpg" + v;
  if (!reduced) {
    film.muted = true;
    const hevc = film.canPlayType('video/mp4; codecs="hvc1.1.6.L120.90"') === "probably";
    const pick = slow && !wide ? film.dataset.src + "-ligera" : base + (hevc ? "-hevc" : "");
    film.addEventListener("error", () => { if (film.src.includes("-hevc")) { film.src = base + ".mp4" + v; film.play().catch(() => {}); } });
    film.src = pick + ".mp4" + v;
    const play = () => film.play().catch(() => {});
    new IntersectionObserver(([e]) => (e.isIntersecting ? play() : film.pause())).observe(film);
    addEventListener("touchstart", () => film.paused && play(), { once: true, passive: true }); // ahorro de energía en iPhone
  }
}

const solid = () => root.classList.toggle("scrolled", scrollY > 40);
addEventListener("scroll", solid, { passive: true });
solid();

const menu = document.querySelector(".menu");
menu.addEventListener("toggle", () => root.classList.toggle("menu-open", menu.open));
menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => (menu.open = false)));
addEventListener("keydown", (e) => e.key === "Escape" && (menu.open = false));

const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12 });
document.querySelectorAll(".rv").forEach((el) => io.observe(el));
