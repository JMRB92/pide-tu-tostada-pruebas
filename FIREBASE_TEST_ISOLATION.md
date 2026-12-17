# Aislamiento del proyecto Firebase de pruebas

## Protección implementada en esta rama

- En localhost y 127.0.0.1, Alumnado y Gestión usan exclusivamente el proyecto demo-tostada-v2 y los emuladores Auth/Firestore locales.
- En cualquier host remoto, ambas aplicaciones exigen __TPT_FIREBASE_ENV__ = 'test', una configuración Firebase completa, una site key pública App Check y un projectId distinto de pide-tu-tostada y demo-tostada-v2.
- No existe fallback remoto al proyecto compartido.
- La configuración del navegador contiene únicamente datos públicos de Firebase y la site key pública. Nunca añadir secret keys.

## Preparación manual necesaria (no ejecutada)

1. Crear un proyecto Firebase independiente, con un identificador elegido por el propietario que no sea pide-tu-tostada.
2. Registrar dentro de ese proyecto dos aplicaciones web distintas: Alumnado y Gestión. Ambas pueden compartir el mismo proyecto de pruebas y su Auth/Firestore, pero cada una tendrá su propio appId.
3. Habilitar en Authentication los proveedores que utiliza el código: inicio anónimo para Alumnado y correo/contraseña para Gestión. Revisar además los dominios autorizados que correspondan al hosting HTTPS que se decida usar.
4. Crear Firestore en el proyecto nuevo y desplegar allí firestore.rules. No reutilizar ni copiar datos personales del proyecto compartido.
5. Completar en alumnado/app-check-config.js y gestion/app-check-config.js la configuración pública de la app web correspondiente: apiKey, authDomain, projectId, storageBucket, messagingSenderId y appId. Mantener __TPT_FIREBASE_ENV__='test'.
6. Registrar ambas apps en App Check con reCAPTCHA v3 y dominios reales. Introducir cada site key pública en su archivo correspondiente. Las secret keys se configuran solo en Firebase Console; nunca en Git, HTML, JavaScript ni CI.
7. Crear la cuenta superadministradora inicial en Authentication del proyecto nuevo y obtener su UID real. No reutilizar ni asumir el UID del proyecto anterior. Antes de validar o dar acceso al entorno, sustituir el UID de forma coordinada en todos estos puntos, usando exactamente el mismo valor:
   - `gestion/multicenter.js`: constante exportada `SUPER`, utilizada para autorizar operaciones de superadministración.
   - `gestion/firebase.js`: constante exportada `ADMIN_UID`, usada por la interfaz y la lógica de Gestión para reconocer al administrador.
   - `firestore.rules`: función `admin()`, que debe comprobar el mismo UID para las operaciones privilegiadas.
   - Fixtures, datos semilla y pruebas de `tests/` que representen al superadministrador; revisar también las pruebas de reglas del emulador para evitar que una identidad antigua siga autorizada o que la nueva quede bloqueada.
   Hacer el cambio como una única actualización coordinada, revisar que no queden referencias al UID anterior en esos usos y ejecutar la suite completa (unitarias, reglas Auth/Firestore Emulator y E2E). No modificar ni desplegar reglas en el proyecto compartido.
8. Inicializar los documentos de configuración/directorio y los centros ficticios que necesite la aplicación en el Firestore nuevo. No importar pedidos, perfiles ni datos reales.
9. Ejecutar las suites de Emulator y después pruebas remotas controladas contra el proyecto de pruebas, nunca contra el proyecto compartido. Mantener App Check enforcement desactivado durante la validación.

## Coordinación de identidad superadministradora

El UID es específico de cada proyecto Firebase. En el futuro proyecto de pruebas, `SUPER`, `ADMIN_UID` y `admin()` deben apuntar al mismo UID recién creado. La sustitución debe incluir los fixtures y pruebas que dependan de esa identidad, y validarse en conjunto antes de usar el entorno remoto. No mantener dos constantes distintas ni actualizar solo la interfaz o solo las reglas: cualquier discrepancia puede dejar operaciones legítimas bloqueadas o privilegios incoherentes. El UID no es una secret key, pero debe tratarse como dato de configuración de seguridad y no copiarse desde producción por comodidad.

La rama actual conserva el UID de referencia usado por los fixtures locales; esta documentación describe el cambio futuro cuando exista el proyecto independiente. No se ha cambiado ahora ningún UID, regla ni fixture para simular una cuenta Firebase que todavía no existe.

## Hosting

Este repositorio no declara Firebase Hosting en firebase.json. La aplicación necesita un hosting HTTPS independiente que se decida y verifique antes de registrar dominios en Authentication y App Check. Esta tarea no crea hosting ni publica nada.

## Límites de esta tarea

No se ha creado ni modificado ningún proyecto Firebase, no se han consultado recursos remotos de Firebase, no se han desplegado reglas, no se han creado usuarios y no se ha activado enforcement.
