const REQUIRED_FIREBASE_FIELDS = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'];
const BLOCKED_PROJECT_IDS = new Set(['demo-tostada-v2']);
const PRODUCTION_PROJECT_ID = 'pide-tu-tostada';

export function resolveFirebaseConfig({ localDevelopment, localConfig, remoteConfig, environment }) {
  if (localDevelopment) return localConfig;
  if (!['test', 'production'].includes(environment)) {
    throw new Error('Entorno remoto bloqueado: declara explícitamente test o production.');
  }
  if (!remoteConfig || typeof remoteConfig !== 'object') {
    throw new Error('Falta __TPT_FIREBASE_CONFIG__.');
  }
  const missing = REQUIRED_FIREBASE_FIELDS.filter(key =>
    typeof remoteConfig[key] !== 'string' || remoteConfig[key].trim() === ''
  );
  if (missing.length) {
    throw new Error('Configuración Firebase incompleta: ' + missing.join(', ') + '.');
  }
  if (BLOCKED_PROJECT_IDS.has(remoteConfig.projectId)) {
    throw new Error('Conexión bloqueada: el proyecto demo está reservado exclusivamente a los emuladores locales.');
  }
  if (environment === 'production' && remoteConfig.projectId !== PRODUCTION_PROJECT_ID) {
    throw new Error('La compilación de producción solo puede conectar con pide-tu-tostada.');
  }
  if (environment === 'test' && remoteConfig.projectId === PRODUCTION_PROJECT_ID) {
    throw new Error('Conexión bloqueada: el proyecto productivo no puede usarse desde pruebas.');
  }
  return { ...remoteConfig };
}
