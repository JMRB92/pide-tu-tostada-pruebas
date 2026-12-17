# Preparación de Firebase independiente de pruebas

## Estado y límites

Esta guía corresponde exclusivamente a la rama `hardening/definitiva-auth-appcheck` del repositorio `JMRB92/pide-tu-tostada-pruebas`.

**No existe todavía un proyecto Firebase independiente configurado para esta rama.** Los archivos `alumnado/app-check-config.js` y `gestion/app-check-config.js` contienen marcadores vacíos deliberadamente. No se han registrado las apps de pruebas, creado usuarios remotos, inicializado Firestore remoto, introducido claves App Check ni desplegado reglas.

La configuración remota del navegador solo se habilitará cuando exista un proyecto de pruebas nuevo. El helper `shared/firebase-config.js` mantiene bloqueados los project IDs `pide-tu-tostada` y `demo-tostada-v2`; no hay fallback remoto. En localhost y 127.0.0.1 se utilizan exclusivamente Auth y Firestore Emulator con el proyecto `demo-tostada-v2`.

No copiar datos personales, pedidos, perfiles, secretos ni credenciales del Firebase compartido. No ejecutar comandos de despliegue durante esta preparación.

## 1. Crear el proyecto Firebase independiente

1. Crear un proyecto Firebase nuevo desde la consola, separado del proyecto compartido y del proyecto demo.
2. Elegir un project ID único que no sea `pide-tu-tostada` ni `demo-tostada-v2`. El ID será permanente; anotarlo exactamente.
3. Mantener el proyecto en el plan Spark si las funciones requeridas siguen cubiertas por sus cuotas y límites. No habilitar servicios de pago ni actualizar a Blaze como parte de esta fase.
4. Antes de crear Firestore, decidir la ubicación de datos. Para usuarios y operación en España, la opción regional `europe-southwest1` (Madrid) es la recomendación inicial. La ubicación de la base de datos no se puede cambiar después de crearla; confirmar esta decisión antes de pulsar Crear.
5. Conservar el ID del proyecto y la ubicación elegida como datos de configuración, no como secretos.

