import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { LOCALE_NAMES, LOCALE_SHORT } from '@cocktailapp/shared';
import { CocktailService } from '../../services/cocktail.service';
import { LanguageService } from '../language.service';
import { ThemeService } from '../theme.service';
import { PwaService } from '../pwa.service';
import { AuthService } from '../auth/auth.service';
import { AnalyticsService } from '../analytics.service';
import { NavTab, TECHNIQUE_TAB_ALSO } from '../nav-tab/nav-tab';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, MatIconModule, MatTooltipModule, NavTab],
  template: `
    <header class="bar">
      <div class="container inner">
        <a class="brand" routerLink="/ontdek" [attr.aria-label]="lang.t().nav.brandHome">
          <span class="glyph" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"
              stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M5 4 h14 l-7 8 z" />
              <line x1="12" y1="12" x2="12" y2="20" />
              <line x1="8" y1="20" x2="16" y2="20" />
            </svg>
          </span>
          <span class="mark">{{ lang.t().common.appName }}</span>
        </a>

        <!-- Desktop only: below 780px the same four links are the bottom tab bar (app-bottom-nav). -->
        <nav class="links">
          <a routerLink="/ontdek" appNavTab>{{ lang.t().nav.discover }}</a>
          <a routerLink="/cocktails" appNavTab>{{ lang.t().nav.cocktails }}</a>
          <a routerLink="/techniek" appNavTab [alsoActiveOn]="techniqueAlso">{{
            lang.t().nav.technique
          }}</a>
          <a routerLink="/bar" appNavTab>{{ lang.t().nav.myBar }}</a>
        </nav>

        <div class="actions">
          @if (pwa.canInstall()) {
            <button
              class="icon-btn install"
              type="button"
              (click)="pwa.install()"
              [matTooltip]="lang.t().nav.install"
              [attr.aria-label]="lang.t().nav.install"
            >
              <mat-icon>get_app</mat-icon>
            </button>
          }
          <button class="surprise" type="button" (click)="surprise()">
            <mat-icon>casino</mat-icon> {{ lang.t().nav.surpriseMe }}
          </button>
          <!-- The accessible name starts with the code the button shows, so "click EN" works. -->
          <button
            class="icon-btn lang-btn"
            type="button"
            (click)="lang.toggle()"
            [matTooltip]="otherLanguageName()"
            [attr.aria-label]="lang.t().nav.toggleLanguage(shortLabel(), otherLanguageName())"
          >
            {{ shortLabel() }}
          </button>
          @if (authEnabled) {
            <a
              class="icon-btn"
              routerLink="/account"
              routerLinkActive="active"
              [matTooltip]="auth.isAuthenticated() ? lang.t().nav.account : lang.t().nav.login"
              [attr.aria-label]="auth.isAuthenticated() ? lang.t().nav.account : lang.t().nav.login"
            >
              <mat-icon>{{ auth.isAuthenticated() ? 'account_circle' : 'login' }}</mat-icon>
            </a>
          }
          <button
            class="icon-btn"
            type="button"
            (click)="theme.toggle()"
            [matTooltip]="theme.theme() === 'dark' ? lang.t().nav.lightMode : lang.t().nav.darkMode"
            [attr.aria-label]="lang.t().nav.toggleTheme"
          >
            <mat-icon>{{ theme.theme() === 'dark' ? 'light_mode' : 'dark_mode' }}</mat-icon>
          </button>
        </div>
      </div>
    </header>
  `,
  styles: `
    .bar {
      position: sticky;
      top: 0;
      z-index: 40;
      background: color-mix(in srgb, var(--bg) 86%, transparent);
      backdrop-filter: saturate(1.2) blur(12px);
      border-bottom: 1px solid var(--hairline);
      /* Extend the bar under the status bar when installed on a notched phone. */
      padding-top: env(safe-area-inset-top);
    }
    .inner {
      display: flex;
      align-items: center;
      gap: var(--sp-5);
      height: 74px;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      min-height: 44px;
    }
    .brand .glyph {
      display: inline-flex;
      color: var(--accent);
    }
    .mark {
      font-family: var(--font-display);
      font-weight: 600;
      font-size: 1.44rem;
      letter-spacing: -0.01em;
    }
    .links {
      display: flex;
      gap: 30px;
      margin-left: var(--sp-4);
    }
    .links a {
      font-weight: 600;
      font-size: 0.875rem;
      color: var(--muted);
      padding: 6px 0;
      border-bottom: 2px solid transparent;
      transition: color 0.15s ease;
    }
    .links a:hover {
      color: var(--ink);
    }
    .links a.active {
      color: var(--accent);
      border-bottom-color: var(--accent);
    }
    .actions {
      margin-left: auto;
      display: flex;
      align-items: center;
      gap: var(--sp-2);
    }
    .surprise {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      background: var(--ink);
      color: var(--bg);
      border: none;
      border-radius: var(--radius-pill);
      padding: 10px 18px;
      font: 600 0.844rem var(--font-body);
      cursor: pointer;
      transition: transform 0.15s ease, opacity 0.15s ease;
    }
    .surprise:hover {
      transform: translateY(-1px);
      opacity: 0.92;
    }
    .surprise mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
    }
    .icon-btn {
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      border: none;
      border-radius: 999px;
      background: none;
      color: var(--muted);
      cursor: pointer;
    }
    .icon-btn:hover {
      background: var(--surface-2);
      color: var(--ink);
    }
    .icon-btn.install {
      color: var(--accent);
    }
    .icon-btn.install:hover {
      background: var(--accent-soft);
      color: var(--accent);
    }
    .lang-btn {
      font: 700 0.75rem var(--font-body);
      letter-spacing: 0.06em;
    }
    @media (max-width: 780px) {
      .inner {
        gap: var(--sp-3);
      }
      .surprise span,
      .surprise {
        font-size: 0;
      }
      /* Icon only on a phone: a 44px round button like its neighbours. */
      .surprise {
        justify-content: center;
        width: 44px;
        height: 44px;
        padding: 0;
        gap: 0;
      }
      .surprise mat-icon {
        font-size: 20px;
        width: 20px;
        height: 20px;
      }
      .links {
        display: none;
      }
    }
    /* Small phones (320–380px): brand plus the action buttons only fit when everything tightens.
       The buttons keep their 44px and touch instead, so no two tap areas overlap. */
    @media (max-width: 380px) {
      .inner {
        gap: var(--sp-2);
      }
      .brand {
        gap: 6px;
      }
      .mark {
        font-size: 1.2rem;
      }
      .actions {
        gap: 0;
      }
    }
    /* 320px with the install button showing: four 44px buttons only clear the gutter with a
       smaller wordmark. */
    @media (max-width: 340px) {
      .mark {
        font-size: 1.05rem;
      }
    }
  `,
})
export class Navbar {
  protected readonly theme = inject(ThemeService);
  protected readonly pwa = inject(PwaService);
  protected readonly lang = inject(LanguageService);
  protected readonly auth = inject(AuthService);
  protected readonly authEnabled = environment.authEnabled;
  protected readonly techniqueAlso = TECHNIQUE_TAB_ALSO;
  private readonly cocktails = inject(CocktailService);
  private readonly router = inject(Router);
  private readonly analytics = inject(AnalyticsService);

  /** The two-letter code of the language you'd switch TO (shown on the toggle). */
  shortLabel(): string {
    return LOCALE_SHORT[this.lang.locale() === 'nl' ? 'en' : 'nl'];
  }

  otherLanguageName(): string {
    return LOCALE_NAMES[this.lang.locale() === 'nl' ? 'en' : 'nl'];
  }

  surprise(): void {
    this.analytics.track('surprise_me');
    this.cocktails.getRandom().subscribe({
      next: (c) => void this.router.navigate(['/cocktails', c.id]),
      error: () => undefined,
    });
  }
}
