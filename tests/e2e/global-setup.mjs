import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { initializeApp, deleteApp } from 'firebase/app';
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth } from 'firebase/auth';
import { doc, getFirestore, setDoc } from 'firebase/firestore';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';

const projectId = 'demo-tostada-v2';
const center = 'tostada-e2e';
const email = 'e2e-admin@tostada.test';
const password = 'E2e-test-password-123!';
const config = {
  apiKey: 'fake-api-key', authDomain: 'localhost', projectId,
  appId: '1:123456789:web:e2e'
};

export default async function globalSetup() {
  const app = initializeApp(config, 'tostada-e2e-seed');
  const auth = getAuth(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const user = await createUserWithEmailAndPassword(auth, email, password);
  const uid = user.user.uid;
  const rules = await readFile('firestore.rules', 'utf8');
  const seed = JSON.parse(await readFile('gestion/seed.json', 'utf8'));
  const env = await initializeTestEnvironment({ projectId, firestore: { rules } });
  try {
    await env.withSecurityRulesDisabled(async context => {
      const db = context.firestore();
      const hash = createHash('sha256').update('clave-e2e').digest('hex');
      await Promise.all([
        setDoc(doc(db, 'centerDirectory', center), { name: 'Centro E2E', active: true, demo: true }),
        setDoc(doc(db, 'staffAccounts', uid), {
          center, role: 'admin', active: true, email, username: 'e2eadmin',
          name: 'Administración E2E', mustChange: false
        }),
        setDoc(doc(db, 'staffAliases', 'e2eadmin'), { uid, email }),
        setDoc(doc(db, 'centerDetails', center), { adminUid: uid }),
        setDoc(doc(db, 'centers', center, 'config', 'main'), { base: seed, changes: [], revision: 1 }),
        setDoc(doc(db, 'centers', center, 'config', 'private'), { hash, studentCode: 'clave-e2e' }),
        setDoc(doc(db, 'centers', center, 'system', 'studentReady'), { ready: true }),
        setDoc(doc(db, 'centers', center, 'system', 'status'), { ready: true, available: [] }),
        setDoc(doc(db, 'centers', center, 'system', 'access'), { ready: true })
      ]);
    });
  } finally {
    await env.cleanup();
    await deleteApp(app);
  }
}
