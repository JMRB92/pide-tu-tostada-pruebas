import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const provisioning=readFileSync('gestion/multicenter.js','utf8');
const portal=readFileSync('gestion/portal.js','utf8');
const student=readFileSync('alumnado/firebase.js','utf8');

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
    assert.match(source,/if\(!localDevelopment\)\{if\(!APP_CHECK_SITE_KEY\)throw new Error\('App Check no está configurado/);
  }
  assert.match(provisioning,/window\.__TPT_APP_CHECK_SITE_KEY__/);
  assert.match(student,/window\.__TPT_APP_CHECK_SITE_KEY__/);
  assert.match(provisioning,/connectAuthEmulator\(a,'http:\/\/127\.0\.0\.1:9099'/);
  assert.match(provisioning,/if\(!localDevelopment&&APP_CHECK_SITE_KEY\)initializeAppCheck\(secondary/);
});

test('los emuladores usan un proyecto demo distinto del proyecto Firebase compartido',()=>{
  const management=provisioning;
  assert.match(management,/projectId:localDevelopment\?'demo-tostada-v2':'pide-tu-tostada'/);
  assert.match(student,/projectId:localDevelopment\?'demo-tostada-v2':'pide-tu-tostada'/);
  assert.match(JSON.parse(readFileSync('package.json','utf8')).scripts['test:rules'],/--project demo-tostada-v2/);
});
