import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterLink, provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { BackLink } from './back-link';

@Component({
  imports: [BackLink, RouterLink],
  template: `
    <a appBackLink routerLink="/bar">Mijn bar</a>
    <button appBackLink type="button" (click)="clicks.set(clicks() + 1)">Menukaart</button>
  `,
})
class Host {
  readonly clicks = signal(0);
}

/** What a screen reader reads: the text, minus anything hidden from it. */
function accessibleText(el: Element): string {
  const copy = el.cloneNode(true) as Element;
  copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
  return copy.textContent?.trim() ?? '';
}

function render() {
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  return {
    fixture,
    link: root.querySelector('a') as HTMLAnchorElement,
    button: root.querySelector('button') as HTMLButtonElement,
  };
}

describe('BackLink', () => {
  it('stays a real link to its destination, read out as just the destination', () => {
    const { link } = render();
    expect(link.classList).toContain('back-link');
    expect(link.getAttribute('href')).toBe('/bar');
    expect(accessibleText(link)).toBe('Mijn bar');
  });

  it('draws the chevron as an icon hidden from screen readers', () => {
    const { link, button } = render();
    for (const el of [link, button]) {
      const icon = el.querySelector('mat-icon');
      expect(icon?.textContent?.trim()).toBe('chevron_left');
      expect(icon?.getAttribute('aria-hidden')).toBe('true');
      // Exactly one chevron: the label brings none of its own (no single guillemet, no left arrow).
      const ownArrow = new RegExp(`[${String.fromCodePoint(0x2039, 0x2190)}]`);
      expect(el.textContent).not.toMatch(ownArrow);
    }
  });

  it('works on a button, where going back closes something', () => {
    const { fixture, button } = render();
    expect(button.classList).toContain('back-link');
    expect(accessibleText(button)).toBe('Menukaart');
    button.click();
    button.click();
    expect(fixture.componentInstance.clicks()).toBe(2);
  });

  it('is at least 44px square', () => {
    const { link, button } = render();
    for (const el of [link, button]) {
      const style = getComputedStyle(el);
      expect(style.minHeight).toBe('44px');
      expect(style.minWidth).toBe('44px');
    }
  });
});
