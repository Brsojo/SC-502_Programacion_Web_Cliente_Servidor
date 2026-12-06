const express = require("express");
const fs = require("node:fs/promises");
const path = require("node:path");

const app = express();
const puertoServidor = 3000;

const rutaCarpetaEstatica = __dirname;
const rutaArchivoProductos = path.join(__dirname, "data", "productos.json");

const rutaArchivoColecciones = path.join(
    __dirname,
    "data",
    "colecciones.json"
);



app.use(express.json());

app.use((req, res, next) => {
  const ruta = decodeURIComponent(req.path);
  if (!/^\/(?:[^/]+\.html|(?:js|css|imagenes)\/.*)?$/i.test(ruta) && !ruta.startsWith('/api/')) return res.sendStatus(404);
  if (ruta.split('/').some(p => p === '..' || p.startsWith('.'))) return res.sendStatus(404);
  next();
});
app.use(express.static(rutaCarpetaEstatica));
const { instalarRoles, requiereAdmin } = require('./rolesServidor');
instalarRoles(app);

async function leerProductos() {
  try {
    const contenidoJson = await fs.readFile(rutaArchivoProductos, "utf8");
    return JSON.parse(contenidoJson);
  } catch (errorLectura) {
    if (errorLectura.code === "ENOENT") {
      await fs.mkdir(path.dirname(rutaArchivoProductos), { recursive: true });
      await fs.writeFile(rutaArchivoProductos, "[]", "utf8");
      return [];
    }
    throw errorLectura;
  }
}

async function guardarProductos(listaProductos) {
  await fs.mkdir(path.dirname(rutaArchivoProductos), { recursive: true });
  await fs.writeFile(
    rutaArchivoProductos,
    JSON.stringify(listaProductos, null, 2),
    "utf8"
  );
}

app.get("/api/productos", async (req, res, next) => {
  try {
    const listaProductos = await leerProductos();
    const { idCategoria, idColeccion } = req.query;

    let productosFiltrados = listaProductos;

    if (idCategoria !== undefined) {
      productosFiltrados = productosFiltrados.filter(
        (productoItem) => productoItem.idCategoria === Number(idCategoria)
      );
    }

    if (idColeccion !== undefined) {
      productosFiltrados = productosFiltrados.filter(
        (productoItem) => productoItem.idColeccion === Number(idColeccion)
      );
    }

    res.json(productosFiltrados);
  } catch (errorPeticion) {
    next(errorPeticion);
  }
});

app.get("/api/productos/:id", async (req, res, next) => {
  try {
    const idProductoBuscado = Number(req.params.id);
    if (!Number.isInteger(idProductoBuscado) || idProductoBuscado <= 0) {
      return res.status(400).json({ error: "Id de producto inválido" });
    }

    const listaProductos = await leerProductos();
    const productoEncontrado = listaProductos.find(
      (productoItem) => productoItem.idProducto === idProductoBuscado
    );

    if (!productoEncontrado) {
      return res.status(404).json({ error: "Producto no encontrado" });
    }

    res.json(productoEncontrado);
  } catch (errorPeticion) {
    next(errorPeticion);
  }
});

app.post("/api/productos", async (req, res, next) => {
  try {
    const {
      idCategoria,
      idColeccion,
      nombre,
      descripcion,
      precio,
      existencias,
      rutaImagen = null,
      activo = true
    } = req.body;

    if (
      typeof nombre !== "string" || !nombre.trim() ||
      typeof descripcion !== "string" || !descripcion.trim() ||
      !Number.isFinite(precio) || precio < 0 ||
      !Number.isFinite(existencias) || existencias < 0
    ) {
      return res.status(400).json({
        error: "Nombre, descripción, precio y existencias válidos son obligatorios"
      });
    }

    const listaProductos = await leerProductos();
    const mayorIdExistente = listaProductos.length
      ? Math.max(...listaProductos.map((productoItem) => productoItem.idProducto))
      : 0;

    const nuevoProducto = {
      idProducto: mayorIdExistente + 1,
      idCategoria: Number(idCategoria) || 1,
      idColeccion: Number(idColeccion) || 1,
      nombre: nombre.trim(),
      descripcion: descripcion.trim(),
      precio,
      existencias,
      rutaImagen,
      activo: Boolean(activo)
    };

    listaProductos.push(nuevoProducto);
    await guardarProductos(listaProductos);

    res.status(201).json(nuevoProducto);
  } catch (errorPeticion) {
    next(errorPeticion);
  }
});

app.put("/api/productos/:id", async (req, res, next) => {
  try {
    const idProductoActualizar = Number(req.params.id);
    const {
      idCategoria,
      idColeccion,
      nombre,
      descripcion,
      precio,
      existencias,
      rutaImagen = null,
      activo = true
    } = req.body;

    const listaProductos = await leerProductos();
    const indiceProducto = listaProductos.findIndex(
      (productoItem) => productoItem.idProducto === idProductoActualizar
    );

    if (indiceProducto === -1) {
      return res.status(404).json({ error: "Producto no encontrado" });
    }

    if (
      typeof nombre !== "string" || !nombre.trim() ||
      typeof descripcion !== "string" || !descripcion.trim() ||
      !Number.isFinite(precio) || precio < 0 ||
      !Number.isFinite(existencias) || existencias < 0
    ) {
      return res.status(400).json({
        error: "Debe enviar nombre, descripción, precio y existencias válidos"
      });
    }

    listaProductos[indiceProducto] = {
      idProducto: idProductoActualizar,
      idCategoria: Number(idCategoria) || listaProductos[indiceProducto].idCategoria,
      idColeccion: Number(idColeccion) || listaProductos[indiceProducto].idColeccion,
      nombre: nombre.trim(),
      descripcion: descripcion.trim(),
      precio,
      existencias,
      rutaImagen,
      activo: Boolean(activo)
    };

    await guardarProductos(listaProductos);
    res.json(listaProductos[indiceProducto]);
  } catch (errorPeticion) {
    next(errorPeticion);
  }
});

