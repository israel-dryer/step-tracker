import { ComponentFixture } from '@angular/core/testing';
import { Chart } from 'chart.js';

import { createEntry, createStepsService, removeOverlays, renderTabPage, waitFor } from '../../testing/tab-page';
import { Tab3PageModule } from './tab3.module';
import { Tab3Page } from './tab3.page';

describe('Tab3Page', () => {
  afterEach(removeOverlays);

  function render(entries: ReturnType<typeof createEntry>[]): Promise<ComponentFixture<Tab3Page>> {
    return renderTabPage(Tab3Page, Tab3PageModule, createStepsService(entries));
  }

  it('shows totals and charts entries from oldest to newest', async () => {
    const fixture = await render([createEntry('2026-01-14', 12000), createEntry('2026-01-13', 4000)]);
    const chart = await waitFor(() => {
      const canvas = fixture.nativeElement.querySelector('canvas');
      return canvas && Chart.getChart(canvas);
    }, 'chart');

    expect(fixture.nativeElement.textContent).toContain('16,000');
    expect(chart.data.datasets[0].data).toEqual([4000, 12000]);
  });

  it('shows a message when there are no entries', async () => {
    const fixture = await render([]);
    await waitFor(() => fixture.nativeElement.textContent.includes('No data for this period'), 'empty message');
    expect(fixture.nativeElement.querySelector('canvas')).toBeNull();
  });
});
