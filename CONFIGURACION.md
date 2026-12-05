# Configuración del proyecto Bosque de Náyades

## Requisitos

- Node.js.
- npm.
- Visual Studio Code.

## Instalación

Abrir una terminal en la carpeta del proyecto y ejecutar:

```bash
npm install
```

## Iniciar el servidor

Desde la terminal ejecutar:

```bash
node server.js
```

Ingresar desde el navegador a:

http://localhost:3000


## Acceso como cliente

El cliente debe registrarse desde la página web y posteriormente iniciar sesión con sus credenciales.

## Acceso como administrador

Antes de iniciar el servidor, configurar la contraseña del administrador desde PowerShell:

```powershell
$env:ADMIN_PASSWORD = "ContraseñaElegida"
node server.js
```

El nombre de usuario del administrador es `admin`.

## Seguridad

- Las contraseñas de los clientes se almacenan mediante hash y salt.
- El sistema permite iniciar y cerrar sesión.
- Los usuarios registrados tienen asignado el rol de cliente.
- Solamente el administrador puede agregar, modificar y eliminar productos y colecciones.
- Se bloquea el acceso directo a los archivos privados de almacenamiento.