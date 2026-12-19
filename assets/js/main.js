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

// Eventos pasados: desaparecen solos a las 6:00 del día siguiente (hora de Montreal). Cada tarjeta lleva data-hasta="AAAA-MM-DD".
const tonight = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", year: "numeric", month: "2-digit", day: "2-digit" }).format(Date.now() - 6 * 36e5);
document.querySelectorAll("[data-hasta]").forEach((el) => el.dataset.hasta < tonight && el.remove());
const weekend = document.querySelector("#a-venir .finde");
if (weekend && weekend.children.length === 1) Object.assign(weekend.style, { gridTemplateColumns: "1fr", maxWidth: innerWidth >= 900 ? "880px" : "230px" });
// más de 2 noches: las 2 próximas a la vista; el resto asomando con degradado y «Ver más»
if (weekend && weekend.children.length > 2) {
  const lang = document.documentElement.lang.slice(0, 2), t = { es: ["Ver más", "Ver menos"], en: ["See more", "See less"] }[lang] || ["Voir plus", "Voir moins"];
  const rest = document.createElement("div"), btn = document.createElement("button");
  rest.className = "finde mas"; rest.id = "mas-noches"; rest.inert = true; rest.setAttribute("aria-hidden", "true");
  rest.append(...[...weekend.children].slice(2));
  btn.type = "button"; btn.className = "vermas"; btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-controls", "mas-noches");
  btn.innerHTML = `<span>${t[0]}</span><i aria-hidden="true"></i>`;
  weekend.after(rest, btn);
  btn.addEventListener("click", () => {
    const open = rest.classList.toggle("open");
    rest.inert = !open; rest.setAttribute("aria-hidden", String(!open));
    rest.style.maxHeight = open ? rest.scrollHeight + "px" : "";
    btn.setAttribute("aria-expanded", String(open)); btn.firstChild.textContent = t[+open];
  });
}
if (weekend && !weekend.children.length) document.querySelectorAll("#a-venir .caps").forEach((el) => el.remove()), weekend.remove();
// quien abra la página de un evento que ya pasó llega a la lista de eventos
if (location.pathname.includes("evenement-")) {
  for (const s of document.querySelectorAll('script[type="application/ld+json"]')) {
    const e = JSON.parse(s.textContent);
    if (e["@type"] === "Event" && e.startDate.slice(0, 10) < tonight) location.replace("evenements.html");
  }
}

// Mapa del barrio: se inserta el SVG para animarlo cuando entra en pantalla.
const mapa = document.querySelector(".mapa");
if (mapa) {
  const img = mapa.querySelector("img");
  fetch(img.src).then((r) => (r.ok ? r.text() : Promise.reject())).then((svg) => {
    mapa.innerHTML = svg;
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { mapa.classList.add("vu"); o.disconnect(); } }, { threshold: 0.25 }).observe(mapa);
  }).catch(() => {}); // si falla, queda la imagen
}

// de dónde llega la visita (Instagram, TikTok…): viaja en los enlaces hasta la reserva, sin guardar nada
const from = new URLSearchParams(location.search).get("utm_source");
if (["instagram", "tiktok", "facebook", "google"].includes(from)) document.querySelectorAll("a[href]").forEach((a) => {
  const u = new URL(a.href, location.href);
  if (u.host === location.host || u.host === "equipe.miamtl.com") { u.searchParams.set("utm_source", from); a.href = u.href; }
});
