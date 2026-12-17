import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {doc,collection,getDoc,getDocs,query,where,setDoc,runTransaction,serverTimestamp,Timestamp,increment} from 'firebase/firestore';
import {commitRapidDelivery,retryContention} from '../gestion/core.js';

const SUPER='YvonyUCyvEbBs18WWf8MiAUwWYu2';
const CENTER='tostada-load-sim-2099';
const DATE='2099-12-17';
const DATE2='2099-12-18';
const DATE3='2099-12-19';
const DATE4='2099-12-20';
const HASH='a'.repeat(64);
let env;
const ref=(db,...p)=>doc(db,...p);
const scoped=(db,...p)=>doc(db,'centers',CENTER,...p);
const studentDb=uid=>env.authenticatedContext(uid,{firebase:{sign_in_provider:'anonymous'}}).firestore();
const staffDb=uid=>env.authenticatedContext(uid,{email:uid+'@test.example',firebase:{sign_in_provider:'password'}}).firestore();

before(async()=>{
  env=await initializeTestEnvironment({projectId:'demo-tostada-v2',firestore:{rules:readFileSync('firestore.rules','utf8')}});
  await env.withSecurityRulesDisabled(async context=>{
    const db=context.firestore();
    await setDoc(ref(db,'centerDirectory',CENTER),{name:'Pruebas de carga',active:true,demo:true});
    await setDoc(scoped(db,'config','main'),{revision:1});
    await setDoc(scoped(db,'config','private'),{hash:HASH});
    const now=Date.now();
    const dayData=date=>({
      date,open:true,archiving:false,archived:false,
      opensAt:Timestamp.fromMillis(now-60000),cutoffAt:Timestamp.fromMillis(now+86400000),
      editAt:Timestamp.fromMillis(now+86400000),revision:1,limitUser:5,limitDay:0,
      limitESO:0,limitCAF:0,editMinutes:30,allergyEnabled:false,
      products:{tostada:{active:true,price:150,limit:0}},
      courses:{ESO1:{active:true,groups:['A'],zone:'ESO'}},zones:{ESO:'ESO',CAF:'CAF'}
    });
    await setDoc(scoped(db,'days',DATE),dayData(DATE));
    await setDoc(scoped(db,'days',DATE2),dayData(DATE2));
    await setDoc(scoped(db,'days',DATE3),dayData(DATE3));
    await setDoc(scoped(db,'days',DATE4),dayData(DATE4));
    for(let i=0;i<106;i++){
      const uid='load-student-'+String(i).padStart(3,'0');
      await setDoc(scoped(db,'members',uid),{hash:HASH,createdAt:serverTimestamp()});
    }
    for(let i=0;i<4;i++){
      const uid='load-staff-'+i;
      await setDoc(ref(db,'staffAccounts',uid),{
        center:CENTER,role:'admin',active:true,email:uid+'@test.example',
        username:uid,name:'Responsable de prueba',mustChange:false
      });
    }
  });
});

after(async()=>env?.cleanup());

