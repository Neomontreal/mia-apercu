// Saca del sitio los eventos que ya pasaron. Corre cada mañana (ver .github/workflows/retirer-evenements.yml).
// Un evento sigue visible todo su día y su noche; desaparece a las 6:00 del DÍA SIGUIENTE (hora de Montreal),
// igual que el ocultamiento en vivo de assets/js/main.js.
//  - Borra del HTML todo elemento con data-hasta="AAAA-MM-DD" anterior a hoy (tarjetas, enlaces del menú, etc.).
//  - Las páginas evenement-*.html cuyo Event (JSON-LD) ya pasó: quedan en noindex y salen del sitemap.
//    La página sigue existiendo (los enlaces viejos no dan 404) y main.js redirige a la lista de eventos.
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.cwd();
const now = process.env.HOY_OVERRIDE ? new Date(process.env.HOY_OVERRIDE) : new Date();
const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", year: "numeric", month: "2-digit", day: "2-digit" })
  .format(new Date(now.getTime() - 6 * 36e5));
console.log(`Fecha de corte (Montreal, -6 h): ${hoy}`);

const html = [];
(function walk(dir) {
  for (const n of readdirSync(dir)) {
    if (n.startsWith(".") || n === "node_modules") continue;
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p);
    else if (n.endsWith(".html")) html.push(p);
  }
})(root);

const pasado = (d) => d.slice(0, 10) < hoy;
const paginasPasadas = [];
let cambios = 0;

for (const f of html) {
  let src = readFileSync(f, "utf8");
  const orig = src;
  // Elementos marcados con data-hasta (sin anidar el mismo tipo de etiqueta)
  src = src.replace(/(^[ \t]*)?<(\w+)\b[^>]*\bdata-hasta="(\d{4}-\d{2}-\d{2})"[^>]*>[\s\S]*?<\/\2>([ \t]*\r?\n)?/gm, (m, _i, _t, d) => (pasado(d) ? "" : m));

  const rel = relative(root, f).split("\\").join("/");
  if (/(^|\/)evenement-[^/]*\.html$/.test(rel)) {
    const ev = [...src.matchAll(/"@type"\s*:\s*"Event"[\s\S]*?"startDate"\s*:\s*"([^"]+)"/g)].map((m) => m[1]);
    if (ev.length && ev.every(pasado)) {
      paginasPasadas.push(rel);
      if (!/<meta name="robots"/.test(src)) src = src.replace(/<head>/, '<head>\n<meta name="robots" content="noindex">');
    }
  }
  if (src !== orig) { writeFileSync(f, src); cambios++; console.log(`  actualizado: ${rel}`); }
}

// Sitemap: quitar las páginas de eventos pasados
try {
  const sm = join(root, "sitemap.xml");
  let xml = readFileSync(sm, "utf8");
  const orig = xml;
  for (const p of paginasPasadas) {
    const esc = p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    xml = xml.replace(new RegExp(`<url><loc>[^<]*/${esc}</loc>[\\s\\S]*?</url>\\r?\\n?`, "g"), "");
  }
  if (xml !== orig) { writeFileSync(sm, xml); cambios++; console.log("  actualizado: sitemap.xml"); }
} catch {}

console.log(cambios ? `${cambios} archivo(s) cambiados.` : "Nada que retirar hoy.");
