/* =============================================================
   movimiento.js · Aparición al hacer scroll y pequeños gestos
   Las animaciones viven en la hoja de estilos (sección 14b);
   aquí solo se marca qué entra y cuándo.
   ============================================================= */

/* Qué elementos entran en escena al llegar a ellos.
   La portada no: tiene su propia entrada al cargar (CSS). */
const SELECTORES = [
  '.sec-head > *',
  '.card',
  '.post',
  '.split > *',
  '.wrap.center > *',
  '.pasos .paso',
  '.llevate',
  '.receta',
  '.lateral > *',
];

function marcar() {
  const nodos = new Set();
  SELECTORES.forEach(sel =>
    document.querySelectorAll(sel).forEach(el => {
      if (el.closest('.hero') || el.closest('footer')) return;
      nodos.add(el);
    })
  );
  nodos.forEach(el => el.classList.add('revela'));

  // Cascada: cada elemento espera según su lugar entre los hermanos marcados
  nodos.forEach(el => {
    const hermanos = [...el.parentElement.children].filter(h => h.classList.contains('revela'));
    el.style.setProperty('--i', hermanos.indexOf(el));
  });
  return [...nodos];
}

function observar(nodos) {
  if (!('IntersectionObserver' in window)) {
    nodos.forEach(el => el.classList.add('visto'));
    return;
  }
  const obs = new IntersectionObserver((entradas, o) => {
    entradas.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('visto');
      o.unobserve(e.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  nodos.forEach(el => obs.observe(el));
}

/* La barra de navegación se despega al bajar */
function barraFlotante() {
  const nav = document.querySelector('.nav');
  if (!nav) return;
  let marcado = false;
  const revisar = () => {
    const abajo = window.scrollY > 40;
    if (abajo !== marcado) { marcado = abajo; nav.classList.toggle('flotando', abajo); }
  };
  window.addEventListener('scroll', revisar, { passive: true });
  revisar();
}

export function iniciarMovimiento() {
  document.documentElement.classList.add('anim');
  observar(marcar());
  barraFlotante();
}