Referencia oficial: [Ubicaciones de Cloud Firestore](https://firebase.google.com/docs/firestore/locations).

## 2. Registrar las dos aplicaciones web

Dentro del proyecto nuevo, registrar dos aplicaciones Web independientes:

- **Alumnado**: una app web, con su propio `appId`.
- **Gestión**: otra app web, con su propio `appId`.

Ambas apps pueden utilizar el mismo proyecto Firebase de pruebas, Authentication y Firestore; no deben compartir el identificador de aplicación ni la clave App Check. Guardar la configuración web pública de cada registro para completar su archivo correspondiente. No reutilizar los app IDs ni las configuraciones que aparezcan en documentación antigua del proyecto compartido.

Archivos que se completarán más adelante, únicamente con datos del proyecto nuevo:

- `alumnado/app-check-config.js`
- `gestion/app-check-config.js`

Cada archivo debe conservar `window.__TPT_FIREBASE_ENV__='test'` y recibir su configuración pública Firebase: `apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId` y `appId`. El `projectId` debe coincidir exactamente con el nuevo proyecto.

## 3. Authentication

En Firebase Console > Authentication > Sign-in method, habilitar únicamente los proveedores que utiliza el código:

- **Anonymous** para Alumnado. El cliente utiliza `signInAnonymously()`.
- **Email/Password** para Gestión. El acceso de responsables utiliza `signInWithEmailAndPassword()`; el alta genera una contraseña temporal aleatoria y envía un correo de restablecimiento, sin devolver la contraseña al navegador.

Después, en Authentication > Settings > Authorized domains, añadir solo los hostnames HTTPS reales desde los que se servirán las aplicaciones y los dominios que necesiten los flujos de correo/acción de Authentication. No inventar dominios ni añadir hosts de terceros no controlados. La lista de dominios autorizados de Authentication es independiente de los dominios permitidos por reCAPTCHA/App Check.

No crear todavía la cuenta superadministradora hasta que el proyecto nuevo esté confirmado y se haya acordado el procedimiento de rotación de UID descrito en el apartado 6.

Referencia oficial: [Autenticación anónima](https://firebase.google.com/docs/auth/web/anonymous-auth).

## 4. Cloud Firestore y reglas

1. Crear la base de datos **Cloud Firestore** en modo nativo, en la ubicación confirmada en el apartado 1.
2. No importar colecciones ni datos del proyecto compartido.
3. La única fuente de reglas será el archivo `firestore.rules` de esta rama. Revisarlo y probarlo con Emulator antes de cualquier despliegue futuro.
4. La configuración actual de `firebase.json` declara las reglas y los emuladores Auth/Firestore, pero no declara Firebase Hosting ni índices de Firestore.
5. Inicializar los documentos de configuración, directorio y centros ficticios solo cuando se haya preparado la identidad superadministradora y exista un procedimiento de inicialización controlado.

El despliegue futuro de reglas, si se autoriza, deberá apuntar explícitamente al project ID nuevo. No ejecutar ahora `firebase deploy`, `firebase use` contra producción ni operaciones de consola que modifiquen el proyecto compartido.

## 5. App Check: dos registros independientes

El código actual implementa `ReCaptchaV3Provider` en ambas apps web. Por tanto, para mantener el código sin migración, la configuración debe ser coherente con reCAPTCHA v3:

1. Identificar primero las URL HTTPS reales de Alumnado y Gestión. Este repositorio no declara Firebase Hosting ni determina el dominio de publicación.
2. Crear una clave reCAPTCHA v3 distinta para Alumnado y Gestión, con verificación de dominio habilitada y solo los dominios que realmente se controlan.
3. En Firebase Console > App Check, registrar cada app web con su proveedor correspondiente y su clave privada asociada.
4. Introducir exclusivamente la **site key pública** de Alumnado en `alumnado/app-check-config.js` y la **site key pública** de Gestión en `gestion/app-check-config.js`.
5. Mantener las secret keys únicamente en la consola del proveedor/Firebase. Nunca guardarlas en Git, HTML, JavaScript, GitHub Actions, tickets ni navegador. No solicitar ni compartirlas en esta tarea.

**Decisión técnica pendiente:** la documentación actual de Firebase recomienda reCAPTCHA Enterprise para integraciones nuevas y recomienda migrar v3 cuando sea posible. Este repositorio implementa v3; no se debe pegar una clave Enterprise en el proveedor v3 ni cambiar el proveedor desde la consola sin migrar conjuntamente el SDK, la inicialización, las claves y las pruebas. Para esta fase se mantiene v3 como compatibilidad con el código existente; la migración a Enterprise queda como decisión separada antes de una puesta en servicio definitiva.

Referencias oficiales:
- [App Check con reCAPTCHA v3 en aplicaciones web](https://firebase.google.com/docs/app-check/web/recaptcha-provider).
- [Crear claves reCAPTCHA basadas en puntuación](https://firebase.google.com/docs/app-check/recaptcha-keys).

## 6. Identidad superadministradora: rotación obligatoria

El UID de Authentication es específico de cada proyecto Firebase. Cuando exista el proyecto nuevo:

1. Crear manualmente en Authentication del proyecto de pruebas la cuenta superadministradora inicial, con Email/Password y una contraseña fuerte gestionada fuera del repositorio.
2. Obtener el UID generado por Firebase en ese proyecto.
3. Sustituir coordinadamente el UID de referencia de esta rama por el UID nuevo, con exactamente el mismo valor en:
   - `gestion/multicenter.js`: constante `SUPER`.
   - `gestion/firebase.js`: constante `ADMIN_UID`.
   - `firestore.rules`: función `admin()`.
   - Fixtures, semillas y pruebas de `tests/` que representen al superadministrador, incluidas las pruebas de reglas del Emulator.
4. Buscar el UID antiguo en todo el repositorio y comprobar que no queda habilitado en reglas, fixtures o lógica.
5. Ejecutar `npm test`, `npm run test:rules` y `npm run test:e2e`; revisar también que el nuevo UID obtiene los permisos previstos y que usuarios ordinarios no los obtienen.

No copiar el UID desde el proyecto compartido. No modificar ahora el UID de referencia ni simular una cuenta que aún no existe.

## 7. Validación remota, todavía bloqueada

Solo después de disponer de proyecto, apps, dominios y site keys públicas:

- Completar ambos archivos de configuración en esta rama.
- Verificar que el entorno remoto declara explícitamente `__TPT_FIREBASE_ENV__='test'` y que no puede apuntar al proyecto compartido ni al demo.
- Servir ambas aplicaciones desde sus dominios HTTPS reales.
- Comprobar en sesiones limpias que Alumnado y Gestión inicializan App Check, obtienen tokens y realizan operaciones controladas de Auth/Firestore.
- Revisar por separado las métricas App Check de ambas apps y confirmar que las solicitudes legítimas aparecen verificadas.
- Mantener enforcement desactivado durante la validación. No activar enforcement en Authentication, Firestore ni otros servicios sin autorización expresa y revisión de métricas.
- Probar en dispositivos y navegadores reales; Playwright/Chromium y Firebase Emulator no validan los tokens reCAPTCHA reales ni la conectividad al proyecto remoto.

## 8. Criterios de cierre de esta fase

La configuración se considerará preparada cuando estén confirmados y documentados, sin secretos:

- [ ] ID del proyecto Firebase nuevo y plan de facturación.
- [ ] Ubicación irreversible de Firestore.
- [ ] App web Alumnado y su configuración pública.
- [ ] App web Gestión y su configuración pública.
- [ ] Proveedor Anonymous habilitado.
- [ ] Proveedor Email/Password habilitado.
- [ ] Dominios HTTPS reales y autorizados en Authentication.
- [ ] Firestore creado sin importar datos reales.
- [ ] UID superadministrador nuevo rotado en código, reglas y fixtures.
- [ ] Dos registros App Check independientes y site keys públicas configuradas.
- [ ] Pruebas remotas HTTPS y métricas de tokens verificadas para ambas apps.

**Límites de esta tarea:** no se crea ni modifica ningún recurso Firebase, no se introducen claves, no se crean usuarios, no se despliegan reglas, no se activa enforcement, no se fusiona el PR y no se toca producción ni `main`.
