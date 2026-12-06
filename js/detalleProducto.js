const imagenRespaldoDetalle = "https://placehold.co/500x625/F7F3EA/1F3B2C?text=Bosque+de+N%C3%A1yades";

function formatearMonedaColones(montoPrecio) {
  return `₡${Number(montoPrecio).toLocaleString("es-CR")}`;
}

function resolverRutaCatalogo() {
  return window.location.pathname.includes("/paginas/")
    ? "../catalogo.html"
    : "./catalogo.html";
}

let productoDetalleActual = null;

function configurarAgregarCarrito() {
  const formAgregarCarrito = document.getElementById("formAgregarCarritoDetalle");
  const mensajeAgregado = document.getElementById("mensajeAgregadoCarrito");
  if (!formAgregarCarrito) return;

  formAgregarCarrito.addEventListener("submit", (eventoEnvio) => {
    eventoEnvio.preventDefault();
    if (!productoDetalleActual) return;

    const inputCantidad = document.getElementById("cantidad");
    agregarAlCarrito(
      productoDetalleActual.idProducto,
      inputCantidad ? inputCantidad.value : 1,
      productoDetalleActual.existencias
    );

    if (mensajeAgregado) mensajeAgregado.classList.remove("d-none");
  });
}

function pintarProductoDetalle(productoDetalle) {
  productoDetalleActual = productoDetalle;
  const elementoImagen = document.getElementById("imagenProductoDetalle");
  const elementoCategoria = document.getElementById("categoriaProductoDetalle");
  const elementoNombre = document.getElementById("nombreProductoDetalle");
  const elementoPrecio = document.getElementById("precioProductoDetalle");
  const elementoDescripcion = document.getElementById("descripcionProductoDetalle");
  const badgeDisponible = document.getElementById("badgeDisponibleDetalle");
  const badgeAgotado = document.getElementById("badgeAgotadoDetalle");
  const elementoExistencias = document.getElementById("existenciasProductoDetalle");
  const enlaceColeccion = document.getElementById("enlaceColeccionDetalle");
  const inputIdProductoCarrito = document.getElementById("inputIdProductoCarrito");
  const inputIdProductoFavorito = document.getElementById("inputIdProductoFavorito");
  const inputCantidad = document.getElementById("cantidad");
  const botonAgregarCarrito = document.getElementById("btnAgregarCarritoDetalle");

  const tieneStock = Number(productoDetalle.existencias) > 0 && Boolean(productoDetalle.activo);

  if (elementoImagen) {
    elementoImagen.src = productoDetalle.rutaImagen || imagenRespaldoDetalle;
    elementoImagen.alt = productoDetalle.nombre;
    elementoImagen.onerror = () => {
      elementoImagen.onerror = null;
      elementoImagen.src = imagenRespaldoDetalle;
    };
  }

  if (elementoCategoria) {
    elementoCategoria.textContent = `Categoría ${productoDetalle.idCategoria}`;
  }

  if (elementoNombre) {
    elementoNombre.textContent = productoDetalle.nombre;
  }

  if (elementoPrecio) {
    elementoPrecio.textContent = formatearMonedaColones(productoDetalle.precio);
  }

  if (elementoDescripcion) {
    elementoDescripcion.textContent = productoDetalle.descripcion;
  }

  if (badgeDisponible && badgeAgotado) {
    badgeDisponible.classList.toggle("d-none", !tieneStock);
    badgeAgotado.classList.toggle("d-none", tieneStock);
  }

  if (elementoExistencias) {
    elementoExistencias.textContent = `${productoDetalle.existencias} en existencia`;
  }

  if (enlaceColeccion) {
    enlaceColeccion.textContent = `Colección ${productoDetalle.idColeccion}`;
    enlaceColeccion.href = `${resolverRutaCatalogo()}?idColeccion=${productoDetalle.idColeccion}`;
  }

  if (inputIdProductoCarrito) {
    inputIdProductoCarrito.value = productoDetalle.idProducto;
  }

  if (inputIdProductoFavorito) {
    inputIdProductoFavorito.value = productoDetalle.idProducto;
  }

  if (inputCantidad) {
    inputCantidad.max = Math.max(Number(productoDetalle.existencias) || 1, 1);
    inputCantidad.disabled = !tieneStock;
  }

  if (botonAgregarCarrito) {
    botonAgregarCarrito.disabled = !tieneStock;
  }
}

async function inicializarDetalleProducto() {
  configurarAgregarCarrito();
  const parametrosConsulta = new URLSearchParams(window.location.search);
  const idProductoUrl = parametrosConsulta.get("id");
  const elementoNombre = document.getElementById("nombreProductoDetalle");
  const elementoDescripcion = document.getElementById("descripcionProductoDetalle");

  if (!idProductoUrl) {
    if (elementoNombre) elementoNombre.textContent = "Producto no especificado";
    if (elementoDescripcion) elementoDescripcion.textContent = "Falta el parámetro ?id= en la URL.";
    return;
  }

  try {
    const respuestaServidor = await fetch(`/api/productos/${encodeURIComponent(idProductoUrl)}`);
    if (!respuestaServidor.ok) {
      throw new Error(`Error HTTP ${respuestaServidor.status}`);
    }

    const productoDetalle = await respuestaServidor.json();
    pintarProductoDetalle(productoDetalle);
  } catch (errorCargaDetalle) {
    console.error("Error al obtener el detalle del producto:", errorCargaDetalle);
    if (elementoNombre) elementoNombre.textContent = "Producto no encontrado";
    if (elementoDescripcion) {
      elementoDescripcion.textContent = "No fue posible cargar la información de esta pieza.";
    }
  }
}

document.addEventListener("DOMContentLoaded", inicializarDetalleProducto);