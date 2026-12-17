// Configuración pública opcional para ejecución remota de pruebas.
// El proyecto existente pide-tu-tostada se puede configurar explícitamente aquí.
// En CI y desarrollo local se utilizan exclusivamente los emuladores; no incluir secretos.
window.__TPT_FIREBASE_ENV__='test';
window.__TPT_FIREBASE_CONFIG__={
  apiKey:'',
  authDomain:'',
  projectId:'',
  storageBucket:'',
  messagingSenderId:'',
  appId:''
};
// Site key pública reCAPTCHA v3 opcional; vacía significa App Check desactivado.
window.__TPT_APP_CHECK_SITE_KEY__='';
