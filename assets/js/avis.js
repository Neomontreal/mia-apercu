// pestañas Boissons / Nourriture: cambian sin mover la página
document.documentElement.classList.add('js');
{
  const tabs = [...document.querySelectorAll('.tabs a')];
  const grupos = [...document.querySelectorAll('.grupo')];
  const show = (id, mover) => {
    if (!grupos.some((g) => g.id === id)) id = grupos[0] && grupos[0].id;
    grupos.forEach((g) => g.classList.toggle('on', g.id === id));
    tabs.forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + id));
    const bar = document.querySelector('.tabs');
    if (mover && bar && bar.parentElement.getBoundingClientRect().top < 0) window.scrollTo({ top: window.scrollY + bar.parentElement.getBoundingClientRect().top });
  };
  tabs.forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    const id = a.getAttribute('href').slice(1);
    history.replaceState(null, '', '#' + id);
    show(id, true);
  }));
  if (grupos.length) { show(location.hash.slice(1)); if (location.hash) window.scrollTo(0, 0); }
}
const body = document.body;
const form = document.getElementById('avis');
const msg = JSON.parse(body.dataset.msg);
const scale = JSON.parse(body.dataset.scale);
const status = form.querySelector('.status');
const button = form.querySelector('button[type=submit]');
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
const endpoint = local ? '/api/avis' : body.dataset.endpoint;

if (!endpoint) button.disabled = true;

const done = document.querySelector('.done');
const said = form.querySelector('.said');
const sheet = document.getElementById('sheet');
const title = document.getElementById('sheet-title');
let plat = null; // lo que se está valorando
let opener = null;

document.querySelectorAll('.open').forEach((b) => b.addEventListener('click', () => {
  const nom = form.elements.nom.value;
  form.reset();
  form.elements.nom.value = nom; // el nombre se conserva entre opiniones
  plat = { id: b.dataset.id, titre: b.dataset.titre };
  opener = b;
  title.textContent = b.dataset.name;
  said.textContent = '';
  status.textContent = endpoint ? '' : msg.closed;
  form.hidden = false;
  done.hidden = true;
  title.hidden = false;
  sheet.showModal();
  sheet.scrollTop = 0;
}));
sheet.querySelectorAll('.close, .back').forEach((b) => b.addEventListener('click', () => sheet.close()));
sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); }); // tocar fuera

form.addEventListener('change', (e) => {
  if (e.target.name === 'note') said.textContent = scale[e.target.value - 1];
  status.textContent = '';
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(form);
  const val = (k) => (f.get(k) || '').toString().trim();
  const note = Number(val('note')), nom = val('nom');
  if (!note) return void (status.textContent = msg.needStars);
  // sin nombre = anónimo; no se pide correo. Al enviar se acepta el aviso que está bajo el botón.
  const data = { lang: body.dataset.lang, items: [{ id: plat.id, titre: plat.titre, note, mot: val('mot') }], general: '', anonyme: !nom, nom, courriel: '', consentement: Boolean(nom), site: val('site') };
  button.disabled = true; button.textContent = msg.sending;
  try {
    // text/plain: así Apps Script lo recibe sin consulta previa del navegador
    const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) });
    const j = await r.json();
    if (!j.ok) throw new Error('refus');
    form.hidden = true;
    title.hidden = true;
    done.hidden = false;
    opener.classList.add('sent');
  } catch {
    status.textContent = msg.error;
  }
  button.disabled = false; button.textContent = msg.send;
});
