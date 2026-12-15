"use strict";

class Carrusel
{
    constructor(busqueda)
    {
        this.busqueda = busqueda;   // etiquetas que se buscan en Flickr
        this.actual = 0;            // número de la foto que se ve ahora (0 es la primera)
        this.maximo = 4;            // última posición: 5 fotos (0, 1, 2, 3 y 4)
        this.fotografias = [];      // aquí se guardan las fotos
    }

    // Pide a Flickr las fotos. Flickr devuelve un objeto JSON.
    getFotografias()
    {
        $.ajax({
            url: "https://www.flickr.com/services/feeds/photos_public.gne?jsoncallback=?",
            dataType: "json",
            data: {
                tags: this.busqueda,
                tagmode: "any",
                format: "json"
            },
            success: datos => this.procesarJSONFotografias(datos),
            error: () => $("main").append($("<p></p>").text("No se han podido cargar las fotografías."))
        });
    }

    // Del JSON nos quedamos con 5 fotos: su dirección (en tamaño 640) y su título
    procesarJSONFotografias(datos)
    {
        const primeras = datos.items.slice(0, 5);

        primeras.forEach(foto => {
            this.fotografias.push({
                // _m es la foto pequeña; _z es la de 640 px en el lado más grande
                url: foto.media.m.replace("_m.", "_z."),
                titulo: foto.title
            });
        });

        if (this.fotografias.length === 0)
        {
            $("main").append($("<p></p>").text("No hay fotografías disponibles."));
            return;
        }

        // Si Flickr devuelve menos de 5 fotos, se ajusta el máximo
        if (this.fotografias.length - 1 < this.maximo)
            this.maximo = this.fotografias.length - 1;

        this.mostrarFotografias();
    }

    // Crea el artículo con el título h2 y la primera foto, y programa el cambio cada 3 segundos
    mostrarFotografias()
    {
        const articulo = $("<article></article>");
        const titulo = $("<h2></h2>").text("Instantáneas de LaVuelta");
        const imagen = $("<img>")
            .attr("src", this.fotografias[0].url)
            .attr("alt", this.fotografias[0].titulo || "Fotografía de La Vuelta");

        articulo.append(titulo, imagen);
        // El carrusel va justo debajo del primer h2 de la página
        $("main h2").first().after(articulo);

        // bind para que "this" siga siendo el carrusel dentro del temporizador
        setInterval(this.cambiarFotografia.bind(this), 3000);
    }

    // Pasa a la siguiente foto; después de la última vuelve a la primera
    cambiarFotografia()
    {
        this.actual++;
        if (this.actual > this.maximo)
            this.actual = 0;

        $("article h2 + img")
            .attr("src", this.fotografias[this.actual].url)
            .attr("alt", this.fotografias[this.actual].titulo || "Fotografía de La Vuelta");
    }
}

const carrusel = new Carrusel("lavuelta,lavuelta2026,vueltaaespana");
carrusel.getFotografias();