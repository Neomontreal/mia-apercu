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
const agenda = document.querySelector('[data-lista]');
if (buttons.length || agenda) {
  const list = await fetch(new URL('../prochaines.json', import.meta.url), { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : [])).catch(() => []);
  const next = list.filter((e) => e.fecha >= tonight).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const ev = next[0] || weekly();

  for (const a of buttons) {
    const lang = a.dataset.proximo, t = T[lang] || T.fr;
    const small = Object.assign(document.createElement('small'), { textContent: dayName(ev, t) });
    a.replaceChildren(small, ev[lang] || t.weekly);
    a.href = link(ev, t);
  }

  // los dos próximos eventos; si la lista se acaba, se completa con los siguientes viernes y sábados
  if (agenda) {
    const lang = agenda.dataset.lista, t = T[lang] || T.fr;
    const dos = next.slice(0, 2);
    const d = new Date((dos.at(-1)?.fecha || tonight) + 'T12:00:00Z');
    if (dos.length) d.setUTCDate(d.getUTCDate() + 1);
    while (dos.length < 2) {
      if ([5, 6].includes(d.getUTCDay())) dos.push({ fecha: d.toISOString().slice(0, 10) });
      d.setUTCDate(d.getUTCDate() + 1);
    }
    const el = (tag, className, textContent) => Object.assign(document.createElement(tag), { className, textContent });
    const part = (f, o) => new Intl.DateTimeFormat(t.loc, { ...o, timeZone: 'UTC' }).format(new Date(f + 'T12:00:00Z'));
    agenda.replaceChildren(...dos.map((e, i) => {
      const a = el('a', 'ev', '');
      a.href = link(e, t);
      a.style.setProperty('--d', `${i * 140}ms`);
      const fecha = el('span', 'ev-fecha', '');
      fecha.append(el('b', '', part(e.fecha, { day: 'numeric' })), el('i', '', part(e.fecha, { month: 'short' })));
      const nombre = el('span', 'ev-nombre', '');
      nombre.append(el('small', '', e.fecha === tonight ? t.now : part(e.fecha, { weekday: 'long' })), el('b', '', e[lang] || t.weekly));
      a.append(fecha, nombre, el('span', 'ev-ir', '→'));
      return a;
    }));
    aparecer(agenda.querySelectorAll('.ev'));
  }
}

// entrada suave de cada bloque al bajar (sin JavaScript o con «menos movimiento», todo se ve desde el inicio)
function aparecer(elements) {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px' });
  for (const el of elements) { el.classList.add('rv'); io.observe(el); }
}
aparecer(document.querySelectorAll('[data-rv]'));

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
    img.onload = () => { video.pause(); video.hidden = true; video.after(img); media = img; boton.hidden = true; };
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

  // Al volver arriba se reanuda; la imagen de respaldo se reinicia, porque Safari puede dejar de pintarla fuera de pantalla.
  const hero = video.parentElement;
  if ('IntersectionObserver' in window) {
    let fuera = false;
    new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) { fuera = true; return; }
      if (!fuera) return;
      fuera = false;
      if (media === video) play();
      else { const nueva = media.cloneNode(); media.replaceWith(nueva); media = nueva; }
    }).observe(document.querySelector('.lp .cab'));
  }

  // al bajar, se desvanece el recuadro entero (foto y video juntos), sin llegar a cero para que el navegador lo siga pintando
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const narrow = matchMedia('(max-width: 899px)');
    let waiting = false;
    const paint = () => {
      waiting = false;
      const k = narrow.matches ? Math.max(0, Math.min(1, scrollY / (hero.offsetHeight * 0.9))) : 0;
      hero.style.opacity = k ? Math.max(0.02, 1 - k) : '';
      hero.style.transform = k ? `translateY(${k * 18}%) scale(${1 + k * 0.08})` : '';
    };
    addEventListener('scroll', () => { if (!waiting) { waiting = true; requestAnimationFrame(paint); } }, { passive: true });
    addEventListener('pageshow', paint);
  }
}

// «cómo funciona»: la línea dorada avanza con el dedo y cada paso se enciende cuando la línea llega a él
const pasos = document.querySelector('.lp .steps');
if (pasos && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  pasos.classList.add('vivo');
  let pendiente = false;
  const avanzar = () => {
    pendiente = false;
    const r = pasos.getBoundingClientRect();
    const fin = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    const linea = fin ? r.height : Math.max(0, Math.min(r.height, innerHeight * 0.72 - r.top));
    pasos.style.setProperty('--p', r.height ? linea / r.height : 0);
    for (const li of pasos.children) li.classList.toggle('on', linea >= li.offsetTop + 24);
  };
  addEventListener('scroll', () => { if (!pendiente) { pendiente = true; requestAnimationFrame(avanzar); } }, { passive: true });
  addEventListener('resize', avanzar);
  avanzar();
}
