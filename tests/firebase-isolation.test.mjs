import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveFirebaseConfig} from '../shared/firebase-config.js';

const localConfig={projectId:'demo-tostada-v2'};
const validRemote={
  apiKey:'public-test-api-key',
  authDomain:'tpt-pruebas.firebaseapp.com',
  projectId:'tpt-pruebas',
  storageBucket:'tpt-pruebas.firebasestorage.app',
  messagingSenderId:'123456789',
  appId:'1:123456789:web:abcdef'
};
const remoteArgs={localDevelopment:false,localConfig,remoteConfig:validRemote,environment:'test',appCheckSiteKey:'public-site-key'};

test('local development always selects the emulator project',()=>{
  assert.equal(resolveFirebaseConfig({localDevelopment:true,localConfig,remoteConfig:validRemote}).projectId,'demo-tostada-v2');
});
test('remote environment refuses an unspecified environment',()=>{
  assert.throws(()=>resolveFirebaseConfig({...remoteArgs,environment:''}),/declara explícitamente/);
});
test('remote environment refuses missing Firebase config fields',()=>{
  assert.throws(()=>resolveFirebaseConfig({...remoteArgs,remoteConfig:{...validRemote,appId:''}}),/appId/);
});
test('remote environment refuses the shared project',()=>{
  assert.throws(()=>resolveFirebaseConfig({...remoteArgs,remoteConfig:{...validRemote,projectId:'pide-tu-tostada'}}),/proyecto Firebase compartido/);
});
test('remote environment refuses the emulator demo project',()=>{
  assert.throws(()=>resolveFirebaseConfig({...remoteArgs,remoteConfig:{...validRemote,projectId:'demo-tostada-v2'}}),/proyecto Firebase compartido/);
});
test('remote environment requires a public App Check site key',()=>{
  assert.throws(()=>resolveFirebaseConfig({...remoteArgs,appCheckSiteKey:''}),/site key pública/);
});
test('remote environment accepts only a complete dedicated test project',()=>{
  assert.deepEqual(resolveFirebaseConfig(remoteArgs),validRemote);
});
