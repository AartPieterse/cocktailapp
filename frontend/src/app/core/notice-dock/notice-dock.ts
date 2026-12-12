import { Component } from '@angular/core';
import { Toast } from '../toast/toast';
import { UpdatePrompt } from '../update-prompt/update-prompt';

/**
 * The one spot at the bottom of the screen where the app speaks up: the toast and the update
 * prompt share it, stacked, so one can never cover the other.
 *
 * Fixed bottom-centre, clear of the bottom tab bar on a phone. The update prompt sits lowest
 * because it stays until it is acted on; a toast comes and goes above it without moving it. Each
 * child is `display: contents`, so one that shows nothing takes no room and leaves no gap.
 */
@Component({
  selector: 'app-notice-dock',
  imports: [Toast, UpdatePrompt],
  template: `
    <app-toast />
    <app-update-prompt />
  `,
  styles: `
    :host {
      position: fixed;
      left: 50%;
      bottom: 34px;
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
    @media (max-width: 780px) {
      :host {
        bottom: calc(78px + env(safe-area-inset-bottom));
      }
    }
  `,
})
export class NoticeDock {}
