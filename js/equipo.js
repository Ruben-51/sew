"use strict";

class Ciclista {
    constructor(nombre, apellidos, dorsal, fechaNacimiento, nacionalidad) {
        this.nombre = nombre;
        this.apellidos = apellidos;
        this.dorsal = dorsal;
        this.fechaNacimiento = fechaNacimiento;
        this.nacionalidad = nacionalidad;
    }

    getNombreCompleto() {
        return `${this.nombre} - ${this.apellidos}`;
    }

    getDorsal() {
        return this.dorsal;
    }

    getInformacionAdicional() {
        return `${this.fechaNacimiento}, ${this.nacionalidad}`;
    }
}

class Equipo {
    constructor(nombre, codigoUCI, pais) {
        this.nombre = nombre;
        this.codigoUCI = codigoUCI;
        this.pais = pais;
        this.director = "";
        this.categoria = "";
        this.web = "";
        this.alineacion = [];
    }

    rellenarAtributos() {
        this.director = "Leonard Snoeks";
        this.categoria = "UCI WorldTeam";
        this.web = "https://www.lavuelta.es/es/equipo/UXM/uno-x-mobility";
    }

    datosBasicos() {
        return this.nombre + " (" + this.codigoUCI + ")";
    }

    getPais() {
        return this.pais;
    }

    getInformacionSecundaria() {
        return "<ul><li>Director: " + this.director + "</li>" +
               "<li>Categoría: " + this.categoria + "</li></ul>";
    }

    getPaginaWeb() {
        const parrafo = document.createElement("p");
        const enlace = document.createElement("a");
        enlace.href = this.web;
        enlace.textContent = "Ficha oficial de " + this.nombre + " en La Vuelta";
        parrafo.appendChild(enlace);
        // La primera section de main es la que hemos insertado nosotros
        document.querySelector("main section").appendChild(parrafo);
    }

    async leerEquipo() {
        // Ruta relativa al HTML: el JSON está en js/
        const respuesta = await fetch('js/lavuelta.json');
        const datos = await respuesta.json();
        

        // Me quedo solo con mi equipo (UXM)
        const equipoLeido = datos.equipos.find(equipo => equipo.codigo_uci === this.codigoUCI);

        this.alinearCiclistas(equipoLeido.corredores);
    }

    alinearCiclistas(corredores) {
        corredores.forEach(corredor => {
            const ciclista = new Ciclista(
                corredor.nombre,
                corredor.apellidos,
                corredor.dorsal,
                corredor.fecha_nacimiento,
                corredor.nacionalidad
            );
            this.alineacion.push(ciclista);
        });
    }

    mostrarAlineacion() {
        // Copia ordenada de menor a mayor dorsal
        const ordenados = [...this.alineacion].sort((a, b) => a.getDorsal() - b.getDorsal());

        // La sección de la alineación es la última section de main
        const seccion = document.querySelector("main section:last-of-type");

        ordenados.forEach(ciclista => {
            const tarjeta =
                "<article>" +
                    "<h4>" + ciclista.getNombreCompleto() + "</h4>" +
                    "<img src=\"multimedia/ciclista-icono.png\" alt=\"Icono de ciclista genérico\" width=\"128\" height=\"128\" />" +
                    "<p>Dorsal: " + ciclista.getDorsal() + "</p>" +
                    "<p>" + ciclista.getInformacionAdicional() + "</p>" +
                "</article>";
            seccion.insertAdjacentHTML("beforeend", tarjeta);
        });
    }
}

const unoX = new Equipo("Uno-X Mobility", "UXM", "Noruega");
unoX.rellenarAtributos();

const seccion = document.createElement("section");
const titulo = document.createElement("h3");
titulo.textContent = unoX.datosBasicos() + " - " + unoX.getPais();
seccion.appendChild(titulo);
seccion.insertAdjacentHTML("beforeend", unoX.getInformacionSecundaria());

document.querySelector("main h2").insertAdjacentElement("afterend", seccion);
unoX.getPaginaWeb();

// Primero se lee el JSON y, cuando termina, se muestra la alineación
unoX.leerEquipo().then(() => unoX.mostrarAlineacion());