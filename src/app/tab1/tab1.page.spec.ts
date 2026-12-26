import { ComponentFixture } from '@angular/core/testing';

import {
  createEntry, createStepsService, pressEnter, removeOverlays, renderTabPage, TODAY, typeValue, waitFor, waitForElement
} from '../../testing/tab-page';
import packageJson from '../../../package.json';
import { Tab1PageModule } from './tab1.module';
import { Tab1Page } from './tab1.page';

describe('Tab1Page', () => {
  let fixture: ComponentFixture<Tab1Page>;
  let stepsService: ReturnType<typeof createStepsService>;

  beforeEach(async () => {
    stepsService = createStepsService([createEntry('2026-01-14', 12000), createEntry('2026-01-13', 4000)]);
    fixture = await renderTabPage(Tab1Page, Tab1PageModule, stepsService);
  });

  afterEach(removeOverlays);

  it('shows the weekly total and average', async () => {
    await waitFor(() => fixture.nativeElement.textContent.includes('16,000'), 'weekly total');
    expect(fixture.nativeElement.textContent).toContain('8,000');
  });

  it('shows the app version in the About box', async () => {
    (await waitForElement('.about-btn')).click();
    const alert = await waitForElement('ion-alert');
    await waitFor(() => alert.textContent?.includes(`Version ${packageJson.version}`), 'version');
    expect(alert.textContent).toContain(packageJson.description);
  });

  it('saves once when Enter is pressed repeatedly', async () => {
    const input = await waitForElement<HTMLInputElement>('.steps-input input');
    typeValue(input, '1234');
    pressEnter(input);
    pressEnter(input);

    await waitFor(() => fixture.componentInstance.selectedEntry?.steps === 1234 && !fixture.componentInstance.saving, 'save');
    expect(stepsService.saveEntry).toHaveBeenCalledOnceWith(TODAY, 1234);
  });

  it('does not save empty or negative values on Enter', async () => {
    const input = await waitForElement<HTMLInputElement>('.steps-input input');
    pressEnter(input);
    typeValue(input, '-5');
    expect(fixture.componentInstance.stepsInput).toBe(-5);
    pressEnter(input);

    expect(stepsService.saveEntry).not.toHaveBeenCalled();
  });
});
