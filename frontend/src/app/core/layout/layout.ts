import { Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { LanguageService } from '../language.service';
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
  imports: [RouterOutlet, RouterLink, Navbar, BottomNav, InstallPrompt, NoticeDock],
  template: `
    <app-navbar />
    <main>
      <div class="container page">
        <router-outlet />
      </div>
    </main>
    <footer class="no-print">
      <div class="container foot">
        <span
          >{{ lang.t().common.appName }} ·
          <span class="muted">{{ lang.t().common.tagline }}</span></span
        >
        <span class="muted">
          <a class="hit" routerLink="/cocktails">{{ lang.t().nav.cocktails }}</a> ·
          <a class="hit" routerLink="/bar">{{ lang.t().nav.myBar }}</a>
        </span>
      </div>
    </footer>
    <app-install-prompt />
    <app-bottom-nav />
    <app-notice-dock />
  `,
  styles: `
    main {
      display: block;
      min-height: 70vh;
    }
    .page {
      padding-bottom: var(--sp-8);
    }
    footer {
      border-top: 1px solid var(--hairline);
      padding: var(--sp-5) 0;
      padding-bottom: calc(var(--sp-5) + env(safe-area-inset-bottom));
      margin-top: var(--sp-7);
    }
    .foot {
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: var(--sp-3);
      font-size: var(--step--1);
    }
    .foot a:hover {
      color: var(--accent);
    }
    /* Clear the fixed bottom tab bar (64px plus the safe area) on mobile so the footer links are
       not hidden behind it. Padding, not margin: body is height 100%, and a trailing margin adds
       no scroll room, so the footer used to end up under the tab bar. */
    @media (max-width: 780px) {
      footer {
        padding-bottom: calc(var(--sp-5) + 64px + env(safe-area-inset-bottom));
      }
    }
  `,
})
export class Layout {
  protected readonly lang = inject(LanguageService);
  // Instantiated with the shell so cloud sync wires up at startup (inert when authEnabled is false).
  private readonly sync = inject(SyncService);
  // Instantiating this here starts the app-wide "what changed in your bar" confirmation.
  private readonly cabinetNotice = inject(CabinetNotice);
  // Carries staples added to the catalog since into a bar that was built before them.
  private readonly stapleTopUp = inject(StapleTopUp);
  // Rewrites ids that have no tile (espresso) to the stock item that covers them (coffee).
  private readonly stockFold = inject(StockFold);
}
