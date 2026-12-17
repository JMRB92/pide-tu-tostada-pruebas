# ¡Pide tu tostada! · entorno de pruebas

Esta rama contiene el código candidato y datos ficticios. El desarrollo local y la integración continua utilizan exclusivamente Firebase Authentication Emulator y Firestore Emulator con el proyecto `demo-tostada-v2`.

## Configuración Firebase

La aplicación no selecciona ningún backend remoto automáticamente. Una ejecución remota requiere declarar explícitamente `window.__TPT_FIREBASE_ENV__='test'` y proporcionar una configuración completa mediante `window.__TPT_FIREBASE_CONFIG__`.

El proyecto Firebase existente `pide-tu-tostada` está permitido únicamente si se configura de forma deliberada. Esta rama no contiene una configuración remota activa ni se ha conectado al proyecto Firebase real. No ejecutar pruebas de emulador contra el backend remoto.

Consulta [FIREBASE_TEST_ISOLATION.md](FIREBASE_TEST_ISOLATION.md) antes de cualquier configuración remota.

## Seguridad y alcance

- Se conservan Authentication, Firestore Rules, roles y aislamiento multicentro.
- Se conserva el UID actual del superadministrador; no se migran usuarios ni datos.
- App Check está descartado y no forma parte de la configuración ni de las tareas pendientes.
- No se realizan despliegues ni cambios en los repositorios o recursos de producción desde esta rama.
