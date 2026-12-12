import { Component, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { LanguageService } from '../language.service';
import { SwUpdateService } from '../sw-update.service';

/**
 * Persistent bar shown when a newer version of the app has been deployed and is waiting to activate
 * (see {@link SwUpdateService}). Tapping "Vernieuwen" swaps in the new version and reloads; the
 * user's saved data (cabinet, favourites, theme) is preserved. Unlike the Toast, this stays put
 * until acted on. It does not position itself: it lives in {@link NoticeDock}, below any toast.
 */
@Component({
  selector: 'app-update-prompt',
  imports: [MatIconModule],
  template: `
    @if (sw.available()) {
      <div class="wrap" role="status" aria-live="polite">
        <div class="bar">
          <span class="icon" aria-hidden="true"><mat-icon>update</mat-icon></span>
          <span class="body">
            <span class="title">{{ lang.t().update.title }}</span>
            <span class="sub">{{ lang.t().update.body }}</span>
          </span>
          <button
            class="refresh"
            type="button"
            (click)="sw.applyUpdate()"
            [disabled]="sw.activating()"
          >
            {{ sw.activating() ? lang.t().update.busy : lang.t().update.action }}
          </button>
        </div>
      </div>
    }
  `,
  styles: `
    :host {
      display: contents;
    }
    .wrap {
      animation: prompt-in 0.34s ease both;
      pointer-events: none;
    }
    @keyframes prompt-in {
      from { opacity: 0; transform: translateY(12px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .bar {
      display: flex;
      align-items: center;
      gap: 14px;
      max-width: min(460px, calc(100vw - 32px));
      background: var(--night);
      color: var(--night-ink);
      border-radius: 18px;
      padding: 14px 16px 14px 20px;
      box-shadow: 0 24px 48px -20px rgba(36, 30, 23, 0.6);
      pointer-events: auto;
      font-family: var(--font-body);
    }
    .icon {
      display: grid;
      place-items: center;
      flex: none;
      color: var(--accent);
    }
    .icon mat-icon {
      font-size: 26px;
      width: 26px;
      height: 26px;
    }
    .body {
      min-width: 0;
      display: flex;
      flex-direction: column;
    }
    .title {
      font-family: var(--font-display);
      font-weight: 600;
      font-size: 1.0625rem;
      line-height: 1.15;
    }
    .sub {
      font: 500 0.813rem var(--font-body);
      color: var(--night-faint);
      margin-top: 2px;
    }
    .refresh {
      flex: none;
      border: none;
      border-radius: var(--radius-pill);
      background: var(--accent);
      color: #fff;
      padding: 12px 18px;
      min-height: 44px;
      font: 600 0.875rem var(--font-body);
      cursor: pointer;
    }
    .refresh:disabled {
      opacity: 0.7;
      cursor: default;
    }
  `,
})
export class UpdatePrompt {
  protected readonly sw = inject(SwUpdateService);
  protected readonly lang = inject(LanguageService);
}
