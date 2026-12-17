# Aislamiento de pruebas de Pide tu Tostada

## Entorno local y CI

- En localhost y 127.0.0.1, Alumnado y Gestión utilizan exclusivamente Firebase Auth Emulator y Firestore Emulator con el proyecto `demo-tostada-v2`.
- Las pruebas automatizadas de CI se ejecutan contra esos emuladores; no apuntan al Firebase remoto.
- El proyecto demo está bloqueado para ejecución remota.

## Configuración remota explícita

- La aplicación remota requiere `window.__TPT_FIREBASE_ENV__='test'` y una configuración Firebase completa en `window.__TPT_FIREBASE_CONFIG__`.
- El proyecto existente `pide-tu-tostada` está permitido cuando se configura explícitamente. No hay fallback automático ni se escriben configuraciones remotas por defecto.
- No se ha incorporado ninguna configuración pública real ni se ha conectado este repositorio a Firebase remoto en este cambio.
- No ejecutar las suites de Emulator contra el proyecto remoto ni desplegar reglas desde esta rama.

## App Check: descartado

App Check no se utiliza en este proyecto ni forma parte de la configuración pendiente. La aplicación no carga ni inicializa su SDK y no requiere site keys, proveedores, reCAPTCHA Enterprise ni Enforcement. No añadir esta integración en futuras tareas salvo una nueva decisión expresa.

## Identidad y datos

Se conservan el UID actual del superadministrador y las reglas de Firestore. No se crea un proyecto nuevo, no se rotan UID, no se importan ni migran datos y no se modifican recursos de Firebase.

## Límites

Esta rama solo contiene código y pruebas. No se ha desplegado GitHub Pages ni Firebase, no se ha modificado el proyecto remoto y no se ha tocado el repositorio de producción.
