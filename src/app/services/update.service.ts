import { DOCUMENT, inject, Injectable, NgZone } from '@angular/core';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { filter } from 'rxjs/operators';

const IDLE_MS = 5000;
const RETRY_MS = 1000;
const RELOADED_FOR_KEY = 'step-tracker-reloaded-for';

/** Reloads the app when a new version has been downloaded, without interrupting the user. */
@Injectable({ providedIn: 'root' })
export class UpdateService {
  private readonly swUpdate = inject(SwUpdate);
  private readonly document = inject(DOCUMENT);
  private readonly zone = inject(NgZone);
  private lastActivity = -Infinity;

  start(): void {
    if (!this.swUpdate.isEnabled) return;

    this.zone.runOutsideAngular(() => {
      const onActivity = () => (this.lastActivity = Date.now());
      this.document.addEventListener('pointerdown', onActivity, true);
      this.document.addEventListener('keydown', onActivity, true);
      // Returning from the Google sign-in popup counts as activity
      this.document.defaultView?.addEventListener('focus', onActivity);

      // An installed app can stay open for days, so check again whenever it is reopened
      this.document.addEventListener('visibilitychange', () => {
        if (this.document.visibilityState === 'visible') {
          this.swUpdate.checkForUpdate().catch(err => console.warn('Update check failed', err));
        }
      });

      this.swUpdate.versionUpdates
        .pipe(filter((event): event is VersionReadyEvent => event.type === 'VERSION_READY'))
        .subscribe(event => this.reloadWhenIdle(event.latestVersion.hash));
    });
  }

  /** Separate method so tests can replace it. */
  reload(): void {
    this.document.location.reload();
  }

  private reloadWhenIdle(version: string): void {
    // Never reload twice for the same version, so a failed update cannot loop
    if (sessionStorage.getItem(RELOADED_FOR_KEY) === version) return;

    if (this.isBusy()) {
      setTimeout(() => this.reloadWhenIdle(version), RETRY_MS);
      return;
    }

    sessionStorage.setItem(RELOADED_FOR_KEY, version);
    this.reload();
  }

  private isBusy(): boolean {
    return Date.now() - this.lastActivity < IDLE_MS
      || !this.document.hasFocus()
      || !!this.document.activeElement?.matches('input, textarea')
      || !!this.document.querySelector('ion-modal.show-modal, ion-alert');
  }
}
