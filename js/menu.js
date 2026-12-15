"use strict";

class Menu
{
    constructor()
    {
        // Botón de la cabecera que abre y cierra el menú
        this.boton = document.querySelector("header > button");
        // Menú de navegación
        this.menu = document.querySelector("nav");

        // bind asocia correctamente el valor de this en el manejador del clic
        this.boton.addEventListener("click", this.desplegar.bind(this));
    }

    desplegar()
    {
        // Primer nav del documento: el menú de la cabecera
        const nav = document.querySelector("nav");

        // toggle devuelve true si la clase "abierto" ha quedado puesta
        const abierto = nav.classList.toggle("abierto");

        // Texto del botón: "x" con el menú abierto y "☰" con el menú cerrado
        this.boton.textContent = abierto ? "x" : "☰";

        // Estado del menú para las tecnologías de apoyo
        this.boton.setAttribute("aria-expanded", abierto);
    }
}

const menu = new Menu();
