/* =============================================================
   bitacora.js · Entradas del blog: índice lateral, progreso de
   lectura, botones para compartir, glosario en el lugar y
   copiado de ingredientes. Solo corre en bitacora/*.html (donde
   existe .entrada-sec); en las demás páginas no hace nada.
   ============================================================= */

/* ---------- 0. Copiar al portapapeles con aviso en el botón ---------- */
function copiarCon(boton, texto, aviso = 'Copiado') {
  if (!navigator.clipboard) { boton.hidden = true; return; }
  const original = boton.textContent;
  boton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(typeof texto === 'function' ? texto() : texto);
      boton.textContent = aviso;
      boton.classList.add('listo');
      setTimeout(() => { boton.textContent = original; boton.classList.remove('listo'); }, 2200);
    } catch { boton.textContent = 'No se pudo copiar'; }
  });
}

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
  if (copiar) copiarCon(copiar, url, 'Liga copiada');
}

/* ---------- 4. Glosario en el lugar ---------- */
/* Las entradas traen un <dl class="glosario"> al final. La primera vez que cada
   término aparece en el texto se marca con punteado; al tocarlo o pasar el
   cursor se muestra la definición ahí mismo, sin perder el hilo de lectura. */
function glosarioEnElLugar(prosa) {
  const dl = prosa.querySelector('.glosario');
  if (!dl) return;
  const terminos = [...dl.querySelectorAll('dt')].map(dt => ({
    nombre: dt.textContent.trim(),
    definicion: dt.nextElementSibling?.textContent.trim() || '',
  })).filter(t => t.definicion);
  if (!terminos.length) return;

  // Los compuestos primero ("inflamación aguda" antes que "inflamación")
  terminos.sort((a, b) => b.nombre.length - a.nombre.length);

  // Dónde no se marca: títulos, el propio glosario, ligas, referencias, cajas
  const NO = 'h1,h2,h3,h4,a,button,.glosario,.refs,.aviso,.llevate,.destacado,.etiquetas,.kicker';
  const recorrido = document.createTreeWalker(prosa, NodeFilter.SHOW_TEXT, {
    acceptNode: n => (n.parentElement.closest(NO) || !n.data.trim())
      ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
  });
  const textos = [];
  while (recorrido.nextNode()) textos.push(recorrido.currentNode);

  const escapar = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const marcados = new Set();

  for (const t of terminos) {
    const re = new RegExp(`(?<!\\p{L})(${escapar(t.nombre)}(?:es|s)?)(?!\\p{L})`, 'iu');
    for (const nodo of textos) {
      if (!nodo.isConnected || nodo.parentElement.closest('.glosa-wrap')) continue;
      const m = re.exec(nodo.data);
      if (!m) continue;
      // Un término más largo ya marcado no se vuelve a partir
      if (marcados.has(m[1].toLowerCase())) break;
      const antes = nodo.data.slice(0, m.index);
      const despues = nodo.data.slice(m.index + m[1].length);
      const wrap = document.createElement('span');
      wrap.className = 'glosa-wrap';
      wrap.innerHTML = `<button type="button" class="glosa" aria-expanded="false"></button>` +
        `<span class="glosa-nota" role="tooltip"><b></b><span></span> ` +
        `<a href="#glosario">Ver el glosario</a></span>`;
      wrap.querySelector('button').textContent = m[1];
      wrap.querySelector('b').textContent = t.nombre;
      const def = t.definicion.length > 260 ? t.definicion.slice(0, 257).replace(/\s+\S*$/, '') + '…' : t.definicion;
      wrap.querySelector('.glosa-nota > span').textContent = def;
      const padre = nodo.parentNode;
      padre.insertBefore(document.createTextNode(antes), nodo);
      padre.insertBefore(wrap, nodo);
      nodo.data = despues;
      marcados.add(m[1].toLowerCase());
      break; // solo la primera aparición de cada término
    }
  }

  // Abrir y cerrar: clic (táctil y escritorio), Escape y clic fuera.
  // El hover y el foco los maneja la hoja de estilos.
  const todos = [...prosa.querySelectorAll('.glosa')];
  function cerrarTodo(salvo) {
    todos.forEach(b => { if (b !== salvo) { b.setAttribute('aria-expanded', 'false'); b.parentElement.classList.remove('abierta'); } });
  }
  todos.forEach(b => b.addEventListener('click', () => {
    const abierta = b.parentElement.classList.toggle('abierta');
    b.setAttribute('aria-expanded', abierta ? 'true' : 'false');
    cerrarTodo(b);
    if (abierta) acomodar(b.nextElementSibling);
  }));
  document.addEventListener('click', e => { if (!e.target.closest('.glosa-wrap')) cerrarTodo(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrarTodo(); });
  todos.forEach(b => b.addEventListener('mouseenter', () => acomodar(b.nextElementSibling)));

  // Que la nota no se salga por el borde derecho de la pantalla
  function acomodar(nota) {
    nota.style.marginLeft = '0';
    const r = nota.getBoundingClientRect();
    const exceso = r.right - (window.innerWidth - 14);
    if (exceso > 0) nota.style.marginLeft = `-${Math.min(exceso, r.left - 14)}px`;
  }
}

/* ---------- 5. Copiar ingredientes de cada receta ---------- */
function copiarIngredientes(prosa) {
  prosa.querySelectorAll('.receta').forEach(receta => {
    const lista = receta.querySelector('ul');
    const titulo = receta.querySelector('h3');
    if (!lista || !titulo) return;
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'btn btn-ghost copiar-ing';
    boton.textContent = 'Copiar ingredientes';
    lista.after(boton);
    copiarCon(boton, () =>
      `${titulo.textContent}\n` + [...lista.querySelectorAll('li')].map(li => `· ${li.textContent.trim()}`).join('\n'),
      'Ingredientes copiados');
  });
}

export function iniciarBitacora() {
  const seccion = document.querySelector('.entrada-sec');
  const prosa = document.querySelector('.entrada-sec .prosa');
  if (!seccion || !prosa) return;
  indice(prosa);
  progreso(seccion);
  compartir();
  glosarioEnElLugar(prosa);
  copiarIngredientes(prosa);
}
