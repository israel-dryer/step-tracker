import { Component, ChangeDetectionStrategy } from '@angular/core';
import { AlertController, ToastController } from '@ionic/angular';
import { StepsService } from '../services/steps.service';
import { StepEntry } from '../models/step-entry.model';

@Component({
  selector: 'app-tab2',
  templateUrl: 'tab2.page.html',
  styleUrls: ['tab2.page.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class Tab2Page {
  entries: StepEntry[] = [];
  loading = true;
  editingEntry: StepEntry | null = null;
  editSteps: number | null = null;
  saving = false;

  constructor(
    private stepsService: StepsService,
    private alertController: AlertController,
    private toastController: ToastController
  ) {}

  async ionViewWillEnter() {
    await this.loadEntries();
  }

  async loadEntries() {
    this.loading = true;
    try {
      this.entries = await this.stepsService.getAllEntries();
    } catch (err: any) {
      console.error('Error loading entries', err);
      const toast = await this.toastController.create({
        message: err.message || 'Failed to load history',
        duration: 5000,
        position: 'bottom',
        color: 'danger'
      });
      await toast.present();
    } finally {
      this.loading = false;
    }
  }

  startEdit(entry: StepEntry) {
    this.editingEntry = entry;
    this.editSteps = entry.steps;
  }

  cancelEdit() {
    this.editingEntry = null;
    this.editSteps = null;
  }

  async submitEdit(event: Event) {
    if (this.saving || this.editSteps === null || this.editSteps < 0) return;

    // Blur to close the mobile keyboard
    (event.target as HTMLElement).blur();
    await this.saveEdit();
  }

  async saveEdit() {
    if (!this.editingEntry || this.editSteps === null || this.editSteps < 0) return;

    this.saving = true;
    try {
      await this.stepsService.saveEntry(this.editingEntry.date, this.editSteps);
      const toast = await this.toastController.create({
        message: 'Entry updated!',
        duration: 1500,
        position: 'bottom',
        color: 'success'
      });
      await toast.present();
      this.cancelEdit();
      await this.loadEntries();
    } catch (err: any) {
      const toast = await this.toastController.create({
        message: err.message || 'Failed to update',
        duration: 2000,
        position: 'bottom',
        color: 'danger'
      });
      await toast.present();
    } finally {
      this.saving = false;
    }
  }

  async confirmDelete(entry: StepEntry) {
    const alert = await this.alertController.create({
      header: 'Delete Entry',
      message: `Delete steps for ${entry.date}?`,
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        {
          text: 'Delete',
          role: 'destructive',
          handler: () => this.deleteEntry(entry)
        }
      ]
    });
    await alert.present();
  }

  async deleteEntry(entry: StepEntry) {
    try {
      await this.stepsService.deleteEntry(entry.date);
      this.cancelEdit();
      const toast = await this.toastController.create({
        message: 'Entry deleted',
        duration: 1500,
        position: 'bottom',
        color: 'warning'
      });
      await toast.present();
      await this.loadEntries();
    } catch (err: any) {
      const toast = await this.toastController.create({
        message: err.message || 'Failed to delete',
        duration: 2000,
        position: 'bottom',
        color: 'danger'
      });
      await toast.present();
    }
  }

  formatDisplayDate(dateStr: string): string {
    const date = new Date(dateStr + 'T00:00:00');
    return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  }
}
