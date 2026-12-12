import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/**
 * The one back link: a chevron and the name of where it goes ("Mijn bar", "Alle families").
 *
 * Put it on a link (`<a appBackLink routerLink="/bar">Mijn bar</a>`) or, where going back closes
 * something rather than opening a page, on a button. The host stays the real `<a>` or `<button>`,
 * so routerLink, click handlers and template refs work as on any other. The label is only the
 * destination: no arrow characters in the string, the chevron is drawn here. At least 44px square,
 * so a thumb finds it.
 */
@Component({
  selector: 'a[appBackLink], button[appBackLink]',
  imports: [MatIconModule],
  template: `<mat-icon aria-hidden="true">chevron_left</mat-icon><ng-content />`,
  host: { class: 'back-link' },
  styles: `
    /* Positioned and lifted: the large heading that usually follows has a text box taller than its
       line, which would otherwise poke into this link's bottom edge and take those taps. */
    :host {
      position: relative;
      z-index: 1;
      display: inline-flex;
      align-items: center;
      align-self: flex-start;
      gap: 2px;
      min-width: 44px;
      min-height: 44px;
      /* The chevron glyph sits inside its own box with room on the left; pull it back so the
         chevron itself lines up with the page's left edge. */
      margin: 0 0 0 -7px;
      padding: 0 10px 0 0;
      border: 0;
      background: none;
      color: var(--muted);
      font: 600 0.875rem var(--font-body);
      text-decoration: none;
      cursor: pointer;
      transition: color 0.15s ease;
    }
    :host(:hover) {
      color: var(--accent);
    }
    mat-icon {
      flex: none;
      font-size: 22px;
      width: 22px;
      height: 22px;
    }
  `,
})
export class BackLink {}
