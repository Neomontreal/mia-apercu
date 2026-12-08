// Pinta el ranking de estrellas; los datos llegan ya sumados desde la hoja.
const body = document.body, msg = JSON.parse(body.dataset.msg);
const estado = document.getElementById('estado'), rank = document.getElementById('rank');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const num = (n) => n.toLocaleString(body.dataset.lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

async function cargar() {
  try {
    const { items, notas } = await (await fetch(`${body.dataset.endpoint}?estrellas=1`)).json();
    items.sort((a, b) => b.media - a.media || b.n - a.n);
    estado.textContent = items.length ? '' : msg.empty;
    rank.replaceChildren(...items.map((i) => {
      const li = el('li'), top = el('div', 'line'), bar = el('div', 'bar'), fill = el('i');
      fill.style.width = `${i.media * 20}%`;
      bar.append(fill);
      top.append(el('h3', '', i.item), el('strong', '', `★ ${num(i.media)}`));
      li.append(top, bar, el('small', '', `${i.n} ${i.n > 1 ? msg.many : msg.one}`));
      return li;
    }));
    if (items.length || notas.length) estado.textContent = '';
    document.getElementById('coments').hidden = !notas.length;
    document.getElementById('notas').replaceChildren(...notas.map((c) => {
      const li = el('li');
      li.append(el('strong', '', c.item || msg.whole), el('span', 'stars-of', c.n ? '★'.repeat(c.n) : ''), el('p', '', c.texto));
      return li;
    }));
  } catch {
    estado.textContent = msg.error;
  }
}
cargar();
