import { provideZoneChangeDetection, Type } from '@angular/core';
import { ComponentFixture, ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { IonicModule } from '@ionic/angular';

import { StepEntry } from '../app/models/step-entry.model';
import { AuthService } from '../app/services/auth.service';
import { StepsService } from '../app/services/steps.service';

export const TODAY = '2026-01-15';

export function createEntry(date: string, steps: number): StepEntry {
  return { id: date, userId: 'user', date, steps, createdAt: new Date(0), updatedAt: new Date(0) };
}

/** Steps service backed by an in-memory list, so tests never reach Firebase. */
export function createStepsService(initial: StepEntry[]) {
  let entries = [...initial];
  return {
    formatDate: jasmine.createSpy('formatDate').and.returnValue(TODAY),
    calculateStreak: jasmine.createSpy('calculateStreak').and.returnValue(3),
    getEntries: jasmine.createSpy('getEntries').and.callFake(async () => [...entries]),
    getAllEntries: jasmine.createSpy('getAllEntries').and.callFake(async () => [...entries]),
    getEntryForDate: jasmine.createSpy('getEntryForDate')
      .and.callFake(async (date: string) => entries.find(e => e.date === date) ?? null),
    saveEntry: jasmine.createSpy('saveEntry').and.callFake(async (date: string, steps: number) => {
      entries = [createEntry(date, steps), ...entries.filter(e => e.date !== date)];
    }),
    deleteEntry: jasmine.createSpy('deleteEntry').and.callFake(async (date: string) => {
      entries = entries.filter(e => e.date !== date);
    }),
  };
}

/** Renders a tab page as the app does, with zone change detection, and loads its data. */
export async function renderTabPage<T extends { ionViewWillEnter(): Promise<void> }>(
  page: Type<T>,
  pageModule: Type<unknown>,
  stepsService: ReturnType<typeof createStepsService>
): Promise<ComponentFixture<T>> {
  await TestBed.configureTestingModule({
    imports: [IonicModule.forRoot({ animated: false }), pageModule],
    providers: [
      provideZoneChangeDetection(),
      provideRouter([]),
      { provide: ComponentFixtureAutoDetect, useValue: true },
      { provide: StepsService, useValue: stepsService },
      { provide: AuthService, useValue: { getCurrentUser: () => ({ displayName: 'Test User' }) } },
    ],
  }).compileComponents();

  const fixture = TestBed.createComponent(page);
  await fixture.ngZone!.run(() => fixture.componentInstance.ionViewWillEnter());
  return fixture;
}

/** Waits for Ionic elements that render asynchronously. */
export async function waitFor<T>(find: () => T | null | undefined | false, description: string): Promise<T> {
  const deadline = Date.now() + 4000;
  while (Date.now() < deadline) {
    const result = find();
    if (result) return result;
    await new Promise(resolve => setTimeout(resolve, 20));
  }
  throw new Error(`Timed out waiting for ${description}`);
}

export function waitForElement<T extends HTMLElement>(selector: string): Promise<T> {
  return waitFor(() => document.querySelector<T>(selector), selector);
}

export function typeValue(input: HTMLInputElement, value: string): void {
  input.focus();
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

export function pressEnter(input: HTMLInputElement): void {
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
}

/** Removes Ionic overlays, which are attached to the document rather than the fixture. */
export function removeOverlays(): void {
  document.querySelectorAll('ion-modal, ion-alert, ion-toast').forEach(el => el.remove());
}
