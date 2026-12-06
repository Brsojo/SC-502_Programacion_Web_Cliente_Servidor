function escaparHtml(valor) { return String(valor ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

document.addEventListener("DOMContentLoaded", cargarColecciones);

const estadoVacio = document.getElementById("estadoVacio");

async function cargarColecciones() {
    try {
        const respuesta = await fetch("/api/colecciones");
        const colecciones = await respuesta.json();
        const contenedor = document.getElementById("contenedorColecciones");

        contenedor.innerHTML = "";

        colecciones.forEach(function (coleccion) {
            contenedor.innerHTML += `
                <div class="col-md-6 col-lg-4">
                    <a class="card h-100 text-decoration-none text-reset"
                       href="detalleColeccion.html?id=${coleccion.idColeccion}">
                        <img
                            class="card-img-top"
                            src="${escaparHtml(coleccion.rutaImagen)}"
                            style="aspect-ratio:4/3; object-fit:cover;"
                        >
                        <div class="card-body">
                            <h4 class="card-title">
                                ${escaparHtml(coleccion.nombre)}
                            </h4>
                            <p class="text-muted mb-0">
                                ${escaparHtml(coleccion.descripcion)}
                            </p>
                        </div>
                    </a>
                </div>
            `;
        });

        if (colecciones.length > 0) {
            estadoVacio.style.display = "none";
        }
    } catch (error) {
        console.error(error);
    }
}
