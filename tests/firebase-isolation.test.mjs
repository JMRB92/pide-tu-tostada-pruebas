import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveFirebaseConfig} from '../shared/firebase-config.js';

const localConfig={projectId:'demo-tostada-v2'};
const validRemote={
  apiKey:'public-test-api-key',
  authDomain:'test-tostada-v2.firebaseapp.com',
  projectId:'test-tostada-v2',
  storageBucket:'test-tostada-v2.appspot.com',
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
test('test environment accepts only an explicit non-production Firebase project',()=>{
  assert.equal(resolveFirebaseConfig(remoteArgs).projectId,'test-tostada-v2');
  assert.throws(()=>resolveFirebaseConfig({...remoteArgs,remoteConfig:{...validRemote,projectId:'pide-tu-tostada'}}),/proyecto productivo/);
});
test('remote environment refuses the emulator demo project',()=>{
  assert.throws(()=>resolveFirebaseConfig({...remoteArgs,remoteConfig:{...validRemote,projectId:'demo-tostada-v2'}}),/proyecto demo/);
});
test('production environment accepts only the configured production project',()=>{
  assert.equal(resolveFirebaseConfig({...remoteArgs,environment:'production',remoteConfig:{...validRemote,projectId:'pide-tu-tostada'}}).projectId,'pide-tu-tostada');
  assert.throws(()=>resolveFirebaseConfig({...remoteArgs,environment:'production',remoteConfig:{...validRemote,projectId:'otro-proyecto'}}),/solo puede conectar/);
});
