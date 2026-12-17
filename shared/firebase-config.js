const REQUIRED_FIREBASE_FIELDS = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'];
const BLOCKED_PROJECT_IDS = new Set(['demo-tostada-v2']);

/**
 * Resolve Firebase without an implicit remote fallback.
 * Local development is emulator-only. Remote configuration must be explicit;
 * the existing pide-tu-tostada project is allowed when deliberately configured.
 * App Check is an optional additional layer, not a startup requirement.
 */
export function resolveFirebaseConfig({ localDevelopment, localConfig, remoteConfig, environment }) {
  if (localDevelopment) return localConfig;
  if (environment !== 'test') {
    throw new Error('Entorno remoto bloqueado: declara explícitamente __TPT_FIREBASE_ENV__="test".');
  }
  if (!remoteConfig || typeof remoteConfig !== 'object') {
    throw new Error('Firebase de pruebas no configurado: falta __TPT_FIREBASE_CONFIG__.');
  }
  const missing = REQUIRED_FIREBASE_FIELDS.filter(key =>
    typeof remoteConfig[key] !== 'string' || remoteConfig[key].trim() === ''
  );
  if (missing.length) {
    throw new Error('Configuración Firebase de pruebas incompleta: ' + missing.join(', ') + '.');
  }
  if (BLOCKED_PROJECT_IDS.has(remoteConfig.projectId)) {
    throw new Error('Conexión bloqueada: el proyecto demo está reservado exclusivamente a los emuladores locales.');
  }
  return { ...remoteConfig };
}
