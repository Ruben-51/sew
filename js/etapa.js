"use strict";

// Ejercicio 4: lee el archivo etapaEsquema.xml con la API File y rellena el documento
class Etapa
{
    constructor()
    {
        this.xml = "";              // contenido (texto) del archivo XML leído
        this.documentoXML = null;   // el mismo XML preparado para buscar en él con jQuery

        // Cuando el usuario elige un archivo, el input lanza el evento "change"
        document.querySelector("#archivoXML").addEventListener("change", this.cargarArchivo.bind(this));
    }

    // Lee el archivo elegido con la API File (objeto FileReader)
    cargarArchivo(evento)
    {
        const archivo = evento.target.files[0];
        if (archivo === undefined)
            return;

        const lector = new FileReader();
        // onload se ejecuta cuando la lectura ha terminado
        lector.onload = () => {
            this.xml = lector.result;
            this.procesarXML();
        };
        lector.readAsText(archivo);
    }

    // Devuelve el texto de la primera etiqueta del XML que cumple el selector, sin espacios sobrantes
    getTexto(selector)
    {
        return this.documentoXML.find(selector).first().text().trim();
    }

    procesarXML()
    {
        this.documentoXML = $($.parseXML(this.xml));

        this.actualizarTitulo();
        this.generarInformacionGeneral();
        this.generarClasificaciones();
        this.generarMultimedia();
        this.generarAltimetria();

        // Ejercicio 5: el mapa dinámico, debajo de la altimetría
        const cargador = new CargadorKML();
        cargador.leerArchivoKML();

        this.limpiarSelector();
    }

    // El h2 pasa a ser "Etapa 2: Monaco a Manosque (23/08/2026)"
    actualizarTitulo()
    {
        const numero = this.getTexto("numeroEtapa");
        const salida = this.getTexto("salida > ciudad");
        const meta = this.getTexto("llegada > ciudad");
        // La fecha viene como 2026-08-23 y se escribe como 23/08/2026
        const fecha = this.getTexto("fecha").split("-").reverse().join("/");

        $("main h2").first().text("Etapa " + numero + ": " + salida + " a " + meta + " (" + fecha + ")");
    }

    // Sección "Datos": información general de la etapa y sus referencias
    generarInformacionGeneral()
    {
        const longitud = this.getTexto("longitudEtapa") + " " + this.documentoXML.find("longitudEtapa").attr("unidad");
        const desnivel = this.getTexto("desnivel") + " " + this.documentoXML.find("desnivel").attr("unidad");
        const tiempo = this.getTexto("tiempoGanador");
        const coordenadasSalida = this.getTexto("salida > coordenadas > latitud") + ", " +
                                  this.getTexto("salida > coordenadas > longitud");
        const coordenadasMeta = this.getTexto("llegada > coordenadas > latitud") + ", " +
                                this.getTexto("llegada > coordenadas > longitud");

        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Datos"));

        const lista = $("<ul></ul>");
        [
            "Longitud: " + longitud,
            "Desnivel: " + desnivel,
            "Tiempo del ganador: " + tiempo,
            "Coordenadas de la salida (latitud, longitud): " + coordenadasSalida,
            "Coordenadas de la meta (latitud, longitud): " + coordenadasMeta
        ].forEach(texto => lista.append($("<li></li>").text(texto)));
        seccion.append(lista);

        seccion.append($("<h4></h4>").text("Referencias"));
        const referencias = $("<ul></ul>");
        this.documentoXML.find("referencia").each((indice, elemento) => {
            const referencia = $(elemento).text().trim();
            const item = $("<li></li>");

            if (referencia.startsWith("http"))
            {
                // Enlace que se abre en una pestaña nueva
                item.append($("<a></a>").attr("href", referencia).attr("target", "_blank").text(referencia));
            }
            else
            {
                // Lo que no es una dirección web (el libro de ruta en PDF) se escribe como texto
                item.text(referencia);
            }
            referencias.append(item);
        });
        seccion.append(referencias);

        $("main").append(seccion);
    }

    // Sección "Clasificaciones": una lista ordenada por cada clasificación
    generarClasificaciones()
    {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Clasificaciones"));

        this.crearClasificacion(seccion, "Clasificación de la etapa", "clasificacionEtapa > ciclista");
        this.crearClasificacion(seccion, "Clasificación general", "clasificacionGeneral > ciclista");
        this.crearClasificacion(seccion, "Clasificación general por equipos", "clasificacionEquipos > equipoClasificado");

        $("main").append(seccion);
    }

    // Añade a la sección un h4 con el tipo de clasificación y una lista ordenada con los puestos
    crearClasificacion(seccion, titulo, selector)
    {
        seccion.append($("<h4></h4>").text(titulo));

        const lista = $("<ol></ol>");
        this.documentoXML.find(selector).each((indice, elemento) => {
            const puesto = $(elemento);
            let texto = puesto.children("nombre").text().trim();

            // Los ciclistas llevan también el nombre de su equipo
            if (puesto.children("equipo").length > 0)
                texto += " (" + puesto.children("equipo").text().trim() + ")";

            texto += ": " + puesto.children("tiempo").text().trim();

            // Desde el segundo puesto aparece la diferencia con el primero
            if (puesto.children("diferencia").length > 0)
                texto += " (+" + puesto.children("diferencia").text().trim() + ")";

            lista.append($("<li></li>").text(texto));
        });
        seccion.append(lista);
    }

