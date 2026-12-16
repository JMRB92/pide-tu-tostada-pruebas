# Configuración obligatoria de Firebase App Check

Alumnado y Gestión inicializan App Check con reCAPTCHA v3 cuando reciben la site key pública de su aplicación web. En cualquier host distinto de `localhost` y `127.0.0.1`, la aplicación falla explícitamente si falta la clave; no hay desactivación silenciosa en producción.

1. Registra por separado las aplicaciones web de Alumnado y Gestión en Firebase App Check con reCAPTCHA v3.
2. Configura los dominios autorizados y copia la site key pública correspondiente a cada aplicación.
3. Sustituye el valor vacío de `window.__TPT_APP_CHECK_SITE_KEY__` en `alumnado/app-check-config.js` y `gestion/app-check-config.js` por la clave real de cada app. No reutilices claves ni uses valores ficticios.
4. Verifica primero en monitorización y revisa las métricas. Activa enforcement en Firebase Console solo tras validar los clientes legítimos.
5. No actives enforcement en el proyecto compartido desde este repositorio: requiere autorización y coordinación con producción.

## Desarrollo local

En `localhost` y `127.0.0.1` App Check se omite únicamente para desarrollo. Para conectar Auth y Firestore Emulator inicia `firebase emulators:start --project demo-tostada-v2 --only auth,firestore` y abre ambas aplicaciones en `http://localhost` o `http://127.0.0.1`. Auth usa el puerto `9099` y Firestore `8080`. La omisión local no puede activarse mediante parámetros en un dominio público.

App Check complementa, pero no sustituye, las reglas de Firestore.