app.delete("/api/productos/:id", async (req, res, next) => {
  try {
    const idProductoEliminar = Number(req.params.id);
    const listaProductos = await leerProductos();
    const productosRestantes = listaProductos.filter(
      (productoItem) => productoItem.idProducto !== idProductoEliminar
    );

    if (productosRestantes.length === listaProductos.length) {
      return res.status(404).json({ error: "Producto no encontrado" });
    }

    await guardarProductos(productosRestantes);
    res.json({ mensaje: "Producto eliminado correctamente" });
  } catch (errorPeticion) {
    next(errorPeticion);
  }
});
//colecciones:

async function leerColecciones() {

    try {

        const contenidoJson = await fs.readFile(
            rutaArchivoColecciones,
            "utf8"
        );

        return JSON.parse(contenidoJson);

    } catch (errorLectura) {

        if (errorLectura.code === "ENOENT") {

            await fs.mkdir(
                path.dirname(rutaArchivoColecciones),
                { recursive: true }
            );

            await fs.writeFile(
                rutaArchivoColecciones,
                "[]",
                "utf8"
            );

            return [];

        }

        throw errorLectura;

    }

}

async function guardarColecciones(listaColecciones) {

    await fs.mkdir(
        path.dirname(rutaArchivoColecciones),
        { recursive: true }
    );

    await fs.writeFile(

        rutaArchivoColecciones,

        JSON.stringify(
            listaColecciones,
            null,
            2
        ),

        "utf8"

    );

}

app.get("/api/colecciones", async (req, res, next) => {
  try {

    const listaColecciones = await leerColecciones();

    res.json(listaColecciones);

  } catch (errorPeticion) {
    next(errorPeticion);
  }
});

// get por ID:
app.get("/api/colecciones/:id", async (req, res, next) => {
  try {
    const idColeccionBuscada = Number(req.params.id);
    const listaColecciones = await leerColecciones();
    const coleccionEncontrada =
      listaColecciones.find(
        (coleccionItem) =>
          coleccionItem.idColeccion === idColeccionBuscada
      );
    if (!coleccionEncontrada) {
      return res.status(404).json({
        error: "Colección no encontrada"
      });
    }
    res.json(coleccionEncontrada);
  } catch (errorPeticion) {
    next(errorPeticion);
  }
});
//el post:
app.post("/api/colecciones", async (req, res, next) => {

  try {

    const {
      nombre,
      descripcion,
      rutaImagen = null
    } = req.body;

    if (
      typeof nombre !== "string" ||
      !nombre.trim()
    ) {
      return res.status(400).json({
        error: "El nombre es obligatorio"
      });
    }

    const listaColecciones =
      await leerColecciones();

    const mayorIdExistente =
      listaColecciones.length
        ? Math.max(
          ...listaColecciones.map(
            (coleccionItem) =>
              coleccionItem.idColeccion
          )
        )
        : 0;

    const nuevaColeccion = {

      idColeccion:
        mayorIdExistente + 1,

      nombre: nombre.trim(),

      descripcion:
        descripcion?.trim() || "",

      rutaImagen

    };

    listaColecciones.push(
      nuevaColeccion
    );

    await guardarColecciones(
      listaColecciones
    );

    res.status(201).json(
      nuevaColeccion
    );

  } catch (errorPeticion) {
    next(errorPeticion);
  }
});

//deletee
app.delete("/api/colecciones/:id", async (req, res, next) => {

  try {

    const idColeccionEliminar =
      Number(req.params.id);

    const listaColecciones =
      await leerColecciones();

    const coleccionesRestantes =
      listaColecciones.filter(
        (coleccionItem) =>
          coleccionItem.idColeccion !==
          idColeccionEliminar
      );

    if (
      coleccionesRestantes.length ===
      listaColecciones.length
    ) {

      return res.status(404).json({
        error: "Colección no encontrada"
      });

    }

    await guardarColecciones(
      coleccionesRestantes
    );

    res.json({
      mensaje:
        "Colección eliminada correctamente"
    });

  } catch (errorPeticion) {

    next(errorPeticion);

  }

});
// editar:
app.put("/api/colecciones/:id", async (req, res, next) => {

    try {

        const idColeccionActualizar = Number(req.params.id);

        const {
            nombre,
            descripcion,
            rutaImagen = null
        } = req.body;

        const listaColecciones = await leerColecciones();

        const indiceColeccion = listaColecciones.findIndex(
            (coleccionItem) =>
                coleccionItem.idColeccion === idColeccionActualizar
        );

        if (indiceColeccion === -1) {
            return res.status(404).json({
                error: "Colección no encontrada"
            });
        }

        if (
            typeof nombre !== "string" ||
            !nombre.trim()
        ) {
            return res.status(400).json({
                error: "Debe enviar un nombre válido"
            });
        }
        listaColecciones[indiceColeccion] = {
            idColeccion: idColeccionActualizar,
            nombre: nombre.trim(),
            descripcion:
                typeof descripcion === "string"
                    ? descripcion.trim()
                    : "",
            rutaImagen
        };
        await guardarColecciones(listaColecciones);
        res.json(listaColecciones[indiceColeccion]);
    } catch (errorPeticion) {
        next(errorPeticion);
    }
});








app.use((errorServidor, req, res, next) => {
  console.error("Error en el servidor:", errorServidor);
  res.status(500).json({ error: "Error interno del servidor" });
});

app.listen(puertoServidor, () => {
  console.log(`Servidor activo en http://localhost:${puertoServidor}`);
});