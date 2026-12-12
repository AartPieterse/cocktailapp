import { Component, inject } from '@angular/core';
import { Toast } from '../toast/toast';
import { UpdatePrompt } from '../update-prompt/update-prompt';
import { DockClearance } from './dock-clearance';

/**
 * The one spot at the bottom of the screen where the app speaks up: the toast and the update
 * prompt share it, stacked, so one can never cover the other.
 *
 * Fixed bottom-centre, clear of the bottom tab bar on a phone. The update prompt sits lowest
 * because it stays until it is acted on; a toast comes and goes above it without moving it. Each
 * child is `display: contents`, so one that shows nothing takes no room and leaves no gap.
 *
 * A page with its own action row at the bottom (the wizard's "Volgende", the guest-menu count)
 * marks it with `appKeepDockClear`. While that row sits low on the screen, `--dock-rise` says how
 * far up it reaches and the dock parks 14px above it instead of on it.
 */
@Component({
  selector: 'app-notice-dock',
  imports: [Toast, UpdatePrompt],
  host: {
    '[style.--dock-rise]': 'clearance.rise() + "px"',
  },
  template: `
    <app-toast />
    <app-update-prompt />
  `,
  styles: `
    :host {
      position: fixed;
      left: 50%;
      bottom: max(34px, calc(var(--dock-rise, 0px) + 14px));
      z-index: 60;
      transform: translateX(-50%);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      width: max-content;
      max-width: calc(100vw - 32px);
      pointer-events: none;
    }
    /* 14px above the tab bar, or above a page's own row when that is higher. */
    @media (max-width: 780px) {
      :host {
        bottom: max(
          calc(var(--tab-bar-h) + 14px + env(safe-area-inset-bottom)),
          calc(var(--dock-rise, 0px) + 14px)
        );
      }
    }
  `,
})
export class NoticeDock {
  protected readonly clearance = inject(DockClearance);
}
