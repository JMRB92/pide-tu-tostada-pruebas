# Cierre de configuración de Firebase App Check

## Estado comprobado en la rama de hardening

- Proyecto Firebase configurado en el cliente: `pide-tu-tostada`.
- Aplicación web Alumnado: `1:712646065207:web:71c638405997a74c5ad3b2`.
- Aplicación web Gestión: `1:712646065207:web:34b244d2513792c15ad3b2`.
- Ambas aplicaciones inicializan `ReCaptchaV3Provider` con claves independientes.
- Las site keys están vacías deliberadamente en `alumnado/app-check-config.js` y `gestion/app-check-config.js`.
- No se ha activado enforcement ni se ha desplegado esta rama.

Las aplicaciones web son dos registros Firebase distintos aunque compartan proyecto. Registra ambas por separado en App Check. No reutilices la misma clave entre ellas.

## 1. Identificar los dominios reales antes de crear las claves

Este repositorio no contiene una configuración de Firebase Hosting ni declara el dominio público de despliegue. El README solo identifica el proyecto como entorno de pruebas con Firebase compartido. Por tanto, no se debe deducir ni inventar un dominio.

Antes de crear las claves, identifica las URL HTTPS reales donde se servirán Alumnado y Gestión. Si ambas se publican en hosts distintos, añade cada host a la clave correspondiente. Si se publican en rutas distintas del mismo host, el dominio es el mismo; reCAPTCHA restringe por dominio, no por ruta.

En la configuración de dominios de la clave reCAPTCHA:
- Introduce solo el hostname, sin protocolo, ruta ni puerto.
- Incluye los dominios personalizados y/o los dominios reales de hosting que se vayan a utilizar.
- No añadas `localhost` ni `127.0.0.1` a una clave de producción.
- Mantén activada la verificación de dominio.
- No incluyas dominios de terceros que no controles.

Comprueba también Firebase Authentication > Settings > Authorized domains. Es una lista distinta de la lista de dominios permitidos de reCAPTCHA. Añade únicamente los hosts reales que necesiten servir la aplicación o recibir enlaces de acción de Auth. No confundas esta lista con la configuración de dominios de App Check.

## 2. Crear dos claves reCAPTCHA v3

El código actual utiliza expresamente `ReCaptchaV3Provider`, no `ReCaptchaEnterpriseProvider`. Configura el proveedor que corresponde al código:

**Nota de compatibilidad y evolución:** la guía específica de Firebase para reCAPTCHA v3 sigue documentando este proveedor, pero la documentación general actual recomienda reCAPTCHA Enterprise para nuevas integraciones y aconseja migrar las integraciones v3 cuando sea posible. Este cierre conserva v3 porque es lo que implementa el código actual; no se debe sustituir la clave por una clave Enterprise ni cambiar el proveedor en consola sin una migración coordinada del SDK, la inicialización, las claves y las pruebas. La migración a Enterprise queda como mejora técnica posterior, separada de este cierre y sin activar enforcement.

1. En la consola de administración de reCAPTCHA, selecciona el proyecto Google Cloud asociado al proyecto Firebase `pide-tu-tostada`.
2. Registra una clave de tipo sitio web reCAPTCHA v3 para Alumnado, con sus dominios reales.
3. Registra otra clave de tipo sitio web reCAPTCHA v3 para Gestión, con sus dominios reales.
4. Conserva por separado la **site key pública** y la **secret key privada** de cada registro.
5. En Firebase Console > App Check > Apps, registra la app Alumnado (`1:712646065207:web:71c638405997a74c5ad3b2`) con el proveedor reCAPTCHA v3 y la secret key que le corresponde.
6. Repite el registro para Gestión (`1:712646065207:web:34b244d2513792c15ad3b2`) con su propia secret key.

La secret key se introduce únicamente en la consola de Firebase/App Check. Nunca la guardes en el repositorio, HTML, JavaScript, GitHub Actions ni en el navegador. La site key es pública y es la que utiliza el SDK del navegador.

## 3. Introducir las site keys públicas en la rama

