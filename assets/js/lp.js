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
const grid = document.querySelector('[data-lista]');
const dayName = (ev, t) => (ev.fecha === tonight ? t.now : new Intl.DateTimeFormat(t.loc, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(ev.fecha + 'T12:00:00Z')));
const link = (ev, t) => ev.url || `https://equipe.miamtl.com/reserver?date=${ev.fecha}${t.q}`;
if (buttons.length || grid) {
  const list = await fetch(new URL('../prochaines.json', import.meta.url), { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : [])).catch(() => []);
  const next = list.filter((e) => e.fecha >= tonight).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const ev = next[0] || weekly();

  // abajo: solo las tres próximas con afiche; si no queda ninguna, se deja el enlace a la lista
  if (grid && next.length) {
    const lang = grid.dataset.lista, t = T[lang] || T.fr;
    grid.replaceChildren(...next.slice(0, 3).map((e) => {
      const a = Object.assign(document.createElement('a'), { href: link(e, t) });
      const img = Object.assign(document.createElement('img'), { src: new URL('../img/' + e.img, import.meta.url), alt: e[lang], width: 1125, height: 1500, loading: 'lazy' });
      a.append(img, Object.assign(document.createElement('span'), { textContent: dayName(e, t) }), Object.assign(document.createElement('b'), { textContent: e[lang] }));
      return a;
    }));
  }
  for (const a of buttons) {
    const lang = a.dataset.proximo, t = T[lang] || T.fr;
    const small = Object.assign(document.createElement('small'), { textContent: dayName(ev, t) });
    a.replaceChildren(small, ev[lang] || t.weekly);
    a.href = link(ev, t);
  }
}

// el video no se pausa nunca desde aquí: en iPhone con ahorro de batería, Safari no deja reanudarlo sin un toque
const video = document.querySelector('.lp .hero video');
if (video) {
  video.muted = true;
  const boton = Object.assign(document.createElement('button'), { type: 'button', className: 'vplay', hidden: true });
  boton.setAttribute('aria-label', { es: 'Reproducir el video', en: 'Play the video' }[document.documentElement.lang.slice(0, 2)] || 'Lire la vidéo');
  video.parentElement.append(boton);
  const play = () => { if (video.paused) video.play().catch(() => { boton.hidden = false; }); };
  video.addEventListener('playing', () => { boton.hidden = true; });
  boton.addEventListener('click', play);
  // al volver de otra app o del historial, y con el primer toque (sirve aunque el ahorro de batería bloquee el arranque)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) play(); });
  addEventListener('pageshow', play);
  addEventListener('touchend', play, { passive: true });
  addEventListener('click', play);
  play();
  setTimeout(() => { if (video.paused) boton.hidden = false; }, 2500);

  // al bajar, el video se desvanece (solo en pantallas angostas y si la persona no pidió menos movimiento)
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const narrow = matchMedia('(max-width: 899px)');
    let waiting = false;
    const paint = () => {
      waiting = false;
      const k = narrow.matches ? Math.max(0, Math.min(1, scrollY / (video.parentElement.offsetHeight * 0.9))) : 0;
      video.style.opacity = 1 - k;
      video.style.transform = `translateY(${k * 18}%) scale(${1 + k * 0.08})`;
    };
    addEventListener('scroll', () => { if (!waiting) { waiting = true; requestAnimationFrame(paint); } }, { passive: true });
  }
}
