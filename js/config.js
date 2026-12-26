// Configuración pública de la app. Este archivo queda visible en GitHub:
// aquí NO van contraseñas ni la clave de Gemini (esa se guarda en Ajustes, solo en tu dispositivo).

export const APP = {
  nombre: 'Taller EE',
  encabezadoPDF: 'Ing. Javier Quintero',
};

// Firebase > Configuración del proyecto > Tus apps > App web > SDK (config).
// Estos valores no son secretos: la protección real está en firestore.rules.
// Mientras digan "PEGA_AQUI", la app funciona completa en modo local.
export const FIREBASE = {
  apiKey: 'PEGA_AQUI',
  authDomain: 'PEGA_AQUI.firebaseapp.com',
  projectId: 'PEGA_AQUI',
  appId: 'PEGA_AQUI',
};

export const nubeConfigurada = !Object.values(FIREBASE).some((v) => v.includes('PEGA_AQUI'));