    // Sección "Multimedia": las fotografías, los vídeos y el audio del XML
    generarMultimedia()
    {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Multimedia"));

        this.documentoXML.find("fotografia").each((indice, elemento) => {
            seccion.append($("<img>")
                .attr("src", $(elemento).text().trim())
                .attr("alt", "Fotografía " + (indice + 1) + " de la etapa"));
        });

        this.documentoXML.find("video").each((indice, elemento) => {
            seccion.append($("<video></video>")
                .attr("src", $(elemento).text().trim())
                .attr("controls", "controls"));
        });

        this.documentoXML.find("podcast").each((indice, elemento) => {
            seccion.append($("<audio></audio>")
                .attr("src", $(elemento).text().trim())
                .attr("controls", "controls"));
        });

        $("main").append(seccion);
    }

    // Sección "Altimetría": el gráfico SVG de la carpeta xml
    generarAltimetria()
    {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Altimetría"));
        seccion.append($("<img>")
            .attr("src", "xml/altimetria.svg")
            .attr("alt", "Gráfico de la altimetría de la etapa"));

        $("main").append(seccion);
    }

    // Quita el label y el input del archivo, que ya no hacen falta
    limpiarSelector()
    {
        $("label[for='archivoXML']").remove();
        $("#archivoXML").remove();
    }
}

// Ejercicio 5: lee etapa.kml con fetch() y dibuja la etapa en un mapa dinámico de Leaflet
class CargadorKML
{
    constructor()
    {
        this.ruta_kml = "xml/etapa.kml";   // dónde está el archivo KML en el proyecto
        this.xml = "";                      // contenido del archivo KML
        this.puntos_kml = [];               // todos los puntos del KML, en el orden de la carrera
        this.salida = null;                 // punto de salida
    }

    async leerArchivoKML()
    {
        const respuesta = await fetch(this.ruta_kml);
        this.xml = await respuesta.text();

        this.procesarArchivoKML();
        this.insertarCapaKML();
    }

    procesarArchivoKML()
    {
        // Cada punto del KML es un <Placemark> con su nombre y sus coordenadas
        const puntos = [];
        $($.parseXML(this.xml)).find("Placemark").each((indice, elemento) => {
            // En el KML las coordenadas vienen como "longitud,latitud,altitud"
            const coordenadas = $(elemento).find("coordinates").text().trim().split(",");
            puntos.push({
                nombre: $(elemento).find("name").text().trim(),
                latitud: parseFloat(coordenadas[1]),
                longitud: parseFloat(coordenadas[0])
            });
        });

        // En el KML los puntos no están en el orden de la carrera, así que se ordenan:
        // primero la salida, después Punto 1 ... Punto 24 y al final la meta
        this.salida = puntos.find(punto => punto.nombre.startsWith("Salida"));
        const meta = puntos.find(punto => punto.nombre.startsWith("Meta"));
        const intermedios = puntos.filter(punto => punto.nombre.startsWith("Punto"));
        this.puntos_kml = [this.salida, ...intermedios, meta];

        // Los hitos (puertos y sprint) se colocan en el tramo del recorrido en el que encajan
        puntos.filter(punto => !this.puntos_kml.includes(punto))
              .forEach(hito => this.colocarHito(hito));
    }

    // Mete el hito entre los dos puntos seguidos con los que la línea da menos rodeo
    colocarHito(hito)
    {
        const distancia = (a, b) => Math.hypot(a.latitud - b.latitud, a.longitud - b.longitud);

        let mejorPosicion = 1;
        let menorRodeo = Infinity;
        for (let i = 0; i < this.puntos_kml.length - 1; i++)
        {
            const anterior = this.puntos_kml[i];
            const siguiente = this.puntos_kml[i + 1];
            const rodeo = distancia(anterior, hito) + distancia(hito, siguiente) - distancia(anterior, siguiente);
            if (rodeo < menorRodeo)
            {
                menorRodeo = rodeo;
                mejorPosicion = i + 1;
            }
        }
        this.puntos_kml.splice(mejorPosicion, 0, hito);
    }

    insertarCapaKML()
    {
        // Sección con el título y el div en el que se dibuja el mapa
        const seccion = $("<section></section>");
        const titulo = $("<h3></h3>").text("Mapa dinámico");
        const contenedor = $("<div></div>");
        seccion.append(titulo, contenedor);
        $("main").append(seccion);

        const mapa = L.map(contenedor[0]);

        // Capa con el mapa de OpenStreetMap
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        }).addTo(mapa);

        // Línea roja que une todos los puntos del recorrido
        const recorrido = this.puntos_kml.map(punto => [punto.latitud, punto.longitud]);
        const linea = L.polyline(recorrido, { color: "red", weight: 4 }).addTo(mapa);

        // Marcador en la salida
        const posicionSalida = [this.salida.latitud, this.salida.longitud];
        L.marker(posicionSalida).addTo(mapa).bindPopup(this.salida.nombre);

        // El mapa se centra en la salida. Como la salida está en un extremo del recorrido,
        // se usa un nivel menos del zoom que haría falta para ver la línea entera
        const zoom = mapa.getBoundsZoom(linea.getBounds()) - 1;
        mapa.setView(posicionSalida, zoom);
    }
}

const etapa = new Etapa();
