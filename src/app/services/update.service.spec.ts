import { TestBed } from '@angular/core/testing';
import { SwUpdate, VersionEvent } from '@angular/service-worker';
import { Subject } from 'rxjs';

import { UpdateService } from './update.service';

describe('UpdateService', () => {
  let versionUpdates: Subject<VersionEvent>;
  let service: UpdateService;
  let reload: jasmine.Spy;

  const versionReady = (hash: string) =>
    versionUpdates.next({ type: 'VERSION_READY', currentVersion: { hash: 'old' }, latestVersion: { hash } });

  function start(isEnabled = true): void {
    versionUpdates = new Subject<VersionEvent>();
    TestBed.configureTestingModule({
      providers: [{ provide: SwUpdate, useValue: { isEnabled, versionUpdates, checkForUpdate: async () => false } }],
    });
    service = TestBed.inject(UpdateService);
    reload = spyOn(service, 'reload');
    service.start();
  }

  beforeEach(() => {
    sessionStorage.clear();
    jasmine.clock().install();
    jasmine.clock().mockDate(new Date(2026, 0, 15));
    spyOn(document, 'hasFocus').and.returnValue(true);
  });

  afterEach(() => {
    jasmine.clock().uninstall();
    sessionStorage.clear();
  });

  it('reloads straight away when the user is idle', () => {
    start();
    versionReady('new');
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('reloads only once for the same version', () => {
    start();
    versionReady('new');
    versionReady('new');
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('waits until the user stops interacting', () => {
    start();
    document.dispatchEvent(new Event('pointerdown'));
    versionReady('new');
    jasmine.clock().tick(3000);
    expect(reload).not.toHaveBeenCalled();
    jasmine.clock().tick(3000);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('waits while an input has focus', () => {
    start();
    const input = document.body.appendChild(document.createElement('input'));
    input.focus();
    versionReady('new');
    jasmine.clock().tick(20000);
    expect(reload).not.toHaveBeenCalled();
    input.remove();
    jasmine.clock().tick(6000);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('does nothing when the service worker is disabled', () => {
    start(false);
    versionReady('new');
    expect(reload).not.toHaveBeenCalled();
  });
});
