// lo del 31 desaparece solo pasada la noche (mismo criterio que main.js)
const tonight = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", year: "numeric", month: "2-digit", day: "2-digit" }).format(Date.now() - 6 * 36e5);
document.querySelectorAll(".lp [data-hasta]").forEach((el) => el.dataset.hasta < tonight && el.remove());
// la barra de abajo aparece cuando los botones de arriba ya no se ven
const d = document.querySelector('.lp .dock'), a = document.querySelector('main a.pill');
if (d && a) new IntersectionObserver(([e]) => d.classList.toggle('off', e.isIntersecting)).observe(a);
