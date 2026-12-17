import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveFirebaseConfig} from '../shared/firebase-config.js';

const localConfig={projectId:'demo-tostada-v2'};
const validRemote={
  apiKey:'public-test-api-key',
  authDomain:'pide-tu-tostada.firebaseapp.com',
  projectId:'pide-tu-tostada',
  storageBucket:'pide-tu-tostada.appspot.com',
  messagingSenderId:'123456789',
  appId:'1:123456789:web:abcdef'
};
const remoteArgs={localDevelopment:false,localConfig,remoteConfig:validRemote,environment:'test'};

test('local development always selects the emulator project',()=>{
  assert.equal(resolveFirebaseConfig({localDevelopment:true,localConfig,remoteConfig:validRemote}).projectId,'demo-tostada-v2');
});
test('remote environment refuses an unspecified environment',()=>{
  assert.throws(()=>resolveFirebaseConfig({...remoteArgs,environment:''}),/declara explícitamente/);
});
test('remote environment refuses missing Firebase config fields',()=>{
  assert.throws(()=>resolveFirebaseConfig({...remoteArgs,remoteConfig:{...validRemote,appId:''}}),/appId/);
});
test('the existing Firebase project is allowed when explicitly configured for the test app',()=>{
  assert.equal(resolveFirebaseConfig(remoteArgs).projectId,'pide-tu-tostada');
});
test('remote environment refuses the emulator demo project',()=>{
  assert.throws(()=>resolveFirebaseConfig({...remoteArgs,remoteConfig:{...validRemote,projectId:'demo-tostada-v2'}}),/proyecto demo/);
});
test('App Check is optional and is not part of Firebase target resolution',()=>{
  assert.deepEqual(resolveFirebaseConfig(remoteArgs),validRemote);
  assert.deepEqual(resolveFirebaseConfig({...remoteArgs,appCheckSiteKey:''}),validRemote);
});
