import xml.etree.ElementTree as ET

# El apodo uu sustituye a la url
NS = {'u' : 'http://www.uniovi.es'}

class GeneradorKML:
    
    #Constructor para los datos para los demas métodos
    def __init__(self, ruta_xml):
        try:
        
            arbol = ET.parse(ruta_xml)
        
        except IOError:
            print ('No se encuentra el archivo ', ruta_xml)
            exit()        
        except ET.ParseError:
            print("Error procesando en el archivo XML = ", ruta_xml)
            exit() #Obtener el DOM
        self.raiz = arbol.getroot() #Guardo etapa 
        
    def obtener_coordenada(self, elemento):
        coords = elemento.find('u:coordenadas', NS)
        lat = coords.find('u:latitud', NS).text
        lon = coords.find('u:longitud', NS).text
        alt = coords.find('u:altitud', NS).text
        return lon, lat, alt
    
    def escribir_prologo(self, f, nombre_etapa):
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n')
        f.write('<kml xmlns="http://www.opengis.net/kml/2.2">\n')
        f.write('<Document>\n')
        f.write(f'<name>{nombre_etapa}</name>\n')
        f.write('<Style id="rojo"><IconStyle><color>ff0000ff</color></IconStyle></Style>\n')
        f.write('<Style id="verde"><IconStyle><color>ff00ff00</color></IconStyle></Style>\n')
        f.write('<Style id="azul"><IconStyle><color>ffff0000</color></IconStyle></Style>\n')
        f.write('<Style id="amarillo"><IconStyle><color>ff00ffff</color></IconStyle></Style>\n')
    def escribir_placemark(self, f, nombre, color, lon, lat, alt):
        f.write('<Placemark>\n')
        f.write(f'<name>{nombre}</name>\n')
        f.write(f'<styleUrl>#{color}</styleUrl>\n')
        f.write('<Point>\n')
        f.write(f'<coordinates>{lon},{lat},{alt}</coordinates>\n')
        f.write('</Point>\n')
        f.write('</Placemark>\n')
    
    
    def escribir_salida_meta(self, f):
        salida = self.raiz.find('u:salida', NS)
        ciudad_salida = salida.find('u:ciudad', NS).text
        lon, lat, alt = self.obtener_coordenada(salida)
        self.escribir_placemark(f, f'Salida: {ciudad_salida}', 'rojo', lon, lat, alt)

        llegada = self.raiz.find('u:llegada', NS)
        ciudad_llegada = llegada.find('u:ciudad', NS).text
        lon, lat, alt = self.obtener_coordenada(llegada)
        self.escribir_placemark(f, f'Meta: {ciudad_llegada}', 'rojo', lon, lat, alt)
    
    
    def escribir_hitos(self, f):
        hitos = self.raiz.findall('u:hitos/u:hito', NS)
        for hito in hitos:
            tipo = hito.get('tipo')
            nombre = hito.find('u:nombre', NS).text
            coords = hito.find('u:coordenadas', NS)
            if coords is None:
                continue
            lon, lat, alt = self.obtener_coordenada(hito)
            color = 'verde' if tipo == 'puerto' else 'azul'
            self.escribir_placemark(f, nombre, color, lon, lat, alt)
            
    def escribir_puntos_anonimos(self, f):
        puntos = self.raiz.findall('u:puntosAnonimos/u:punto', NS)
        puntos = puntos[:30]
        for i, punto in enumerate(puntos, start=1):
            lon, lat, alt = self.obtener_coordenada(punto)
            self.escribir_placemark(f, f'Punto {i}', 'amarillo', lon, lat, alt)
    
    def escribir_epilogo(self, f):
        f.write('</Document>\n')
        f.write('</kml>\n')
        
    def generar(self, ruta_salida):
        nombre_etapa = self.raiz.find('u:nombreEtapa', NS).text
        with open(ruta_salida, 'w', encoding='utf-8') as f:
            self.escribir_prologo(f, nombre_etapa)
            self.escribir_salida_meta(f)
            self.escribir_hitos(f)
            self.escribir_puntos_anonimos(f)
            self.escribir_epilogo(f)
            
if __name__ == '__main__':
    generador = GeneradorKML('etapaEsquema.xml')
    generador.generar('etapa.kml')