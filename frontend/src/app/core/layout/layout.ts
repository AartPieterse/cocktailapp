import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Navbar } from '../navbar/navbar';
import { BottomNav } from '../bottom-nav/bottom-nav';
import { InstallPrompt } from '../install-prompt/install-prompt';
import { SyncService } from '../sync/sync.service';
import { NoticeDock } from '../notice-dock/notice-dock';
import { CabinetNotice } from '../cabinet-notice.service';
import { StapleTopUp } from '../staple-top-up.service';
import { StockFold } from '../stock-fold.service';

@Component({
  selector: 'app-layout',
  imports: [RouterOutlet, Navbar, BottomNav, InstallPrompt, NoticeDock],
  template: `
    <app-navbar />
    <main>
      <div class="container page">
        <router-outlet />
      </div>
    </main>
    <app-install-prompt />
    <app-bottom-nav />
    <app-notice-dock />
  `,
  styles: `
    main {
      display: block;
    }
    .page {
      padding-bottom: var(--sp-8);
    }
    /* An app has no footer. On a phone the page itself clears the fixed tab bar (--tab-bar-h
       plus the safe area), so its last line is never hidden behind it. */
    @media (max-width: 780px) {
      .page {
        padding-bottom: calc(var(--sp-8) + var(--tab-bar-h) + env(safe-area-inset-bottom));
      }
    }
  `,
})
export class Layout {
  // Instantiated with the shell so cloud sync wires up at startup (inert when authEnabled is false).
  private readonly sync = inject(SyncService);
  // Instantiating this here starts the app-wide "what changed in your bar" confirmation.
  private readonly cabinetNotice = inject(CabinetNotice);
  // Carries staples added to the catalog since into a bar that was built before them.
  private readonly stapleTopUp = inject(StapleTopUp);
  // Rewrites ids that have no tile (espresso) to the stock item that covers them (coffee).
  private readonly stockFold = inject(StockFold);
}
