const express = require("express");
const fs = require("node:fs/promises");
const path = require("node:path");

const app = express();
const puertoServidor = 3000;

const rutaCarpetaEstatica = __dirname;
const rutaArchivoProductos = path.join(__dirname, "data", "productos.json");

app.use(express.json());
app.use(express.static(rutaCarpetaEstatica));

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

app.use((errorServidor, req, res, next) => {
  console.error("Error en el servidor:", errorServidor);
  res.status(500).json({ error: "Error interno del servidor" });
});

app.listen(puertoServidor, () => {
  console.log(`Servidor activo en http://localhost:${puertoServidor}`);
});