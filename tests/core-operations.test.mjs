import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {rapidDelivery,commitRapidDelivery,canArchiveDay,archiveLeaseExpired,ARCHIVE_LOCK_MS,retryContention,priceOf,total,paidTotal,remaining} from '../gestion/core.js';
import {priceOf as studentPriceOf,retryContention as studentRetryContention} from '../alumnado/core.js';

const date='2026-12-16';
const day={open:false,archived:false,archiving:false,products:{tostada:{active:true,price:150}}};
const order={id:'pedido-1',date,zone:'ESO',units:['tostada'],initialPrices:[150],prepared:[],paid:{},incident:false,allergy:'',cancelled:false,removed:false,version:1};

test('entrega rápida rechaza pedidos cancelados, de otra fecha o zona',()=>{
  assert.equal(rapidDelivery({...order,cancelled:true},day,{date}).kind,'cancelled');
  assert.equal(rapidDelivery(order,day,{date:'2026-12-17'}).kind,'date');
  assert.equal(rapidDelivery(order,day,{date,zone:'CAF'}).kind,'zone');
});

test('entrega rápida exige revisión para alergias, incidencias y pagos parciales',()=>{
  assert.equal(rapidDelivery({...order,allergy:'Frutos secos'},day,{date}).kind,'manual');
  assert.equal(rapidDelivery({...order,incident:true},day,{date}).kind,'manual');
  assert.equal(rapidDelivery({...order,units:['tostada','tostada'],initialPrices:[150,150],paid:{'0':150}},day,{date}).kind,'manual');
  assert.equal(rapidDelivery({...order,paid:{'0':150}},day,{date}).kind,'already');
});

test('entrega rápida registra entrega y cobro en una sola transición',()=>{
  const result=rapidDelivery(order,day,{date,station:'puesto-1'});
  assert.equal(result.kind,'paid');
  assert.equal(result.amount,150);
  assert.deepEqual(result.next.prepared,[0]);
  assert.deepEqual(result.next.paid,{'0':150});
  assert.equal(result.next.deliveryStation,'puesto-1');
});

test('transacción de entrega impide una segunda entrega del mismo pedido',async()=>{
  let stored=structuredClone(order);
  const reference=(...parts)=>parts.join('/');
  const transact=fn=>fn({
    get:async ref=>ref.startsWith('days/')?({exists:()=>true,data:()=>structuredClone(day)}):({exists:()=>!!stored,data:()=>structuredClone(stored)}),
    set:(_ref,value)=>{stored=structuredClone(value)}
  });
  const args={transact,reference,timestamp:()=>new Date('2026-12-16T10:00:00Z'),id:order.id,date,zone:'all',station:'puesto-1',actor:'manager-1'};
  const first=await commitRapidDelivery(args);
  const second=await commitRapidDelivery(args);
  assert.equal(first.kind,'paid');
  assert.equal(second.kind,'already');
  assert.deepEqual(stored.paid,{'0':150});
  assert.equal(stored.paymentHistory.length,1);
  assert.ok(stored.paymentHistory[0].at instanceof Date);
  assert.ok(stored.lastPaymentAt instanceof Date);
  assert.deepEqual({type:stored.paymentHistory[0].type,unit:stored.paymentHistory[0].unit,amount:stored.paymentHistory[0].amount,by:stored.paymentHistory[0].by,station:stored.paymentHistory[0].station},{type:'payment',unit:0,amount:150,by:'manager-1',station:'puesto-1'});
});

test('el archivado solo admite jornadas cerradas sin pedidos pendientes',()=>{
  const completed={...order,prepared:[0],paid:{'0':150}};
  assert.equal(canArchiveDay(day,[completed]),true);
  assert.equal(canArchiveDay({...day,open:true},[completed]),false);
  assert.equal(canArchiveDay({...day,archiving:true},[completed]),false);
  assert.equal(canArchiveDay({...day,archived:true},[completed]),false);
  assert.equal(canArchiveDay(day,[order]),false);
  assert.equal(canArchiveDay(day,[{...completed,allergy:'Lactosa'}]),false);
  assert.equal(canArchiveDay(day,[{...completed,incident:true}]),false);
  assert.equal(canArchiveDay(day,[{...order,cancelled:true}]),true);
  assert.equal(canArchiveDay(day,[{...completed,units:[]}]),false);
});

test('la elegibilidad de archivado no modifica los pedidos históricos',()=>{
  const completed={...order,prepared:[0],paid:{'0':150}};
  const before=structuredClone(completed);
  assert.equal(canArchiveDay(day,[completed]),true);
  assert.deepEqual(completed,before);
});

