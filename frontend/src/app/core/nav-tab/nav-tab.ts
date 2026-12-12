import { Directive, computed, inject, input } from '@angular/core';
import { Router, RouterLink, isActive } from '@angular/router';

/** What the Techniek tab stands for besides /techniek: the families, found from its page. */
export const TECHNIQUE_TAB_ALSO: readonly string[] = ['/families'];

/**
 * Lights a main navigation tab: class `active` plus `aria-current="page"`, on the tab's own route
 * and everything under it (what `routerLinkActive` did), and on any other routes the tab owns.
 *
 * Techniek owns the families: they are found from the Techniek page, and without this a family
 * page left the tab bar with nothing lit, so you could not tell where you were. The top navbar
 * and the bottom tab bar both use this, so the two always agree.
 *
 *   <a routerLink="/techniek" appNavTab [alsoActiveOn]="['/families']">Techniek</a>
 */
@Directive({
  selector: 'a[routerLink][appNavTab]',
  host: {
    '[class.active]': 'active()',
    '[attr.aria-current]': 'active() ? "page" : null',
  },
})
export class NavTab {
  /** Other routes this tab stands for, each with everything under it. */
  readonly alsoActiveOn = input<readonly string[]>([]);

  private readonly router = inject(Router);
  private readonly link = inject(RouterLink);

  /** One live check per route the tab stands for: its own link first, then the extra ones. */
  private readonly checks = computed(() => {
    const own = this.link.urlTree;
    const urls = own ? [own, ...this.alsoActiveOn()] : this.alsoActiveOn();
    return urls.map((url) => isActive(url, this.router));
  });

  readonly active = computed(() => this.checks().some((check) => check()));
}
