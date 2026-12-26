import { ComponentFixture } from '@angular/core/testing';

import {
  createEntry, createStepsService, pressEnter, removeOverlays, renderTabPage, typeValue, waitFor, waitForElement
} from '../../testing/tab-page';
import { Tab2PageModule } from './tab2.module';
import { Tab2Page } from './tab2.page';

describe('Tab2Page', () => {
  const date = '2026-01-14';
  let fixture: ComponentFixture<Tab2Page>;
  let stepsService: ReturnType<typeof createStepsService>;

  beforeEach(async () => {
    stepsService = createStepsService([createEntry(date, 12000)]);
    fixture = await renderTabPage(Tab2Page, Tab2PageModule, stepsService);
  });

  afterEach(removeOverlays);

  async function openEntry(): Promise<void> {
    const row = await waitFor(() => fixture.nativeElement.querySelector('ion-list ion-item'), 'history row');
    row.click();
    await waitForElement('.edit-delete-btn');
  }

  async function pressAlertButton(text: string): Promise<void> {
    const button = await waitFor(
      () => Array.from(document.querySelectorAll<HTMLElement>('ion-alert button')).find(b => b.textContent?.trim() === text),
      `${text} button`
    );
    button.click();
    await waitFor(() => !document.querySelector('ion-alert'), 'alert to close');
  }

  it('lists entries', async () => {
    await waitFor(() => fixture.nativeElement.textContent.includes('12,000'), 'entry');
    expect(fixture.nativeElement.querySelectorAll('ion-item-sliding').length).toBe(1);
  });

  it('deletes an entry from the edit screen after confirmation', async () => {
    await openEntry();
    (await waitForElement('.edit-delete-btn')).click();
    await pressAlertButton('Delete');

    await waitFor(() => fixture.nativeElement.textContent.includes('No entries yet'), 'empty list');
    expect(stepsService.deleteEntry).toHaveBeenCalledOnceWith(date);
    expect(fixture.componentInstance.editingEntry).toBeNull();
  });

  it('keeps the entry when delete is cancelled', async () => {
    await openEntry();
    (await waitForElement('.edit-delete-btn')).click();
    await pressAlertButton('Cancel');

    expect(stepsService.deleteEntry).not.toHaveBeenCalled();
    expect(fixture.componentInstance.editingEntry).not.toBeNull();
  });

  it('saves once when Enter is pressed repeatedly on the edit screen', async () => {
    await openEntry();
    const input = await waitForElement<HTMLInputElement>('.edit-input input');
    typeValue(input, '4321');
    pressEnter(input);
    pressEnter(input);

    await waitFor(() => fixture.componentInstance.entries[0]?.steps === 4321, 'updated entry');
    expect(stepsService.saveEntry).toHaveBeenCalledOnceWith(date, 4321);
    expect(fixture.componentInstance.editingEntry).toBeNull();
  });
});
