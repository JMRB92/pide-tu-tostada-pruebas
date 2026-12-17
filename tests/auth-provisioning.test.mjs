import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const provisioning=readFileSync('gestion/multicenter.js','utf8');
const portal=readFileSync('gestion/portal.js','utf8');
const student=readFileSync('alumnado/firebase.js','utf8');
const firebaseEnvironment=readFileSync('shared/firebase-config.js','utf8');
const rules=readFileSync('firestore.rules','utf8');

test('el alta de responsables no expone la contraseña temporal y obliga a establecerla por correo',()=>{
  const body=provisioning.slice(provisioning.indexOf('export async function provision'),provisioning.indexOf('async function assign'));
  const assign=provisioning.slice(provisioning.indexOf('async function assign'),provisioning.indexOf('export async function changeAlias'));
  assert.match(body,/sendPasswordResetEmail/);
  assert.match(body,/activationEmailSent:true/);
  assert.doesNotMatch(body,/password\s*:/i);
  assert.match(assign,/mustChange:false/);
  assert.doesNotMatch(portal,/p\.mustChange/);
  assert.match(rules,/next\.diff\(before\)\.affectedKeys\(\)\.hasOnly\(\['username'\]\)/);
  assert.doesNotMatch(rules,/before\.mustChange==true && next\.mustChange==false/);
});

test('App Check es opcional y el SDK ni siquiera se carga si no hay site key',()=>{
  for(const source of [provisioning,student]){
    assert.match(source,/await import\('https:\/\/www\.gstatic\.com\/firebasejs\/11\.10\.0\/firebase-app-check\.js'\)/);
    assert.match(source,/if\(appCheckApi\)appCheckApi\.initializeAppCheck\(app/);
    assert.match(source,/resolveFirebaseConfig/);
  }
  assert.match(provisioning,/window\.__TPT_APP_CHECK_SITE_KEY__/);
  assert.match(student,/window\.__TPT_APP_CHECK_SITE_KEY__/);
  assert.match(provisioning,/if\(appCheckApi\)appCheckApi\.initializeAppCheck\(secondary/);
  assert.doesNotMatch(firebaseEnvironment,/appCheckSiteKey/);
});

test('la rama conserva emuladores locales y permite el proyecto Firebase existente con configuración remota explícita',()=>{
  assert.match(provisioning,/projectId:'demo-tostada-v2'/);
  assert.match(student,/projectId:'demo-tostada-v2'/);
  assert.match(provisioning,/remoteConfig:window\.__TPT_FIREBASE_CONFIG__/);
  assert.match(student,/remoteConfig:window\.__TPT_FIREBASE_CONFIG__/);
  assert.match(firebaseEnvironment,/pide-tu-tostada/);
  assert.match(firebaseEnvironment,/demo-tostada-v2/);
  assert.match(JSON.parse(readFileSync('package.json','utf8')).scripts['test:rules'],/--project demo-tostada-v2/);
});