Edita únicamente estos dos archivos:

- `alumnado/app-check-config.js`: site key pública creada para Alumnado.
- `gestion/app-check-config.js`: site key pública creada para Gestión.

En cada archivo sustituye el valor vacío por la site key pública real de su propia aplicación, manteniendo el nombre global:

```js
window.__TPT_APP_CHECK_SITE_KEY__='SITE_KEY_PUBLICA_REAL_DE_ESTA_APP';
```

El texto del ejemplo es un marcador, no una clave válida. No lo publiques sin sustituirlo. No cambies las claves Firebase `apiKey` ni `appId`: son la configuración identificativa del proyecto/app y no sustituyen a las claves reCAPTCHA.

## 4. Validación previa sin enforcement

La inicialización ya está implementada antes del uso de servicios Firebase:

- Alumnado: `alumnado/firebase.js`.
- Gestión: `gestion/multicenter.js` (Gestión importa Auth/Firestore desde este módulo).

En hosts distintos de `localhost` y `127.0.0.1`, la aplicación falla explícitamente si falta la site key; no hay bypass silencioso. En local, App Check se omite deliberadamente y Auth/Firestore se conectan a los emuladores.

Después de introducir las claves:

1. Ejecuta las suites existentes: `npm test`, `npm run test:rules` y `npm run test:e2e`.
2. Sirve ambas aplicaciones en un entorno HTTPS de pruebas que utilice exactamente los dominios registrados. No basta con abrirlas en localhost.
3. Abre Alumnado y Gestión en sesiones limpias del navegador y comprueba que ambas arrancan sin el error de configuración App Check.
4. En las herramientas de desarrollo, revisa que no haya errores de reCAPTCHA, App Check, CSP o carga de recursos. Comprueba las solicitudes de red y que se obtienen tokens App Check; no publiques ni compartas tokens.
5. Comprueba los flujos reales de Auth y Firestore de ambas aplicaciones: acceso, lectura y una operación de prueba reversible/aislada.
6. En Firebase Console > App Check, revisa por separado las métricas de ambas apps y confirma que las solicitudes legítimas aparecen como verificadas. Repite con los navegadores y dispositivos que se vayan a admitir.
7. Mantén enforcement desactivado durante esta fase. Los tests de CI usan localhost y Firebase Emulator, por lo que validan reglas, Auth y flujos funcionales, pero **no prueban la obtención de tokens reCAPTCHA reales ni la integración con el proyecto remoto**.

No consideres la integración cerrada solo porque CI esté verde. El cierre técnico requiere claves reales, validación HTTPS remota y métricas de solicitudes verificadas para ambas apps.

## 5. Enforcement: bloqueado por autorización

No actives enforcement en Firestore, Authentication ni ningún otro servicio desde esta tarea. La activación exige autorización expresa y coordinación con el entorno compartido/producción. Cuando llegue esa fase, revisa primero las métricas y confirma que no quedan clientes legítimos sin registrar o sin tokens válidos. App Check complementa las reglas de Firestore y Firebase Authentication; no las sustituye.

## 6. Resultado CI del commit documental

El commit `710d76b48c44ca4fb170ad3fa4dd03903047ea75` se validó en GitHub Actions, workflow `Validación multicentro v2`, ejecución #155 (`49806724239`): JavaScript correcto, **21/21** pruebas unitarias, **19/19** pruebas Auth/Firestore Emulator y **5/5** pruebas Playwright E2E. Este resultado valida el código y los flujos de Emulator; no acredita tokens reCAPTCHA reales, dominios autorizados ni métricas remotas de App Check. El informe Playwright se publicó como artefacto de esa ejecución.

## Desarrollo local

En `localhost` y `127.0.0.1` App Check se omite únicamente para desarrollo. Para conectar Auth y Firestore Emulator inicia:

```bash
firebase emulators:start --project demo-tostada-v2 --only auth,firestore
```

Auth usa el puerto `9099` y Firestore `8080`. La omisión local no puede activarse mediante parámetros en un dominio público.
