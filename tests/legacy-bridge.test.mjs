import test from 'node:test';
import assert from 'node:assert/strict';
import {LEGACY_CENTER as STUDENT_LEGACY,scopedPath as studentPath,parseOrderQr as studentQr} from '../alumnado/tenant.js';
import {LEGACY_CENTER as ADMIN_LEGACY,scopedPath as adminPath,parseOrderQr as adminQr} from '../gestion/tenant.js';

test('legacy IES Santa Eulalia maps to the original root collections',()=>{
  assert.equal(STUDENT_LEGACY,'ies-santa-eulalia');
  assert.equal(ADMIN_LEGACY,'ies-santa-eulalia');
  assert.deepEqual(studentPath(STUDENT_LEGACY,'orders','abc'),['orders','abc']);
  assert.deepEqual(adminPath(ADMIN_LEGACY,'config','main'),['config','main']);
});
test('new centers remain isolated under their own namespace',()=>{
  assert.deepEqual(studentPath('ies-extremadura','orders','abc'),['centers','ies-extremadura','orders','abc']);
  assert.deepEqual(adminPath('ies-albarregas','daily','2026-12-17'),['centers','ies-albarregas','daily','2026-12-17']);
});
test('legacy QR identifiers remain valid only for the original center',()=>{
  const id='0123456789abcdef0123456789abcdef';
  assert.equal(studentQr('TOSTADA:'+id,STUDENT_LEGACY,{allowLegacy:true}),id);
  assert.equal(adminQr('TOSTADA:'+id,ADMIN_LEGACY,{allowLegacy:true}),id);
  assert.throws(()=>studentQr('TOSTADA:'+id,'ies-extremadura',{allowLegacy:true}));
});
test('path traversal and malformed center identifiers are rejected',()=>{
  assert.throws(()=>studentPath(STUDENT_LEGACY,'orders','../config'));
  assert.throws(()=>adminPath('../root','orders','x'));
});
