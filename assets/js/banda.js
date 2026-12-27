// Banda corrediza y botón de Año Nuevo en todas las páginas. Desaparecen solos después del 31-12-2026 (cambio a las 6:00 de Montreal).
(() => {
  const tonight = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit' }).format(Date.now() - 6 * 36e5);
  if (tonight > '2026-12-31') return;
  const lang = document.documentElement.lang.slice(0, 2);
  const t = {
    es: { txt: 'Fiesta de Año Nuevo · Jueves 31 de diciembre · Boletos disponibles', btn: 'Año Nuevo', url: '/es/evenement-nouvel-an.html' },
    en: { txt: 'New Year’s Eve party · Thursday, December 31 · Tickets available', btn: 'New Year', url: '/en/evenement-nouvel-an.html' },
  }[lang] || { txt: 'Fête du Nouvel An · Jeudi 31 décembre · Billets disponibles', btn: 'Nouvel An', url: '/evenement-nouvel-an.html' };
  const self = document.currentScript.src;
  const href = (/(^|\.)miamtl\.com$/.test(location.hostname) ? 'https://miamtl.com' : '') + t.url;
  const el = (tag, props, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const css = el('link', { rel: 'stylesheet', href: new URL(self.includes('/assets/js/') ? '../banda.css?v=1' : 'banda.css?v=1', self).href });
  css.onload = () => {
    const group = () => el('div', {}, ...Array.from({ length: 6 }, () => el('span', {}, t.txt)));
    const track = el('div', { className: 'mia-banda-pista' }, group(), group());
    document.body.prepend(el('a', { className: 'mia-banda', href, ariaLabel: t.txt }, track));
    document.documentElement.classList.add('con-banda');
    if (/evenement-nouvel-an/.test(location.pathname)) return;
    const btn = (cls) => el('a', { className: 'mia-nye ' + cls, href }, t.btn);
    document.querySelector('.top .top-nav')?.append(btn('en-nav'));
    document.querySelector('.top .sheet nav')?.prepend(btn('en-menu'));
    const top = document.querySelector('header.top');
    if (top) top.append(btn(top.querySelector('.menu') ? 'en-cabeza' : 'en-cabeza sola'));
  };
  document.head.append(css);
})();

// Aviso de cierre por renovación (8 y 9 de enero de 2027). Sale el 1 de enero a las 6:00 de Montreal (después de la fiesta del 31) y se quita solo el 10.
(() => {
  const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit' }).format(Date.now() - 6 * 36e5);
  if (hoy < '2027-01-01' || hoy > '2027-01-09' || sessionStorage.getItem('mia-cierre')) return;
  const t = {
    es: ['Cerrado por renovación', 'El 8 y 9 de enero. Regresamos la semana del 11 de enero', 'Cerrar'],
    en: ['Closed for renovations', 'January 8 and 9. We’re back the week of January 11', 'Close'],
  }[document.documentElement.lang.slice(0, 2)] || ['Fermé pour rénovations', 'Les 8 et 9 janvier. De retour la semaine du 11 janvier', 'Fermer'];
  const self = document.currentScript.src;
  const el = (tag, props, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const css = el('link', { rel: 'stylesheet', href: new URL('../banda.css?v=2', self).href });
  css.onload = () => {
    const x = el('button', { type: 'button', ariaLabel: t[2] }, '✕');
    const box = el('aside', { className: 'mia-cierre', role: 'status' }, el('b', {}, t[0]), t[1], x);
    x.onclick = () => { sessionStorage.setItem('mia-cierre', '1'); box.remove(); };
    document.body.append(box);
  };
  document.head.append(css);
})();