test('el mantenimiento archiva sin borrar pedidos ni cancelar pendientes',()=>{
  const source=readFileSync('gestion/admin.js','utf8');
  const start=source.indexOf('async function archiveDate(d){');
  const end=source.indexOf('async function maintenance(manual=true)',start);
  const archive=source.slice(start,end);
  const mstart=end;
  const mend=source.indexOf('async function maintenancePage',mstart);
  const maintenance=source.slice(mstart,mend);
  assert.match(archive,/canArchiveDay/);
  assert.match(archive,/archived:true/);
  assert.match(archive,/archivingToken:token/);
  assert.match(archive,/archivingAt:serverTimestamp\(\)/);
  assert.match(archive,/current\.data\(\)\.archivingToken===token/);
  assert.match(maintenance,/archiveLeaseExpired/);
  assert.doesNotMatch(archive,/deleteDoc|\.delete\(/);
  assert.match(archive,/catch\(e\)/);
  assert.match(archive,/archiving:false,archivingAt:null,archivingToken:null/);
  assert.doesNotMatch(maintenance,/saveOrder\(|deleteDoc/);
  assert.match(archive,/validSummary/);
  assert.match(archive,/archivingToken===token/);
});

test('las acciones manuales no eluden incidencias ni la revisión de alérgenos',()=>{
  const source=readFileSync('gestion/admin.js','utf8');
  const start=source.indexOf('function changeUnit(');
  const end=source.indexOf('async function undoAction',start);
  const delivery=source.slice(start,end);
  assert.match(delivery,/current\?\.incident/);
  assert.match(delivery,/current\?\.allergy/);
  assert.match(delivery,/Resuelve la incidencia/);
  assert.match(source,/incidentResolvedReason/);
  assert.match(source,/Describe cómo se ha resuelto la incidencia/);
});

test('los precios históricos no cambian cuando cambia el catálogo y los cobros usan céntimos enteros',()=>{
  const historical={...order,units:['tostada','tostada'],initialPrices:[150,175],paid:{'0':150}};
  const changed={...day,products:{tostada:{active:true,price:250}}};
  assert.equal(priceOf(historical,0,changed),150);
  assert.equal(studentPriceOf(historical,0,changed),150);
  assert.equal(priceOf(historical,1,changed),175);
  assert.equal(total(historical,changed),325);
  assert.equal(paidTotal(historical),150);
  assert.equal(remaining(historical,changed),175);
});

test('la gestión registra cobros, anulaciones y restituciones sin borrar el historial',()=>{
  const source=readFileSync('gestion/admin.js','utf8');
  assert.match(source,/function paymentMovement\(/);
  assert.match(source,/at:Timestamp\.now\(\),by:auth\.currentUser/);
  assert.match(source,/lastPaymentAt=serverTimestamp\(\)/);
  assert.match(source,/paymentMovement\('payment'/);
  assert.match(source,/paymentMovement\('reversal'/);
  assert.match(source,/paymentMovement\('reinstatement'/);
  assert.match(source,/Historial económico/);
});

test('un archivado interrumpido recupera el bloqueo vencido y respeta el bloqueo vigente',()=>{
  const now=Date.now();
  assert.equal(archiveLeaseExpired({archiving:false,archivingAt:now-ARCHIVE_LOCK_MS*2},now),false);
  assert.equal(archiveLeaseExpired({archiving:true,archivingAt:now-1000},now),false);
  assert.equal(archiveLeaseExpired({archiving:true,archivingAt:now-ARCHIVE_LOCK_MS-1},now),true);
  assert.equal(archiveLeaseExpired({archiving:true},now),true);
  assert.equal(archiveLeaseExpired({archiving:true,archivingAt:{toMillis:()=>now-ARCHIVE_LOCK_MS-1}},now),true);
});

test('retryContention reintenta solo errores transitorios documentados de Firestore',async()=>{
  for(const [alias,fn] of [['gestión',retryContention],['alumnado',studentRetryContention]]){
    let calls=0;
    const result=await fn(async()=>{
      calls++;
      if(calls===1)throw Object.assign(new Error('transient Firestore failure'),{code:'aborted'});
      if(calls===2)throw Object.assign(new Error('transient Firestore failure'),{code:'unavailable'});
      if(calls===3)throw Object.assign(new Error('transient Firestore failure'),{code:'deadline-exceeded'});
      return 'committed';
    },{attempts:4,delayMs:0});
    assert.equal(result,'committed',alias);
    assert.equal(calls,4,alias);
  }
});

test('retryContention nunca reintenta denegaciones de permisos ni errores de validación',async()=>{
  for(const fn of [retryContention,studentRetryContention]){
    for(const code of ['permission-denied','failed-precondition','invalid-argument']){
      let calls=0;
      await assert.rejects(fn(async()=>{calls++;throw Object.assign(new Error(code),{code});},{attempts:4,delayMs:0}),new RegExp(code));
      assert.equal(calls,1,code);
    }
  }
});
