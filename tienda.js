(() => {
const T = window.TIENDA, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const MODELOS = {
  m2: { nombre: 'Flor Rosa', texto: 'Flor gigante, parche con rosa' },
  m1: { nombre: 'Flores Puff', texto: 'Dos flores, parche en el pecho' },
};
const COLORES = {
  azul: { nombre: 'Azul medianoche', corto: 'Azul', a: '#2A354D', b: '#E6DDD0' },
  negro: { nombre: 'Negro y miel', corto: 'Negro', a: '#111111', b: '#E3BE6F' },
  hueso: { nombre: 'Hueso y azul', corto: 'Hueso', a: '#F4E9D3', b: '#2A354D' },
  verde: { nombre: 'Verde y crema', corto: 'Verde', a: '#2E5E3A', b: '#F3E2CD' },
};
const mods = Object.keys(MODELOS), cols = Object.keys(COLORES);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const precio = (m) => T.precios[m] == null ? 'Preventa' : new Intl.NumberFormat('es-MX', { style: 'currency', currency: T.moneda, maximumFractionDigits: 0 }).format(T.precios[m]);
const ico = (n) => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;

// ---- Marca y datos de config.js ----
document.title = `${T.nombre} · Sudaderas`;
$$('[data-marca]').forEach((e) => { e.innerHTML = `${esc(T.nombre)}<i>.</i>`; });
$$('[data-marca-texto]').forEach((e) => { e.textContent = T.nombre; });
$$('[data-drop]').forEach((e) => { e.textContent = T.drop; });
$$('[data-visor]').forEach((e) => { e.href = T.visor3d; });
$('#anio').textContent = new Date().getFullYear();
if (T.credito) $('#credito').textContent = `Flor original de ${T.credito}.`;
if (T.correo) $('#contacto').innerHTML = `<a href="mailto:${esc(T.correo)}">${esc(T.correo)}</a>`; else $('#contacto').remove();
for (const [n, u] of Object.entries(T.redes)) if (u) $('#redes').insertAdjacentHTML('afterbegin', `<a class="redondo oscuro" href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`);

// ---- Titular de graffiti: cada letra va sobre un arco, con capas que le dan volumen y una sombra detrás ----
(async () => {
  const svg = $('#titular'), letra = '"Sedgwick Ave Display","Inter Tight",sans-serif', R = 2600, FONDO = 60, CAPAS = 16, txt = [...T.titular];
  try { await document.fonts.load(`100px "Sedgwick Ave Display"`, T.titular); } catch {}
  const x = document.createElement('canvas').getContext('2d'); x.font = `700px ${letra}`;
  const an = txt.map((c) => x.measureText(c).width * (c === ' ' ? .1 : 1) + (c === ' ' ? 0 : 48)), tot = an.reduce((a, b) => a + b, 0), alto = Math.max(...txt.map((c) => x.measureText(c).actualBoundingBoxAscent)), z = Math.min(2260 / tot, 560 / alto), cy = alto * z + R;
  let u = -tot * z / 2, i = 0, sombra = '', letras = '';
  txt.forEach((c, k) => { const w = an[k] * z, t = (u + w / 2) / R; u += w; if (c === ' ') return; const l = esc(c), tr = `translate(${(1200 + R * Math.sin(t)).toFixed(1)} ${(cy - R * Math.cos(t)).toFixed(1)}) rotate(${(t * 180 / Math.PI).toFixed(2)})`;
    sombra += `<text transform="translate(26 ${FONDO + 46}) ${tr}">${l}</text>`; let capas = ''; for (let q = CAPAS; q; q--) capas += `<text class="${q > CAPAS - 2 ? 'canto fin' : 'canto'}" y="${(q * FONDO / CAPAS).toFixed(1)}">${l}</text>`;
    letras += `<g transform="${tr}"><g class="letra" style="--i:${i++}">${capas}<text class="cara">${l}</text></g></g>`; });
  svg.style.fontSize = `${(700 * z).toFixed(1)}px`; svg.innerHTML = `<defs><filter id="t-sombra" x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur stdDeviation="22"/></filter></defs><g class="sombra" filter="url(#t-sombra)">${sombra}</g>${letras}`;
  new IntersectionObserver((es) => svg.classList.toggle('quieta', !es.at(-1).isIntersecting)).observe(svg);
})();

// ---- Tarjetas ----
const tarjeta = (m, c, cara) => { const otra = cara === 'frente' ? 'espalda' : 'frente', n = `${MODELOS[m].nombre} ${COLORES[c].corto}`;
  return `<article class="tarjeta"><div class="tarjeta-foto"><span class="etq"><i></i>${esc(T.drop)}</span><span class="precio">${precio(m)}</span>
  <img src="img/${m}-${c}-${cara}.webp" alt="${n}, ${cara}" width="1000" height="760" loading="lazy"><img src="img/${m}-${c}-${otra}.webp" alt="" width="1000" height="760" loading="lazy"></div>
  <div class="tarjeta-pie"><div><h3>${n}</h3><p>${MODELOS[m].texto}</p></div><button class="btn" data-apartar="${m}|${c}" aria-label="Apartar ${n}">${ico('bolsa')}<span>Apartar</span></button></div></article>`; };
$('#carril').innerHTML = mods.flatMap((m) => cols.map((c) => tarjeta(m, c, 'frente'))).join('');
$('#rejilla').innerHTML = ['m1', 'm2'].flatMap((m) => cols.map((c) => tarjeta(m, c, 'espalda'))).join('');
const carril = $('#carril'), ant = $('#c-ant'), sig = $('#c-sig');
const topes = () => { ant.disabled = carril.scrollLeft < 8; sig.disabled = carril.scrollLeft + carril.clientWidth > carril.scrollWidth - 8; };
ant.onclick = () => carril.scrollBy({ left: -carril.clientWidth, behavior: 'smooth' }); sig.onclick = () => carril.scrollBy({ left: carril.clientWidth, behavior: 'smooth' });
carril.addEventListener('scroll', topes, { passive: true }); addEventListener('resize', topes); topes();

// ---- Cambio de foto sin parpadeo: carga primero, luego funde ----
function foto(img, src, alt) { img.alt = alt; if (img.dataset.meta === src) return; img.dataset.meta = src;
  const p = new Image(); p.src = src; const listo = p.decode().catch(() => {}); img.classList.add('cambia');
  Promise.all([listo, new Promise((r) => setTimeout(r, 180))]).then(() => { if (img.dataset.meta !== src) return; img.src = src; img.classList.remove('cambia'); }); }

// ---- Hero ----
const H = { m: 'm2', c: 'azul', t: T.tallas.includes('M') ? 'M' : T.tallas[0] };
const hImg = $('#hero-img'); hImg.dataset.meta = 'img/hero-m2-azul.webp';
$('#hero-colores').innerHTML = cols.map((c) => `<button data-c="${c}" style="--a:${COLORES[c].a};--b:${COLORES[c].b}" aria-label="${COLORES[c].nombre}"></button>`).join('');
$('#hero-tallas').insertAdjacentHTML('beforeend', T.tallas.map((t) => `<label><input type="radio" name="talla" value="${esc(t)}"${t === H.t ? ' checked' : ''}><span>${esc(t)}</span></label>`).join(''));
function hero() {
  $$('#hero-colores button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.c === H.c));
  $('#hero-color-nombre').textContent = COLORES[H.c].nombre; $('#h-num').textContent = `${cols.indexOf(H.c) + 1} / ${cols.length}`;
  $('#hero-apartar span').textContent = T.precios[H.m] == null ? 'Apartar la mía' : `Apartar · ${precio(H.m)}`;
  window.heroEstado = { m: H.m, a: COLORES[H.c].a, b: COLORES[H.c].b }; window.hero3d?.vestir(window.heroEstado);
  if (!window.hero3d) foto(hImg, `img/hero-${H.m}-${H.c}.webp`, `Sudadera ${MODELOS[H.m].nombre} en ${COLORES[H.c].nombre.toLowerCase()}, vista por la espalda`);
}
const paso = (d) => { H.c = cols[(cols.indexOf(H.c) + d + cols.length) % cols.length]; hero(); };
$('#hero-colores').onclick = (e) => { const b = e.target.closest('button'); if (b) { H.c = b.dataset.c; hero(); } };
$('#hero-tallas').onchange = (e) => { H.t = e.target.value; }; $('#h-ant').onclick = () => paso(-1); $('#h-sig').onclick = () => paso(1);
$('#hero-apartar').onclick = () => agregar(H.m, H.c, H.t); hero();

// ---- Ficha de textura ----
let fc = 'azul'; const fImg = $('#f-img'); fImg.dataset.meta = 'img/m1-azul-espalda.webp';
$('#f-minis').innerHTML = cols.map((c) => `<button data-c="${c}" aria-label="${COLORES[c].nombre}"><img src="img/m1-${c}-espalda.webp" alt="" width="1000" height="760" loading="lazy"></button>`).join('');
function ficha() { $$('#f-minis button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.c === fc)); $('#f-color').textContent = COLORES[fc].nombre; $('#f-apartar b').textContent = precio('m1'); foto(fImg, `img/m1-${fc}-espalda.webp`, `Flores Puff en ${COLORES[fc].nombre.toLowerCase()}`); }
$('#f-minis').onclick = (e) => { const b = e.target.closest('button'); if (b) { fc = b.dataset.c; ficha(); } }; $('#f-apartar').onclick = () => agregar('m1', fc); ficha();

// ---- Cinta ----
const pista = (xs) => { const u = `<ul>${xs.map(([t, i]) => `<li>${t}<img src="img/${i}.webp" alt="" loading="lazy" width="1000" height="760"></li>`).join('')}</ul>`; return `<div class="pista">${u}${u.replace('<ul>', '<ul aria-hidden="true">')}</div>`; };
$('#cinta').innerHTML = pista([['PUFF PRINT EN LA ESPALDA', 'm2-negro-espalda'], ['PARCHE BORDADO AL FRENTE', 'm1-hueso-frente'], ['TELA GRUESA, CORTE ANCHO', 'm1-verde-espalda'], ['PENSADA EN PUEBLA', 'm2-azul-espalda']])
  + pista([['DOS MODELOS', 'm1-azul-frente'], ['OCHO COMBINACIONES', 'm2-verde-espalda'], ['CAPUCHA DOBLE SIN CORDONES', 'm2-hueso-frente'], ['FLOR TRISTE, TODO EL DÍA', 'm1-negro-espalda']]);

// ---- Tu lista ----
const CLAVE = 'tienda-lista'; let L = []; try { L = (JSON.parse(localStorage.getItem(CLAVE)) || []).filter((x) => MODELOS[x.m] && COLORES[x.c]); } catch {}
const dlg = $('#lista'), aviso = $('#lista-aviso');
const total = () => L.reduce((s, x) => s + x.n, 0);
function pintar() { try { localStorage.setItem(CLAVE, JSON.stringify(L)); } catch {}
  $$('.cuenta').forEach((e) => { e.textContent = total(); e.hidden = !L.length; });
  $('#lista-items').innerHTML = L.length ? L.map((x, i) => `<div class="item"><img src="img/${x.m}-${x.c}-espalda.webp" alt="" width="1000" height="760"><div><h3>${MODELOS[x.m].nombre}</h3><p>${COLORES[x.c].nombre} · ${precio(x.m)}</p>
    <div class="item-op"><select data-i="${i}" aria-label="Talla de ${MODELOS[x.m].nombre} ${COLORES[x.c].corto}">${T.tallas.map((t) => `<option${t === x.t ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>
    <span class="cant"><button data-q="${i}|-1" aria-label="Quitar una">−</button><output>${x.n}</output><button data-q="${i}|1" aria-label="Sumar una">+</button></span></div></div><button class="redondo" data-quita="${i}" aria-label="Quitar ${MODELOS[x.m].nombre} ${COLORES[x.c].corto}">${ico('x')}</button></div>`).join('')
    : '<p class="lista-vacia">Todavía no apartas nada. Elige un modelo y toca Apartar.</p>';
  $('#lista-enviar').disabled = !L.length; $('#lista-enviar').textContent = T.whatsapp ? 'Enviar por WhatsApp' : 'Copiar mi lista';
  $('#lista-nota').textContent = T.whatsapp ? 'Se abre un mensaje con tu lista. No se cobra nada aquí.' : 'La tienda aún no recibe pedidos en línea. Copia tu lista y mándala por mensaje. No se cobra nada aquí.'; }
function abrir() { aviso.textContent = ''; if (!dlg.open) dlg.showModal(); }
function agregar(m, c, t) { t = t || H.t; const y = L.find((x) => x.m === m && x.c === c && x.t === t); if (y) y.n++; else L.push({ m, c, t, n: 1 }); pintar(); abrir(); }
const mensaje = () => `Hola, quiero apartar en ${T.nombre}:\n` + L.map((x) => `• ${x.n} × ${MODELOS[x.m].nombre}, ${COLORES[x.c].nombre}, talla ${x.t}`).join('\n');
document.addEventListener('click', (e) => { const a = e.target.closest('[data-apartar]'); if (a) return agregar(...a.dataset.apartar.split('|')); if (e.target.closest('[data-abre-lista]')) abrir(); });
$('#lista-items').addEventListener('click', (e) => { const q = e.target.closest('[data-q]'), x = e.target.closest('[data-quita]');
  if (q) { const [i, d] = q.dataset.q.split('|').map(Number); L[i].n += d; if (L[i].n < 1) L.splice(i, 1); pintar(); $(`[data-q="${i}|${d}"]`)?.focus(); } if (x) { L.splice(+x.dataset.quita, 1); pintar(); $('#cierra-lista').focus(); } });
$('#lista-items').addEventListener('change', (e) => { const i = e.target.dataset.i; if (i == null) return; const x = L[i], y = L.find((o) => o !== x && o.m === x.m && o.c === x.c && o.t === e.target.value); if (y) { y.n += x.n; L.splice(i, 1); } else x.t = e.target.value; pintar(); });
$('#cierra-lista').onclick = () => dlg.close(); dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
async function copiar(t, donde, ok) { try { await navigator.clipboard.writeText(t); donde.textContent = ok; } catch { donde.textContent = `Selecciona y copia este texto:\n${t}`; } }
$('#lista-enviar').onclick = () => T.whatsapp ? open(`https://wa.me/${T.whatsapp}?text=${encodeURIComponent(mensaje())}`, '_blank', 'noopener') : copiar(mensaje(), aviso, 'Lista copiada. Pégala en tu mensaje.');
pintar();

// ---- Correo, compartir y menú ----
$('#correo').addEventListener('submit', async (e) => { e.preventDefault(); const a = $('#c-aviso');
  if (!T.formulario) { a.textContent = 'La lista de correos todavía no está conectada. No guardamos tu correo.'; return; }
  try { const r = await fetch(T.formulario, { method: 'POST', body: new FormData(e.target), headers: { Accept: 'application/json' } }); if (!r.ok) throw 0; e.target.reset(); a.textContent = 'Listo. Te escribimos cuando abra la venta.'; } catch { a.textContent = 'No se pudo enviar. Revisa tu conexión e intenta otra vez.'; } });
$('#compartir').onclick = () => copiar(location.href.split('#')[0], $('#c-aviso'), 'Link copiado.');
const menu = $('#menu'), bm = $('#abre-menu'), cerrar = () => { menu.classList.remove('abierto'); bm.setAttribute('aria-expanded', 'false'); };
bm.onclick = () => bm.setAttribute('aria-expanded', String(menu.classList.toggle('abierto'))); menu.addEventListener('click', cerrar);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrar(); }); document.addEventListener('click', (e) => { if (!e.target.closest('.barra')) cerrar(); });
})();
