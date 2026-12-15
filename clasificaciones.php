<?php
//Declarar el uso estricto de tipos
declare(strict_types=1);
//Cargar controladorClasificaciones.php
require_once 'php/controladorClasificaciones.php';
//Crear instancia de la clase ControladorClasificaciones
$controlador = new ControladorClasificaciones();
//Invocar al metodo para obtener el contenido completo que se incorpora a <main> de Clasificaciones
$contenidoMain = $controlador->obtenerContenidoMain();
?>
<!DOCTYPE HTML>

<html lang="es">
<head>
    <!-- Datos que describen el documento -->
    <meta charset="UTF-8" />
    <title>LaVuelta2026: Clasificaciones</title>

    <meta name="author" content="Rubén Álvarez" />
    <meta name="description" content="Documento clasificaciones del proyecto LaVuelta2026" />

    <meta name ="viewport" content ="width=device-width, initial-scale=1.0" />

    <!--Icono del proyecto (favicon)-->
    <link rel="icon" href="multimedia/favicon.ico" />

    <!--Enlace a las hojas de estilo-->
    <link rel="stylesheet" type="text/css" href="estilo/estilo.css" />
    <link rel="stylesheet" type="text/css" href="estilo/layout.css" />
    <script src="js/menu.js" defer></script>
    <script src="js/buscador.js" defer></script>
</head>

<body>
    <header>
        <h1><a href="index.html">LaVuelta2026</a></h1>
        <button type="button" aria-label="Abrir menú de navegación" aria-expanded="false">☰</button>
        <nav>
            <a href="index.html" title="Página de inicio">Inicio</a>
            <a href="ciclista.html" title="Información del ciclista">Ciclista</a>
            <a href="equipo.html" title="Información del equipo">Equipo</a>
            <a href="etapa.html" title="Información de la etapa">Etapa</a>
            <a href="meteorologia.html" title="Previsión meteorológica">Meteorología</a>
            <a href="clasificaciones.php" title="Clasificaciones de la Vuelta" aria-current="page">Clasificaciones</a>
            <a href="juegos.html" title="Juego de preguntas sobre la etapa">Juegos</a>
            <a href="ayuda.html" title="Ayuda sobre el proyecto">Ayuda</a>
        </nav>
    </header>
    <!--Herramientas-->
    <div>
        <search aria-label="Buscador">
            <label for="busqueda"><img src="multimedia/buscador.png" alt="icono lupa" width="16" height="16" /></label>
            <input type="search" id="busqueda" aria-label="Buscar" placeholder="Buscar…" />
        </search>
        <a href="php/admin.php" title="Zona de administración"><img src="multimedia/admin.png" alt="icono admin" width="16" height="16" />Admin</a>
    </div>
    <nav aria-label="migas">
        <ol>
            <li><a href="index.html">Inicio</a></li>
            <li>Clasificaciones</li>
        </ol>
    </nav>
    <main>
        <?= $contenidoMain ?>
    </main>

    <footer>
        <p>Rubén Álvarez Campa</p>
        <address>
            <a href="mailto:UO307756@uniovi.es">UO307756@uniovi.es</a>
        </address>
    </footer>
</body>
</html>