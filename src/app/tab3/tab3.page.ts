import { Component, ChangeDetectionStrategy } from '@angular/core';
import { StepsService } from '../services/steps.service';
import { StepEntry } from '../models/step-entry.model';
import { ChartConfiguration, ChartData } from 'chart.js';

type TimePeriod = '7d' | 'month' | '3m' | '6m';

@Component({
  selector: 'app-tab3',
  templateUrl: 'tab3.page.html',
  styleUrls: ['tab3.page.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class Tab3Page {
  selectedPeriod: TimePeriod = '7d';
  loading = true;
  entries: StepEntry[] = [];
  totalSteps = 0;
  avgSteps = 0;
  maxSteps = 0;
  daysTracked = 0;
  goalSteps = 10000;

  chartData: ChartData<'bar'> = {
    labels: [],
    datasets: []
  };

  chartOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { maxRotation: 45, font: { size: 10 } }
      },
      y: {
        beginAtZero: true,
        grid: { color: 'rgba(0,0,0,0.05)' }
      }
    }
  };

  periods: { value: TimePeriod; label: string }[] = [
    { value: '7d', label: '7 Days' },
    { value: 'month', label: 'Month' },
    { value: '3m', label: '3 Mo' },
    { value: '6m', label: '6 Mo' },
  ];

  constructor(private stepsService: StepsService) {}

  async ionViewWillEnter() {
    await this.loadData();
  }

  async selectPeriod(period: TimePeriod) {
    this.selectedPeriod = period;
    await this.loadData();
  }

  async loadData() {
    this.loading = true;
    try {
      const { startDate, endDate } = this.getDateRange();
      this.entries = await this.stepsService.getEntries(startDate, endDate);

      // Sort ascending for chart
      const sorted = [...this.entries].sort((a, b) => a.date.localeCompare(b.date));

      this.totalSteps = sorted.reduce((sum, e) => sum + e.steps, 0);
      this.daysTracked = sorted.length;
      this.avgSteps = this.daysTracked > 0 ? Math.round(this.totalSteps / this.daysTracked) : 0;
      this.maxSteps = sorted.reduce((max, e) => Math.max(max, e.steps), 0);

      this.buildChart(sorted);
    } catch (err: any) {
      console.error('Error loading trends', err);
      // If it's a missing index error, log the URL
      if (err.message?.includes('index')) {
        console.error('Create the required Firestore index by visiting the URL in the error above');
      }
    } finally {
      this.loading = false;
    }
  }

  private getDateRange(): { startDate: string; endDate: string } {
    const today = new Date();
    const endDate = this.stepsService.formatDate(today);
    let start: Date;

    switch (this.selectedPeriod) {
      case '7d':
        start = new Date(today);
        start.setDate(start.getDate() - 6);
        break;
      case 'month':
        start = new Date(today.getFullYear(), today.getMonth(), 1);
        break;
      case '3m':
        start = new Date(today);
        start.setMonth(start.getMonth() - 3);
        break;
      case '6m':
        start = new Date(today);
        start.setMonth(start.getMonth() - 6);
        break;
    }

    return { startDate: this.stepsService.formatDate(start), endDate };
  }

  private buildChart(entries: StepEntry[]) {
    const labels = entries.map(e => {
      const d = new Date(e.date + 'T00:00:00');
      if (this.selectedPeriod === '7d') {
        return d.toLocaleDateString('en-US', { weekday: 'short' });
      } else if (this.selectedPeriod === 'month') {
        return d.getDate().toString();
      } else {
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      }
    });

    const data = entries.map(e => e.steps);
    const colors = entries.map(e =>
      e.steps >= this.goalSteps
        ? 'rgba(46, 204, 113, 0.8)'
        : 'rgba(66, 140, 255, 0.8)'
    );

    this.chartData = {
      labels,
      datasets: [
        {
          data,
          backgroundColor: colors,
          borderRadius: 4,
          barPercentage: 0.7,
        }
      ]
    };
  }
}