async function submitSimulatedOrder(db,index,date=DATE){
  const uid='load-student-'+String(index).padStart(3,'0');
  const id=(index+1).toString(16).padStart(32,'0');
  const identity=(index+1).toString(16).padStart(64,'0');
  const secretHash=(index+1).toString(16).padStart(64,'0');
  const orderRef=scoped(db,'orders',id),dayRef=scoped(db,'days',date);
  const dailyRef=scoped(db,'daily',date),quotaRef=scoped(db,'limits',date+'_'+identity);
  const privateRef=scoped(db,'privateOrders',id),recoveryRef=scoped(db,'recovery',secretHash);
  return retryContention(()=>runTransaction(db,async tx=>{
    const existing=await tx.get(orderRef);
    if(existing.exists()){
      if(existing.data().owner!==uid)throw Error('operation-id-owned-by-another-student');
      return existing.data();
    }
    const [daySnap,dailySnap,quotaSnap]=await Promise.all([tx.get(dayRef),tx.get(dailyRef),tx.get(quotaRef)]);
    assert.ok(daySnap.exists());
    const day=daySnap.data();
    const ledger=dailySnap.exists()?dailySnap.data():{ESO:0,CAF:0,seqESO:0,seqCAF:0,products:{}};
    const quota=quotaSnap.exists()?quotaSnap.data():{used:0};
    const seq=ledger.seqESO+1;
    const order={
      id,clientVersion:'1.08',owner:uid,date,zone:'ESO',seq,
      name:'Alumno '+index,surname:'Prueba',course:'ESO1',group:'A',
      identity,quotaKey:date+'_'+identity,units:['tostada'],initialPrices:[150],
      notes:'',allergy:'',prepared:[],paid:{},incident:false,incidentReason:'',
      cancelled:false,cancelReason:'',createdAt:serverTimestamp(),updatedAt:serverTimestamp(),
      version:1,test:false
    };
    tx.set(dailyRef,{
      ESO:increment(1),CAF:increment(0),seqESO:increment(1),seqCAF:increment(0),
      products:{tostada:increment(1)},last:id,lastVersion:1
    },{merge:true});
    tx.set(quotaRef,{used:increment(1),last:id,lastVersion:1},{merge:true});
    tx.set(orderRef,order);
    tx.set(privateRef,{hash:secretHash});
    tx.set(recoveryRef,{id});
    return order;
  },{maxAttempts:5}));
}

test('100 alumnos crean pedidos autenticados y dos envíos simultáneos se aíslan por jornada',{timeout:120000},async()=>{
  const access=await Promise.all(Array.from({length:102},(_,i)=>getDoc(scoped(studentDb('load-student-'+String(i).padStart(3,'0')),'days',DATE))));
  assert.equal(access.filter(x=>x.exists()).length,102);
  const results=[];
  for(let i=0;i<100;i++)results.push(await submitSimulatedOrder(studentDb('load-student-'+String(i).padStart(3,'0')),i,DATE));
  const concurrent=await Promise.all([
    submitSimulatedOrder(studentDb('load-student-100'),100,DATE2),
    submitSimulatedOrder(studentDb('load-student-101'),101,DATE3)
  ]);
  results.push(...concurrent);
  assert.equal(results.length,102);
  assert.equal(new Set(results.map(x=>x.id)).size,102);
  const admin=env.authenticatedContext(SUPER).firestore();
  const ledger=await getDoc(scoped(admin,'daily',DATE));
  assert.equal(ledger.data().ESO,100);
  assert.equal(ledger.data().products.tostada,100);
  assert.equal(ledger.data().seqESO,100);
  const orders=await getDocs(query(collection(admin,'centers',CENTER,'orders'),where('date','==',DATE)));
  assert.equal(orders.size,100);
  for(const date of [DATE2,DATE3]){const concurrentDaily=await getDoc(scoped(admin,'daily',date));assert.equal(concurrentDaily.data().ESO,1);assert.equal((await getDocs(query(collection(admin,'centers',CENTER,'orders'),where('date','==',date)))).size,1);}
  const retry=await submitSimulatedOrder(studentDb('load-student-000'),0);
  assert.equal(retry.id,results[0].id);
  const afterRetry=await getDoc(scoped(admin,'daily',DATE));
  assert.equal(afterRetry.data().ESO,100);
  assert.equal((await getDocs(query(collection(admin,'centers',CENTER,'orders'),where('date','==',DATE)))).size,100);
});


