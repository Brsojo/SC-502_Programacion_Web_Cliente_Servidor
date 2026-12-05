# Configuración de Bosque de Náyades

## Requisitos

- Node.js
- XAMPP o MySQL
- Visual Studio Code

## Instalación

1. Ejecutar npm install.
2. Iniciar MySQL.
3. Ejecutar el archivo base_datos.sql en phpMyAdmin.
4. Configurar las variables de conexión en PowerShell.

```powershell
$env:DB_HOST = "localhost"
$env:DB_PORT = "3307"
$env:DB_USER = "root"
$env:DB_PASSWORD = ""
$env:DB_NAME = "bosque_nayades"
```

El puerto y la contraseña deben ajustarse según la configuración de MySQL de cada integrante.

## Administrador

Configurar la variable ADMIN_PASSWORD con una contraseña propia.

## Ejecutar el proyecto

```powershell
node server.js
```

Abrir http://localhost:3000.

## Funcionalidades implementadas

- Registro de usuarios en MySQL.
- Inicio y cierre de sesión.
- Protección de contraseñas.
- Roles de cliente y administrador.
- Restricción de operaciones administrativas.
- Compatibilidad con contraseñas registradas anteriormente.

## Usuarios de prueba

### Cliente

- Usuario: anaprueba
- Contraseña: Prueba123
- Rol: cliente

### Administrador

- Usuario: admin
- Contraseña de prueba: Admin12345
- Rol: administrador

Para habilitar el administrador, ejecutar en PowerShell:

```powershell
$env:ADMIN_PASSWORD = "Admin12345"
node server.js
```

### Importante

El usuario anaprueba se crea automáticamente al ejecutar el archivo base_datos.sql. Su contraseña de prueba es Prueba123.