"use strict";

class Formulario
{
    constructor()
    {
        // Número de preguntas acertadas
        this.puntuacion = 0;

        // Respuestas que no puntúan pero se usan en el mensaje de calificación
        this.dureza = "";
        this.descripcion = "";
        this.usuario = "";

        // Párrafo con la calificación (para poder quitarlo si se vuelve a enviar)
        this.resultado = null;

        // Al pulsar el botón de tipo submit se analizan las respuestas
        const boton = document.querySelector('form button[type="submit"]');
        boton.addEventListener("click", this.analizar.bind(this));
    }

    analizar(evento)
    {
        // Evita que el navegador envíe el formulario y recargue la página
        evento.preventDefault();

        // Cada vez que se pulsa el botón se empieza a contar desde cero
        this.puntuacion = 0;

        // Formulario más próximo al botón pulsado
        const form = evento.target.closest("form");

        // Pregunta 1: número de etapa
        const numeroEtapa = form.querySelector('input[name="numero-etapa"]');
        if (Number(numeroEtapa.value) === Number(numeroEtapa.dataset.respuesta))
            this.puntuacion++;

        // Pregunta 2: fecha de la etapa
        const fechaEtapa = form.querySelector('input[name="fecha-etapa"]');
        if (fechaEtapa.value === fechaEtapa.dataset.respuesta)
            this.puntuacion++;

        // Pregunta 3: ciudad de salida
        const salida = form.querySelector('select[name="salida"]');
        if (salida.value === salida.dataset.respuesta)
            this.puntuacion++;

        // Pregunta 4: ciudad de llegada
        const llegada = form.querySelector('select[name="llegada"]');
        if (llegada.value === llegada.dataset.respuesta)
            this.puntuacion++;

        // Pregunta 5: tipo de etapa (la respuesta correcta está en el fieldset del grupo)
        const tipo = form.querySelector('input[name="tipo-etapa"]:checked');
        const grupoTipo = form.querySelector('input[name="tipo-etapa"]').closest("fieldset");
        if (tipo !== null && tipo.value === grupoTipo.dataset.respuesta)
            this.puntuacion++;

        // Pregunta 6: hitos (se pueden marcar varias casillas; las correctas están en el fieldset del grupo,
        // separadas por espacios). Se acierta si se marcan justo las correctas, ni más ni menos
        const marcados = [...form.querySelectorAll('input[name="hitos"]:checked')]
            .map(casilla => casilla.value).sort().join(" ");
        const grupoHitos = form.querySelector('input[name="hitos"]').closest("fieldset");
        const correctos = grupoHitos.dataset.respuesta.split(" ").sort().join(" ");
        if (marcados === correctos)
            this.puntuacion++;

        // Pregunta 7: dureza (no puntúa, se guarda para el mensaje)
        this.dureza = form.querySelector('input[name="dureza"]').value;

        // Pregunta 8: kilómetros de la etapa
        const longitud = form.querySelector('input[name="longitud"]');
        if (Number(longitud.value) === Number(longitud.dataset.respuesta))
            this.puntuacion++;

        // Pregunta 9: desnivel acumulado
        const desnivel = form.querySelector('input[name="desnivel"]');
        if (Number(desnivel.value) === Number(desnivel.dataset.respuesta))
            this.puntuacion++;

        // Pregunta 10: descripción (no puntúa, se guarda para el mensaje)
        this.descripcion = form.querySelector('textarea[name="descripcion"]').value;

        // Nombre del participante (no puntúa, se guarda para el mensaje)
        this.usuario = form.querySelector('input[name="nombre-participante"]').value;

        this.calificar();
    }

    calificar()
    {
        // Si ya había una calificación anterior, se quita
        if (this.resultado !== null)
            this.resultado.remove();

        const parrafo = document.createElement("p");
        parrafo.textContent = (this.usuario || "Participante") + " has obtenido " + this.puntuacion +
            " puntos, la dureza que has asignado a la etapa es " + this.dureza +
            " y tu descripción " + this.descripcion;

        // El párrafo se añade justo debajo del formulario
        document.querySelector("form").insertAdjacentElement("afterend", parrafo);
        this.resultado = parrafo;
    }
}

const formulario = new Formulario();
