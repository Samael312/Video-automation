// "En proceso": videos empezados que aun no estan listos. Permite volver a uno al salir de su pantalla (p. ej. mientras se renderiza).
import {$, el, tag, fecha, pedir, rutaVideo, NOMBRE_OK} from './comun.js';

const TEXTO_FASE = {
  preparando: 'Preparando…',
  planificando: 'Claude está planificando…',
  revision: 'Esperando que revises la vista previa',
  renderizando: 'Renderizando…',
  error: 'Algo salió mal: ábrelo para reintentar',
  necesita_accion: 'Necesita que hagas algo',
  interrumpido: 'Se interrumpió: ábrelo para reintentar',
};

async function cargar() {
  const r = await pedir('/api/en-proceso');
  return r.ok && Array.isArray(r.datos) ? r.datos.filter((v) => v.plan && NOMBRE_OK.test(v.nombre)) : [];
}

/** Toda la tarjeta es el enlace: tocarla en cualquier parte abre el video. */
const tarjeta = (v, recargar) => {
  const borrar = el('button', {type: 'button', className: 'proceso-borrar', title: 'Quitar este video del proceso', 'aria-label': `Quitar ${v.nombre}`, textContent: '🗑'});
  borrar.addEventListener('click', async () => {
    if (v.activo) return window.alert('Se está trabajando en este video. Ábrelo y cancela primero.');
    if (!window.confirm(`¿Quitar «${v.nombre}» del proceso?

Se borra la grabación subida y lo que se avanzó. El guion no se toca.`)) return;
    borrar.disabled = true;
    const r = await pedir(`/api/en-proceso/${encodeURIComponent(v.plan)}/${encodeURIComponent(v.nombre)}/eliminar`, 'POST');
    if (!r.ok) {
      borrar.disabled = false;
      return window.alert((r.datos && r.datos.error) || 'No se pudo quitar. Inténtalo otra vez.');
    }
    recargar();
  });
  return el(
    'article',
    {className: `video-card proceso-card${v.activo ? ' trabajando' : ''}`},
    el(
      'a',
      {className: 'proceso-enlace', href: rutaVideo(v.plan, v.nombre)},
      el(
        'div',
        {className: 'video-card-cuerpo'},
        el('span', {className: 'proceso-estado', textContent: `${v.activo ? '⏳ ' : v.fase === 'error' || v.fase === 'necesita_accion' || v.fase === 'interrumpido' ? '⚠️ ' : ''}${TEXTO_FASE[v.fase] || v.fase}`}),
        el('h3', {textContent: v.nombre}),
        el('div', {className: 'tags'}, tag(v.plan, 'plan-tag'), v.actualizado ? el('span', {className: 'fecha-chica', textContent: fecha(v.actualizado)}) : null),
        el('span', {className: 'proceso-ir', textContent: v.activo ? 'Ver cómo va →' : 'Continuar →'}),
      ),
    ),
    borrar,
  );
};

/** Numero de videos en proceso en el menu (oculto si no hay). */
export async function actualizarInsignia() {
  const n = $('nav-proceso-n');
  if (!n) return;
  const videos = await cargar();
  n.hidden = videos.length === 0;
  n.textContent = String(videos.length);
}

/** Seccion corta dentro de otra pagina: pinta las tarjetas en `listaId` y muestra u oculta `secId`. */
export async function mostrarEnProceso(secId, listaId) {
  const sec = $(secId);
  const lista = $(listaId);
  if (!sec || !lista) return;
  const videos = await cargar();
  sec.hidden = videos.length === 0;
  lista.replaceChildren(...videos.map((v) => tarjeta(v, () => mostrarEnProceso(secId, listaId).then(actualizarInsignia))));
}

/** Pagina propia (#/en-proceso). */
export async function mostrarPaginaProceso() {
  const lista = $('proceso-lista-pagina');
  lista.replaceChildren(el('p', {className: 'vacio', textContent: 'Cargando…'}));
  const videos = await cargar();
  lista.replaceChildren(...(videos.length ? videos.map((v) => tarjeta(v, mostrarPaginaProceso)) : [el('div', {className: 'vacio'}, el('p', {textContent: 'No tienes videos en proceso. Cuando empieces uno, aparecerá aquí hasta que esté listo.'}), el('a', {className: 'primario enlace', href: '#/editar', textContent: 'Editar un video'}))]));
  actualizarInsignia();
}
