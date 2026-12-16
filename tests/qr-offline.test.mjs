import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {orderQr,parseOrderQr} from '../gestion/tenant.js';

test('el lector QR se carga desde un archivo local y sin CDN',async()=>{
  const browser={};
  runInNewContext(readFileSync('gestion/jsqr-local.js','utf8'),{self:browser});
  assert.equal(typeof browser.jsQR,'function');
  assert.equal(browser.jsQR(new Uint8ClampedArray(4*4*4),4,4),null);
  const html=readFileSync('gestion/index.html','utf8');
  assert.match(html,/<script defer src="jsqr-local\.js"><\/script>/);
  assert.doesNotMatch(html,/jsdelivr\.net\/npm\/jsqr/i);
  const sw=readFileSync('gestion/sw.js','utf8');
  assert.match(sw,/"\.\/jsqr-local\.js"/);
  assert.ok(readFileSync('gestion/admin.js','utf8').includes('id="qrImage" type="file" accept="image/*"'));
});

test('el generador QR local y el lector comparten el contrato de centro y pedido',()=>{
  const center='tostada-pruebas-v129',id='0123456789abcdef0123456789abcdef';
  const value=orderQr(center,id);
  assert.equal(parseOrderQr(value,center),id);
  assert.throws(()=>parseOrderQr(value,'ies-extremadura'));
  assert.throws(()=>parseOrderQr('not-a-qr',center));
});

test('la distribución local conserva el aviso Apache 2.0',()=>{
  const source=readFileSync('gestion/jsqr-local.js','utf8');
  const license=readFileSync('gestion/JSQR-LICENSE.txt','utf8');
  assert.match(source,/jsQR/);
  assert.match(license,/Apache License[\s\S]*Version 2\.0/);
});
