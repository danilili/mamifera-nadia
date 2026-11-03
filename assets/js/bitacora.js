/* =============================================================
   bitacora.js · Entradas del blog: índice lateral, progreso de
   lectura y botones para compartir. Solo corre en bitacora/*.html
   (donde existe .entrada-sec); en las demás páginas no hace nada.
   ============================================================= */

/* ---------- 1. Índice de la entrada ---------- */
/* Se arma con los <h2 id> de la prosa, que ya traen su id.
   Al bajar, se marca la sección que se está leyendo. */
function indice(prosa) {
  const caja = document.querySelector('[data-indice]');
  if (!caja) return;
  const titulos = [...prosa.querySelectorAll('h2[id]')];
  if (titulos.length < 2) { caja.hidden = true; return; }

  const lista = caja.querySelector('ol');
  const enlaces = titulos.map(h => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = '#' + h.id;
    a.textContent = h.textContent;
    li.appendChild(a);
    lista.appendChild(li);
    return a;
  });

  // En móvil el índice empieza cerrado para no empujar el texto
  if (caja.tagName === 'DETAILS') caja.open = window.matchMedia('(min-width:901px)').matches;

  // Sección activa: el último título que ya pasó la línea de lectura
  let pendiente = false;
  function marcar() {
    pendiente = false;
    const linea = window.innerHeight * 0.3;
    let activo = 0;
    titulos.forEach((h, i) => { if (h.getBoundingClientRect().top <= linea) activo = i; });
    enlaces.forEach((a, i) => a.classList.toggle('activo', i === activo));
  }
  window.addEventListener('scroll', () => {
    if (!pendiente) { pendiente = true; requestAnimationFrame(marcar); }
  }, { passive: true });
  marcar();
}

/* ---------- 2. Progreso de lectura ---------- */
/* Una línea fina arriba de todo que se llena conforme se avanza por el artículo. */
function progreso(seccion) {
  const barra = document.createElement('div');
  barra.className = 'progreso';
  barra.setAttribute('aria-hidden', 'true');
  barra.appendChild(document.createElement('span'));
  document.body.appendChild(barra);
  const relleno = barra.firstChild;

  let pendiente = false;
  function medir() {
    pendiente = false;
    const inicio = seccion.offsetTop;
    const largo = seccion.offsetHeight - window.innerHeight;
    const avance = largo > 0 ? (window.scrollY - inicio) / largo : 1;
    relleno.style.transform = `scaleX(${Math.min(1, Math.max(0, avance))})`;
  }
  window.addEventListener('scroll', () => {
    if (!pendiente) { pendiente = true; requestAnimationFrame(medir); }
  }, { passive: true });
  window.addEventListener('resize', medir);
  medir();
}

/* ---------- 3. Compartir ---------- */
function compartir() {
  const caja = document.querySelector('[data-comparte]');
  if (!caja) return;
  const titulo = document.title.replace(/\s*·\s*mamifera Nadia\s*$/, '');
  const url = location.href.split('#')[0];

  const wa = caja.querySelector('[data-wa]');
  if (wa) wa.href = 'https://wa.me/?text=' + encodeURIComponent(`${titulo} ${url}`);

  const copiar = caja.querySelector('[data-copiar]');
  if (copiar && navigator.clipboard) {
    const texto = copiar.textContent;
    copiar.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(url);
        copiar.textContent = 'Liga copiada';
        copiar.classList.add('listo');
        setTimeout(() => { copiar.textContent = texto; copiar.classList.remove('listo'); }, 2200);
      } catch { copiar.textContent = 'No se pudo copiar'; }
    });
  } else if (copiar) {
    copiar.hidden = true;
  }
}

export function iniciarBitacora() {
  const seccion = document.querySelector('.entrada-sec');
  const prosa = document.querySelector('.entrada-sec .prosa');
  if (!seccion || !prosa) return;
  indice(prosa);
  progreso(seccion);
  compartir();
}
