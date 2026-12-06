function escaparHtml(valor) { return String(valor ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
const cantidadPiezasDestacadas = 5;
const imagenRespaldoDestacados =
  "https://placehold.co/500x625/F7F3EA/1F3B2C?text=Bosque+de+N%C3%A1yades";

function formatearPrecioDestacado(montoPrecio) {
  return `₡${Number(montoPrecio).toLocaleString("es-CR")}`;
}

function renderizarPiezasDestacadas(listaProductos) {
  const contenedorDestacados = document.getElementById("contenedorPiezasDestacadas");
  if (!contenedorDestacados) return;

  const piezasSeleccionadas = listaProductos
    .filter((productoItem) => Boolean(productoItem.activo))
    .slice(0, cantidadPiezasDestacadas);

  if (piezasSeleccionadas.length === 0) {
    contenedorDestacados.innerHTML = `
      <div class="col-12">
        <div class="nay-empty-state">
          <i class="fa-solid fa-gem d-block"></i>
          <span>No hay piezas destacadas disponibles por ahora.</span>
        </div>
      </div>
    `;
    return;
  }

  contenedorDestacados.innerHTML = piezasSeleccionadas
    .map((piezaActual) => {
      const rutaImagenFinal = piezaActual.rutaImagen || imagenRespaldoDestacados;
      const etiquetaColeccion = `Colección ${piezaActual.idColeccion}`;

      return `
        <div class="col-6 col-md-4 col-lg">
          <div class="card h-100">
            <img
              class="card-img-top"
              src="${escaparHtml(rutaImagenFinal)}"
              alt="${escaparHtml(piezaActual.nombre)}"
              style="aspect-ratio:4/5; object-fit:cover;"
              onerror="this.onerror=null; this.src='${imagenRespaldoDestacados}';"
            />
            <div class="card-body d-flex flex-column">
              <div class="text-uppercase small text-success mb-1">${etiquetaColeccion}</div>
              <h5 class="card-title mb-1">${escaparHtml(piezaActual.nombre)}</h5>
              <p class="fw-semibold mt-auto mb-2">${formatearPrecioDestacado(piezaActual.precio)}</p>
              <a class="btn btn-primary btn-sm" href="./detalleProducto.html?id=${piezaActual.idProducto}">
                Ver detalle
              </a>
            </div>
          </div>
        </div>
      `;
    })
    .join("");
}

async function inicializarPiezasDestacadas() {
  const contenedorDestacados = document.getElementById("contenedorPiezasDestacadas");
  if (!contenedorDestacados) return;

  try {
    const respuestaServidor = await fetch("/api/productos");
    if (!respuestaServidor.ok) {
      throw new Error(`Error HTTP ${respuestaServidor.status}`);
    }

    const listaProductos = await respuestaServidor.json();
    renderizarPiezasDestacadas(listaProductos);
  } catch (errorCargaDestacados) {
    console.error("Error al cargar piezas destacadas:", errorCargaDestacados);
    contenedorDestacados.innerHTML = `
      <div class="col-12">
        <div class="nay-empty-state">
          <i class="fa-solid fa-gem d-block"></i>
          <span>No fue posible cargar las piezas destacadas en este momento.</span>
        </div>
      </div>
    `;
  }
}

document.addEventListener("DOMContentLoaded", inicializarPiezasDestacadas);