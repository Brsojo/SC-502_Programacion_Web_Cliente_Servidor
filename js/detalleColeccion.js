function escaparHtml(valor) { return String(valor ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

document.addEventListener("DOMContentLoaded", cargarProductosColeccion);

const estadoVacio = document.getElementById("estadoVacio");

async function cargarProductosColeccion() {

    try {

        // Obtener el ID de la colección desde la URL
        const parametros = new URLSearchParams(window.location.search);
        const idColeccion = parametros.get("id");

        console.log("ID recibido:", idColeccion);

        // Obtener el nombre de la colección
        const respuestaColecciones = await fetch(
            "/api/colecciones"
        );

        const colecciones = await respuestaColecciones.json();

        const coleccion = colecciones.find(
            function (c) {
                return Number(c.idColeccion) === Number(idColeccion);
            }
        );

        const nombre = document.getElementById("nombreColeccion");

        if (!coleccion) {
            nombre.textContent = "Colección no encontrada";
            estadoVacio.style.display = "block";
            return;
        }

        nombre.textContent = coleccion.nombre;


        // Obtener los productos
        const respuesta = await fetch(
            "/api/productos"
        );

        const productos = await respuesta.json();

        const contenedor = document.getElementById(
            "contenedorProductos"
        );

        contenedor.innerHTML = "";

        // Filtrar los productos de la colección seleccionada
        const productosColeccion = productos.filter(
            function (producto) {
                return Number(producto.idColeccion) === Number(idColeccion)
                    && producto.activo === true;
            }
        );

        // Comprobar si existen productos
        if (productosColeccion.length === 0) {

            estadoVacio.style.display = "block";
            return;

        }

        estadoVacio.style.display = "none";

        // Mostrar los productos
        productosColeccion.forEach(
            function (producto) {

                contenedor.innerHTML +=

                    `
                <div class="col-6 col-md-4 col-lg-3">

                    <div class="card h-100">

                        <img
                            class="card-img-top"
                            src="${escaparHtml(producto.rutaImagen)}"
                            alt="${escaparHtml(producto.nombre)}"
                            style="aspect-ratio:4/5; object-fit:cover;"
                        >

                        <div class="card-body">

                            <h5 class="card-title">
                                ${escaparHtml(producto.nombre)}
                            </h5>

                            <p class="card-text text-muted small">
                                ${escaparHtml(producto.descripcion)}
                            </p>

                            <div class="d-flex justify-content-between align-items-center">

                                <span class="fw-semibold">
                                    ₡${Number(producto.precio).toLocaleString("es-CR")}
                                </span>

                                <a class="btn btn-sm btn-primary"
                                   href="detalleProducto.html?id=${producto.idProducto}">
                                    Ver
                                </a>

                            </div>

                        </div>

                    </div>

                </div>
                `;

            }
        );

    } catch (error) {

        console.error(error);

    }

}
