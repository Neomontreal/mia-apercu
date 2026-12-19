// Aviso de consentimiento (Loi 25). El píxel de Meta solo carga si la persona pulsa «Aceptar».
const PIXEL_ID = '1199290082629642'; // píxel «MIA Web miamtl.com» (Events Manager, cuenta MIA Montreal); vacío = no hay aviso ni píxel

const T = {
  fr: { txt: 'Avec votre accord, MIA utilise des témoins de Meta pour mesurer l’effet de ses publicités. Aucun renseignement de votre réservation n’est transmis.', yes: 'Accepter', no: 'Refuser', more: 'Politique de confidentialité', set: 'Témoins', url: '/confidentialite.html' },
  es: { txt: 'Si aceptas, MIA usa cookies de Meta para medir sus anuncios. No se envía ningún dato de tu reserva.', yes: 'Aceptar', no: 'Rechazar', more: 'Política de privacidad', set: 'Cookies', url: '/es/confidentialite.html' },
  en: { txt: 'With your consent, MIA uses Meta cookies to measure its ads. No information from your reservation is sent.', yes: 'Accept', no: 'Decline', more: 'Privacy policy', set: 'Cookies', url: '/en/confidentialite.html' },
};
const t = T[document.documentElement.lang.slice(0, 2)] || T.fr;
const preview = new URLSearchParams(location.search).has('aviso'); // para revisarlo antes de tener el píxel
const shared = /(^|\.)miamtl\.com$/.test(location.hostname) ? '; Domain=miamtl.com' : '';
const choice = () => document.cookie.match(/(?:^|; )mia_consent=(si|no)/)?.[1];
const save = (v) => { document.cookie = `mia_consent=${v}; Path=/; Max-Age=15552000; SameSite=Lax${shared}${location.protocol === 'https:' ? '; Secure' : ''}`; };

// Google (Ads): sin ID no hace nada. Al poner el ID hay que nombrar a Google en el aviso y en la política,
// y volver a pedir el permiso (cambiar el nombre del testigo mia_consent)
const GTAG_ID = '';
function gtagEvent(name) { if (GTAG_ID && choice() === 'si') window.gtag?.('event', name); }
function loadGoogle() {
  if (!GTAG_ID || window.gtag) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', GTAG_ID);
  document.head.append(Object.assign(document.createElement('script'), { async: true, src: 'https://www.googletagmanager.com/gtag/js?id=' + GTAG_ID }));
}
document.addEventListener('click', (e) => { if (e.target.closest?.('a[href*="/reserver"]')) gtagEvent('reserve_click'); });

function load() {
  loadGoogle();
  if (!PIXEL_ID || window.fbq) return;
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
window.miaReserved = () => { gtagEvent('reservation_sent'); if (choice() === 'si') window.fbq?.('track', 'Schedule'); };

const el = (tag, props, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
let box;
function ask() {
  box?.remove();
  const answer = (v) => () => {
    const was = choice();
    save(v); box.remove();
    if (v === 'si') return load();
    if (was === 'si') { // retirar el permiso: fuera las cookies de Meta y recargar sin píxel
      for (const c of ['_fbp', '_fbc']) document.cookie = `${c}=; Path=/; Max-Age=0${shared}`;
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
