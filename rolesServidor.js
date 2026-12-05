const conexion = require("./conexion");
const bcrypt = require("bcryptjs");
const crypto = require("node:crypto");
const { promisify } = require("node:util");

const scrypt = promisify(crypto.scrypt);

const sesiones = new Map();

function token(req) {
  return /(?:^|;\s*)sesion=([a-f0-9]{64})(?:;|$)/
    .exec(req.headers.cookie || "")?.[1];
}

function usuarioSesion(req) {
  const id = token(req);
  const sesion = sesiones.get(id);

  if (!sesion || sesion.expira < Date.now()) {
    sesiones.delete(id);
    return null;
  }

  return sesion.usuario;
}

function requiereAdmin(req, res, next) {
  const usuario = usuarioSesion(req);

  if (!usuario) {
    return res.status(401).json({
      error: "Inicie sesión"
    });
  }

  if (usuario.rol !== "admin") {
    return res.status(403).json({
      error: "Acceso exclusivo del administrador"
    });
  }

  next();
}

function instalarRoles(app) {

  app.post("/api/registro", async (req, res) => {
    try {
      const {
        username, password, nombre,
        apellidos, correo, telefono
      } = req.body || {};

      if (
        typeof username !== "string" ||
        !username.trim() ||
        username.trim().length > 30 ||
        typeof password !== "string" ||
        password.length < 8 ||
        password.length > 512 ||
        typeof nombre !== "string" ||
        !nombre.trim() ||
        nombre.trim().length > 20 ||
        typeof apellidos !== "string" ||
        !apellidos.trim() ||
        apellidos.trim().length > 30 ||
        (correo && (typeof correo !== "string" || correo.length > 75)) ||
        (telefono && (typeof telefono !== "string" || telefono.length > 25))
      ) {
        return res.status(400).json({
          error: "Complete correctamente los datos"
        });
      }

      const usuario = username.trim().toLowerCase();

      if (usuario === "admin") {
        return res.status(409).json({
          error: "Usuario no disponible"
        });
      }

      const salt = crypto.randomBytes(16).toString("hex");
      const hash = (await scrypt(password, salt, 64)).toString("hex");
      const clave = salt + ":" + hash;

      await conexion.execute(
        `INSERT INTO usuarios
                (nombre, apellidos, username, correo, telefono, password, rol)
                VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          nombre.trim(),
          apellidos.trim(),
          usuario,
          correo?.trim() || null,
          telefono?.trim() || null,
          clave,
          "cliente"
        ]
      );

      res.status(201).json({
        mensaje: "Usuario registrado"
      });

    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
          error: "El usuario o correo ya existe"
        });
      }

      console.error(error);

      res.status(500).json({
        error: "Error al registrar el usuario"
      });
    }
  });

  app.post("/api/login", async (req, res) => {
    try {
      const { username, password } = req.body || {};

      if (
        typeof username !== "string" ||
        typeof password !== "string" ||
        password.length > 512
      ) {
        return res.status(400).json({
          error: "Datos incorrectos"
        });
      }

      const nombreUsuario = username.trim().toLowerCase();
      let usuario;

      if (
        nombreUsuario === "admin" &&
        process.env.ADMIN_PASSWORD &&
        password === process.env.ADMIN_PASSWORD
      ) {
        usuario = {
          username: "admin",
          rol: "admin"
        };

      } else if (nombreUsuario !== "admin") {

        const [usuarios] = await conexion.execute(
          `SELECT id_usuario, nombre, username, password, rol
                    FROM usuarios WHERE username = ?`,
          [nombreUsuario]
        );

        if (usuarios.length > 0) {
          const encontrado = usuarios[0];
          if (encontrado.password.startsWith("$2y$") ||
            encontrado.password.startsWith("$2b$") ||
            encontrado.password.startsWith("$2a$")) {

            const claveAnterior = encontrado.password.replace(/^\$2y\$/, "$2b$");

            if (await bcrypt.compare(password, claveAnterior)) {
              usuario = {
                id_usuario: encontrado.id_usuario,
                nombre: encontrado.nombre,
                username: encontrado.username,
                rol: encontrado.rol
              };
            }
          }

          const [salt, hashGuardado] =
            encontrado.password.split(":");

          if (
            /^[a-f0-9]{32}$/.test(salt) &&
            /^[a-f0-9]{128}$/.test(hashGuardado || "")
          ) {
            const hash = await scrypt(password, salt, 64);

            if (
              crypto.timingSafeEqual(
                hash,
                Buffer.from(hashGuardado, "hex")
              )
            ) {
              usuario = {
                id_usuario: encontrado.id_usuario,
                nombre: encontrado.nombre,
                username: encontrado.username,
                rol: encontrado.rol
              };
            }
          }
        }
      }

      if (!usuario) {
        return res.status(401).json({
          error: "Credenciales incorrectas"
        });
      }

      sesiones.delete(token(req));

      const id = crypto.randomBytes(32).toString("hex");

      sesiones.set(id, {
        usuario,
        expira: Date.now() + 3600000
      });

      res.cookie("sesion", id, {
        httpOnly: true,
        sameSite: "strict",
        secure: process.env.NODE_ENV === "production",
        maxAge: 3600000,
        path: "/"
      });

      res.json(usuario);

    } catch (error) {
      console.error(error);

      res.status(500).json({
        error: "Error al iniciar sesión"
      });
    }
  });

  app.get("/api/sesion", (req, res) => {
    res.set("Cache-Control", "no-store");

    res.json(
      usuarioSesion(req) || { rol: "visitante" }
    );
  });

  app.post("/api/logout", (req, res) => {
    sesiones.delete(token(req));

    res.clearCookie("sesion", {
      path: "/"
    });

    res.json({
      mensaje: "Sesión cerrada"
    });
  });
}

module.exports = { instalarRoles, requiereAdmin };