test('la recuperación solo concede acceso al presentar el código secreto correcto',async()=>{
  const id=(1).toString(16).padStart(32,'0');
  const secretHash=(1).toString(16).padStart(64,'0');
  const owner=studentDb('load-student-000');
  const other=studentDb('load-student-002');
  await assertSucceeds(getDoc(scoped(owner,'orders',id)));
  await assertFails(getDoc(scoped(other,'orders',id)));
  await assert.equal((await getDoc(scoped(other,'recovery','f'.repeat(64)))).exists(),false);
  assert.equal((await getDoc(scoped(other,'recovery',secretHash))).exists(),true);
  await assertFails(setDoc(scoped(other,'orders',id,'grants','load-student-002'),{hash:'f'.repeat(64),at:serverTimestamp()}));
  await assertSucceeds(setDoc(scoped(other,'orders',id,'grants','load-student-002'),{hash:secretHash,at:serverTimestamp()}));
  await assertSucceeds(getDoc(scoped(other,'orders',id)));
  await assertFails(getDocs(collection(other,'centers',CENTER,'recovery')));
});

test('un alumno cancela su pedido con concesión temporal y contadores atómicos',async()=>{
  const uid='load-student-001',db=studentDb(uid),id=(2).toString(16).padStart(32,'0'),identity=(2).toString(16).padStart(64,'0');
  const hash=identity,orderRef=scoped(db,'orders',id),dailyRef=scoped(db,'daily',DATE),quotaRef=scoped(db,'limits',DATE+'_'+identity);
  await setDoc(scoped(db,'orders',id,'grants',uid),{hash,at:serverTimestamp()});
  await runTransaction(db,async tx=>{
    const [orderSnap,dailySnap,quotaSnap]=await Promise.all([tx.get(orderRef),tx.get(dailyRef),tx.get(quotaRef)]);
    assert.ok(orderSnap.exists()&&dailySnap.exists()&&quotaSnap.exists());
    const order=orderSnap.data(),ledger=dailySnap.data(),quota=quotaSnap.data();
    assert.equal(order.owner,uid);
    tx.set(orderRef,{...order,cancelled:true,cancelReason:'Alumno',version:order.version+1,updatedAt:serverTimestamp()});
    tx.set(dailyRef,{...ledger,ESO:ledger.ESO-1,products:{...ledger.products,tostada:ledger.products.tostada-1},last:id,lastVersion:order.version+1});
    tx.set(quotaRef,{...quota,used:quota.used-1,last:id,lastVersion:order.version+1});
  },{maxAttempts:5});
  const admin=env.authenticatedContext(SUPER).firestore();
  const cancelled=await getDoc(scoped(admin,'orders',id));
  assert.equal(cancelled.data().cancelled,true);
  assert.equal(cancelled.data().cancelReason,'Alumno');
  assert.equal((await getDoc(scoped(admin,'privateOrders',id))).exists(),true);
  assert.equal((await getDoc(scoped(admin,'recovery',hash))).data().id,id);
  assert.equal((await getDoc(scoped(admin,'daily',DATE))).data().ESO,99);
  assert.equal((await getDoc(scoped(admin,'limits',DATE+'_'+identity))).data().used,0);
  assert.equal((await getDocs(query(collection(admin,'centers',CENTER,'orders'),where('date','==',DATE)))).size,100);
});

test('dos pedidos simultáneos de la misma jornada conservan los contadores atómicos en el emulador',async()=>{
  // Este probe desactiva reglas solo para aislar la contención Firestore; las reglas de acceso se prueban aparte.
  let results;
  await env.withSecurityRulesDisabled(async context=>{
    const db=context.firestore();
    results=await Promise.all([
      submitSimulatedOrder(db,102,DATE2),
      submitSimulatedOrder(db,103,DATE2)
    ]);
  });
  assert.equal(results.length,2);
  assert.equal(new Set(results.map(x=>x.id)).size,2);
  assert.equal(new Set(results.map(x=>x.seq)).size,2,'los números secuenciales no se duplican bajo concurrencia');
  const admin=env.authenticatedContext(SUPER).firestore();
  const ledger=await getDoc(scoped(admin,'daily',DATE2));
  assert.equal(ledger.data().ESO,3);
  assert.equal(ledger.data().seqESO,3);
  assert.equal(ledger.data().products.tostada,3);
  assert.equal((await getDocs(query(collection(admin,'centers',CENTER,'orders'),where('date','==',DATE2)))).size,3);
});


