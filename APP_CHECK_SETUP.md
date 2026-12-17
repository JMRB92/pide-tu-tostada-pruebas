# App Check opcional en Pide tu Tostada

## Decisión vigente

Pide tu Tostada conserva su proyecto Firebase existente: `pide-tu-tostada`. No se crea otro proyecto, no se migran usuarios ni datos y no se rota el UID del superadministrador.

App Check es una capa adicional opcional. No es requisito para iniciar Alumnado o Gestión ni para utilizar Authentication y Firestore Rules. Si no existe una site key pública, la aplicación arranca sin cargar el SDK de App Check.

## Implementación actual

- El proveedor reCAPTCHA v3 se mantiene como integración opcional ya contemplada en el código.
- Alumnado y Gestión solo cargan e inicializan el SDK de App Check cuando existe una site key pública configurada.
- No se utiliza reCAPTCHA Enterprise.
- No se activa Enforcement en Firebase.
- No se incluyen claves secretas en el repositorio. La site key, si se configura en el futuro, es pública.

## Cuándo activarlo

Solo tendría sentido activar esta capa si aparecen abusos automatizados o consumo anómalo que las reglas de Firestore, Authentication y las medidas de cuota no estén mitigando. Antes de hacerlo habría que revisar las métricas y probar primero sin Enforcement.

## Protección principal que se mantiene

- Firebase Authentication: acceso anónimo para Alumnado y correo/contraseña para Gestión.
- Firestore Rules: roles, UID del superadministrador, aislamiento por centro, cuentas activas, pedidos, contadores y recuperaciones.
- Firebase Emulator: pruebas locales y CI aisladas del proyecto remoto.

## Límites de esta rama

Esta guía no autoriza cambios en Firebase Console, registros App Check, despliegues, cambios de reglas remotas ni Enforcement. Cualquier activación futura requiere una decisión separada.
