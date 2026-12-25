// Landing y Año Nuevo: próximo evento automático, desvanecido del video al bajar y retiro de lo ya pasado.
// La fecha cambia a las 6:00 (hora de Montreal), como en main.js.
const tonight = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit' }).format(Date.now() - 6 * 36e5);
document.querySelectorAll('.lp [data-hasta]').forEach((el) => el.dataset.hasta < tonight && el.remove());

const T = {
  fr: { loc: 'fr-CA', now: 'Ce soir', weekly: 'Fête latine', q: '' },
  es: { loc: 'es', now: 'Hoy', weekly: 'Fiesta latina', q: '&lang=es' },
  en: { loc: 'en-CA', now: 'Tonight', weekly: 'Latin party', q: '&lang=en' },
};

// próximo viernes o sábado (noches fijas), contando hoy
function weekly() {
  const d = new Date(tonight + 'T12:00:00Z');
  while (![5, 6].includes(d.getUTCDay())) d.setUTCDate(d.getUTCDate() + 1);
  return { fecha: d.toISOString().slice(0, 10) };
}

const buttons = document.querySelectorAll('[data-proximo]');
if (buttons.length) {
  const list = await fetch(new URL('../prochaines.json', import.meta.url), { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : [])).catch(() => []);
  const ev = list.filter((e) => e.fecha >= tonight).sort((a, b) => a.fecha.localeCompare(b.fecha))[0] || weekly();
  for (const a of buttons) {
    const lang = a.dataset.proximo, t = T[lang] || T.fr;
    const day = ev.fecha === tonight ? t.now : new Intl.DateTimeFormat(t.loc, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(ev.fecha + 'T12:00:00Z'));
    const small = Object.assign(document.createElement('small'), { textContent: day });
    a.replaceChildren(small, ev[lang] || t.weekly);
    a.href = ev.url || `https://equipe.miamtl.com/reserver?date=${ev.fecha}${t.q}`;
  }
}

// al bajar, el video se desvanece (solo en pantallas angostas y si la persona no pidió menos movimiento)
const video = document.querySelector('.lp .hero video');
if (video && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const narrow = matchMedia('(max-width: 899px)');
  let waiting = false;
  const paint = () => {
    waiting = false;
    const k = narrow.matches ? Math.min(1, scrollY / (video.parentElement.offsetHeight * 0.9)) : 0;
    video.style.opacity = 1 - k;
    video.style.transform = `translateY(${k * 18}%) scale(${1 + k * 0.08})`;
    if (k >= 1) video.pause(); else if (video.paused) video.play().catch(() => {});
  };
  addEventListener('scroll', () => { if (!waiting) { waiting = true; requestAnimationFrame(paint); } }, { passive: true });
}
