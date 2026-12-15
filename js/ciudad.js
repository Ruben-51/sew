"use strict";

class Ciudad
{
    constructor(nombre, pais, gentilicio)
    {
        this.nombre = nombre;
        this.pais = pais;
        this.gentilicio = gentilicio;
        this.poblacion = 0;
        this.latitud = 0;
        this.longitud = 0;

        this.apiKey = "71097c7cf0c0cdbafd92f428cb74d49b";
    }

    rellenarAtributos(poblacion, latitud, longitud)
    {
        this.poblacion = poblacion;
        this.latitud = latitud;
        this.longitud = longitud;
    }

    getCiudad()
    {
        return this.nombre;
    }

    getPais()
    {
        return this.pais;
    }

    getInformacionSecundaria()
    {
        return "<ul>" +
                    "<li>Gentilicio: " + this.gentilicio + "</li>" +
                    "<li>Población: " + this.poblacion + " habitantes</li>" +
                "</ul>";
    }

    escribeCoordenadas()
    {
        // Párrafo nuevo con las coordenadas del punto central de la ciudad
        const parrafo = document.createElement("p");
        parrafo.textContent = "Coordenadas: " + this.latitud + "º N, " + this.longitud + "º E";

        // Se añade al final de la primera sección del documento
        document.querySelector("main section").appendChild(parrafo);
    }

    // Ejercicio 2: pide a OpenWeatherMap el tiempo de ahora mismo en el punto de salida.
    // La respuesta llega en formato XML.
    getMeteorologia()
    {
        $.ajax({
            url: "https://api.openweathermap.org/data/2.5/weather",
            dataType: "xml",
            data: {
                lat: this.latitud,
                lon: this.longitud,
                mode: "xml",        // respuesta en XML
                units: "metric",    // grados centígrados y metros por segundo
                lang: "es",         // descripción del tiempo en español
                appid: this.apiKey
            },
            success: xml => this.procesarXML(xml),
            error: () => $("main").append($("<p></p>").text("No se ha podido obtener el tiempo meteorológico."))
        });
    }

    // El XML da las horas en hora UTC (por ejemplo 2026-11-23T06:40:12); se pasan a la hora de Mónaco: "07:40"
    formatearHora(textoUTC)
    {
        return new Date(textoUTC + "Z").toLocaleTimeString("es-ES",
            { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Monaco" });
    }

    // Saca del XML los datos del tiempo y los añade al documento en una sección nueva
    procesarXML(xml)
    {
        const datos = $(xml);

        const temperatura = datos.find("temperature").attr("value");
        const sensacion = datos.find("feels_like").attr("value");
        const humedad = datos.find("humidity").attr("value");
        const presion = datos.find("pressure").attr("value");
        const velocidadViento = datos.find("wind speed").attr("value");
        const direccionViento = datos.find("wind direction").attr("value");
        const salidaSol = this.formatearHora(datos.find("sun").attr("rise"));
        const puestaSol = this.formatearHora(datos.find("sun").attr("set"));
        const icono = datos.find("weather").attr("icon");
        const descripcion = datos.find("weather").attr("value");

        const hoy = new Date().toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });

        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("El tiempo meteorológico hoy (" + hoy + ")"));

        // Primero, el icono del tiempo
        seccion.append($("<img>")
            .attr("src", "https://openweathermap.org/img/wn/" + icono + "@2x.png")
            .attr("alt", "Icono del tiempo: " + descripcion));

        // Debajo, el resto de datos en una lista no ordenada
        const lista = $("<ul></ul>");
        [
            "Estado del cielo: " + descripcion,
            "Temperatura: " + temperatura + " °C",
            "Sensación térmica: " + sensacion + " °C",
            "Humedad: " + humedad + " %",
            "Presión atmosférica: " + presion + " hPa",
            "Velocidad del viento: " + velocidadViento + " m/s",
            "Dirección del viento: " + (direccionViento === undefined ? "sin datos" : direccionViento + "°"),
            "Salida del sol: " + salidaSol,
            "Puesta del sol: " + puestaSol
        ].forEach(texto => lista.append($("<li></li>").text(texto)));
        seccion.append(lista);

        $("main").append(seccion);
    }
}

// Ciudad de salida de la etapa 2
const monaco = new Ciudad("Mónaco", "Mónaco", "monegasco");
monaco.rellenarAtributos(38857, 43.732417, 7.422750);

// Fuera de la clase: sección con la información de la ciudad
const seccion = document.createElement("section");

const titulo = document.createElement("h3");
titulo.textContent = monaco.getCiudad() + " (" + monaco.getPais() + ")";
seccion.appendChild(titulo);

seccion.insertAdjacentHTML("beforeend", monaco.getInformacionSecundaria());

// La sección va justo después del encabezado h2 "Meteorología"
document.querySelector("main h2").insertAdjacentElement("afterend", seccion);

// Por último, las coordenadas dentro de la sección añadida y el tiempo de hoy (ejercicio 2)
monaco.escribeCoordenadas();
monaco.getMeteorologia();
