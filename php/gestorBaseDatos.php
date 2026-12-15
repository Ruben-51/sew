<?php
/*
 * Clase GestorBaseDatos - Capa de Modelo y Persistencia (LaVuelta2026)
 *
 * Gestiona la conexión con el servidor MySQL, la creación y mantenimiento de la
 * base de datos en Tercera Forma Normal (3FN), la importación de datos desde
 * ficheros heterogéneos (SQL, CSV, JSON y XML), la extracción web mediante scraping
 * y las consultas SQL necesarias para generar las clasificaciones oficiales de LaVuelta 2026.
 *
 * v1 - Jaime Solís Martínez
 * v2 - B. Cristina Pelayo García-Bustelo
 * Completado por: Rubén Álvarez Campa (UO307756)
 */

declare(strict_types=1);
require_once 'scraper.php';

class GestorBaseDatos
{
    /* URL base que contiene las clasificaciones para usar en el scraper */
    private string $urlBaseEtapa = "https://www.lavuelta.es/es/clasificaciones/etapa-";

    /* Datos para conectarme a la BD */
    private string $server;     // servidor
    private string $username;   // usuario
    private string $password;   // contraseña
    private string $database;   // nombre de la BD

    public function __construct()
    {
        /* Inicialización de los atributos de la clase */
        $this->server   = "localhost";
        $this->username = "DBUSERSEW";
        $this->password = "DBPSWDSEW";
        $this->database = "lavuelta2026";

        /* Para que mysqli lance excepciones si algo falla */
        mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
    }

    /* Establece una conexión con el servidor de bases de datos MySQL */
    private function conectarServidor(): mysqli
    {
        try {
            return new mysqli($this->server, $this->username, $this->password);
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con el servidor de base de datos: " . $e->getMessage());
        }
    }

    /* Establece una conexión con la base de datos */
    private function conectarBaseDatos(): mysqli
    {
        try {
            $conexion = new mysqli($this->server, $this->username, $this->password, $this->database);
            $conexion->set_charset("utf8mb4"); /* Codificación de caracteres para nombres con tildes */
            return $conexion;
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con la base de datos '{$this->database}': " . $e->getMessage());
        }
    }

    /* Lee y valida el contenido de un archivo .sql ubicado en la carpeta scripts-SQL */
    private function leerScriptSQL(string $nombreScript): string
    {
        /* He añadido la / porque sin ella no encontraba los scripts */
        $ruta = __DIR__ . "/scripts-SQL/" . $nombreScript;

        if (!file_exists($ruta)) {
            throw new Exception("No se encuentra el archivo '$ruta'.");
        }

        $contenido = file_get_contents($ruta);
        if ($contenido === false) {
            throw new Exception("No se pudo leer el contenido de '$ruta'.");
        }

        return $contenido;
    }

    /* Ejecuta un script .sql que tiene varias sentencias. Como query() solo ejecuta una, */
    /* quito los comentarios, separo por ; y las ejecuto una a una */
    private function ejecutarScript(mysqli $conexion, string $script): void
    {
        $lineas = explode("\n", $script);
        $sinComentarios = "";
        foreach ($lineas as $linea) {
            if (str_starts_with(trim($linea), "--")) {
                continue; // me salto los comentarios
            }
            $sinComentarios .= $linea . "\n";
        }

        foreach (explode(";", $sinComentarios) as $sentencia) {
            $sentencia = trim($sentencia);
            if ($sentencia !== "") {
                $conexion->query($sentencia);
            }
        }
    }

