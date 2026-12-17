const REQUIRED_FIREBASE_FIELDS = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'];
const BLOCKED_PROJECT_IDS = new Set(['pide-tu-tostada', 'demo-tostada-v2']);

/**
 * Resolve the Firebase target without ever falling back to the shared project.
 * Local development is emulator-only; remote execution requires an explicit,
 * dedicated test project and its public App Check site key.
 */
export function resolveFirebaseConfig({ localDevelopment, localConfig, remoteConfig, environment, appCheckSiteKey }) {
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
    throw new Error('Conexión bloqueada: la rama de pruebas no puede utilizar el proyecto Firebase compartido ni el proyecto demo.');
  }
  if (typeof appCheckSiteKey !== 'string' || appCheckSiteKey.trim() === '') {
    throw new Error('App Check no está configurado: falta la site key pública de esta aplicación.');
  }
  return { ...remoteConfig };
}
