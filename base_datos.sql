-- Creamos la base de datos del proyecto
CREATE DATABASE IF NOT EXISTS bosque_nayades
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

-- Seleccionamos la base de datos
USE bosque_nayades;

-- Creamos la tabla para el registro de usuarios
CREATE TABLE IF NOT EXISTS usuarios (
    id_usuario INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(20) NOT NULL,
    apellidos VARCHAR(30) NOT NULL,
    username VARCHAR(30) NOT NULL UNIQUE,
    correo VARCHAR(75) UNIQUE,
    telefono VARCHAR(25),
    password VARCHAR(255) NOT NULL,
    rol VARCHAR(20) NOT NULL DEFAULT 'cliente'
);

SELECT CONCAT(
    'INSERT IGNORE INTO usuarios ',
    '(nombre, apellidos, username, correo, telefono, password, rol) VALUES (',
    QUOTE(nombre), ', ',
    QUOTE(apellidos), ', ',
    QUOTE(username), ', ',
    QUOTE(correo), ', ',
    QUOTE(telefono), ', ',
    QUOTE(password), ', ',
    QUOTE(rol), ');'
) AS sentencia_sql
FROM usuarios
WHERE username = 'anaprueba';