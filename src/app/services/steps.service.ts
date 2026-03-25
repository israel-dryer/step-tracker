import { Injectable } from '@angular/core';
import {
  Firestore,
  collection,
  doc,
  setDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  getDocs,
  enableIndexedDbPersistence
} from '@angular/fire/firestore';
import { StepEntry } from '../models/step-entry.model';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class StepsService {

  constructor(
    private firestore: Firestore,
    private authService: AuthService
  ) {
    enableIndexedDbPersistence(this.firestore).catch(err => {
      if (err.code === 'failed-precondition') {
        console.warn('Firestore persistence failed: multiple tabs open');
      } else if (err.code === 'unimplemented') {
        console.warn('Firestore persistence not available in this browser');
      }
    });
  }

  private getDocId(userId: string, date: string): string {
    return `${userId}_${date}`;
  }

  async saveEntry(date: string, steps: number): Promise<void> {
    const user = this.authService.getCurrentUser();
    if (!user) throw new Error('Not authenticated');

    const docId = this.getDocId(user.uid, date);
    const ref = doc(this.firestore, 'steps', docId);
    const now = new Date();

    const entry: StepEntry = {
      userId: user.uid,
      date,
      steps,
      createdAt: now,
      updatedAt: now
    };

    await setDoc(ref, entry, { merge: true });
  }

  async deleteEntry(date: string): Promise<void> {
    const user = this.authService.getCurrentUser();
    if (!user) throw new Error('Not authenticated');

    const docId = this.getDocId(user.uid, date);
    const ref = doc(this.firestore, 'steps', docId);
    await deleteDoc(ref);
  }

  async getEntries(startDate: string, endDate: string): Promise<StepEntry[]> {
    const user = this.authService.getCurrentUser();
    if (!user) return [];

    const stepsRef = collection(this.firestore, 'steps');
    // Use only equality + range on the same field to avoid composite index
    const q = query(
      stepsRef,
      where('userId', '==', user.uid),
      where('date', '>=', startDate),
      where('date', '<=', endDate)
    );

    const snapshot = await getDocs(q);
    const entries = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as StepEntry));
    return entries.sort((a, b) => b.date.localeCompare(a.date));
  }

  async getAllEntries(): Promise<StepEntry[]> {
    const user = this.authService.getCurrentUser();
    if (!user) return [];

    const stepsRef = collection(this.firestore, 'steps');
    // Only filter by userId, sort client-side to avoid composite index
    const q = query(
      stepsRef,
      where('userId', '==', user.uid)
    );

    const snapshot = await getDocs(q);
    const entries = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as StepEntry));
    return entries.sort((a, b) => b.date.localeCompare(a.date));
  }

  async getEntryForDate(date: string): Promise<StepEntry | null> {
    const user = this.authService.getCurrentUser();
    if (!user) return null;

    const docId = this.getDocId(user.uid, date);
    const ref = doc(this.firestore, 'steps', docId);
    const { getDoc } = await import('@angular/fire/firestore');
    const snap = await getDoc(ref);
    return snap.exists() ? ({ id: snap.id, ...snap.data() } as StepEntry) : null;
  }

  calculateStreak(entries: StepEntry[]): number {
    if (!entries.length) return 0;

    const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date));
    const today = new Date();
    const todayStr = this.formatDate(today);
    const yesterdayStr = this.formatDate(new Date(today.getTime() - 86400000));

    // Streak must start from today or yesterday
    if (sorted[0].date !== todayStr && sorted[0].date !== yesterdayStr) return 0;

    let streak = 1;
    for (let i = 1; i < sorted.length; i++) {
      const prev = new Date(sorted[i - 1].date + 'T00:00:00');
      const curr = new Date(sorted[i].date + 'T00:00:00');
      const diffDays = (prev.getTime() - curr.getTime()) / 86400000;
      if (diffDays === 1) {
        streak++;
      } else {
        break;
      }
    }
    return streak;
  }

  formatDate(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}
