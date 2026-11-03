/* =============================================================
   datos.js · Precios, duraciones y horarios desde la base de Emi
   El HTML ya trae los valores escritos: son el respaldo. Este módulo
   solo los reemplaza si la respuesta de Supabase llega completa.
   Si algo falla, la página se queda como está. Ver CLAUDE.md.
   ============================================================= */

// Llave publicable de Supabase (va en el navegador por diseño).
// Nunca poner aquí la service_role ni otra llave.
const LLAVE = 'sb_publishable__pS2_pj-B6P1J-4ZCb1w8A_n__80lDE';

const URL_RPC = 'https://yiqfleolnnpxclzlwoxe.supabase.co/rest/v1/rpc/sitio_publico';
const SLUG = 'nadia';
const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

/* Los servicios se amarran por nombre normalizado, no por id:
   la app de Emi los borra y recrea cada vez que se guarda. */
function normalizar(texto) {
  return String(texto).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

function formatoPrecio(precio, moneda) {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency', currency: moneda || 'MXN', maximumFractionDigits: 0,
  }).format(precio);
}

// "10:00:00" o "10:00" → "10:00"
const hora = h => String(h).slice(0, 5);

// Un valor si todos coinciden; si no, "mínimo – máximo"
function rango(valores, formato) {
  const min = Math.min(...valores), max = Math.max(...valores);
  return min === max ? formato(min) : `${formato(min)} – ${formato(max)}`;
}

async function pedirDatos() {
  const resp = await fetch(URL_RPC, {
    method: 'POST',
    headers: { apikey: LLAVE, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_slug: SLUG }),
    signal: AbortSignal.timeout(8000),
  });
  if (!resp.ok) throw new Error(`sitio_publico respondió ${resp.status}`);
  const datos = await resp.json();
  if (!datos || !Array.isArray(datos.servicios)) throw new Error('respuesta sin servicios');
  return datos;
}

/* ---------- Precios y duraciones ----------
   <… data-servicio="cierre de cadera">
     <span data-dato="precio" data-modalidad="in_person">$2,300</span>
     <span data-dato="duracion">180</span>
   Sin data-modalidad se toma el rango de todas las variantes. */
function pintarServicios(servicios) {
  const porNombre = new Map(servicios.map(s => [normalizar(s.nombre), s]));

  document.querySelectorAll('[data-servicio]').forEach(bloque => {
    const servicio = porNombre.get(normalizar(bloque.dataset.servicio));
    if (!servicio || !Array.isArray(servicio.variantes)) return; // se queda el respaldo

    bloque.querySelectorAll('[data-dato]').forEach(el => {
      const mod = el.dataset.modalidad;
      const variantes = servicio.variantes.filter(v => !mod || v.modalidad === mod);

      if (el.dataset.dato === 'precio') {
        const precios = variantes.map(v => v.precio).filter(Number.isFinite);
        if (!precios.length) return;
        const moneda = variantes[0].moneda;
        escribir(el, rango(precios, p => formatoPrecio(p, moneda)));
      } else if (el.dataset.dato === 'duracion') {
        const minutos = variantes.map(v => v.duracion_min).filter(Number.isFinite);
        if (!minutos.length) return;
        escribir(el, rango(minutos, String));
      }
    });
  });
}

/* Solo si el valor cambió respecto al respaldo del HTML, se marca para que
   la hoja de estilos lo destelle un instante (sección 14b). */
function escribir(el, texto) {
  if (el.textContent === texto) return;
  el.textContent = texto;
  el.classList.add('actualizado');
}

/* ---------- Horarios ----------
   <div data-horarios="virtual"> o <div data-horarios="in_person">
   Un bloque con modalidad null sirve para cualquiera: sale en ambas listas. */
function pintarHorarios(horarios) {
  if (!Array.isArray(horarios) || !horarios.length) return; // se queda el respaldo

  // Semana de lunes a domingo
  const orden = h => [(h.dia + 6) % 7, hora(h.inicio)];
  const ordenados = horarios
    .filter(h => Number.isInteger(h.dia) && DIAS[h.dia] && h.inicio && h.fin)
    .sort((a, b) => {
      const [da, ia] = orden(a), [db, ib] = orden(b);
      return da - db || ia.localeCompare(ib);
    });

  document.querySelectorAll('[data-horarios]').forEach(lista => {
    const mod = lista.dataset.horarios;
    const bloques = ordenados.filter(h => h.modalidad === mod || h.modalidad == null);

    if (!bloques.length) {
      const fila = document.createElement('div');
      fila.className = 'horario';
      fila.innerHTML = '<span>Sin horario por ahora</span>';
      lista.replaceChildren(fila);
      return;
    }

    lista.replaceChildren(...bloques.map(h => {
      const fila = document.createElement('div');
      fila.className = 'horario';
      const dia = document.createElement('span');
      dia.textContent = DIAS[h.dia];
      const horas = document.createElement('b');
      horas.textContent = `${hora(h.inicio)} – ${hora(h.fin)}`;
      fila.append(dia, horas);
      return fila;
    }));
  });
}

/* ---------- Arranque ----------
   Una sola llamada, y solo en páginas que muestran estos datos. */
export async function iniciarDatos() {
  if (!document.querySelector('[data-servicio], [data-horarios]')) return;
  if (LLAVE === 'PEGAR_AQUI') return; // sin llave no hay a quién preguntar

  try {
    const datos = await pedirDatos();
    pintarServicios(datos.servicios);
    pintarHorarios(datos.horarios);
  } catch (err) {
    console.warn('Datos de Supabase no disponibles; se muestran los de respaldo.', err.message);
  }
}
