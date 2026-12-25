// Aviso de consentimiento (Loi 25). El píxel de Meta y la etiqueta de Google solo cargan si la persona pulsa «Aceptar».
const PIXEL_ID = '1199290082629642'; // píxel «MIA Web miamtl.com» (Events Manager, cuenta MIA Montreal); vacío = no hay aviso ni píxel

const T = {
  fr: { txt: 'Avec votre accord, MIA utilise des témoins de Meta et de Google pour mesurer l’effet de ses publicités. Aucun renseignement de votre réservation n’est transmis.', yes: 'Accepter', no: 'Refuser', more: 'Politique de confidentialité', set: 'Témoins', url: '/confidentialite.html' },
  es: { txt: 'Si aceptas, MIA usa cookies de Meta y de Google para medir sus anuncios. No se envía ningún dato de tu reserva.', yes: 'Aceptar', no: 'Rechazar', more: 'Política de privacidad', set: 'Cookies', url: '/es/confidentialite.html' },
  en: { txt: 'With your consent, MIA uses Meta and Google cookies to measure its ads. No information from your reservation is sent.', yes: 'Accept', no: 'Decline', more: 'Privacy policy', set: 'Cookies', url: '/en/confidentialite.html' },
};
const t = T[document.documentElement.lang.slice(0, 2)] || T.fr;
const preview = new URLSearchParams(location.search).has('aviso'); // para revisarlo antes de tener el píxel
const shared = /(^|\.)miamtl\.com$/.test(location.hostname) ? '; Domain=miamtl.com' : '';
const choice = () => document.cookie.match(/(?:^|; )mia_consent2=(si|no)/)?.[1];
const save = (v) => { document.cookie = `mia_consent2=${v}; Path=/; Max-Age=15552000; SameSite=Lax${shared}${location.protocol === 'https:' ? '; Secure' : ''}`; };

// Google Ads: igual que el píxel, solo con permiso. Sin conversiones mejoradas: no se envía ningún dato de la persona
const GTAG_ID = 'AW-18645096837';
const GTAG_RESERVA = 'AW-18645096837/OmMCCPLfodAdEIWz1rpF'; // conversión «reserva enviada»
function loadGoogle() {
  if (window.gtag) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', GTAG_ID);
  document.head.append(Object.assign(document.createElement('script'), { async: true, src: 'https://www.googletagmanager.com/gtag/js?id=' + GTAG_ID }));
}

function load() {
  loadGoogle();
  // el píxel de Meta sigue solo en las páginas de reservas y del Año Nuevo; Google también en la portada (ahí llegan sus anuncios)
  if (!PIXEL_ID || window.fbq || !/reserv|nouvel-an|soiree/.test(location.pathname)) return;
  const q = window.fbq = function () { q.callMethod ? q.callMethod.apply(q, arguments) : q.queue.push(arguments); };
  Object.assign(q, { push: q, loaded: true, version: '2.0', queue: [] });
  q('set', 'autoConfig', false, PIXEL_ID); // sin lectura automática de botones ni formularios
  q('init', PIXEL_ID);
  q('track', 'PageView');
  if (/reservations/.test(location.pathname)) q('track', 'ViewContent'); // vio la página de reservas; sin datos de la persona
  document.head.append(Object.assign(document.createElement('script'), { async: true, src: 'https://connect.facebook.net/en_US/fbevents.js' }));
}

// clic en el botón de reservar de la página del anuncio (nouvel-an): solo el aviso del clic, sin datos
document.addEventListener('click', (e) => { if (e.target.closest?.('[data-pixel="lead"]') && choice() === 'si') window.fbq?.('track', 'Lead'); });

// reserva enviada: solo el aviso de que ocurrió, sin datos
window.miaReserved = () => {
  if (choice() !== 'si') return;
  window.gtag?.('event', 'conversion', { send_to: GTAG_RESERVA });
  window.fbq?.('track', 'Schedule');
};

const el = (tag, props, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
let box;
function ask() {
  box?.remove();
  const answer = (v) => () => {
    const was = choice();
    save(v); box.remove();
    if (v === 'si') return load();
    if (was === 'si') { // retirar el permiso: fuera las cookies de Meta y de Google y recargar sin ellas
      for (const c of ['_fbp', '_fbc', '_gcl_au', '_gcl_aw']) document.cookie = `${c}=; Path=/; Max-Age=0${shared}`;
      location.reload();
    }
  };
  box = el('div', { className: 'mia-consent', role: 'dialog', ariaLabel: t.set },
    el('p', {}, t.txt, ' ', el('a', { href: (shared ? 'https://miamtl.com' : '') + t.url }, t.more)),
    el('div', {}, el('button', { type: 'button', onclick: answer('no') }, t.no), el('button', { type: 'button', onclick: answer('si') }, t.yes)));
  document.body.append(box);
}

if (PIXEL_ID || preview) {
  document.head.append(el('link', { rel: 'stylesheet', href: new URL('consent.css', import.meta.url).href }));
  if (choice() === 'si') load(); else if (!choice()) ask();
  // para cambiar de opinión cuando se quiera
  (document.querySelector('footer') || document.body).append(el('button', { type: 'button', className: 'mia-consent-open', onclick: ask }, t.set));
}