test('dos alumnos crean pedidos simultáneos en la misma jornada con reglas activas',async()=>{
  await assertSucceeds(getDoc(scoped(studentDb('load-student-104'),'days',DATE4)));
  await assertSucceeds(getDoc(scoped(studentDb('load-student-105'),'days',DATE4)));
  const attempts=await Promise.allSettled([
    submitSimulatedOrder(studentDb('load-student-104'),104,DATE4),
    submitSimulatedOrder(studentDb('load-student-105'),105,DATE4)
  ]);
  const rejected=attempts.filter(x=>x.status==='rejected').map(x=>({code:x.reason?.code,message:x.reason?.message}));
  assert.equal(rejected.length,0,JSON.stringify(rejected));
  const results=attempts.map(x=>x.value);
  assert.equal(results.length,2);
  assert.equal(new Set(results.map(x=>x.id)).size,2);
  const admin=env.authenticatedContext(SUPER).firestore();
  const ledger=await getDoc(scoped(admin,'daily',DATE4));
  assert.equal(ledger.data().ESO,2);
  assert.equal(ledger.data().seqESO,2);
  assert.equal(ledger.data().products.tostada,2);
  assert.equal((await getDocs(query(collection(admin,'centers',CENTER,'orders'),where('date','==',DATE4)))).size,2);
});

test('cuatro responsables concurrentes no sobrescriben la misma versión de un pedido',async()=>{
  const admin=env.authenticatedContext(SUPER).firestore();
  const orderRef=scoped(admin,'orders',(1).toString(16).padStart(32,'0'));
  for(let i=0;i<4;i++)await assertSucceeds(getDoc(scoped(staffDb('load-staff-'+i),'orders',(1).toString(16).padStart(32,'0'))));
  const attempts=await Promise.allSettled(Array.from({length:4},(_,i)=>{
    const db=staffDb('load-staff-'+i),managerOrderRef=scoped(db,'orders',(1).toString(16).padStart(32,'0'));
    return runTransaction(db,async tx=>{
      const snap=await tx.get(managerOrderRef);
      if(!snap.exists())throw Error('missing-order');
      if(snap.data().version!==1)throw Error('stale-order-version');
      tx.update(managerOrderRef,{version:2,notes:'',updatedAt:serverTimestamp()});
      return i;
    },{maxAttempts:10});
  }));
  assert.equal(attempts.filter(x=>x.status==='fulfilled').length,1,JSON.stringify(attempts.filter(x=>x.status==='rejected').map(x=>({code:x.reason?.code,message:x.reason?.message}))));
  assert.equal(attempts.filter(x=>x.status==='rejected').length,3);
  assert.equal((await getDoc(orderRef)).data().version,2);
  const delivery=await Promise.allSettled(Array.from({length:4},(_,i)=>{const db=staffDb('load-staff-'+i);return commitRapidDelivery({
    transact:fn=>runTransaction(db,fn,{maxAttempts:10}),
    reference:(...parts)=>scoped(db,...parts),
    timestamp:()=>Timestamp.now(),serverTimestamp,id:(1).toString(16).padStart(32,'0'),
    date:DATE,zone:'all',station:'puesto-'+i,actor:'load-staff-'+i
  })}));
  const fulfilled=delivery.filter(x=>x.status==='fulfilled').map(x=>x.value);
  assert.equal(fulfilled.filter(x=>x.kind==='paid').length,1,JSON.stringify(delivery.map(x=>x.status==='fulfilled'?{kind:x.value.kind,amount:x.value.amount}:{code:x.reason?.code,message:x.reason?.message})));
  assert.equal(fulfilled.filter(x=>x.kind==='already').length,3);
  const paid=await getDoc(orderRef);
  assert.deepEqual(paid.data().paid,{'0':150});
  assert.equal(paid.data().deliveredAt!=null,true);
  assert.equal(paid.data().lastPaymentAt!=null,true);
  assert.equal(paid.data().paymentHistory.length,1);
  assert.match(paid.data().paymentHistory[0].by,/^load-staff-[0-3]$/);
});
