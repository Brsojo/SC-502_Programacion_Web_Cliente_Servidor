// Carrito simulado: se guarda en localStorage y la "compra" se envía como cotización por WhatsApp.
const claveCarritoLocal = "carritoBosqueNayades";
const telefonoWhatsAppCotizacion = "50688985405";
const imagenRespaldoCarrito = "https://placehold.co/56x56/F7F3EA/1F3B2C?text=%20";

function leerCarrito() {
  try {
    const datosGuardados = JSON.parse(localStorage.getItem(claveCarritoLocal));
    return Array.isArray(datosGuardados) ? datosGuardados : [];
  } catch (errorLectura) {
    return [];
  }
}

function guardarCarrito(itemsCarrito) {
  try {
    localStorage.setItem(claveCarritoLocal, JSON.stringify(itemsCarrito));
  } catch (errorGuardado) {
    console.error("No se pudo guardar el carrito:", errorGuardado);
  }
  actualizarContadorCarrito();
}

function agregarAlCarrito(idProducto, cantidad, maximoExistencias) {
  const itemsCarrito = leerCarrito();
  const idNumerico = Number(idProducto);
  const cantidadNumerica = Math.max(1, Number(cantidad) || 1);
  const itemExistente = itemsCarrito.find((item) => item.idProducto === idNumerico);
  const tope = Number(maximoExistencias) > 0 ? Number(maximoExistencias) : Infinity;

  if (itemExistente) {
    itemExistente.cantidad = Math.min(itemExistente.cantidad + cantidadNumerica, tope);
  } else {
    itemsCarrito.push({ idProducto: idNumerico, cantidad: Math.min(cantidadNumerica, tope) });
  }

  guardarCarrito(itemsCarrito);
}

function contarUnidadesCarrito() {
  return leerCarrito().reduce((total, item) => total + Number(item.cantidad || 0), 0);
}

function actualizarContadorCarrito() {
  const enlaceCarrito = document.querySelector('header a[href$="carrito.html"]');
  if (!enlaceCarrito) return;

  let badgeCarrito = enlaceCarrito.querySelector(".badge-carrito");
  if (!badgeCarrito) {
    badgeCarrito = document.createElement("span");
    badgeCarrito.className = "badge rounded-pill bg-success ms-1 badge-carrito";
    enlaceCarrito.appendChild(badgeCarrito);
  }

  const unidades = contarUnidadesCarrito();
  badgeCarrito.textContent = unidades;
  badgeCarrito.classList.toggle("d-none", unidades === 0);
}

function formatearColonesCarrito(monto) {
  return `₡${Number(monto).toLocaleString("es-CR")}`;
}

