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
const dayName = (ev, t) => (ev.fecha === tonight ? t.now : new Intl.DateTimeFormat(t.loc, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(ev.fecha + 'T12:00:00Z')));
const link = (ev, t) => ev.url || `https://equipe.miamtl.com/reserver?date=${ev.fecha}${t.q}`;
if (buttons.length) {
  const list = await fetch(new URL('../prochaines.json', import.meta.url), { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : [])).catch(() => []);
  const next = list.filter((e) => e.fecha >= tonight).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const ev = next[0] || weekly();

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
  // en ahorro de batería el iPhone no arranca ningún <video>, pero Safari sí anima un MP4 puesto como imagen.
  // Los navegadores que no lo admiten dan error y se quedan con el botón de reproducir.
  let media = video, probando = false;
  const respaldo = () => {
    if (probando) return;
    probando = true;
    const img = new Image();
    img.className = 'vimg';
    img.alt = video.getAttribute('aria-label') || '';
    img.onload = () => { video.pause(); video.hidden = true; video.after(img); img.style.cssText = video.style.cssText; media = img; boton.hidden = true; };
    img.onerror = () => { boton.hidden = false; };
    img.src = video.querySelector('source[src*="h264"]').src;
  };
  const play = () => { if (media === video && video.paused) video.play().catch((e) => { if (e.name === 'NotAllowedError') respaldo(); }); };
  video.addEventListener('playing', () => { boton.hidden = true; });
  boton.addEventListener('click', play);
  // al volver de otra app o del historial, y con el primer toque (sirve aunque el ahorro de batería bloquee el arranque)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) play(); });
  addEventListener('pageshow', play);
  addEventListener('touchend', play, { passive: true });
  addEventListener('click', play);
  play();
  setTimeout(() => { if (media === video && video.paused) respaldo(); }, 2500);

  // al bajar, el video se desvanece (solo en pantallas angostas y si la persona no pidió menos movimiento)
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const narrow = matchMedia('(max-width: 899px)');
    let waiting = false;
    const paint = () => {
      waiting = false;
      const k = narrow.matches ? Math.max(0, Math.min(1, scrollY / (media.parentElement.offsetHeight * 0.9))) : 0;
      media.style.opacity = 1 - k;
      media.style.transform = `translateY(${k * 18}%) scale(${1 + k * 0.08})`;
    };
    addEventListener('scroll', () => { if (!waiting) { waiting = true; requestAnimationFrame(paint); } }, { passive: true });
  }
}
