import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, it } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, where } from 'firebase/firestore';

const DATE = '2026-01-14';
const entry = (userId, date = DATE, steps = 5000) => ({ userId, date, steps });

describe('steps rules', () => {
  let env;
  let alice;
  let guest;

  before(async () => {
    env = await initializeTestEnvironment({
      projectId: 'demo-steps',
      firestore: { rules: readFileSync(process.env.RULES_FILE ?? 'firestore.rules', 'utf8') },
    });
    alice = env.authenticatedContext('alice').firestore();
    guest = env.unauthenticatedContext().firestore();
  });

  after(() => env.cleanup());

  beforeEach(async () => {
    await env.clearFirestore();
    await env.withSecurityRulesDisabled(async context => {
      const db = context.firestore();
      await setDoc(doc(db, 'steps', `alice_${DATE}`), entry('alice'));
      await setDoc(doc(db, 'steps', `bob_${DATE}`), entry('bob'));
    });
  });

  describe('own entries, as the app uses them', () => {
    it('can be read', () => assertSucceeds(getDoc(doc(alice, 'steps', `alice_${DATE}`))));
    it('can be looked up for a date with no entry', () => assertSucceeds(getDoc(doc(alice, 'steps', 'alice_2026-01-01'))));
    it('can be listed', () => assertSucceeds(getDocs(query(collection(alice, 'steps'), where('userId', '==', 'alice')))));
    it('can be listed for a date range', () => assertSucceeds(getDocs(query(collection(alice, 'steps'),
      where('userId', '==', 'alice'), where('date', '>=', '2026-01-01'), where('date', '<=', '2026-01-31')))));
    it('can be created', () => assertSucceeds(setDoc(doc(alice, 'steps', 'alice_2026-01-15'), entry('alice', '2026-01-15'), { merge: true })));
    it('can be updated', () => assertSucceeds(setDoc(doc(alice, 'steps', `alice_${DATE}`), entry('alice', DATE, 9000), { merge: true })));
    it('can be deleted', () => assertSucceeds(deleteDoc(doc(alice, 'steps', `alice_${DATE}`))));
  });

  describe('entries of another user', () => {
    it('cannot be read', () => assertFails(getDoc(doc(alice, 'steps', `bob_${DATE}`))));
    it('cannot be listed', () => assertFails(getDocs(query(collection(alice, 'steps'), where('userId', '==', 'bob')))));
    it('cannot be listed with everyone else\'s', () => assertFails(getDocs(collection(alice, 'steps'))));
    it('cannot be created', () => assertFails(setDoc(doc(alice, 'steps', 'bob_2026-01-15'), entry('bob', '2026-01-15'))));
    it('cannot be blocked by taking their ID', () => assertFails(setDoc(doc(alice, 'steps', 'bob_2026-01-15'), entry('alice', '2026-01-15'))));
    it('cannot be updated', () => assertFails(setDoc(doc(alice, 'steps', `bob_${DATE}`), { steps: 1 }, { merge: true })));
    it('cannot be taken over', () => assertFails(setDoc(doc(alice, 'steps', `bob_${DATE}`), entry('alice'))));
    it('cannot be deleted', () => assertFails(deleteDoc(doc(alice, 'steps', `bob_${DATE}`))));
    it('cannot be given one of my entries', () => assertFails(setDoc(doc(alice, 'steps', `alice_${DATE}`), entry('bob'))));
  });

  describe('signed-out visitors', () => {
    it('cannot read', () => assertFails(getDoc(doc(guest, 'steps', `alice_${DATE}`))));
    it('cannot list', () => assertFails(getDocs(collection(guest, 'steps'))));
    it('cannot write', () => assertFails(setDoc(doc(guest, 'steps', 'guest_2026-01-15'), entry('guest', '2026-01-15'))));
  });

  it('other collections are closed', () => assertFails(getDoc(doc(alice, 'other', 'alice'))));
});
