import xml.etree.ElementTree as ET

NS = {'u': 'http://www.uniovi.es'}


class GeneradorAltimetria:
    """Genera un perfil de altimetria (SVG) a partir de etapaEsquema.xml"""

    ANCHO = 1000
    ALTO = 500
    MARGEN_IZQ = 60
    MARGEN_DER = 30
    MARGEN_SUP = 170
    MARGEN_INF = 40

    def __init__(self, ruta_xml):
        try:
            arbol = ET.parse(ruta_xml)
        except IOError:
            print('No se encuentra el archivo ', ruta_xml)
            exit()
        except ET.ParseError:
            print('Error procesando el archivo XML = ', ruta_xml)
            exit()
        self.raiz = arbol.getroot()
        self.puntos = []  # lista de (distancia_km, altitud_m, nombre_o_None)

    # ---------- Lectura del XML con XPath ----------

    def obtener_puntos(self):
        longitud_etapa = float(self.raiz.find('u:longitudEtapa', NS).text)

        salida = self.raiz.find('u:salida', NS)
        ciudad_salida = salida.find('u:ciudad', NS).text
        alt_salida = float(salida.find('u:coordenadas/u:altitud', NS).text)
        self.puntos.append((0.0, alt_salida, ciudad_salida))

        hitos = self.raiz.findall('u:hitos/u:hito', NS)
        for hito in hitos:
            nombre = hito.find('u:nombre', NS).text
            distancia = float(hito.find('u:distancia', NS).text)
            coords = hito.find('u:coordenadas', NS)
            if coords is None:
                continue
            altitud = float(coords.find('u:altitud', NS).text)
            self.puntos.append((distancia, altitud, nombre))

        puntos_anonimos = self.raiz.findall('u:puntosAnonimos/u:punto', NS)
        for punto in puntos_anonimos:
            distancia = float(punto.find('u:distancia', NS).text)
            if distancia > longitud_etapa:
                # dato fuera del rango de la etapa, se descarta
                continue
            altitud = float(punto.find('u:coordenadas/u:altitud', NS).text)
            self.puntos.append((distancia, altitud, None))

        llegada = self.raiz.find('u:llegada', NS)
        ciudad_llegada = llegada.find('u:ciudad', NS).text
        alt_llegada = float(llegada.find('u:coordenadas/u:altitud', NS).text)
        self.puntos.append((longitud_etapa, alt_llegada, ciudad_llegada))

        self.puntos.sort(key=lambda p: p[0])

    # ---------- Conversion de datos a coordenadas del dibujo ----------

    def escala_x(self, distancia):
        distancia_max = self.puntos[-1][0]
        ancho_grafico = self.ANCHO - self.MARGEN_IZQ - self.MARGEN_DER
        return self.MARGEN_IZQ + (distancia / distancia_max) * ancho_grafico

    def escala_y(self, altitud):
        alt_max = max(p[1] for p in self.puntos)
        alto_grafico = self.ALTO - self.MARGEN_SUP - self.MARGEN_INF
        proporcion = altitud / alt_max
        return self.MARGEN_SUP + alto_grafico - proporcion * alto_grafico

    # ---------- Escritura del SVG ----------

    def escribir_prologo(self, f):
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n')
        f.write(f'<svg xmlns="http://www.w3.org/2000/svg" '
                f'width="{self.ANCHO}" height="{self.ALTO}">\n')
        f.write(f'<rect width="{self.ANCHO}" height="{self.ALTO}" fill="white" />\n')

    def escribir_perfil(self, f):
        base_y = self.escala_y(0)
        coords = [f'{self.escala_x(d):.1f},{self.escala_y(a):.1f}'
                  for d, a, _ in self.puntos]
        x_inicio = self.escala_x(self.puntos[0][0])
        x_fin = self.escala_x(self.puntos[-1][0])

        # Poligono cerrado contra el suelo (base_y), relleno
        puntos_poligono = f'{x_inicio:.1f},{base_y:.1f} ' + ' '.join(coords) + \
                           f' {x_fin:.1f},{base_y:.1f}'
        f.write(f'<polygon points="{puntos_poligono}" fill="#d9472b" stroke="none" />\n')

        # Linea del perfil
        puntos_linea = ' '.join(coords)
        f.write(f'<polyline points="{puntos_linea}" fill="none" '
                f'stroke="black" stroke-width="1.5" />\n')

    def escribir_escalas(self, f):
        base_y = self.escala_y(0)

        # Eje horizontal (linea base)
        f.write(f'<line x1="{self.MARGEN_IZQ}" y1="{base_y:.1f}" '
                f'x2="{self.ANCHO - self.MARGEN_DER}" y2="{base_y:.1f}" '
                f'stroke="black" />\n')

        for distancia, altitud, nombre in self.puntos:
            if nombre is None:
                continue
            x = self.escala_x(distancia)

            # linea vertical de referencia (escala), de arriba a abajo
            f.write(f'<line x1="{x:.1f}" y1="15" x2="{x:.1f}" y2="{base_y:.1f}" '
                    f'stroke="gray" stroke-width="0.5" stroke-dasharray="2,2" />\n')

            # distancia en km, horizontal, bajo el eje
            f.write(f'<text x="{x:.1f}" y="{base_y + 15:.1f}" font-size="10" '
                    f'text-anchor="middle">{distancia:.1f}</text>\n')

            # nombre y altitud, texto vertical, encima del perfil
            etiqueta = f'{nombre} / {altitud:.0f} m'
            y_texto = self.MARGEN_SUP - 10
            f.write(f'<text x="{x + 4:.1f}" y="{y_texto:.1f}" font-size="10" '
                    f'text-anchor="start" '
                    f'transform="rotate(-90 {x + 4:.1f},{y_texto:.1f})">'
                    f'{etiqueta}</text>\n')

        f.write(f'<text x="15" y="{self.MARGEN_SUP}" font-size="10">m</text>\n')
        f.write(f'<text x="{self.ANCHO - self.MARGEN_DER}" '
                f'y="{base_y + 30:.1f}" font-size="10" text-anchor="end">km</text>\n')

    def escribir_epilogo(self, f):
        f.write('</svg>\n')

    # ---------- Metodo principal ----------

    def generar(self, ruta_salida):
        self.obtener_puntos()
        with open(ruta_salida, 'w', encoding='utf-8') as f:
            self.escribir_prologo(f)
            self.escribir_perfil(f)
            self.escribir_escalas(f)
            self.escribir_epilogo(f)


if __name__ == '__main__':
    generador = GeneradorAltimetria('etapaEsquema.xml')
    generador.generar('altimetria.svg')
