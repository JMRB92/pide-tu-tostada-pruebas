import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const management = readFileSync(new URL('../gestion/multicenter.js', import.meta.url), 'utf8');
const student = readFileSync(new URL('../alumnado/firebase.js', import.meta.url), 'utf8');

test('test management frontend uses a unique Firebase app name', () => {
  assert.match(management, /initializeApp\(config,'tostada-gestion-pruebas-v129-test-isolated'\)/);
  assert.doesNotMatch(management, /initializeApp\(config,'tostada-gestion-pruebas-v129'\)/);
});

test('test student frontend uses a unique Firebase app name', () => {
  assert.match(student, /initializeApp\([^;]+,\s*'tostada-alumnado-pruebas-v129-test-isolated'\)/);
  assert.doesNotMatch(student, /'tostada-alumnado-pruebas-v129'/);
});

test('test auth persistence remains explicitly session/local scoped per frontend', () => {
  assert.match(management, /initializeAuth\(app,\{persistence:browserSessionPersistence\}\)/);
  assert.match(student, /initializeAuth\(app,\{persistence:browserLocalPersistence\}\)/);
});
