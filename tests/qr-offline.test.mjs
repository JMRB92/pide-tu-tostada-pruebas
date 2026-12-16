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
  let canvas;
  const document={createElement:()=>({
    width:0,height:0,data:null,
    getContext(){const target=this;return {fillStyle:'#000',fillRect(x,y,w,h){if(!target.data)target.data=new Uint8ClampedArray(target.width*target.height*4);const value=this.fillStyle==='#fff'?255:0;for(let py=y;py<y+h;py++)for(let px=x;px<x+w;px++){const p=(py*target.width+px)*4;target.data[p]=target.data[p+1]=target.data[p+2]=value;target.data[p+3]=255;}}};}
  })};
  runInNewContext(readFileSync('gestion/qr-local.js','utf8'),{window:browser,document});
  const payload=orderQr('tostada-pruebas-v129','0123456789abcdef0123456789abcdef');
  const container={replaceChildren(value){canvas=value}};
  new browser.QRCode(container,{text:payload,width:600,height:600});
  assert.equal(browser.jsQR(canvas.data,canvas.width,canvas.height)?.data,payload);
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
