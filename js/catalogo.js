let listaProductosCache = [];
let coleccionActiva = null;
let textoBusquedaActivo = "";

const imagenRespaldo = "https://placehold.co/500x625/F7F3EA/1F3B2C?text=Bosque+de+N%C3%A1yades";

function formatearPrecioColones(montoPrecio) {
  return `₡${Number(montoPrecio).toLocaleString("es-CR")}`;
}

function renderizarCatalogo() {
  const contenedorCatalogo = document.getElementById("contenedorCatalogo");
  const estadoVacioCatalogo = document.getElementById("estadoVacioCatalogo");

  if (!contenedorCatalogo || !estadoVacioCatalogo) return;

  const productosFiltrados = listaProductosCache.filter((producto) => {
    if (!producto.activo) return false;

    const coincideColeccion =
      coleccionActiva === null || Number(producto.idColeccion) === Number(coleccionActiva);

    const textoNormalizado = textoBusquedaActivo.trim().toLowerCase();
    const coincideBusqueda =
      !textoNormalizado ||
      producto.nombre.toLowerCase().includes(textoNormalizado) ||
      producto.descripcion.toLowerCase().includes(textoNormalizado);

    return coincideColeccion && coincideBusqueda;
  });

  if (productosFiltrados.length === 0) {
    contenedorCatalogo.innerHTML = "";
    estadoVacioCatalogo.style.display = "block";
    return;
  }

  estadoVacioCatalogo.style.display = "none";

  contenedorCatalogo.innerHTML = productosFiltrados
    .map((producto) => {
      const rutaImagenFinal = producto.rutaImagen || imagenRespaldo;
      const etiquetaColeccion = `Colección ${producto.idColeccion}`;

      return `
        <div class="col-6 col-md-4 col-lg-3">
          <div class="card h-100">
            <img
              class="card-img-top"
              src="${rutaImagenFinal}"
              alt="${producto.nombre}"
              style="aspect-ratio:4/5; object-fit:cover;"
              onerror="this.onerror=null; this.src='${imagenRespaldo}';"
            />
            <div class="card-body d-flex flex-column">
              <div class="text-uppercase small text-success mb-1">${etiquetaColeccion}</div>
              <h5 class="card-title mb-1">${producto.nombre}</h5>
              <p class="fw-semibold mt-auto mb-2">${formatearPrecioColones(producto.precio)}</p>
              <a class="btn btn-primary btn-sm" href="./detalleProducto.html?id=${producto.idProducto}">Ver detalle</a>
            </div>
          </div>
        </div>
      `;
    })
    .join("");
}

function actualizarBotonesFiltro(idBotonActivo) {
  const botonesFiltro = document.querySelectorAll("#barraFiltros button[type='button']");
  botonesFiltro.forEach((botonActual) => {
    botonActual.classList.remove("btn-success");
    botonActual.classList.add("btn-outline-secondary");
  });

  const botonSeleccionado = document.getElementById(idBotonActivo);
  if (botonSeleccionado) {
    botonSeleccionado.classList.remove("btn-outline-secondary");
    botonSeleccionado.classList.add("btn-success");
  }
}

function configurarEventosCatalogo() {
  const btnFiltroTodas = document.getElementById("btnFiltroTodas");
  const btnFiltroColeccion1 = document.getElementById("btnFiltroColeccion1");
  const btnFiltroColeccion2 = document.getElementById("btnFiltroColeccion2");
  const formBusqueda = document.getElementById("formBusqueda");
  const inputBusqueda = document.getElementById("inputBusqueda");

  if (btnFiltroTodas) {
    btnFiltroTodas.addEventListener("click", () => {
      coleccionActiva = null;
      actualizarBotonesFiltro("btnFiltroTodas");
      renderizarCatalogo();
    });
  }

  if (btnFiltroColeccion1) {
    btnFiltroColeccion1.addEventListener("click", () => {
      coleccionActiva = 1;
      actualizarBotonesFiltro("btnFiltroColeccion1");
      renderizarCatalogo();
    });
  }

  if (btnFiltroColeccion2) {
    btnFiltroColeccion2.addEventListener("click", () => {
      coleccionActiva = 2;
      actualizarBotonesFiltro("btnFiltroColeccion2");
      renderizarCatalogo();
    });
  }

  if (inputBusqueda) {
    inputBusqueda.addEventListener("input", (eventoEntrada) => {
      textoBusquedaActivo = eventoEntrada.target.value;
      renderizarCatalogo();
    });
  }

  if (formBusqueda) {
    formBusqueda.addEventListener("submit", (eventoEnvio) => {
      eventoEnvio.preventDefault();
      textoBusquedaActivo = inputBusqueda ? inputBusqueda.value : "";
      renderizarCatalogo();
    });
  }
}

async function inicializarCatalogo() {
  try {
    const respuesta = await fetch('/api/colecciones');
    if (!respuesta.ok) throw new Error('No se pudieron cargar las colecciones');
    const colecciones = await respuesta.json();
    const barra = document.getElementById('barraFiltros');
    barra.querySelectorAll('[data-coleccion]').forEach(b => b.remove());
    for (const coleccion of colecciones) {
      const boton = document.createElement('button');
      boton.type = 'button'; boton.className = 'btn btn-sm btn-outline-secondary';
      boton.id = 'filtroDinamico' + coleccion.idColeccion;
      boton.textContent = coleccion.nombre;
      boton.onclick = () => { coleccionActiva = coleccion.idColeccion; actualizarBotonesFiltro(boton.id); renderizarCatalogo(); };
      barra.appendChild(boton);
    }
  } catch (error) { console.error(error); }
  configurarEventosCatalogo();

  try {
    const respuestaApi = await fetch("/api/productos");
    if (!respuestaApi.ok) {
      throw new Error(`Error HTTP ${respuestaApi.status}`);
    }

    listaProductosCache = await respuestaApi.json();
    renderizarCatalogo();
  } catch (errorCargaCatalogo) {
    console.error("No se pudieron cargar los productos:", errorCargaCatalogo);
    const estadoVacioCatalogo = document.getElementById("estadoVacioCatalogo");
    if (estadoVacioCatalogo) {
      estadoVacioCatalogo.style.display = "block";
    }
  }
}

document.addEventListener("DOMContentLoaded", inicializarCatalogo);