    /* Crea la base de datos y todas sus tablas ejecutando el script SQL inicial */
    public function crearBaseDatos(): string
    {
        $conexion = null;
        try {
            $script = $this->leerScriptSQL("crearBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();
            $this->ejecutarScript($conexion, $script);
            return "Base de datos '{$this->database}' creada correctamente.";
        } catch (Exception $e) {
            return "Error al crear la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* Elimina por completo la base de datos (estructura y datos) ejecutando el script SQL de borrado */
    public function borrarBaseDatos(): string
    {
        $conexion = null;
        try {
            $script = $this->leerScriptSQL("borrarBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();
            $this->ejecutarScript($conexion, $script);
            return "Base de datos '{$this->database}' borrada correctamente.";
        } catch (Exception $e) {
            return "Error al borrar la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* Vacía el contenido de todas las tablas ejecutando el script SQL de reinicialización */
    public function inicializarBaseDatos(): string
    {
        $conexion = null;
        try {
            $script = $this->leerScriptSQL("reinicializarBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();
            $this->ejecutarScript($conexion, $script);
            return "Base de datos '{$this->database}' reinicializada: todas las tablas están vacías.";
        } catch (Exception $e) {
            return "Error al reinicializar la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion instanceof mysqli) {
                /* Vuelvo a activar las claves foráneas por si el script falló a mitad */
                try {
                    $conexion->query("SET FOREIGN_KEY_CHECKS = 1");
                } catch (mysqli_sql_exception $e) {
                    // si falla aquí ya no se puede hacer nada
                }
                $conexion->close();
            }
        }
    }

    /* Carga la información de las 21 etapas de la carrera desde el archivo en formato CSV (etapas.csv) */
    public function cargarCSV(): string
    {
        $conexion = null;
        $sentencia = null;
        $fichero = false;
        try {
            $ruta = __DIR__ . "/etapas.csv";
            $fichero = fopen($ruta, "r");
            if ($fichero === false) {
                throw new Exception("No se pudo abrir el archivo etapas.csv.");
            }

            $conexion = $this->conectarBaseDatos();
            $sentencia = $conexion->prepare($this->leerScriptSQL("insertarEtapa.sql"));

            /* Me salto la primera línea porque es la cabecera */
            fgetcsv($fichero, 0, ";", "\"", "\\");

            $insertadas = 0;
            while (($linea = fgetcsv($fichero, 0, ";", "\"", "\\")) !== false) {
                if (count($linea) < 5) {
                    continue; // por si hay alguna línea vacía
                }
                $etapa      = (int) $linea[0];
                $fecha      = trim($linea[1]);
                $salida     = trim($linea[2]);
                $llegada    = trim($linea[3]);
                $kilometros = (float) str_replace(['km', ' '], '', $linea[4]); // quito el "km" para quedarme con el número

                $sentencia->bind_param("isssd", $etapa, $fecha, $salida, $llegada, $kilometros);
                $sentencia->execute();
                $insertadas++;
            }

            return "Etapas cargadas correctamente desde etapas.csv: $insertadas etapas.";
        } catch (Exception $e) {
            return "Error al cargar las etapas (CSV): " . $e->getMessage();
        } finally {
            if ($fichero !== false) {
                fclose($fichero);
            }
            if ($sentencia instanceof mysqli_stmt) {
                $sentencia->close();
            }
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* Carga los equipos y sus corredores desde el archivo en formato JSON (lavuelta.json) */
    public function cargarJSON(): string
    {
        $conexion = null;
        $sentenciaEquipo = null;
        $sentenciaCorredor = null;
        try {
            $ruta = __DIR__ . "/../js/lavuelta.json";
            if (!file_exists($ruta)) {
                throw new Exception("No se encuentra el archivo lavuelta.json.");
            }
            $contenido = file_get_contents($ruta);
            if ($contenido === false) {
                throw new Exception("No se pudo leer el archivo lavuelta.json.");
            }
            $datos = json_decode($contenido, true);
            if (!is_array($datos) || !isset($datos['equipos'])) {
                throw new Exception("El archivo lavuelta.json no tiene el formato esperado.");
            }

            $conexion = $this->conectarBaseDatos();
            $sentenciaEquipo   = $conexion->prepare($this->leerScriptSQL("insertarEquipo.sql"));
            $sentenciaCorredor = $conexion->prepare($this->leerScriptSQL("insertarCorredor.sql"));

            $numEquipos = 0;
            $numCorredores = 0;
            /* En el JSON los equipos no tienen id, así que uso su posición (1, 2, 3...) */
            foreach ($datos['equipos'] as $indice => $equipo) {
                $idEquipo  = $indice + 1;
                $codigoUci = $equipo['codigo_uci'];
                $nombre    = $equipo['nombre'];

                $sentenciaEquipo->bind_param("iss", $idEquipo, $codigoUci, $nombre);
                $sentenciaEquipo->execute();
                $numEquipos++;

                foreach ($equipo['corredores'] as $corredor) {
                    $dorsal       = (int) $corredor['dorsal'];
                    $nombreComp   = $corredor['nombre'] . " " . $corredor['apellidos'];
                    $nacionalidad = $corredor['nacionalidad_codigo'];

                    $sentenciaCorredor->bind_param("issi", $dorsal, $nombreComp, $nacionalidad, $idEquipo);
                    $sentenciaCorredor->execute();
                    $numCorredores++;
                }
            }

            return "Datos cargados correctamente desde lavuelta.json: $numEquipos equipos y $numCorredores corredores.";
        } catch (Exception $e) {
            return "Error al cargar los equipos y corredores (JSON): " . $e->getMessage();
        } finally {
            if ($sentenciaEquipo instanceof mysqli_stmt) {
                $sentenciaEquipo->close();
            }
            if ($sentenciaCorredor instanceof mysqli_stmt) {
                $sentenciaCorredor->close();
            }
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* Carga los abandonos de la carrera desde el archivo en formato XML (abandonos.xml) */
    public function cargarXML(): string
    {
        $conexion = null;
        $sentencia = null;
        try {
            $ruta = __DIR__ . "/abandonos.xml";
            if (!file_exists($ruta)) {
                throw new Exception("No se encuentra el archivo abandonos.xml.");
            }
            $contenido = file_get_contents($ruta);
            if ($contenido === false) {
                throw new Exception("No se pudo leer el archivo abandonos.xml.");
            }
            $xml = new SimpleXMLElement($contenido);

            $conexion = $this->conectarBaseDatos();
            $sentencia = $conexion->prepare($this->leerScriptSQL("insertarAbandono.sql"));

            $insertados = 0;
            foreach ($xml->etapa as $etapa) {
                $numEtapa = (int) $etapa['numero'];
                foreach ($etapa->abandono as $abandono) {
                    $dorsal = (int) $abandono['dorsal'];
                    $motivo = trim((string) $abandono);

                    $sentencia->bind_param("iis", $dorsal, $numEtapa, $motivo);
                    $sentencia->execute();
                    $insertados++;
                }
            }

            return "Abandonos cargados correctamente desde abandonos.xml: $insertados abandonos.";
        } catch (Exception $e) {
            return "Error al cargar los abandonos (XML): " . $e->getMessage();
        } finally {
            if ($sentencia instanceof mysqli_stmt) {
                $sentencia->close();
            }
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* Llama al scraper para obtener los corredores clasificados en una etapa concreta */
    /* Para la etapa 21 los datos se leen de etapa21.csv */
    private function descargarDatosEtapa(int $numEtapa): array
    {
        if ($numEtapa === 21) {
            /* Lee la información de la etapa 21 desde el fichero etapa21.csv y la devuelve */
            $corredores = [];
            $fichero = false;
            try {
                $ruta = __DIR__ . "/etapa21.csv";
                $fichero = fopen($ruta, "r");
                if ($fichero === false) {
                    throw new Exception("No se pudo abrir el archivo etapa21.csv.");
                }

                /* Me salto la cabecera */
                fgetcsv($fichero, 0, ";", "\"", "\\");

                while (($linea = fgetcsv($fichero, 0, ";", "\"", "\\")) !== false) {
                    if (count($linea) < 8) {
                        continue;
                    }
                    $corredores[] = new Corredor(
                        trim($linea[0]), trim($linea[1]), trim($linea[2]), trim($linea[3]),
                        trim($linea[4]), trim($linea[5]), trim($linea[6]), trim($linea[7])
                    );
                }
                return $corredores;
            } catch (Exception $e) {
                throw new Exception("Error al leer la etapa 21: " . $e->getMessage());
            } finally {
                if ($fichero !== false) {
                    fclose($fichero);
                }
            }
        }

        /* Procesa la información de la etapa desde ScraperVuelta y la devuelve */
        $scraper = new ScraperVuelta($this->urlBaseEtapa . $numEtapa);
        return $scraper->procesar();
    }

    /* Vacía las clasificaciones previas y carga desde la etapa 1 hasta la etapa indicada utilizando el método descargarDatosEtapa */
    public function obtenerClasificacionEtapas(int $etapa): string
    {
        /* Quito el límite de 30 segundos porque bajar varias etapas tarda bastante */
        set_time_limit(0);

        $conexion = null;
        $sentencia = null;
        try {
            $conexion = $this->conectarBaseDatos();

            /* Primero borro las clasificaciones que hubiera de antes */
            $this->ejecutarScript($conexion, $this->leerScriptSQL("vaciarClasificacionEtapa.sql"));

            $sentencia = $conexion->prepare($this->leerScriptSQL("insertarClasificacionEtapa.sql"));

            $insertados = 0;
            $descartados = 0;
            for ($numEtapa = 1; $numEtapa <= $etapa; $numEtapa++) {
                $corredores = $this->descargarDatosEtapa($numEtapa);

                foreach ($corredores as $corredor) {
                    $dorsal = (int) $corredor->dorsal;
                    if ($dorsal <= 0) {
                        continue; // si no hay dorsal (etapa sin datos) no lo guardo
                    }
                    $posicion     = (int) $corredor->puesto;
                    $tiempo       = $this->tiempoEnSegundos($corredor->tiempo);
                    $bonificacion = $this->tiempoEnSegundos($corredor->bonificacion);
                    $penalizacion = $this->tiempoEnSegundos($corredor->penalizacion);

                    try {
                        $sentencia->bind_param("iiiiii", $numEtapa, $dorsal, $posicion, $tiempo, $bonificacion, $penalizacion);
                        $sentencia->execute();
                        $insertados++;
                    } catch (mysqli_sql_exception $e) {
                        /* si el dorsal no está en corredores da error, así que me lo salto */
                        $descartados++;
                    }
                }
            }

            $mensaje = "Clasificaciones cargadas de la etapa 1 a la etapa $etapa: $insertados registros.";
            if ($descartados > 0) {
                $mensaje .= " Se descartaron $descartados registros no válidos.";
            }
            return $mensaje;
        } catch (Exception $e) {
            return "Error al obtener las clasificaciones de las etapas: " . $e->getMessage();
        } finally {
            if ($sentencia instanceof mysqli_stmt) {
                $sentencia->close();
            }
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* Método que abre una única conexión, detecta cual es la última etapa y devuelve todos los datos de las clasificaciones */
    public function obtenerDatosClasificaciones(): array
    {
        $conexion = null;
        try {
            $conexion = $this->conectarBaseDatos();

            /* Miro cuál es la última etapa que hay cargada */
            $resultado = $conexion->query($this->leerScriptSQL("consultarUltimaEtapa.sql"));
            $fila = $resultado->fetch_assoc();
            $resultado->free();
            $etapa = (int) ($fila['ultima'] ?? 0);

            if ($etapa === 0) {
                return [
                    'etapaActual' => 0,
                    'infoEtapa'   => '',
                    'etapa'       => [],
                    'general'     => [],
                    'equipos'     => []
                ];
            }

            return [
                'etapaActual' => $etapa,
                'infoEtapa'   => $this->obtenerInfoEtapa($conexion, $etapa),
                'etapa'       => $this->obtenerClasificacionEtapaIndividual($conexion, $etapa),
                'general'     => $this->obtenerClasificacionGeneral($conexion, $etapa),
                'equipos'     => $this->obtenerClasificacionEquipos($conexion, $etapa)
            ];
        } catch (mysqli_sql_exception $e) {
            throw new Exception("Error al consultar las clasificaciones: " . $e->getMessage());
        } finally {
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* Devuelve el texto ("Salida > Llegada - dd/mm/aaaa") de una etapa concreta */
    private function obtenerInfoEtapa(mysqli $conexion, int $etapa): string
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarInfoEtapa.sql"));
        $sentencia->bind_param("i", $etapa);
        $sentencia->execute();
        $resultado = $sentencia->get_result();
        $fila = $resultado->fetch_assoc();
        $sentencia->close();

        if ($fila === null) {
            return "";
        }

        $fecha = date("d/m/Y", strtotime($fila['fecha']));
        return $fila['salida'] . " > " . $fila['llegada'] . " - " . $fecha;
    }

    /* Clasificación individual de una etapa concreta */
    private function obtenerClasificacionEtapaIndividual(mysqli $conexion, int $etapa): array
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarClasificacionEtapa.sql"));
        $sentencia->bind_param("i", $etapa);
        $sentencia->execute();
        $resultado = $sentencia->get_result();

        $clasificacion = [];
        while ($fila = $resultado->fetch_assoc()) {
            $clasificacion[] = [
                'posicion'     => (int) $fila['posicion'],
                'dorsal'       => (int) $fila['dorsal'],
                'ciclista'     => (string) $fila['ciclista'],
                'nacionalidad' => (string) $fila['nacionalidad'],
                'equipo'       => (string) $fila['equipo'],
                'tiempo'       => (string) $fila['tiempo']
            ];
        }
        $sentencia->close();

        return $clasificacion;
    }

    /* Clasificación general individual acumulada hasta $hastaEtapa */
    private function obtenerClasificacionGeneral(mysqli $conexion, int $hastaEtapa): array
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarClasificacionGeneral.sql"));
        /* La consulta tiene dos ? y en los dos va la etapa */
        $sentencia->bind_param("ii", $hastaEtapa, $hastaEtapa);
        $sentencia->execute();
        $resultado = $sentencia->get_result();

        $clasificacion = [];
        $posicion = 1;
        while ($fila = $resultado->fetch_assoc()) {
            $clasificacion[] = [
                'posicion'     => $posicion++,
                'dorsal'       => (int) $fila['dorsal'],
                'ciclista'     => (string) $fila['ciclista'],
                'nacionalidad' => (string) $fila['nacionalidad'],
                'equipo'       => (string) $fila['equipo'],
                'tiempo'       => $this->segundosATiempo((int) $fila['total_segundos'])
            ];
        }
        $sentencia->close();

        return $clasificacion;
    }

    /* Clasificación general por equipos hasta $hastaEtapa (suma de los 3 mejores tiempos por etapa) */
    private function obtenerClasificacionEquipos(mysqli $conexion, int $hastaEtapa): array
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarClasificacionEquipos.sql"));
        $sentencia->bind_param("i", $hastaEtapa);
        $sentencia->execute();
        $resultado = $sentencia->get_result();

        /* Agrupo los tiempos por etapa y por equipo */
        $tiemposPorEtapa = [];
        $equipos = [];
        while ($fila = $resultado->fetch_assoc()) {
            $idEquipo = (int) $fila['id_equipo'];
            $tiemposPorEtapa[(int) $fila['etapa']][$idEquipo][] = (int) $fila['tiempo_segundos'];
            $equipos[$idEquipo] = [
                'codigo_uci' => (string) $fila['codigo_uci'],
                'equipo'     => (string) $fila['equipo']
            ];
        }
        $sentencia->close();

        /* En cada etapa sumo los 3 mejores tiempos de cada equipo y lo voy acumulando */
        $totales = [];
        foreach ($tiemposPorEtapa as $equiposEtapa) {
            foreach ($equiposEtapa as $idEquipo => $tiempos) {
                sort($tiempos);
                $totales[$idEquipo] = ($totales[$idEquipo] ?? 0) + array_sum(array_slice($tiempos, 0, 3));
            }
        }
        asort($totales);

        $clasificacion = [];
        $posicion = 1;
        foreach ($totales as $idEquipo => $segundos) {
            $clasificacion[] = [
                'posicion'   => $posicion++,
                'codigo_uci' => $equipos[$idEquipo]['codigo_uci'],
                'equipo'     => $equipos[$idEquipo]['equipo'],
                'tiempo'     => $this->segundosATiempo($segundos)
            ];
        }

        return $clasificacion;
    }

    /* Pasa los segundos a hh:mm:ss */
    private function segundosATiempo(int $segundos): string
    {
        return sprintf("%02d:%02d:%02d", intdiv($segundos, 3600), intdiv($segundos % 3600, 60), $segundos % 60);
    }

    /* Convierte cadenas de tiempo ("04h 58' 01''", "B : 10''") a segundos enteros */
    private function tiempoEnSegundos(string $tiempo): int
    {
        $limpio = trim(str_replace(['B :', 'P :', '+', 'h', "''", "'"], ' ', $tiempo));

        if ($limpio === '' || $limpio === '-') {
            return 0;
        }

        $partes = array_map('intval', preg_split('/\s+/', $limpio));

        if (count($partes) === 3) {
            return ($partes[0] * 3600) + ($partes[1] * 60) + $partes[2];
        }
        if (count($partes) === 2) {
            return ($partes[0] * 60) + $partes[1];
        }

        return $partes[0] ?? 0;
    }

} // Fin de la clase GestorBaseDatos