function escaparHtml(texto) {
  return String(texto ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

/* ---------- Página carrito.html ---------- */

let lineasCarritoActuales = [];

function construirMensajeWhatsApp(lineas) {
  const detalle = lineas
    .map((linea) =>
      `• ${linea.nombre.trim()} x${linea.cantidad} — ${formatearColonesCarrito(linea.precio)} c/u ` +
      `(subtotal ${formatearColonesCarrito(linea.precio * linea.cantidad)})`
    )
    .join("\n");

  const total = lineas.reduce((suma, linea) => suma + linea.precio * linea.cantidad, 0);

  return (
    "¡Hola, Bosque de Náyades! Me gustaría cotizar las siguientes piezas:\n\n" +
    `${detalle}\n\n` +
    `Total estimado: ${formatearColonesCarrito(total)}\n\n` +
    "Quedo atento(a) a la disponibilidad y al costo de envío. ¡Gracias!"
  );
}

function renderizarCarrito() {
  const contenidoCarrito = document.getElementById("contenidoCarrito");
  const estadoVacio = document.getElementById("estadoVacioCarrito");
  const cuerpoTabla = document.getElementById("cuerpoCarrito");
  const totalCarrito = document.getElementById("totalCarrito");

  if (!contenidoCarrito || !estadoVacio || !cuerpoTabla) return;

  const hayProductos = lineasCarritoActuales.length > 0;
  contenidoCarrito.classList.toggle("d-none", !hayProductos);
  estadoVacio.classList.toggle("d-none", hayProductos);

  cuerpoTabla.innerHTML = lineasCarritoActuales
    .map((linea) => `
      <tr>
        <td>
          <div class="d-flex align-items-center gap-2">
            <img src="${escaparHtml(linea.rutaImagen || imagenRespaldoCarrito)}" width="56" height="56"
              alt="${escaparHtml(linea.nombre)}" style="object-fit:cover; border-radius:.5rem;"
              onerror="this.onerror=null; this.src='${imagenRespaldoCarrito}';" />
            <a href="./detalleProducto.html?id=${linea.idProducto}" class="text-decoration-none">${escaparHtml(linea.nombre)}</a>
          </div>
        </td>
        <td>${formatearColonesCarrito(linea.precio)}</td>
        <td>
          <input type="number" class="form-control form-control-sm" min="1" max="${linea.existencias}"
            value="${linea.cantidad}" data-cantidad-id="${linea.idProducto}" aria-label="Cantidad" />
        </td>
        <td class="fw-semibold">${formatearColonesCarrito(linea.precio * linea.cantidad)}</td>
        <td>
          <button type="button" class="btn btn-danger btn-sm" title="Eliminar" data-eliminar-id="${linea.idProducto}">
            <i class="fa-solid fa-trash"></i>
          </button>
        </td>
      </tr>
    `)
    .join("");

  if (totalCarrito) {
    const total = lineasCarritoActuales.reduce((suma, linea) => suma + linea.precio * linea.cantidad, 0);
    totalCarrito.textContent = formatearColonesCarrito(total);
  }
}

function sincronizarCarritoGuardado() {
  guardarCarrito(lineasCarritoActuales.map(({ idProducto, cantidad }) => ({ idProducto, cantidad })));
}

function configurarEventosCarrito() {
  const cuerpoTabla = document.getElementById("cuerpoCarrito");
  const btnVaciar = document.getElementById("btnVaciarCarrito");
  const btnWhatsApp = document.getElementById("btnCotizarWhatsApp");

  cuerpoTabla?.addEventListener("change", (evento) => {
    const idCantidad = evento.target.dataset.cantidadId;
    if (!idCantidad) return;

    const linea = lineasCarritoActuales.find((item) => item.idProducto === Number(idCantidad));
    if (!linea) return;

    const nuevaCantidad = Math.floor(Number(evento.target.value)) || 1;
    linea.cantidad = Math.min(Math.max(nuevaCantidad, 1), linea.existencias);
    sincronizarCarritoGuardado();
    renderizarCarrito();
  });

  cuerpoTabla?.addEventListener("click", (evento) => {
    const botonEliminar = evento.target.closest("[data-eliminar-id]");
    if (!botonEliminar) return;

    const idEliminar = Number(botonEliminar.dataset.eliminarId);
    lineasCarritoActuales = lineasCarritoActuales.filter((item) => item.idProducto !== idEliminar);
    sincronizarCarritoGuardado();
    renderizarCarrito();
  });

  btnVaciar?.addEventListener("click", () => {
    if (!confirm("¿Deseas vaciar el carrito?")) return;
    lineasCarritoActuales = [];
    sincronizarCarritoGuardado();
    renderizarCarrito();
  });

  btnWhatsApp?.addEventListener("click", () => {
    if (lineasCarritoActuales.length === 0) return;
    const mensaje = construirMensajeWhatsApp(lineasCarritoActuales);
    const urlWhatsApp = `https://wa.me/${telefonoWhatsAppCotizacion}?text=${encodeURIComponent(mensaje)}`;
    window.open(urlWhatsApp, "_blank", "noopener");
  });
}

async function inicializarPaginaCarrito() {
  configurarEventosCarrito();

  const itemsGuardados = leerCarrito();
  if (itemsGuardados.length === 0) {
    renderizarCarrito();
    return;
  }

  try {
    const respuesta = await fetch("/api/productos");
    if (!respuesta.ok) throw new Error(`Error HTTP ${respuesta.status}`);
    const productos = await respuesta.json();

    // Se usan los datos actuales del servidor y se descartan productos inexistentes, inactivos o agotados.
    lineasCarritoActuales = itemsGuardados
      .map((item) => {
        const producto = productos.find((p) => p.idProducto === Number(item.idProducto));
        if (!producto || !producto.activo || Number(producto.existencias) <= 0) return null;
        return {
          idProducto: producto.idProducto,
          nombre: producto.nombre,
          precio: Number(producto.precio),
          rutaImagen: producto.rutaImagen,
          existencias: Number(producto.existencias),
          cantidad: Math.min(Math.max(Number(item.cantidad) || 1, 1), Number(producto.existencias))
        };
      })
      .filter(Boolean);

    sincronizarCarritoGuardado();
  } catch (errorCarga) {
    console.error("No se pudieron cargar los productos del carrito:", errorCarga);
  }

  renderizarCarrito();
}

document.addEventListener("DOMContentLoaded", () => {
  actualizarContadorCarrito();
  if (document.getElementById("cuerpoCarrito")) {
    inicializarPaginaCarrito();
  }
});
