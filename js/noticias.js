"use strict";

// Ejercicio 3: noticias de TheNewsApi leídas con fetch()
class Noticias
{
    constructor(busqueda)
    {
        const token = "UrRHeZucjrROTMfxEUceBqgQNjuTuLl50D8OQe7E";

        this.busqueda = busqueda;
        // Parte fija de la dirección de la API: método de búsqueda de noticias, token e idioma
        this.url = "https://api.thenewsapi.com/v1/news/all?api_token=" + token + "&language=es";
    }

    // Llama al servicio con fetch(). Devuelve una promesa con las noticias en formato JSON
    buscar()
    {
        const direccion = this.url + "&search=" + encodeURIComponent(this.busqueda);

        return fetch(direccion).then(respuesta => {
            if (!respuesta.ok)
                throw new Error("Error " + respuesta.status + " al pedir las noticias");
            return respuesta.json();
        });
    }

    // Saca las noticias del JSON y crea la sección "Noticias" con un artículo por noticia
    procesarInformacion(datos)
    {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Noticias"));

        if (datos.data.length === 0)
            seccion.append($("<p></p>").text("No se han encontrado noticias."));

        datos.data.forEach(noticia => {
            const articulo = $("<article></article>");

            // Titular
            articulo.append($("<h4></h4>").text(noticia.title));

            // Entradilla (si la noticia no trae descripción, se usa un fragmento del texto)
            const entradilla = noticia.description || noticia.snippet;
            if (entradilla)
                articulo.append($("<p></p>").text(entradilla));

            // Enlace a la fuente de la noticia, en una pestaña nueva
            const enlace = $("<a></a>")
                .attr("href", noticia.url)
                .attr("target", "_blank")
                .text("Leer en " + noticia.source);
            articulo.append($("<p></p>").append(enlace));

            seccion.append(articulo);
        });

        // Al final de main, es decir, debajo del carrusel
        $("main").append(seccion);
    }
}

// Noticias de La Vuelta y del equipo Uno-X Mobility
const noticias = new Noticias('"La Vuelta" | "Vuelta a España" | "Uno-X"');
noticias.buscar()
    .then(datos => noticias.procesarInformacion(datos))
    .catch(() => $("main").append($("<p></p>").text("No se han podido cargar las noticias.")));
