const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const scrypt = promisify(crypto.scrypt);
const archivo = path.join(__dirname, 'data', 'usuarios.json');
const sesiones = new Map();

let cola = Promise.resolve();

async function inicializarUsuarios() {
  await fs.mkdir(path.dirname(archivo), { recursive: true });

  try {
    await fs.writeFile(archivo, '[]', { flag: 'wx' });
  } catch (e) {
    if (e.code !== 'EEXIST') throw e;
  }
}

inicializarUsuarios().catch(console.error);

async function leerUsuarios() {
  try { return JSON.parse(await fs.readFile(archivo, 'utf8')); }
  catch (e) { if (e.code === 'ENOENT') return []; throw e; }
}

function token(req) { return /(?:^|;\s*)sesion=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1]; }
function usuarioSesion(req) {
  const id = token(req), sesion = sesiones.get(id);
  if (!sesion || sesion.expira < Date.now()) { sesiones.delete(id); return null; }
  return sesion.usuario;
}
function requiereAdmin(req, res, next) {
  const usuario = usuarioSesion(req);
  if (!usuario) return res.status(401).json({ error: 'Inicie sesión' });
  if (usuario.rol !== 'admin') return res.status(403).json({ error: 'Acceso exclusivo del administrador' });
  next();
}
function instalarRoles(app) {
  app.post('/api/registro', async (req, res) => {
    const { username, password, nombre, apellidos, correo, telefono } = req.body || {};
    if (typeof username !== 'string' || !username.trim() || username.length > 30 || typeof password !== 'string' || password.length < 8 || password.length > 512 || !nombre?.trim?.() || !apellidos?.trim?.()) return res.status(400).json({ error: 'Complete los datos y use una contraseña de al menos 8 caracteres' });
    const usuario = username.trim().toLowerCase();
    const tarea = cola.then(async () => {
      const lista = await leerUsuarios();
      if (usuario === 'admin' || lista.some(u => u.username === usuario)) return res.status(409).json({ error: 'Usuario no disponible' });
      const salt = crypto.randomBytes(16).toString('hex');
      const hash = (await scrypt(password, salt, 64)).toString('hex');
      lista.push({ username: usuario, nombre, apellidos, correo, telefono, salt, hash, rol: 'cliente' });
      await fs.mkdir(path.dirname(archivo), { recursive: true });
      await fs.writeFile(archivo + '.tmp', JSON.stringify(lista, null, 2));
      await fs.rename(archivo + '.tmp', archivo);
      res.status(201).json({ mensaje: 'Usuario registrado' });
    });
    cola = tarea.catch(() => { }); await tarea;
  });
  
  app.post('/api/login', async (req, res) => {
    const { username, password } = req.body || {};
    if (typeof username !== 'string' || typeof password !== 'string' || password.length > 512) return res.sendStatus(400);
    const nombre = username.trim().toLowerCase();
    let usuario;
    if (nombre === 'admin' && process.env.ADMIN_PASSWORD && password === process.env.ADMIN_PASSWORD) usuario = { username: 'admin', rol: 'admin' };
    else if (nombre !== 'admin') {
      const encontrado = (await leerUsuarios()).find(u => u.username === nombre);
      if (encontrado) {
        const hash = await scrypt(password, encontrado.salt, 64);
        if (crypto.timingSafeEqual(hash, Buffer.from(encontrado.hash, 'hex'))) usuario = { username: nombre, rol: 'cliente' };
      }
    }
    if (!usuario) return res.status(401).json({ error: 'Credenciales incorrectas' });
    sesiones.delete(token(req));
    const id = crypto.randomBytes(32).toString('hex');
    sesiones.set(id, { usuario, expira: Date.now() + 3600000 });
    res.cookie('sesion', id, { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', maxAge: 3600000, path: '/' });
    res.json(usuario);
  });
  app.get('/api/sesion', (req, res) => { res.set('Cache-Control', 'no-store'); res.json(usuarioSesion(req) || { rol: 'visitante' }); });
  app.post('/api/logout', (req, res) => { sesiones.delete(token(req)); res.clearCookie('sesion', { path: '/' }); res.json({ mensaje: 'Sesión cerrada' }); });
}
module.exports = { instalarRoles, requiereAdmin };
