import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const provisioning=readFileSync('gestion/multicenter.js','utf8');
const portal=readFileSync('gestion/portal.js','utf8');
const student=readFileSync('alumnado/firebase.js','utf8');
const firebaseEnvironment=readFileSync('shared/firebase-config.js','utf8');

test('el alta de responsables no devuelve ni presenta contraseñas',()=>{
  const body=provisioning.slice(provisioning.indexOf('export async function provision'),provisioning.indexOf('async function assign'));
  assert.match(body,/sendPasswordResetEmail/);
  assert.match(body,/activationEmailSent:true/);
  assert.doesNotMatch(body,/password\s*:/i);
  assert.doesNotMatch(portal,/a\.password|Copiar credenciales|Credenciales iniciales/);
});

test('App Check falla de forma explícita fuera del desarrollo local si falta la site key',()=>{
  for(const source of [provisioning,student]){
    assert.match(source,/initializeAppCheck\(app/);
    assert.match(source,/resolveFirebaseConfig/);
    assert.match(source,/APP_CHECK_SITE_KEY/);
  }
  assert.match(provisioning,/window\.__TPT_APP_CHECK_SITE_KEY__/);
  assert.match(student,/window\.__TPT_APP_CHECK_SITE_KEY__/);
  assert.match(provisioning,/connectAuthEmulator\(a,'http:\/\/127\.0\.0\.1:9099'/);
  assert.match(provisioning,/if\(!localDevelopment&&APP_CHECK_SITE_KEY\)initializeAppCheck\(secondary/);
  assert.match(firebaseEnvironment,/if \(typeof appCheckSiteKey !== 'string'/);
});

test('los emuladores usan demo local y el remoto exige un proyecto independiente',()=>{
  assert.match(provisioning,/projectId:'demo-tostada-v2'/);
  assert.match(student,/projectId:'demo-tostada-v2'/);
  assert.match(provisioning,/remoteConfig:window\.__TPT_FIREBASE_CONFIG__/);
  assert.match(student,/remoteConfig:window\.__TPT_FIREBASE_CONFIG__/);
  assert.match(firebaseEnvironment,/pide-tu-tostada/);
  assert.match(firebaseEnvironment,/demo-tostada-v2/);
  assert.match(JSON.parse(readFileSync('package.json','utf8')).scripts['test:rules'],/--project demo-tostada-v2/);
});
