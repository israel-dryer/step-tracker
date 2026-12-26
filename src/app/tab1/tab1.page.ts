import { Component, ChangeDetectionStrategy } from '@angular/core';
import { AlertController, ToastController } from '@ionic/angular';
import { StepsService } from '../services/steps.service';
import { AuthService } from '../services/auth.service';
import { Router } from '@angular/router';
import { StepEntry } from '../models/step-entry.model';
import packageJson from '../../../package.json';

@Component({
  selector: 'app-tab1',
  templateUrl: 'tab1.page.html',
  styleUrls: ['tab1.page.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class Tab1Page {
  today: string;
  selectedDate: string;
  stepsInput: number | null = null;
  selectedEntry: StepEntry | null = null;
  weekEntries: StepEntry[] = [];
  streak = 0;
  weekTotal = 0;
  weekAvg = 0;
  loading = true;
  saving = false;
  goalSteps = 10000;
  userName = '';
  maxDate: string;
  private initialized = false;

  constructor(
    private stepsService: StepsService,
    private authService: AuthService,
    private alertController: AlertController,
    private toastController: ToastController,
    private router: Router
  ) {
    this.today = this.stepsService.formatDate(new Date());
    this.selectedDate = this.today;
    this.maxDate = this.today;
  }

  async ionViewWillEnter() {
    await this.loadData();
  }

  async onDateChange(event: any) {
    const val = event.detail.value;
    if (val) {
      const newDate = val.substring(0, 10);
      if (newDate !== this.selectedDate) {
        this.selectedDate = newDate;
        await this.loadSelectedEntry();
      }
    }
  }

  async loadSelectedEntry() {
    this.selectedEntry = await this.stepsService.getEntryForDate(this.selectedDate);
    this.stepsInput = this.selectedEntry ? this.selectedEntry.steps : null;
  }

  async loadData() {
    this.loading = true;
    try {
      const user = this.authService.getCurrentUser();
      this.userName = user?.displayName?.split(' ')[0] || 'there';

      await this.loadSelectedEntry();

      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 6);
      const startDate = this.stepsService.formatDate(weekAgo);
      this.weekEntries = await this.stepsService.getEntries(startDate, this.today);

      this.weekTotal = this.weekEntries.reduce((sum, e) => sum + e.steps, 0);
      this.weekAvg = this.weekEntries.length > 0 ? Math.round(this.weekTotal / this.weekEntries.length) : 0;

      const allEntries = await this.stepsService.getAllEntries();
      this.streak = this.stepsService.calculateStreak(allEntries);
    } catch (err) {
      console.error('Error loading data', err);
    } finally {
      this.loading = false;
    }
  }

  async submitSteps(event: Event) {
    if (this.saving || this.stepsInput === null || this.stepsInput < 0) return;

    // Blur to close the mobile keyboard
    (event.target as HTMLElement).blur();
    await this.saveSteps();
  }

  async saveSteps() {
    if (this.stepsInput === null || this.stepsInput < 0) return;

    this.saving = true;
    try {
      await this.stepsService.saveEntry(this.selectedDate, this.stepsInput);
      this.selectedEntry = await this.stepsService.getEntryForDate(this.selectedDate);
      await this.loadData();

      const toast = await this.toastController.create({
        message: 'Steps saved!',
        duration: 1500,
        position: 'bottom',
        color: 'success'
      });
      await toast.present();
    } catch (err: any) {
      const toast = await this.toastController.create({
        message: err.message || 'Failed to save',
        duration: 2000,
        position: 'bottom',
        color: 'danger'
      });
      await toast.present();
    } finally {
      this.saving = false;
    }
  }

  async showAbout() {
    const alert = await this.alertController.create({
      header: 'Step Tracker',
      subHeader: `Version ${packageJson.version}`,
      message: packageJson.description,
      buttons: ['Close']
    });
    await alert.present();
  }

  async signOut() {
    const alert = await this.alertController.create({
      header: 'Sign Out',
      message: 'Are you sure you want to sign out?',
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        {
          text: 'Sign Out',
          role: 'destructive',
          handler: async () => {
            await this.authService.signOut();
            this.router.navigate(['/login']);
          }
        }
      ]
    });
    await alert.present();
  }

  get selectedProgress(): number {
    return this.selectedEntry ? Math.min((this.selectedEntry.steps / this.goalSteps) * 100, 100) : 0;
  }

  get isToday(): boolean {
    return this.selectedDate === this.today;
  }
}
