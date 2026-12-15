"use strict";

class Buscador
{
    constructor()
    {
        // Clic en la lupa: se realiza la búsqueda (bind para conservar el valor de this)
        const lupa = document.querySelector("search label img");
        lupa.addEventListener("click", this.buscar.bind(this));

        // Tecla Intro dentro del campo de búsqueda: también se realiza la búsqueda
        const campo = document.querySelector("search input");
        campo.addEventListener("keypress", (evento) => {
            if (evento.key === "Enter")
                this.buscar();
        });
    }

    buscar()
    {
        // Antes de buscar se quitan los resultados de la búsqueda anterior
        this.limpiar_busqueda();

        const resultados = [];
        const texto = document.querySelector("search input").value;

        if (texto.length > 0)
        {
            // Los caracteres especiales de las expresiones regulares (. * ( ? ...) se buscan tal cual
            const texto_buscar = texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

            // 1) g: todas las apariciones; i: sin distinguir mayúsculas de minúsculas
            const regexp = new RegExp(texto_buscar, "gi");

            // 2) Recorrido de los nodos de texto del cuerpo del documento
            const recorrido = document.createTreeWalker(document.querySelector("body"), NodeFilter.SHOW_TEXT);

            // 3) Primer nodo a analizar
            let nodo = recorrido.nextNode();

            // 4) Se guardan los nodos cuyo texto contiene lo buscado
            while (nodo)
            {
                if (regexp.test(nodo.textContent))
                    resultados.push(nodo);
                // test con la bandera g recuerda la posición: se reinicia para el siguiente nodo
                regexp.lastIndex = 0;
                nodo = recorrido.nextNode();
            }

            // 5) Se resalta cada aparición con un elemento mark.
            // Solo se sustituye el nodo de texto, así el resto del contenido del elemento padre no cambia
            resultados.forEach(node => {
                // Con el paréntesis del patrón, split deja en las posiciones impares el texto encontrado
                const partes = node.textContent.split(new RegExp(`(${texto_buscar})`, "gi"));
                node.replaceWith(...partes.map((parte, indice) => {
                    if (indice % 2 === 0)
                        return document.createTextNode(parte);
                    const marca = document.createElement("mark");
                    marca.textContent = parte;
                    return marca;
                }));
            });
        }
    }

    limpiar_busqueda()
    {
        // Cada mark se sustituye por un nodo de texto con su mismo contenido
        document.querySelectorAll("mark").forEach(marca => {
            marca.replaceWith(document.createTextNode(marca.textContent));
        });

        // Une los nodos de texto contiguos que han quedado
        document.body.normalize();
    }
}

const buscador = new Buscador();
