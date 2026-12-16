import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, runTransaction, setDoc, Timestamp } from 'firebase/firestore';
import { ARCHIVE_LOCK_MS, archiveLeaseExpired, canArchiveDay } from '../gestion/core.js';

const projectId = 'demo-tostada-v2';
const center = 'archive-recovery-e2e';
const date = '2099-12-17';
let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId,
    firestore: { rules: readFileSync('firestore.rules', 'utf8') }
  });
});

after(async () => env?.cleanup());

test('un bloqueo de archivado vencido se recupera sin perder pedidos ni movimientos', async () => {
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    const dayRef = doc(db, 'centers', center, 'days', date);
    const orderRef = doc(db, 'centers', center, 'orders', 'order-preserved');
    const oldAt = Timestamp.fromMillis(Date.now() - ARCHIVE_LOCK_MS - 5_000);
    const originalOrder = {
      id: 'order-preserved', date, units: ['tostada'], prepared: [0],
      paid: { '0': 150 }, paymentHistory: [{ type: 'payment', amount: 150, at: Timestamp.now(), by: 'e2e' }],
      cancelled: false, removed: false, incident: false
    };

    await setDoc(dayRef, {
      date, open: false, archived: false, archiving: true,
      archivingAt: oldAt, archivingToken: 'abandoned-token', products: {}
    });
    await setDoc(orderRef, originalOrder);

    const beforeDay = (await getDoc(dayRef)).data();
    assert.equal(archiveLeaseExpired(beforeDay), true);
    assert.equal(canArchiveDay({ ...beforeDay, archiving: false }, [originalOrder]), true);

    await runTransaction(db, async tx => {
      const snapshot = await tx.get(dayRef);
      const current = snapshot.data();
      assert.equal(archiveLeaseExpired(current), true);
      tx.update(dayRef, {
        archiving: true, archivingAt: Timestamp.now(), archivingToken: 'recovered-token'
      });
    });

    const recovered = (await getDoc(dayRef)).data();
    const preserved = (await getDoc(orderRef)).data();
    assert.equal(recovered.archivingToken, 'recovered-token');
    assert.equal(recovered.archived, false);
    assert.deepEqual(preserved.paymentHistory, originalOrder.paymentHistory);
    assert.deepEqual(preserved.paid, { '0': 150 });
  });
});
