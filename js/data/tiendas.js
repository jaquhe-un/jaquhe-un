// Directorio base. "buscar" lleva {q} donde va el texto buscado (guiones: true cambia espacios por guiones).
// revisado: 'sitio' = datos tomados de la web de la tienda; 'directorio' = de un listado de proveedores, conviene llamar antes de ir.
export const CATEGORIAS = ['Componentes', 'Módulos y Arduino', 'Repuestos TV/audio', 'Baterías', 'Herramientas', 'Fuentes y solar'];

const [C, M, R, B, H, F] = CATEGORIAS;
export const TIENDAS = [
  { id: 'osaka', nombre: 'Osaka Electronics', tipo: 'presencial', zona: 'Centro (Calle 20)', direccion: 'Calle 21 # 8-29 y Carrera 9 # 22-39', telefono: '601 744 0255', web: 'https://osakaelectronicsltda.com/', cats: [C, M, H, F, B], nota: 'Lun a vie 8:30 a 18:00, sáb 9:00 a 13:00', revisado: 'sitio' },
  { id: 'gamma', nombre: 'Gamma Electrónica', tipo: 'presencial', zona: 'Centro (Calle 20)', direccion: 'Carrera 9 # 22-55 Local 11, C.C. Presidente', telefono: '314 326 6122', web: 'https://www.gammaelectronica.com/', cats: [C, R, B], nota: 'Flybacks, integrados de audio, EEPROM, lámparas y LED de pantalla', revisado: 'sitio' },
  { id: 'china', nombre: 'Electrónica China', tipo: 'presencial', zona: 'Centro (Calle 20)', direccion: 'Calle 21 # 9-12', telefono: '601 286 1192', cats: [C], nota: 'Importador directo de componentes', revisado: 'directorio' },
  { id: 'cm', nombre: 'CM Electronics', tipo: 'presencial', zona: 'Centro (Calle 20)', direccion: 'Carrera 9 # 21-88', telefono: '601 566 7104', cats: [C], nota: 'Importador y distribuidor de componentes', revisado: 'directorio' },
  { id: 'tnc', nombre: 'TNC Electronics', tipo: 'presencial', zona: 'Centro (Calle 20)', direccion: 'Carrera 9 # 19-30, Locales 119 y 120', telefono: '601 560 3178', cats: [C, M], nota: 'Insumos electrónicos, Arduino y cables', revisado: 'directorio' },
  { id: 'hm', nombre: 'H&M Electronics', tipo: 'presencial', zona: 'Centro (Calle 20)', direccion: 'Carrera 9 # 19-30, Local 112', telefono: '310 852 8513', cats: [C, M], nota: 'Componentes y robótica', revisado: 'directorio' },
  { id: 'atm', nombre: 'ATM Electronics', tipo: 'presencial', zona: 'Centro (Calle 20)', direccion: 'Carrera 9 # 19-30, Local 117C', cats: [C], revisado: 'directorio' },
  { id: 'calvos', nombre: 'Calvos Electrónica', tipo: 'presencial', zona: 'Centro (Calle 20)', direccion: 'Carrera 9 # 21-38', telefono: '601 243 4683', cats: [C], revisado: 'directorio' },
  { id: 'red', nombre: 'La Red Electrónica', tipo: 'presencial', zona: 'Centro (Calle 20)', direccion: 'Carrera 9 # 20-03', cats: [C], revisado: 'directorio' },
  { id: 'importbattery', nombre: 'Importbattery & Tecnología', tipo: 'presencial', zona: 'Centro (Calle 20)', direccion: 'Calle 21 # 8-76', telefono: '601 562 3120', cats: [B, F], nota: 'Baterías, solar y UPS', revisado: 'directorio' },
  { id: 'sigma', nombre: 'Sigma Electrónica', tipo: 'presencial', zona: 'Teusaquillo', direccion: 'Avenida Carrera 24 # 61D-65', telefono: '601 766 4118', web: 'https://www.sigmaelectronica.net/', buscar: 'https://www.sigmaelectronica.net/?s={q}&post_type=product', cats: [C, M, H], nota: 'Lun a jue 8:00 a 17:30, vie 8:30 a 17:30, cierra de 12:30 a 13:30', revisado: 'sitio' },
  { id: 'vistronica', nombre: 'Vistrónica', tipo: 'presencial', zona: 'Av. Américas', direccion: 'Avenida Américas # 73-61', telefono: '311 867 9028', web: 'https://www.vistronica.com/', buscar: 'https://www.google.com/search?q=site%3Avistronica.com+{q}', cats: [C, M, B, H], nota: 'Lun a vie 8:00 a 17:00, sáb 8:00 a 13:00', revisado: 'sitio' },
  { id: 'electronilab', nombre: 'Electronilab', tipo: 'presencial', zona: 'Castilla', direccion: 'Calle 8 Bis # 78-60', telefono: '301 245 6960', web: 'https://electronilab.co/', buscar: 'https://electronilab.co/?s={q}&post_type=product', cats: [C, M, H], nota: 'Bodega: escribe antes para recoger en persona', revisado: 'sitio' },
  { id: 'meli', nombre: 'Mercado Libre Colombia', tipo: 'online', zona: 'Nacional', web: 'https://www.mercadolibre.com.co/', buscar: 'https://listado.mercadolibre.com.co/{q}', guiones: true, cats: CATEGORIAS },
  { id: 'didacticas', nombre: 'Didácticas Electrónicas', tipo: 'online', zona: 'Nacional', web: 'https://www.didacticaselectronicas.com/', buscar: 'https://www.google.com/search?q=site%3Adidacticaselectronicas.com+{q}', cats: [C, M, H], nota: 'Tienda de Medellín' },
  { id: 'aliexpress', nombre: 'AliExpress', tipo: 'online', zona: 'Internacional', web: 'https://es.aliexpress.com/', buscar: 'https://es.aliexpress.com/w/wholesale-{q}.html', guiones: true, cats: CATEGORIAS },
  { id: 'digikey', nombre: 'DigiKey', tipo: 'online', zona: 'Internacional', web: 'https://www.digikey.com/', buscar: 'https://www.digikey.com/en/products/result?keywords={q}', cats: [C, M, H, F], nota: 'Componentes originales y hojas de datos' },
  { id: 'mouser', nombre: 'Mouser', tipo: 'online', zona: 'Internacional', web: 'https://www.mouser.com/', buscar: 'https://www.mouser.com/c/?q={q}', cats: [C, M, H, F], nota: 'Componentes originales y hojas de datos' },
  { id: 'lcsc', nombre: 'LCSC', tipo: 'online', zona: 'Internacional', web: 'https://www.lcsc.com/', buscar: 'https://www.lcsc.com/search?q={q}', cats: [C, M], nota: 'Precio bajo por cantidad, sobre todo SMD' },
];

export function enlaceBusqueda(t, q) {
  if (!t.buscar || !q) return '';
  const v = t.guiones ? q.trim().replace(/\s+/g, '-') : q.trim();
  return t.buscar.replaceAll('{q}', encodeURIComponent(v));
}
export const enlaceMapa = (t) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${t.nombre} ${t.direccion} Bogotá`)}`;
