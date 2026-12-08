/* =============================================================
   main.js · Comportamiento común del sitio
   Se carga como módulo: <script type="module" src="assets/js/main.js">
   ============================================================= */

import { iniciarInstagram } from './instagram.js';
import { iniciarDatos } from './datos.js';
import { iniciarMovimiento } from './movimiento.js';
import { iniciarBitacora } from './bitacora.js';

/* ---------- 1. Menú móvil ---------- */
function menuMovil() {
  const btn = document.querySelector('.menu-btn');
  if (!btn) return;
  btn.addEventListener('click', () => {
    const abierto = document.body.classList.toggle('menu-abierto');
    btn.setAttribute('aria-expanded', abierto ? 'true' : 'false');
  });
  // Al tocar un enlace, cerrar
  document.querySelectorAll('.nav nav a').forEach(a =>
    a.addEventListener('click', () => document.body.classList.remove('menu-abierto'))
  );
}

/* ---------- 2. Marcar el enlace de la página actual ---------- */
function enlaceActivo() {
  const actual = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav nav a').forEach(a => {
    if (a.getAttribute('href') === actual) a.setAttribute('aria-current', 'page');
  });
}

/* ---------- 3. Año del pie ---------- */
function anio() {
  document.querySelectorAll('[data-anio]').forEach(el => {
    el.textContent = new Date().getFullYear();
  });
}

/* ---------- 4a. Envío del formulario ---------- */
/* Va directo a un Apps Script en la cuenta de Google de la terapeuta
   (../apps-script/, fuera del repo para no publicarlo): las respuestas clínicas no pasan por
   servidores nuestros. La URL va en data-envio del <form>.
   Se manda como text/plain porque Apps Script no responde a la consulta
   previa (preflight) que el navegador haría con application/json.
   No se guarda nada en el navegador. */
async function enviarFormulario(form) {
  const destino = form.dataset.envio;
  if (!destino) throw new Error('Formulario sin destino');

  const campos = new FormData(form);
  const datos = { slug: 'nadia' };
  for (const nombre of new Set(campos.keys())) {
    datos[nombre] = nombre === 'sabores' ? campos.getAll(nombre) : campos.get(nombre);
  }
  const respuesta = await fetch(destino, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(datos),
    signal: AbortSignal.timeout(60000),
  });
  const resultado = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok || !resultado.ok) throw new Error('Envío rechazado');
}

/* ---------- 4. Formulario por pasos ---------- */
/* El formulario clínico son 27 preguntas. Mostrarlas todas de golpe
   desanima; se reparten en 6 pasos con el avance visible.
   El envío está en la sección 4a. */
function formularioPasos() {
  const form = document.querySelector('[data-form-pasos]');
  if (!form) return;

  const pasos  = [...form.querySelectorAll('.paso-form')];
  const barra  = form.querySelector('.barra');
  const btnAnt = form.querySelector('[data-anterior]');
  const btnSig = form.querySelector('[data-siguiente]');
  const btnEnv = form.querySelector('[data-enviar]');
  let i = 0;

  // Construir la barra de avance
  pasos.forEach(() => barra.appendChild(document.createElement('span')));
  const tramos = [...barra.children];

  function mostrar(n) {
    i = Math.max(0, Math.min(n, pasos.length - 1));
    pasos.forEach((p, k) => p.classList.toggle('activo', k === i));
    tramos.forEach((t, k) => t.classList.toggle('ok', k <= i));
    btnAnt.style.visibility = i === 0 ? 'hidden' : 'visible';
    btnSig.hidden = i === pasos.length - 1;
    btnEnv.hidden = i !== pasos.length - 1;
    form.querySelector('[data-paso-actual]').textContent = i + 1;
    window.scrollTo({ top: form.offsetTop - 90, behavior: 'smooth' });
  }

  btnSig.addEventListener('click', () => {
    // Validación nativa solo del paso visible
    const invalido = pasos[i].querySelector(':invalid');
    if (invalido) { invalido.reportValidity(); return; }
    mostrar(i + 1);
  });
  btnAnt.addEventListener('click', () => mostrar(i - 1));

  // Sin preventDefault el navegador manda las respuestas clínicas en la URL.
  form.addEventListener('submit', async evento => {
    evento.preventDefault();
    const invalido = form.querySelector(':invalid');
    if (invalido) {
      mostrar(pasos.indexOf(invalido.closest('.paso-form')));
      invalido.reportValidity();
      return;
    }

    const estado = form.querySelector('[data-form-estado]');
    btnEnv.disabled = true;
    estado.hidden = false;
    estado.textContent = 'Enviando tus respuestas…';

    try {
      await enviarFormulario(form);
      form.hidden = true;
      const listo = document.querySelector('[data-form-listo]');
      listo.hidden = false;
      listo.focus();
      window.scrollTo({ top: listo.offsetTop - 90, behavior: 'smooth' });
    } catch {
      // Las respuestas siguen en la página: se puede reintentar sin volver a escribir.
      estado.textContent = 'No pudimos guardar tus respuestas. Siguen aquí: intenta de nuevo '
        + 'en un momento o escríbeme por WhatsApp.';
      btnEnv.disabled = false;
    }
  });

  form.querySelector('[data-total-pasos]').textContent = pasos.length;
  mostrar(0);
}

/* ---------- 5. Arranque ---------- */
document.addEventListener('DOMContentLoaded', () => {
  menuMovil();
  enlaceActivo();
  anio();
  formularioPasos();
  iniciarInstagram();
  iniciarDatos();
  iniciarMovimiento();
  iniciarBitacora();
});

// GA4: registra clics a WhatsApp como evento clic_whatsapp
// (sin los botones "Compartir por WhatsApp" de la bitácora: no son contactos con Nadia)
document.addEventListener('click', function (e) {
  const link = e.target.closest('a[href*="wa.me"]:not([data-wa]), a[href*="api.whatsapp.com"]:not([data-wa]), a[href*="whatsapp.com/send"]:not([data-wa]), a[href^="whatsapp:"]:not([data-wa])');
  if (!link || typeof gtag !== 'function') return;
  gtag('event', 'clic_whatsapp', {
    link_url: link.href,
    link_text: (link.textContent.trim() || link.getAttribute('aria-label') || '').slice(0, 100),
    ubicacion: link.dataset.ubicacion || link.closest('header, footer, section, [id]')?.id || 'sin_id'
  });
});
